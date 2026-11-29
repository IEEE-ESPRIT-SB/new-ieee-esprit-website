import Link from "next/link";
import { cn } from "../../lib/utils";

const VARIANTS = { primary: "btn-primary", ghost: "btn-ghost", accent: "btn-accent" };
const SIZES = { lg: "", md: "btn-sm", form: "btn-sm" };

export default function Button({ to, href, variant = "primary", size = "lg", glow = false, className = "", children, ...rest }) {
  const classes = cn("btn", VARIANTS[variant], SIZES[size], glow && "glow-accent", className);
  if (to) return <Link href={to} className={classes} {...rest}>{children}</Link>;
  if (href) return <a href={href} className={classes} {...rest}>{children}</a>;
  return <button type="button" className={classes} {...rest}>{children}</button>;
}