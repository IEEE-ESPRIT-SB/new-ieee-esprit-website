"use client";

import { useEffect, useState } from "react";
import { manifestUrl } from "../pegasus-loader/manifest";

/** Decorative, static Pegasus still behind the whole site. */
export default function PegasusBackdrop() {
  const [poster, setPoster] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch(manifestUrl, { signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error("Manifest request failed");
        return response.json();
      })
      .then(manifest => {
        if (!controller.signal.aborted && typeof manifest?.poster?.url === "string") {
          setPoster(manifest.poster.url);
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  if (!poster) return null;

  return (
    <div className="bgfx__pegasus">
      {/* eslint-disable-next-line @next/next/no-img-element -- decorative static background */}
      <img src={poster} alt="" />
    </div>
  );
}
