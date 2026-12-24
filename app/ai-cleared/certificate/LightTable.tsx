"use client";

/**
 * The certificate page's "Light Table" (landing lab round 6, family certs,
 * v1, 2026-11-23): the issued certificate lit on the course's night table,
 * the actions in a column beside it. The certificate itself is the Night
 * foil certificate (owner approved, 2026-12-23,
 * app/components/certificate/NightCertificate.tsx), drawn from the very
 * sheet the PDF route draws, so the screen and the download match. The
 * download is the live PDF route; "Email me a copy" posts exactly as
 * before. There is no locked state (the server sends anyone without a
 * certificate back to the course) and no verify URL anywhere.
 *
 * Shared by every course with a certificate page: AI Cleared, AI Fluent and
 * Cyber Awareness (CertificateView.tsx), Cyber Pro (app/pro/certificate),
 * and Cyber Explorers, Cyber Ops and Desk Ready (CourseCertificateScreen).
 * Each brings its own sheet, facts, download and email; `look` picks the
 * page's night palette and mark.
 *
 * Reveal and pause state live on data attributes on the root. Print shows
 * only the sheet, A4 landscape (light-table.css).
 */

import Link from "next/link";
import ByAlgorithmX from "@/app/components/ByAlgorithmX";
import ClearedChip from "@/app/components/course-marks/ClearedChip";
import FluentSpark from "@/app/components/course-marks/FluentSpark";
import AwarenessRadar from "@/app/components/course-marks/AwarenessRadar";
import { ExplorersMark, OpsMark } from "@/app/components/course-home/marks";
import { DeskTile } from "@/app/desk-ready/DeskLogo";
import NightCertificate from "@/app/components/certificate/NightCertificate";
import type { ScreenSheet } from "@/app/lib/nightCertificate";
import { useEffect, useState } from "react";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./light-table.css";

const inter = Inter({ weight: ["400", "500", "600", "700", "800"], subsets: ["latin"], variable: "--lt-inter", display: "swap" });
const jet = JetBrains_Mono({ weight: ["400", "500", "600", "700", "800"], subsets: ["latin"], variable: "--lt-jet", display: "swap" });

export type LightTableLook = "cleared" | "fluent" | "awareness" | "pro" | "explorers" | "ops" | "desk";

export interface LightTableFact {
  label: string;
  value: string;
}

export interface LightTableProps {
  look: LightTableLook;
  name: string;
  brand: string;
  doneName: string;
  /** Where "Back to" goes: the course home. */
  base: string;
  holder: string;
  /** The firm, for the firm courses; null for an individual. */
  firm: string | null;
  /** Where "Email me a copy" sends it; null hides the button. */
  email: string | null;
  /** The facts in the card beside the certificate, the serial last. */
  facts: LightTableFact[];
  serial: string;
  valid: boolean;
  /** The certificate: the same sheet the PDF draws. */
  sheet: ScreenSheet;
  /** More modules than the certificate names: every one, listed beside it
   *  and printed on a second page. */
  listed?: string[];
  /** The line under the heading, and the note under the card. */
  lead: string;
  note: string;
  /** The PDF. */
  download: string;
  /** The POST that emails the copy. */
  emailPost: { url: string; body: Record<string, unknown> };
  /** The footer's words. */
  foot: string[];
  /** "Questions about your seat: " and the address to write to. */
  ask: { label: string; address: string };
  /** The small print, under the certificate. */
  fine: string[];
  /** A learner with more than one certificate for this course (AI Fluent:
   *  the earlier course's and the library's): each by its label, the one
   *  shown marked current. Absent for everyone else. */
  switcher?: { label: string; href: string; current: boolean }[];
}

/* ── marks ── */
const I = (d: React.ReactNode, s = 15, sw = 2.2) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
);
const BACK = I(<path d="M19 12H5M11 18l-6-6 6-6" />, 14);
const DOWN = I(<path d="M12 4v12M6 10l6 6 6-6M4 20h16" />);
const MAIL = I(<><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></>);
const PRINT = I(<path d="M6 9V3h12v6M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2M6 14h12v7H6z" />);
const COPY = I(<><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V5a2 2 0 012-2h10" /></>, 14, 2);
const TICK = I(<path d="M5 12l5 5L20 7" />, 14, 2.6);

/* each course's own mark (owner picks 2026-12-06; Cyber Pro's terminal
   glyph as its course home draws it) */
const MARK: Record<LightTableLook, React.ReactNode> = {
  cleared: <ClearedChip size={30} />,
  fluent: <FluentSpark size={30} />,
  awareness: <AwarenessRadar size={30} />,
  pro: (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#ff7a3d" strokeWidth="2" aria-hidden="true" style={{ flexShrink: 0, filter: "drop-shadow(0 0 9px rgba(255,122,61,.35))" }}><path d="M4 4 H14.5 L20 9.5 V20 H4 Z" strokeLinejoin="round" /><path d="M8 9.5 L11.2 12.5 L8 15.5" strokeLinecap="round" strokeLinejoin="round" /><path d="M13 15.5 H16.2" strokeLinecap="round" /></svg>
  ),
  /* the marks their course homes draw (course-home/marks.tsx, DeskLogo.tsx) */
  explorers: <ExplorersMark size={26} />,
  ops: <OpsMark size={26} />,
  desk: <DeskTile size={30} />,
};
type EmailState = "idle" | "sending" | "sent" | "failed";

export default function LightTable(p: LightTableProps) {
  const [shown, setShown] = useState(false);
  const [paused, setPaused] = useState(false);
  const [mail, setMail] = useState<EmailState>("idle");
  const [copied, setCopied] = useState(false);

  /* reveal after the first paint, with a timed fallback so a slow first
     frame never leaves the page blank; reduced motion starts paused */
  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let r2 = 0;
    const r1 = requestAnimationFrame(() => {
      if (still) { setPaused(true); setShown(true); return; }
      r2 = requestAnimationFrame(() => setShown(true));
    });
    const t = window.setTimeout(() => setShown(true), 600);
    return () => { cancelAnimationFrame(r1); cancelAnimationFrame(r2); window.clearTimeout(t); };
  }, []);

  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(false), 2200);
    return () => window.clearTimeout(t);
  }, [copied]);

  /* the live request, unchanged */
  async function email() {
    setMail("sending");
    try {
      const r = await fetch(p.emailPost.url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...p.emailPost.body, email: true }) });
      const j = (await r.json().catch(() => ({}))) as { emailed?: boolean };
      setMail(r.ok && j.emailed ? "sent" : "failed");
    } catch {
      setMail("failed");
    }
  }

  async function copySerial() {
    try { await navigator.clipboard.writeText(p.serial); } catch { /* no clipboard rights: nothing to undo */ }
    setCopied(true);
  }

  const key = p.look;
  const [brandPlain, brandAcc] = [p.brand.replace(/\s*\S+$/, ""), p.brand.split(" ").pop() ?? ""];
  const corners = <><i className="lt-corner tl" aria-hidden="true" /><i className="lt-corner tr" aria-hidden="true" /><i className="lt-corner bl" aria-hidden="true" /><i className="lt-corner br" aria-hidden="true" /></>;
  const mailLabel = mail === "idle" ? "Email me a copy" : mail === "sending" ? "Sending…" : mail === "sent" ? "Sent to your inbox" : "Could not send, try again";

  return (
    <div
      className={`lt ${inter.variable} ${jet.variable}`}
      data-course={key}
      data-valid={p.valid ? "" : undefined}
      data-in={shown ? "" : undefined}
      data-paused={paused ? "" : undefined}
      data-listed={p.listed?.length ? "" : undefined}
    >
      <div className="lt-key" aria-hidden="true"><i className="breath" /><i className="b" /></div>
      <div className="lt-vignette" aria-hidden="true" />

      <header className="lt-chrome lt-wrap">
        <div className="lt-left">
          <Link className="lt-lockup" href={p.base} aria-label={`${p.name} by AlgorithmX`}>
            {MARK[p.look]}
            <span className="lk-col">
              <span className="lk-name">{brandPlain} <b>{brandAcc}</b></span>
              <span className="lk-by"><ByAlgorithmX wordClassName="dim" /></span>
            </span>
          </Link>
          {p.firm && <span className="lt-sep" aria-hidden="true" />}
          {p.firm && <span className="lt-firm">{p.firm}</span>}
        </div>
        <Link className="lt-back" href={p.base}>{BACK}Back to {p.name}</Link>
      </header>

      <main className="lt-main lt-wrap">
        <div className="lt-col">
          {p.switcher?.length ? (
            <nav className="lt-switch lt-rise" style={{ "--d": ".2s" } as React.CSSProperties} aria-label="Your certificates">
              {p.switcher.map((s) => (s.current ? <span key={s.href} aria-current="page">{s.label}</span> : <Link key={s.href} href={s.href}>{s.label}</Link>))}
            </nav>
          ) : null}
          <span className="lt-eyebrow lt-rise"><i aria-hidden="true" />{p.valid ? "Course complete" : "Certificate expired"}</span>
          <h1 className="lt-h1 lt-rise" style={{ "--d": ".26s" } as React.CSSProperties}>You are <span className="acc">{p.doneName}</span>, {p.holder}.</h1>
          <p className="lt-lead lt-rise" style={{ "--d": ".32s" } as React.CSSProperties}>{p.lead}</p>
          <div className="lt-actions lt-rise" style={{ "--d": ".38s" } as React.CSSProperties}>
            <a className="lt-btn pri" href={p.download}>{DOWN}Download your certificate</a>
            {p.email && <button
              className="lt-btn"
              type="button"
              onClick={email}
              disabled={mail === "sending" || mail === "sent"}
              aria-busy={mail === "sending" || undefined}
              data-state={mail === "sent" || mail === "failed" ? mail : undefined}
            >
              {MAIL}
              <span>{mailLabel}{mail === "sending" ? <span className="dots" aria-hidden="true"><i /><i /><i /></span> : null}</span>
            </button>}
            <button className="lt-btn" type="button" onClick={() => window.print()}>{PRINT}Print</button>
          </div>
          <p className="lt-live ok" role="status" aria-live="polite">{mail === "sent" ? `A copy is on its way to ${p.email}.` : ""}</p>
          <p className="lt-live err" role="alert" aria-live="polite">{mail === "failed" ? "The email could not be sent just now. The download still works." : ""}</p>
          <section className="lt-card lt-rise" style={{ "--d": ".46s" } as React.CSSProperties} aria-label={p.firm ? "On the register" : "Your certificate"}>
            {corners}
            <p className="lab">{p.firm ? "On the register" : "Your certificate"}</p>
            <dl className="lt-facts">
              {p.facts.filter((f) => f.label !== "Serial").map((f) => <div key={f.label}><dt>{f.label}</dt><dd>{f.value}</dd></div>)}
              <div>
                <dt>Serial</dt>
                <dd className="serial">
                  <span>{p.serial}</span>
                  <button className="lt-copy" type="button" onClick={copySerial} aria-label={copied ? "Serial copied" : "Copy the serial"} data-done={copied ? "1" : undefined}>{copied ? TICK : COPY}</button>
                </dd>
              </div>
            </dl>
          </section>
          <p className="lt-note lt-rise" style={{ "--d": ".52s" } as React.CSSProperties}>{p.note}</p>
        </div>

        <div className="lt-stage">
          <div className="lt-sheetwrap">
            <NightCertificate sheet={p.sheet} />
          </div>
          {p.fine.length > 0 && <p className="lt-fine">{p.fine.join(" ")}</p>}
          {p.listed?.length ? (
            <section className="lt-listed lt-rise" style={{ "--d": ".6s" } as React.CSSProperties} aria-label="Every module passed">
              <p className="lab">Every module passed ({p.listed.length})</p>
              <p className="sub">{p.holder}, {p.name}, certificate {p.serial}</p>
              <ol data-cols={p.listed.length > 30 ? 3 : 2}>{p.listed.map((t) => <li key={t}>{t}</li>)}</ol>
            </section>
          ) : null}
        </div>
      </main>

      <footer className="lt-foot lt-wrap">
        <button
          className="lt-pause"
          type="button"
          onClick={() => setPaused((v) => !v)}
          aria-pressed={paused}
          aria-label={paused ? "Play motion" : "Pause motion"}
        >
          <i aria-hidden="true" /><span>{paused ? "Play motion" : "Pause motion"}</span>
        </button>
        {p.foot.map((f) => <span key={f}>{f}</span>)}
        <span>{p.ask.label} <a href={`mailto:${p.ask.address}`}>{p.ask.address}</a></span>
      </footer>

    </div>
  );
}
