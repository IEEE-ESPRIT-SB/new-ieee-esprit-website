"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import media from "../../data/media.json";
import "./StickerHunt.css";

/**
 * Secret sticker hunt: clicking the card of certain officers reveals their
 * sticker. Stickers live in media.json ("stickers", keyed by member name) and a
 * member only takes part once their sticker image exists. Progress is kept in
 * the visitor's browser (a convenience; it may be cleared).
 */
const STICKERS = media.stickers ?? {};
const STORAGE_KEY = "ieee-sb-stickers-v1";
export const stickerFor = (name) => STICKERS[name];
const TOTAL = Object.keys(STICKERS).length;
// Paint blobs thrown out behind the sticker (offset, size, colour, delay).
const SPLASH = [
  { "--x": "-38%", "--y": "-30%", "--s": "58%", "--c": "#00629b", "--t": "0s" },
  { "--x": "40%", "--y": "-22%", "--s": "44%", "--c": "#ba0c2f", "--t": "0.05s" },
  { "--x": "-30%", "--y": "38%", "--s": "40%", "--c": "#ba0c2f", "--t": "0.08s" },
  { "--x": "36%", "--y": "34%", "--s": "54%", "--c": "#00629b", "--t": "0.03s" },
  { "--x": "0%", "--y": "0%", "--s": "86%", "--c": "rgb(0 98 155 / 55%)", "--t": "0s" },
];

function readCollected() {
  try { return new Set(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]")); } catch { return new Set(); }
}
function writeCollected(set) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify([...set])); } catch { /* storage unavailable */ }
}

export function useStickerHunt() {
  const [collected, setCollected] = useState(() => new Set());
  const [reveal, setReveal] = useState(null);
  useEffect(() => { setCollected(readCollected()); }, []);

  const find = useCallback((name) => {
    const sticker = STICKERS[name];
    if (!sticker) return;
    // Read the stored set (not stale state) so double clicks count once.
    const next = readCollected();
    const isNew = !next.has(name);
    next.add(name);
    writeCollected(next);
    setCollected(next);
    setReveal({ name, sticker, isNew, count: next.size });
  }, []);

  return { collected, reveal, closeReveal: () => setReveal(null), find, total: TOTAL };
}

/** The pop-up shown when a sticker is found. */
export function StickerLayer({ collected, reveal, closeReveal, total }) {
  const reduceMotion = useReducedMotion();
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);

  useEffect(() => {
    if (!reveal) return undefined;
    const t = setTimeout(closeReveal, 3400);
    const onKey = (e) => { if (e.key === "Escape") closeReveal(); };
    document.addEventListener("keydown", onKey);
    return () => { clearTimeout(t); document.removeEventListener("keydown", onKey); };
  }, [reveal, closeReveal]);

  if (!ready || !total) return null;
  const complete = collected.size === total;

  return createPortal(
    <>
      <AnimatePresence>
        {reveal && (
          <motion.div
            className="sticker-reveal"
            role="status"
            aria-live="polite"
            onClick={closeReveal}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="sticker-reveal__card"
              initial={reduceMotion ? { opacity: 0 } : { scale: 0.2, rotate: -25, y: 80, opacity: 0 }}
              animate={{ scale: 1, rotate: -6, y: 0, opacity: 1 }}
              exit={reduceMotion ? { opacity: 0 } : { scale: 0.4, rotate: 10, y: -40, opacity: 0 }}
              transition={{ type: "spring", stiffness: 260, damping: 16 }}
            >
              {!reduceMotion && (
                <span className="sticker-reveal__splash" aria-hidden="true">
                  <span className="sticker-reveal__ring" />
                  {SPLASH.map((b, i) => (
                    <span key={i} className="sticker-reveal__blob" style={b} />
                  ))}
                  {Array.from({ length: 14 }, (_, i) => (
                    <span key={`d${i}`} className="sticker-reveal__drop" style={{ "--a": `${i * (360 / 14)}deg`, "--d": `${150 + (i % 3) * 45}px` }} />
                  ))}
                </span>
              )}
              <img src={reveal.sticker.src} alt={`${reveal.name}'s sticker: ${reveal.sticker.tag}`} />
            </motion.div>
            <motion.p
              className="sticker-reveal__text"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0, transition: { delay: 0.25 } }}
            >
              {reveal.isNew ? "Sticker collected!" : "Already collected"}
              <span>{complete ? `All ${total} collected!` : `${reveal.count} / ${total} collected`}</span>
            </motion.p>
          </motion.div>
        )}
      </AnimatePresence>

    </>,
    document.body,
  );
}
