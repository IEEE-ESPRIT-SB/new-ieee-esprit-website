"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { usePathname } from "next/navigation";
import PegasusLogo from "../brand/PegasusLogo";
import "./EditorialNav.css";
import "./MenuOverlay.css";

const LINKS = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about_us" },
  { label: "Events", href: "/events" },
  { label: "Units", href: "/units" },
  { label: "Awards", href: "/awards" },
];

const TRANSITION = { duration: 0.75, ease: [0.16, 1, 0.3, 1] };

function MenuOverlay({ open, onClose, returnFocusTo }) {
  const panel = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const previous = document.body.style.overflow;
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";

    // Focus is restored to the toggle itself rather than to whatever happened
    // to be active when the overlay mounted. Capturing `activeElement` is not
    // enough: a programmatic open never focuses the button, so the captured
    // element would be the body and focus would be dropped on close.
    const previouslyFocused = returnFocusTo?.current ?? document.activeElement;

    // `offsetParent` is null for anything inside a fixed-position subtree on
    // some engines, and elements inside a `visibility: hidden` subtree still
    // report a rect, so test the rect and the computed visibility instead.
    const focusables = () =>
      Array.from(
        panel.current?.querySelectorAll(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        ) ?? []
      ).filter((node) => {
        if (node.getClientRects().length === 0) return false;
        return getComputedStyle(node).visibility !== 'hidden';
      });

    // Focus after the opening frame has been committed, otherwise the panel can
    // still be mid-transition and the call is silently dropped by the browser.
    const focusFrame = requestAnimationFrame(() => {
      focusables()[0]?.focus();
    });

    const onKey = (event) => {
      if (event.key === "Escape") {
        onClose();
        return;
      }

      if (event.key !== "Tab") return;

      const items = focusables();
      if (items.length === 0) return;

      const first = items[0];
      const last = items[items.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", onKey);

    return () => {
      cancelAnimationFrame(focusFrame);
      window.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
      document.body.style.overflow = previous;
      if (previouslyFocused instanceof HTMLElement) previouslyFocused.focus();
    };
  }, [open, onClose, returnFocusTo]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={panel}
          className="editorial-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Site menu"
          initial={{ clipPath: "inset(0% 0% 100% 0%)", opacity: 0 }}
          animate={{ clipPath: "inset(0% 0% 0% 0%)", opacity: 1 }}
          exit={{ clipPath: "inset(0% 0% 100% 0%)", opacity: 0 }}
          transition={TRANSITION}
        >
          <div className="editorial-shell editorial-menu__inner">
            <span className="label" style={{ marginBottom: "2.5rem" }}>
              Index
            </span>

            <ul style={{ listStyle: "none" }}>
              {LINKS.map((link, index) => (
                <li key={link.href} className="editorial-menu__item">
                  <a
                    href={link.href}
                    onClick={onClose}
                    data-cursor="Go"
                    className="editorial-menu__link"
                  >
                    <span className="editorial-menu__index label">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="editorial-menu__label display-lg">{link.label}</span>
                  </a>
                </li>
              ))}
            </ul>

            <div className="editorial-menu__foot">
              <div>
                <span className="label">IEEE ESPRIT Student Branch</span>
                <p className="body-dim" style={{ maxWidth: "22rem", marginTop: "0.75rem" }}>
                  ESPRIT, Ariana, Tunisia — the largest student branch in the IEEE Tunisia Section.
                </p>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                <PegasusLogo size={36} />
                <span className="label label-bright">Est. 2017</span>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function SiteNav() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const toggleRef = useRef(null);

  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <header className="editorial-nav" data-scrolled={scrolled}>
        <div className="editorial-shell">
          <nav className="editorial-nav__bar" aria-label="Primary">
            <a href="/" data-cursor="Top" aria-label="IEEE ESPRIT SB — home">
              <PegasusLogo size={40} />
            </a>

            <ul className="editorial-nav__links">
              {LINKS.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    data-cursor="Go"
                    data-active={pathname === link.href}
                    className="link-underline label label-bright editorial-nav__link"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>

            <button
              ref={toggleRef}
              type="button"
              className="editorial-nav__toggle"
              onClick={() => setOpen((value) => !value)}
              aria-expanded={open}
              aria-label={open ? "Close menu" : "Open menu"}
              data-cursor={open ? "Close" : "Menu"}
            >
              <span className="editorial-nav__toggle-bars" aria-hidden="true">
                <span className="editorial-nav__toggle-bar" style={{ top: 0 }} />
                <span className="editorial-nav__toggle-bar" style={{ top: 12 }} />
              </span>
            </button>
          </nav>
        </div>
      </header>

      <MenuOverlay open={open} onClose={close} returnFocusTo={toggleRef} />
    </>
  );
}
