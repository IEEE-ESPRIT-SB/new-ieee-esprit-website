import "./PegasusLogo.css";

/** Intrinsic size of the trimmed pegas-01-01.webp (994x849 of art). */
const LOGO_WIDTH = 103;
const LOGO_HEIGHT = 88;

/**
 * The branch logo. The old circular pegasus.webp mark (with its
 * cursor-tracking parallax and hover turn) has been retired, so this is now a
 * plain image: no client state, no animation loop, no listener.
 */
export default function PegasusLogo({
  size = 40,
  alt = "Pegasus",
  className = "",
}) {
  return (
    <img
      className={`pegasus-logo ${className}`.trim()}
      src="/images/pegas-01-01.webp"
      alt={alt}
      width={LOGO_WIDTH}
      height={LOGO_HEIGHT}
      style={{ height: size, width: "auto" }}
      draggable={false}
    />
  );
}
