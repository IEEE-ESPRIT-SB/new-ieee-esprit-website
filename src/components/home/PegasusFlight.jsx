"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import "./PegasusFlight.css";

/**
 * Pegasus Flight: a hidden one-button game (tap / Space to flap between
 * pillars). Opened from the crystal Pegasus on the branch ID card. Best score
 * is kept in the visitor's browser (a convenience; it may be cleared).
 */
const BEST_KEY = "ieee-pegasus-flight-best";
const SPRITE = "/media/art/crystal-pegasus-flight.webp";

const GRAVITY = 1500;
const FLAP = -460;
const PILLAR_W = 64;
const GAP = 175;
const SPACING = 250;
const START_SPEED = 170;

function readBest() {
  try { return Number(localStorage.getItem(BEST_KEY)) || 0; } catch { return 0; }
}
function writeBest(v) {
  try { localStorage.setItem(BEST_KEY, String(v)); } catch { /* storage unavailable */ }
}

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export default function PegasusFlight({ open, onClose }) {
  const canvasRef = useRef(null);
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);

  useEffect(() => {
    if (!open) return undefined;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const sprite = new Image();
    sprite.src = SPRITE;

    let W = 0, H = 0, dpr = 1;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = rect.width; H = rect.height;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const stars = Array.from({ length: 70 }, () => ({
      x: Math.random(), y: Math.random(), r: Math.random() * 1.4 + 0.3, s: Math.random() * 0.6 + 0.2,
    }));

    let best = readBest();
    let state = "ready"; // ready | playing | over
    let bird, pillars, score, speed, t = 0, flash = 0;

    const reset = () => {
      bird = { x: W * 0.28, y: H * 0.45, vy: 0 };
      pillars = [];
      score = 0;
      speed = START_SPEED;
      for (let i = 0; i < 4; i++) addPillar(W + 120 + i * SPACING);
    };
    const addPillar = (x) => {
      const margin = 70;
      const gapY = margin + Math.random() * Math.max(10, H - GAP - margin * 2);
      pillars.push({ x, gapY, passed: false });
    };
    reset();

    const flap = () => {
      if (state === "ready") state = "playing";
      if (state === "over") {
        if (flash > 0.35) return; // brief pause so a frantic tap does not restart instantly
        reset(); state = "playing";
      }
      bird.vy = FLAP;
    };

    const onKey = (e) => {
      if (e.key === "Escape") { onClose(); return; }
      if (e.code === "Space" || e.key === "ArrowUp" || e.key === "w") { e.preventDefault(); flap(); }
    };
    const onPointer = (e) => { e.preventDefault(); flap(); };
    window.addEventListener("keydown", onKey);
    canvas.addEventListener("pointerdown", onPointer);

    // Elliptical hitbox around the horse's body (wings are forgiving).
    const hits = (p) => {
      const rx = 24, ry = 15;
      const cx = bird.x, cy = bird.y;
      const rects = [
        { x: p.x, y: -50, w: PILLAR_W, h: p.gapY + 50 },
        { x: p.x, y: p.gapY + GAP, w: PILLAR_W, h: H },
      ];
      return rects.some((r) => {
        const nx = Math.max(r.x, Math.min(cx, r.x + r.w));
        const ny = Math.max(r.y, Math.min(cy, r.y + r.h));
        const dx = (nx - cx) / rx, dy = (ny - cy) / ry;
        return dx * dx + dy * dy < 1;
      });
    };

    let last = performance.now();
    let raf = 0;
    const frame = (now) => {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now; t += dt;

      if (state === "playing") {
        bird.vy += GRAVITY * dt;
        bird.y += bird.vy * dt;
        speed += dt * 3;
        for (const p of pillars) {
          p.x -= speed * dt;
          if (!p.passed && p.x + PILLAR_W < bird.x) { p.passed = true; score += 1; }
        }
        if (pillars[0].x < -PILLAR_W - 10) {
          pillars.shift();
          addPillar(pillars[pillars.length - 1].x + SPACING);
        }
        if (bird.y > H - 12 || bird.y < -40 || pillars.some(hits)) {
          state = "over"; flash = 0;
          if (score > best) { best = score; writeBest(best); }
        }
      } else if (state === "ready") {
        bird.y = H * 0.45 + Math.sin(t * 3) * 10;
      } else {
        flash += dt;
        if (bird.y < H - 12) { bird.vy += GRAVITY * dt; bird.y = Math.min(H - 12, bird.y + bird.vy * dt); }
      }

      // Sky
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, "#020814");
      sky.addColorStop(0.6, "#04203d");
      sky.addColorStop(1, "#0a2f55");
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
      for (const s of stars) {
        const x = ((s.x * W - t * s.s * 30) % W + W) % W;
        ctx.globalAlpha = 0.35 + 0.4 * Math.sin(t * 2 + s.x * 20) ** 2;
        ctx.fillStyle = "#cfe3ff";
        ctx.beginPath(); ctx.arc(x, s.y * H * 0.85, s.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Pillars: rounded crystal columns in IEEE blue with a red cap.
      for (const p of pillars) {
        const g = ctx.createLinearGradient(p.x, 0, p.x + PILLAR_W, 0);
        g.addColorStop(0, "#00466e"); g.addColorStop(0.45, "#0a7cc0"); g.addColorStop(1, "#003050");
        ctx.fillStyle = g;
        roundRect(ctx, p.x, -30, PILLAR_W, p.gapY + 30, 22); ctx.fill();
        roundRect(ctx, p.x, p.gapY + GAP, PILLAR_W, H - p.gapY - GAP + 30, 22); ctx.fill();
        ctx.fillStyle = "#ba0c2f";
        roundRect(ctx, p.x - 5, p.gapY - 16, PILLAR_W + 10, 16, 8); ctx.fill();
        roundRect(ctx, p.x - 5, p.gapY + GAP, PILLAR_W + 10, 16, 8); ctx.fill();
        ctx.fillStyle = "rgb(255 255 255 / 18%)";
        roundRect(ctx, p.x + 10, 0, 8, p.gapY - 24, 4); ctx.fill();
        roundRect(ctx, p.x + 10, p.gapY + GAP + 24, 8, H - p.gapY - GAP - 24, 4); ctx.fill();
      }

      // Pegasus
      if (sprite.complete && sprite.naturalWidth) {
        const sw = 112, sh = sw * (sprite.naturalHeight / sprite.naturalWidth);
        const tilt = Math.max(-0.45, Math.min(0.9, bird.vy / 700));
        ctx.save();
        ctx.translate(bird.x, bird.y);
        ctx.rotate(tilt);
        ctx.shadowColor = "rgb(110 140 255 / 70%)"; ctx.shadowBlur = 18;
        ctx.drawImage(sprite, -sw * 0.52, -sh * 0.55, sw, sh);
        ctx.restore();
      }

      // HUD
      ctx.textAlign = "center";
      ctx.fillStyle = "#fff";
      if (state !== "ready") {
        ctx.font = "800 44px Formata, Montserrat, system-ui, sans-serif";
        ctx.fillText(String(score), W / 2, 70);
      }
      if (state === "ready") {
        ctx.font = "800 30px Formata, Montserrat, system-ui, sans-serif";
        ctx.fillText("PEGASUS FLIGHT", W / 2, H * 0.22);
        ctx.font = "600 15px Montserrat, system-ui, sans-serif";
        ctx.fillStyle = "rgb(255 255 255 / 75%)";
        ctx.fillText("Tap, click or press Space to fly", W / 2, H * 0.22 + 32);
        if (best) ctx.fillText(`Best: ${best}`, W / 2, H * 0.22 + 56);
      }
      if (state === "over") {
        ctx.fillStyle = "rgb(2 8 20 / 55%)";
        roundRect(ctx, W / 2 - 150, H * 0.3, 300, 160, 28); ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.font = "800 28px Formata, Montserrat, system-ui, sans-serif";
        ctx.fillText(score >= best && score > 0 ? "NEW BEST!" : "GROUNDED", W / 2, H * 0.3 + 48);
        ctx.font = "600 16px Montserrat, system-ui, sans-serif";
        ctx.fillStyle = "rgb(255 255 255 / 80%)";
        ctx.fillText(`Score ${score}  ·  Best ${best}`, W / 2, H * 0.3 + 86);
        ctx.fillText("Tap or Space to fly again", W / 2, H * 0.3 + 122);
      }

      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    canvas.focus();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("keydown", onKey);
      canvas.removeEventListener("pointerdown", onPointer);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  if (!ready || !open) return null;
  return createPortal(
    <div className="pegasus-flight" role="dialog" aria-modal="true" aria-label="Pegasus Flight, a hidden game">
      <div className="pegasus-flight__frame">
        <canvas ref={canvasRef} className="pegasus-flight__canvas" tabIndex={0} />
        <button type="button" className="pegasus-flight__close" onClick={onClose} aria-label="Close game">×</button>
      </div>
    </div>,
    document.body,
  );
}
