import { Mail, MapPin } from "lucide-react";
import BranchLogo from "../brand/BranchLogo";
import HorizonBloom from "../fx/HorizonBloom";
import SmokeType from "../fx/SmokeType";
import FooterJoinButton from "./FooterJoinButton";
import FooterWaves from "./FooterWaves";
import media from "../../data/media.json";
import "./SiteFooter.css";

// One-page site: footer links scroll to the sections.
const NAV = [
  { label: "Home", href: "/#home" },
  { label: "About", href: "/#about" },
  { label: "Events", href: "/#events" },
  { label: "Chapters", href: "/#units" },
  { label: "Team", href: "/#team" },
  { label: "Awards", href: "/#awards" },
  { label: "Contact", href: "/#contact" },
];

const CHAPTERS = ["AESS / MTT-S", "CIS", "CS", "EMBS", "IAS / IES / PES", "RAS", "SIGHT", "WIE"];

const IEEE_LINKS = [
  { href: "https://www.ieee.org", label: "IEEE.org" },
  { href: "https://ieee.tn", label: "IEEE Tunisia Section" },
  { href: "https://esprit.tn", label: "ESPRIT" },
];

const SOCIALS = [
  { href: "https://www.facebook.com/IEEEESPRIT", label: "Facebook", icon: media.icons.facebook?.src },
  { href: "https://www.instagram.com/ieee.esprit.sb/", label: "Instagram", icon: media.icons.instagram?.src },
  { href: "https://www.linkedin.com/company/ieee-esprit-sb/", label: "LinkedIn", icon: media.icons.linkedin?.src },
];

const EMAIL = "ieee.esprit.sb@esprit.tn";

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <FooterWaves />
      <HorizonBloom />

      <div className="site-container site-footer__inner">
        <div className="site-footer__hero">
          <a href="/#home" className="site-footer__logo">
            <BranchLogo height={40} alt="ESPRIT IEEE Student Branch — home" />
          </a>
          <SmokeType as="p" className="site-footer__statement" text="Above and Beyond" />
          <p className="site-footer__desc">
            The largest student branch in the IEEE Tunisia Section and Region 8. Empowering students through
            technology, innovation, and community since 2017.
          </p>
          <div className="site-footer__actions">
            <FooterJoinButton />
            <a href={`mailto:${EMAIL}`} className="site-footer__btn">
              <Mail size={16} aria-hidden="true" /> Email Us
            </a>
          </div>
        </div>

        <nav className="site-footer__nav" aria-label="Footer">
          <ul>
            {NAV.map((link) => (
              <li key={link.href}><a href={link.href}>{link.label}</a></li>
            ))}
          </ul>
        </nav>

        <div className="site-footer__grid">
          <section aria-labelledby="footer-chapters">
            <h3 id="footer-chapters" className="site-footer__heading">Chapters & groups</h3>
            <ul className="site-footer__chips">
              {CHAPTERS.map((name) => (
                <li key={name}><a href="/#units">{name}</a></li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="footer-ieee">
            <h3 id="footer-ieee" className="site-footer__heading">IEEE</h3>
            <ul className="site-footer__list">
              {IEEE_LINKS.map((link) => (
                <li key={link.href}>
                  <a href={link.href} target="_blank" rel="noopener noreferrer">
                    {link.label} <span aria-hidden="true">↗</span><span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="footer-contact">
            <h3 id="footer-contact" className="site-footer__heading">Find us</h3>
            <p className="site-footer__contact"><MapPin size={15} aria-hidden="true" /> ESPRIT, Ariana, Tunisia</p>
            <a className="site-footer__contact" href={`mailto:${EMAIL}`}><Mail size={15} aria-hidden="true" /> {EMAIL}</a>
            <div className="site-footer__socials">
              {SOCIALS.map(({ href, label, icon }) => (
                <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={`${label} (opens in a new tab)`}>
                  <img src={icon} alt="" />
                </a>
              ))}
            </div>
          </section>
        </div>

        <div className="site-footer__bottom">
          <p>&copy; {new Date().getFullYear()} IEEE ESPRIT Student Branch</p>
          <p className="site-footer__tagline">IEEE: Advancing Technology for Humanity<sup>®</sup></p>
          <p>Part of the <a href="https://ieee.tn" target="_blank" rel="noopener noreferrer">IEEE Tunisia Section</a></p>
        </div>
      </div>
    </footer>
  );
}
