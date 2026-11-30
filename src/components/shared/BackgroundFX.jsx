import ParticleField from "./ParticleField";
import PegasusBackdrop from "./PegasusBackdrop";

const FRAGMENTS = [
  { top: "12%", left: "8%", size: 80, color: "#7f00ff", anim: "bgfx-float-a", delay: 0 },
  { top: "20%", right: "10%", size: 60, color: "#6366f1", anim: "bgfx-float-b", delay: 1 },
  { bottom: "18%", left: "12%", size: 100, color: "#a855f7", anim: "bgfx-float-c", delay: 2 },
  { bottom: "28%", right: "14%", size: 70, color: "#b388ff", anim: "bgfx-float-a", delay: 3 },
];

export default function BackgroundFX() {
  return (
    <div aria-hidden="true" className="bgfx">
      <PegasusBackdrop />
      <div className="bgfx__base" />
      <div className="bgfx__glow" />
      <ParticleField density={55} />
      <div className="bgfx__mesh mesh-grid" />

      {FRAGMENTS.map((f, i) => (
        <div
          key={i}
          className={`bgfx__fragment ${f.anim}`}
          style={{
            top: f.top, left: f.left, right: f.right, bottom: f.bottom,
            width: f.size, height: f.size, background: f.color, animationDelay: `${f.delay}s`,
          }}
        />
      ))}

      <div className="bgfx__blob bgfx__blob--a" />
      <div className="bgfx__blob bgfx__blob--b" />
    </div>
  );
}