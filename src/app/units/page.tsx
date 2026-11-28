'use client';
import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ExternalLink, Users, Calendar, Globe, ArrowRight, Sparkles, Zap, Target } from 'lucide-react';
import Preloader from '../../components/Preloader';
import SiteNav from '../../components/navbar/EditorialNav';
import unitsData from './units.json';
import { ensureContrast, readableTextOn } from '../../lib/color';
import useContentReady from '../../lib/useContentReady';
import './units.scss';

// The card surface the unit colours sit on, used to verify contrast. Teal sits
// closest to the middle of the luminance range, so it is the hardest case to
// keep legible and is what the target below is tuned against.
const CARD_BG = [0x12, 0x13, 0x2e];

/** Composites `hex` at `alpha` over the card, matching the button gradient. */
function mixOverCard(hex: string, alpha: number) {
  const n = parseInt(hex.replace('#', ''), 16);
  const channels = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v, i) =>
    Math.round(v * alpha + CARD_BG[i] * (1 - alpha))
  );
  return `#${channels.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

const cardHex = `#${CARD_BG.map((v) => v.toString(16).padStart(2, '0')).join('')}`;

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

export default function UnitsPage() {
  const [preloading, setPreloading] = useState(true);
  const [loadingComplete, setLoadingComplete] = useState(false);
  const contentReady = useContentReady();
  const [hoveredCard, setHoveredCard] = useState<string | null>(null);

  const units = useMemo(() => Object.entries(unitsData as Record<string, Unit>), []);

    useEffect(() => {
      if (!contentReady) return undefined;
      setPreloading(false);
      const completeTimer = setTimeout(() => setLoadingComplete(true), 150);
      return () => clearTimeout(completeTimer);
    }, [contentReady]);


  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.15,
        delayChildren: 0.3
      }
    }
  };

  const cardVariants = {
    hidden: {
      opacity: 0,
      y: 60,
      scale: 0.9,
      rotateX: 15
    },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      rotateX: 0,
      transition: {
        type: "spring" as const,
        stiffness: 100,
        damping: 15,
        duration: 0.8
      }
    }
  };

  const iconVariants = {
    hidden: { scale: 0, rotate: -180 },
    visible: {
      scale: 1,
      rotate: 0,
      transition: {
        type: "spring" as const,
        stiffness: 200,
        damping: 10,
        delay: 0.2
      }
    }
  };

  return (
    <>
      <AnimatePresence mode="wait">
        {preloading && <Preloader />}
      </AnimatePresence>

      <SiteNav />

      {/* Main Content */}
      <main className={`editorial-page ${loadingComplete ? 'loaded' : ''}`}>
        {/* Hero Section */}
        <motion.section
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: loadingComplete ? 1 : 0, y: loadingComplete ? 0 : 50 }}
          transition={{ duration: 1.2, delay: 0.3, ease: "easeOut" }}
          className="hero-section"
        >
          <div className="editorial-shell">
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 1, delay: 0.5 }}
              className="hero-badge"
            >
              <Sparkles size={18} aria-hidden="true" />
              <span>Discover our units</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 30, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 1.2, delay: 0.6, ease: "easeOut" }}
              className="hero-title display-xl"
            >
              Our Units
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 0.8 }}
              className="hero-subtitle body-dim"
            >
              Explore our various IEEE Technical Societies, each dedicated to a specialized area of
              engineering and technology.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8, delay: 1 }}
              className="stats-container"
            >
              <div className="stat-item">
                <div className="stat-number">{units.length}</div>
                <div className="stat-label">Units</div>
              </div>
              <div className="stat-item">
                <div className="stat-number">1200</div>
                <div className="stat-label">Members</div>
              </div>
              <div className="stat-item">
                <div className="stat-number">
                  {units.reduce((sum, [, unit]) => sum + unit.numberOfActivities, 0)}
                </div>
                <div className="stat-label">Activities</div>
              </div>
            </motion.div>
          </div>
        </motion.section>

        {/* Units Grid */}
        <motion.section
          variants={containerVariants}
          initial="hidden"
          animate={loadingComplete ? "visible" : "hidden"}
          className="units-grid editorial-shell"
        >
          {units.map(([key, unit]) => {
            // Society brand colours are mid-tones: several of them (RAS purple,
            // WIE purple, AESS blue) fall well below 4.5:1 on the card, so text
            // derived from them is lifted until it is readable. The primary
            // button is filled with the brand colour, so its label has to flip
            // to dark ink on the lighter brands instead of staying white.
            // Targets carry headroom because the rendered backdrop is the
            // composited card, not the flat token above.
            const subnameColor = ensureContrast(unit.color, cardHex, 5.4);
            // The button gradient ends on `unit.color` at 87% alpha over the
            // card, which is lighter than the raw colour. The label has to stay
            // readable on that lighter stop, so contrast is judged there.
            const primaryInk = readableTextOn(mixOverCard(unit.color, 0.87));

            return (
            <motion.div
              key={key}
              id={`unit-${key}`}
              variants={cardVariants}
              className={`unit-card ${hoveredCard === key ? 'hovered' : ''}`}
              onMouseEnter={() => setHoveredCard(key)}
              onMouseLeave={() => setHoveredCard(null)}
              style={{
                borderColor: hoveredCard === key ? unit.color + '40' : 'rgba(255, 255, 255, 0.15)',
                boxShadow: hoveredCard === key 
                  ? `0 25px 50px ${unit.color}25, 0 0 0 1px ${unit.color}20, inset 0 1px 0 rgba(255, 255, 255, 0.1)`
                  : '0 8px 32px rgba(0, 0, 0, 0.12)'
              }}
            >
              {/* Animated background gradient */}
              <motion.div
                className="card-bg-gradient"
                style={{
                  background: `radial-gradient(circle at 50% 0%, ${unit.color}15 0%, transparent 70%)`
                }}
              />

              {/* Card Header */}
              <div className="card-header">
                <motion.div
                  variants={iconVariants}
                  className={`unit-icon${unit.logo ? ' unit-icon--logo' : ''}`}
                  style={{
                    background: `linear-gradient(135deg, ${unit.color}20, ${unit.color}10)`,
                    border: `2px solid ${unit.color}30`
                  }}
                >
                  {unit.logo ? (
                    <img
                      className="unit-icon__logo"
                      src={unit.logo}
                      alt={`${unit.name} logo`}
                      loading="lazy"
                      decoding="async"
                    />
                  ) : (
                    <motion.div
                      animate={hoveredCard === key ? { rotate: 360 } : { rotate: 0 }}
                      transition={{ duration: 0.6, ease: "easeInOut" }}
                    >
                      <Zap size={28} style={{ color: unit.color }} />
                    </motion.div>
                  )}

                  {/* Animated shine effect */}
                  <motion.div
                    className="shine-effect"
                    style={{
                      transform: hoveredCard === key ? 'translateX(200%)' : 'translateX(-100%)'
                    }}
                  />
                </motion.div>

                <div>
                  <h2 className="unit-name">
                    {unit.name}
                  </h2>
                  <p className="unit-subname" style={{ color: subnameColor }}>
                    {unit.subName}
                  </p>
                </div>
              </div>

              {/* Card Content */}
              <div className="card-content">
                <p className="unit-description">
                  {unit.description.length > 150 
                    ? unit.description.substring(0, 150) + '...' 
                    : unit.description}
                </p>

                {/* Stats */}
                <div className="unit-stats">
                  <div className="stat">
                    <Users size={16} style={{ color: unit.color }} />
                    <div>{unit.numberOfMembers}</div>
                    <div>Members</div>
                  </div>
                  <div className="stat">
                    <Target size={16} style={{ color: unit.color }} />
                    <div>{unit.numberOfActivities}</div>
                    <div>Activity</div>
                  </div>
                  <div className="stat">
                    <Calendar size={16} style={{ color: unit.color }} />
                    <div>{unit.foundation}</div>
                    <div>founded</div>
                  </div>
                </div>
              </div>

              {/* Card Footer. Links are only rendered once a real URL exists,
                  so a unit awaiting its details never shows a dead button. */}
              <div className="card-footer">
                {unit.website && (
                  <motion.a
                    href={unit.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    style={{
                      background: `linear-gradient(135deg, ${unit.color}, ${unit.color}dd)`,
                      color: primaryInk
                    }}
                  >
                    <Globe size={16} />
                    Website
                  </motion.a>
                )}

                {unit.url && (
                  <motion.a
                    href={unit.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-secondary"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    style={{
                      border: `1px solid ${unit.color}40`
                    }}
                  >
                    <ExternalLink size={16} />
                    Facebook
                  </motion.a>
                )}
              </div>

              {/* Hover effect overlay */}
              <motion.div
                className="hover-overlay"
                style={{
                  background: `linear-gradient(135deg, ${unit.color}08, transparent)`
                }}
              />
            </motion.div>
            );
          })}
        </motion.section>

        {/* Call to Action */}
        <motion.section
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: loadingComplete ? 1 : 0, y: loadingComplete ? 0 : 50 }}
          transition={{ duration: 1, delay: 0.5 }}
          className="cta-section"
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.7 }}
            className="cta-container"
          >
            <h2>Join us!</h2>
            <p>Discover your passion and develop your skills within our IEEE units.</p>
            <motion.a
              href="https://www.facebook.com/IEEE.ESPRIT.SB/"
              target="_blank"
              rel="noopener noreferrer"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="cta-button"
            >
              learn more
              <ArrowRight size={20} />
            </motion.a>
          </motion.div>
        </motion.section>
      </main>
    </>
  );
}
