'use client';

import { createContext, useContext, useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react';
import type { CSSProperties, Dispatch, ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { active, initialLifecycle, transition, type Lifecycle, type LoaderEvent } from './lifecycle';
import { isManifest, manifestUrl, type AnimationManifest, type FrameVariant } from './manifest';
import { CanvasPlayer, VideoPlayer } from './players';
import { bootAttribute, chooseBackend, markPlayed, reducedMotionQuery, settings } from './policy';
import './pegasus-loader.css';

const PageReady = createContext<() => void>(() => {});

/** Call from an initial route after its critical content has committed. */
export function usePegasusReady(isReady = true) {
  const ready = useContext(PageReady);
  useEffect(() => { if (isReady) ready(); }, [isReady, ready]);
}

export function PegasusPageReady() {
  usePegasusReady();
  return null;
}

type Connection = { effectiveType?: string };
type DeviceNavigator = Navigator & { connection?: Connection; deviceMemory?: number };
type Media = {
  manifest: AnimationManifest;
  variant: FrameVariant;
  backend: 'video' | 'frames';
  signal: AbortSignal;
};

async function loadMedia(signal: AbortSignal): Promise<Media> {
  const response = await fetch(manifestUrl, { signal, cache: 'no-cache' });
  if (!response.ok) throw new Error('Manifest request failed');
  const manifest: unknown = await response.json();
  if (!isManifest(manifest)) throw new Error('Invalid Pegasus manifest');

  const variant = matchMedia(`(max-width: ${settings.mobileBreakpoint}px)`).matches
    ? manifest.variants.mobile : manifest.variants.desktop;
  const device = navigator as DeviceNavigator;
  const backend = chooseBackend(settings.backend, {
    video: !!document.createElement('video').canPlayType(manifest.video.mime),
    frames: !!window.CanvasRenderingContext2D,
    frameBytes: variant.bytes,
    slow: device.connection?.effectiveType === '3g' || (device.deviceMemory ?? 4) < 4,
  });
  if (!backend) throw new Error('Pegasus playback unavailable');

  return { manifest, variant, backend, signal };
}

function PegasusOverlay({ state, dispatch }: { state: Lifecycle; dispatch: Dispatch<LoaderEvent> }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const request = useRef<AbortController>(null);
  const pathname = usePathname();
  const initialPath = useRef(pathname);
  const [media, setMedia] = useState<Media>();
  const revealing = state.phase === 'revealing';
  const immediate = state.reason === 'hidden' || state.reason === 'navigation' || state.reason === 'reduced-motion';

  useLayoutEffect(() => {
    const element = dialog.current!;
    const root = document.documentElement;
    const previous = document.activeElement;
    root.setAttribute('data-pegasus-active', '');
    root.removeAttribute(bootAttribute);
    markPlayed();
    try { element.showModal(); } catch { element.setAttribute('open', ''); }
    // Focus the skip button when shown, otherwise the dialog itself, so Escape
    // reaches the overlay and nothing underneath can take focus.
    (element.querySelector('button') ?? element).focus({ preventScroll: true });

    return () => {
      root.removeAttribute('data-pegasus-active');
      element.close?.();
      // React may still be committing the removal of the inert attribute.
      queueMicrotask(() => {
        if (root.hasAttribute('data-pegasus-active')) return;
        if (document.activeElement !== document.body) return;
        const target = previous instanceof HTMLElement && previous !== document.body && previous.isConnected
          ? previous : document.querySelector<HTMLElement>('main h1, main');
        if (!target) return;
        if (!target.hasAttribute('tabindex') && target.tabIndex < 0) {
          target.tabIndex = -1;
          target.addEventListener('blur', () => target.removeAttribute('tabindex'), { once: true });
        }
        target.focus({ preventScroll: true });
      });
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    request.current = controller;
    void loadMedia(controller.signal).then(result => {
      if (controller.signal.aborted) return;
      setMedia(result);
      dispatch({ type: 'buffer' });
    }, () => {
      if (!controller.signal.aborted) dispatch({ type: 'interrupt', reason: 'asset' });
    });

    const deadline = setTimeout(() => dispatch({ type: 'interrupt', reason: 'deadline' }), settings.maxWaitMs);
    const motion = matchMedia(reducedMotionQuery);
    const onMotion = () => {
      if (settings.respectReducedMotion && motion.matches) dispatch({ type: 'interrupt', reason: 'reduced-motion' });
    };
    const onVisibility = () => {
      if (document.hidden) dispatch({ type: 'interrupt', reason: 'hidden' });
    };
    const onPageHide = () => dispatch({ type: 'interrupt', reason: 'hidden' });

    motion.addEventListener('change', onMotion);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide);
    onMotion();
    onVisibility();

    return () => {
      controller.abort();
      clearTimeout(deadline);
      motion.removeEventListener('change', onMotion);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onPageHide);
    };
  }, [dispatch]);

  useEffect(() => {
    if (pathname !== initialPath.current) dispatch({ type: 'interrupt', reason: 'navigation' });
  }, [pathname, dispatch]);

  useEffect(() => {
    if (state.startedPlayback || revealing) return;
    const timeout = setTimeout(() => dispatch({ type: 'interrupt', reason: 'startup-timeout' }), settings.startupMs);
    return () => clearTimeout(timeout);
  }, [state.startedPlayback, revealing, dispatch]);

  useLayoutEffect(() => {
    if (!revealing) return;
    request.current?.abort();
    if (immediate) {
      dispatch({ type: 'finish' });
      return;
    }
    const fallback = setTimeout(() => dispatch({ type: 'finish' }), settings.revealMs + 60);
    return () => clearTimeout(fallback);
  }, [revealing, immediate, dispatch]);

  function skip() {
    if (settings.skip) dispatch({ type: 'interrupt', reason: 'skip' });
  }

  return (
    <dialog
      ref={dialog}
      aria-label="Pegasus entrance"
      aria-modal="true"
      className="pegasus-loader"
      tabIndex={-1}
      data-phase={state.phase}
      data-reason={state.reason}
      data-covered={state.covered || undefined}
      style={{
        transitionDuration: `${settings.revealMs}ms`,
        '--pegasus-portrait-focus': `${settings.portraitFocus * 100}%`,
      } as CSSProperties}
      onCancel={event => {
        event.preventDefault();
        skip();
      }}
      onKeyDown={event => {
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          skip();
        }
      }}
      onTransitionEnd={event => {
        if (event.target === dialog.current && event.propertyName === 'opacity' && revealing) {
          dispatch({ type: 'finish' });
        }
      }}
    >
      {media && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element -- preoptimized fullscreen poster */}
          <img src={media.manifest.poster.url} className="pegasus-loader__media" alt="" fetchPriority="high" />
          {media.backend === 'frames'
            ? <CanvasPlayer {...media} dispatch={dispatch} />
            : <VideoPlayer {...media} dispatch={dispatch} />}
        </>
      )}
      {state.phase === 'waiting-for-app' && <span className="pegasus-loader__status" role="status">Loading the website</span>}
      {settings.skip && settings.skipButton && <button type="button" className="pegasus-loader__skip" onClick={skip}>Skip intro</button>}
    </dialog>
  );
}

export default function PegasusLoader({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(transition, initialLifecycle);
  const ready = useRef(() => dispatch({ type: 'ready' })).current;

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.removeAttribute('data-pegasus-static');
    if (root.hasAttribute(bootAttribute)) dispatch({ type: 'start' });
  }, []);

  const showing = active(state.phase);
  return (
    <PageReady.Provider value={ready}>
      <div className="pegasus-site" inert={showing || undefined}>{children}</div>
      {showing && <PegasusOverlay state={state} dispatch={dispatch} />}
    </PageReady.Provider>
  );
}
