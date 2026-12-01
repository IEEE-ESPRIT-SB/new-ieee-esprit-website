"use client";

import SplashCursorLayer from "./SplashCursorLayer";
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
            {/* IEEE brand book p.5: the only approved text form of the tagline. */}
            IEEE: Advancing Technology for Humanity<sup className="ieee-topbar__reg">®</sup>{" "}
            <span aria-hidden="true">·</span>{" "}
            <a href="https://www.ieee.org" target="_blank" rel="noopener noreferrer">IEEE.org</a>
          </span>
        </div>
      </div>
      <div className="vignette-overlay" aria-hidden="true" />
      <div className="grain-overlay" aria-hidden="true" />
      <SplashCursorLayer />
    </>
  );
}
