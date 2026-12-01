"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { X } from "lucide-react";
import GlareHover from "../reactbits/GlareHover";
import { INITIATIVES } from "./homeData";
import "./InitiativeCards.css";

/**
 * Initiative cards that morph into a full window (our own take on "modal
 * cards"): shared-layout animation from card to dialog, photo strip inside,
 * Escape / backdrop / close button dismiss and focus returns to the card.
 */
export default function InitiativeCards() {
  const [openKey, setOpenKey] = useState(null);
  const [portalReady, setPortalReady] = useState(false);
  useEffect(() => setPortalReady(true), []);
  const reduceMotion = useReducedMotion();
  const triggerRef = useRef(null);
  const closeRef = useRef(null);
  const open = INITIATIVES.find((i) => i.key === openKey);
  const layout = reduceMotion ? undefined : (key, part) => `initiative-${key}-${part}`;

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === "Escape") setOpenKey(null); };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    closeRef.current?.focus({ preventScroll: true });
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      triggerRef.current?.focus({ preventScroll: true });
    };
  }, [open]);

  return (
    <>
      <div className="initiatives">
        {INITIATIVES.map((item, index) => (
          <motion.button
            key={item.key}
            type="button"
            className="initiative-card"
            layoutId={layout?.(item.key, "card")}
            onClick={(e) => { triggerRef.current = e.currentTarget; setOpenKey(item.key); }}
            initial={reduceMotion ? false : { opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.6, delay: index * 0.08, ease: [0.16, 1, 0.3, 1] }}
            aria-haspopup="dialog"
          >
            <GlareHover className="initiative-glare" width="100%" height="100%" borderRadius="28px" glareOpacity={0.35} glareSize={45}>
              <motion.img layoutId={layout?.(item.key, "photo")} className="initiative-card__photo" src={item.photos[0]?.sm} alt="" />
              <span className="initiative-card__shade" aria-hidden="true" />
              {item.icon && <img className="initiative-card__icon" src={item.icon} alt="" aria-hidden="true" />}
              <span className="initiative-card__index" aria-hidden="true">0{index + 1}</span>
              <motion.span layoutId={layout?.(item.key, "title")} className="initiative-card__title">{item.title}</motion.span>
              <span className="initiative-card__hint">Open <span aria-hidden="true">↗</span></span>
            </GlareHover>
          </motion.button>
        ))}
      </div>

      {portalReady && createPortal(
      <AnimatePresence>
        {open && (
          <div className="initiative-modal" role="dialog" aria-modal="true" aria-labelledby={`initiative-title-${open.key}`}>
            <motion.div
              className="initiative-modal__backdrop"
              onClick={() => setOpenKey(null)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            />
            <motion.article className="initiative-modal__panel" layoutId={layout?.(open.key, "card")}>
              <motion.img layoutId={layout?.(open.key, "photo")} className="initiative-modal__hero" src={open.photos[0]?.src} alt="" />
              <div className="initiative-modal__body">
                {open.icon && <img className="initiative-modal__icon" src={open.icon} alt="" aria-hidden="true" />}
                <motion.h3 layoutId={layout?.(open.key, "title")} id={`initiative-title-${open.key}`} className="initiative-modal__title">
                  {open.title}
                </motion.h3>
                <motion.p
                  className="initiative-modal__text"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0, transition: { delay: 0.2 } }}
                  exit={{ opacity: 0 }}
                >
                  {open.description}
                </motion.p>
                <motion.ul
                  className="initiative-modal__strip"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1, transition: { delay: 0.28 } }}
                  exit={{ opacity: 0 }}
                >
                  {open.photos.slice(1).map((p) => (
                    <li key={p.src}><img src={p.sm} alt="" loading="lazy" /></li>
                  ))}
                </motion.ul>
              </div>
              <button ref={closeRef} type="button" className="initiative-modal__close" onClick={() => setOpenKey(null)} aria-label="Close">
                <X size={20} aria-hidden="true" />
              </button>
            </motion.article>
          </div>
        )}
      </AnimatePresence>,
      document.body)}
    </>
  );
}
