import { useEffect, useRef } from 'react';
import { type AnimationManifest, type FrameVariant, frameAt, frameUrl } from './manifest';
import { decodeFrame, type DecodedFrame, FrameBuffer } from './frame-buffer';
import { type LoaderEvent } from './lifecycle';
import { settings } from './policy';

type PlayerProps = {
  manifest: AnimationManifest;
  signal: AbortSignal;
  dispatch: (event: LoaderEvent) => void;
};

export function CanvasPlayer({ manifest, signal, dispatch, variant }: PlayerProps & { variant: FrameVariant }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) {
      dispatch({ type: 'interrupt', reason: 'asset' });
      return;
    }
    const end = manifest.wingCoverage.frame;
    const buffer = new FrameBuffer((index, requestSignal) => decodeFrame(
      frameUrl(variant, index), requestSignal, index === 1 ? 'high' : 'low',
    ), settings.concurrency, settings.decodedFrames - 1);
    let current: DecodedFrame | undefined;
    let shown = 0;
    let raf = 0;
    let start: number | undefined;
    let lastDraw = 0;
    let buffering = true;

    function paint() {
      if (!current) return;
      const { width, height } = canvas.getBoundingClientRect();
      const ratio = Math.min(devicePixelRatio || 1, settings.canvasMaxDpr,
        Math.sqrt(settings.canvasMaxPixels / Math.max(width * height, 1)));
      const canvasWidth = Math.max(1, Math.floor(width * ratio));
      const canvasHeight = Math.max(1, Math.floor(height * ratio));
      if (canvas.width !== canvasWidth) canvas.width = canvasWidth;
      if (canvas.height !== canvasHeight) canvas.height = canvasHeight;
      const scale = Math.max(canvasWidth / current.width, canvasHeight / current.height);
      const drawWidth = current.width * scale;
      const drawHeight = current.height * scale;
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = 'high';
      const focusX = height >= width ? settings.portraitFocus : 0.5;
      context.drawImage(current.image, (canvasWidth - drawWidth) * focusX, (canvasHeight - drawHeight) / 2,
        drawWidth, drawHeight);
    }

    function tick(now: number) {
      if (signal.aborted) return;
      const target = frameAt(start === undefined ? 0 : now - start, manifest.fps, end);
      // Never request a frame twice once ownership has transferred to the canvas.
      if (shown < end) buffer.update(Math.max(target, shown + 1), end);

      if (start === undefined) {
        const initial = Math.min(end, settings.initialBuffer);
        const accountedFor = Array.from({ length: initial }, (_, i) => i + 1)
          .every(index => buffer.has(index) || buffer.missing(index));
        if (accountedFor) start = now;
      }

      if (start !== undefined) {
        const earliest = Math.max(shown + 1, target - 2);
        const preferred = shown === 0 ? Math.min(end, settings.initialBuffer) : target;
        let next = 0;
        if (shown === 0) {
          for (let index = 1; index <= preferred; index++) {
            if (buffer.has(index)) { next = index; break; }
          }
        } else {
          for (let index = preferred; index >= earliest; index--) {
            if (buffer.has(index)) { next = index; break; }
          }
        }

        if (next) {
          current?.close();
          current = buffer.take(next);
          paint();
          canvas.dataset.visible = '';
          canvas.dataset.frame = String(next);
          shown = next;
          lastDraw = now;
          if (buffering) {
            buffering = false;
            dispatch({ type: 'play' });
          }
          if (shown === end) {
            stop();
            dispatch({ type: 'covered' });
            return;
          }
        } else if (target > shown && lastDraw && now - lastDraw > 220 && !buffering) {
          buffering = true;
          dispatch({ type: 'buffer' });
        }

        if (buffer.missing(end) || (lastDraw && now - lastDraw > settings.stallMs) || (!shown && !next)) {
          stop();
          dispatch({ type: 'interrupt', reason: buffer.missing(end) || !shown ? 'asset' : 'stall' });
          return;
        }
      }
      raf = requestAnimationFrame(tick);
    }

    function stop() {
      cancelAnimationFrame(raf);
      buffer.dispose();
    }

    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(paint) : null;
    observer?.observe(canvas);
    window.addEventListener('resize', paint);
    signal.addEventListener('abort', stop, { once: true });
    if (!signal.aborted) raf = requestAnimationFrame(tick);
    return () => {
      stop();
      current?.close();
      observer?.disconnect();
      window.removeEventListener('resize', paint);
      signal.removeEventListener('abort', stop);
      canvas.width = canvas.height = 1;
    };
  }, [manifest, variant, signal, dispatch]);

  return <canvas ref={ref} className="pegasus-loader__media pegasus-loader__canvas" aria-hidden="true" />;
}

export function VideoPlayer({ manifest, signal, dispatch }: PlayerProps) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    let finished = false;
    let disposed = false;
    let callback = 0;
    let stallTimer: ReturnType<typeof setTimeout>;
    const coverageTime = manifest.wingCoverage.playbackSeconds;
    const hasVideoClock = typeof video.requestVideoFrameCallback === 'function';

    function playing() {
      if (finished || disposed || signal.aborted) return;
      clearTimeout(stallTimer);
      video.dataset.visible = '';
      dispatch({ type: 'play' });
    }

    function waiting() {
      if (finished || disposed || signal.aborted) return;
      dispatch({ type: 'buffer' });
      clearTimeout(stallTimer);
      stallTimer = setTimeout(() => dispatch({ type: 'interrupt', reason: 'stall' }), settings.stallMs);
    }

    function stop() {
      clearTimeout(stallTimer);
      if (hasVideoClock && callback) video.cancelVideoFrameCallback(callback);
      video.pause();
    }

    function covered() {
      if (finished || disposed || signal.aborted) return;
      finished = true;
      stop();
      dispatch({ type: 'covered' });
    }

    function presented(_now: number, info: VideoFrameCallbackMetadata) {
      if (disposed || signal.aborted) return;
      if (info.mediaTime + 0.0001 >= coverageTime) covered();
      else callback = video.requestVideoFrameCallback(presented);
    }

    function failed() {
      if (!disposed && !signal.aborted) dispatch({ type: 'interrupt', reason: 'asset' });
    }

    video.addEventListener('playing', playing);
    video.addEventListener('waiting', waiting);
    video.addEventListener('ended', covered);
    video.addEventListener('error', failed);
    signal.addEventListener('abort', stop, { once: true });
    if (!signal.aborted) {
      if (hasVideoClock) callback = video.requestVideoFrameCallback(presented);
      video.src = manifest.video.url;
      void video.play().catch(failed);
    }

    return () => {
      disposed = true;
      stop();
      signal.removeEventListener('abort', stop);
      video.removeEventListener('playing', playing);
      video.removeEventListener('waiting', waiting);
      video.removeEventListener('ended', covered);
      video.removeEventListener('error', failed);
      video.removeAttribute('src');
      video.load();
    };
  }, [manifest, signal, dispatch]);

  return <video ref={ref} className="pegasus-loader__media pegasus-loader__video" muted playsInline preload="auto" aria-hidden="true" />;
}
