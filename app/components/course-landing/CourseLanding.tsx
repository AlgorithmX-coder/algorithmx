"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import Link from "next/link";

import Nav from "@/app/components/landing-v2/Nav";
import Footer from "@/app/components/landing-v2/Footer";
import ProofBand from "@/app/components/ProofBand";
import { COURSE_ACCREDITATION } from "@/app/lib/courseAccreditation";
import { AccreditedMark } from "@/app/components/accreditation/AccreditedMark";
import { FadeUp } from "@/app/components/landing-v2/utilities";
import { sectionMark, sectionMarkBare } from "@/app/components/sectionMark";
import ByAlgorithmX from "@/app/components/ByAlgorithmX";
import AwarenessRadar from "@/app/components/course-marks/AwarenessRadar";
import ClearedChip from "@/app/components/course-marks/ClearedChip";
import FluentSpark from "@/app/components/course-marks/FluentSpark";
import { consumerCourse, enrolHref, formatPence, purchasePath } from "@/app/lib/consumerCatalogue";
import { CONSUMER_CHECKOUT_OPEN, TESTER_FREE_ACCESS } from "@/app/lib/launchSwitch";
import { FIRM_LICENCE_LINE, FIRMS_LINE, LANDING, REAL_SCREENS_LINE, withPrice, type LandingShot, type LandingSlug } from "./landingContent";
import type { LandingModule } from "./landingModules";
import { clearedLength } from "@/app/ai-cleared/salesFacts";
import { FluentLeastLength, fluentModuleCount } from "@/app/ai-fluent/salesFacts";
import "./course-landing.css";

/**
 * The individual landing for AI Cleared, AI Fluent and Cyber Awareness (owner
 * 2026-12-07: from the homepage each course has its own landing; Cyber
 * Secured, all three for a firm, stays on /corporate). One page for the
 * three, built on the Desk Ready landing (app/desk-ready/DeskReadyLanding.tsx,
 * the owner asked on 2026-12-03 for these courses to be designed like Desk
 * Ready): the shared Nav with the course lockup, a photographic hero band
 * with the real course on a laptop, the accreditations band, sand sections
 * that reveal on scroll, and the shared Footer.
 *
 * The words are in landingContent.ts, the modules come from each course's
 * manifests (landingModules.ts), and the price from the consumer catalogue.
 * Every picture of the course is a real capture of the course player, saved
 * under public/course-landings/<slug>/.
 *
 * `signedIn` is a signed-in person without a seat: the buttons go straight to
 * the buy page, Sign in goes, and a line points anyone whose firm holds a
 * licence to their invite. While the tester period is on and checkout is
 * shut, those buttons open the course instead, where the tester grant is
 * given (app/<slug>/course), as signing up from here does.
 *
 * `hasCourse` is someone who already holds the course: every button reads
 * "Open the course" and goes to /<slug>/course, the nav's button reads
 * "Your course", and nothing offers to sell it to them again.
 */

const MARK: Record<LandingSlug, (size: number) => ReactNode> = {
  "ai-cleared": (size) => <ClearedChip size={size} />,
  "ai-fluent": (size) => <FluentSpark size={size} />,
  "cyber-awareness": (size) => <AwarenessRadar size={size} />,
};

const SECTIONS: ReadonlyArray<readonly [id: string, label: string]> = [
  ["who", "Who it is for"],
  ["learn", "What you learn"],
  ["how", "How it works"],
  ["price", "Price"],
  ["questions", "Questions"],
];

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

const shotSrc = (slug: LandingSlug, file: string) => `/course-landings/${slug}/${file}.webp`;
const shotSet = (slug: LandingSlug, file: string) => `/course-landings/${slug}/${file}-960.webp 960w, /course-landings/${slug}/${file}.webp 1600w`;

/* The course lockup in the nav: the course's own chip, the wordmark (the
 * sign-in doors' mono capitals, the second word in the course colour) and
 * the real "by AlgorithmX" byline. It sits on night over the hero and sand
 * below, so the ink follows the nav's tone. */
function CourseBrand({ slug }: { slug: LandingSlug }) {
  const [plain, acc] = LANDING[slug].word;
  return (
    <span className="clp-lock">
      {MARK[slug](32)}
      <span className="clp-lock-col">
        <span className="clp-lock-name">
          {plain} <em>{acc}</em>
        </span>
        <span className="clp-lock-by">
          <ByAlgorithmX wordStyle={{ opacity: 0.62 }} />
        </span>
      </span>
    </span>
  );
}

/* The hero laptop: the real course, one screen at a time, with labelled tabs
 * underneath that move on by themselves (paused on hover or focus, and not
 * at all for anyone who asks for reduced motion). Desk Ready's "tour". */
function HeroScreens({ slug, shots, caption }: { slug: LandingSlug; shots: LandingShot[]; caption: string }) {
  const [active, setActive] = useState(0);
  const [held, setHeld] = useState(false);
  const [still, setStill] = useState(true);
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);

  /* Starts still, so the server render and the first client render agree. */
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const on = () => setStill(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  const pick = (i: number, focus = false) => {
    const n = (i + shots.length) % shots.length;
    setActive(n);
    if (focus) tabs.current[n]?.focus();
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const k = e.key;
    if (k === "ArrowRight" || k === "ArrowDown") pick(active + 1, true);
    else if (k === "ArrowLeft" || k === "ArrowUp") pick(active - 1, true);
    else if (k === "Home") pick(0, true);
    else if (k === "End") pick(shots.length - 1, true);
    else return;
    e.preventDefault();
  };

  const shot = shots[active];

  return (
    <figure
      className="clp-lt"
      data-held={held ? "true" : "false"}
      data-still={still ? "true" : "false"}
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setHeld(false);
      }}
    >
      <div className="clp-lt-laptop">
        <div className="clp-lt-lid">
          <span className="clp-lt-cam" aria-hidden />
          <div className="clp-lt-screen">
            <div className="clp-lt-stack" role="tabpanel" id={`clp-lt-panel`} aria-labelledby={`clp-lt-tab-${shot.id}`}>
              {shots.map((s, i) => (
                <img
                  key={s.id}
                  className={i === active ? "clp-lt-shot on" : "clp-lt-shot"}
                  src={shotSrc(slug, s.file)}
                  srcSet={shotSet(slug, s.file)}
                  sizes="(max-width: 980px) 94vw, 660px"
                  width={1600}
                  height={1000}
                  alt={i === active ? s.alt : ""}
                  aria-hidden={i === active ? undefined : true}
                  loading={i === 0 ? "eager" : "lazy"}
                  fetchPriority={i === 0 ? "high" : "low"}
                  decoding="async"
                  draggable={false}
                />
              ))}
            </div>
            <span className="clp-lt-glass" aria-hidden />
          </div>
        </div>
        <div className="clp-lt-base" aria-hidden>
          <span className="clp-lt-notch" />
        </div>
      </div>
      <div className="clp-lt-tabs" role="tablist" aria-label="Screens from the course" onKeyDown={onKey}>
        {shots.map((s, i) => (
          <button
            key={s.id}
            ref={(el) => {
              tabs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`clp-lt-tab-${s.id}`}
            aria-selected={i === active}
            aria-controls="clp-lt-panel"
            tabIndex={i === active ? 0 : -1}
            className="clp-lt-tab"
            onClick={() => pick(i)}
          >
            {s.label}
            {/* the timer: when this bar fills, the next screen comes up */}
            {i === active && !still && <span className="clp-lt-tick" aria-hidden onAnimationEnd={() => pick(active + 1)} />}
          </button>
        ))}
      </div>
      <figcaption className="clp-lt-cap">{caption}</figcaption>
    </figure>
  );
}

/* How it works: the four steps as tabs down the left, the chosen step's real
 * screen on the right in a plain window frame. Desk Ready's HowItWorks. */
function HowItWorks({ slug }: { slug: LandingSlug }) {
  const steps = LANDING[slug].how.steps;
  const [active, setActive] = useState(0);
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);

  const pick = (i: number) => {
    const n = (i + steps.length) % steps.length;
    setActive(n);
    tabs.current[n]?.focus();
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const k = e.key;
    if (k === "ArrowDown" || k === "ArrowRight") pick(active + 1);
    else if (k === "ArrowUp" || k === "ArrowLeft") pick(active - 1);
    else if (k === "Home") pick(0);
    else if (k === "End") pick(steps.length - 1);
    else return;
    e.preventDefault();
  };

  const step = steps[active];

  return (
    <div className="clp-how-body">
      <FadeUp>
        <div className="clp-how-steps" role="tablist" aria-orientation="vertical" aria-label={`How ${consumerCourse(slug)?.name ?? "the course"} works`} onKeyDown={onKey}>
          {steps.map((s, i) => (
            <button
              key={s.id}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`clp-how-tab-${s.id}`}
              aria-selected={i === active}
              aria-controls="clp-how-panel"
              tabIndex={i === active ? 0 : -1}
              className="clp-how-step"
              data-on={i === active ? "true" : undefined}
              onClick={() => setActive(i)}
            >
              <span className="clp-how-n" aria-hidden>
                {i + 1}
              </span>
              <span className="clp-how-words">
                <b>{s.label}</b>
                {i === active && <span className="clp-how-text">{s.text}</span>}
              </span>
            </button>
          ))}
        </div>
      </FadeUp>
      <FadeUp delay={0.08} y={20}>
        <figure className="clp-how-shot" role="tabpanel" id="clp-how-panel" aria-labelledby={`clp-how-tab-${step.id}`}>
          <div className="clp-how-bar" aria-hidden>
            <i />
            <i />
            <i />
            <span>{step.cap}</span>
          </div>
          <div className="clp-how-imgs">
            {steps.map((s, i) => (
              <img
                key={s.id}
                className={i === active ? "on" : undefined}
                src={shotSrc(slug, s.file)}
                srcSet={shotSet(slug, s.file)}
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
        <p className="clp-how-real">{REAL_SCREENS_LINE}</p>
      </FadeUp>
    </div>
  );
}

/* The module grid: each module a dark panel, as Desk Ready's parts. Its
 * width in a 12-column row, so the rows end level: five modules run three
 * then two, seven run four then three, eight run four and four, nine run
 * three by three. */
function spanFor(i: number, count: number): number {
  if (count % 3 === 0) return 4;
  if (count % 4 === 0) return 3;
  if (count === 5) return i < 3 ? 4 : 6;
  if (count === 7) return i < 4 ? 3 : 4;
  return 4;
}

/* The course home behind a landing, as /desk-ready/course is Desk Ready's. */
function courseHomeHref(slug: LandingSlug): string {
  return `/${slug}/course`;
}

const ARROW = (
  <span aria-hidden style={{ marginLeft: 10, fontSize: 17, lineHeight: 1 }}>
    &rarr;
  </span>
);

export default function CourseLanding({
  slug,
  modules,
  signedIn = false,
  hasCourse = false,
}: {
  slug: LandingSlug;
  modules: LandingModule[];
  signedIn?: boolean;
  hasCourse?: boolean;
}) {
  const copy = LANDING[slug];
  const course = consumerCourse(slug);
  const pence = course?.pence ?? 0;
  const price = formatPence(pence);
  const name = course?.name ?? `${copy.word[0]} ${copy.word[1]}`;
  /* Every Purchase button. Signed out: sign-up until checkout opens, then the
   * buy page (enrolHref, CONSUMER_CHECKOUT_OPEN). Signed in without a seat:
   * the buy page, as the old offer card did; while the tester period is on
   * and checkout is shut, the course itself, which grants it. */
  const courseHref = courseHomeHref(slug);
  const buyHref = signedIn ? (TESTER_FREE_ACCESS && !CONSUMER_CHECKOUT_OPEN ? courseHref : purchasePath(slug)) : enrolHref(slug);
  const signIn = course?.signIn ?? `/${slug}/login`;
  const signUp = course?.signUp ?? `/${slug}/signup`;
  const released = modules.filter((m) => m.available).length;
  const totalMinutes = modules.reduce((s, m) => s + m.minutes, 0);

  const [activeSection, setActiveSection] = useState("");
  const heroRef = useRef<HTMLElement>(null);
  const [overHero, setOverHero] = useState(true);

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
    <a key={id} href={`#${id}`} aria-current={activeSection === id ? "location" : undefined} className="clp-chip" data-on={activeSection === id ? "true" : undefined}>
      {label}
    </a>
  );

  /* `place` names the button in the tap counts (app/lib/tapTracking.ts). */
  const buyButton = (className: string, place: "hero" | "price" | "closing") =>
    hasCourse ? (
      <Link href={courseHref} className={className} data-track={`open-course:${place}`}>
        Open the course
        {ARROW}
      </Link>
    ) : (
      <Link href={buyHref} className={className} data-track={`buy:${place}`}>
        Purchase for {price}
        {ARROW}
      </Link>
    );

  return (
    <div className="clp" data-course={slug} data-dark={overHero ? "true" : undefined}>
      <Nav
        brand={<CourseBrand slug={slug} />}
        tone={overHero ? "night" : "sand"}
        showTelemetry={false}
        showSiteLinks={false}
        homeHref={course?.landing ?? `/${slug}`}
        ctaTone="teal"
        /* Sign in and Sign up sit in the header for anyone without the
           course, signed in or not, like every other course's landing
           (owner, 2026-12-09). The Purchase buttons stay on the page. */
        aside={hasCourse ? undefined : { label: "Sign in", href: signIn }}
        cta={hasCourse ? { label: "Your course", href: courseHref } : { label: "Sign up", href: signUp }}
        centre={
          <nav className="clp-navsections" aria-label="On this page">
            {SECTIONS.map(chip)}
          </nav>
        }
      />
      <main className="clp-main">
        {/* HERO ───────────────────────────────────────────── */}
        <section ref={heroRef} className="clp-hero-band" data-track-area="hero">
          <div className="clp-hero-media" aria-hidden>
            <picture>
              {copy.photo.webp ? <source type="image/webp" srcSet={copy.photo.webp} /> : null}
              <img src={copy.photo.jpg} alt="" className="clp-hero-img" style={{ objectPosition: copy.photo.position }} fetchPriority="high" />
            </picture>
            <span className="clp-hero-scrim" />
            <span className="clp-hero-fade" />
          </div>
          <div className="clp-section clp-hero-section">
            <div className="clp-hero-grid">
              <div className="clp-hero">
                <FadeUp>
                  <p style={sectionMarkBare} className="clp-hero-eyebrow">
                    {copy.hero.eyebrow}
                  </p>
                </FadeUp>
                <FadeUp delay={0.06}>
                  <h1 className="clp-h1">
                    {copy.hero.h1[0]}
                    <span className="clp-grad-night">{copy.hero.h1[1]}</span>
                  </h1>
                </FadeUp>
                <FadeUp delay={0.12}>
                  <p className="clp-hero-lede">
                    <strong>{name}</strong> {copy.hero.lead}
                  </p>
                </FadeUp>
                <FadeUp delay={0.18}>
                  <div className="clp-cta-row">
                    {buyButton("clp-pill", "hero")}
                    <a href="#learn" className="clp-pill-ghost">
                      See what you learn
                    </a>
                  </div>
                  {signedIn && !hasCourse ? <p className="clp-licence">{FIRM_LICENCE_LINE}</p> : null}
                </FadeUp>
                <FadeUp delay={0.24}>
                  <ul className="clp-trust">
                    <li>{price} once, yours for life</li>
                    <li>{copy.hero.trust[0]}</li>
                    <li>{copy.hero.trust[1]}</li>
                  </ul>
                </FadeUp>
                <FadeUp delay={0.3}>
                  <AccreditedMark course={slug} size={40} style={{ marginTop: 22 }} />
                </FadeUp>
              </div>
              <FadeUp delay={0.15} y={30}>
                <HeroScreens slug={slug} shots={copy.hero.shots} caption={copy.hero.caption} />
              </FadeUp>
            </div>
          </div>
        </section>

        {/* ACCREDITATIONS ─────────────────────────────────── */}
        <ProofBand tone="sand" accredited={COURSE_ACCREDITATION[slug].scheme} />

        {/* WHO IT IS FOR ──────────────────────────────────── */}
        <section id="who" className="clp-section">
          <div className="clp-who">
            <FadeUp>
              <p style={sectionMark}>Who it is for</p>
              <h2 style={h2}>
                {copy.who.h2[0]}
                <em className="clp-em">{copy.who.h2[1]}</em>
              </h2>
              <p style={lede}>{copy.who.lede}</p>
              <p className="clp-stat">
                <b>{copy.who.fact.big}</b>
                <span>
                  {copy.who.fact.text}
                  {copy.who.fact.source ? (
                    <>
                      {" "}
                      <a className="clp-src" href={copy.who.fact.source.href} target="_blank" rel="noopener noreferrer">
                        {copy.who.fact.source.label}
                      </a>
                    </>
                  ) : null}
                </span>
              </p>
            </FadeUp>
            <ul className="clp-who-rows">
              {copy.who.rows.map((w, i) => (
                <li key={w.tag}>
                  <FadeUp delay={0.06 * i}>
                    <div className="clp-who-row">
                      <span className="clp-who-tag">{w.tag}</span>
                      <div>
                        <p className="clp-who-sit">{w.situation}</p>
                        <p className="clp-who-out">{w.outcome}</p>
                      </div>
                    </div>
                  </FadeUp>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* WHAT YOU LEARN ─────────────────────────────────── */}
        <section id="learn" className="clp-section">
          <span className="clp-glow" aria-hidden />
          <FadeUp>
            <p style={sectionMark}>What you learn</p>
            <h2 style={h2}>
              {copy.learn.h2[0]}
              <span className="clp-grad">{copy.learn.h2[1]}</span>
            </h2>
            <p style={lede}>{copy.learn.lede}</p>
            <p className="clp-learn-meta">
              <span>{slug === "ai-fluent" ? fluentModuleCount : modules.length} modules</span>
              <span>{slug === "ai-cleared" ? `${clearedLength.charAt(0).toUpperCase()}${clearedLength.slice(1)}` : slug === "ai-fluent" ? FluentLeastLength : totalMinutes < 110 ? `About ${Math.round(totalMinutes / 5) * 5} minutes` : `About ${Math.round(totalMinutes / 60)} hours`} in all</span>
              <span>{released === modules.length ? "Every module released" : `${released} of ${modules.length} released`}</span>
            </p>
          </FadeUp>
          <ol className="clp-mods">
            {modules.map((m, i) => (
              <li key={m.n} className="clp-mod-cell" style={{ "--span": spanFor(i, modules.length) } as CSSProperties}>
                <FadeUp delay={0.04 * i}>
                  <article className="clp-mod" data-available={m.available ? "true" : "false"}>
                    <span className="clp-mod-ghost" aria-hidden>
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <header className="clp-mod-head">
                      <span className="clp-mod-tag">
                        Module {i + 1}, {m.minutes} min
                      </span>
                      <span className="clp-mod-state">{m.available ? "Released" : "Coming next"}</span>
                    </header>
                    <h3>{m.title}</h3>
                    {m.promise ? <p>{m.promise}</p> : null}
                  </article>
                </FadeUp>
              </li>
            ))}
          </ol>
          {copy.learn.finale ? (
            <FadeUp delay={0.1}>
              <article className="clp-final">
                <span className="clp-final-glyph" aria-hidden>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M6 3h12v4a6 6 0 0 1-12 0z" />
                    <path d="M6 5H3v1a4 4 0 0 0 4 4M18 5h3v1a4 4 0 0 1-4 4M12 13v4M8 21h8M10 17h4v4h-4z" />
                  </svg>
                </span>
                <span>
                  <span className="clp-final-tag">{copy.learn.finale.tag}</span>
                  <h3>{copy.learn.finale.title}</h3>
                  <p>{copy.learn.finale.text}</p>
                </span>
              </article>
            </FadeUp>
          ) : null}
        </section>

        {/* HOW IT WORKS ───────────────────────────────────── */}
        <section id="how" className="clp-section">
          <FadeUp>
            <div className="clp-how-head">
              <p style={sectionMark}>How it works</p>
              <h2 style={h2}>
                {copy.how.h2[0]}
                <em className="clp-em">{copy.how.h2[1]}</em>
              </h2>
              <p style={lede}>{copy.how.lede}</p>
            </div>
          </FadeUp>
          <HowItWorks slug={slug} />
        </section>

        {/* PRICE ──────────────────────────────────────────── */}
        <section id="price" className="clp-section">
          <FadeUp>
            <div className="clp-buy">
              <div className="clp-buy-left">
                <p style={{ ...sectionMark, background: "rgba(255,255,255,0.12)", boxShadow: "none" }}>Price</p>
                <h2 style={{ ...h2, color: "#ffffff" }}>
                  One price,
                  <br />
                  <em className="clp-em clp-em-night">yours for life</em>
                </h2>
                <div className="clp-amount">
                  <b>{price}</b>
                  <span>
                    once
                    <small>lifetime access</small>
                  </span>
                </div>
                {buyButton("clp-buy-btn", "price")}
                {hasCourse ? null : signedIn ? (
                  <p className="clp-buy-signin">{FIRM_LICENCE_LINE}</p>
                ) : (
                  <p className="clp-buy-signin">
                    Already have an account? <Link href={signIn}>Sign in</Link>
                  </p>
                )}
              </div>
              <div className="clp-buy-right">
                <h3>Everything is included</h3>
                <ul>
                  {copy.included.map(([title, text]) => (
                    <li key={title}>
                      <b>{title}</b>
                      <span>{text}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </FadeUp>
          <FadeUp delay={0.06}>
            <p className="clp-firms">
              <span>{FIRMS_LINE.text}</span>
              <Link href={FIRMS_LINE.href}>
                {FIRMS_LINE.link}
                <span aria-hidden> &rarr;</span>
              </Link>
            </p>
          </FadeUp>
        </section>

        {/* QUESTIONS ──────────────────────────────────────── */}
        <section id="questions" className="clp-section">
          <div className="clp-faq">
            <FadeUp>
              <p style={sectionMark}>Questions</p>
              <h2 style={h2}>
                Before you <em className="clp-em">start</em>
              </h2>
            </FadeUp>
            <div className="clp-faq-list">
              {copy.faq.map((f, i) => (
                <FadeUp key={f.q} delay={0.04 * i}>
                  <details className="clp-faq-item">
                    <summary>
                      <span>{f.q}</span>
                      <i aria-hidden />
                    </summary>
                    <p>{withPrice(f.a, price)}</p>
                  </details>
                </FadeUp>
              ))}
            </div>
          </div>
        </section>

        {/* FINAL CALL ─────────────────────────────────────── */}
        <section className="clp-section clp-close-section" data-track-area="closing">
          <FadeUp>
            <div className="clp-close">
              <span className="clp-close-mark" aria-hidden>
                {MARK[slug](56)}
              </span>
              <h2 style={{ ...h2, textAlign: "center" }}>
                {copy.close.h2[0]}
                <span className="clp-grad">{copy.close.h2[1]}</span>
              </h2>
              <p className="clp-close-text">{copy.close.text}</p>
              <div className="clp-cta-row clp-close-ctas">
                {buyButton("clp-pill", "closing")}
                <a href="#learn" className="clp-pill-quiet">
                  See what you learn
                </a>
              </div>
              <p className="clp-close-small">{price} once, yours for life.</p>
            </div>
          </FadeUp>
        </section>
      </main>
      <Footer tone="sand" />
    </div>
  );
}
