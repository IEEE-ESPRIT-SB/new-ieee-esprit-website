'use client';

import { usePegasusReady } from '../../components/pegasus-loader/PegasusLoader';
import SiteNav from '../../components/navbar/EditorialNav';
import AwardsGallery from '../../components/awards/AwardsGallery';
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
        <AwardsGallery />
      </main>
    </>
  );
}
