import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import SchoolBrand, { SchoolAtom } from "@/app/schools/SchoolBrand";
import "./school-house.css";

/**
 * The parts every school screen shares with the /schools landing page.
 *
 * The lockup is the landing's own (SchoolBrand), in the landing's own
 * capsule. The portal and the dead ends used to draw a graduation cap
 * instead, so a school met two different logos on its way in.
 */

export function SchoolLockup({ href = "/schools" }: { /** null: not a link (a pupil's page, which never leads to a page with prices on it). */ href?: string | null }) {
  const label = "Cyber School by AlgorithmX";
  if (href === null) return <span className="sh-lock" role="img" aria-label={label}><SchoolBrand /></span>;
  return <Link className="sh-lock" href={href} aria-label={label}><SchoolBrand /></Link>;
}

/** The atom on its chip, in its orbits, with a small tag saying what happened. */
export function SchoolHolo({ tag, tone }: { tag?: ReactNode; tone?: "err" | "gold" }) {
  const ticks = Array.from({ length: 72 }, (_, i) => i * 5);
  return (
    <div className="sh-holo" data-tone={tone === "gold" ? "gold" : undefined} aria-hidden="true">
      <span className="halo" />
      <svg className="orbits" viewBox="0 0 300 300" fill="none">
        <g className="spin">
          <circle cx="150" cy="150" r="146" stroke="rgba(var(--hg),.5)" strokeDasharray="2 7" />
          <circle cx="150" cy="4" r="4.5" fill="rgb(var(--hg))" />
        </g>
        <g className="spin back">
          <circle cx="150" cy="150" r="122" stroke="rgba(var(--hg),.32)" />
          <circle cx="272" cy="150" r="3.5" fill="#7c5cff" />
          <circle cx="64" cy="236" r="3" fill="#f0b429" />
        </g>
        {ticks.map((d) => (
          <line key={d} x1="150" y1="46" x2="150" y2={d % 30 === 0 ? 55 : 50} stroke="rgba(var(--hg),.5)" transform={`rotate(${d} 150 150)`} />
        ))}
      </svg>
      <span className="chip"><SchoolAtom size={124} idPrefix="shHolo" /></span>
      {tag && <span className="tag" data-tone={tone}>{tag}</span>}
    </div>
  );
}

/** The card an invited adult is about to hold. */
export function StaffPass({ org, role, who }: { org: string; role: string; who?: string | null }) {
  return (
    <div className="sh-pass" aria-hidden="true">
      <span className="slot" />
      <span className="atom"><SchoolAtom size={72} idPrefix="shPass" /></span>
      <span className="k">Cyber School</span>
      <span className="org">{org}</span>
      {who ? <><span className="k">Invited</span><span className="who">{who}</span></> : null}
      <div className="low">
        <span className="role">{role}</span>
        <span className="bars">{Array.from({ length: 14 }, (_, i) => <i key={i} />)}</span>
      </div>
    </div>
  );
}

/** A class code, one key to a character. Read aloud as the plain code. */
export function CodeKeys({ code, className }: { code: string; className?: string }) {
  return (
    <span className={`sh-keys${className ? ` ${className}` : ""}`} role="img" aria-label={code}>
      {[...code].map((ch, i) => (ch === "-" ? <i key={i} aria-hidden="true" /> : <b key={i} aria-hidden="true">{ch}</b>))}
    </span>
  );
}

/** How much of something is used, drawn as a dial. */
export function UsedRing({ used, total, size = 116, label, parts }: {
  used: number;
  total: number;
  size?: number;
  label: string;
  /** Coloured shares of the dial, in order. Left out: one teal share. */
  parts?: { n: number; colour: string }[];
}) {
  const r = 42, c = 2 * Math.PI * r, scale = Math.max(total, used, 1);
  const shares = (parts ?? [{ n: used, colour: used >= total ? "#b42318" : "#0a9cc0" }]).filter((s) => s.n > 0);
  const arcs = shares.map((s, i) => ({ ...s, len: (s.n / scale) * c, off: (shares.slice(0, i).reduce((a, x) => a + x.n, 0) / scale) * c }));
  return (
    <div className="sh-ring" style={{ width: size, height: size, "--ring-n": `${Math.round(size * 0.235)}px`, "--ring-l": `${Math.max(9, Math.round(size * 0.078))}px` } as CSSProperties}>
      <svg viewBox="0 0 100 100" fill="none" aria-hidden="true">
        {Array.from({ length: 60 }, (_, i) => <line key={i} className="tick" x1="50" y1="0.5" x2="50" y2={i % 5 === 0 ? 3.4 : 2} strokeWidth=".6" transform={`rotate(${i * 6} 50 50)`} />)}
        <circle className="track" cx="50" cy="50" r={r} strokeWidth="7" />
        {arcs.map((a, i) => <circle key={i} cx="50" cy="50" r={r} stroke={a.colour} strokeWidth="7" strokeDasharray={`${a.len} ${c - a.len}`} strokeDashoffset={-a.off} />)}
      </svg>
      <div className="in"><b>{used}</b><span>{label}</span></div>
    </div>
  );
}
