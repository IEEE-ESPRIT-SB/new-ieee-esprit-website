'use client';
import { useEffect, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import Preloader from '../../components/Preloader';
import useContentReady from '../../lib/useContentReady';
import SiteNav from '../../components/navbar/EditorialNav';
import ExBoardItem from '../../components/excom/ExBoardItem';
import AwardsCarousel from '../../components/awards/AwardsCarousel';
import LocationSection from '../../components/location/LocationSection';
import StatisticsSection from '../../components/stats/StatisticsSection';
import { SectionHeading, Reveal } from '../../components/ui/Reveal';
import exboard from '../../assets/exboard.json';
import './about.css';

export default function AboutUs() {
  const [preloading, setPreloading] = useState(true);
  const [loadingComplete, setLoadingComplete] = useState(false);
  const [windowWidth, setWindowWidth] = useState(1200);
  const contentReady = useContentReady();

  useEffect(() => {
    if (!contentReady) return undefined;
    setPreloading(false);

    const completeTimer = setTimeout(() => {
      setLoadingComplete(true);
    }, 150);

    return () => clearTimeout(completeTimer);
  }, [contentReady]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setWindowWidth(window.innerWidth);

      let resizeTimer;
      const handleResize = () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
          setWindowWidth(window.innerWidth);
        }, 150);
      };

      window.addEventListener('resize', handleResize);
      return () => {
        window.removeEventListener('resize', handleResize);
        clearTimeout(resizeTimer);
      };
    }
  }, []);

  const getGridClass = () => {
    if (windowWidth <= 600) return 'mobile';
    if (windowWidth <= 900) return 'tablet';
    return 'desktop';
  };

  return (
    <>
      <AnimatePresence mode="wait">
        {preloading && <Preloader />}
      </AnimatePresence>

      <SiteNav />

      <main className={`editorial-page about-main ${loadingComplete ? 'loaded' : ''}`}>
        <section className="editorial-section">
          <div className="editorial-shell">
            <SectionHeading
              index="01"
              title="Executive Committee"
              as="h1"
              lede="The officers who run the branch year to year, and the chapters they coordinate with."
            />

            <Reveal delay={0.1}>
              <div className={`team-grid ${getGridClass()}`}>
                {exboard.map((member, idx) => (
                  <ExBoardItem
                    key={member.name + idx}
                    name={member.name}
                    role={member.position}
                    img={member.img}
                    fb={member.fb}
                    insta={member.insta}
                    linkedin={member.linkedin}
                  />
                ))}
              </div>
            </Reveal>
          </div>
        </section>

        <StatisticsSection />

        <section className="editorial-section">
          <div className="editorial-shell">
            <SectionHeading
              index="03"
              title="Awards"
              lede="Recognition received for innovation, engagement and service across the Tunisia Section and Region 8."
            />
          </div>
          <AwardsCarousel />
        </section>

        <LocationSection />
      </main>
    </>
  );
}
