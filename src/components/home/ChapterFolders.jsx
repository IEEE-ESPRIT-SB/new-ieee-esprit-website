"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import Folder from "../reactbits/Folder";
import { useAfterIntro } from "../pegasus-loader/useAfterIntro";
import FrameBorder from "../fx/FrameBorder";
import unitsData from "../../data/units.json";
import { CHAPTER_META, banners, units, fromEvents, workshopPhotos } from "./homeData";
import "./ChapterFolders.css";

const CHAPTERS = Object.entries(unitsData).map(([key, unit], index) => {
  const meta = CHAPTER_META[key];
  const own = fromEvents(...meta.events);
  return {
    key, unit, ...meta,
    logo: units[meta.media]?.white?.src,
    banner: banners[meta.media]?.src,
    // Chapters without event photos yet fall back to general workshop shots.
    photos: (own.length ? own : workshopPhotos.slice(index * 3)).slice(0, 3),
  };
});

/** Chapter folders in each society's color; opening one shows its window. */
export default function ChapterFolders() {
  const [openKey, setOpenKey] = useState(null);
  const [windowKey, setWindowKey] = useState(null);
  const timer = useRef(0);
  const triggerRef = useRef(null);
  const closeRef = useRef(null);
  const active = CHAPTERS.find((c) => c.key === windowKey);
  // Folder computes its colors in JS; the static export would bake in its
  // default blue (React keeps server attributes on hydration), so the folders
  // render only in the browser, and only after the intro (they use WebGL).
  const mounted = useAfterIntro();
  const [portalReady, setPortalReady] = useState(false);
  useEffect(() => setPortalReady(true), []);

  const openChapter = (key, el) => {
    triggerRef.current = el;
    setOpenKey(key);
    clearTimeout(timer.current);
    // Let the folder fan its cards out before the window takes over.
    timer.current = window.setTimeout(() => setWindowKey(key), 650);
  };
  const close = () => { clearTimeout(timer.current); setWindowKey(null); setOpenKey(null); };

  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (!active) return undefined;
    const onKey = (e) => { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    closeRef.current?.focus({ preventScroll: true });
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      triggerRef.current?.focus?.({ preventScroll: true });
    };
  }, [active]);

  return (
    <>
      <div className="chapter-folders">
        {CHAPTERS.map((c) => (
          <div key={c.key} className="chapter-folder" style={{ "--unit": c.color }}>
            {mounted ? <Folder
              items={[
                ...(c.banner ? [{ image: c.banner, alt: `${c.unit.name} banner` }] : []),
                ...c.photos.slice(0, 2).map((p) => ({ image: p.sm, alt: `${c.unit.name} event` })),
              ]}
              color={c.color}
              theme="dark"
              size={0.85}
              label={c.unit.name}
              open={openKey === c.key}
              onOpenChange={(isOpen) => (isOpen ? openChapter(c.key, document.activeElement) : close())}
              closeOnOutsideClick={false}
            /> : <div className="chapter-folder__placeholder" aria-hidden="true" />}
            <button type="button" className="chapter-folder__name" onClick={(e) => openChapter(c.key, e.currentTarget)}>
              {c.logo ? <img src={c.logo} alt={c.unit.name} /> : c.unit.name}
            </button>
          </div>
        ))}
      </div>

      {portalReady && createPortal(
      <AnimatePresence>
        {active && (
          <div className="chapter-window" role="dialog" aria-modal="true" aria-labelledby={`chapter-${active.key}`}>
            <motion.div className="chapter-window__backdrop" onClick={close}
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
            <motion.div
              className="chapter-window__panel"
              style={{ "--unit": active.color }}
              initial={{ opacity: 0, y: 40, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 30, scale: 0.97 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            >
              <FrameBorder className="chapter-window__frame">
                <header className="chapter-window__head">
                  {active.logo && <img className="chapter-window__logo" src={active.logo} alt="" />}
                  <div>
                    <h3 id={`chapter-${active.key}`} className="chapter-window__title">{active.unit.name}</h3>
                    <p className="chapter-window__sub">{active.unit.subName}</p>
                  </div>
                </header>
                {/* Only the numbers a chapter actually has (a new chapter may have no activities yet). */}
                <dl className="chapter-window__stats">
                  {active.unit.numberOfMembers > 0 && <div><dt>Members</dt><dd>{active.unit.numberOfMembers}+</dd></div>}
                  {active.unit.numberOfActivities > 0 && <div><dt>Activities</dt><dd>{active.unit.numberOfActivities}+</dd></div>}
                  {active.unit.foundation && <div><dt>Founded</dt><dd>{active.unit.foundation}</dd></div>}
                </dl>
                <p className="chapter-window__text">{active.unit.description}</p>
                {active.photos.length > 0 && (
                  <ul className="chapter-window__photos">
                    {active.photos.map((p) => <li key={p.src}><img src={p.sm} alt="" loading="lazy" /></li>)}
                  </ul>
                )}
                <div className="chapter-window__links">
                  {active.unit.url && (
                    <a className="chapter-window__link" href={active.unit.url} target="_blank" rel="noopener noreferrer">
                      Facebook <span aria-hidden="true">↗</span><span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  )}
                  {active.unit.website && (
                    <a className="chapter-window__link chapter-window__link--solid" href={active.unit.website} target="_blank" rel="noopener noreferrer">
                      Website <span aria-hidden="true">↗</span><span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  )}
                </div>
              </FrameBorder>
              <button ref={closeRef} type="button" className="chapter-window__close" onClick={close} aria-label="Close">
                <X size={20} aria-hidden="true" />
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>,
      document.body)}
    </>
  );
}
