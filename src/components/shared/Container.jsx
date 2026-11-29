import { cn } from "../../lib/utils";

export default function Container({ as: Tag = "div", size = "default", className = "", children, ...rest }) {
  return (
    <Tag
      className={cn(
        "site-container",
        size === "narrow" && "site-container--narrow",
        size === "reading" && "site-container--reading",
        size === "mid" && "site-container--mid",
        className
      )}
      {...rest}
    >
      {children}
    </Tag>
  );
}