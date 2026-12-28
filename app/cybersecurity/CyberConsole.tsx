"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import CourseLockup, { type LockupId } from "@/app/components/CourseLockup";
import { accreditationForHref, chipLabel } from "@/app/lib/courseAccreditation";
import { AX } from "@/app/components/home-holo/content";
import { HoloFooter, HoloNav } from "@/app/components/home-holo/HoloChrome";
import { ICONS } from "@/app/components/home-holo/fx";
import type { CatalogueTrack } from "./CatalogueDeck";
import "./catalogue.css";
import "./console.css";

/* /cybersecurity "Mission Console" (owner 2026-12-28: "fully redesign this
 * one, needs to look techy and futuristic").
 *
 * The first screen is one console. Left: the page title and the four tracks
 * as clearance levels on an age line. Right: a large stage that shows the
 * chosen level, the course's own art full-bleed under a head-up display,
 * with its lockup, what it is, its accreditation and the way in. Pointing
 * at, focusing or tapping a level switches the stage. On a phone the levels
 * list goes and all four stages stack, so nothing hides behind a tap.
 *
 * Same data, copy, lockups and art as the page it replaces (CatalogueDeck,
 * still used by /workplace-skills through its shared CSS). The house chrome
 * (nav, footer, buttons, trust cards) comes from catalogue.css under .cs6;
 * everything new is scoped under .cy7 in console.css. */

const LOOK: Record<string, { lockup: LockupId; art: string; pos: string; accent: string; glow: string; home: string }> = {
  "cyber-heroes": { lockup: "heroes", art: "/characters/cyberheroes-card.jpg", pos: "62% 30%", accent: "#8a5400", glow: "#ffb84d", home: "Heroes" },
  cyberexplorers: { lockup: "explorers", art: "/explorers/scenes/explorers-card-v4.jpg", pos: "60% 34%", accent: "#0a7085", glow: "#22d3ee", home: "Explorers" },
  cyberstart: { lockup: "ops", art: "/operators/cyberops-card-v2.jpg", pos: "55% 36%", accent: "#5744c9", glow: "#a78bfa", home: "Ops" },
  "cyberstart-pro": { lockup: "pro", art: "/characters/cyberpro-card.jpg", pos: "62% 40%", accent: "#a63a08", glow: "#ff9a5c", home: "Pro" },
};

function Icon({ name, size = 16, sw = 2.2 }: { name: keyof typeof ICONS; size?: number; sw?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[name]} /></svg>;
}

type CSSVars = React.CSSProperties & Record<`--${string}`, string | number>;
const two = (n: number) => String(n).padStart(2, "0");

export default function CyberConsole({ tracks }: { tracks: CatalogueTrack[] }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [sel, setSel] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const root = rootRef.current; if (!root) return;
    const els = Array.from(root.querySelectorAll<HTMLElement>("[data-reveal]"));
    const show = (el: Element) => el.setAttribute("data-in", "");
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) { els.forEach(show); return; }
    const io = new IntersectionObserver((ents) => ents.forEach((en) => { if (en.isIntersecting) { show(en.target); io.unobserve(en.target); } }), { threshold: 0, rootMargin: "0px 0px -4% 0px" });
    els.forEach((el) => io.observe(el));
    const raf = requestAnimationFrame(() => els.forEach((el) => { if (el.getBoundingClientRect().top < window.innerHeight * 0.96) show(el); }));
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, []);

  const onKey = (e: React.KeyboardEvent, i: number) => {
    const n = tracks.length;
    let to = -1;
    if (e.key === "ArrowDown" || e.key === "ArrowRight") to = (i + 1) % n;
    else if (e.key === "ArrowUp" || e.key === "ArrowLeft") to = (i - 1 + n) % n;
    else if (e.key === "Home") to = 0;
    else if (e.key === "End") to = n - 1;
    if (to < 0) return;
    e.preventDefault(); setSel(to); tabRefs.current[to]?.focus();
  };

  const homeTracks = AX.streams.cyber.tracks;
  const A = AX.accreditations, S = AX.stats.closing;
  const total = two(tracks.length);

  return (
    <div className="cs6 cy7" ref={rootRef} data-paused={paused ? "" : undefined}>
      <div className="atmo" aria-hidden="true"><div className="pool c" /><div className="pool v" /></div>
      <HoloNav streamsHref="#tracks" streamsCurrent />
      <main>
        <section className="cmd" aria-labelledby="cy7-h1">
          <div className="backdrop" aria-hidden="true" />
          <div className="floor" aria-hidden="true" />
          <div className="wrap cmdgrid">
            <div className="brief">
              <Link className="back" href="/"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>Back to home</Link>
              <div className="eyebrow"><i />{"// Cybersecurity · 4 tracks · Ages 6 to 18+"}</div>
              <h1 className="h" id="cy7-h1">Cybersecurity for <span className="acc">every age.</span></h1>
              <p className="sub">From spotting scams at age 6 to portfolio-grade pen-testing at 18+. Four tracks, one subject, one continuous arc.</p>

              <div className="lvhead" aria-hidden="true"><span>{"// SELECT A LEVEL"}</span><i /></div>
              <div className="levels" role="tablist" aria-label="Cybersecurity tracks by age" aria-orientation="vertical">
                {tracks.map((t, i) => {
                  const look = LOOK[t.slug];
                  const on = i === sel;
                  return (
                    <button
                      key={t.slug} type="button" role="tab" className="lvl"
                      id={`cy7-tab-${i}`} aria-selected={on} aria-controls={`cy7-pane-${i}`} tabIndex={on ? 0 : -1}
                      ref={(el) => { tabRefs.current[i] = el; }}
                      style={{ "--a": look?.accent ?? "#0a7085", "--i": i } as CSSVars}
                      onClick={() => setSel(i)} onMouseEnter={() => setSel(i)} onFocus={() => setSel(i)} onKeyDown={(e) => onKey(e, i)}
                    >
                      <span className="num">{two(i + 1)}</span>
                      <span className="name">{look ? <CourseLockup id={look.lockup} tone="sand" size={0.86} /> : t.name}</span>
                      <span className="age">{`AGES ${t.ageRange}`}</span>
                      <span className="go"><Icon name="arrow" size={15} /></span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="stage" id="tracks">
              {tracks.map((t, i) => {
                const look = LOOK[t.slug];
                const home = homeTracks.find((h) => h.label === look?.home);
                const live = t.status === "ACTIVE";
                const acc = accreditationForHref(t.href);
                const ages = `AGES ${t.ageRange}`;
                return (
                  <article
                    key={t.slug} className="pane" role="tabpanel" id={`cy7-pane-${i}`} aria-labelledby={`cy7-tab-${i}`}
                    data-on={i === sel ? "" : undefined}
                    style={{ "--a": look?.accent ?? "#0a7085", "--g": look?.glow ?? "#22d3ee", "--pos": look?.pos ?? "50% 40%" } as CSSVars}
                  >
                    {look && <img className="art" src={look.art} alt="" loading={i === 0 ? "eager" : "lazy"} />}
                    <div className="scrim" aria-hidden="true" />
                    <div className="hud" aria-hidden="true"><b /><b /><b /><b /><span className="scan" /></div>
                    <div className="top">
                      <span className="tag"><i />{`TRACK ${two(i + 1)} / ${total}`}<em>{ages}</em></span>
                      <span className={`live ${live ? "" : "soon"}`}>{live ? "Live now" : "Coming soon"}</span>
                    </div>
                    <div className="info">
                      <h2 className="plate">{look ? <CourseLockup id={look.lockup} tone="sand" size={1.08} /> : t.name}</h2>
                      <div className="chips">
                        <span className="chip age">{ages}</span>
                        {home && <span className="chip"><i />{home.verb}</span>}
                        {acc && <span className="chip seal"><img src={acc.seal} alt="" />{chipLabel(acc)}</span>}
                      </div>
                      {t.kicker && <div className="kick">{t.kicker}</div>}
                      <p className="blurb">{t.blurb}</p>
                      <div className="foot">
                        <Link className="enter" href={t.href} aria-label={`View course: ${t.name}`}>View course<Icon name="arrow" /></Link>
                        {t.specs && <div className="specs">{t.specs.map((s) => <span key={s}>{s}</span>)}</div>}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>

          <div className="wrap trustrow">
            {/* Aligned with the NCSC (alignment, not endorsement). The crest is white artwork, so its plate stays dark. */}
            <span className="ncsc">Aligned with UK&rsquo;s National Cyber Security Centre<i /><img src="/logos/ncsc.svg" alt="National Cyber Security Centre" /></span>
            <span className="accline"><img src="/logos/ylea-accredited-course-cpd26-126.webp" alt="YLEA Accredited Course" /><img src="/logos/cpd-accredited-course-cpd26-803.webp" alt="CPD Accredited Course" />Every course YLEA or CPD accredited · Certificate on completion</span>
            <button className="motion" type="button" aria-pressed={paused} aria-label={paused ? "Play motion" : "Pause motion"} onClick={() => setPaused((p) => !p)}>
              <span className="ring">
                <svg className="pause" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg>
                <svg className="play" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5l11 7-11 7z" /></svg>
              </span>
              <span className="lbl" aria-hidden="true">{paused ? "Play motion" : "Pause motion"}</span>
            </button>
          </div>
        </section>

        <section className="s wrap" id="accreditations" aria-label="Accreditations">
          <div data-reveal><span className="kicker"><i />{A.kicker}</span></div>
          <div className="acc-grid">
            {A.items.map((it, i) => (
              <article className="glass acc-card" key={it.title} data-reveal style={{ "--d": `${i * 0.08}s` } as CSSVars}>
                <span className={`plate ${"dark" in it && it.dark ? "dark" : ""} ${"seal" in it && it.seal ? "seal" : ""} ${"tall" in it && it.tall ? "tall" : ""}`}><img src={it.logo} alt={"alt" in it ? it.alt : ""} /></span>
                <div><h3>{it.title}</h3>{"sub" in it && <span className="accSub">{it.sub}</span>}<p>{it.desc}</p></div>
              </article>
            ))}
          </div>
        </section>

        <section className="s wrap" id="next" aria-label="Choose a track">
          <div className="glass close" data-reveal>
            <p>{S.lead}<b>{S.brand}</b>{S.tail}</p>
            <div className="ctas">
              <a className="btn" href="#tracks">Choose by age<Icon name="chevron" size={14} /></a>
              <Link className="btn ghost" href="/schools">For Schools<Icon name="arrow" /></Link>
            </div>
          </div>
        </section>
      </main>
      <HoloFooter />
    </div>
  );
}
