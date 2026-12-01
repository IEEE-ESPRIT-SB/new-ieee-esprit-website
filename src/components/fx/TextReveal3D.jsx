"use client";

import { Fragment } from "react";
import { motion, useReducedMotion } from "framer-motion";
import "./TextReveal3D.css";

/**
 * 3D text reveal (our own take): each letter flips up from below in 3D,
 * word by word, when the title scrolls into view. Screen readers get the
 * plain text; the letters are decorative copies.
 */
export default function TextReveal3D({ text, as: Tag = "h2", className = "", stagger = 0.025 }) {
  const reduceMotion = useReducedMotion();
  const words = text.split(" ");
  let index = 0;

  return (
    <Tag className={`reveal-3d ${className}`.trim()} aria-label={text}>
      {words.map((word, w) => (
        // The space sits between word blocks: a trailing space inside an
        // inline-block would be dropped by the browser.
        <Fragment key={`${word}-${w}`}>
        {w > 0 && " "}
        <span className="reveal-3d__word" aria-hidden="true">
          {[...word].map((char) => {
            const i = index++;
            return (
              <motion.span
                key={i}
                className="reveal-3d__char"
                initial={reduceMotion ? false : { rotateX: -95, y: "0.35em", opacity: 0 }}
                whileInView={{ rotateX: 0, y: 0, opacity: 1 }}
                viewport={{ once: true, amount: 0.6 }}
                transition={{ duration: 0.9, delay: i * stagger, ease: [0.16, 1, 0.3, 1] }}
              >
                {char}
              </motion.span>
            );
          })}
        </span>
        </Fragment>
      ))}
    </Tag>
  );
}
