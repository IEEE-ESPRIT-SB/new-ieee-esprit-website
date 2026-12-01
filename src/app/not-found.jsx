import Link from "next/link";
import { PegasusPageReady } from "../components/pegasus-loader/PegasusLoader";
import "./not-found.css";

const SUGGESTIONS = [
  { label: "Home", href: "/#home" },
  { label: "About", href: "/#about" },
  { label: "Events", href: "/#events" },
  { label: "Chapters", href: "/#units" },
  { label: "Team", href: "/#team" },
  { label: "Awards", href: "/#awards" },
];

export const metadata = {
  title: "Page Not Found | IEEE ESPRIT SB",
  description:
    "The page you are looking for does not exist. Explore IEEE ESPRIT Student Branch instead.",
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <main className="notfound">
      <PegasusPageReady />
      <p className="notfound__code">404</p>
      <h1 className="notfound__title">This page has drifted out of orbit</h1>
      <p className="notfound__copy">
        The address you followed does not match anything on the IEEE ESPRIT
        Student Branch site. Try one of the sections below.
      </p>

      <ul className="notfound__links">
        {SUGGESTIONS.map((item) => (
          <li key={item.href}>
            <Link href={item.href} className="notfound__link">
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
