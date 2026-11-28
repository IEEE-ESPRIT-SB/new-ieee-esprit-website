"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import SiteNav from "../components/navbar/EditorialNav";
import MagneticButton from "../components/ui/MagneticButton";
import { FadeIn, Reveal } from "../components/ui/Reveal";
import "./hero.css";
import "./home.css";

const PegasusIntro = dynamic(() => import("../components/three/PegasusIntro"), {
  ssr: false,
});

gsap.registerPlugin(ScrollTrigger);

/*
 * The Pegasus is no longer mounted here. One figure flies for the whole site,
 * from the global `PegasusOverlay` layer (see `src/app/layout.jsx`), so the home
 * page does not need a second copy of the same mark. `PegasusFigure` is still
 * in the repo: import it and its CSS here, render it inside `.hero-stage__art`,
 * and restore the pinned timeline in the effect below to bring the dive back.
 */

const FACTS = [
  { index: "01", label: "Founded", value: "2017" },
  { index: "02", label: "Members", value: "1200+" },
  { index: "03", label: "Units", value: "08" },
];

// Mirrors the eight entries in `src/assets/units.json`. `IIP` is a single unit
// that brings together the IAS, IES and PES societies.
const CHAPTERS = [
  "AESS / MTT-S",
  "CIS",
  "CS",
  "EMBS",
  "IIP",
  "RAS",
  "SIGHT",
  "WIE",
];

const INDEX = [
  {
    index: "01",
    title: "About us",
    href: "/about_us",
    copy: "The executive committee, the statistics, and where to find us on campus.",
  },
  {
    index: "02",
    title: "Events",
    href: "/events",
    copy: "Fifty-one events across workshops, competitions and community gatherings.",
  },
  {
    index: "03",
    title: "Units",
    href: "/units",
    copy: "Eight chapters, each with its own programme.",
  },
];

export default function Home() {
  const [introRevealed, setIntroRevealed] = useState(false);
  const [introDone, setIntroDone] = useState(false);
  const heroRef = useRef(null);
  const introRef = useRef(null);

  useEffect(() => {
    if (!introDone) return undefined;
    const hero = heroRef.current;
    const intro = introRef.current;
    if (!hero || !intro) return undefined;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;

    const ctx = gsap.context(() => {
      // The page content arrives once the hero has been left behind. Without a
      // figure to dive with, there is nothing to pin: the hero simply scrolls
      // away and the flying layer keeps going above it.
      gsap.fromTo(
        intro,
        { y: 70, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.9,
          ease: "power2.out",
          scrollTrigger: {
            trigger: intro,
            start: "top 88%",
            once: true,
          },
        }
      );
    }, hero);

    // Fonts can settle after mount and move the trigger.
    const refresh = () => ScrollTrigger.refresh();
    if (document.fonts?.ready) document.fonts.ready.then(refresh);
    window.addEventListener("load", refresh);

    return () => {
      window.removeEventListener("load", refresh);
      ctx.revert();
    };
  }, [introDone]);


  return (
    <>
      <PegasusIntro
        onReveal={() => setIntroRevealed(true)}
        onComplete={() => setIntroDone(true)}
      />

      <SiteNav />

      <main
        ref={heroRef}
        className="hero-stage"
        style={{
          opacity: introRevealed ? 1 : 0,
          transition: introRevealed ? "none" : "opacity 0.2s ease-out",
        }}
      >
        {/* Ambient bloom where the hero mark used to sit. The only Pegasus on
            the site is the flying layer, mounted once in the root layout. */}
        <div className="hero-stage__art" aria-hidden="true">
          <div className="hero-stage__glow" />
        </div>

        <div className="editorial-shell hero-stage__inner">
          {introDone ? (
            <>
              <div className="hero-stage__eyebrow">
                <FadeIn delay={0.15} className="label" style={{ marginTop: "0.75rem" }}>
                  Est.&nbsp;2017
                  <br />
                  Tunisia&nbsp;Section&nbsp;&amp;&nbsp;Region&nbsp;8
                </FadeIn>

                <FadeIn delay={0} y={16}>
                  <h1
                    className="hero-stage__title display-xl"
                    aria-label="IEEE ESPRIT Student Branch"
                    data-pegasus-anchor="true"
                  >
                    <span className="hero-stage__line">IEEE ESPRIT</span>
                    <span className="hero-stage__line hero-stage__line--indent">Student Branch</span>
                  </h1>
                </FadeIn>
              </div>

              <FadeIn delay={0.55} className="hero-stage__foot">
                <p className="body-dim hero-stage__lede">
                  IEEE ESPRIT Student Branch is the largest student branch in the IEEE Tunisia Section
                  and in Region 8. Founded in 2017, it now runs eight chapters and more than a
                  hundred and seventy activities a year.
                </p>

                <dl className="hero-stage__facts">
                  {FACTS.map((fact) => (
                    <div key={fact.index}>
                      <dt className="label">
                        <span className="hero-stage__fact-index" style={{ marginRight: "0.5rem" }}>
                          {fact.index}
                        </span>
                        {fact.label}
                      </dt>
                      <dd className="hero-stage__fact-value">{fact.value}</dd>
                    </div>
                  ))}
                </dl>
              </FadeIn>

              <FadeIn delay={0.75} className="hero-stage__actions">
                <MagneticButton href="/about_us" label="About us" cursor="Go" variant="solid" />
                <MagneticButton href="/units" label="Our units" cursor="Go" />
                <MagneticButton href="/events" label="Events" cursor="Go" />
              </FadeIn>

              <FadeIn delay={0.95} className="hero-stage__scroll">
                <span className="hero-stage__scroll-track" aria-hidden="true">
                  <span className="hero-stage__scroll-mark" />
                </span>
                <span className="label">Scroll</span>
              </FadeIn>
            </>
          ) : (
            <div className="hero-stage__eyebrow" aria-hidden="true" style={{ visibility: "hidden" }}>
              <h1 className="hero-stage__title display-xl">
                <span className="hero-stage__line">IEEE ESPRIT</span>
                <span className="hero-stage__line hero-stage__line--indent">Student Branch</span>
              </h1>
            </div>
          )}
        </div>
      </main>

      <section ref={introRef} className="home-intro editorial-section">
        <div className="editorial-shell">
          <div className="editorial-heading">
            <Reveal>
              <p className="home-intro__lede">
                We are the <em>largest</em> student branch in the IEEE Tunisia Section and in
                Region&nbsp;8.
              </p>
            </Reveal>

            <Reveal delay={0.1}>
              <p className="body-dim home-intro__body">
                Founded in 2017, IEEE ESPRIT Student Branch has grown into eight chapters,
                running more than a hundred and seventy activities a year.
              </p>
            </Reveal>

            <Reveal delay={0.2}>
              <ul className="home-intro__chapters" aria-label="Chapters">
                {CHAPTERS.map((chapter) => (
                  <li key={chapter} className="home-intro__chapter">
                    {chapter}
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>

          <Reveal delay={0.3} className="home-intro__note">
            <p className="label">In short</p>
            <p className="body-dim">
              Eight chapters, one branch, and a calendar of workshops, competitions and
              community events maintained by student volunteers.
            </p>
          </Reveal>

          <nav className="home-index" aria-label="Site sections">
            {INDEX.map((cell) => (
              <a
                key={cell.href}
                href={cell.href}
                className="home-index__cell"
                data-cursor="Go"
              >
                <span className="home-index__index label label-accent">{cell.index}</span>
                <span className="home-index__title">{cell.title}</span>
                <span className="home-index__copy body-dim">{cell.copy}</span>
              </a>
            ))}
          </nav>
        </div>
      </section>
    </>
  );
}
