"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, Moon, Sun, X } from "lucide-react";
import PegasusLogo from "../brand/PegasusLogo";
import "./EditorialNav.css";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/about_us", label: "About" },
  { href: "/events", label: "Events" },
  { href: "/units", label: "Units" },
  { href: "/awards", label: "Awards" },
];

export default function SiteNav() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [theme, setTheme] = useState("dark");
  const pathname = usePathname();

  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === "light" ? "light" : "dark");
  }, []);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try { localStorage.setItem("ieee-esprit-theme", next); } catch { /* storage unavailable */ }
    setTheme(next);
  };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => { setMobileOpen(false); }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [mobileOpen]);

  return (
    <>
      <header className={`ras-nav ${scrolled ? "ras-nav--scrolled glass-strong" : "ras-nav--top"}`}>
        <nav className="site-container ras-nav__inner" aria-label="Main navigation">
          <Link href="/" className="ras-nav__brand" aria-label="IEEE ESPRIT Student Branch — home">
            <PegasusLogo size={42} />
            <span className="ras-nav__brand-text">
              <span className="ras-nav__brand-ieee">IEEE</span>
              <span className="ras-nav__brand-name">ESPRIT SB</span>
            </span>
          </Link>

          <ul className="ras-nav__links">
            {LINKS.map((link) => {
              const isActive = pathname === link.href;
              return (
                <li key={link.href}>
                  <Link href={link.href} className={`ras-nav__link ${isActive ? "ras-nav__link--active" : ""}`}>
                    {link.label}
                    {isActive && (
                      <motion.span layoutId="nav-underline" className="ras-nav__underline" />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="ras-nav__actions">
            <button
              type="button"
              className="ras-nav__theme-toggle"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            >
              {theme === "dark" ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
            </button>
            <a href="https://www.facebook.com/IEEE.ESPRIT.SB/" target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-sm ras-nav__cta">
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
                {LINKS.map((link, i) => {
                  const isActive = pathname === link.href;
                  return (
                    <motion.li
                      key={link.href}
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.05 }}
                    >
                      <Link href={link.href} className={`ras-nav__mobile-link ${isActive ? "ras-nav__mobile-link--active" : ""}`}>
                        {link.label}
                      </Link>
                    </motion.li>
                  );
                })}
              </ul>
              <a href="https://www.facebook.com/IEEE.ESPRIT.SB/" target="_blank" rel="noopener noreferrer" className="btn btn-primary ras-nav__mobile-cta">
                Join Us
              </a>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}