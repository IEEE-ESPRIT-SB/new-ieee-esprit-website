"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Calendar, ChevronLeft, ChevronRight, MapPin, Search, X } from "lucide-react";
import GlareHover from "../reactbits/GlareHover";
import eventsData from "../../assets/events.json";
import "./EventsBrowser.css";

const EVENTS = Array.isArray(eventsData) ? eventsData : [];

// Same rules as the former Events page.
const FILTERS = [
  { key: "all", label: "All events", match: () => true },
  { key: "workshops", label: "Workshops", match: (t, d) => t.includes("workshop") || d.includes("workshop") },
  { key: "competitions", label: "Competitions", match: (t, d) => t.includes("hack") || t.includes("competition") || d.includes("hackathon") },
  { key: "social", label: "Social", match: (t) => t.includes("iftar") || t.includes("team") || t.includes("social") },
];
const PAGE_SIZES = [6, 12, 24];

function EventCard({ event, index }) {
  const [open, setOpen] = useState(false);
  const descId = `event-desc-${index}`;
  return (
    <GlareHover className="event-glare" width="100%" height="100%" borderRadius="28px" glareOpacity={0.3} glareSize={45}>
      <article className="home-event">
        <span className="home-event__media">
          <img src={`/assets/events/${event.img || "default.webp"}`} alt="" loading="lazy" />
          {event.category && <span className="home-event__cat">{event.category}</span>}
        </span>
        <span className="home-event__body">
          <span className="home-event__meta">
            {event.date && <span><Calendar size={13} aria-hidden="true" /> {event.date}</span>}
            {event.location && <span><MapPin size={13} aria-hidden="true" /> {event.location}</span>}
          </span>
          <h3 className="home-event__title">{event.title}</h3>
          <p id={descId} className={`home-event__desc${open ? " is-open" : ""}`}>{event.description || "Details coming soon."}</p>
          {event.description && event.description.length > 160 && (
            <button type="button" className="home-event__more" aria-expanded={open} aria-controls={descId} onClick={() => setOpen((o) => !o)}>
              {open ? "Show less" : "Read more"}
            </button>
          )}
        </span>
      </article>
    </GlareHover>
  );
}

/** All branch events with search, category filters and pagination. */
export default function EventsBrowser() {
  const reduceMotion = useReducedMotion();
  const topRef = useRef(null);
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [pageSize, setPageSize] = useState(PAGE_SIZES[0]);
  const [page, setPage] = useState(1);

  useEffect(() => {
    const t = setTimeout(() => setSearch(query.trim().toLowerCase()), 300);
    return () => clearTimeout(t);
  }, [query]);
  useEffect(() => { setPage(1); }, [search, filter, pageSize]);

  const filtered = useMemo(() => {
    const rule = FILTERS.find((f) => f.key === filter) ?? FILTERS[0];
    return EVENTS.filter((e) => {
      const t = (e.title || "").toLowerCase();
      const d = (e.description || "").toLowerCase();
      const l = (e.location || "").toLowerCase();
      if (search && !(t.includes(search) || d.includes(search) || l.includes(search))) return false;
      return rule.match(t, d);
    });
  }, [search, filter]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visible = filtered.slice((page - 1) * pageSize, page * pageSize);

  const goTo = (p) => {
    setPage(Math.min(pageCount, Math.max(1, p)));
    topRef.current?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  };

  return (
    <div className="events-browser" ref={topRef}>
      <div className="events-browser__controls">
        <label className="events-browser__search">
          <Search size={18} aria-hidden="true" />
          <span className="sr-only">Search events</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search events by title, description, or location"
          />
          {query && (
            <button type="button" onClick={() => setQuery("")} aria-label="Clear search"><X size={16} aria-hidden="true" /></button>
          )}
        </label>

        <div className="events-browser__filters" role="group" aria-label="Filter events">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              className={`events-browser__filter${filter === f.key ? " is-active" : ""}`}
              aria-pressed={filter === f.key}
              onClick={() => setFilter(f.key)}
            >
              {filter === f.key && !reduceMotion && <motion.span layoutId="events-filter-pill" className="events-browser__filter-pill" />}
              <span>{f.label}</span>
            </button>
          ))}
        </div>

        <label className="events-browser__size">
          <span>Show</span>
          <select value={pageSize} onChange={(e) => setPageSize(Number(e.target.value))}>
            {PAGE_SIZES.map((n) => <option key={n} value={n}>{n} per page</option>)}
          </select>
        </label>
      </div>

      <p className="events-browser__count" role="status">
        {filtered.length === EVENTS.length ? `${EVENTS.length} events` : `${filtered.length} of ${EVENTS.length} events`}
      </p>

      {visible.length > 0 ? (
        <div className="events-browser__grid">
          <AnimatePresence mode="popLayout" initial={false}>
            {visible.map((event, i) => (
              <motion.div
                key={`${event.title}-${(page - 1) * pageSize + i}`}
                layout={!reduceMotion}
                initial={reduceMotion ? false : { opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduceMotion ? undefined : { opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.45, delay: reduceMotion ? 0 : i * 0.04, ease: [0.16, 1, 0.3, 1] }}
              >
                <EventCard event={event} index={(page - 1) * pageSize + i} />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      ) : (
        <div className="events-browser__empty">
          <h3>No events found</h3>
          <p>Try adjusting your search terms or filters to discover the events you&apos;re looking for.</p>
          <button type="button" onClick={() => { setQuery(""); setFilter("all"); }}>Reset filters</button>
        </div>
      )}

      {pageCount > 1 && (
        <nav className="events-browser__pages" aria-label="Events pages">
          <button type="button" onClick={() => goTo(page - 1)} disabled={page === 1} aria-label="Previous page">
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          {Array.from({ length: pageCount }, (_, i) => i + 1).map((p) => (
            <button
              key={p}
              type="button"
              className={p === page ? "is-active" : ""}
              aria-current={p === page ? "page" : undefined}
              onClick={() => goTo(p)}
            >
              {p}
            </button>
          ))}
          <button type="button" onClick={() => goTo(page + 1)} disabled={page === pageCount} aria-label="Next page">
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </nav>
      )}
    </div>
  );
}
