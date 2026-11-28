"use client";

import Cursor from "./Cursor";
import GridOverlay from "./GridOverlay";

export default function SiteChrome() {
  return (
    <>
      <GridOverlay />
      <div className="vignette-overlay" aria-hidden="true" />
      <div className="grain-overlay" aria-hidden="true" />
      <Cursor />
    </>
  );
}
