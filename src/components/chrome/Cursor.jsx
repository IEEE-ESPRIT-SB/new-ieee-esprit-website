"use client";

import { useEffect, useRef, useState } from "react";
import "./Cursor.css";

const fine = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(min-width: 768px) and (pointer: fine)").matches;

export default function Cursor() {
  const ring = useRef(null);
  const mark = useRef(null);
  const [enabled, setEnabled] = useState(false);
  const [label, setLabel] = useState("");
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!fine()) return;
    setEnabled(true);

    const target = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const current = { ...target };
    let raf = 0;

    const onMove = (event) => {
      target.x = event.clientX;
      target.y = event.clientY;
      setVisible(true);

      const element = event.target?.closest?.("[data-cursor]");
      setLabel(element?.dataset.cursor ?? "");
    };

    const onLeave = () => setVisible(false);

    const render = () => {
      current.x += (target.x - current.x) * 0.16;
      current.y += (target.y - current.y) * 0.16;

      if (mark.current) {
        mark.current.style.transform = `translate3d(${current.x}px, ${current.y}px, 0) translate(-50%, -50%)`;
      }
      if (ring.current) {
        ring.current.style.transform = `translate3d(${current.x}px, ${current.y}px, 0) translate(-50%, -50%)`;
      }

      raf = requestAnimationFrame(render);
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    document.addEventListener("mouseleave", onLeave);
    raf = requestAnimationFrame(render);

    return () => {
      window.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseleave", onLeave);
      cancelAnimationFrame(raf);
    };
  }, []);

  if (!enabled) return null;

  const active = label.length > 0;

  return (
    <>
      {/* Idle: the branch logo is the pointer. */}
      <div
        ref={mark}
        aria-hidden="true"
        className="editorial-cursor-mark"
        data-active={active}
        style={{ opacity: visible && !active ? 1 : 0 }}
      >
        <img src="/images/pegas-01-01.webp" alt="" width={103} height={88} draggable={false} />
      </div>

      {/* Interactive: the logo hands over to the labelled ring. */}
      <div
        ref={ring}
        aria-hidden="true"
        className="editorial-cursor-ring"
        data-active={active}
        style={{
          width: active ? 76 : 30,
          height: active ? 76 : 30,
          opacity: visible ? (active ? 1 : 0) : 0,
        }}
      >
        <span className="editorial-cursor-label" style={{ opacity: active ? 1 : 0 }}>
          {label}
        </span>
      </div>
    </>
  );
}
