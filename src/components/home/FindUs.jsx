import { Mail, MapPin, Navigation } from "lucide-react";
import FrameBorder from "../fx/FrameBorder";
import "./FindUs.css";

const MAP_EMBED =
  "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3193.1337376168134!2d10.187278415255073!3d36.898311779927794!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x12e2cb7454c6ed51%3A0x683b3ab5565cd357!2sESPRIT%20School%20of%20Engineering!5e0!3m2!1sen!2stn!4v1674669321150!5m2!1sen!2stn";
const MAP_LINK = "https://www.google.com/maps/search/?api=1&query=ESPRIT+School+of+Engineering";
const EMAIL = "ieee.esprit.sb@esprit.tn";

/** The branch location: the ESPRIT map (moved from the former About page). */
export default function FindUs({ intro }) {
  return (
    <div className="find-us">
      <div className="find-us__info">
        {intro}
        <ul className="find-us__facts">
          <li><MapPin size={18} aria-hidden="true" /> ESPRIT School of Engineering, Ariana, Tunisia</li>
          <li><Mail size={18} aria-hidden="true" /> <a href={`mailto:${EMAIL}`}>{EMAIL}</a></li>
        </ul>
        <a className="cta cta--primary" href={MAP_LINK} target="_blank" rel="noopener noreferrer">
          <Navigation size={16} aria-hidden="true" /> Open in Google Maps <span className="sr-only">(opens in a new tab)</span>
        </a>
      </div>
      <FrameBorder className="find-us__map">
        <iframe
          src={MAP_EMBED}
          title="Map: ESPRIT School of Engineering"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
        />
      </FrameBorder>
    </div>
  );
}
