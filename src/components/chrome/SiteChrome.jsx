"use client";

import Cursor from "./Cursor";

export default function SiteChrome() {
  return (
    <>
      <div className="vignette-overlay" aria-hidden="true" />
      <div className="grain-overlay" aria-hidden="true" />
      <Cursor />
    </>
  );
}
