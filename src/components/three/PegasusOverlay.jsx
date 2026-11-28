"use client";

import { useEffect } from "react";
import "../../lib/pegasus/pegasus.css";

/**
 * Mounts the full-screen flying Pegasus.
 *
 * The module is imported lazily, after the first idle slot, so it never
 * competes with the preloader, the fonts or the hero timeline for bandwidth or
 * main-thread time. If anything in that chain fails, the component simply
 * renders nothing: the site is never left with a broken layer.
 *
 * It is airborne on every page, the home included, and stays airborne while the
 * visitor scrolls: nothing here is tied to a scroll position or a route. The
 * instance lives for the whole session, so a client-side navigation never tears
 * down and rebuilds the WebGL context.
 */
export default function PegasusOverlay() {
  useEffect(() => {
    let cancelled = false;
    let idleHandle = 0;
    let usedIdleCallback = false;
    let overlay = null;

    const boot = () => {
      import("../../lib/pegasus/pegasus")
        .then(({ createPegasusOverlay }) => {
          if (cancelled) return;
          overlay = createPegasusOverlay({
            textureUrl: "/images/pegasus-logo.webp",
            // Under the navbar (z-index 50) and above the page content.
            zIndex: 30,
            anchorSelector: ".hero-stage__title[data-pegasus-anchor]",
            anchorGap: 28,
          });
        })
        .catch(() => {
          /* no WebGL build, blocked chunk, offline: stay invisible */
        });
    };

    // requestIdleCallback is still missing in Safari; a timeout is a fine stand-in.
    if (typeof window.requestIdleCallback === "function") {
      usedIdleCallback = true;
      idleHandle = window.requestIdleCallback(boot, { timeout: 2500 });
    } else {
      idleHandle = window.setTimeout(boot, 900);
    }

    return () => {
      cancelled = true;
      if (usedIdleCallback) window.cancelIdleCallback?.(idleHandle);
      else window.clearTimeout(idleHandle);
      overlay?.destroy();
      overlay = null;
    };
  }, []);

  return null;
}
