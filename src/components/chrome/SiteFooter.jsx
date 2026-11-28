import Link from "next/link";
import "./SiteFooter.css";

const NAV = [
  { label: "Home", href: "/" },
  { label: "About Us", href: "/about_us" },
  { label: "Events", href: "/events" },
  { label: "Units", href: "/units" },
  { label: "Awards", href: "/awards" },
];

const SOCIAL = [
  {
    label: "Facebook",
    href: "https://www.facebook.com/IEEE.ESPRIT.SB/",
  },
  {
    label: "Instagram",
    href: "https://www.instagram.com/ieee.esprit.sb/",
  },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/company/ieee-esprit-sb/",
  },
];

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <div className="site-footer__brand">
          <Link href="/" className="site-footer__wordmark">
            <span className="site-footer__wordmark-ieee">IEEE</span>
            <span className="site-footer__wordmark-esprit">ESPRIT</span>
            <span className="site-footer__wordmark-sb">Student Branch</span>
          </Link>
          <p className="site-footer__tagline">
            The largest student branch in the IEEE Tunisia Section and Region 8.
          </p>
        </div>

        <nav className="site-footer__nav" aria-label="Footer">
          <h2 className="site-footer__heading">Explore</h2>
          <ul className="site-footer__list">
            {NAV.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="site-footer__link">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="site-footer__social">
          <h2 className="site-footer__heading">Follow</h2>
          <ul className="site-footer__list">
            {SOCIAL.map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  className="site-footer__link"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {item.label}
                  <span className="site-footer__external" aria-hidden="true">
                    &#8599;
                  </span>
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <p className="site-footer__legal">
        &copy; {new Date().getFullYear()} IEEE ESPRIT Student Branch. Tunisia
        Section, Region 8.
      </p>
    </footer>
  );
}
