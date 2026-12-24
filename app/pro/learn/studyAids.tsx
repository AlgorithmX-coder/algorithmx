"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { T } from "./tokens";
import type { LessonPhase, TerminalSession } from "./types";

/* Study aids for a module that opts in (WeekManifest.studyAids): the Theory
 * and Interactive labels on each stage, and the terminal window a Learn idea
 * can show under its text. Modules that do not opt in never render these. */

type StageKey = Exclude<LessonPhase, "intro" | "done">;
export type StageKind = "theory" | "interactive";

/* Learn and See are reading; Try and Check are doing. */
export const STAGE_KIND: Record<StageKey, StageKind> = { learn: "theory", see: "theory", try: "interactive", check: "interactive" };
export const KIND_LABEL: Record<StageKind, string> = { theory: "Theory", interactive: "Interactive" };

/* A page with lines for Theory; a pointer for Interactive. */
export function KindIcon({ kind, size = 12 }: { kind: StageKind; size?: number }) {
  const common = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.1, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true, style: { display: "inline-block", flexShrink: 0 } };
  if (kind === "theory") return <svg {...common}><path d="M6 3.5h8.5L19 8v12.5H6z" /><path d="M9.5 11.5h6M9.5 15h6M9.5 8h2.5" /></svg>;
  return <svg {...common}><path d="M6 3.5l12.5 6.6-5.4 1.7-2.4 5.3z" /><path d="M13.2 11.8l5 5.4" /></svg>;
}

export function KindChip({ kind, compact }: { kind: StageKind; compact?: boolean }) {
  const c = kind === "theory" ? T.primary : T.green;
  const soft = kind === "theory" ? T.primarySoft : T.greenSoft;
  return (
    <span className="pro-kind" data-kind={kind} style={{ display: "inline-flex", alignItems: "center", gap: 4, fontFamily: T.mono, fontSize: compact ? 9 : 9.5, fontWeight: 700, letterSpacing: compact ? "0.04em" : "0.08em", textTransform: "uppercase", lineHeight: 1.2, whiteSpace: "nowrap", color: c, background: soft, border: `1px solid ${c}44`, borderRadius: 5, padding: compact ? "2px 5px" : "2px 6px" }}>
      <KindIcon kind={kind} size={11} />
      {KIND_LABEL[kind]}
    </span>
  );
}

/* "2 theory · 2 interactive" for a topic row on the module page. Every topic
 * has the same four stages, so the counts come from STAGE_KIND. */
export function KindCounts() {
  const n = (k: StageKind) => Object.values(STAGE_KIND).filter((v) => v === k).length;
  return (
    <span className="pro-topic-kinds" style={{ display: "inline-flex", alignItems: "center", gap: 8, flexWrap: "wrap", fontFamily: T.mono, fontSize: 11, color: T.muted }}>
      <span style={{ display: "inline-flex", alignItems: "center", gap: 5, color: T.primary }}><KindIcon kind="theory" /><span style={{ color: T.muted }}>{n("theory")} theory</span></span>
      <span aria-hidden style={{ width: 3, height: 3, borderRadius: "50%", background: T.faint }} />
      <span style={{ display: "inline-flex", alignItems: "center", gap: 5, color: T.green }}><KindIcon kind="interactive" /><span style={{ color: T.muted }}>{n("interactive")} interactive</span></span>
    </span>
  );
}

/* A short terminal session under a Learn idea: a window darker than the page,
 * each command after a green $ prompt, the machine's answer beneath it in a
 * dimmer colour, and a Copy button per command. Long lines scroll inside the
 * window, never the page; the Copy button stays at the window's right edge. */
export function TerminalBlock({ session }: { session: TerminalSession }) {
  const [copied, setCopied] = useState<number | null>(null);
  const timer = useRef<number | null>(null);
  useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current); }, []);
  const copy = async (i: number, cmd: string) => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopied(i);
      if (timer.current) window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(null), 1600);
    } catch { /* no clipboard (an old browser or a locked-down page): the command is still on screen to type */ }
  };
  const title = session.title ?? "terminal";
  return (
    <figure className="pro-term" aria-label={`Terminal, ${title}`} style={{ margin: "18px 0", maxWidth: "62ch", background: T.term, border: `1px solid ${T.edge}`, borderRadius: 11, overflow: "hidden", boxShadow: "0 10px 30px rgba(0,0,0,0.35)" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "7px 12px", background: T.panel, borderBottom: `1px solid ${T.edge}` }}>
        <span aria-hidden style={{ display: "inline-flex", gap: 5 }}>
          {[0, 1, 2].map((k) => <i key={k} style={{ width: 9, height: 9, borderRadius: "50%", background: T.edge, display: "block" }} />)}
        </span>
        <span style={{ fontFamily: T.mono, fontSize: 12, color: T.muted, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{title}</span>
      </div>
      <div className="pro-term-body" style={{ overflowX: "auto", padding: "10px 0 6px" }}>
        <div style={{ display: "grid", width: "max-content", minWidth: "100%" }}>
          {session.lines.map((l, i) => (
            <Fragment key={i}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "3px 8px 3px 14px" }}>
                <code style={{ fontFamily: T.mono, fontSize: 13.5, color: T.ink, whiteSpace: "pre" }}>
                  <span aria-hidden style={{ color: T.green, fontWeight: 700, marginRight: 9 }}>$</span>{l.cmd}
                </code>
                <button type="button" onClick={() => copy(i, l.cmd)} aria-label={copied === i ? `Copied: ${l.cmd}` : `Copy the command: ${l.cmd}`}
                  style={{ position: "sticky", right: 8, marginLeft: "auto", flexShrink: 0, fontFamily: T.sans, fontSize: 11.5, fontWeight: 700, color: copied === i ? T.green : T.muted, background: T.panel, border: `1px solid ${copied === i ? `${T.green}66` : T.edge}`, borderRadius: 6, padding: "3px 9px", cursor: "pointer" }}>
                  {copied === i ? "Copied" : "Copy"}
                </button>
              </div>
              {l.out && l.out.length > 0 && (
                <pre style={{ margin: 0, padding: "1px 14px 9px 14px", fontFamily: T.mono, fontSize: 12.5, lineHeight: 1.55, color: T.faint, whiteSpace: "pre" }}>{l.out.join("\n")}</pre>
              )}
            </Fragment>
          ))}
        </div>
      </div>
    </figure>
  );
}
