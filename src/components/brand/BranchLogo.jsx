import "./BranchLogo.css";

/** Intrinsic size of esprit-sb-logo.webp (white lockup on transparent). */
const LOGO_WIDTH = 956;
const LOGO_HEIGHT = 224;

/**
 * The ESPRIT IEEE Student Branch lockup: Pegasus mark, "ESPRIT" and
 * "IEEE Student Branch". White art, so it is only used on dark surfaces.
 * `height` is the rendered height in px; the width follows the aspect ratio.
 */
export default function BranchLogo({ height = 40, alt = "ESPRIT IEEE Student Branch", className = "" }) {
  return (
    <img
      className={`branch-logo ${className}`.trim()}
      src="/images/esprit-sb-logo.webp"
      alt={alt}
      width={LOGO_WIDTH}
      height={LOGO_HEIGHT}
      style={{ height, width: "auto" }}
      draggable={false}
    />
  );
}
