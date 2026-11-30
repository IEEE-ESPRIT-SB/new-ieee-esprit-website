'use client';

import { Fragment, useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Award,
  ChevronLeft,
  ChevronRight,
  Globe2,
  X,
  ZoomIn,
} from 'lucide-react';
import './AwardsGallery.css';

const awards = [
  {
    id: 'sight-day-2023',
    year: '2023',
    title: 'Most Inspiring IEEE Region 8 SIGHT Day',
    category: 'Humanitarian technology',
    scope: 'IEEE Region 8',
    description:
      'Celebrated as one of the most inspiring IEEE Region 8 SIGHT Day activities.',
    image: '/assets/awards/The Most Inspiring IEEE Region 8 SIGHT DAY 2023 celebration.webp',
  },
  {
    id: 'counselor-advisor-2022',
    year: '2022',
    title: 'IEEE Outstanding Branch Counselor and Chapter Advisor Award',
    category: 'Leadership & mentorship',
    scope: 'IEEE Region 8',
    description:
      'Honors outstanding guidance and mentorship as a branch counselor and chapter advisor.',
    image: '/assets/awards/IEEE Outstanding Branch Counselor and Branch Chapter Advisor Award 2022.webp',
  },
  {
    id: 'r8-large-2022',
    year: '2022',
    title: 'R8 Large Student Branch Chapter of the Year',
    category: 'Chapter performance',
    scope: 'IEEE Region 8',
    description:
      'Named the IEEE Region 8 Large Student Branch Chapter of the Year.',
    image: '/assets/awards/R8 Large Student Branch Chapter of the Year Award 2022 .webp',
  },
  {
    id: 'r8-sight-2022',
    year: '2022',
    title: 'Region 8 SIGHT Student Branch of the Year',
    category: 'Humanitarian technology',
    scope: 'IEEE Region 8',
    description:
      'Recognized as the IEEE Region 8 SIGHT Student Branch of the Year.',
    image: '/assets/awards/Region 8 SIGHT Student Branch of the Year 2022 Award.webp',
  },
  {
    id: 'darrel-chong-2022',
    year: '2022',
    title: 'The Darrel Chong Student Activity Award — Bronze',
    category: 'Student activity',
    scope: 'IEEE Region 8',
    description:
      'Received bronze recognition in the Darrel Chong Student Activity Award.',
    image: '/assets/awards/The Darrel Chong Student Activity Award Bronze 2022.webp',
  },
  {
    id: 'r8-large-2021',
    year: '2021',
    title: 'IEEE Region 8 Large Student Branch Chapter of the Year',
    category: 'Chapter performance',
    scope: 'IEEE Region 8',
    description:
      'Named the IEEE Region 8 Large Student Branch Chapter of the Year.',
    image: '/assets/awards/IEEE Region 8 Large Student Branch Chapter of the Year 2021 Award.webp',
  },
  {
    id: 'tunisia-large-2021',
    year: '2021',
    title: 'Tunisia Section Outstanding Large Student Branch Award',
    category: 'Branch performance',
    scope: 'IEEE Tunisia Section',
    description:
      'Recognized by the IEEE Tunisia Section as an outstanding large student branch.',
    image: '/assets/awards/IEEE Tunisia Section Outstanding LARGE Student Branch Award 2021.webp',
  },
  {
    id: 'wie-affinity-2021',
    year: '2021',
    title: 'Tunisia Section Women in Engineering Affinity Group Award',
    category: 'Women in Engineering',
    scope: 'IEEE Tunisia Section',
    description:
      'Honored for impact, leadership, and service in Women in Engineering activities.',
    image: '/assets/awards/IEEE Tunisia Section Women In Engineering Affinity Group Award 2021.webp',
  },
  {
    id: 'ias-non-technical-challenge',
    year: '2021',
    title: 'IEEE IAS Tunisia Chapter Non Technical Challenge',
    category: 'Chapter competition',
    scope: 'IEEE Tunisia Section',
    description:
      'Recognized for outstanding performance in the IEEE IAS Tunisia Chapter Non Technical Challenge.',
    image: '/assets/awards/IEEE IAS Tunisia Chapter Non Technical Challenge.webp',
  },
  {
    id: 'cas-competition',
    year: '2021',
    title: 'IEEE Circuits and Systems Society Competition',
    category: 'Technical competition',
    scope: 'IEEE Tunisia Section',
    description:
      'Awarded for strong technical work and collaboration in the IEEE Circuits and Systems Society competition.',
    image: '/assets/awards/IEEE CIRCUITS AND SYSTEMS SOCIETY COMPETITION.webp',
  },
  {
    id: 'cs-chapter-award',
    year: '2021',
    title: 'Computer Society Tunisia Student Chapter Award',
    category: 'Chapter performance',
    scope: 'IEEE Computer Society',
    description:
      'Honored for sustained service, member growth, and technical impact as a Tunisia Student Chapter.',
    image: '/assets/awards/COMPUTER SOCIETY TUNISIA STUDENT CHAPTER AWARD.webp',
  },
  {
    id: 'r8-medium',
    year: 'Earlier',
    title: 'IEEE R8 Medium Student Branch Chapter of the Year',
    category: 'Chapter performance',
    scope: 'IEEE Region 8',
    description:
      'Recognized as the IEEE Region 8 Medium Student Branch Chapter of the Year.',
    image: '/assets/awards/IEEE R8 Medium Student Branch Chapter of the Year Award .webp',
  },
  {
    id: 'wie-affinity',
    year: 'Earlier',
    title: 'IEEE WIE Student Branch Affinity Group of the Year',
    category: 'Women in Engineering',
    scope: 'IEEE Women in Engineering',
    description:
      'Recognized as an outstanding IEEE Women in Engineering Student Branch Affinity Group.',
    image: '/assets/awards/IEEE WIE Student Branch Affinity Group of the Year Award.webp',
  },
];

const filters = ['All', '2023', '2022', '2021', 'Earlier'];
const pad = (value) => String(value).padStart(2, '0');

export default function AwardsGallery() {
  const [filter, setFilter] = useState('All');
  const [activeId, setActiveId] = useState(awards[0].id);
  const [zoomed, setZoomed] = useState(false);

  const visibleAwards = useMemo(
    () => (filter === 'All' ? awards : awards.filter((award) => award.year === filter)),
    [filter]
  );

  const groupedAwards = useMemo(() => {
    const groups = [];
    visibleAwards.forEach((award) => {
      const last = groups[groups.length - 1];
      if (last && last.year === award.year) last.items.push(award);
      else groups.push({ year: award.year, items: [award] });
    });
    return groups;
  }, [visibleAwards]);

  const activeIndex = Math.max(
    0,
    visibleAwards.findIndex((award) => award.id === activeId)
  );
  const active = visibleAwards[activeIndex];

  useEffect(() => {
    if (!zoomed) return;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setZoomed(false);
    };
    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
  }, [zoomed]);

  const selectFilter = (year) => {
    setFilter(year);
    const next = year === 'All' ? awards : awards.filter((award) => award.year === year);
    setActiveId(next[0].id);
  };

  const step = (direction) => {
    const nextIndex = (activeIndex + direction + visibleAwards.length) % visibleAwards.length;
    setActiveId(visibleAwards[nextIndex].id);
  };

  return (
    <section className="awards-gallery editorial-shell" aria-labelledby="awards-gallery-title">
      <header className="awards-gallery__header">
        <div className="awards-gallery__heading">
          <span className="awards-gallery__count" aria-hidden="true">
            {pad(awards.length)}
          </span>
          <div>
            <h2 id="awards-gallery-title">Distinctions earned</h2>
            <p>Across IEEE recognition. Pick one to open it.</p>
          </div>
        </div>

        <div role="tablist" aria-label="Filter awards by year" className="awards-gallery__filters">
          {filters.map((year) => (
            <button
              key={year}
              type="button"
              role="tab"
              aria-selected={filter === year}
              className={`awards-gallery__filter${filter === year ? ' is-active' : ''}`}
              onClick={() => selectFilter(year)}
            >
              {year}
            </button>
          ))}
        </div>
      </header>

      <div className="awards-gallery__layout">
        <nav className="awards-gallery__nav" aria-label="All awards">
          <ul className="awards-gallery__list">
            {groupedAwards.map((group) => (
              <Fragment key={group.year}>
                <li className="awards-gallery__year" aria-hidden="true">
                  <span>{group.year}</span>
                  <span className="awards-gallery__year-line" />
                  <span className="awards-gallery__year-count">{pad(group.items.length)}</span>
                </li>
                {group.items.map((award) => {
                  const isActive = award.id === active.id;
                  return (
                    <li key={award.id}>
                      <button
                        type="button"
                        aria-current={isActive ? 'true' : 'false'}
                        className={`awards-gallery__item${isActive ? ' is-active' : ''}`}
                        onClick={() => setActiveId(award.id)}
                      >
                        <Image
                          className="awards-gallery__item-image"
                          src={award.image}
                          alt=""
                          width={80}
                          height={64}
                          sizes="80px"
                        />
                        <span className="awards-gallery__item-copy">
                          <strong>{award.title}</strong>
                          <small>{award.category}</small>
                        </span>
                        <ChevronRight className="awards-gallery__item-arrow" aria-hidden="true" />
                      </button>
                    </li>
                  );
                })}
              </Fragment>
            ))}
          </ul>
        </nav>

        <section className="awards-gallery__stage" aria-live="polite">
          <div className="awards-gallery__panel">
            <div className="awards-gallery__banner" aria-hidden="true" />
            <span className="awards-gallery__corner awards-gallery__corner--tl" aria-hidden="true" />
            <span className="awards-gallery__corner awards-gallery__corner--br" aria-hidden="true" />
            <span className="awards-gallery__ghost-year" aria-hidden="true">
              {active.year}
            </span>

            <button
              type="button"
              className="awards-gallery__zoom"
              aria-label="Open certificate in large view"
              onClick={() => setZoomed(true)}
            >
              <ZoomIn aria-hidden="true" />
            </button>

            <button
              type="button"
              className="awards-gallery__mobile-arrow awards-gallery__mobile-arrow--prev"
              aria-label="Previous award"
              onClick={() => step(-1)}
            >
              <ChevronLeft aria-hidden="true" />
            </button>
            <button
              type="button"
              className="awards-gallery__mobile-arrow awards-gallery__mobile-arrow--next"
              aria-label="Next award"
              onClick={() => step(1)}
            >
              <ChevronRight aria-hidden="true" />
            </button>

            <AnimatePresence mode="wait">
              <motion.div
                key={active.id}
                className="awards-gallery__content"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.28, ease: 'easeOut' }}
              >
                <button
                  type="button"
                  className="awards-gallery__certificate"
                  aria-label={`Open ${active.title} certificate in large view`}
                  onClick={() => setZoomed(true)}
                >
                  <Image
                    src={active.image}
                    alt={active.title}
                    width={900}
                    height={700}
                    sizes="(max-width: 1023px) 90vw, 60vw"
                  />
                </button>

                <div className="awards-gallery__details">
                  <span className="awards-gallery__category">
                    <Award aria-hidden="true" />
                    {active.category}
                  </span>
                  <h3>{active.title}</h3>
                  <p>{active.description}</p>
                  <span className="awards-gallery__scope">
                    <Globe2 aria-hidden="true" />
                    {active.scope}
                  </span>
                </div>
              </motion.div>
            </AnimatePresence>

            <footer className="awards-gallery__footer">
              <span>
                {pad(activeIndex + 1)} / {pad(visibleAwards.length)}
              </span>
              <div className="awards-gallery__controls">
                <button type="button" aria-label="Previous award" onClick={() => step(-1)}>
                  <ChevronLeft aria-hidden="true" />
                </button>
                <button type="button" aria-label="Next award" onClick={() => step(1)}>
                  <ChevronRight aria-hidden="true" />
                </button>
              </div>
            </footer>
          </div>

          <div className="awards-gallery__thumbnails" aria-label="All awards">
            {visibleAwards.map((award) => (
              <button
                key={award.id}
                type="button"
                aria-label={`${award.year} ${award.title}`}
                aria-current={award.id === active.id ? 'true' : 'false'}
                className={`awards-gallery__thumbnail${award.id === active.id ? ' is-active' : ''}`}
                onClick={() => setActiveId(award.id)}
              >
                <Image src={award.image} alt="" width={72} height={56} sizes="72px" />
                <span>{award.year}</span>
              </button>
            ))}
          </div>
        </section>
      </div>

      {zoomed && (
        <div
          className="awards-gallery__lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={`${active.title} certificate`}
          onClick={() => setZoomed(false)}
        >
          <button
            type="button"
            autoFocus
            className="awards-gallery__lightbox-close"
            aria-label="Close large view"
            onClick={() => setZoomed(false)}
          >
            <X aria-hidden="true" />
          </button>
          <Image
            src={active.image}
            alt={active.title}
            width={1400}
            height={1000}
            sizes="92vw"
            onClick={(event) => event.stopPropagation()}
          />
        </div>
      )}
    </section>
  );
}
