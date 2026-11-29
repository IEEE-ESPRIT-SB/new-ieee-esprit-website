export type DecodedFrame = { image: CanvasImageSource; width: number; height: number; close: () => void };
type Decode = (index: number, signal: AbortSignal) => Promise<DecodedFrame>;

export class FrameBuffer {
  private decoded = new Map<number, DecodedFrame>();
  private requests = new Map<number, AbortController>();
  private failed = new Set<number>();
  private start = 1;
  private end = 0;
  private closed = false;

  constructor(private decode: Decode, private concurrency: number, private capacity: number) {}

  update(desired: number, last: number) {
    if (this.closed) return;
    this.start = Math.max(1, desired - 2);
    this.end = Math.min(last, this.start + this.capacity - 1);

    for (const [index, frame] of this.decoded) {
      if (this.inWindow(index)) continue;
      frame.close();
      this.decoded.delete(index);
    }
    for (const [index, controller] of this.requests) {
      if (!this.inWindow(index)) controller.abort();
    }
    for (const index of this.failed) {
      if (!this.inWindow(index)) this.failed.delete(index);
    }

    for (let index = desired; index <= this.end && this.requests.size < this.concurrency; index++) {
      if (this.decoded.has(index) || this.requests.has(index) || this.failed.has(index)) continue;
      this.request(index);
    }
  }

  has(index: number) { return this.decoded.has(index); }
  missing(index: number) { return this.failed.has(index); }

  take(index: number) {
    const frame = this.decoded.get(index);
    this.decoded.delete(index);
    return frame;
  }

  dispose() {
    this.closed = true;
    for (const controller of this.requests.values()) controller.abort();
    for (const frame of this.decoded.values()) frame.close();
    this.decoded.clear();
    this.failed.clear();
  }

  private inWindow(index: number) {
    return !this.closed && index >= this.start && index <= this.end;
  }

  private request(index: number) {
    const controller = new AbortController();
    this.requests.set(index, controller);
    void this.decode(index, controller.signal).then(frame => {
      if (this.inWindow(index) && !controller.signal.aborted) this.decoded.set(index, frame);
      else frame.close();
    }, () => {
      if (this.inWindow(index) && !controller.signal.aborted) this.failed.add(index);
    }).finally(() => this.requests.delete(index));
  }
}

export async function decodeFrame(url: string, signal: AbortSignal, priority: 'high' | 'low'): Promise<DecodedFrame> {
  const response = await fetch(url, { signal, priority });
  if (!response.ok) throw new Error('Frame request failed');
  const blob = await response.blob();
  signal.throwIfAborted();

  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(blob);
      return { image: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close() };
    } catch {
      signal.throwIfAborted();
    }
  }

  const urlObject = URL.createObjectURL(blob);
  try {
    return await new Promise((resolve, reject) => {
      const image = new Image();
      const finish = () => {
        signal.removeEventListener('abort', abort);
        image.onload = image.onerror = null;
      };
      const abort = () => {
        finish();
        image.removeAttribute('src');
        reject(signal.reason);
      };
      signal.addEventListener('abort', abort, { once: true });
      image.onload = () => {
        finish();
        resolve({ image, width: image.naturalWidth, height: image.naturalHeight, close: () => image.removeAttribute('src') });
      };
      image.onerror = () => {
        finish();
        reject(new Error('Frame decode failed'));
      };
      image.src = urlObject;
    });
  } finally {
    URL.revokeObjectURL(urlObject);
  }
}
