"use client";

import { useEffect, useState } from "react";
import GradientWaves from "../reactbits/GradientWaves";
import { useAfterIntro } from "../pegasus-loader/useAfterIntro";

/** Gradient Waves rolling behind the footer content, below the horizon rim. */
export default function FooterWaves() {
  const ready = useAfterIntro();
  const [motionOk, setMotionOk] = useState(false);
  useEffect(() => {
    setMotionOk(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  return (
    <div className="site-footer__waves" aria-hidden="true">
      {ready && motionOk && (
        <GradientWaves
          horizonColor="#00629b"
          waveColor="#0a3a66"
          crestColor="#80b1cd"
          speed={0.3}
          brightness={0.75}
          grain={0.12}
          swellOnClick={false}
          intro={false}
        />
      )}
    </div>
  );
}
