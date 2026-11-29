'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import Preloader from '../../components/Preloader';
import SiteNav from '../../components/navbar/EditorialNav';
import AwardsCarousel from '../../components/awards/AwardsCarousel';
import { SectionHeading } from '../../components/ui/Reveal';
import PageHero from '../../components/shared/PageHero';
import useContentReady from '../../lib/useContentReady';
import './awards.css';

export default function AwardsPage() {
  const [preloading, setPreloading] = useState(true);
  const [loadingComplete, setLoadingComplete] = useState(false);
  const contentReady = useContentReady();

  useEffect(() => {
    if (!contentReady) return undefined;
    setPreloading(false);
    const completeTimer = setTimeout(() => setLoadingComplete(true), 150);
    return () => clearTimeout(completeTimer);
  }, [contentReady]);


  return (
    <>
      <AnimatePresence mode="wait">
        {preloading && <Preloader />}
      </AnimatePresence>

      <SiteNav />

      <main
        id="main-content"
        style={{
          opacity: loadingComplete ? 1 : 0,
          transition: 'opacity 0.6s ease-in-out 0.2s',
        }}
      >
        <PageHero
          chip="Recognition"
          title="Awards & Achievements"
          subtitle="Recognition for excellence, innovation, and impact across the IEEE Tunisia Section and Region 8."
        />
        <section className="editorial-section">
          <div className="editorial-shell">
            <SectionHeading
              index="04"
              title="Our Awards"
              lede="Chapter awards, competition results, and section-level recognition collected since the branch was founded."
            />
          </div>

          <AwardsCarousel />
        </section>
      </main>
    </>
  );
}
