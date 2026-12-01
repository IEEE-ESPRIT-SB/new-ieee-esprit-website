'use client';

import { useEffect, useState } from 'react';
import { bootAttribute } from './policy';

const activeAttribute = 'data-pegasus-active';

/**
 * False until the Pegasus intro is over (or was never shown). Pages use it to
 * hold back heavy effects (WebGL backgrounds, canvases) so they do not compete
 * with the intro's playback and only start once the visitor can see them.
 * Always false on the server and on the first client render, so it never
 * causes a hydration mismatch.
 */
export function useAfterIntro() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const busy = () => root.hasAttribute(bootAttribute) || root.hasAttribute(activeAttribute);
    if (!busy()) {
      setReady(true);
      return undefined;
    }
    const observer = new MutationObserver(() => {
      if (busy()) return;
      setReady(true);
      observer.disconnect();
    });
    observer.observe(root, { attributes: true, attributeFilter: [bootAttribute, activeAttribute] });
    return () => observer.disconnect();
  }, []);

  return ready;
}
