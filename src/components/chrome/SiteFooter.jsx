import Link from "next/link";
import { Facebook, Instagram, Linkedin, Mail, MapPin } from "lucide-react";
import PegasusLogo from "../brand/PegasusLogo";
import "./SiteFooter.css";

const NAV = [
  { label: "Home", href: "/" },
  { label: "About Us", href: "/about_us" },
  { label: "Events", href: "/events" },
  { label: "Units", href: "/units" },
  { label: "Awards", href: "/awards" },
];

const CHAPTERS = ["AESS", "CIS", "CS", "EMBS", "IAS / IES / PES", "RAS", "SIGHT", "WIE"];

const IEEE_LINKS = [
  { href: "https://www.ieee.org", label: "IEEE.org" },
  { href: "https://ieee.tn", label: "IEEE Tunisia Section" },
  { href: "https://esprit.tn", label: "ESPRIT" },
];

const SOCIALS = [
  { href: "https://www.facebook.com/IEEE.ESPRIT.SB/", label: "Facebook", icon: Facebook },
  { href: "https://www.instagram.com/ieee.esprit.sb/", label: "Instagram", icon: Instagram },
  { href: "https://www.linkedin.com/company/ieee-esprit-sb/", label: "LinkedIn", icon: Linkedin },
];

export default function SiteFooter() {
  return (
    <footer className="ras-footer">
      <div className="site-container ras-footer__grid">
        <div className="ras-footer__brand">
          <Link href="/" className="ras-footer__brand-link" aria-label="IEEE ESPRIT Student Branch — home">
            <PegasusLogo size={48} />
            <div className="ras-footer__brand-text">
              <span className="ras-footer__brand-name">IEEE ESPRIT SB</span>
              <span className="ras-footer__brand-sub">Student Branch</span>
            </div>
          </Link>
          <p className="ras-footer__desc">
            The largest student branch in the IEEE Tunisia Section and Region 8. Empowering students through technology, innovation, and community since 2017.
          </p>
          <div className="ras-footer__socials">
            {SOCIALS.map(({ href, label, icon: Icon }) => (
              <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={`${label} (opens in a new tab)`} className="ras-footer__social">
                <Icon size={18} aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>

        <div>
          <h3 className="ras-footer__heading">Quick Links</h3>
          <ul className="ras-footer__list">
            {NAV.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="ras-footer__link">{link.label}</Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="ras-footer__heading">Chapters</h3>
          <ul className="ras-footer__list">
            {CHAPTERS.map((name) => (
              <li key={name}>
                <Link href="/units" className="ras-footer__link">{name}</Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="ras-footer__heading">IEEE</h3>
          <ul className="ras-footer__list">
            {IEEE_LINKS.map((link) => (
              <li key={link.href}>
                <a href={link.href} target="_blank" rel="noopener noreferrer" className="ras-footer__link">{link.label}</a>
              </li>
            ))}
          </ul>
          <div className="ras-footer__contact">
            <p className="ras-footer__contact-item"><MapPin size={14} aria-hidden="true" /> ESPRIT, Ariana, Tunisia</p>
            <a href="mailto:ieee.esprit.sb@esprit.tn" className="ras-footer__contact-item ras-footer__link"><Mail size={14} aria-hidden="true" /> ieee.esprit.sb@esprit.tn</a>
          </div>
        </div>
      </div>

      <div className="site-container">
        <div className="ras-footer__bottom">
          <p>&copy; {new Date().getFullYear()} IEEE ESPRIT Student Branch. All rights reserved.</p>
          <p>Part of the <a href="https://ieee.tn" target="_blank" rel="noopener noreferrer" className="ras-footer__link">IEEE Tunisia Section</a></p>
        </div>
      </div>
    </footer>
  );
}