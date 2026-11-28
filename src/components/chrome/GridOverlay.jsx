"use client";

import { motion, useReducedMotion } from "framer-motion";
import "./GridOverlay.css";
const COLUMNS = 6;
const ROWS = 4;

export default function GridOverlay() {
  const reduce = useReducedMotion();

  return (
    <div className="editorial-grid" aria-hidden="true">
      <div className="editorial-grid__columns">
        {Array.from({ length: COLUMNS }).map((_, index) => (
          <motion.span
            key={index}
            className="editorial-grid__column"
            initial={reduce ? false : { scaleY: 0, opacity: 0 }}
            animate={{ scaleY: 1, opacity: 1 }}
            transition={{
              duration: 1.5,
              ease: [0.16, 1, 0.3, 1],
              delay: reduce ? 0 : 0.1 + index * 0.06,
            }}
          />
        ))}
      </div>

      <div className="editorial-grid__rows">
        {Array.from({ length: ROWS }).map((_, index) => (
          <motion.span
            key={index}
            className="editorial-grid__row"
            initial={reduce ? false : { scaleX: 0, opacity: 0 }}
            animate={{ scaleX: 1, opacity: 1 }}
            transition={{
              duration: 1.4,
              ease: [0.16, 1, 0.3, 1],
              delay: reduce ? 0 : 0.35 + index * 0.07,
            }}
          />
        ))}
      </div>
    </div>
  );
}
