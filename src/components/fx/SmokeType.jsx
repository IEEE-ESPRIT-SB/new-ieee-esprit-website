"use client";

import { useMemo } from "react";
import { motion, useReducedMotion } from "framer-motion";
import "./SmokeType.css";

// Deterministic pseudo-random drift per letter, rounded to 2 decimals: the
// server and the browser format long decimals differently in inline styles,
// which would otherwise cause a hydration mismatch.
const drift = (i, salt) => Math.round((Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453 % 1) * 100) / 100;

/**
 * Smoke type (our own take): letters condense out of a blurred, drifting haze
 * when they scroll into view. Screen readers get the plain text.
 */
export default function SmokeType({ text, as: Tag = "p", className = "" }) {
  const reduceMotion = useReducedMotion();
  const chars = useMemo(() => [...text], [text]);

  return (
    <Tag className={`smoke-type ${className}`.trim()} aria-label={text}>
      {chars.map((char, i) => (
        <motion.span
          key={i}
          aria-hidden="true"
          className="smoke-type__char"
          initial={reduceMotion ? false : {
            opacity: 0,
            filter: "blur(14px)",
            x: `${Math.round(drift(i, 1) * 90) / 100}em`,
            y: `${Math.round((-0.4 - Math.abs(drift(i, 2)) * 0.8) * 100) / 100}em`,
            scale: 1.6,
          }}
          whileInView={{ opacity: 1, filter: "blur(0px)", x: 0, y: 0, scale: 1 }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ duration: 1.6, delay: 0.05 + i * 0.035 + Math.abs(drift(i, 3)) * 0.25, ease: [0.22, 1, 0.36, 1] }}
        >
          {char === " " ? " " : char}
        </motion.span>
      ))}
    </Tag>
  );
}
