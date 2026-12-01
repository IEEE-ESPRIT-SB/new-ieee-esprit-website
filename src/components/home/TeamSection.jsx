"use client";

import { useCallback, useRef, useState } from "react";
import ProfileCard from "../reactbits/ProfileCard";
import ReflectiveCard from "../reactbits/ReflectiveCard";
import { HugeiconsIcon } from "@hugeicons/react";
import { CheckmarkBadge01Icon, FingerPrintIcon } from "@hugeicons/core-free-icons";
import { useAfterIntro } from "../pegasus-loader/useAfterIntro";
import { StickerLayer, stickerFor, useStickerHunt } from "./StickerHunt";
import PegasusFlight from "./PegasusFlight";
import exboard from "../../assets/exboard.json";
import media from "../../data/media.json";
import "./TeamSection.css";

const SOCIAL_ICONS = { fb: "facebook", insta: "instagram", linkedin: "linkedin" };
const SOCIAL_LABELS = { fb: "Facebook", insta: "Instagram", linkedin: "LinkedIn" };
const handleOf = (email) => (email || "").split("@")[0];

/**
 * Executive Committee: the branch "ID card" (Reflective Card, reflecting a
 * night-sky clip rather than the visitor's webcam) next to the section intro,
 * then one Profile Card per officer with email and social links.
 */
export default function TeamSection({ intro }) {
  // Reflective Card renders with WebGL: start it once the intro has finished.
  const fx = useAfterIntro();
  const hunt = useStickerHunt();

  // Secret: clicking the crystal Pegasus 5 times in a row opens Pegasus Flight.
  const [gameOpen, setGameOpen] = useState(false);
  const [wiggle, setWiggle] = useState(0);
  const taps = useRef({ count: 0, last: 0 });
  const tapPegasus = () => {
    const now = Date.now();
    const t = taps.current;
    t.count = now - t.last < 1500 ? t.count + 1 : 1;
    t.last = now;
    setWiggle((w) => w + 1);
    if (t.count >= 5) { t.count = 0; setGameOpen(true); }
  };
  const closeGame = useCallback(() => setGameOpen(false), []);

  return (
    <div className="team">
      <div className="team__top">
        <div className="team__intro">{intro}</div>
        <div className="team__id" aria-hidden={!fx}>
          {fx ? (
            <ReflectiveCard
              name="IEEE ESPRIT SB"
              role="Executive Committee"
              badge="Student Branch"
              status="Active"
              statusColor="#80b1cd"
              idLabel="Branch ID"
              idValue="STB64613"
              videoSrc="/media/art/night-sky.mp4"
              tint="#80b1cd"
              width={300}
              height={440}
              radius={28}
            >
              {/* The card's own layout, plus the crystal Pegasus in the middle. */}
              <div className="reflective-card__header">
                <span className="reflective-card__badge">
                  <HugeiconsIcon icon={CheckmarkBadge01Icon} size={16} strokeWidth={1.8} />
                  Student Branch
                </span>
                <span className="reflective-card__status">
                  <span className="reflective-card__dot" />
                  Active
                </span>
              </div>
              <img
                key={wiggle}
                className={`team__id-pegasus${wiggle ? " is-tapped" : ""}`}
                src="/media/art/crystal-pegasus-flight.webp"
                alt=""
                width="600"
                height="338"
                onClick={tapPegasus}
                draggable={false}
              />
              <div className="reflective-card__identity">
                <h3 className="reflective-card__name">IEEE ESPRIT SB</h3>
                <p className="reflective-card__role">Executive Committee</p>
              </div>
              <div className="reflective-card__footer">
                <div className="reflective-card__id">
                  <span className="reflective-card__label">Branch ID</span>
                  <span className="reflective-card__value">STB64613</span>
                </div>
                <span className="reflective-card__tile">
                  <HugeiconsIcon icon={FingerPrintIcon} size={22} strokeWidth={1.6} />
                </span>
              </div>
            </ReflectiveCard>
          ) : (
            <div className="team__id-placeholder" />
          )}
        </div>
      </div>

      <ul className="team__grid">
        {exboard.map((member) => (
          <li key={member.name} className="team__member">
            {/* Hidden spot: some officers' cards reveal a sticker when clicked
                (not when using the Email button or the social links). */}
            <div
              className="team__card"
              onClick={stickerFor(member.name) ? (e) => { if (!e.target.closest("a, button")) hunt.find(member.name); } : undefined}
            >
            {hunt.collected.has(member.name) && (
              <img className="team-sticker-badge" src={stickerFor(member.name)?.src} alt="" aria-hidden="true" />
            )}
            <ProfileCard
              avatarUrl={`/assets/ExCom/${member.img}`}
              miniAvatarUrl={`/assets/ExCom/${member.img}`}
              iconUrl="/media/brand/sb-pegasus-pattern.webp"
              patternSize="34% auto"
              name={member.name}
              title={member.position}
              handle={handleOf(member.email)}
              status="IEEE ESPRIT SB"
              statusColor="#80b1cd"
              contactText="Email"
              onContactClick={() => { window.location.href = `mailto:${member.email}`; }}
              radius={28}
            />
            </div>
            <div className="team__socials">
              {Object.keys(SOCIAL_ICONS).filter((k) => member[k]).map((k) => (
                <a
                  key={k}
                  href={member[k]}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${member.name} on ${SOCIAL_LABELS[k]} (opens in a new tab)`}
                >
                  <img src={media.icons[SOCIAL_ICONS[k]]?.src} alt="" />
                </a>
              ))}
            </div>
          </li>
        ))}
      </ul>
      <StickerLayer {...hunt} />
      <PegasusFlight open={gameOpen} onClose={closeGame} />
    </div>
  );
}
