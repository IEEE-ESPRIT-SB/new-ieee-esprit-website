"use client";

import { useEffect, useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";

export function Reveal({ children, delay = 0, y = 30, className = "" }) {
  const reduce = useReducedMotion();

  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 1, ease: [0.16, 1, 0.3, 1], delay }}
    >
      {children}
    </motion.div>
  );
}

export function SectionHeading({ index, title, lede, as: Tag = "h2" }) {
  return (
    <Reveal className="editorial-heading">
      <div className="editorial-heading-index">
        <span className="label label-accent">{index}</span>
        <Tag className="display-lg">{title}</Tag>
      </div>
      {lede ? <p className="body-dim editorial-heading-lede">{lede}</p> : null}
    </Reveal>
  );
}

export function SplitHeading({ lines, className = "", as: Tag = "h1" }) {
  const ref = useRef(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const element = ref.current;
    if (!element || reduce) return;

    const targets = element.querySelectorAll("[data-line]");
    let order = 0;

    targets.forEach((line) => {
      const text = line.textContent;
      line.setAttribute("aria-label", text);
      line.textContent = "";

      for (const char of text) {
        const mask = document.createElement("span");
        mask.className = "char-mask";
        mask.setAttribute("aria-hidden", "true");

        const inner = document.createElement("span");
        inner.className = "char";
        inner.textContent = char === " " ? "\u00a0" : char;
        inner.style.setProperty("--char-index", String(order));
        order += 1;

        mask.appendChild(inner);
        line.appendChild(mask);
      }
    });
  }, [reduce]);

  return (
    <Tag ref={ref} className={className} aria-label={lines.map((l) => l.text).join(" ")}>
      {lines.map((line, index) => (
        <span key={index} data-line className={line.className}>
          {line.text}
        </span>
      ))}
    </Tag>
  );
}

export function FadeIn({ children, delay = 0, className = "", y = 18, style }) {
  const reduce = useReducedMotion();

  return (
    <motion.div
      className={className}
      style={style}
      initial={reduce ? false : { opacity: 0, y }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1], delay }}
    >
      {children}
    </motion.div>
  );
}
