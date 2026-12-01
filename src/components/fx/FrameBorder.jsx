import "./FrameBorder.css";

/**
 * Animated frame (our own take on a "frame border"): a light that travels
 * around a rounded border in IEEE Blue -> white -> Red. Pure CSS; the light
 * stops for reduced-motion users. Radius comes from --frame-radius.
 */
export default function FrameBorder({ as: Tag = "div", className = "", children, ...rest }) {
  return (
    <Tag className={`frame-border ${className}`.trim()} {...rest}>
      <span className="frame-border__ring" aria-hidden="true" />
      {children}
    </Tag>
  );
}
