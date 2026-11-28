import './NightSkyBackground.css';

/**
 * Static night-sky backdrop.
 *
 * Deliberately free of effects: no `useState`, no resize listener and no
 * `Math.random` at render time, so it can render on the server and produces a
 * hydration-safe, deterministic DOM.
 *
 * The star field and the colour glows are painted with `background-image`
 * layers, and every animation is a pure CSS keyframe. The whole component
 * therefore costs three elements on the compositor instead of ~150 nodes and
 * six `filter: blur(40px)` layers.
 */

// Fixed positions so server and client markup always match.
const TWINKLING_STARS = [
  { x: 8, y: 14, size: 2, glow: false, duration: 7.5, delay: 0 },
  { x: 19, y: 62, size: 3, glow: true, duration: 11, delay: 1.4 },
  { x: 27, y: 31, size: 2, glow: false, duration: 6.2, delay: 0.6 },
  { x: 34, y: 78, size: 2, glow: false, duration: 9.4, delay: 2.7 },
  { x: 43, y: 9, size: 3, glow: true, duration: 12.5, delay: 0.3 },
  { x: 52, y: 47, size: 2, glow: false, duration: 5.8, delay: 3.9 },
  { x: 61, y: 22, size: 2, glow: false, duration: 8.1, delay: 1.9 },
  { x: 68, y: 71, size: 3, glow: true, duration: 10.6, delay: 0.9 },
  { x: 76, y: 40, size: 2, glow: false, duration: 6.9, delay: 4.4 },
  { x: 84, y: 18, size: 2, glow: false, duration: 7.8, delay: 2.2 },
  { x: 91, y: 66, size: 3, glow: true, duration: 11.8, delay: 1.1 },
  { x: 96, y: 33, size: 2, glow: false, duration: 6.5, delay: 3.3 },
];

// Staggered so the streaks never land at the same moment.
const SHOOTING_STARS = [
  { x: 12, y: 8, duration: 2.6, delay: 1.8 },
  { x: 58, y: 14, duration: 3.1, delay: 11.2 },
  { x: 78, y: 6, duration: 2.3, delay: 23.4 },
];

export default function NightSkyBackground() {
  return (
    <div className="night-sky" aria-hidden="true">
      <div className="night-sky__glow" />

      {TWINKLING_STARS.map((star) => (
        <span
          key={`${star.x}-${star.y}`}
          className={star.glow ? 'star star-glowing' : 'star'}
          style={{
            left: `${star.x}%`,
            top: `${star.y}%`,
            width: `${star.size}px`,
            height: `${star.size}px`,
            animationDuration: `${star.duration}s`,
            animationDelay: `${star.delay}s`,
          }}
        />
      ))}

      {SHOOTING_STARS.map((star) => (
        <span
          key={`${star.x}-${star.y}`}
          className="shooting-star"
          style={{
            left: `${star.x}%`,
            top: `${star.y}%`,
            animationDuration: `${star.duration}s`,
            animationDelay: `${star.delay}s`,
          }}
        />
      ))}
    </div>
  );
}
