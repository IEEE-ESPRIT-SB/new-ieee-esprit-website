"use client";

import Cursor from "./Cursor";
import "./SiteChrome.css";

export default function SiteChrome() {
  return (
    <>
      <div className="ieee-topbar">
        <div className="site-container ieee-topbar__inner">
          <span className="ieee-topbar__group">
            <span className="ieee-topbar__mark" aria-hidden="true" />
            IEEE Region 8 <span aria-hidden="true">/</span> Tunisia Section
          </span>
          <span className="ieee-topbar__right">
            Advancing Technology for Humanity <span aria-hidden="true">·</span>{" "}
            <a href="https://www.ieee.org" target="_blank" rel="noopener noreferrer">IEEE.org</a>
          </span>
        </div>
      </div>
      <div className="vignette-overlay" aria-hidden="true" />
      <div className="grain-overlay" aria-hidden="true" />
      <Cursor />
    </>
  );
}
