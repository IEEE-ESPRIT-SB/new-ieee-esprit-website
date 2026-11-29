import AnimatedCounter from "./AnimatedCounter";
import { cn } from "../../lib/utils";

export default function StatCard({ value, suffix = "", label, description, compact = false, className = "" }) {
  return (
    <div className={cn("glass stat-card card-hover", compact ? "stat-card--compact" : "", className)}>
      <span className={cn("stat-card__value gradient-text", compact ? "stat-card__value--compact" : "")}>
        <AnimatedCounter value={value} suffix={suffix} />
      </span>
      <span className={cn("stat-card__label", compact ? "stat-card__label--compact" : "")}>{label}</span>
      {description && <span className="stat-card__desc">{description}</span>}
    </div>
  );
}