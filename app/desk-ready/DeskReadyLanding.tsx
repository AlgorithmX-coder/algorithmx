"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import Link from "next/link";

import Nav from "@/app/components/landing-v2/Nav";
import Footer from "@/app/components/landing-v2/Footer";
import ProofBand from "@/app/components/ProofBand";
import { FadeUp } from "@/app/components/landing-v2/utilities";
import { sectionMark, sectionMarkBare } from "@/app/components/sectionMark";
import DeskHeroSim from "./DeskHeroSim";
import { DESK_READY_BLUE, DeskLockup } from "./DeskLogo";
import DeskHeroScreens, { type DeskHeroVariant } from "./DeskHeroScreens";
import PartPreview, { PREVIEW_CSS, type PreviewKind } from "./PartPreview";
import { FINAL, PARTS } from "./syllabus";
import { enrolHref } from "@/app/lib/consumerCatalogue";

/**
 * The Desk Ready landing, built on the AlgorithmX landing system (owner
 * 2026-11-09: "needs to look like algorithmx standard"): the shared Nav with
 * a course brand, a dark photographic hero band with a live taste of the
 * course on glass, the accreditations band, sand sections that reveal on
 * scroll, and the shared Footer. The /corporate page is the pattern.
 *
 * The buyer is one adult paying for themselves who wants the fundamentals
 * every desk job runs on, whether new to office work or already at a desk
 * (owner 2026-11-09: "just for anyone looking to get their skills up"). The
 * copy is plain, the price is said up front, and the hero proof is a real
 * lesson from the course.
 *
 * Copy rules (owner): state the benefit, never the denial; no em-dashes; no
 * invented figures (the one statistic is sourced on the page).
 */

/* Every Purchase button: sign-up until checkout opens, then the buy page
 * (CONSUMER_CHECKOUT_OPEN in app/lib/launchSwitch.ts). */
const SIGNUP = enrolHref("desk-ready");

const h2: CSSProperties = {
  margin: "14px 0 0",
  fontFamily: "var(--lv2-font-display)",
  fontSize: "clamp(1.9rem, 3.4vw, 2.8rem)",
  lineHeight: 1.06,
  letterSpacing: "-0.025em",
  fontWeight: 400,
  color: "var(--lv2-ink)",
};

const lede: CSSProperties = {
  margin: "16px 0 0",
  fontFamily: "var(--lv2-font-display)",
  fontSize: "clamp(1rem, 1.2vw, 1.1rem)",
  lineHeight: 1.6,
  color: "rgba(17,22,38,0.82)",
  maxWidth: 660,
};

const SECTIONS: ReadonlyArray<readonly [id: string, label: string]> = [
  ["who", "Who it is for"],
  ["learn", "What you learn"],
  ["how", "How it works"],
  ["price", "Price"],
];

/* Who it is for: four kinds of learner, each in their own words, with what
 * Desk Ready does for them. */
const WHO: ReadonlyArray<{ tag: string; quote: string; outcome: string }> = [
  {
    tag: "Stepping up",
    quote: "I've been given more admin and reports, and I'm slower at it than I'd like.",
    outcome: "Get quicker at the email, spreadsheets and shared files that come with the step up.",
  },
  {
    tag: "Starting something new",
    quote: "I'm moving into office work and I don't want to look lost on day one.",
    outcome: "Walk in already sure of the tools everyone else uses.",
  },
  {
    tag: "Self-taught so far",
    quote: "I picked it all up as I went, and I know there are gaps.",
    outcome: "Fill the gaps, learn the shortcuts and do it the way offices expect it done.",
  },
  {
    tag: "Getting back in",
    quote: "I've been away for a while, and offices have changed.",
    outcome: "Catch up on how offices work now, from shared files to using AI safely, at your own pace.",
  },
];

/* Each learner's colour, rhyming with the course parts, and a line glyph:
 * a stair up, a door in, a puzzle piece with one gap, a way back round. */
const WHO_ACCENT = ["#f0b450", "#7fb2ff", "#4cc38a", "#9d8cff"];
const WHO_GLYPH = [
  <>
    <path d="M3 20h4.5v-4.5H12V11h4.5V6.5H21" />
    <path d="M4.5 11.5 10 6M6.5 6H10v3.5" />
  </>,
  <>
    <path d="M14 3h4.5A1.5 1.5 0 0 1 20 4.5v15a1.5 1.5 0 0 1-1.5 1.5H14" />
    <path d="M9.5 16.5 14 12l-4.5-4.5M14 12H3" />
  </>,
  <>
    <path d="M5 8h4a2 2 0 0 1 4 0h4v4a2 2 0 0 1 0 4v4H5v-4a2 2 0 0 0 0-4z" />
  </>,
  <>
    <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
    <path d="M3 3v5h5" />
  </>,
];

/* Bright accents: the part cards are dark panels. */
const PART_ACCENT = ["#f0b450", "#7fb2ff", "#4cc38a", "#5fd0d8", "#9d8cff", "#ff8fe0"];

/* The bento: each part's width (of 12 columns) and how many module tiles sit
 * side by side, so a one-module part is narrow and a four-module part wide,
 * and the cards in a row end at the same height. In syllabus order. */
const PART_LAYOUT: ReadonlyArray<{ span: number; cols: number }> = [
  { span: 4, cols: 1 }, // Getting comfortable: 1 module
  { span: 8, cols: 3 }, // Email: 3
  { span: 7, cols: 2 }, // Spreadsheets: 4
  { span: 5, cols: 2 }, // Documents and files: 2
  { span: 8, cols: 3 }, // The everyday office: 3
  { span: 4, cols: 1 }, // Getting the job: 1
];

/* The app each part teaches, as a real screen in its card. */
const PART_PREVIEW: ReadonlyArray<PreviewKind> = ["desktop", "outlook", "excel", "sharepoint", "copilot", "word"];

/* How it works: the four steps, each with a real screen from the course
 * (captured at 2x, saved as WebP under public/desk-ready/landing). */
const HOW_DIR = "/desk-ready/landing";
const HOW: ReadonlyArray<{ id: string; title: string; text: string; cap: string; file: string; alt: string }> = [
  {
    id: "learn",
    title: "Learn one thing",
    text: "A short lesson in plain English, with a picture of what good looks like and what to avoid.",
    cap: "A lesson: one idea, with a numbered picture",
    file: "learn",
    alt: "A Desk Ready lesson on fake invoices: a short explanation above a numbered picture of a real supplier email beside a fake one.",
  },
  {
    id: "do",
    title: "Do it on the practice computer",
    text: "Straight away you do the job yourself in Outlook, Excel, Word or Teams. Nothing breaks and nothing is ever sent.",
    cap: "The practice computer: an invoice beside its order",
    file: "do",
    alt: "The practice computer with an invoice and its purchase order side by side, and the task for this step written above them.",
  },
  {
    id: "fix",
    title: "See what to fix",
    text: "Your work is checked the moment you finish, with a plain reason for anything that needs another go and a hint if you are stuck.",
    cap: "Checked straight away, with the reason in plain words",
    file: "fix",
    alt: "A reply in the practice Outlook marked Not quite, with the reason underneath: never change a supplier's bank details because an invoice says so.",
  },
  {
    id: "keep",
    title: "Keep the proof",
    text: "Your progress is saved as you go, and you finish with a real Monday morning at the desk.",
    cap: "Your progress, saved as you go",
    file: "home",
    alt: "The Desk Ready course home: 8 of 14 modules finished, the first three parts ticked off on the route, and a Carry on button for the next lesson.",
  },
];

/* The included tiles come in three treatments while the owner picks one
 * (?inc=a|b|c on /desk-ready): A night glass, B tinted paper, C gradient
 * badge. Each tile has its own accent, in INCLUDED order. */
type IncVariant = "a" | "b" | "c";
const INC_ACCENT = ["#f0b450", "#7fb2ff", "#4cc38a", "#5fd0d8", "#9d8cff"];

/* Price: what one payment includes. */
const INCLUDED: ReadonlyArray<readonly [title: string, text: string]> = [
  ["All fourteen modules and the final task", "From switching on to a full Monday morning at the desk."],
  ["A whole practice computer", "Outlook, Excel, Word, Teams and files, working like the real ones."],
  ["Checked as you go", "Every task marked the moment you finish, with hints when you are stuck."],
  ["Every update and new lesson", "Pay once. Anything we add later is yours too."],
  ["Nothing to install", "Any laptop or desktop with a web browser. You do not need Microsoft Office."],
];

/* One line icon per included item, in INCLUDED order: the modules, the
 * practice computer, the checking, the updates, the browser. */
const INCLUDED_GLYPH = [
  <>
    <rect x="3.5" y="3.5" width="4.5" height="4.5" rx="1" />
    <rect x="9.75" y="3.5" width="4.5" height="4.5" rx="1" />
    <rect x="16" y="3.5" width="4.5" height="4.5" rx="1" />
    <rect x="3.5" y="9.75" width="4.5" height="4.5" rx="1" />
    <rect x="9.75" y="9.75" width="4.5" height="4.5" rx="1" />
    <rect x="16" y="9.75" width="4.5" height="4.5" rx="1" />
    <rect x="3.5" y="16" width="4.5" height="4.5" rx="1" />
    <rect x="9.75" y="16" width="4.5" height="4.5" rx="1" />
    <rect x="16" y="16" width="4.5" height="4.5" rx="1" />
  </>,
  <>
    <rect x="2.5" y="3.5" width="19" height="13" rx="2" />
    <path d="M8.5 20.5h7M12 16.5v4" />
    <rect x="6.5" y="6.5" width="9" height="7" rx="1" />
    <path d="M6.5 8.75h9" />
  </>,
  <>
    <circle cx="12" cy="12" r="9" />
    <path d="M8 12.4l2.8 2.8 5.2-5.4" />
  </>,
  <>
    <path d="M10.5 3.5l1.6 4.9 4.9 1.6-4.9 1.6-1.6 4.9-1.6-4.9L4 10l4.9-1.6z" />
    <path d="M18.5 14.5v6M15.5 17.5h6" />
  </>,
  <>
    <rect x="3" y="4" width="18" height="16" rx="2" />
    <path d="M3 8.5h18M6 6.25h.01M8.5 6.25h.01M11 6.25h.01M7 12.5h10M7 15.5h6" />
  </>,
];

/* The /desk-ready header mark: the Desk Ready logo (DeskLogo.tsx). It sits
 * on night over the hero and sand below, so the words use the nav's
 * tone-aware ink and "Ready" a blue picked per tone (--dr-ready, set on the
 * sand nav below); the tile reads on both. */
function DeskBrand() {
  return <DeskLockup ink="var(--lv2-word-mark, #eaf1ff)" ready={`var(--dr-ready, ${DESK_READY_BLUE.dark})`} />;
}

/* How it works, the body: the four steps are tabs down the left (click one,
 * or arrow up and down), and the chosen step's screen fades in on the right
 * in a plain window frame whose title says what it shows. */
function HowItWorks() {
  const [active, setActive] = useState(0);
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);

  const pick = (i: number) => {
    const n = (i + HOW.length) % HOW.length;
    setActive(n);
    tabs.current[n]?.focus();
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const k = e.key;
    if (k === "ArrowDown" || k === "ArrowRight") pick(active + 1);
    else if (k === "ArrowUp" || k === "ArrowLeft") pick(active - 1);
    else if (k === "Home") pick(0);
    else if (k === "End") pick(HOW.length - 1);
    else return;
    e.preventDefault();
  };

  const step = HOW[active];

  return (
    <div className="dr-how-body">
      <FadeUp>
        <div className="dr-how-steps" role="tablist" aria-orientation="vertical" aria-label="How Desk Ready works" onKeyDown={onKey}>
          {HOW.map((s, i) => (
            <button
              key={s.id}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`dr-how-tab-${s.id}`}
              aria-selected={i === active}
              aria-controls="dr-how-panel"
              tabIndex={i === active ? 0 : -1}
              className={i === active ? "dr-how-step on" : "dr-how-step"}
              onClick={() => setActive(i)}
            >
              <span className="dr-how-n" aria-hidden>
                {i + 1}
              </span>
              <span className="dr-how-words">
                <b>{s.title}</b>
                {i === active && <span className="dr-how-text">{s.text}</span>}
              </span>
            </button>
          ))}
        </div>
      </FadeUp>
      <FadeUp delay={0.08} y={20}>
        <figure className="dr-how-shot" role="tabpanel" id="dr-how-panel" aria-labelledby={`dr-how-tab-${step.id}`}>
          <div className="dr-how-bar" aria-hidden>
            <i />
            <i />
            <i />
            <span>{step.cap}</span>
          </div>
          <div className="dr-how-imgs">
            {HOW.map((s, i) => (
              <img
                key={s.id}
                className={i === active ? "on" : undefined}
                src={`${HOW_DIR}/${s.file}.webp`}
                srcSet={`${HOW_DIR}/${s.file}-960.webp 960w, ${HOW_DIR}/${s.file}.webp 1600w`}
                sizes="(max-width: 980px) 92vw, 680px"
                width={1600}
                height={900}
                alt={i === active ? s.alt : ""}
                aria-hidden={i === active ? undefined : true}
                loading="lazy"
                decoding="async"
                draggable={false}
              />
            ))}
          </div>
        </figure>
        <p className="dr-how-real">These are real screens from the course, not drawings.</p>
      </FadeUp>
    </div>
  );
}

/* The hero's right-hand side. "card" is the live subject-line taste; "all"
 * and "tour" are the practice-computer laptop (DeskHeroScreens), being tried
 * at /desk-ready/hero-lab before one replaces the card. */
export type DeskHeroVisual = "card" | DeskHeroVariant;

export default function DeskReadyLanding({ priceGBP, hero = "tour" }: { priceGBP: number; hero?: DeskHeroVisual }) {
  const pounds = Math.round(priceGBP / 100);
  const price = `£${pounds}`;
  const [activeSection, setActiveSection] = useState("");
  const heroRef = useRef<HTMLElement>(null);
  const [overHero, setOverHero] = useState(true);
  const [inc, setInc] = useState<IncVariant>("a");

  /* The owner's comparison of the included tiles: ?inc=a|b|c, A without it. */
  useEffect(() => {
    const v = new URLSearchParams(window.location.search).get("inc");
    if (v === "a" || v === "b" || v === "c") setInc(v);
  }, []);

  /* The nav wears night over the photograph and sand once past it. */
  useEffect(() => {
    const el = heroRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => setOverHero(e.isIntersecting), { rootMargin: "-68px 0px 0px 0px", threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const els = SECTIONS.map(([id]) => document.getElementById(id)).filter((el): el is HTMLElement => !!el);
    if (!els.length || typeof IntersectionObserver === "undefined") return;
    const visible = new Set<string>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) visible.add(e.target.id);
          else visible.delete(e.target.id);
        }
        const first = SECTIONS.find(([id]) => visible.has(id));
        setActiveSection(first ? first[0] : "");
      },
      { rootMargin: "-130px 0px -60% 0px", threshold: 0 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  const chip = ([id, label]: (typeof SECTIONS)[number]) => (
    <a key={id} href={`#${id}`} aria-current={activeSection === id ? "location" : undefined} className={`dr-chip${activeSection === id ? " on" : ""}`}>
      {label}
    </a>
  );

  return (
    <div className={overHero ? "dr-page dr-page-dark" : "dr-page"} style={{ display: "contents" }}>
      {/* The page ground: graph paper on a desk, on a fixed layer (a fixed
          background-attachment is unreliable on iOS). */}
      <div className="dr-ground" aria-hidden />
      <Nav
        brand={<DeskBrand />}
        tone={overHero ? "night" : "sand"}
        showTelemetry={false}
        showSiteLinks={false}
        homeHref="/desk-ready"
        ctaTone="teal"
        aside={{ label: "Sign in", href: "/desk-ready/login" }}
        cta={{ label: `Purchase ${price}`, href: SIGNUP }}
        centre={<nav className="dr-navsections" aria-label="On this page">{SECTIONS.map(chip)}</nav>}
      />
      <main style={{ position: "relative", color: "var(--lv2-ink)", minHeight: "100vh", overflowX: "clip" }}>
        {/* HERO ───────────────────────────────────────────── */}
        {/* A dark photographic band: the warehouse office, the floor through
            the glass behind him. The wall on the left carries the headline;
            the live taste of Module 2 sits on dark glass to the right. */}
        <section ref={heroRef} className="dr-hero-band">
          <div className="dr-hero-media" aria-hidden>
            <picture>
              <source type="image/webp" srcSet="/desk-ready/hero-1200.webp 1200w, /desk-ready/hero.webp 2200w" sizes="100vw" />
              <img src="/desk-ready/hero.jpg" alt="" className="dr-hero-img" fetchPriority="high" />
            </picture>
            <span className="dr-hero-scrim" />
            <span className="dr-hero-fade" />
          </div>
          <div className="dr-section dr-hero-section">
            <div className="dr-hero-grid" data-hero={hero}>
              <div className="dr-hero">
                <FadeUp>
                  <p style={sectionMarkBare} className="dr-hero-eyebrow">{"// Desk skills · Email, Excel, files and AI"}</p>
                </FadeUp>
                <FadeUp delay={0.06}>
                  <h1 className="dr-h1">
                    The computer skills every desk job <span className="dr-grad-night">expects.</span>
                  </h1>
                </FadeUp>
                <FadeUp delay={0.12}>
                  <p className="dr-hero-lede" style={{ ...lede, fontSize: "clamp(1.05rem, 1.35vw, 1.2rem)", maxWidth: 540 }}>
                    <strong>Desk Ready</strong> teaches the fundamentals every desk job runs on: email, spreadsheets, files and AI, in ten minute lessons you practise straight away in a pretend office. For anyone who wants to work faster and more confidently at a desk.
                  </p>
                </FadeUp>
                <FadeUp delay={0.18}>
                  <div className="dr-cta-row">
                    <Link href={SIGNUP} className="dr-pill">
                      Purchase for {price}
                      <span aria-hidden style={{ marginLeft: 10, fontSize: 17, lineHeight: 1 }}>&rarr;</span>
                    </Link>
                    <a href="#learn" className="dr-pill-ghost">See what you learn</a>
                  </div>
                </FadeUp>
                <FadeUp delay={0.24}>
                  <ul className="dr-trust">
                    <li>{price} once, yours for life</li>
                    <li>Ten minute lessons</li>
                    <li>A pretend office to practise in</li>
                  </ul>
                </FadeUp>
              </div>
              <FadeUp delay={0.15} y={30}>
                {hero === "card" ? <DeskHeroSim /> : <DeskHeroScreens variant={hero} />}
              </FadeUp>
            </div>
          </div>
        </section>

        {/* the graph paper fades in under the hero rather than starting on a hard edge */}
        <div className="dr-hero-seam" aria-hidden />

        {/* ACCREDITATIONS ─────────────────────────────────── */}
        <ProofBand tone="sand" forFirms />

        {/* WHO IT IS FOR ──────────────────────────────────── */}
        {/* Two columns on the paper ground: the headline, the lede and the one sourced
            figure on the left; four kinds of learner as cards on the right, each in
            their own words with what the course does for them. */}
        <section id="who" className="dr-section">
          <div className="dr-who">
            <FadeUp>
              <p style={sectionMark}>{"// Who it is for"}</p>
              <h2 style={h2}>
                Whether you are new to the desk <em className="dr-em">or already at one.</em>
              </h2>
              <p style={lede}>
                Nobody sits you down and shows you this. Most people pick it up as they go, and it shows in the gaps. Desk Ready makes the fundamentals second nature, wherever you are starting from.
              </p>
              <p className="dr-stat">
                <b>1 in 2</b>
                <span>
                  working-age adults in the UK cannot yet do all twenty of the digital tasks employers and government call essential for work.{" "}
                  <a className="dr-src" href="https://futuredotnow.uk/final-report-the-economic-impact-of-closing-the-work-essential-digital-skills-gap" target="_blank" rel="noopener noreferrer">
                    FutureDotNow, 2025
                  </a>
                </span>
              </p>
            </FadeUp>
            <ul className="dr-who-grid">
              {WHO.map((w, i) => (
                <li key={w.tag}>
                  <FadeUp delay={0.06 * i}>
                    <div className="dr-who-card" style={{ "--dr-who": WHO_ACCENT[i] } as CSSProperties}>
                      <div className="dr-who-head">
                        <span className="dr-who-glyph" aria-hidden>
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                            {WHO_GLYPH[i]}
                          </svg>
                        </span>
                        <span className="dr-who-tag">{w.tag}</span>
                      </div>
                      <div className="dr-who-quote">
                        <span className="dr-who-mark" aria-hidden>
                          &ldquo;
                        </span>
                        <q>{w.quote}</q>
                      </div>
                      <p>{w.outcome}</p>
                    </div>
                  </FadeUp>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* WHAT YOU LEARN ─────────────────────────────────── */}
        <section id="learn" className="dr-section">
          <span className="dr-glow dr-glow-violet" aria-hidden />
          <FadeUp>
            <p style={sectionMark}>{"// What you learn"}</p>
            <h2 style={h2}>
              Fourteen modules, <span className="dr-grad">everything a desk job asks of you.</span>
            </h2>
            <p style={lede}>Six parts in the order you need them. Start at the beginning, or skip what you already know.</p>
          </FadeUp>
          <div className="dr-parts">
            {PARTS.map((p, i) => (
              <div key={p.id} className="dr-part-cell" style={{ "--span": PART_LAYOUT[i].span } as CSSProperties}>
                <FadeUp delay={0.05 * i}>
                  <article className={PART_LAYOUT[i].span < 7 ? "dr-part narrow" : "dr-part"} style={{ "--dr-accent": PART_ACCENT[i], "--cols": PART_LAYOUT[i].cols } as CSSProperties}>
                    <span className="dr-part-ghost" aria-hidden>
                      {String(i).padStart(2, "0")}
                    </span>
                    <header className="dr-part-head">
                      <span className="dr-part-titles">
                        <span className="dr-part-tag">
                          {p.label}
                          <span className="dr-part-count">
                            {" "}
                            · {p.modules.length} {p.modules.length === 1 ? "module" : "modules"}
                          </span>
                        </span>
                        <h3>{p.title}</h3>
                      </span>
                      <PartPreview kind={PART_PREVIEW[i]} />
                    </header>
                    <p className="dr-part-blurb">{p.blurb}</p>
                    <ol className="dr-mods">
                      {p.modules.map((m) => (
                        <li key={m.id} className="dr-mod">
                          <span className="dr-mod-n">{String(m.number).padStart(2, "0")}</span>
                          <b>{m.title}</b>
                          <span className="dr-mod-p">{m.promise}</span>
                        </li>
                      ))}
                    </ol>
                  </article>
                </FadeUp>
              </div>
            ))}
          </div>
          <FadeUp delay={0.1}>
            <article className="dr-final">
              <span className="dr-final-glyph" aria-hidden>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M6 3h12v4a6 6 0 0 1-12 0z" />
                  <path d="M6 5H3v1a4 4 0 0 0 4 4M18 5h3v1a4 4 0 0 1-4 4M12 13v4M8 21h8M10 17h4v4h-4z" />
                </svg>
              </span>
              <span>
                <span className="dr-part-tag">The final task</span>
                <h3>{FINAL.title}</h3>
                <p>{FINAL.promise}</p>
              </span>
            </article>
          </FadeUp>
        </section>

        {/* HOW IT WORKS ───────────────────────────────────── */}
        <section id="how" className="dr-section">
          <FadeUp>
            <div className="dr-how-head">
              <p style={sectionMark}>{"// How it works"}</p>
              <h2 style={h2}>
                Ten minutes at a time, <em className="dr-em">at your kitchen table.</em>
              </h2>
              <p style={lede}>Learn in the evening, on a lunch break, whenever suits you. Stop any time and carry on where you left off.</p>
            </div>
          </FadeUp>
          <HowItWorks />
        </section>

        {/* PRICE ──────────────────────────────────────────── */}
        {/* One wide card: the price and the Purchase button on night, what
            the one payment includes as tiles on paper. The last section, so it
            carries the extra room above the footer. */}
        <section id="price" className="dr-section" style={{ paddingBottom: "calc(var(--lv2-rail) * 2.2)" }}>
          <FadeUp>
            <div className="dr-buy" data-inc={inc}>
              <div className="dr-buy-left">
                <p style={{ ...sectionMark, background: "rgba(255,255,255,0.12)", boxShadow: "none" }}>{"// Price"}</p>
                <h2 style={{ ...h2, color: "#ffffff" }}>
                  One price.
                  <br />
                  <em className="dr-em dr-em-night">Yours for life.</em>
                </h2>
                <div className="dr-amount">
                  <b>
                    <span className="dr-sr">{price}</span>
                    <span className="dr-amount-cur" aria-hidden>
                      {price.slice(0, 1)}
                    </span>
                    <span aria-hidden>{pounds}</span>
                  </b>
                  <span className="dr-amount-chips">
                    <span className="dr-amount-chip">once</span>
                    <span className="dr-amount-chip">VAT included</span>
                    <span className="dr-amount-chip">lifetime access</span>
                  </span>
                </div>
                <Link href={SIGNUP} className="dr-buy-btn">
                  Purchase for {price}
                  <span aria-hidden>&rarr;</span>
                </Link>
                <p className="dr-buy-signin">
                  Already have an account? <Link href="/desk-ready/login">Sign in</Link>
                </p>
              </div>
              <div className="dr-buy-right">
                <h3>Everything is included</h3>
                <ul className="dr-inc">
                  {INCLUDED.map(([title, text], i) => (
                    <li key={title} className="dr-inc-tile" style={{ "--inc": INC_ACCENT[i] } as CSSProperties}>
                      <span className="dr-inc-num" aria-hidden>
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span className="dr-inc-glyph" aria-hidden>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                          {INCLUDED_GLYPH[i]}
                        </svg>
                      </span>
                      <span className="dr-inc-words">
                        <b>{title}</b>
                        <span>{text}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </FadeUp>
        </section>
      </main>
      <Footer tone="sand" />

      <style>{`
        .dr-page, .dr-page :is(section, div, nav, header, footer, main, span, p, li, a, ol, button, article, details, summary) {
          --lv2-cyan: #0a7085;
          --lv2-cyan-soft: #0a7085;
          --lv2-lime: #0e7a45;
          --lv2-cosmic: #5744c9;
          --lv2-text-muted: #5d6472;
          --lv2-ink: #14161d;
        }
        html, .dr-page { background: #f7f4ee; }
        /* graph paper on a desk: a fine and a major grid in blue ink, a touch
           fainter behind the text columns, under two soft colour washes */
        .dr-ground { position: fixed; inset: 0; z-index: 0; pointer-events: none; background: #f7f4ee; }
        .dr-ground::before {
          content: ""; position: absolute; inset: 0;
          background-image:
            linear-gradient(rgba(43,89,195,0.11) 1px, transparent 1px),
            linear-gradient(90deg, rgba(43,89,195,0.11) 1px, transparent 1px),
            linear-gradient(rgba(43,89,195,0.075) 1px, transparent 1px),
            linear-gradient(90deg, rgba(43,89,195,0.075) 1px, transparent 1px);
          background-size: 120px 120px, 120px 120px, 24px 24px, 24px 24px;
          background-position: center top;
          -webkit-mask-image: radial-gradient(75% 90% at 50% 50%, rgba(0,0,0,0.45) 0%, rgba(0,0,0,0.55) 40%, #000 100%);
          mask-image: radial-gradient(75% 90% at 50% 50%, rgba(0,0,0,0.45) 0%, rgba(0,0,0,0.55) 40%, #000 100%);
        }
        .dr-ground::after {
          content: ""; position: absolute; inset: 0;
          background:
            radial-gradient(60% 45% at 8% 12%, rgba(127,178,255,0.22), transparent 70%),
            radial-gradient(50% 40% at 92% 70%, rgba(157,140,255,0.16), transparent 70%);
        }
        .dr-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }

        /* the photographic hero band */
        .dr-hero-band {
          position: relative; isolation: isolate; overflow: hidden; color: #eef2f5;
          min-height: clamp(580px, 86svh, 800px);
          display: flex; flex-direction: column; justify-content: center;
          background: #f7f4ee;
        }
        .dr-hero-band::before { content: ""; position: absolute; inset: 0; background: #0b1117; z-index: -1; }
        .dr-hero-media { position: absolute; inset: 0; z-index: 0; }
        .dr-hero-img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: 72% center; display: block; }
        .dr-hero-scrim {
          position: absolute; inset: 0; pointer-events: none;
          background:
            linear-gradient(90deg, rgba(8,13,18,0.92) 0%, rgba(8,13,18,0.84) 32%, rgba(8,13,18,0.55) 50%, rgba(8,13,18,0.2) 66%, rgba(8,13,18,0.38) 100%),
            linear-gradient(180deg, rgba(8,13,18,0.5) 0%, rgba(8,13,18,0) 28%, rgba(8,13,18,0.55) 100%);
        }
        .dr-hero-fade { position: absolute; left: 0; right: 0; bottom: 0; height: clamp(170px, 24vh, 280px); pointer-events: none; background: linear-gradient(180deg, rgba(247,244,238,0) 0%, rgba(247,244,238,0.55) 55%, #f7f4ee 100%); }
        .dr-hero-band .dr-section { position: relative; z-index: 1; width: 100%; }
        .dr-hero-seam { position: relative; height: 0; }
        .dr-hero-seam::before { content: ""; position: absolute; left: 0; right: 0; top: 0; height: 180px; pointer-events: none; background: linear-gradient(180deg, #f7f4ee 0%, rgba(247,244,238,0.6) 45%, rgba(247,244,238,0) 100%); }
        /* doubled class: .dr-section (declared below) would otherwise win */
        .dr-section.dr-hero-section { padding-top: calc(68px + clamp(26px, 2.4vw, 48px)); padding-bottom: calc(var(--lv2-rail) * 1.2 + 40px); }
        .dr-hero-grid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 0.9fr); gap: 48px; align-items: start; }
        /* the logo's "Ready": light blue over the night hero, deeper on sand */
        .dr-page nav[data-tone="sand"] { --dr-ready: ${DESK_READY_BLUE.light}; }
        /* The laptop heroes centre on the headline block without moving it. */
        .dr-hero-grid:not([data-hero="card"]) > :last-child { align-self: center; }
        .dr-hero-eyebrow { color: #7fb2ff !important; }
        .dr-h1 { margin: 18px 0 0; font-family: var(--lv2-font-display); font-size: clamp(2.5rem, 5vw, 4.3rem); line-height: 1.0; letter-spacing: -0.03em; font-weight: 500; color: #ffffff; text-shadow: 0 2px 30px rgba(0,0,0,0.35); }
        .dr-grad-night { background: linear-gradient(92deg, #7fb2ff 0%, #5fd0d8 50%, #9d8cff 100%); -webkit-background-clip: text; background-clip: text; color: transparent; }
        .dr-hero-band .dr-hero-lede { color: rgba(238,242,245,0.86) !important; }
        .dr-hero strong { color: #ffffff; font-weight: 600; }
        .dr-cta-row { display: flex; gap: 14px; flex-wrap: wrap; margin-top: 30px; }
        .dr-pill {
          display: inline-flex; align-items: center; justify-content: center; height: 56px; padding: 0 30px; border-radius: 999px;
          background: linear-gradient(135deg, #3a6ee0 0%, #2b59c3 55%, #23489f 100%); color: #ffffff;
          font-family: var(--lv2-font-display); font-size: 15.5px; font-weight: 600; text-decoration: none; white-space: nowrap;
          box-shadow: 0 16px 38px -12px rgba(43,89,195,0.95), 0 0 0 1px rgba(43,89,195,0.35), inset 0 1px 0 rgba(255,255,255,0.4);
          transition: transform .15s ease, box-shadow .2s ease;
        }
        .dr-pill:hover { transform: translateY(-1px); box-shadow: 0 20px 42px -12px rgba(43,89,195,1), 0 0 0 1px rgba(43,89,195,0.45), inset 0 1px 0 rgba(255,255,255,0.45); }
        .dr-pill-ghost {
          display: inline-flex; align-items: center; justify-content: center; height: 56px; padding: 0 26px; border-radius: 999px;
          border: 1px solid rgba(255,255,255,0.3); background: rgba(255,255,255,0.08); color: #ffffff;
          font-family: var(--lv2-font-display); font-size: 15.5px; font-weight: 600; text-decoration: none; white-space: nowrap;
          backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
        }
        .dr-pill-ghost:hover { border-color: rgba(255,255,255,0.55); }
        .dr-trust { list-style: none; padding: 0; margin: 24px 0 0; display: flex; flex-wrap: wrap; gap: 10px 22px; }
        .dr-trust li { position: relative; padding-left: 18px; font-family: var(--lv2-font-mono); font-size: 11.5px; font-weight: 600; letter-spacing: 0.12em; text-transform: uppercase; color: rgba(238,242,245,0.75); }
        .dr-trust li::before { content: ""; position: absolute; left: 0; top: 4px; width: 8px; height: 8px; border-radius: 50%; background: #4cc38a; box-shadow: 0 0 10px #4cc38a; }

        /* the live taste, dark glass over the photograph */
        .dr-sim { position: relative; border-radius: 16px; overflow: hidden; background: rgba(14,20,26,0.76); border: 1px solid rgba(255,255,255,0.14); box-shadow: 0 40px 90px -30px rgba(0,0,0,0.8), inset 0 1px 0 rgba(255,255,255,0.08); backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px); color: #eef2f5; }
        .dr-sim-bar { display: flex; align-items: center; gap: 12px; height: 42px; padding: 0 14px; background: rgba(255,255,255,0.05); border-bottom: 1px solid rgba(255,255,255,0.08); }
        .dr-sim-dots { display: inline-flex; gap: 6px; }
        .dr-sim-dots i { width: 9px; height: 9px; border-radius: 50%; display: block; }
        .dr-sim-dots i:nth-child(1) { background: #ff5f57; } .dr-sim-dots i:nth-child(2) { background: #febc2e; } .dr-sim-dots i:nth-child(3) { background: #28c840; }
        .dr-sim-app { flex: 1; min-width: 0; font-family: var(--lv2-font-display); font-size: 13.5px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .dr-sim-app span { font-weight: 400; color: rgba(238,242,245,0.6); }
        .dr-sim-chip { font-family: var(--lv2-font-mono); font-size: 10px; letter-spacing: 0.16em; text-transform: uppercase; color: #7fb2ff; border: 1px solid rgba(127,178,255,0.5); border-radius: 999px; padding: 4px 9px; white-space: nowrap; }
        .dr-sim-body { padding: 16px 18px; display: flex; flex-direction: column; gap: 12px; }
        .dr-sim-task { margin: 0; padding: 11px 13px; border-radius: 10px; background: rgba(127,178,255,0.1); border: 1px solid rgba(127,178,255,0.32); font-family: var(--lv2-font-display); font-size: 14px; line-height: 1.5; color: rgba(238,242,245,0.92); }
        .dr-sim-task span { display: block; margin-bottom: 3px; font-family: var(--lv2-font-mono); font-size: 10px; font-weight: 700; letter-spacing: 0.18em; text-transform: uppercase; color: #7fb2ff; }
        .dr-sim-mail { border-radius: 10px; border: 1px solid rgba(255,255,255,0.12); background: rgba(255,255,255,0.04); overflow: hidden; }
        .dr-sim-row { display: flex; align-items: center; gap: 10px; min-height: 46px; padding: 0 12px; border-bottom: 1px solid rgba(255,255,255,0.08); }
        .dr-sim-row:last-child { border-bottom: 0; }
        .dr-sim-lab { width: 58px; flex-shrink: 0; font-family: var(--lv2-font-mono); font-size: 10.5px; letter-spacing: 0.14em; text-transform: uppercase; color: rgba(238,242,245,0.55); }
        .dr-sim-to { font-family: var(--lv2-font-display); font-size: 13.5px; color: #eef2f5; background: rgba(127,178,255,0.16); border-radius: 999px; padding: 3px 10px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
        .dr-sim-input { flex: 1; min-width: 0; height: 44px; border: none; outline: none; background: transparent; color: #ffffff; font-family: var(--lv2-font-display); font-size: 15.5px; }
        .dr-sim-input::placeholder { color: rgba(238,242,245,0.45); }
        .dr-sim-row:focus-within { box-shadow: inset 0 0 0 2px rgba(127,178,255,0.6); }
        /* the row carries the focus ring; the input inside it does not add a second */
        .dr-sim .dr-sim-input:focus-visible { outline: none; }
        .dr-sim-checks { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: 1fr 1fr; gap: 8px 14px; }
        .dr-sim-checks li { display: flex; align-items: center; gap: 8px; font-family: var(--lv2-font-display); font-size: 13.5px; color: rgba(238,242,245,0.6); transition: color .2s ease; }
        .dr-sim-checks li.on { color: #ffffff; }
        .dr-sim-tick { display: inline-flex; align-items: center; justify-content: center; width: 20px; height: 20px; flex-shrink: 0; border-radius: 50%; border: 1.5px solid rgba(238,242,245,0.35); color: transparent; transition: all .2s ease; }
        .dr-sim-tick svg { display: block; }
        .dr-sim-checks li.on .dr-sim-tick { background: #4cc38a; border-color: #4cc38a; color: #06180f; box-shadow: 0 0 12px rgba(76,195,138,0.7); }
        .dr-sim-foot { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; min-height: 36px; }
        .dr-sim-note { margin: 0; font-family: var(--lv2-font-mono); font-size: 10.5px; letter-spacing: 0.06em; color: rgba(238,242,245,0.55); }
        .dr-sim-done { margin: 0; padding: 9px 12px; border-radius: 10px; background: rgba(76,195,138,0.14); border: 1px solid rgba(76,195,138,0.45); font-family: var(--lv2-font-display); font-size: 14px; line-height: 1.45; color: #ffffff; }
        .dr-sim-alt { height: 34px; padding: 0 14px; border-radius: 999px; cursor: pointer; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.25); color: #ffffff; font-family: var(--lv2-font-display); font-size: 13px; font-weight: 600; }
        .dr-sim-alt:hover { border-color: #7fb2ff; }
        @media (max-width: 480px) { .dr-sim-checks { grid-template-columns: 1fr; } }

        /* nav section chips (wide screens) */
        .dr-navsections { display: none; }
        @media (min-width: 1180px) { .dr-navsections { display: flex; align-items: center; gap: 6px; min-width: 0; } }
        .dr-chip {
          flex: 0 0 auto; display: inline-flex; align-items: center; min-height: 36px; padding: 0 15px; border-radius: 12px; text-decoration: none;
          border: 1px solid rgba(43,89,195,0.3); background: linear-gradient(180deg, #ffffff, #f1e9db);
          font-family: var(--lv2-font-mono); font-size: 11px; font-weight: 800; letter-spacing: 0.1em; text-transform: uppercase; color: #23489f;
          box-shadow: 0 3px 7px -4px rgba(43,89,195,0.5), inset 0 1px 0 rgba(255,255,255,0.95);
          transition: transform .15s ease, border-color .2s ease, background .2s ease, color .2s ease;
        }
        .dr-chip:hover { transform: translateY(-1px); border-color: rgba(43,89,195,0.55); }
        .dr-chip.on { color: #ffffff; background: linear-gradient(180deg, #3a6ee0, #2b59c3); border-color: #2b59c3; }
        .dr-page-dark .dr-chip { border-color: rgba(127,178,255,0.38); background: linear-gradient(180deg, rgba(255,255,255,0.11), rgba(255,255,255,0.045)); color: #dce6f5; box-shadow: 0 3px 8px -4px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.12); }
        .dr-page-dark .dr-chip:hover { border-color: rgba(160,200,255,0.65); color: #ffffff; }

        /* sections */
        .dr-section { position: relative; max-width: 1180px; margin: 0 auto; padding: calc(var(--lv2-rail) * 1.3) var(--lv2-rail); scroll-margin-top: 88px; }
        .dr-section > *:not(.dr-glow) { position: relative; z-index: 1; }
        .dr-section :is(a, button, summary, input):focus-visible { outline: 2px solid #2b59c3; outline-offset: 3px; }
        .dr-glow { position: absolute; pointer-events: none; z-index: 0; border-radius: 50%; filter: blur(60px); opacity: 0.55; }
        .dr-glow-violet { width: 560px; height: 560px; left: -200px; top: 60px; background: radial-gradient(circle, rgba(124,92,255,0.3), transparent 65%); }
        .dr-grad { background: linear-gradient(92deg, #0a7085 0%, #2b59c3 50%, #5744c9 100%); -webkit-background-clip: text; background-clip: text; color: transparent; }
        .dr-src { color: #2b59c3; text-decoration: underline; text-underline-offset: 3px; }

        /* the course: six parts, as dark panels in a bento grid */
        .dr-parts { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 18px; margin-top: 34px; align-items: stretch; }
        .dr-part-cell { grid-column: span var(--span); }
        .dr-part-cell > * { height: 100%; }
        .dr-part {
          position: relative; overflow: hidden; isolation: isolate; height: 100%; box-sizing: border-box;
          display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 58%); grid-template-rows: auto auto 1fr auto; grid-template-areas: "titles pv" "blurb pv" "fill pv" "mods mods"; column-gap: 20px; row-gap: 10px; padding: 22px 22px 20px; border-radius: 20px;
          background:
            radial-gradient(120% 90% at 100% 0%, color-mix(in srgb, var(--dr-accent) 22%, transparent), transparent 60%),
            linear-gradient(170deg, #111a33, #090e1c);
          border: 1px solid color-mix(in srgb, var(--dr-accent) 32%, rgba(255,255,255,0.06));
          box-shadow: 0 24px 50px -28px rgba(9,14,28,0.85), inset 0 1px 0 rgba(255,255,255,0.07);
          color: #eef3ff;
          transition: transform .25s ease, box-shadow .25s ease, border-color .25s ease;
        }
        /* faint grid, and a lit edge along the top */
        .dr-part::before { content: ""; position: absolute; inset: 0; z-index: -1; pointer-events: none; background-image: linear-gradient(rgba(127,178,255,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(127,178,255,0.05) 1px, transparent 1px); background-size: 26px 26px; -webkit-mask-image: linear-gradient(180deg, #000, transparent 75%); mask-image: linear-gradient(180deg, #000, transparent 75%); }
        .dr-part::after { content: ""; position: absolute; left: 20px; right: 20px; top: 0; height: 2px; border-radius: 2px; background: linear-gradient(90deg, transparent, var(--dr-accent), transparent); box-shadow: 0 0 14px var(--dr-accent); }
        .dr-part:hover { transform: translateY(-4px); border-color: color-mix(in srgb, var(--dr-accent) 60%, transparent); box-shadow: 0 34px 64px -30px color-mix(in srgb, var(--dr-accent) 55%, rgba(9,14,28,0.9)), inset 0 1px 0 rgba(255,255,255,0.09); }
        .dr-part-ghost { position: absolute; right: 14px; bottom: -22px; z-index: -1; font-family: var(--lv2-font-display); font-size: 120px; font-weight: 700; line-height: 1; letter-spacing: -0.05em; color: var(--dr-accent); opacity: 0.08; pointer-events: none; }
        /* titles, the app screen and the blurb share a grid: on a wide card the
           screen fills the right column beside the titles and blurb, and
           stretches down to the module tiles when the card beside it is
           taller (never shorter than its 16:10 shot; the extra height crops
           the right-hand edge, never the ribbon at the top). On a narrow
           card the screen runs full width under the words. */
        .dr-part-head { display: contents; }
        .dr-part-titles { grid-area: titles; min-width: 0; padding-top: 6px; }
        /* .dr-part is an inline-size container, so 58cqw is the screen column: the stretch stops where more than a fifth of the shot would be cropped */
        .dr-part { container-type: inline-size; }
        .dr-part .dr-pv { grid-area: pv; align-self: stretch; justify-self: end; width: min(100%, 520px); max-height: calc(min(58cqw, 520px) * 0.78); margin-top: 6px; }
        .dr-part.narrow { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto auto auto 1fr; grid-template-areas: "titles" "blurb" "pv" "mods"; }
        .dr-part.narrow .dr-pv { align-self: start; max-height: none; width: 100%; margin: 8px 0 6px; }
        .dr-part.narrow h3 { font-size: clamp(1.2rem, 1.6vw, 1.4rem); }
        .dr-part-blurb { grid-area: blurb; }
        .dr-part-tag { display: block; font-family: var(--lv2-font-mono); font-size: 10.5px; font-weight: 700; letter-spacing: 0.16em; text-transform: uppercase; color: var(--dr-accent); }
        .dr-part h3 { margin: 4px 0 0; font-family: var(--lv2-font-display); font-size: clamp(1.3rem, 1.9vw, 1.55rem); line-height: 1.1; letter-spacing: -0.02em; font-weight: 500; color: #ffffff; }
        .dr-part-blurb { margin: 0; font-family: var(--lv2-font-display); font-size: 14px; line-height: 1.55; color: rgba(222,230,250,0.72); max-width: 560px; }
${PREVIEW_CSS}
        /* every module a glass tile */
        .dr-mods { list-style: none; margin: 4px 0 0; padding: 0; display: grid; grid-area: mods; grid-template-columns: repeat(var(--cols), minmax(0, 1fr)); gap: 10px; align-content: start; }
        .dr-mod {
          position: relative; display: flex; flex-direction: column; gap: 3px; padding: 12px 13px 13px; border-radius: 13px;
          background: rgba(255,255,255,0.045); border: 1px solid rgba(255,255,255,0.08);
          transition: border-color .2s ease, background .2s ease;
        }
        .dr-mod:hover { border-color: color-mix(in srgb, var(--dr-accent) 55%, transparent); background: color-mix(in srgb, var(--dr-accent) 9%, rgba(255,255,255,0.04)); }
        .dr-mod-n { font-family: var(--lv2-font-mono); font-size: 10.5px; font-weight: 800; letter-spacing: 0.12em; color: var(--dr-accent); }
        .dr-mod b { font-family: var(--lv2-font-display); font-size: 14.5px; font-weight: 600; line-height: 1.3; color: #ffffff; }
        .dr-mod-p { font-family: var(--lv2-font-display); font-size: 13px; line-height: 1.45; color: rgba(222,230,250,0.66); }
        /* the final task: one wide panel in the course's three colours */
        .dr-final {
          position: relative; overflow: hidden; margin-top: 18px; padding: 24px 26px; border-radius: 20px;
          display: flex; align-items: center; gap: 20px;
          background: radial-gradient(80% 140% at 0% 0%, rgba(127,178,255,0.22), transparent 60%), radial-gradient(70% 140% at 100% 100%, rgba(255,143,224,0.18), transparent 60%), linear-gradient(170deg, #111a33, #090e1c);
          border: 1px solid rgba(157,140,255,0.4);
          box-shadow: 0 24px 50px -28px rgba(9,14,28,0.85), inset 0 1px 0 rgba(255,255,255,0.08);
        }
        .dr-final .dr-part-tag { color: #ff8fe0; }
        .dr-final-glyph { flex-shrink: 0; width: 56px; height: 56px; border-radius: 16px; display: inline-flex; align-items: center; justify-content: center; color: #ffd27a; background: rgba(255,210,122,0.12); border: 1px solid rgba(255,210,122,0.45); box-shadow: 0 0 26px -6px rgba(255,210,122,0.8); }
        .dr-final-glyph svg { width: 28px; height: 28px; display: block; }
        .dr-final h3 { margin: 4px 0 0; font-family: var(--lv2-font-display); font-size: clamp(1.35rem, 2vw, 1.6rem); font-weight: 500; letter-spacing: -0.02em; color: #ffffff; }
        .dr-final p { margin: 6px 0 0; max-width: 760px; font-family: var(--lv2-font-display); font-size: 15px; line-height: 1.6; color: rgba(222,230,250,0.78); }
        @media (max-width: 980px) {
          .dr-part-cell { grid-column: span 12; }
          .dr-mods { grid-template-columns: repeat(auto-fill, minmax(min(100%, 220px), 1fr)); }
        }
        /* on a phone every card stacks, the screen full width under the words */
        @media (max-width: 640px) {
          .dr-part, .dr-part.narrow { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto auto auto 1fr; grid-template-areas: "titles" "blurb" "pv" "mods"; }
          .dr-part .dr-pv, .dr-part.narrow .dr-pv { align-self: start; max-height: none; width: 100%; justify-self: stretch; margin: 8px 0 6px; }
        }
        @media (max-width: 560px) { .dr-final { flex-direction: column; align-items: flex-start; } }

        /* the second half of a headline, in solid blue */
        .dr-em { font-style: normal; color: #2b59c3; }
        .dr-em-night { color: #8fb4ff; }

        /* who it is for: two columns on sand */
        .dr-who { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); gap: 64px; align-items: start; }
        .dr-stat { margin: 30px 0 0; padding: 22px 24px; display: flex; gap: 18px; align-items: center; border-radius: 18px; background: #ffffff; border: 1px solid #e2d9cb; box-shadow: 0 24px 44px -34px rgba(20,30,60,0.45); }
        .dr-stat b { font-family: var(--lv2-font-display); font-size: 40px; font-weight: 600; letter-spacing: -0.02em; line-height: 1; color: #2b59c3; white-space: nowrap; }
        .dr-stat span { font-family: var(--lv2-font-display); font-size: 14px; line-height: 1.5; color: rgba(17,22,38,0.82); }
        /* four learners as paper cards, each in its own colour */
        .dr-who-grid { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px; }
        .dr-who-grid > li, .dr-who-grid > li > * { height: 100%; }
        .dr-who-card {
          position: relative; overflow: hidden; box-sizing: border-box; height: 100%; display: flex; flex-direction: column;
          padding: 26px 26px 24px; border-radius: 18px; background: #ffffff; border: 1px solid #e2d9cb;
          box-shadow: 0 24px 44px -34px rgba(20,30,60,0.45);
          transition: transform .25s ease, box-shadow .25s ease;
        }
        .dr-who-card::before { content: ""; position: absolute; left: 0; right: 0; top: 0; height: 3px; background: var(--dr-who); }
        .dr-who-card:hover { transform: translateY(-3px); box-shadow: 0 30px 50px -34px rgba(20,30,60,0.55); }
        .dr-who-head { display: flex; align-items: center; gap: 12px; }
        .dr-who-glyph { flex-shrink: 0; width: 36px; height: 36px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; color: var(--dr-who); background: color-mix(in srgb, var(--dr-who) 12%, transparent); }
        .dr-who-glyph svg { width: 19px; height: 19px; display: block; }
        .dr-who-tag { font-family: var(--lv2-font-mono); font-size: 11.5px; font-weight: 700; line-height: 1.3; letter-spacing: 0.14em; text-transform: uppercase; color: #2b59c3; }
        .dr-who-quote { position: relative; margin: 22px 0 18px; }
        .dr-who-mark { position: absolute; left: -6px; top: -26px; z-index: 0; font-family: var(--lv2-font-display); font-size: 72px; font-weight: 600; line-height: 1; color: var(--dr-who); opacity: 0.35; pointer-events: none; user-select: none; }
        .dr-who-card q { position: relative; z-index: 1; display: block; quotes: none; font-family: var(--lv2-font-display); font-size: clamp(1.15rem, 1.5vw, 1.3rem); line-height: 1.3; letter-spacing: -0.01em; font-weight: 500; color: #14161d; }
        .dr-who-card p { margin: auto 0 0; padding-top: 14px; border-top: 1px solid #ece4d7; font-family: var(--lv2-font-display); font-size: 14.5px; line-height: 1.55; color: rgba(17,22,38,0.78); }
        @media (prefers-reduced-motion: reduce) { .dr-who-card { transition: none; } .dr-who-card:hover { transform: none; } }
        @media (max-width: 1100px) { .dr-who-card { padding: 22px 20px 20px; } .dr-who { gap: 44px; } }

        /* how it works: the steps as tabs, and the chosen step's real screen */
        .dr-how-head { max-width: 760px; }
        .dr-how-body { margin-top: 44px; display: grid; grid-template-columns: minmax(0, 4fr) minmax(0, 7fr); gap: 44px; align-items: start; }
        .dr-how-steps { display: grid; gap: 10px; }
        .dr-how-step {
          display: grid; grid-template-columns: 40px minmax(0, 1fr); gap: 16px; width: 100%; box-sizing: border-box; padding: 18px; margin: 0;
          border-radius: 16px; border: 1px solid transparent; background: transparent; text-align: left; cursor: pointer; color: inherit; font: inherit;
          transition: background-color .2s ease, border-color .2s ease, box-shadow .2s ease;
        }
        .dr-how-step:hover { background: rgba(255,255,255,0.5); }
        .dr-how-step.on { background: #fbf8f3; border-color: #e2d9cb; box-shadow: 0 18px 34px -26px rgba(30,40,70,0.5); }
        .dr-how-n { width: 40px; height: 40px; box-sizing: border-box; border-radius: 50%; display: grid; place-items: center; font-family: var(--lv2-font-display); font-size: 16px; font-weight: 650; color: #5d6472; border: 1.5px solid #cfc5b5; }
        .dr-how-step.on .dr-how-n { background: #2b59c3; border-color: #2b59c3; color: #ffffff; }
        .dr-how-words { display: block; min-width: 0; }
        .dr-how-words b { display: block; padding-top: 8px; font-family: var(--lv2-font-display); font-size: 18px; font-weight: 600; letter-spacing: -0.01em; color: #14161d; }
        .dr-how-text { display: block; margin-top: 8px; font-family: var(--lv2-font-display); font-size: 15px; line-height: 1.55; color: rgba(17,22,38,0.82); }
        .dr-how-shot { margin: 0; border-radius: 14px; overflow: hidden; background: #ffffff; border: 1px solid #d5ccbd; box-shadow: 0 40px 70px -44px rgba(20,30,60,0.55); }
        .dr-how-bar { height: 38px; display: flex; align-items: center; gap: 7px; padding: 0 14px; background: #ebe5db; border-bottom: 1px solid #d9d0c2; }
        .dr-how-bar i { flex-shrink: 0; width: 10px; height: 10px; border-radius: 50%; background: #cdc3b3; }
        .dr-how-bar span { margin-left: 12px; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-family: var(--lv2-font-display); font-size: 13px; color: #3a4658; }
        .dr-how-imgs { position: relative; aspect-ratio: 16 / 9; background: #f6f2ec; }
        .dr-how-imgs img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: top; display: block; opacity: 0; transition: opacity .45s ease; user-select: none; }
        .dr-how-imgs img.on { opacity: 1; }
        .dr-how-real { margin: 22px 0 0; text-align: right; font-family: var(--lv2-font-display); font-size: 13.5px; color: #5d6472; }
        @media (prefers-reduced-motion: reduce) { .dr-how-imgs img, .dr-how-step { transition: none; } }

        /* price: one wide card, the price on night and what it includes as tiles on paper */
        .dr-buy { display: grid; grid-template-columns: minmax(0, 4.4fr) minmax(0, 7.6fr); border-radius: 24px; overflow: hidden; background: #fbf8f3; border: 1px solid #ddd3c4; box-shadow: 0 40px 80px -50px rgba(20,30,60,0.55); }
        .dr-buy-left { position: relative; isolation: isolate; display: flex; flex-direction: column; justify-content: center; align-items: flex-start; padding: 60px 40px 52px; color: #ffffff; background: radial-gradient(120% 90% at 0% 0%, rgba(58,110,224,0.35), transparent 60%), #0e1626; }
        .dr-amount { position: relative; margin-top: 38px; display: flex; flex-wrap: wrap; align-items: center; gap: 12px 14px; font-family: var(--lv2-font-display); }
        /* a faint ring of light behind the figure */
        .dr-amount::before {
          content: ""; position: absolute; z-index: -1; left: -64px; top: 50%; width: 300px; height: 300px; transform: translateY(-50%); border-radius: 50%; pointer-events: none;
          background: conic-gradient(from 200deg, rgba(127,178,255,0) 0deg, rgba(127,178,255,0.42) 90deg, rgba(157,140,255,0.34) 170deg, rgba(95,208,216,0.26) 250deg, rgba(127,178,255,0) 330deg);
          -webkit-mask-image: radial-gradient(circle, transparent 50%, #000 56%, #000 62%, transparent 70%);
          mask-image: radial-gradient(circle, transparent 50%, #000 56%, #000 62%, transparent 70%);
          filter: blur(8px); opacity: 0.8;
        }
        .dr-amount b { display: inline-flex; align-items: flex-start; font-weight: 650; color: #ffffff; line-height: 0.84; }
        .dr-amount-cur { margin: 6px 4px 0 0; font-size: 44px; line-height: 1; font-weight: 600; color: rgba(255,255,255,0.86); }
        .dr-amount b > span:last-child { font-size: 120px; letter-spacing: -0.05em; }
        .dr-amount-chips { display: flex; flex-direction: column; align-items: flex-start; gap: 7px; }
        .dr-amount-chip { display: inline-flex; align-items: center; height: 26px; padding: 0 10px; border-radius: 999px; background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.18); font-family: var(--lv2-font-mono); font-size: 10px; font-weight: 600; letter-spacing: 0.12em; text-transform: uppercase; color: rgba(255,255,255,0.86); white-space: nowrap; }
        .dr-buy-btn {
          margin-top: 40px; display: flex; width: 100%; box-sizing: border-box; justify-content: center; align-items: center; gap: 12px; height: 64px; border-radius: 999px; text-decoration: none;
          background: linear-gradient(135deg, #3a6ee0 0%, #2b59c3 100%); color: #ffffff;
          font-family: var(--lv2-font-display); font-size: 18px; font-weight: 650;
          box-shadow: 0 18px 36px -16px rgba(58,110,224,0.9), inset 0 1px 0 rgba(255,255,255,0.35);
          transition: transform .15s ease, box-shadow .2s ease;
        }
        .dr-buy-btn:hover { transform: translateY(-1px); box-shadow: 0 22px 40px -16px rgba(58,110,224,1), inset 0 1px 0 rgba(255,255,255,0.4); }
        .dr-buy-btn:focus-visible { outline: 2px solid #a9c5ff !important; outline-offset: 3px; }
        .dr-buy-left > .dr-amount, .dr-buy-left > .dr-buy-btn, .dr-buy-left > .dr-buy-signin { align-self: stretch; }
        .dr-buy-signin { margin: 18px 0 0; text-align: center; font-family: var(--lv2-font-display); font-size: 14.5px; color: rgba(255,255,255,0.74); }
        .dr-buy-signin a { color: #a9c5ff; text-decoration: underline; text-underline-offset: 3px; }
        .dr-buy-signin a:focus-visible { outline-color: #a9c5ff !important; }
        .dr-buy-right { padding: 56px 52px; }
        .dr-buy-right h3 { margin: 0 0 22px; font-family: var(--lv2-font-display); font-size: 24px; font-weight: 600; letter-spacing: -0.015em; color: #14161d; }
        .dr-inc { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
        .dr-inc-tile {
          display: flex; flex-direction: column; gap: 14px; padding: 20px 22px; border-radius: 16px; background: #ffffff; border: 1px solid #e2d9cb; font-family: var(--lv2-font-display);
          transition: transform .2s ease, border-color .2s ease;
        }
        .dr-inc-tile:last-child { grid-column: 1 / -1; flex-direction: row; align-items: center; gap: 18px; }
        .dr-inc-tile:hover { transform: translateY(-2px); border-color: rgba(43,89,195,0.45); }
        .dr-inc-glyph { flex-shrink: 0; width: 40px; height: 40px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; background: #e3ecfd; color: #2b59c3; }
        .dr-inc-glyph svg { width: 21px; height: 21px; display: block; }
        .dr-inc-words { display: block; min-width: 0; }
        .dr-inc-words b { display: block; font-size: 16.5px; font-weight: 600; line-height: 1.3; color: #14161d; }
        .dr-inc-words span { display: block; margin-top: 5px; font-size: 14.5px; line-height: 1.5; color: rgba(17,22,38,0.8); }
        @media (prefers-reduced-motion: reduce) { .dr-inc-tile { transition: none; } .dr-inc-tile:hover { transform: none; } }
        .dr-inc-tile { position: relative; overflow: hidden; isolation: isolate; }
        .dr-inc-glyph, .dr-inc-words { position: relative; z-index: 1; }
        .dr-inc-num { display: none; }

        /* A, night glass: the whole card goes night, the tiles are the glass
           tiles from What you learn with a lit top edge in their accent */
        .dr-buy[data-inc="a"] .dr-buy-right { background: radial-gradient(70% 60% at 100% 0%, rgba(127,178,255,0.14), transparent 70%), #0e1626; border-left: 1px solid rgba(255,255,255,0.08); }
        .dr-buy[data-inc="a"] .dr-buy-right h3 { color: #ffffff; }
        .dr-buy[data-inc="a"] .dr-inc-tile { border-radius: 16px; background: rgba(255,255,255,0.045); border: 1px solid rgba(255,255,255,0.1); transition: transform .2s ease, border-color .2s ease, background .2s ease; }
        .dr-buy[data-inc="a"] .dr-inc-tile::before { content: ""; position: absolute; left: 16px; right: 16px; top: 0; height: 2px; border-radius: 2px; background: linear-gradient(90deg, transparent, var(--inc), transparent); box-shadow: 0 0 12px var(--inc); }
        .dr-buy[data-inc="a"] .dr-inc-tile:hover { border-color: color-mix(in srgb, var(--inc) 55%, transparent); background: color-mix(in srgb, var(--inc) 7%, rgba(255,255,255,0.04)); }
        .dr-buy[data-inc="a"] .dr-inc-glyph { background: color-mix(in srgb, var(--inc) 14%, transparent); color: var(--inc); }
        .dr-buy[data-inc="a"] .dr-inc-words b { font-size: 17px; color: #ffffff; }
        .dr-buy[data-inc="a"] .dr-inc-words span { color: rgba(222,230,250,0.72); }

        /* B, tinted paper: each tile a soft wash of its accent, with a faint
           ghost number like the part cards */
        .dr-buy[data-inc="b"] .dr-inc-tile { border-radius: 18px; background: color-mix(in srgb, var(--inc) 11%, #ffffff); border: 1px solid color-mix(in srgb, var(--inc) 35%, transparent); }
        .dr-buy[data-inc="b"] .dr-inc-tile:hover { border-color: color-mix(in srgb, var(--inc) 70%, transparent); }
        .dr-buy[data-inc="b"] .dr-inc-glyph { background: #ffffff; color: var(--inc); box-shadow: 0 0 0 1px var(--inc); }
        .dr-buy[data-inc="b"] .dr-inc-num { display: block; position: absolute; right: 14px; bottom: -12px; z-index: 0; font-family: var(--lv2-font-mono); font-size: 64px; font-weight: 700; line-height: 1; letter-spacing: -0.04em; color: color-mix(in srgb, var(--inc) 14%, transparent); pointer-events: none; }
        .dr-buy[data-inc="b"] .dr-inc-words b { font-size: 17px; color: #14161d; }
        .dr-buy[data-inc="b"] .dr-inc-words span { font-size: 14.5px; color: rgba(17,22,38,0.8); }

        /* C, gradient badge: white tiles on a thin teal-blue-violet hairline,
           a large gradient badge and a short gradient rule under the title */
        .dr-buy[data-inc="c"] .dr-inc-tile {
          border-radius: 18px; border: 1px solid transparent;
          background: linear-gradient(#ffffff, #ffffff) padding-box, linear-gradient(135deg, rgba(10,112,133,0.55), rgba(43,89,195,0.55) 55%, rgba(87,68,201,0.55)) border-box;
          box-shadow: 0 22px 40px -30px rgba(43,89,195,0.45);
          transition: transform .2s ease, box-shadow .2s ease;
        }
        .dr-buy[data-inc="c"] .dr-inc-tile:hover { transform: translateY(-3px); border-color: transparent; box-shadow: 0 28px 48px -28px rgba(43,89,195,0.6); }
        .dr-buy[data-inc="c"] .dr-inc-glyph { width: 56px; height: 56px; background: linear-gradient(135deg, #0a7085, #2b59c3 55%, #5744c9); color: #ffffff; box-shadow: 0 10px 20px -10px rgba(43,89,195,0.8); }
        .dr-buy[data-inc="c"] .dr-inc-glyph svg { width: 24px; height: 24px; }
        .dr-buy[data-inc="c"] .dr-inc-words b { font-size: 18px; font-weight: 650; color: #14161d; }
        .dr-buy[data-inc="c"] .dr-inc-words b::after { content: ""; display: block; width: 36px; height: 3px; margin-top: 9px; border-radius: 2px; background: linear-gradient(90deg, #0a7085, #2b59c3 55%, #5744c9); }
        .dr-buy[data-inc="c"] .dr-inc-words span { margin-top: 10px; font-size: 15px; }
        @media (prefers-reduced-motion: reduce) { .dr-buy[data-inc] .dr-inc-tile { transition: none; } .dr-buy[data-inc] .dr-inc-tile:hover { transform: none; } }

        @media (max-width: 900px) {
          .dr-who { grid-template-columns: minmax(0, 1fr); gap: 36px; }
          .dr-who-grid { grid-template-columns: minmax(0, 1fr); }
          .dr-how-body, .dr-buy { grid-template-columns: minmax(0, 1fr); }
          .dr-how-body { gap: 28px; }
          .dr-how-real { text-align: left; }
          .dr-buy-left, .dr-buy-right { padding: 44px 24px; }
          .dr-amount b > span:last-child { font-size: 88px; }
          .dr-amount-cur { font-size: 36px; margin-top: 4px; }
          .dr-inc { grid-template-columns: minmax(0, 1fr); }
          .dr-inc-tile:last-child { flex-direction: column; align-items: stretch; gap: 14px; }
          .dr-buy[data-inc="a"] .dr-buy-right { border-left: 0; border-top: 1px solid rgba(255,255,255,0.08); }
        }
        /* on a phone the window title wraps rather than cutting off */
        @media (max-width: 480px) {
          .dr-how-bar { height: auto; min-height: 38px; padding: 8px 14px; }
          .dr-how-bar span { white-space: normal; line-height: 1.35; }
        }

        @media (max-width: 980px) {
          .dr-hero-grid { grid-template-columns: minmax(0, 1fr); gap: 30px; }
          .dr-sim { max-width: 620px; }
        }
        /* below 375px the header cannot fit the brand, Sign in and the Purchase
           pill; Sign in stays reachable from the price card */
        @media (max-width: 374px) { .dr-page .lv2-nav-aside { display: none; } }
        @media (max-width: 560px) { .dr-hero-img { object-position: 78% center; } }
      `}</style>
    </div>
  );
}
