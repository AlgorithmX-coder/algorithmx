"use client";
/* eslint-disable @next/next/no-img-element */

import { Children, useEffect, useRef, useState } from "react";
import Link from "next/link";
import BrandCube from "@/app/components/BrandCube";
import CourseLockup, { COURSE_HREF } from "@/app/components/CourseLockup";
import SchoolBrand, { SchoolAtom } from "@/app/schools/SchoolBrand";
import { reveal, reduced } from "@/app/components/home-holo/fx";
import { AXS, splitHeadline } from "./content";
import { CITY } from "./geo";
import { ICONS, type IconName } from "./icons";
import HoloHeadline from "./HoloHeadline";
import HoloGlobe from "./HoloGlobe";
import SchoolsHeroFilm from "./SchoolsHeroFilm";
import ProductFrame from "./ProductFrame";
import HoloEnquiryForm from "./HoloEnquiryForm";
import { COURSES, COURSE_ORDER, STAGES, STAGE_ORDER, firstCourse, isCourse, isStage, phaseFor, type Course, type Stage } from "./courses";
import NetworkField from "./NetworkField";

import "./schools.css";
import "./clean.css";

/* Hologram Campus, the /schools page (owner's pick from the twenty-concept
 * landing lab round 2, 2026-11-21: "push it live"). The live homepage's
 * language carried to schools: platinum ground with a faint grid, a glass
 * capsule nav with the real Learning Atom lockup, the headline accent drawn
 * from coloured points, a hologram globe with Britain gold and lesson arcs,
 * the Atom powering the two phase cards along wires, a glass browser frame
 * for the six product screens. Same copy, same sections, same order as the
 * page it replaces; everything lives under .sv1 so the stylesheet cannot
 * leak. Reveal state is a data-in attribute set imperatively (a class on
 * className would be wiped by the next re-render). */

const PHASE_KEY = "ax-schools-phase";
const COURSE_KEY = "ax-schools-course";
const MOTION_KEY = "ax-schools-motion";

function Icon({ name, size = 16, sw = 2 }: { name: IconName; size?: number; sw?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[name]} /></svg>;
}

/* the cleaner look (owner 12-24): a section label drops its "// " code prefix */
const Pill = ({ children }: { children: React.ReactNode }) => <span className="pill">{Children.map(children, (c) => (typeof c === "string" ? c.replace(/^\/\/\s*/, "") : c))}</span>;

function Grad({ h, span }: { h: string; span: string }) {
  const [a, b, c] = splitHeadline(h, span);
  return <>{a}<span className="acc">{b}</span>{c}</>;
}

const Corners = () => <><span className="corner tl" /><span className="corner tr" /><span className="corner bl" /><span className="corner br" /></>;

/* ── nav: glass capsule, chips with a scroll-spy, School login, the cyan pill ── */
function Nav() {
  const [on, setOn] = useState("");
  useEffect(() => {
    const secs = AXS.nav.items.map((c) => document.getElementById(c.id)).filter((s): s is HTMLElement => !!s);
    if (!secs.length) return;
    /* the chip for the section crossing the reading line; none lit in the hero or the footer */
    const vis = new Set<string>();
    const io = new IntersectionObserver((ents) => {
      ents.forEach((en) => { if (en.isIntersecting) vis.add(en.target.id); else vis.delete(en.target.id); });
      setOn(AXS.nav.items.find((c) => vis.has(c.id))?.id ?? "");
    }, { rootMargin: "-40% 0px -55% 0px" });
    secs.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, []);
  return (
    <header className="nav">
      <div className="capsule">
        <Link className="lockup" href={AXS.hero.backLink.href} aria-label="AlgorithmX home"><SchoolBrand /></Link>
        <nav className="chips" aria-label={AXS.nav.centre.ariaLabel}>
          {AXS.nav.items.map((c) => <a key={c.id} href={`#${c.id}`} className={on === c.id ? "on" : ""} aria-current={on === c.id ? "location" : undefined}>{c.label}</a>)}
        </nav>
        {/* Owner 2026-12-07: stands out like Get in touch, as its own pill */}
        <a className="loginPill" href={AXS.nav.aside.href}><Icon name="lock" size={14} sw={2.2} />{AXS.nav.aside.label}</a>
        <a className="ctaPill" href={AXS.nav.cta.href}>{AXS.nav.cta.label}<Icon name="arrow" size={16} sw={2.2} /></a>
      </div>
    </header>
  );
}

/* ── FAQ: six hairline rows; open state is React state only ── */
function Faq() {
  const [open, setOpen] = useState(-1);
  const F = AXS.faq;
  return (
    <section className="s wrap" id="questions">
      <div className="shead" data-reveal><Pill>{F.eyebrow}</Pill><h2 className="h2"><Grad h={F.headline} span={F.headlineGradientSpan} /></h2></div>
      <div className="faq">
        {F.items.map((it, i) => (
          <div className={`faq-item ${i === open ? "open" : ""}`} key={it.q} data-reveal style={{ "--d": `${i * 0.05}s` } as React.CSSProperties}>
            <button type="button" aria-expanded={i === open} onClick={() => setOpen(i === open ? -1 : i)}>
              <span className="n">{String(i + 1).padStart(2, "0")}</span><span className="q">{it.q}</span><span className="pm"><Icon name="plus" size={14} sw={2.2} /></span>
            </button>
            <div className="faq-a"><div><p>{it.a}</p></div></div>
          </div>
        ))}
      </div>
    </section>
  );
}

const PAUSE = <svg viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><rect x="2" y="1.5" width="3" height="9" rx="1" /><rect x="7" y="1.5" width="3" height="9" rx="1" /></svg>;
const PLAY = <svg viewBox="0 0 12 12" fill="currentColor" aria-hidden="true"><path d="M3 1.5v9l7.5-4.5z" /></svg>;

/* The hero: "e" (the live page, owner 2026-12-06) puts the classroom film
   behind the words on the left and the globe, a fifth smaller, on the right
   (SchoolsHeroFilm); "globe" is the earlier globe-only hero, kept for the
   local hero lab (app/schools/hero-lab) as a comparison. */
export type SchoolsHeroVisual = "globe" | "e";

export default function SchoolsHolo({ hero = "e" }: { hero?: SchoolsHeroVisual } = {}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const powerRef = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<Stage>("primary");
  const [course, setCourse] = useState<Course>("heroes");
  const [motion, setMotion] = useState(true);
  /* the film may only start once the remembered choice and reduced motion
     have been read, so a reduced-motion visitor never sees it play */
  const [motionKnown, setMotionKnown] = useState(false);
  /* ?phase= / ?course= (shareable) or the remembered choice, and the
     remembered motion state, read after mount so server and first client
     render agree */
  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        const sp = new URLSearchParams(window.location.search);
        const q = sp.get("phase"), qc = sp.get("course");
        const stored = window.localStorage.getItem(PHASE_KEY), storedC = window.localStorage.getItem(COURSE_KEY);
        const p: Stage = isStage(q) ? q : isStage(stored) ? stored : "primary";
        const c: Course = isCourse(qc) ? qc : isCourse(storedC) && COURSES[storedC].phases.includes(p) ? storedC : firstCourse(p);
        setPhase(phaseFor(c, p)); setCourse(c);
      } catch {}
      try {
        const m = window.localStorage.getItem(MOTION_KEY);
        setMotion(m ? m === "playing" : !reduced());
      } catch { setMotion(!reduced()); }
      setMotionKnown(true);
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  const toggleMotion = () => {
    const next = !motion;
    setMotion(next);
    try { window.localStorage.setItem(MOTION_KEY, next ? "playing" : "paused"); } catch {}
  };

  const remember = (p: Stage, c: Course) => {
    try {
      window.localStorage.setItem(PHASE_KEY, p);
      window.localStorage.setItem(COURSE_KEY, c);
      const u = new URL(window.location.href);
      u.searchParams.set("phase", p);
      u.searchParams.set("course", c);
      window.history.replaceState(null, "", u.toString());
    } catch {}
  };

  /* The phase switch lights up that phase's courses; it does not move the page. */
  const choosePhase = (p: Stage) => {
    const c = COURSES[course].phases.includes(p) ? course : firstCourse(p);
    setPhase(p); setCourse(c); remember(p, c);
  };

  /* Picking a course goes straight down to its real screens (owner
     2026-12-07). Arrow keys move the choice without moving the page. */
  const chooseCourse = (c: Course, go = true) => {
    const p = phaseFor(c, phase);
    setPhase(p); setCourse(c); remember(p, c);
    if (go) document.getElementById("product")?.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "start" });
  };

  /* reveal on scroll, scoped to this root */
  useEffect(() => { const root = rootRef.current; return root ? reveal(root) : undefined; }, []);

  /* the power wires from the Atom down to each course tile, ending on the
     card's top edge above it; redrawn on resize and when the choice moves
     (the hot wire follows the chosen course) */
  useEffect(() => {
    const wrap = powerRef.current; if (!wrap) return;
    const svg = wrap.querySelector<SVGSVGElement>(".wires"), card = wrap.querySelector<HTMLElement>(".picker"), tiles = Array.from(wrap.querySelectorAll<HTMLElement>(".ctile"));
    if (!svg || !card) return;
    const draw = () => {
      const w = wrap.clientWidth, h = wrap.clientHeight; if (!w) return;
      svg.setAttribute("width", String(w)); svg.setAttribute("height", String(h)); svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
      const sx = w / 2, sy = 56;
      const pos = (el: HTMLElement) => { let x = 0, y = 0; for (let n: HTMLElement | null = el; n && n !== wrap; n = n.offsetParent as HTMLElement | null) { x += n.offsetLeft; y += n.offsetTop; } return [x, y]; };
      const ey = pos(card)[1];
      /* stacked tiles (narrow screens) share one wire into the card */
      const xs = new Set<number>();
      svg.innerHTML = tiles.map((t, i) => {
        const ex = Math.round(pos(t)[0] + t.offsetWidth / 2);
        if (xs.has(ex)) return ""; xs.add(ex);
        const d = `M${sx} ${sy} L${sx} ${sy + 14} C${sx} ${sy + (ey - sy) * 0.7}, ${ex} ${ey - (ey - sy) * 0.5}, ${ex} ${ey}`;
        const hot = t.getAttribute("aria-checked") === "true" ? "hot" : "";
        return `<path class="wire ${hot}" d="${d}" pathLength="100"/><path class="pulse ${hot}" d="${d}" pathLength="100" style="--i:${i}"/><circle class="tap ${hot}" cx="${ex}" cy="${ey}" r="5"/>`;
      }).join("");
    };
    const ro = new ResizeObserver(draw); ro.observe(wrap); draw();
    return () => ro.disconnect();
  }, [course]);

  /* arrow keys move along a radio group, as a native one would */
  const onRadioKey = <T,>(e: React.KeyboardEvent, list: T[], cur: T, pick: (v: T) => void, sel: string) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft" && e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1;
    const i = (list.indexOf(cur) + step + list.length) % list.length;
    pick(list[i]);
    powerRef.current?.querySelectorAll<HTMLElement>(sel)[i]?.focus();
  };
  const PHASE_LIST = STAGE_ORDER;

  const H = AXS.hero, PR = AXS.proof, RC = AXS.reach, PH = AXS.phase, P = AXS.product, HW = AXS.howItWorks, CL = AXS.classroom, RV = AXS.receive, EN = AXS.enquiry, FO = AXS.footer, MB = AXS.backdrop.motionButton;
  const cityChips = Object.keys(CITY).map((n) => <span className="fchip" key={n}><img src={`/schools/flags/${CITY[n][0]}.png`} alt="" />{n}</span>);
  const srcChip = (k: string) => <span className="fchip src" key={k}><img src="/schools/flags/gb.png" alt="" />{AXS.backdrop.label.head}</span>;
  const rowA = [srcChip("a"), ...cityChips.slice(0, 11)], rowB = [...cityChips.slice(11), srcChip("b")];
  const dup = (row: React.ReactElement<{ className?: string; children?: React.ReactNode }>[], k: string) => row.map((el, i) => <span key={`${k}${i}`} className={el.props.className} aria-hidden="true">{el.props.children}</span>);
  const pillarIcon: Record<string, IconName> = { headphones: "headphones", shield: "shield", book: "book" };
  const STEP_ICONS: IconName[] = ["key", "users", "play", "report"];

  return (
    <div className="sv1 clean" ref={rootRef}>
      {/* Owner 2026-12-07: the square grid goes; the ground is a live
          network of drifting, linking points (picked from three options). */}
      <div className="atmo" data-bg="network" aria-hidden="true">
        <NetworkField motion={motion} />
        <div className="pool c" /><div className="pool v" /><div className="pool g" />
      </div>
      <Nav />
      <main>
        <section className="hero" id="top" data-hero={hero === "globe" ? undefined : hero}>
          {hero !== "globe" && <SchoolsHeroFilm motion={motion} filmMay={motionKnown} />}
          <div className="wrap hgrid">
            <div className="copy">
              <Link className="back" href={H.backLink.href}><span aria-hidden="true">←</span>{H.backLink.label}</Link>
              <div className="eyebrow">{H.eyebrow}</div>
              <HoloHeadline motion={motion} />
              <p className="sub">{H.sub}</p>
              <div className="ctas">{H.ctas.map((c) => <a key={c.label} className={`btn ${c.style}`} href={c.href}>{c.label}{c.style === "primary" && <Icon name="arrow" size={16} sw={2.2} />}</a>)}</div>
              <ul className="trust">{H.trust.map((t) => <li key={t}><i />{t}</li>)}</ul>
            </div>
            <HoloGlobe motion={motion} />
          </div>
          <button className="motion" type="button" onClick={toggleMotion} aria-pressed={!motion}>{motion ? PAUSE : PLAY}<span>{motion ? MB.playing : MB.paused}</span></button>
        </section>

        {/* Owner 2026-12-07: the worldwide section sits ABOVE the accreditations. */}
        <section className="s wrap" id="reach">
          <div className="reachGrid">
            <div data-reveal><Pill>{RC.eyebrow}</Pill><h2 className="h2"><Grad h={RC.headline} span={RC.headlineGradientSpan} /></h2><p className="lede">{RC.sub}</p></div>
            <div className="flags" data-reveal style={{ "--d": ".15s" } as React.CSSProperties} aria-hidden="true">
              <div className="track">{rowA}{dup(rowA, "a")}</div>
              <div className="track b">{rowB}{dup(rowB, "b")}</div>
            </div>
          </div>
        </section>

        <section className="s wrap" id="accreditations" aria-label="Accreditations">
          <div className="band glass" data-reveal>
            <Pill>{PR.eyebrow}</Pill>
            <div className="marks">{PR.marks.map((m, i) => (
              <div className="mark" key={m.name} data-reveal style={{ "--d": `${0.1 + i * 0.08}s` } as React.CSSProperties}>
                <span className={`plate ${m.plate}`}><img src={m.src} alt={m.alt} style={{ width: Math.round(m.width * 0.78) }} /></span>
                <h3>{m.name}</h3>{"sub" in m && <span className="accSub">{m.sub}</span>}<p>{m.copy}</p>
              </div>
            ))}</div>
          </div>
        </section>

        {/* Owner 2026-12-07: ONE card. A Primary / Secondary switch and all
            three courses, every one live; picking a course goes straight
            down to its real screens. */}
        <section className="s wrap" id="phase">
          <div className="shead" data-reveal><Pill>{PH.eyebrow}</Pill><h2 className="h2"><Grad h={PH.headline} span={PH.headlineGradientSpan} /></h2><p className="lede">{PH.sub}</p></div>
          <div className="power" ref={powerRef}>
            <span className="src"><SchoolAtom size={56} idPrefix="svPower" /></span>
            <svg className="wires" aria-hidden="true" />
            <div className="picker glass" data-reveal>
              <Corners />
              <div className="pswitch" role="radiogroup" aria-label={PH.radiogroupAriaLabel}>
                {PHASE_LIST.map((p) => {
                  const c = STAGES[p], on = p === phase;
                  return (
                    <button key={p} type="button" role="radio" aria-checked={on} tabIndex={on ? 0 : -1} className={on ? "on" : ""}
                      style={{ "--a": c.accent } as React.CSSProperties}
                      onClick={() => choosePhase(p)} onKeyDown={(e) => onRadioKey(e, PHASE_LIST, phase, choosePhase, ".pswitch [role=radio]")}>
                      <span className="pl">{c.label}</span><span className="py">{c.years} · {c.ages}</span>
                    </button>
                  );
                })}
              </div>
              <div className="ctiles" role="radiogroup" aria-label="Course">
                {COURSE_ORDER.map((id, i) => {
                  const k = COURSES[id], on = id === course, lit = k.phases.includes(phase);
                  return (
                    <div className="ctileWrap" key={id} style={{ "--a": k.accent } as React.CSSProperties}>
                    <button type="button" role="radio" aria-checked={on} tabIndex={on ? 0 : -1} data-lit={lit ? "" : undefined}
                      className="ctile" aria-label={`${k.name}, ${k.years}, live`}
                      style={{ "--a": k.accent, "--d": `${0.08 + i * 0.08}s` } as React.CSSProperties}
                      onClick={() => chooseCourse(id)} onKeyDown={(e) => onRadioKey(e, COURSE_ORDER, course, (c) => chooseCourse(c, false), ".ctiles [role=radio]")}>
                      <span className="cart"><img src={k.art.src} alt="" style={{ objectPosition: k.art.position }} /><span className="scan" aria-hidden="true" /></span>
                      <span className="cbody">
                        <span className="ck"><CourseLockup id={k.lockup} size={0.78} tone="sand" /><span className="st live">Live</span></span>
                        <span className="cy">{k.years} · {k.ages}</span>
                        <span className="cn">{k.note}</span>
                        <span className="sel">{on ? PH.selectLabel.selected : PH.selectLabel.unselected}<Icon name="arrow" size={14} sw={2.2} /></span>
                      </span>
                    </button>
                    {/* owner 2026-12-08: a way through to the course's own landing page. A sibling of the
                        tile, not a child, because the tile is a radio button and cannot hold a link. */}
                    <a className="visit" href={COURSE_HREF[id]} aria-label={`Visit the ${k.name} landing page`}>Visit landing page<Icon name="arrow" size={13} sw={2.2} /></a>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        <section className="s wrap" id="product">
          <div className="shead" data-reveal><Pill>{P.eyebrow}{COURSES[course].name}</Pill><h2 className="h2"><Grad h={P.headline} span={P.headlineGradientSpan} /></h2><p className="lede">{P.sub}</p></div>
          <ProductFrame course={course} />
        </section>

        <section className="s wrap" id="how">
          <div className="shead" data-reveal><Pill>{HW.eyebrow}</Pill><h2 className="h2"><Grad h={HW.headline} span={HW.headlineGradientSpan} /></h2></div>
          {/* Owner 2026-12-07: designed better. A lit track the four steps
              hang off, a pulse running along it, each step a glass module
              with its own icon core and a large index numeral. Same words. */}
          <div className="steps">
            <div className="strack" aria-hidden="true"><i className="run" /></div>
            {HW.steps.map((s, i) => (
              <article className="step glass" key={s.n} data-reveal style={{ "--c": s.colour, "--i": i, "--d": `${i * 0.1}s` } as React.CSSProperties}>
                <span className="node"><span className="core"><Icon name={STEP_ICONS[i]} size={18} sw={2} /></span></span>
                <span className="big" aria-hidden="true">{s.n}</span>
                <h3>{s.title}</h3><p>{s.text}</p>
                <span className="bar" aria-hidden="true" />
              </article>
            ))}
          </div>
        </section>

        <section className="s wrap" id="classroom">
          <div className="shead" data-reveal><Pill>{CL.eyebrow}</Pill><h2 className="h2"><Grad h={CL.headline} span={CL.headlineGradientSpan} /></h2><p className="lede">{CL.sub}</p></div>
          <div className="pillars">{CL.pillars.map((p, i) => (
            /* Owner 2026-12-07: far more futuristic, same words. A holo
               panel: a running edge light, a header rail with a live dot,
               an icon reactor with orbiting rings, and the points as nodes
               on one lit circuit line. */
            <article className="pillar" key={p.title} data-reveal style={{ "--c": p.accent, "--d": `${i * 0.1}s` } as React.CSSProperties}>
              <span className="edge" aria-hidden="true" />
              <div className="pin">
                <Corners />
                <div className="prail" aria-hidden="true"><span>{String(i + 1).padStart(2, "0")}</span><i /><b /></div>
                <div className="reactor"><span className="ring r1" /><span className="ring r2" /><span className="ic"><Icon name={pillarIcon[p.icon]} size={24} sw={1.8} /></span></div>
                <h3>{p.title}</h3>
                <ul>{p.points.map((pt, j) => <li key={pt} style={{ "--j": j } as React.CSSProperties}><span className="nd" aria-hidden="true"><Icon name="check" size={11} sw={3} /></span><span>{pt}</span></li>)}</ul>
              </div>
            </article>
          ))}</div>
          <div className="marksBand glass" data-reveal>
            <span className="lab">{CL.marks.label.replace(/^\/\/\s*/, "")}</span>
            {CL.marks.courses.map((c) => <a className="cmark" key={c.id} href={COURSE_HREF[c.id]} style={{ "--c": c.accent } as React.CSSProperties}><CourseLockup id={c.id} size={0.78} tone="sand" /><span className="ages">{c.ages}</span></a>)}
          </div>
        </section>

        <section className="s wrap" id="receive">
          {/* Owner 2026-12-07: the "See it with a real class first." card came off. */}
          <div className="recGrid one">
            <div data-reveal>
              <Pill>{RV.eyebrow}</Pill><h2 className="h2"><Grad h={RV.headline} span={RV.headlineGradientSpan} /></h2><p className="lede">{RV.sub}</p>
              <ul className="reclist">{RV.items.map((it, i) => <li key={it}><span className="n">{String(i + 1).padStart(2, "0")}</span><span>{it}</span></li>)}</ul>
            </div>
          </div>
        </section>

        <Faq />

        <section className="s wrap" id="enquiry">
          <div className="enqGrid">
            <div className="enq" data-reveal>
              <Pill>{EN.eyebrow}</Pill><h2 className="h2"><Grad h={EN.headline} span={EN.headlineGradientSpan} /></h2><p className="lede">{EN.sub}</p>
              <p className="line">{EN.emailLine.prefix}<a href={EN.emailLine.href}>{EN.emailLine.link}</a></p>
              <p className="line">{EN.cardLine.prefix}<Link href={EN.cardLine.href}>{EN.cardLine.link}</Link>{EN.cardLine.suffix}</p>
            </div>
            <div data-reveal style={{ "--d": ".12s" } as React.CSSProperties}><HoloEnquiryForm defaultPhase={phase === "college" ? "secondary" : phase} /></div>
          </div>
        </section>
      </main>

      <footer>
        <div className="bigcube" aria-hidden="true"><svg width="560" height="560" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth=".6" strokeLinejoin="round"><polygon points="16,2 28.12,9 28.12,23 16,30 3.88,23 3.88,9" /><path d="M16 16 L28.12 9 M16 16 L3.88 9 M16 16 L16 30" /></svg></div>
        <div className="wrap">
          <div className="fgridf">
            <div><Link className="fbrand" href="/" aria-label="AlgorithmX"><BrandCube size={22} /><span>ALGORITHM<b>X</b></span></Link><p className="tag">{FO.lede}</p></div>
            {FO.columns.map((c) => <div key={c.label}><h4>{c.label}</h4><ul>{c.links.map((l) => <li key={l.name}><a href={l.href}>{l.name}</a></li>)}</ul>{c.note ? <div className="note">{c.note}</div> : null}</div>)}
          </div>
          <div className="legal"><span className="mails">{FO.bottom.emails.map((e) => <span key={e.address}>{e.label}: <a href={`mailto:${e.address}`}>{e.address}</a></span>)}</span><span>{FO.bottom.copyright}</span></div>
        </div>
      </footer>
    </div>
  );
}
