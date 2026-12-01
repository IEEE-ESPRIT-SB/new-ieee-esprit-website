"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { usePegasusReady } from "../components/pegasus-loader/PegasusLoader";
import { useAfterIntro } from "../components/pegasus-loader/useAfterIntro";
import SiteNav from "../components/navbar/EditorialNav";
import Grainient from "../components/reactbits/Grainient";
import GridMotion from "../components/reactbits/GridMotion";
import MicroSlats from "../components/reactbits/MicroSlats";
import FlexCarousel from "../components/reactbits/FlexCarousel";
import Galaxy from "../components/reactbits/Galaxy";
import TextPathMarquee from "../components/fx/TextPathMarquee";
import TextReveal3D from "../components/fx/TextReveal3D";
import Silk from "../components/reactbits/Silk";
import DotGrid from "../components/reactbits/DotGrid";
import InitiativeCards from "../components/home/InitiativeCards";
import ChapterFolders from "../components/home/ChapterFolders";
import EventsBrowser from "../components/home/EventsBrowser";
import TeamSection from "../components/home/TeamSection";
import FindUs from "../components/home/FindUs";
import { awards } from "../data/awards";
import { GRID_PHOTOS, REASONS, brand, icon, light } from "../components/home/homeData";
import "./home.css";

// Darker IEEE tones (Dark Blue, deep IEEE Blue, Dark Red) so the photo reads through.
const HERO_COLORS = ["#00142b", "#002855", "#00466e", "#5c0a1e"];
const HERO_STATS = [
  { v: "315+", l: "Members" },
  { v: "6", l: "Chapters" },
  { v: "2", l: "Groups" },
  { v: "170+", l: "Activities / Year" },
];
const SOCIALS = [
  { href: "https://www.facebook.com/IEEEESPRIT", label: "Facebook", icon: icon("facebook") },
  { href: "https://www.instagram.com/ieee.esprit.sb/", label: "Instagram", icon: icon("instagram") },
  { href: "https://www.linkedin.com/company/ieee-esprit-sb/", label: "LinkedIn", icon: icon("linkedin") },
];
const AWARD_ITEMS = awards.map((a) => ({ src: a.image, alt: a.title, title: `${a.year} · ${a.title}` }));
// Galaxy stars: IEEE Blue 50% tint, white, IEEE Blue and a little IEEE Red tint.
const STAR_COLORS = ["#80b1cd", "#ffffff", "#00629b", "#dd8697"];
const ease = [0.16, 1, 0.3, 1];

function Reveal({ children, delay = 0, className = "", as: Tag = motion.div }) {
  const reduceMotion = useReducedMotion();
  return (
    <Tag
      className={className}
      initial={reduceMotion ? false : { opacity: 0, y: 36 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 0.8, delay, ease }}
    >
      {children}
    </Tag>
  );
}

function SectionHead({ eyebrow, title, lede, align = "center" }) {
  return (
    <div className={`home-head home-head--${align}`}>
      <Reveal><p className="home-eyebrow">{eyebrow}</p></Reveal>
      <TextReveal3D text={title} className="home-title" />
      {lede && <Reveal delay={0.15}><p className="home-lede">{lede}</p></Reveal>}
    </div>
  );
}

export default function Home() {
  usePegasusReady();
  const reduceMotion = useReducedMotion();
  // Heavy WebGL effects start only once the intro has finished.
  const fx = useAfterIntro();
  const enter = (delay) => ({
    initial: reduceMotion ? false : { opacity: 0, y: 28 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.8, delay, ease },
  });

  return (
    <>
      <SiteNav />
      <main id="main-content" className="home-main">
        {/* 1. Hero ------------------------------------------------------ */}
        <section id="home" className="hero">
          <img className="hero__photo" src={brand["hero-crowd"]?.src} alt="" aria-hidden="true" fetchPriority="high" />
          {fx && <Grainient className="hero__gradient" colors={HERO_COLORS} speed={0.45} grainAmount={0.06} />}
          <div className="hero__veil" aria-hidden="true" />
          <img className="hero__flare" src={light(0)} alt="" aria-hidden="true" />

          <div className="hero__content">
            <motion.p className="hero__kicker" {...enter(0.1)}>IEEE ESPRIT Student Branch</motion.p>
            <motion.h1 className="hero__title" {...enter(0.2)}>
              <span className="pill pill--blue">One</span> Name, One <span className="pill pill--red">Legend</span>
            </motion.h1>
            <motion.p className="hero__lede" {...enter(0.3)}>
              One of the largest student branches in the IEEE Tunisia Section and in Region 8. Founded in 2017, we
              empower ESPRIT students through six chapters, two groups, technical excellence, and community impact.
            </motion.p>
            <motion.div className="hero__actions" {...enter(0.4)}>
              <a href="#about" className="cta cta--primary">Discover Us <ArrowRight size={18} aria-hidden="true" /></a>
              <a href="#events" className="cta cta--ghost">Explore Events</a>
            </motion.div>
            <motion.dl className="hero__stats" {...enter(0.55)}>
              {HERO_STATS.map((s) => (
                <div key={s.l} className="hero__stat">
                  <dt>{s.l}</dt>
                  <dd>{s.v}</dd>
                </div>
              ))}
            </motion.dl>
          </div>

          <motion.ul className="hero__socials" {...enter(0.7)}>
            {SOCIALS.map((s) => (
              <li key={s.label}>
                <a href={s.href} target="_blank" rel="noopener noreferrer" aria-label={`${s.label} (opens in a new tab)`}>
                  <img src={s.icon} alt="" />
                </a>
              </li>
            ))}
          </motion.ul>
        </section>

        {/* 2. Values on a wave ------------------------------------------- */}
        <TextPathMarquee className="home-wave" words={["Innovation", "Leadership", "Impact", "Community", "Excellence"]} />

        {/* 3. What we do -------------------------------------------------- */}
        <section id="about" className="build">
          <div className="build__wall" aria-hidden="true">
            {fx && <GridMotion items={GRID_PHOTOS} rows={5} aspectRatio={1.55} gap={14} radius={22} angle={-10} speed={20} dim={0.55} />}
            <div className="build__wall-veil" />
          </div>
          <div className="build__intro">
            <SectionHead
              eyebrow="What we do"
              title="Building the Future Together"
              lede="A full ecosystem of learning, building, and competing, designed to turn ESPRIT students into engineers who lead with impact."
            />
          </div>
          <div className="home-container build__cards">
            <InitiativeCards />
          </div>
        </section>

        {/* 4. Why us -------------------------------------------------------- */}
        <section className="why">
          <div className="why__slats" aria-hidden="true">
            {fx && <MicroSlats color="#00629b" backgroundColor="#030a17" glintColor="#80b1cd" preset="tide" />}
          </div>
          <div className="home-container why__layout">
            <div className="why__intro">
              <SectionHead
                align="left"
                eyebrow="Why IEEE ESPRIT SB"
                title="Where Ambition Meets Opportunity"
                lede="More than a student branch: a community, a launchpad, and a place to grow your technical and leadership potential."
              />
            </div>
            <ol className="why__list">
              {REASONS.map((r, i) => (
                <Reveal key={r.title} as={motion.li} className="why__item" delay={i * 0.12}>
                  <span className="why__num" aria-hidden="true">0{i + 1}</span>
                  {r.gem && <img className="why__gem" src={r.gem} alt="" aria-hidden="true" />}
                  <h3 className="why__title">{r.title}</h3>
                  <p className="why__text">{r.description}</p>
                </Reveal>
              ))}
            </ol>
          </div>
        </section>

        {/* 5. Events (all events, search, filters, pages) --------------- */}
        <section id="events" className="home-section latest">
          <div className="latest__silk" aria-hidden="true">
            {fx && (
              <Silk
                color="#0a2c52"
                sheenColor="#80b1cd"
                speed={3}
                scale={1.1}
                noiseIntensity={0.8}
                sheen={0.35}
                glow={0.25}
                rotation={0.3}
                mouseInteraction={false}
                clickRipple={false}
              />
            )}
          </div>
          <div className="home-container latest__inner">
            <SectionHead align="left" eyebrow="Events" title="From Workshops to the Big Stage" lede="Real events. Real impact. Real community. Search every event we have organized." />
            <EventsBrowser />
          </div>
        </section>

        {/* 6. Chapters ------------------------------------------------------ */}
        <section id="units" className="home-section chapters">
          <div className="home-container">
            <SectionHead
              eyebrow="Chapters & groups"
              title="Six Chapters, Two Groups, One Branch"
              lede="Open a folder to meet a chapter: what it does, its numbers, and where to follow it."
            />
            <ChapterFolders />
          </div>
        </section>

        {/* 7. Executive Committee ------------------------------------------ */}
        <section id="team" className="home-section team-section">
          <div className="team-section__dots" aria-hidden="true">
            {fx && (
              <DotGrid
                dotSize={4}
                gap={22}
                baseColor="#0a1d33"
                activeColor="#80b1cd"
                proximity={150}
                glow={0.6}
                clickShock={false}
              />
            )}
          </div>
          <div className="home-container team-section__inner">
            <TeamSection
              intro={
                <SectionHead
                  align="left"
                  eyebrow="Executive Committee"
                  title="The Team Behind the Branch"
                  lede="Meet the officers leading IEEE ESPRIT Student Branch this year. Reach out to any of us directly."
                />
              }
            />
          </div>
        </section>

        {/* 8. Awards -------------------------------------------------------- */}
        <section id="awards" className="home-section awards-flex">
          <div className="home-container">
            <SectionHead
              eyebrow="Awards & recognition"
              title="A Track Record of Excellence"
              lede="Recognition from the IEEE Tunisia Section and Region 8."
            />
          </div>
          <div className="awards-flex__stage">
            {/* Gentler than the default "liquid" look: the "arch" preset with
                half the bend, little colour fringing and no wheel capture,
                so the page keeps scrolling normally over it. */}
            {fx && (
              <FlexCarousel
                items={AWARD_ITEMS}
                preset="arch"
                intro="fade"
                cardHeight={0.56}
                gap={18}
                radius={24}
                bend={0.16}
                reach={0.3}
                dispersion={0.08}
                squeeze={0.1}
                autoplay
                interval={5}
                captureWheel={false}
              />
            )}
          </div>
          <p className="awards-flex__hint">Drag, or use the ← → keys</p>
        </section>

        {/* 9. Find us ----------------------------------------------------------- */}
        <section id="contact" className="home-section">
          <div className="home-container">
            <FindUs
              intro={
                <SectionHead
                  align="left"
                  eyebrow="Find us"
                  title="We're Located in ESPRIT, Obviously!"
                  lede="Check if we're neighbours!"
                />
              }
            />
          </div>
        </section>

        {/* 10. Call to action ------------------------------------------------ */}
        <section className="home-section closing">
          <div className="closing__galaxy" aria-hidden="true">
            {fx && (
              <Galaxy
                starColors={STAR_COLORS}
                density={1.2}
                glowIntensity={0.4}
                twinkleIntensity={0.4}
                starSpeed={0.4}
                rotationSpeed={0.06}
                mouseRepulsion
                repulsionStrength={1.5}
                clickWarp={false}
                transparent
              />
            )}
          </div>
          <div className="home-container closing__inner">
            <SectionHead
              eyebrow="Join the community"
              title="Ready to Make an Impact?"
              lede="Become part of the largest IEEE student branch in Tunisia and Region 8. Learn, build, compete, and grow with us."
            />
            <Reveal delay={0.2} className="hero__actions">
              <a href="https://www.facebook.com/IEEEESPRIT" target="_blank" rel="noopener noreferrer" className="cta cta--primary">
                Get in Touch <ArrowRight size={18} aria-hidden="true" />
              </a>
              <a href="#units" className="cta cta--ghost">Explore Units</a>
            </Reveal>
          </div>
        </section>
      </main>
    </>
  );
}
