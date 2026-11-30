"use client";

import { useEffect, useRef } from "react";
import "./NetworkCanvas.css";

/** Lightweight network field for the hero, inspired by the reference site's canvas. */
export default function NetworkCanvas({ density = 68 }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const saveData = navigator.connection?.saveData;
    let raf = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let nodes = [];
    const pointer = { x: -1000, y: -1000 };

    const build = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = Math.max(24, Math.min(density, Math.round((width * height) / 16000)));
      nodes = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.22,
        vy: (Math.random() - 0.5) * 0.22,
        r: Math.random() * 1.6 + 0.7,
      }));
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      const reach = width < 700 ? 110 : 150;

      for (let i = 0; i < nodes.length; i += 1) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j += 1) {
          const b = nodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist = Math.hypot(dx, dy);
          if (dist > reach) continue;
          const alpha = (1 - dist / reach) * 0.22;
          ctx.strokeStyle = `rgba(179, 136, 255, ${alpha})`;
          ctx.lineWidth = 0.7;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }

      nodes.forEach((node) => {
        const dx = node.x - pointer.x;
        const dy = node.y - pointer.y;
        const dist = Math.hypot(dx, dy);
        const glow = dist < 160 ? 1 - dist / 160 : 0;
        ctx.fillStyle = `rgba(208, 179, 255, ${0.35 + glow * 0.5})`;
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.r + glow * 1.4, 0, Math.PI * 2);
        ctx.fill();
      });
    };

    const step = () => {
      nodes.forEach((node) => {
        node.x += node.vx;
        node.y += node.vy;
        const dx = pointer.x - node.x;
        const dy = pointer.y - node.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 0 && dist < 120) {
          node.x += (dx / dist) * 0.12;
          node.y += (dy / dist) * 0.12;
        }
        if (node.x < -10) node.x = width + 10;
        if (node.x > width + 10) node.x = -10;
        if (node.y < -10) node.y = height + 10;
        if (node.y > height + 10) node.y = -10;
      });
      draw();
      raf = requestAnimationFrame(step);
    };

    const sync = () => {
      cancelAnimationFrame(raf);
      draw();
      if (!reduce.matches && !saveData) raf = requestAnimationFrame(step);
    };

    const onMove = (event) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = event.clientX - rect.left;
      pointer.y = event.clientY - rect.top;
    };
    const onLeave = () => {
      pointer.x = -1000;
      pointer.y = -1000;
    };

    build();
    sync();
    const observer = new ResizeObserver(() => {
      build();
      draw();
    });
    observer.observe(canvas);
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    reduce.addEventListener("change", sync);

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      reduce.removeEventListener("change", sync);
    };
  }, [density]);

  return <canvas ref={ref} className="network-canvas" aria-hidden="true" />;
}
