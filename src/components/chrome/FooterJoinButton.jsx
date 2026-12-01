"use client";

import DodgeField from "../reactbits/DodgeField";

const JOIN_URL = "https://www.facebook.com/IEEEESPRIT";
// Label per dodge; the last one shows once it gives up (after `patience`).
const LABELS = ["Join Us", "Catch me", "Nope", "Almost", "Okay, join us!"];

/**
 * The footer's Join Us button runs away from the mouse a few times, then gives
 * up. Only fine pointers get the chase: touch, keyboard and reduced-motion
 * users get a normal button straight away.
 */
export default function FooterJoinButton() {
  return (
    <DodgeField
      className="site-footer__dodge"
      fieldHeight={96}
      reach={70}
      radius={110}
      patience={4}
      inkColor="#ffffff"
      contrastColor="#00629b"
    >
      {({ dodges, gave, caught }) => {
        const label = gave || caught ? LABELS[LABELS.length - 1] : LABELS[Math.min(dodges, LABELS.length - 2)];
        return (
          <a href={JOIN_URL} target="_blank" rel="noopener noreferrer" className="site-footer__btn site-footer__btn--solid">
            {label} <span className="sr-only">(opens in a new tab)</span>
          </a>
        );
      }}
    </DodgeField>
  );
}
