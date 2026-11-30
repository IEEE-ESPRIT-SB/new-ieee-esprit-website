'use client';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { usePegasusReady } from '../../components/pegasus-loader/PegasusLoader';
import SiteNav from '../../components/navbar/EditorialNav';
import PageHero from '../../components/shared/PageHero';
import UnitsDirectory from '../../components/units/UnitsDirectory';
import unitsData from './units.json';

const units = Object.values(unitsData as Record<string, { numberOfActivities: number }>);

export default function UnitsPage() {
  usePegasusReady();

  return (
    <>
      <SiteNav />

      <main id="main-content">
        <PageHero
          chip="Our Units"
          title="Chapters & Societies"
          subtitle="Explore our IEEE technical societies and affinity groups, each dedicated to a specialized area of engineering and technology."
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="stats-container"
            style={{ marginTop: '2rem' }}
          >
            <div className="stat-item">
              <div className="stat-number">{units.length}</div>
              <div className="stat-label">Units</div>
            </div>
            <div className="stat-item">
              <div className="stat-number">315+</div>
              <div className="stat-label">Members</div>
            </div>
            <div className="stat-item">
              <div className="stat-number">
                {units.reduce((sum, unit) => sum + unit.numberOfActivities, 0)}
              </div>
              <div className="stat-label">Activities</div>
            </div>
          </motion.div>
        </PageHero>

        <UnitsDirectory />

        <motion.section
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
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
