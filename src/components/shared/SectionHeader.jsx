import Badge from "./Badge";
import { cn } from "../../lib/utils";

export default function SectionHeader({ chip, title, subtitle, className = "", align = "center", titleClassName = "", as: Title = "h2" }) {
  return (
    <div className={cn("section-header", align === "center" && "section-header--center", className)}>
      {chip && <Badge dot>{chip}</Badge>}
      <Title className={cn("section-header__title", titleClassName)}>{title}</Title>
      {subtitle && <p className="section-header__subtitle">{subtitle}</p>}
    </div>
  );
}