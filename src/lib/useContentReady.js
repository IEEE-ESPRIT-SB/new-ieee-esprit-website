"use client";

import { useEffect, useState } from "react";

// The pages used to reveal their content from a fixed timer: 500ms of preloader
// followed by a further 300-500ms before `loadingComplete` let framer-motion
// fade the main content in. That meant the main content sat at opacity 0 for
// roughly a second on every route even when the page had already finished
// loading, which is wasted time for anyone skimming the site.
//
// This resolves as soon as the document is genuinely ready, with a short floor
// so the reveal is not jarring, and a hard cap so one stalled asset can never
// hold the page hostage.
const MIN_MS = 120;
const MAX_MS = 700;

export default function useContentReady() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let settled = false;
    const start = Date.now();
    let timer = 0;

    const finish = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      setReady(true);
    };

    const onLoad = () => {
      const wait = Math.max(0, MIN_MS - (Date.now() - start));
      if (wait === 0) finish();
      else timer = setTimeout(finish, wait);
    };

    // Safety net, in case `load` never arrives.
    timer = setTimeout(finish, MAX_MS);

    if (document.readyState === "complete") onLoad();
    else window.addEventListener("load", onLoad, { once: true });

    return () => {
      settled = true;
      window.removeEventListener("load", onLoad);
      clearTimeout(timer);
    };
  }, []);

  return ready;
}
