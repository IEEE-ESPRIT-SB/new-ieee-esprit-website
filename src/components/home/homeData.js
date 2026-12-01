import media from "../../data/media.json";

const byCat = (cat) => media.photos.filter((p) => p.cat === cat);
const eventBySlug = Object.fromEntries(media.events.map((e) => [e.slug, e]));
// Only photographs: event folders also hold posters and webinar screenshots,
// which were flagged out (`real`) during the asset review.
const fromEvents = (...slugs) => slugs.flatMap((s) => (eventBySlug[s]?.photos ?? []).filter((p) => p.real));
export const workshopPhotos = byCat("workshop");
const pick = (list, n) => list.slice(0, n);

export const icon = (name) => media.icons[name]?.src;
export const gem = (name) => media.gems[name]?.src;
export const light = (i) => media.lights[i]?.src;
export const brand = media.brand;
export const units = media.units;
export const banners = media.banners;
export { fromEvents };

export const INITIATIVES = [
  {
    key: "workshops",
    title: "Technical Workshops",
    description: "Hands-on sessions in AI, embedded systems, software, robotics, and emerging technologies led by students and industry experts.",
    icon: icon("robot-arm"),
    photos: pick(byCat("workshop").filter((_, i) => i % 3 === 0), 6),
  },
  {
    key: "competitions",
    title: "Competitions",
    description: "Hackathons, coding challenges, and engineering contests that push members to build, compete, and excel.",
    icon: icon("trophy-laurel"),
    photos: [...byCat("stage"), ...pick(fromEvents("ieeextreme-20-0-local-gathering", "umbrella-technical-pitching-competition", "esprit-ras-robots-4-0"), 3)],
  },
  {
    key: "community",
    title: "Community Impact",
    description: "Outreach, humanitarian technology, and initiatives that use engineering skills for real social good.",
    icon: icon("handshake"),
    // Real crowd shots first (the card cover), then community events.
    photos: pick([...byCat("group").slice(4, 7), ...fromEvents("wie-day-2026", "pegasus-connect")], 6),
  },
  {
    key: "network",
    title: "Professional Network",
    description: "Connections with IEEE Tunisia Section, Region 8, industry partners, and a global community of engineers.",
    icon: icon("satellite"),
    photos: [...pick(byCat("talks"), 3), ...byCat("visit"), ...pick(byCat("group"), 2)],
  },
];

export const REASONS = [
  {
    title: "Regional Impact",
    description: "The largest student branch in the IEEE Tunisia Section and Region 8, with a track record of excellence and recognition.",
    gem: gem("star4-silver"),
  },
  {
    title: "Learn by Building",
    description: "From workshops to real projects, members gain practical skills across multiple technical domains and IEEE societies.",
    gem: gem("marquise"),
  },
  {
    title: "A Driven Community",
    description: "Join hundreds of passionate students, collaborate across six chapters and two groups, and grow as an engineer and leader.",
    gem: gem("sparkle-violet"),
  },
];

/** Group and crowd shots for the moving photo grid. */
export const GRID_PHOTOS = [...byCat("group"), ...byCat("stage"), ...byCat("talks")].map((p) => p.sm);

/**
 * Chapters, in the order of units.json. `color` is each society's own brand
 * color (the original values before the earlier palette migration); `media`
 * is the key in media.json; `events` feed the folder's photo cards.
 */
export const CHAPTER_META = {
  AESS: { media: "aess-mtts", color: "#025c99", events: ["aess-ramadan-talks", "atec-26-space-mission"] },
  CIS: { media: "cis", color: "#65aecf", events: [] },
  CS: { media: "cs", color: "#faa41a", events: ["websec101", "ieeextreme-20-0-local-gathering"] },
  EMBS: { media: "embs", color: "#0e8f7e", events: ["umbrella-technical-pitching-competition"] },
  IIP: { media: "ias-ies-pes", color: "#008d49", events: ["powerrun-pes-day", "iot-spark-4-0"] },
  RAS: { media: "ras", color: "#60256a", events: ["esprit-ras-robots-4-0", "drone-workshops"] },
  SIGHT: { media: "sight", color: "#e87722", events: ["ieee-sight-day-congress-4-0", "insightful-celebration"] },
  WIE: { media: "wie", color: "#74308c", events: ["wie-day-2026", "wie-wave"] },
};
