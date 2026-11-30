"use client";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "../../lib/utils";

export default function ScrollReveal({ as: Tag = "div", children, className = "", delay = 0, direction = "up" }) {
  const reduceMotion = useReducedMotion();
  if (reduceMotion) return <Tag className={cn(className)}>{children}</Tag>;
  const initial = {
    opacity: 0,
    y: direction === "up" ? 30 : 0,
    x: direction === "left" ? -30 : direction === "right" ? 30 : 0,
  };
  const MotionTag = motion[Tag] ?? motion.div;
  return (
    <MotionTag
      className={cn(className)}
      initial={initial}
      whileInView={{ opacity: 1, y: 0, x: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.75, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </MotionTag>
  );
}