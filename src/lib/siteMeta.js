// A route-level `openGraph` object replaces the root one rather than merging
// with it, so every route that declares its own OpenGraph tags has to name the
// social image too. Keeping it here stops the four sub-routes from drifting
// apart and losing their `og:image` entirely.
export const SITE_URL = "https://ieee-esprit.tn";

export const OG_IMAGE = {
  url: "/og.webp",
  width: 1200,
  height: 630,
  type: "image/webp",
  alt: "IEEE ESPRIT Student Branch — the largest student branch in the IEEE Tunisia Section and Region 8",
};
