import { Fredoka, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import { holderSize } from "@/app/ai-cleared/certificate/holderSize";
import { NIGHT_LOOKS, NIGHT_SIGNATORY, nightEyebrow, type HeroesWeek, type ScreenSheet } from "@/app/lib/nightCertificate";
import "./night-certificate.css";

/* The "Night foil" certificate on screen (owner approved, 2026-12-23): the
 * same certificate the PDF prints (app/lib/certificateSheet.ts), from the
 * same sheet, in the same design units, so the page and the download show
 * one thing. It fills the width of its box and keeps A4's shape: every size
 * in night-certificate.css is a number of design units (a 1123-wide page),
 * scaled by the box's width, so it reads the same at 390 and at 1440.
 *
 * The images are the brand pack's own (public/certificates/night, made by
 * scripts/build-night-certificates.mjs): the dark-ground lockup, the seal,
 * the CPD Provider Member badge and the signature. No client code: it
 * renders on the server or inside a client component alike. */

const grotesk = Space_Grotesk({ weight: ["400", "500", "600", "700"], subsets: ["latin", "latin-ext"], variable: "--nfc-grotesk", display: "swap" });
const mono = JetBrains_Mono({ weight: ["400", "600"], subsets: ["latin"], variable: "--nfc-mono", display: "swap" });
const fredoka = Fredoka({ weight: ["700"], subsets: ["latin", "latin-ext"], variable: "--nfc-fredoka", display: "swap", preload: false });

const IMG = "/certificates/night";

/* Cyber Heroes: the milestone week's picture and gold medal. */
const HEROES_ART: Record<HeroesWeek, { art: string; medal: string }> = {
  5: { art: "/characters/celebrating.png", medal: "/cyberheroes/badges/week-05-kind-defender.png" },
  10: { art: "/characters/heroic.png", medal: "/cyberheroes/badges/week-10-pull-noticer.png" },
  15: { art: "/characters/adam-layla-happy.png", medal: "/cyberheroes/badges/week-15-fact-checker.png" },
  20: { art: "/characters/graduation.png", medal: "/cyberheroes/badges/week-20-certified-cyber-hero.png" },
};

export default function NightCertificate({ sheet }: { sheet: ScreenSheet }) {
  const look = NIGHT_LOOKS[sheet.course];
  const heroes = sheet.heroes;
  const a = sheet.accreditation;
  const chips = sheet.chips ?? [];
  return (
    <div className={`nfc ${grotesk.variable} ${mono.variable} ${fredoka.variable}`} data-kind={heroes ? "heroes" : "std"} data-many={sheet.facts.length >= 6 ? "" : undefined}>
      <article className="nfc-page" style={{ "--a": look.accent, "--lw": look.lockupW } as React.CSSProperties} aria-label={`${sheet.holder}, ${sheet.courseName} ${nightEyebrow(sheet).toLowerCase()}`}>
        {heroes && <img className="nfc-art" src={HEROES_ART[heroes.week].art} alt="" />}
        <div className="nfc-dots" aria-hidden="true" />
        <div className="nfc-foil" aria-hidden="true" />
        <div className="nfc-in">
          <div className="nfc-top">
            <img className="nfc-lock" src={`${IMG}/lockup-${sheet.course}.png`} alt={`${sheet.courseName} by AlgorithmX`} />
            <div className="nfc-eyebrow">{nightEyebrow(sheet)}</div>
          </div>
          <div className="nfc-pre">This certifies that</div>
          <div className="nfc-name" data-size={heroes ? undefined : holderSize(sheet.holder)}>{sheet.holder}</div>
          <div className="nfc-rule" aria-hidden="true" />
          {sheet.of && <div className="nfc-of">of {sheet.of}</div>}
          <div className="nfc-did">
            {heroes ? "for achieving the rank of" : "has completed"} <strong>{heroes ? heroes.rank : sheet.courseName}</strong>
          </div>
          <p className="nfc-sum">{sheet.summary}</p>
          {chips.length > 0 && <div className="nfc-chips">{chips.map((c) => <span key={c}>{c}</span>)}</div>}
          <div className="nfc-foot">
            <dl className="nfc-facts">
              {sheet.facts.map((f) => (
                <div key={f.label}>
                  <dt>{f.label}</dt>
                  <dd>{f.value}</dd>
                </div>
              ))}
            </dl>
            <div className="nfc-sig">
              <img className="nfc-sigmark" src={`${IMG}/signature.png`} alt={`Signed, ${NIGHT_SIGNATORY.name}`} />
              <span aria-hidden="true" />
              <b>{NIGHT_SIGNATORY.name}</b>
              {NIGHT_SIGNATORY.title}
            </div>
          </div>
        </div>
        {(a || heroes) && (
          <div className="nfc-sealbox">
            {heroes && <img className="nfc-medal" src={HEROES_ART[heroes.week].medal} alt={`${heroes.rank} medal`} />}
            {a && (
              <div className="nfc-disc">
                <img src={`${IMG}/seal-${a.seal}.png`} alt={a.alt} />
              </div>
            )}
            {a && <div className="nfc-sl">{a.line}</div>}
            {a && look.providerMember && !heroes && <img className="nfc-pm" src={`${IMG}/provider-member.png`} alt="CPD Provider Member" />}
          </div>
        )}
      </article>
    </div>
  );
}
