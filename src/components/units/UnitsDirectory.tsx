'use client';
import { useMemo, useState, type CSSProperties } from 'react';
import Image from 'next/image';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Facebook,
  Globe,
  Target,
  Users,
  Zap,
} from 'lucide-react';
import unitsData from '../../app/units/units.json';
import '../../app/units/units.scss';

interface Unit {
  name: string;
  subName: string;
  description: string;
  url: string;
  website: string;
  numberOfMembers: number;
  numberOfActivities: number;
  foundation: string;
  color: string;
  logo?: string;
}

const pad = (value: number) => String(value).padStart(2, '0');
const unitColorStyle = (color: string) => ({ '--unit-color': color }) as CSSProperties;

export default function UnitsDirectory() {
  const [activeIndex, setActiveIndex] = useState(0);

  const units = useMemo(
    () => Object.entries(unitsData as Record<string, Unit>).map(([key, unit], index) => ({ key, unit, index })),
    []
  );

  const active = units[activeIndex];

  const selectUnit = (index: number) => {
    setActiveIndex((index + units.length) % units.length);
  };

  const handleTabKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault();
      selectUnit(index + 1);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault();
      selectUnit(index - 1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      selectUnit(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      selectUnit(units.length - 1);
    }
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 42 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, delay: 0.25 }}
      className="units-directory editorial-shell"
      aria-labelledby="units-directory-title"
    >
      <div className="units-directory__heading">
        <span className="units-directory__section-number" aria-hidden="true">
          {pad(units.length)}
        </span>
        <div>
          <h2 id="units-directory-title">Chapters and groups</h2>
          <p>Pick a chapter to see what it does and how to join.</p>
          <a
            className="units-directory__branch-link"
            href="https://esprit.ieee.tn/"
            target="_blank"
            rel="noopener noreferrer"
          >
            IEEE ESPRIT Student Branch <ExternalLink aria-hidden="true" />
          </a>
        </div>
      </div>

      <div
        role="tablist"
        aria-label="Choose a chapter or group"
        className="units-directory__mobile-tabs"
      >
        {units.map(({ key, unit, index }) => (
          <button
            key={`mobile-${key}`}
            id={`unit-tab-mobile-${key}`}
            type="button"
            role="tab"
            aria-selected={index === activeIndex}
            aria-controls="unit-detail-panel"
            className={`units-directory__mobile-tab${index === activeIndex ? ' is-active' : ''}`}
            style={unitColorStyle(unit.color)}
            onClick={() => selectUnit(index)}
            onKeyDown={(event) => handleTabKeyDown(event, index)}
          >
            {unit.name}
          </button>
        ))}
      </div>

      <div className="units-directory__layout">
        <ul role="tablist" aria-label="Choose a chapter or group" className="units-directory__list">
          {units.map(({ key, unit, index }) => {
            const isActive = index === activeIndex;
            return (
              <li key={key}>
                <button
                  id={`unit-tab-${key}`}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-controls="unit-detail-panel"
                  tabIndex={isActive ? 0 : -1}
                  className={`units-directory__list-tab${isActive ? ' is-active' : ''}`}
                  style={unitColorStyle(unit.color)}
                  onClick={() => selectUnit(index)}
                  onKeyDown={(event) => handleTabKeyDown(event, index)}
                >
                  <span className="units-directory__list-number">{pad(index + 1)}</span>
                  <span className="units-directory__list-copy">
                    <strong>{unit.name}</strong>
                    <small>{unit.subName}</small>
                  </span>
                  <ArrowRight className="units-directory__list-arrow" aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>

        <div className="units-directory__panel-shell">
          <span className="units-directory__offset" aria-hidden="true" />
          <section
            id="unit-detail-panel"
            role="tabpanel"
            aria-label={`${active.unit.name} details`}
            className="units-directory__panel"
            style={unitColorStyle(active.unit.color)}
          >
            <div className="units-directory__panel-wash" aria-hidden="true" />
            <span className="units-directory__ghost-number" aria-hidden="true">
              {pad(active.index + 1)}
            </span>
            <span className="units-directory__corner units-directory__corner--tl" aria-hidden="true" />
            <span className="units-directory__corner units-directory__corner--br" aria-hidden="true" />

            <AnimatePresence mode="wait">
              <motion.div
                key={active.key}
                className="units-directory__panel-inner"
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.28, ease: 'easeOut' }}
              >
                <div className="units-directory__panel-top">
                  {active.unit.logo ? (
                    <Image
                      className="units-directory__logo"
                      src={active.unit.logo}
                      alt={`${active.unit.name} logo`}
                      width={160}
                      height={160}
                    />
                  ) : (
                    <span className="units-directory__logo units-directory__logo--fallback">
                      <Zap aria-hidden="true" />
                    </span>
                  )}

                  <div className="units-directory__panel-nav">
                    <span className="units-directory__counter">
                      {pad(active.index + 1)} / {pad(units.length)}
                    </span>
                    <button
                      type="button"
                      aria-label="Previous chapter or group"
                      onClick={() => selectUnit(activeIndex - 1)}
                    >
                      <ChevronLeft aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label="Next chapter or group"
                      onClick={() => selectUnit(activeIndex + 1)}
                    >
                      <ChevronRight aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="units-directory__panel-copy">
                  <h3>{active.unit.name}</h3>
                  <p className="units-directory__panel-subtitle">{active.unit.subName}</p>
                  <p className="units-directory__panel-description">{active.unit.description}</p>

                  <div className="units-directory__panel-meta">
                    <span>
                      <Users aria-hidden="true" /> {active.unit.numberOfMembers} members
                    </span>
                    <span>
                      <Target aria-hidden="true" /> {active.unit.numberOfActivities} activities
                    </span>
                    {active.unit.foundation && (
                      <span>
                        <Calendar aria-hidden="true" /> Founded {active.unit.foundation}
                      </span>
                    )}
                  </div>

                  <div className="units-directory__panel-actions">
                    {active.unit.website ? (
                      <a
                        className="units-directory__primary-action"
                        href={active.unit.website}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <span>Visit website</span>
                        <ArrowRight aria-hidden="true" />
                      </a>
                    ) : active.unit.url ? (
                      <a
                        className="units-directory__primary-action"
                        href={active.unit.url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <span>Join on Facebook</span>
                        <ExternalLink aria-hidden="true" />
                      </a>
                    ) : (
                      <span className="units-directory__primary-action is-disabled">
                        <span>Details coming soon</span>
                        <ArrowRight aria-hidden="true" />
                      </span>
                    )}

                    {active.unit.website && (
                      <a
                        className="units-directory__icon-action"
                        href={active.unit.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${active.unit.name} website`}
                      >
                        <Globe aria-hidden="true" />
                      </a>
                    )}
                    {active.unit.url && (
                      <a
                        className="units-directory__icon-action"
                        href={active.unit.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${active.unit.name} Facebook`}
                      >
                        <Facebook aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </section>
        </div>
      </div>
    </motion.section>
  );
}
