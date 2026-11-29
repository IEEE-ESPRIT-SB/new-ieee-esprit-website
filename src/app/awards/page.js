'use client';

import { usePegasusReady } from '../../components/pegasus-loader/PegasusLoader';
import SiteNav from '../../components/navbar/EditorialNav';
import AwardsCarousel from '../../components/awards/AwardsCarousel';
import { SectionHeading } from '../../components/ui/Reveal';
import PageHero from '../../components/shared/PageHero';
import './awards.css';

export default function AwardsPage() {
  usePegasusReady();


  return (
    <>
      <SiteNav />

      <main id="main-content">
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
