'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import Preloader from '../../components/Preloader';
import SiteNav from '../../components/navbar/EditorialNav';
import AwardsCarousel from '../../components/awards/AwardsCarousel';
import { SectionHeading } from '../../components/ui/Reveal';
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
        className="editorial-page"
        style={{
          opacity: loadingComplete ? 1 : 0,
          transition: 'opacity 0.6s ease-in-out 0.2s',
        }}
      >
        <section className="editorial-section">
          <div className="editorial-shell">
            <SectionHeading
              index="04"
              title="Awards"
              as="h1"
              lede="We take pride in what our chapters have been recognised for, and in the work behind each citation."
            />

            <p className="body-dim awards-page__lede">
              The awards below reflect a commitment to excellence and continuous improvement â€”
              chapter awards, competition results and section-level recognition collected since the
              branch was founded.
            </p>
          </div>

          <AwardsCarousel />
        </section>
      </main>
    </>
  );
}
