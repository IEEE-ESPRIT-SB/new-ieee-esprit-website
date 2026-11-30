"use client";
import { useEffect, useRef } from "react";

// IEEE ESPRIT palette hues: ocean blue and sky blue
const HUES = [198, 202, 198, 205, 210, 198, 195, 200];

export default function ParticleField({ density = 60 }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;

    let raf = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = (canvas.width = canvas.offsetWidth * dpr);
    let h = (canvas.height = canvas.offsetHeight * dpr);

    const particles = Array.from({ length: density }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: Math.random() * 2.4 + 0.6,
      speed: Math.random() * 0.28 + 0.06,
      opacity: Math.random() * 0.5 + 0.15,
      drift: (Math.random() - 0.5) * 0.18,
      hue: HUES[Math.floor(Math.random() * HUES.length)],
    }));

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      particles.forEach((p) => {
        const color = `hsla(${p.hue}, 70%, 72%,`;
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4);
        g.addColorStop(0, `${color}${p.opacity})`);
        g.addColorStop(0.4, `${color}${p.opacity * 0.35})`);
        g.addColorStop(1, `${color}0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 0.5, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${p.hue}, 80%, 92%, ${Math.min(p.opacity + 0.25, 0.85)})`;
        ctx.fill();
      });
    };

    const step = () => {
      particles.forEach((p) => {
        p.y -= p.speed;
        p.x += p.drift;
        if (p.y < -8) { p.y = h + 8; p.x = Math.random() * w; }
        if (p.x < -8) p.x = w + 8;
        if (p.x > w + 8) p.x = -8;
      });
      draw();
      raf = requestAnimationFrame(step);
    };

    const resize = () => {
      w = canvas.width = canvas.offsetWidth * dpr;
      h = canvas.height = canvas.offsetHeight * dpr;
    };

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => { cancelAnimationFrame(raf); draw(); if (!mq.matches) raf = requestAnimationFrame(step); };
    sync();
    window.addEventListener("resize", resize);
    mq.addEventListener("change", sync);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); mq.removeEventListener("change", sync); };
  }, [density]);

  return <canvas ref={ref} className="particle-field" aria-hidden="true" />;
}