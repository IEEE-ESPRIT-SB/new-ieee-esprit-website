import "./HorizonBloom.css";

/**
 * Horizon bloom (our own take): a planet-like horizon rising out of the top of
 * the footer. A light sweeps along the rim, the bloom above it rises and
 * pulses, the sunrise flare flickers and two aurora glows drift overhead.
 * Pure CSS, decorative; still for reduced-motion users.
 */
export default function HorizonBloom({ className = "" }) {
  return (
    <div className={`horizon ${className}`.trim()} aria-hidden="true">
      <span className="horizon__aurora horizon__aurora--blue" />
      <span className="horizon__aurora horizon__aurora--red" />
      <span className="horizon__bloom" />
      <span className="horizon__planet" />
      <span className="horizon__rim" />
      <span className="horizon__rim horizon__rim--sweep" />
      <span className="horizon__flare" />
    </div>
  );
}
