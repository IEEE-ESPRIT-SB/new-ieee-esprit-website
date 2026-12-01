"use client";

import { useEffect, useState } from "react";

/**
 * True once the page has mounted and the browser has a quiet moment, so the
 * heavy WebGL effects start after the first paint instead of competing with it.
 */
export function useAfterPaint() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const idle = window.requestIdleCallback ?? ((cb) => window.setTimeout(cb, 200));
    const cancel = window.cancelIdleCallback ?? window.clearTimeout;
    const id = idle(() => setReady(true), { timeout: 1200 });
    return () => cancel(id);
  }, []);
  return ready;
}
