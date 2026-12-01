"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, X } from "lucide-react";
import BranchLogo from "../brand/BranchLogo";
import "./EditorialNav.css";

// The site is a single page: every link scrolls to a section of it. The
// "/#id" form also works from the 404 page, which lives at another URL.
export const SECTIONS = [
  { id: "home", label: "Home" },
  { id: "about", label: "About" },
  { id: "events", label: "Events" },
  { id: "units", label: "Chapters" },
  { id: "team", label: "Team" },
  { id: "awards", label: "Awards" },
  { id: "contact", label: "Contact" },
];

/** Tracks which section is under the header as the page scrolls. */
function useActiveSection() {
  const [active, setActive] = useState("home");
  useEffect(() => {
    const sections = SECTIONS.map((s) => document.getElementById(s.id)).filter(Boolean);
    if (!sections.length) return undefined;
    const update = () => {
      // The active section is the last one whose top has passed 40% of the viewport.
      const line = window.innerHeight * 0.4;
      let current = sections[0].id;
      for (const el of sections) {
        if (el.getBoundingClientRect().top <= line) current = el.id;
      }
      setActive(current);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);
  return active;
}

export default function SiteNav() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const active = useActiveSection();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [mobileOpen]);

  return (
    <>
      <header className={`ras-nav ${scrolled ? "ras-nav--scrolled glass-strong" : "ras-nav--top"}`}>
        <nav className="site-container ras-nav__inner" aria-label="Main navigation">
          <a href="/#home" className="ras-nav__brand">
            <BranchLogo height={34} alt="ESPRIT IEEE Student Branch — home" />
          </a>

          <ul className="ras-nav__links">
            {SECTIONS.map((section) => {
              const isActive = active === section.id;
              return (
                <li key={section.id}>
                  <a
                    href={`/#${section.id}`}
                    className={`ras-nav__link ${isActive ? "ras-nav__link--active" : ""}`}
                    aria-current={isActive ? "location" : undefined}
                  >
                    {section.label}
                    {isActive && <motion.span layoutId="nav-underline" className="ras-nav__underline" />}
                  </a>
                </li>
              );
            })}
          </ul>

          <div className="ras-nav__actions">
            <a href="https://www.facebook.com/IEEEESPRIT" target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-sm ras-nav__cta">
              Join Us
            </a>
            <button
              type="button"
              className="ras-nav__mobile-toggle"
              onClick={() => setMobileOpen((o) => !o)}
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav"
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
            >
              {mobileOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </nav>
      </header>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            id="mobile-nav"
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.25 }}
            className="ras-nav__mobile glass-strong"
          >
            <nav className="site-container ras-nav__mobile-inner" aria-label="Mobile navigation">
              <ul className="ras-nav__mobile-list">
                {SECTIONS.map((section, i) => (
                  <motion.li
                    key={section.id}
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.04 }}
                  >
                    <a
                      href={`/#${section.id}`}
                      onClick={() => setMobileOpen(false)}
                      className={`ras-nav__mobile-link ${active === section.id ? "ras-nav__mobile-link--active" : ""}`}
                    >
                      {section.label}
                    </a>
                  </motion.li>
                ))}
              </ul>
              <a href="https://www.facebook.com/IEEEESPRIT" target="_blank" rel="noopener noreferrer" className="btn btn-primary ras-nav__mobile-cta">
                Join Us
              </a>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
