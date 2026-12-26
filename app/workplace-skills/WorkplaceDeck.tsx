"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { accreditationForHref, chipLabel } from "@/app/lib/courseAccreditation";
import { AX } from "@/app/components/home-holo/content";
import { HoloFooter, HoloNav } from "@/app/components/home-holo/HoloChrome";
import { ICONS } from "@/app/components/home-holo/fx";
import { DeskTile } from "@/app/desk-ready/DeskLogo";
import AwarenessRadar from "@/app/components/course-marks/AwarenessRadar";
import ClearedChip from "@/app/components/course-marks/ClearedChip";
import FluentSpark from "@/app/components/course-marks/FluentSpark";
import CodeDeck, { type Script } from "@/app/cybersecurity/CodeDeck";
import "@/app/cybersecurity/catalogue.css";

/* /workplace-skills (owner 2026-12-05): the Workplace Skills twin of
 * /cybersecurity, in the same Hologram house and the same stylesheet (.cs6).
 * Hero with the 3D typing panes (office work, not security scripts), then
 * the four course cards on the rail, accreditations and a closing line.
 * Card titles, module lists and links come from the homepage's own
 * `workplace` block, so the two always match. */

const LOOK: Record<string, { art: string; pos: string; accent: string; icon: keyof typeof ICONS; who: string; blurb: string }> = {
  Ready: { art: "/desk-ready/card.webp", pos: "50% 34%", accent: "#1d4ed8", icon: "monitor", who: "FOR YOU",
    blurb: "The everyday computer skills every desk job expects. Practise email, spreadsheets, files and shortcuts in a pretend office until they feel easy." },
  Fluent: { art: "/corporate/cards/ai-fluent.webp", pos: "50% 30%", accent: "#5744c9", icon: "bolt", who: "FOR FIRMS",
    blurb: "Get real work done with AI. Your team learns to brief it, draft with it, research with it and check what it says, on the tasks they already do." },
  Cleared: { art: "/corporate/cards/ai-cleared.webp", pos: "50% 30%", accent: "#0a7085", icon: "shield", who: "FOR FIRMS",
    blurb: "Use AI at work and keep what matters private. Staff learn what is safe to paste, which tools your firm has approved and when to ask first." },
  Awareness: { art: "/corporate/cards/cyber-awareness.webp", pos: "50% 30%", accent: "#c0157f", icon: "search", who: "FOR FIRMS",
    blurb: "Spot the scam before it costs the firm. Phishing, passwords, invoice fraud and how to report it, in short practical modules." },
};

/* Each course's own mark on its card plate (owner picks 2026-12-06). */
const MARK: Record<string, ReactNode> = {
  Ready: <DeskTile size={28} />,
  Fluent: <FluentSpark size={28} />,
  Cleared: <ClearedChip size={28} />,
  Awareness: <AwarenessRadar size={28} />,
};

/* What the hero panes type: office work, in the same glass panes as /cybersecurity. */
const SCRIPTS: Script[] = [
  { file: "reply.eml", ok: "sent · one clear ask", lines: ["# an email that gets an answer", "To: sam@client.example", "Subject: Invoice 2041, due Friday", "Hi Sam,", "The invoice is attached.", "Could you confirm by Thursday?", "Thanks, Priya"] },
  { file: "budget.xlsx", ok: "4 formulas · 0 errors", lines: ["# a sheet people trust", "=SUM(B2:B13)", "=AVERAGE(C2:C13)", "=IF(D2>1000, \"Check\", \"OK\")", "=XLOOKUP(A2, Staff!A:A, Staff!C:C)"] },
  { file: "prompt.txt", ok: "draft ready · now verify", lines: ["# brief the AI like a colleague", "Role:   office manager", "Task:   summarise this meeting", "Format: 5 bullet points", "Check:  names and dates"] },
  { file: "paste-test", ok: "safe to send", lines: ["# before you paste into AI", "client names?   remove", "passwords?      never", "public info?    fine", "not sure?       ask first"] },
  { file: "shortcuts", ok: "5 shortcuts · hours saved", lines: ["Ctrl + C    copy", "Ctrl + V    paste", "Ctrl + Z    undo", "Alt + Tab   switch window", "Win + V     clipboard history"] },
  { file: "report.msg", ok: "reported to IT", lines: ["# a suspicious email", "sender:  accounts@your-bank.example", "urgent:  yes", "link:    do not click", "action:  report it"] },
];

function Icon({ name, size = 16, sw = 2.2 }: { name: keyof typeof ICONS; size?: number; sw?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[name]} /></svg>;
}

type CSSVars = React.CSSProperties & Record<`--${string}`, string | number>;

export default function WorkplaceDeck() {
  const rootRef = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);

  /* reveal: data-in attributes, never classes (same recipe as /cybersecurity) */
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

  const W = AX.streams.workplace;
  const cards = [W.live, ...W.firm];
  const A = AX.accreditations;

  return (
    <div className="cs6" ref={rootRef} data-paused={paused ? "" : undefined}>
      <div className="atmo" aria-hidden="true"><div className="pool c" /><div className="pool v" /></div>
      <HoloNav streamsHref="#tracks" streamsCurrent />
      <main>
        <section className="hero" aria-labelledby="ws-h1">
          <div className="bgwrap" aria-hidden="true"><CodeDeck paused={paused} scripts={SCRIPTS} /></div>
          <div className="wrap">
            <div className="copy">
              <Link className="back" href="/"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>Back to home</Link>
              <div className="eyebrow"><i />{"// Workplace Skills · 4 tracks · Adults and companies"}</div>
              <h1 className="h" id="ws-h1">Workplace skills for <span className="acc">every desk.</span></h1>
              <p className="sub">From your first confident email to a whole firm using AI safely. Four courses, all practised in a pretend office, on the tools real jobs use.</p>
              <div className="ctas">
                <a className="btn" href="#tracks">Choose your course<Icon name="chevron" size={14} /></a>
              </div>
              <div><span className="accline"><img src="/logos/cpd-accredited-course-cpd26-803.webp" alt="CPD Accredited Course" />Every course CPD accredited · Certificate on completion</span></div>
              <div>
                <button className="motion" type="button" aria-pressed={paused} aria-label={paused ? "Play motion" : "Pause motion"} onClick={() => setPaused((p) => !p)}>
                  <span className="ring">
                    <svg className="pause" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg>
                    <svg className="play" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5l11 7-11 7z" /></svg>
                  </span>
                  <span className="lbl" aria-hidden="true">{paused ? "Play motion" : "Pause motion"}</span>
                </button>
              </div>
            </div>
            <div aria-hidden="true" />
          </div>
        </section>

        <section className="s wrap tight" id="tracks" aria-label="Workplace Skills courses">
          <div className="rhead" data-reveal><h2 className="t">One desk, every skill.</h2><span className="kicker"><i />{"// CHOOSE YOUR COURSE · 4 TRACKS LIVE"}</span></div>
          <div className="rail" data-reveal>
            {cards.map((c, i) => {
              const look = LOOK[c.label];
              const acc = accreditationForHref(c.href);
              return (
                <div className="stop" key={c.label} style={{ "--a": look.accent, "--i": i } as CSSVars}>
                  <div className="node" aria-hidden="true"><i /><b>{look.who}</b></div>
                  {/* data-stretch: "View course" covers the whole card, so a click anywhere on it opens the course */}
                  <article className="tcard" data-stretch="" style={{ "--a": look.accent, "--i": i, "--pos": look.pos } as CSSVars}>
                    <div className="art">
                      <img src={look.art} alt="" loading={i < 2 ? "eager" : "lazy"} />
                      <span className="live">{c.status}</span>
                      <h3 className="plate"><span className="lk">{MARK[c.label] ?? <span className="ic"><Icon name={look.icon} size={16} sw={2} /></span>}<span className="w">{c.family} <span>{c.label}</span></span></span></h3>
                    </div>
                    <div className="body">
                      <div className="chips"><span className="agePill">{c.ages}</span><span className="verb"><i />{c.verb}</span></div>
                      {acc && <div className="accRow"><span className="accChip"><img src={acc.seal} alt="" />{chipLabel(acc)}</span></div>}
                      <p className="blurb">{look.blurb}</p>
                      <ul>{c.items.map((it) => <li key={it[0] + it[1]}><span>{it[0]}</span>{it[1]}</li>)}</ul>
                      <div className="more">{W.more}</div>
                      <Link className="cta2" href={c.href} aria-label={`View course: ${c.family} ${c.label}`}>View course<Icon name="arrow" /></Link>
                    </div>
                  </article>
                </div>
              );
            })}
          </div>
        </section>

        <section className="s wrap" id="accreditations" aria-label="Accreditations">
          <div data-reveal><span className="kicker"><i />{A.kicker}</span></div>
          <div className="acc-grid">
            {A.items.map((it, i) => (
              <article className="glass acc-card" key={it.title} data-reveal style={{ "--d": `${i * 0.08}s` } as CSSVars}>
                <span className={`plate ${"dark" in it && it.dark ? "dark" : ""}`}><img src={it.logo} alt="" /></span>
                <div><h3>{it.title}</h3><p>{it.desc}</p></div>
              </article>
            ))}
          </div>
        </section>

        <section className="s wrap" id="next" aria-label="Choose a course">
          <div className="glass close" data-reveal>
            <p>Whether it is your own desk or every desk in the firm, <b>AlgorithmX</b> has the right course.</p>
            <div className="ctas">
              <a className="btn" href="#tracks">Choose your course<Icon name="chevron" size={14} /></a>
              <Link className="btn ghost" href="/corporate">For firms<Icon name="arrow" /></Link>
            </div>
          </div>
        </section>
      </main>
      <HoloFooter />
    </div>
  );
}
