"use client";

import { motion, useReducedMotion } from "framer-motion";
import { cn } from "../../lib/utils";

export function Reveal({ children, delay = 0, y = 30, className = "" }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94], delay }}
    >
      {children}
    </motion.div>
  );
}

export function SectionHeading({ index, title, lede, as: Tag = "h2" }) {
  return (
    <Reveal className="ras-section-heading">
      <div className="ras-section-heading__left">
        {index && <span className="chip ras-section-heading__chip">{index}</span>}
        <Tag className="ras-section-heading__title">{title}</Tag>
      </div>
      {lede ? <p className="ras-section-heading__lede">{lede}</p> : null}
    </Reveal>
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
      transition={{ duration: 0.8, ease: [0.25, 0.46, 0.45, 0.94], delay }}
    >
      {children}
    </motion.div>
  );
}

export function SplitHeading({ lines, className = "", as: Tag = "h1" }) {
  return (
    <Tag className={cn(className)} aria-label={lines.map((l) => l.text).join(" ")}>
      {lines.map((line, i) => (
        <span key={i} className={line.className} style={{ display: "block" }}>
          {line.text}
        </span>
      ))}
    </Tag>
  );
}