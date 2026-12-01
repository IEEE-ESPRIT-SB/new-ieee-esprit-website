"use client";

import { useEffect, useId, useRef } from "react";
import { useReducedMotion } from "framer-motion";
import "./TextPathMarquee.css";

/**
 * Words flowing along a wave (our own take on a "text path" marquee).
 * One copy of the line is measured, then startOffset slides by exactly that
 * length per loop, so the motion is seamless at any font or screen size.
 * Pauses while off-screen and stays still for reduced-motion users.
 */
export default function TextPathMarquee({ words, speed = 60, className = "" }) {
  const id = useId().replace(/:/g, "");
  const reduceMotion = useReducedMotion();
  const rootRef = useRef(null);
  const pathTextRef = useRef(null);
  const measureRef = useRef(null);
  const line = `${words.join("  •  ")}  •  `;

  useEffect(() => {
    if (reduceMotion) return undefined;
    const textPath = pathTextRef.current;
    const measure = measureRef.current;
    let raf = 0;
    let visible = true;
    let last = performance.now();
    let offset = 0;
    const lineLength = () => measure.getComputedTextLength() || 1;

    const tick = (now) => {
      const dt = Math.min(64, now - last);
      last = now;
      offset = (offset + (speed * dt) / 1000) % lineLength();
      textPath.setAttribute("startOffset", String(-offset));
      raf = visible ? requestAnimationFrame(tick) : 0;
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
    });
    observer.observe(rootRef.current);
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); observer.disconnect(); };
  }, [reduceMotion, speed, line]);

  return (
    <div ref={rootRef} className={`text-path ${className}`.trim()} role="img" aria-label={words.join(", ")}>
      <svg viewBox="0 0 1440 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <path id={`tp-${id}`} d="M-200 130 C160 30 520 230 880 130 S 1600 30 1960 130 S 2680 230 3040 130 S 3760 30 4120 130" />
          <linearGradient id={`tp-fade-${id}`} x1="0" x2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.1" stopColor="#fff" stopOpacity="1" />
            <stop offset="0.9" stopColor="#fff" stopOpacity="1" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <mask id={`tp-mask-${id}`}>
            <rect x="0" y="0" width="1440" height="220" fill={`url(#tp-fade-${id})`} />
          </mask>
        </defs>
        {/* Invisible copy used only to measure one line's length. */}
        <text ref={measureRef} className="text-path__text" opacity="0">{line}</text>
        <g mask={`url(#tp-mask-${id})`}>
          <use href={`#tp-${id}`} className="text-path__rail" />
          <text className="text-path__text" dy="-14">
            <textPath ref={pathTextRef} href={`#tp-${id}`} startOffset="0">{line.repeat(4)}</textPath>
          </text>
        </g>
      </svg>
    </div>
  );
}
