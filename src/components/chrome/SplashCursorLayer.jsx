"use client";

import { useEffect, useState } from "react";
import SplashCursor from "../reactbits/SplashCursor";
import { useAfterIntro } from "../pegasus-loader/useAfterIntro";

/**
 * Site-wide fluid cursor trail in IEEE blue and branch red. Only for mouse
 * users without reduced motion, and only once the intro has finished, so the
 * WebGL sim never competes with the loader or runs on phones.
 */
export default function SplashCursorLayer() {
  const ready = useAfterIntro();
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(pointer: fine) and (prefers-reduced-motion: no-preference)");
    const update = () => setAllowed(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  if (!ready || !allowed) return null;
  return (
    <SplashCursor
      colors={["#003b5c", "#00629b", "#7a0a1f"]}
      rainbow={false}
      size={0.4}
      intensity={0.45}
      force={0.45}
      trail={0.8}
      intro={false}
      zIndex={90}
    />
  );
}
