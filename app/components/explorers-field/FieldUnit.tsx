"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import CourseLockup from "@/app/components/CourseLockup";
import ByAlgorithmX from "@/app/components/ByAlgorithmX";
import { AccreditedMark } from "@/app/components/accreditation/AccreditedMark";
import { CX, ENROL, LOGIN, PRICE_FIGURE } from "./content";
import { demoStatus, findTell, isDone, remainingTells, TELLS, TELL_COUNT } from "./demo";
import "./field-unit.css";

/* /cyberexplorers, "Field Unit" (landing lab round 9, owner 27 Nov: "push it
 * live"). A port of landing-lab/r9-explorers.html: same sections in the live
 * order (nav, the "Case board" hero (owner approved, Dec 2026) with the film
 * in the HUD screen on a holo-deck, the skills band, the six hackers board
 * with the finale bar, 01 why now, 02 the tap-the-three-tells demo, 03 the
 * story (Alex, ARC, WREN, STATIC), 04 the mission reel + kit with the
 * certificate banner, the Cyber Heroes trust card, 05 the parent
 * commitments, FAQ, the price console with the clearance ladder, footer).
 *
 * Styles are one scoped sheet (field-unit.css, prefix cx9). State is data-*
 * attributes; scroll reveal sets data-shown imperatively so a re-render can
 * never wipe it. The trailer autoplays muted and loops (owner rule: hero
 * videos keep playing); the fixed pause button stops the video and every
 * animation, and reduced motion skips autoplay and reveals. */


const reducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const iv = (i: number) => ({ "--i": i }) as CSSProperties;

function Arrow() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14 M13 6l6 6-6 6" />
    </svg>
  );
}

/* ── nav: the hex reticle lockup, three links (hidden under 960px), Enrol ── */
function Nav() {
  const N = CX.nav;
  return (
    <div className="wrap">
      <nav className="cx9-nav" aria-label="Cyber Explorers">
        {/* the course's own lockup and byline, exactly as on the previous
            page (owner: the logo never changes) */}
        <Link className="cx9-lock" href={N.home.href} aria-label={N.home.ariaLabel}>
          <CourseLockup id="explorers" size={0.8} tone="sand" />
          <span className="lk-by" aria-hidden="true"><ByAlgorithmX by={N.bylineBy} brand={N.bylineBrand} wordClassName="dim" /></span>
        </Link>
        {N.links.map((l) =>
          l.href.startsWith("#")
            ? <a key={l.label} className="l" href={l.href}>{l.label}</a>
            : <Link key={l.label} className="l" href={l.href}>{l.label}</Link>,
        )}
        <Link className="btn" href={ENROL}>{N.enrol}</Link>
      </nav>
    </div>
  );
}

/* ── the hero screen: the real trailer. The film talks, so it first tries
   to play once through from the top WITH sound. Browsers usually refuse
   that on a first visit, so it falls back to the muted loop (muted is set
   on the element before play(): React's muted prop alone does not reach
   the DOM attribute) and switches the sound on at the visitor's first
   tap or key press anywhere on the page, unless they pressed Mute or the
   page is paused. A sound run that reaches the end drops back to the
   muted loop. If even a muted play is refused, or the visitor prefers
   reduced motion, a play button shows; it starts the film with sound.
   The Play with sound / Mute button keeps the visitor in control. ── */
function Trailer({ still }: { still: boolean }) {
  const V = CX.hero.video, S = CX.hero.screen;
  const ref = useRef<HTMLVideoElement>(null);
  const screenRef = useRef<HTMLDivElement>(null);
  const [needsTap, setNeedsTap] = useState(false);
  const [sound, setSound] = useState(false);
  const started = useRef(false);
  const userMuted = useRef(false);
  const stillRef = useRef(still);

  /* the muted loop; a refusal shows the centre play button */
  const playMutedLoop = useCallback(() => {
    const v = ref.current;
    if (!v) return;
    v.muted = true;
    v.loop = true;
    setSound(false);
    v.play().then(() => { started.current = true; setNeedsTap(false); }).catch(() => setNeedsTap(true));
  }, []);

  /* once through from the top with sound; rejects if the browser refuses */
  const playWithSound = useCallback((): Promise<void> => {
    const v = ref.current;
    if (!v) return Promise.reject(new Error("no video"));
    v.currentTime = 0;
    v.muted = false;
    v.loop = false;
    return v.play().then(() => { started.current = true; setNeedsTap(false); setSound(true); });
  }, []);

  const toggleSound = () => {
    const v = ref.current;
    if (!v) return;
    if (sound) { userMuted.current = true; v.muted = true; setSound(false); return; }
    playWithSound().catch(playMutedLoop);
  };

  /* the centre play button: a real tap, so sound is allowed */
  const start = () => { playWithSound().catch(playMutedLoop); };

  /* only fires once a sound run (loop off) reaches the end */
  const onEnded = () => playMutedLoop();

  useEffect(() => {
    if (reducedMotion()) {
      const id = window.setTimeout(() => setNeedsTap(true), 0);
      return () => window.clearTimeout(id);
    }
    /* a touch only lets a page play sound once the finger lifts, so listen
       for the release events as well as the press */
    const EVENTS = ["pointerdown", "pointerup", "touchend", "click", "keydown"] as const;
    const opts = { capture: true } as const;
    let alive = true, armed = false, trying = false;
    const disarm = () => {
      if (!armed) return;
      armed = false;
      EVENTS.forEach((n) => window.removeEventListener(n, onFirst, opts));
    };
    /* the first interaction anywhere switches the sound on; it never
       cancels or alters that interaction */
    function onFirst(e: Event) {
      const t = e.target;
      /* the trailer's own buttons do their own thing; the page pause button
         is not a request for sound, so wait for the next interaction */
      if (t instanceof Element) {
        if (t.closest(".cx9-pause")) return;
        if (screenRef.current?.contains(t) && t.closest("button")) { disarm(); return; }
      }
      if (userMuted.current) { disarm(); return; }
      if (stillRef.current || trying) return;
      /* where the browser says this event does not allow sound (a finger
         going down, Escape), wait for one that does */
      const ua = (navigator as Navigator & { userActivation?: { isActive: boolean } }).userActivation;
      if (ua && !ua.isActive) return;
      trying = true;
      playWithSound().then(disarm, playMutedLoop).finally(() => { trying = false; });
    }
    playWithSound().catch(() => {
      if (!alive) return;
      playMutedLoop();
      if (userMuted.current) return;
      armed = true;
      EVENTS.forEach((n) => window.addEventListener(n, onFirst, opts));
    });
    return () => { alive = false; disarm(); };
  }, [playWithSound, playMutedLoop]);

  /* the page's pause button stops the trailer; resuming restarts it only
     if it was already running (reduced motion still waits for a tap) */
  useEffect(() => {
    stillRef.current = still;
    const v = ref.current;
    if (!v) return;
    if (still) v.pause();
    else if (started.current) v.play().catch(() => setNeedsTap(true));
  }, [still]);

  /* the frame (owner approved "Case board", Dec 2026): a dark screen with a
     title bar, cyan HUD corners and the ARC secure net tag. Only the frame
     changed; everything above is the film's behaviour, untouched. */
  return (
    <div className="cx9-film">
      <small className="net" aria-hidden="true">{S.net}</small>
      <div className="cx9-screen" ref={screenRef}>
        <div className="bar"><i /><i /><i /><span>{S.title}</span><b>{S.duration}</b></div>
        <div className="vid">
          <video ref={ref} src={V.src} poster={V.poster} muted loop playsInline preload="auto" aria-label={V.ariaLabel} onEnded={onEnded} />
          {needsTap && (
            <button type="button" className="play" aria-label={S.play} onClick={start}>
              <span><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg></span>
            </button>
          )}
          <button type="button" className="snd" aria-pressed={sound} onClick={toggleSound}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 9h4l5-4v14l-5-4H4z" />
              {sound ? <path d="M17 9l5 6 M22 9l-5 6" /> : <path d="M16.5 8.5a5 5 0 0 1 0 7 M19 6a8.5 8.5 0 0 1 0 12" />}
            </svg>
            <span>{sound ? S.mute : S.sound}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

/* the hero stands on a holo-deck: six faint beams in the villains' colours
   behind the copy, and a perspective light grid running to a glowing
   horizon (CSS only; it stops with Pause motion and for reduced motion).
   On phones the film comes first. */
function Hero({ still }: { still: boolean }) {
  const H = CX.hero;
  return (
    <div className="cx9-stage">
      <div className="beams" aria-hidden="true">
        {CX.crew.villains.map((v, i) => <i key={v.id} style={{ "--c": v.c, left: `${6 + i * 15.5}%` } as CSSProperties} />)}
      </div>
      <header className="cx9-hero" id="top">
        <div className="wrap g">
          <div className="cx9-copy">
            <ul className="cx9-chips" data-reveal>
              <li className="live">{H.chips.live}</li>
              {H.chips.rest.map((c) => <li key={c}>{c}</li>)}
            </ul>
            <h1 data-reveal style={iv(1)}>{H.h1} <em>{H.h1Em}</em></h1>
            <p className="lead" data-reveal style={iv(2)}>{H.lead}</p>
            <div className="cx9-cta" data-reveal style={iv(3)}>
              <Link className="btn" href={ENROL}>{H.primary} <Arrow /></Link>
              <a className="btn ghost" href={H.secondary.href}>{H.secondary.label}</a>
            </div>
            <div className="cx9-acc" data-reveal style={iv(4)}><AccreditedMark course="cyber-explorers" size={34} /></div>
          </div>
          <div className="cx9-art" data-reveal style={iv(2)}>
            <Trailer still={still} />
          </div>
        </div>
      </header>
    </div>
  );
}

/* the band under the hero: what a child learns to do. Four copies make the
   loop seamless; only the first is read out */
function Skills() {
  const K = CX.skills;
  return (
    <div className="cx9-strip" role="region" aria-label={K.label}>
      <div className="tr">
        {[0, 1, 2, 3].map((copy) => (
          <ul key={copy} aria-hidden={copy ? true : undefined}>
            {K.items.map((t) => <li key={t}>{t}</li>)}
          </ul>
        ))}
      </div>
    </div>
  );
}

/* the six hackers: one card each (portrait, file number, name, the real
   threat, what your child learns, the missions), then the finale bar */
function Crew() {
  const C = CX.crew;
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    <section className="cx9-crew" aria-labelledby="cx9-crew-h">
      <div className="wrap">
        <div className="cx9-sech">
          <p className="kick" data-reveal>{C.tagline}</p>
          <h2 id="cx9-crew-h" data-reveal style={iv(1)}>{C.h2} <em>{C.h2Em}</em></h2>
          <p className="sub" data-reveal style={iv(2)}>{C.sub}</p>
        </div>
        <ul className="cx9-cards">
          {C.villains.map((v, i) => (
            <li key={v.id} className="cx9-vcard" data-reveal style={{ "--c": v.c, "--i": i % 3 } as CSSProperties}>
              <span className="port">
                <Image src={`/explorers/crew/${v.id}.webp`} alt={`${v.name}, a hacker in the course`} fill sizes="(max-width: 960px) 92vw, 390px" />
              </span>
              <div className="txt">
                <span className="mono">{C.filePrefix} {pad(i + 1)}</span>
                <h3>{v.name}</h3>
                <span className="real">{v.real}</span>
                <p>{v.learn}</p>
                <ul className="nums">{v.missions.map((m) => <li key={m}>{C.missionPrefix} {pad(m)}</li>)}</ul>
              </div>
            </li>
          ))}
        </ul>
        <p className="cx9-finale" data-reveal>{C.finale.a}<b>{C.finale.b}</b>{C.finale.c}</p>
      </div>
    </section>
  );
}

/* the small mark on each story card: ARC a reticle, WREN a voice waveform
   (no picture of WREN on purpose), STATIC a broken signal */
const STORY_ICON: Record<string, string> = {
  arc: "M12 3v4 M12 17v4 M3 12h4 M17 12h4 M12 8a4 4 0 100 8 4 4 0 000-8z",
  wren: "M3 10v4 M7 7v10 M11 4v16 M15 8v8 M19 10v4",
  static: "M2 12h4l2-5 3 10 3-12 3 9 2-2h3",
};

/* ── 03: the story. Alex from the film as the recruit file, then the three
   names a child meets: ARC, WREN, STATIC (with the six villain heads) ── */
function Story() {
  const S = CX.story, R = S.recruit;
  return (
    <section className="flush" aria-labelledby="cx9-story-h">
      <div className="wrap">
        <span className="mono tagline" data-reveal>{S.tagline}</span>
        <h2 id="cx9-story-h" data-reveal style={iv(1)}>{S.h2} <em>{S.h2Em}</em></h2>
        <p className="sub" data-reveal style={iv(2)}>{S.sub}</p>
        <div className="cx9-story">
          <figure className="cx9-recruit" data-reveal>
            <span className="ph"><Image src={R.img} alt={R.alt} fill sizes="(max-width: 960px) 90vw, 360px" /></span>
            <span className="file">{R.tag}</span>
            <figcaption><b>{R.name}</b><span>{R.caption}</span></figcaption>
          </figure>
          <ul className="cx9-cast">
            {S.cards.map((c, i) => (
              <li key={c.id} data-reveal style={iv(i + 1)}>
                <span className="ic" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={STORY_ICON[c.id]} /></svg>
                </span>
                <div>
                  <span className="mono">{c.label}</span>
                  <h3>{c.t}</h3>
                  <p>{c.p}</p>
                  {c.id === "static" && (
                    <ul className="heads" aria-hidden="true">
                      {CX.crew.villains.map((v) => (
                        <li key={v.id}><Image src={`/explorers/crew/${v.id}.webp`} alt="" width={40} height={40} sizes="40px" /></li>
                      ))}
                    </ul>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/* ── 02: the phishing message with three tells to tap ── */
function Demo() {
  const D = CX.demo;
  const [found, setFound] = useState<ReadonlyArray<string>>([]);
  const timers = useRef<number[]>([]);
  const done = isDone(found);
  const tap = (id: string) => setFound((f) => findTell(f, id));
  const clearTimers = () => { timers.current.forEach((t) => window.clearTimeout(t)); timers.current = []; };
  useEffect(() => clearTimers, []);

  const onShow = () => {
    clearTimers();
    if (done) { setFound([]); return; }
    const left = remainingTells(found);
    if (reducedMotion()) { setFound((f) => left.reduce(findTell, f)); return; }
    left.forEach((id, i) => { timers.current.push(window.setTimeout(() => tap(id), 350 * (i + 1))); });
  };

  const tell = (t: (typeof TELLS)[keyof typeof TELLS]) => {
    const on = found.includes(t.id);
    return (
      <button type="button" className="tell" data-label={t.label} data-found={on ? "" : undefined} aria-pressed={on}
        aria-label={on ? `${t.text}, ${t.label}` : t.text} onClick={() => tap(t.id)}>
        {t.text}
      </button>
    );
  };

  return (
    <section className="flush" aria-labelledby="cx9-demo-h">
      <div className="wrap">
        <span className="mono tagline" data-reveal>{D.tagline}</span>
        <h2 id="cx9-demo-h" data-reveal style={iv(1)}>{D.h2} <em>{D.h2Em}</em></h2>
        <div className="cx9-demo">
          <div className="cx9-phone hud" id="demo" data-reveal data-done={done ? "" : undefined}>
            <div className="top mono"><b>{D.evidence}</b><span>{D.instruction}</span></div>
            <div className="cx9-msg">
              <div className="from"><strong>{D.sender}</strong>{tell(TELLS.sender)}</div>
              Your account will be {tell(TELLS.pressure)} unless you verify it now at {tell(TELLS.link)}
              <span className="fakebtn" aria-hidden="true">{D.fakeButton}</span>
            </div>
            <div className="foot mono">
              <span className="cx9-pips" aria-hidden="true">
                {Array.from({ length: TELL_COUNT }, (_, i) => <i key={i} data-on={i < found.length ? "" : undefined} />)}
              </span>
              <b role="status">{demoStatus(found)}</b>
            </div>
          </div>
          <div className="cx9-say">
            <figure className="cx9-quote before" data-reveal data-live={done ? undefined : ""}>
              <span className="mono">{D.before.label}</span><p>{D.before.quote}</p>
            </figure>
            <figure className="cx9-quote after" data-reveal style={iv(1)} data-live={done ? "" : undefined}>
              <span className="mono">{D.after.label}</span><p>{D.after.quote}</p>
            </figure>
            <div className="cx9-try" data-reveal style={iv(2)}>
              <button type="button" className="btn ghost" onClick={onShow}>{done ? D.reset : D.show}</button>
              <span>{D.note}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── 04: the mission reel, the four kit tiles and the certificate banner
   (the six villains have their own section under the hero) ── */
function Course() {
  const C = CX.course;
  /* two copies make the loop seamless; the second is decoration only */
  const reel = (copy: number) => C.reel.map((s) => (
    <li key={`${copy}-${s.n}`} aria-hidden={copy ? true : undefined}>
      <figure>
        <span className="ph"><Image src={`/explorers/scenes/m${s.n}-cold-open.jpg`} alt="" fill sizes="300px" /></span>
        <figcaption>{s.label}</figcaption>
      </figure>
    </li>
  ));
  return (
    <section id={C.id} className="flush">
      <div className="wrap">
        <span className="mono tagline" data-reveal>{C.tagline}</span>
        <h2 data-reveal style={iv(1)}>{C.h2} <em>{C.h2Em}</em></h2>
        <p className="sub" data-reveal style={iv(2)}>{C.sub}</p>
        <div className="cx9-reel" data-reveal role="region" aria-label={C.reelLabel}>
          <ul className="tr">
            {reel(0)}
            {reel(1)}
          </ul>
        </div>
        <div className="cx9-kit">
          {C.kit.map((k, i) => "cert" in k ? (
            /* the certificate: a full-width banner under the four tiles */
            <div key={k.t} className="cert" data-reveal style={iv(i)}>
              <AccreditedMark course="cyber-explorers" size={48} />
              <div><h3>{k.t}</h3><p>{k.p}</p></div>
            </div>
          ) : (
            <div key={k.t} data-reveal style={iv(i)}>
              <b>{k.n}</b>
              <h3>{k.t}</h3>
              {k.p && <p>{k.p}</p>}
              {k.verbs.length > 0 && <ul className="cx9-verbs">{k.verbs.map((v) => <li key={v}>{v}</li>)}</ul>}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Faq() {
  const F = CX.faq;
  return (
    <section className="flush" aria-labelledby="cx9-faq-h">
      <div className="wrap">
        <div className="cx9-faqhead">
          <span className="mono tagline" data-reveal>{F.tagline}</span>
          <h2 id="cx9-faq-h" data-reveal style={iv(1)}>{F.h2}</h2>
        </div>
        <div className="cx9-faq">
          {F.items.map((f, i) => (
            <details key={f.q} open={i === 0}>
              <summary><span className="n">0{i + 1}</span>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/** The page. fontClass carries the three next/font variables from the server wrapper (ExplorersFieldUnit). */
export default function FieldUnit({ fontClass }: { fontClass: string }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [still, setStill] = useState(false);
  const [year, setYear] = useState(2026);
  const W = CX.why, T = CX.trust, P = CX.parents, PR = CX.price, FO = CX.footer, M = CX.motion;

  /* the live footer's year, set after mount so server and client agree */
  useEffect(() => {
    const id = window.setTimeout(() => setYear(new Date().getFullYear()), 0);
    return () => window.clearTimeout(id);
  }, []);

  /* reveal on scroll (data-shown) */
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const els = Array.from(root.querySelectorAll<HTMLElement>("[data-reveal]"));
    if (reducedMotion() || typeof IntersectionObserver === "undefined") {
      els.forEach((el) => el.setAttribute("data-shown", ""));
      return;
    }
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.setAttribute("data-shown", "");
      io.unobserve(e.target);
    }), { threshold: 0.12 });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div ref={rootRef} className={`cx9 ${fontClass}`} data-still={still ? "" : undefined}>
      <Nav />
      <Hero still={still} />

      <Skills />

      <main>
        <Crew />

        <section>
          <div className="wrap">
            <span className="mono tagline" data-reveal>{W.tagline}</span>
            <h2 data-reveal style={iv(1)}>{W.h2} <em>{W.h2Em}</em></h2>
            <p className="sub" data-reveal style={iv(2)}>{W.sub}</p>
            <div className="cx9-intel">
              {W.cards.map((c, i) => (
                <div className="cx9-card" key={c.label} data-reveal style={iv(i)}>
                  <span className="mono">{c.label}</span>
                  <b>{c.a}<i>{c.mid}</i>{c.b}</b>
                  <p>{c.p}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <Demo />
        <Story />
        <Course />

        <section className="flush">
          <div className="wrap">
            <div className="cx9-trust" data-reveal>
              <Image src={T.img.src} alt={T.img.alt} width={T.img.width} height={T.img.height} sizes="150px" />
              <div><span className="mono">{T.label}</span><h3>{T.h3}</h3><p>{T.p}</p></div>
              <Link className="btn ghost" href={T.link.href}>{T.link.label}</Link>
            </div>
          </div>
        </section>

        <section id={P.id} className="flush">
          <div className="wrap">
            <span className="mono tagline" data-reveal>{P.tagline}</span>
            <h2 data-reveal style={iv(1)}>{P.h2} <em>{P.h2Em}</em></h2>
            <ul className="cx9-pledge">
              {P.pledges.map((p, i) => (
                <li className="cx9-pl" key={p.t} data-reveal style={iv(i % 3)}>
                  <span className="ic" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={p.icon} /></svg>
                  </span>
                  <h3>{p.t}</h3>
                  <p>{p.p}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <Faq />

        <section className="flush" aria-labelledby="cx9-price-h">
          <div className="wrap">
            <div className="cx9-price hud" data-reveal>
              <div>
                <div className="amt"><sup>£</sup>{PRICE_FIGURE}</div>
                <span className="mono once">{PR.once}</span>
              </div>
              <div>
                <h2 id="cx9-price-h">{PR.h2}</h2>
                <ul>{PR.bullets.map((b) => <li key={b}>{b}</li>)}</ul>
                <div className="row">
                  <Link className="btn" href={ENROL}>{PR.primary}</Link>
                  <Link className="l" href={LOGIN}>{PR.login}</Link>
                </div>
              </div>
              <div className="cx9-ladwrap">
                <p className="mono cap" id="cx9-ladder-h">{PR.ladderLabel}</p>
                <ol className="cx9-ladder" aria-labelledby="cx9-ladder-h">
                  {PR.ladder.map((r, i) => (
                    <li key={r} style={{ "--n": i } as CSSProperties}><span className="k" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>{r}</li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="cx9-foot">
        <div className="wrap row">
          <span className="cpy">{FO.copyrightPrefix}{year}{FO.copyrightSuffix}</span>
          <nav aria-label={FO.ariaLabel}>
            {FO.links.map((l) => (l.href.startsWith("/") ? <Link key={l.label} href={l.href}>{l.label}</Link> : <a key={l.label} href={l.href}>{l.label}</a>))}
          </nav>
        </div>
        <p className="wrap legal">{FO.legal}</p>
      </footer>

      <button type="button" className="cx9-pause" aria-label={still ? M.play : M.pause} aria-pressed={still} onClick={() => setStill((s) => !s)}>
        {still
          ? <svg viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><path d="M3 1.5v9l7.5-4.5z" /></svg>
          : <svg viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><rect x="2" y="1.5" width="3" height="9" /><rect x="7" y="1.5" width="3" height="9" /></svg>}
      </button>
    </div>
  );
}
