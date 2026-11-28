// Generator for `public/og.webp`.
//
// This used to live at `src/app/opengraph-image.tsx` as a Next.js file
// convention, but that exports an extensionless `opengraph-image` file, so the
// generated meta tag became `.../opengraph-image?<hash>` which most crawlers
// will not render. The rendered image now lives at `public/og.webp` and the
// metadata in `src/app/layout.jsx` points at it directly.
//
// To regenerate: run `next build`, then copy `dist/opengraph-image` from a
// checkout where this file is temporarily back in `src/app/`, or render the
// JSX here with `next/og`'s ImageResponse directly.
import { ImageResponse } from 'next/og';

export const alt = 'IEEE ESPRIT Student Branch — the largest student branch in the IEEE Tunisia Section and Region 8';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export const dynamic = 'force-static';

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: 'linear-gradient(135deg, #070825 0%, #150559 55%, #0a0b30 100%)',
          padding: 72,
          color: '#f0f0ff',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', fontSize: 26, letterSpacing: 10, color: '#a78bfa' }}>
          IEEE ESPRIT STUDENT BRANCH
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div style={{ fontSize: 88, lineHeight: 1.05, letterSpacing: -3, color: '#ffffff' }}>
            The largest student branch in the IEEE Tunisia Section
          </div>
          <div style={{ fontSize: 40, color: '#b8beea' }}>and in Region 8 — est. 2017</div>
        </div>

        <div style={{ display: 'flex', gap: 16, fontSize: 24, color: '#7f00ff' }}>
          <div
            style={{
              width: 260,
              height: 6,
              background: 'linear-gradient(90deg, #7f00ff, #0094ff)',
            }}
          />
        </div>
      </div>
    ),
    { ...size }
  );
}
