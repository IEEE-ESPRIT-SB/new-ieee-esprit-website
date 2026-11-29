import { cn } from "../../lib/utils";

export default function Badge({ children, tone = "accent", dot = false, className = "" }) {
  const tones = {
    accent: "badge badge--accent",
    primary: "badge badge--primary",
    neutral: "badge badge--neutral",
  };
  return (
    <span className={cn(tones[tone] ?? tones.accent, className)}>
      {dot && <span className="badge__dot" aria-hidden="true" />}
      {children}
    </span>
  );
}