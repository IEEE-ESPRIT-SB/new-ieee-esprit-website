"use client";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "../../lib/utils";

const colorMap = {
  accent: "blob--accent",
  brand: "blob--brand",
  violet: "blob--violet",
  blue: "blob--blue",
};

const sizeMap = {
  sm: "blob--sm",
  md: "blob--md",
  lg: "blob--lg",
  xl: "blob--xl",
};

export default function GradientBlob({ className = "", color = "accent", size = "lg" }) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      aria-hidden="true"
      className={cn("blob", colorMap[color] ?? colorMap.accent, sizeMap[size] ?? sizeMap.lg, className)}
      animate={reduceMotion ? undefined : { scale: [1, 1.15, 1], opacity: [0.08, 0.11, 0.08] }}
      transition={reduceMotion ? undefined : { duration: 8, repeat: Infinity, ease: "easeInOut" }}
    />
  );
}