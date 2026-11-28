"use client";

import { useEffect, useRef } from "react";
import "./MagneticButton.css";

const eligible = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(pointer: fine)").matches &&
  !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function MagneticButton({
  href,
  label,
  cursor = "Open",
  variant = "outline",
  onClick,
}) {
  const shell = useRef(null);
  const inner = useRef(null);

  useEffect(() => {
    const wrapper = shell.current;
    const target = inner.current;
    if (!wrapper || !target || !eligible()) return undefined;

    let x = 0;
    let y = 0;
    let currentX = 0;
    let currentY = 0;
    let hovering = false;
    let raf = 0;

    const onEnter = () => {
      hovering = true;
    };
    const onLeave = () => {
      hovering = false;
    };
    const onMove = (event) => {
      const rect = wrapper.getBoundingClientRect();
      x = (event.clientX - (rect.left + rect.width / 2)) * 0.3;
      y = (event.clientY - (rect.top + rect.height / 2)) * 0.4;
    };

    const render = () => {
      currentX += ((hovering ? x : 0) - currentX) * 0.12;
      currentY += ((hovering ? y : 0) - currentY) * 0.12;
      target.style.transform = `translate3d(${currentX}px, ${currentY}px, 0)`;
      raf = requestAnimationFrame(render);
    };

    wrapper.addEventListener("mouseenter", onEnter);
    wrapper.addEventListener("mouseleave", onLeave);
    window.addEventListener("mousemove", onMove, { passive: true });
    raf = requestAnimationFrame(render);

    return () => {
      wrapper.removeEventListener("mouseenter", onEnter);
      wrapper.removeEventListener("mouseleave", onLeave);
      window.removeEventListener("mousemove", onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  const content = (
    <span
      ref={inner}
      className={`magnetic__inner magnetic__inner--${variant}`}
    >
      {label}
      <span className="magnetic__arrow" aria-hidden="true">
        &#8599;
      </span>
    </span>
  );

  return (
    <span ref={shell} className="magnetic">
      {href ? (
        <a href={href} data-cursor={cursor}>
          {content}
        </a>
      ) : (
        <button type="button" onClick={onClick} data-cursor={cursor}>
          {content}
        </button>
      )}
    </span>
  );
}
