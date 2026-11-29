import { cn } from "../../lib/utils";

export default function Section({ tone = "base", wash, pad = "section", className = "", children, ...rest }) {
  return (
    <section
      className={cn(
        "ras-section",
        tone === "deep" ? "bg-surface-deep" : "bg-surface",
        pad === "section" && "section-pad",
        pad === "block" && "section-pad-block",
        pad === "compact" && "section-pad-compact",
        className
      )}
      {...rest}
    >
      {wash && <div aria-hidden="true" className={cn("wash", `wash-${wash}`)} />}
      {children}
    </section>
  );
}