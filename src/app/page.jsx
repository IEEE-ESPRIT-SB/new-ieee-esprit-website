"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ChevronDown, Cpu, Facebook, Globe, Instagram, Linkedin, Network, Trophy, Users, Calendar, MapPin } from "lucide-react";
import { usePegasusReady } from "../components/pegasus-loader/PegasusLoader";
import SiteNav from "../components/navbar/EditorialNav";
import Container from "../components/shared/Container";
import Section from "../components/shared/Section";
import SectionHeader from "../components/shared/SectionHeader";
import ScrollReveal from "../components/shared/ScrollReveal";
import StatCard from "../components/shared/StatCard";
import GradientBlob from "../components/shared/GradientBlob";
import Button from "../components/shared/Button";
import NetworkCanvas from "../components/ui/NetworkCanvas";
import UnitsDirectory from "../components/units/UnitsDirectory";
import AwardsGallery from "../components/awards/AwardsGallery";
import eventsData from "../assets/events.json";
import "./home.css";

const STATS = [
  { value: 315, suffix: "+", label: "Members", description: "Active student members across all chapters" },
  { value: 8, suffix: "", label: "Chapters", description: "Technical and affinity chapters" },
  { value: 170, suffix: "+", label: "Activities", description: "Workshops, competitions and events yearly" },
  { value: 2017, suffix: "", label: "Founded", description: "Serving ESPRIT students since 2017" },
];

const INITIATIVES = [
  { icon: Cpu, title: "Technical Workshops", description: "Hands-on sessions in AI, embedded systems, software, robotics, and emerging technologies led by students and industry experts.", color: "#00629b" },
  { icon: Trophy, title: "Competitions", description: "Hackathons, coding challenges, and engineering contests that push members to build, compete, and excel.", color: "#4089b4" },
  { icon: Globe, title: "Community Impact", description: "Outreach, humanitarian technology, and initiatives that use engineering skills for real social good.", color: "#80b1cd" },
  { icon: Network, title: "Professional Network", description: "Connections with IEEE Tunisia Section, Region 8, industry partners, and a global community of engineers.", color: "#80b1cd" },
];

const REASONS = [
  { icon: Network, title: "Regional Impact", description: "The largest student branch in the IEEE Tunisia Section and Region 8, with a track record of excellence and recognition.", color: "#00629b" },
  { icon: Cpu, title: "Learn by Building", description: "From workshops to real projects, members gain practical skills across multiple technical domains and IEEE societies.", color: "#4089b4" },
  { icon: Users, title: "A Driven Community", description: "Join hundreds of passionate students, collaborate across six chapters and two groups, and grow as an engineer and leader.", color: "#80b1cd" },
];

export default function Home() {
  usePegasusReady();
  const reduceMotion = useReducedMotion();
  const featured = (Array.isArray(eventsData) ? eventsData : []).filter((e) => e.img).slice(0, 3);

  return (
    <>
      <SiteNav />
      <main id="main-content" className="home-main">
        {/* Hero */}
        <section className="home-hero">
          <div className="home-hero__media" aria-hidden="true">
            <div className="home-hero__photo" />
            <div className="home-hero__shade" />
            <NetworkCanvas />
          </div>
          <div aria-hidden="true" className="home-hero__grid mesh-grid" />
          <GradientBlob color="accent" size="xl" className="home-hero__blob home-hero__blob--a" />
          <GradientBlob color="blue" size="xl" className="home-hero__blob home-hero__blob--b" />
          <GradientBlob color="violet" size="md" className="home-hero__blob home-hero__blob--c" />
          <div aria-hidden="true" className="wash-vignette" />

          <motion.div
            className="home-hero__socials"
            initial={reduceMotion ? false : { opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.35 }}
          >
            <span className="home-hero__socials-line" aria-hidden="true" />
            <a href="https://www.facebook.com/IEEE.ESPRIT.SB/" target="_blank" rel="noopener noreferrer" aria-label="Facebook (opens in a new tab)"><Facebook size={15} aria-hidden="true" /></a>
            <a href="https://www.instagram.com/ieee.esprit.sb/" target="_blank" rel="noopener noreferrer" aria-label="Instagram (opens in a new tab)"><Instagram size={15} aria-hidden="true" /></a>
            <a href="https://www.linkedin.com/company/ieee-esprit-sb/" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn (opens in a new tab)"><Linkedin size={15} aria-hidden="true" /></a>
          </motion.div>

          <Container size="mid" className="home-hero__content">
            <motion.p
              className="home-hero__kicker"
              initial={reduceMotion ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.12 }}
            >
              <span className="home-hero__kicker-word home-hero__kicker-word--blue">One</span>{" "}
              Name, One{" "}
              <span className="home-hero__kicker-word home-hero__kicker-word--red">Legend</span>
            </motion.p>

            <motion.h1
              className="home-hero__title"
              initial={reduceMotion ? false : { opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.18 }}
            >
              <span className="home-hero__title-brand">IEEE ESPRIT</span>
              <span className="home-hero__title-accent gradient-text"> STUDENT BRANCH</span>
            </motion.h1>

            <motion.p
              className="home-hero__subtitle"
              initial={reduceMotion ? false : { opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.26 }}
            >
              one of the largest student branch in the IEEE Tunisia Section and in Region 8. Founded in 2017, we empower ESPRIT students through six chapters, two groups, technical excellence, and community impact.
            </motion.p>

            <motion.div
              className="home-hero__actions"
              initial={reduceMotion ? false : { opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.34 }}
            >
              <Button to="/about_us" variant="primary" glow>Discover Us <ArrowRight size={18} aria-hidden="true" /></Button>
              <Button to="/events" variant="ghost">Explore Events</Button>
            </motion.div>

            <motion.div
              className="home-hero__stats"
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.5 }}
            >
              {[{ v: "315+", l: "Members" }, { v: "6", l: "Chapters" }, { v: "2", l: "Groups" }, { v: "170+", l: "Activities/Year" }].map((s) => (
                <div key={s.l} className="home-hero__stat">
                  <div className="home-hero__stat-value">{s.v}</div>
                  <div className="home-hero__stat-label">{s.l}</div>
                </div>
              ))}
            </motion.div>
          </Container>

          <motion.div
            aria-hidden="true"
            className="home-hero__scroll"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1 }}
          >
            <span className="home-hero__scroll-text">Scroll</span>
            <ChevronDown size={16} className="home-hero__scroll-icon" />
          </motion.div>

          <div className="home-hero__marquee" aria-hidden="true">
            <div className="marquee-track">
              <span>Innovation <b>•</b> Leadership <b>•</b> Impact <b>•</b> Community <b>•</b> Excellence <b>•</b></span>
              <span>Innovation <b>•</b> Leadership <b>•</b> Impact <b>•</b> Community <b>•</b> Excellence <b>•</b></span>
            </div>
          </div>
        </section>

        {/* Stats */}
        <Section tone="deep" wash="top">
          <Container>
            <div className="home-stats-grid">
              {STATS.map((stat, i) => (
                <ScrollReveal key={stat.label} delay={i * 0.1} className="h-full">
                  <StatCard {...stat} className="h-full" />
                </ScrollReveal>
              ))}
            </div>
          </Container>
        </Section>

        {/* Initiatives */}
        <Section>
          <Container>
            <ScrollReveal>
              <SectionHeader
                chip="What We Do"
                title="Building the Future Together"
                subtitle="A full ecosystem of learning, building, and competing — designed to turn ESPRIT students into engineers who lead with impact."
                className="home-section-header"
              />
            </ScrollReveal>
            <div className="home-initiatives-grid">
              {INITIATIVES.map((item, i) => {
                const Icon = item.icon;
                return (
                  <ScrollReveal key={item.title} delay={i * 0.1} className="h-full">
                    <div className="glass home-initiative-card card-hover" style={{ borderColor: `${item.color}22` }}>
                      <div className="home-initiative-card__icon" style={{ background: `${item.color}18` }}>
                        <Icon size={24} style={{ color: item.color }} aria-hidden="true" />
                      </div>
                      <h3 className="home-initiative-card__title">{item.title}</h3>
                      <p className="home-initiative-card__desc">{item.description}</p>
                    </div>
                  </ScrollReveal>
                );
              })}
            </div>
          </Container>
        </Section>

        {/* Why */}
        <Section tone="deep" wash="bottom-right">
          <Container>
            <ScrollReveal>
              <SectionHeader
                chip="Why IEEE ESPRIT SB"
                title="Where Ambition Meets Opportunity"
                subtitle="More than a student branch — a community, a launchpad, and a place to grow your technical and leadership potential."
                className="home-section-header"
              />
            </ScrollReveal>
            <div className="home-why-grid">
              {REASONS.map((item, i) => {
                const Icon = item.icon;
                return (
                  <ScrollReveal key={item.title} delay={i * 0.12} className="h-full">
                    <div className="glass home-why-card card-hover">
                      <div className="home-why-card__line" style={{ color: item.color }} aria-hidden="true" />
                      <div className="home-why-card__icon" style={{ background: `${item.color}15` }}>
                        <Icon size={28} style={{ color: item.color }} aria-hidden="true" />
                      </div>
                      <h3 className="home-why-card__title">{item.title}</h3>
                      <p className="home-why-card__desc">{item.description}</p>
                    </div>
                  </ScrollReveal>
                );
              })}
            </div>
          </Container>
        </Section>

        {/* Featured Events */}
        {featured.length > 0 && (
          <Section>
            <Container>
              <div className="home-events-head">
                <ScrollReveal>
                  <SectionHeader chip="Latest Events" title="From Workshops to the Big Stage" subtitle="Real events. Real impact. Real community." align="left" />
                </ScrollReveal>
                <ScrollReveal direction="left">
                  <Link href="/events" className="home-events-all">
                    View all events <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                </ScrollReveal>
              </div>
              <div className="home-events-grid">
                {featured.map((event, i) => (
                  <ScrollReveal key={`${event.title}-${i}`} delay={i * 0.1} className="h-full">
                    <Link href="/events" className="glass home-event-card card-hover">
                      <div className="home-event-card__img-wrap">
                        <img src={`/assets/events/${event.img}`} alt={event.title} loading="lazy" className="home-event-card__img" />
                        <div className="home-event-card__img-overlay" />
                        <span className="home-event-card__cat">{event.category || "Event"}</span>
                      </div>
                      <div className="home-event-card__body">
                        <div className="home-event-card__meta">
                          <span><Calendar size={12} aria-hidden="true" /> {event.date || event.dateLabel || ""}</span>
                          <span><MapPin size={12} aria-hidden="true" /> {event.location}</span>
                        </div>
                        <h3 className="home-event-card__title">{event.title}</h3>
                        <p className="home-event-card__desc">{event.description || "Details coming soon."}</p>
                      </div>
                    </Link>
                  </ScrollReveal>
                ))}
              </div>
            </Container>
          </Section>
        )}

        {/* Units */}
        <div id="home-units" className="bg-surface">
          <UnitsDirectory />
        </div>

        {/* Awards */}
        <div id="home-awards" className="bg-surface-deep">
          <AwardsGallery />
        </div>

        {/* CTA */}
        <Section tone="deep">
          <GradientBlob color="accent" size="lg" className="home-cta-blob home-cta-blob--a" />
          <GradientBlob color="blue" size="lg" className="home-cta-blob home-cta-blob--b" />
          <Container size="reading" className="home-cta">
            <ScrollReveal>
              <span className="chip">Join the Community</span>
              <h2 className="home-cta__title">Ready to Make an Impact?</h2>
              <p className="home-cta__text">Become part of the largest IEEE student branch in Tunisia and Region 8. Learn, build, compete, and grow with us.</p>
              <div className="home-cta__actions">
                <Button href="https://www.facebook.com/IEEE.ESPRIT.SB/" variant="primary" glow>Get in Touch <ArrowRight size={18} aria-hidden="true" /></Button>
                <Button to="/units" variant="ghost">Explore Units</Button>
              </div>
            </ScrollReveal>
          </Container>
        </Section>
      </main>
    </>
  );
}