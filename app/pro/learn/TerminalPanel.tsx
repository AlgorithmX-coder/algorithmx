"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { T } from "./tokens";
import type { CodeSample, TerminalSession } from "./types";
import { TYPE_MS, usePrefersReducedMotion } from "./motion";

/* The panels a Learn idea can show under its text: a terminal session
 * (commands after a green $ prompt, each with its own Copy button, and what
 * the machine printed beneath) or a block of code (SQL, a settings file),
 * with one Copy button for the block. Both are darker than the page; long
 * lines scroll inside the panel, never the page. */

/* Copy text to the clipboard and say so on the button for a moment. */
function useCopied() {
  const [copied, setCopied] = useState<number | null>(null);
  const timer = useRef<number | null>(null);
  useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current); }, []);
  const copy = async (i: number, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(i);
      if (timer.current) window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(null), 1600);
    } catch { /* no clipboard (an old browser or a locked-down page): the text is still on screen */ }
  };
  return { copied, copy };
}

const frame: React.CSSProperties = { margin: "18px 0", maxWidth: "62ch", background: T.term, border: `1px solid ${T.edge}`, borderRadius: 11, overflow: "hidden", boxShadow: "0 10px 30px rgba(0,0,0,0.35)" };
const bar: React.CSSProperties = { display: "flex", alignItems: "center", gap: 10, padding: "7px 10px 7px 12px", background: T.panel, borderBottom: `1px solid ${T.edge}` };
const barTitle: React.CSSProperties = { flex: 1, fontFamily: T.mono, fontSize: 12, color: T.muted, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" };
const copyBtn = (on: boolean): React.CSSProperties => ({ flexShrink: 0, fontFamily: T.sans, fontSize: 11.5, fontWeight: 700, color: on ? T.green : T.muted, background: T.panel, border: `1px solid ${on ? `${T.green}66` : T.edge}`, borderRadius: 6, padding: "3px 9px", cursor: "pointer" });

const Dots = () => (
  <span aria-hidden style={{ display: "inline-flex", gap: 5 }}>
    {[0, 1, 2].map((k) => <i key={k} style={{ width: 9, height: 9, borderRadius: "50%", background: T.edge, display: "block" }} />)}
  </span>
);

/* ---- the typed demo ("Watch it run") ----
 * Only for a session whose output is checked (Module 22, produced by the
 * practice machine), so the replay never shows anything the lab would not.
 * The panel clears, each command is typed after the $, a short pause, then
 * its output appears, then the next command. When it ends the panel is back
 * in its normal state. Under reduced motion there is no typing: each press
 * shows one more command and its output. */

export type DemoState = { li: number; ch: number; out: boolean };
export const DEMO_START: DemoState = { li: 0, ch: 0, out: false };

/** The next frame of a typed demo and how long to wait before showing it, or null once every command has run. */
export function nextDemoStep(lines: TerminalSession["lines"], s: DemoState): { next: DemoState; wait: number } | null {
  if (s.li >= lines.length) return null;
  const cmd = lines[s.li].cmd;
  if (s.ch < cmd.length) return { next: { ...s, ch: s.ch + 1 }, wait: s.ch === 0 ? 420 : TYPE_MS };
  if (!s.out) return { next: { ...s, out: true }, wait: 450 };
  return { next: { li: s.li + 1, ch: 0, out: false }, wait: lines[s.li].out?.length ? 1100 : 500 };
}

/** A session can be demonstrated when it shows checked output for at least one command. */
export const canDemo = (session: TerminalSession) => session.lines.some((l) => (l.out?.length ?? 0) > 0);

type Mode = { kind: "static" } | { kind: "play"; s: DemoState; paused: boolean } | { kind: "steps"; shown: number };

const barBtn: React.CSSProperties = { flexShrink: 0, display: "inline-flex", alignItems: "center", gap: 6, fontFamily: T.sans, fontSize: 11.5, fontWeight: 700, color: T.cyan, background: T.panel, border: `1px solid ${T.cyan}55`, borderRadius: 6, padding: "3px 9px", cursor: "pointer" };
const PlayIcon = () => <svg width="9" height="9" viewBox="0 0 10 10" aria-hidden><path d="M2 1l7 4-7 4z" fill="currentColor" /></svg>;

export function TerminalBlock({ session }: { session: TerminalSession }) {
  const { copied, copy } = useCopied();
  const title = session.title ?? "terminal";
  const reduced = usePrefersReducedMotion();
  const demo = canDemo(session);
  const [mode, setMode] = useState<Mode>({ kind: "static" });
  const body = useRef<HTMLDivElement | null>(null);
  const [minH, setMinH] = useState<number | undefined>(undefined);
  const n = session.lines.length;

  /* Run the typed demo one frame at a time. */
  useEffect(() => {
    if (mode.kind !== "play" || mode.paused) return;
    const step = nextDemoStep(session.lines, mode.s);
    if (!step) return;
    /* After the last command's output, the panel goes back to its normal state. */
    const t = window.setTimeout(() => setMode(nextDemoStep(session.lines, step.next) ? { kind: "play", s: step.next, paused: false } : { kind: "static" }), step.wait);
    return () => window.clearTimeout(t);
  }, [mode, session.lines]);

  /* Keep the panel at its full height while it replays, so the page below does not jump. */
  const holdHeight = () => setMinH(body.current?.offsetHeight);
  const play = () => { holdHeight(); setMode({ kind: "play", s: DEMO_START, paused: false }); };
  const stepOn = () => {
    if (mode.kind !== "steps") { holdHeight(); setMode({ kind: "steps", shown: 1 }); return; }
    setMode(mode.shown + 1 >= n ? { kind: "static" } : { kind: "steps", shown: mode.shown + 1 });
  };

  const live = mode.kind !== "static";
  /* How much of each line is on screen during a demo. */
  const view = (i: number): { cmd: string; caret: boolean; out: boolean } | null => {
    if (mode.kind === "static") return { cmd: session.lines[i].cmd, caret: false, out: true };
    if (mode.kind === "steps") return i < mode.shown ? { cmd: session.lines[i].cmd, caret: false, out: true } : null;
    const s = mode.s;
    if (i < s.li) return { cmd: session.lines[i].cmd, caret: false, out: true };
    if (i > s.li) return null;
    return { cmd: session.lines[i].cmd.slice(0, s.ch), caret: !s.out, out: s.out };
  };

  return (
    <figure className="pro-term" data-kind="terminal" data-demo={mode.kind} aria-label={`Terminal, ${title}`} style={frame}>
      <style>{`
        @keyframes pro-term-blink { 50% { opacity: 0; } }
        .pro-term-caret { display: inline-block; width: 8px; height: 15px; margin-left: 1px; vertical-align: -2px; background: ${T.green}; animation: pro-term-blink 1s steps(1) infinite; }
        @media (prefers-reduced-motion: reduce) { .pro-term-caret { animation: none; } }
      `}</style>
      <div style={bar}>
        <Dots /><span style={barTitle}>{title}</span>
        {demo && mode.kind === "static" && (
          reduced
            ? <button type="button" style={barBtn} onClick={stepOn}>Show it step by step</button>
            : <button type="button" style={barBtn} onClick={play}><PlayIcon />Watch it run</button>
        )}
        {mode.kind === "steps" && (
          <button type="button" style={barBtn} onClick={stepOn}>Next step, {mode.shown + 1} of {n}</button>
        )}
        {mode.kind === "play" && (
          <>
            <button type="button" style={barBtn} onClick={() => setMode({ ...mode, paused: !mode.paused })}>{mode.paused ? "Resume" : "Pause"}</button>
            <button type="button" style={barBtn} onClick={play}>Replay</button>
          </>
        )}
      </div>
      {/* Screen readers always get the whole session as plain text; the replay itself is hidden from them. */}
      {live && (
        <div className="sr-only">
          {session.lines.map((l, i) => <p key={i}>Command: {l.cmd}.{l.out?.length ? ` Output: ${l.out.join(" ")}` : ""}</p>)}
        </div>
      )}
      <div ref={body} className="pro-term-body" aria-hidden={live || undefined} aria-live="off" style={{ overflowX: "auto", padding: "10px 0 6px", minHeight: live ? minH : undefined }}>
        <div style={{ display: "grid", width: "max-content", minWidth: "100%" }}>
          {session.lines.map((l, i) => {
            const v = view(i);
            if (!v) return null;
            return (
              <Fragment key={i}>
                <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "3px 8px 3px 14px", minHeight: 30 }}>
                  <code style={{ fontFamily: T.mono, fontSize: 13.5, color: T.ink, whiteSpace: "pre" }}>
                    <span aria-hidden style={{ color: T.green, fontWeight: 700, marginRight: 9 }}>$</span>{v.cmd}{v.caret && <span className="pro-term-caret" aria-hidden />}
                  </code>
                  {/* stays at the panel's right edge while a long line scrolls */}
                  {!live && (
                    <button type="button" onClick={() => copy(i, l.cmd)} aria-label={copied === i ? `Copied: ${l.cmd}` : `Copy the command: ${l.cmd}`} style={{ ...copyBtn(copied === i), position: "sticky", right: 8, marginLeft: "auto" }}>
                      {copied === i ? "Copied" : "Copy"}
                    </button>
                  )}
                </div>
                {v.out && l.out && l.out.length > 0 && (
                  <pre style={{ margin: 0, padding: "1px 14px 9px 14px", fontFamily: T.mono, fontSize: 12.5, lineHeight: 1.55, color: T.faint, whiteSpace: "pre" }}>{l.out.join("\n")}</pre>
                )}
              </Fragment>
            );
          })}
        </div>
      </div>
    </figure>
  );
}

export function CodeBlock({ sample }: { sample: CodeSample }) {
  const { copied, copy } = useCopied();
  const text = sample.lines.join("\n");
  return (
    <figure className="pro-term" data-kind="code" aria-label={`Code, ${sample.title}`} style={frame}>
      <div style={bar}>
        <Dots />
        <span style={barTitle}>{sample.title}</span>
        <button type="button" onClick={() => copy(0, text)} aria-label={copied === 0 ? `Copied the ${sample.title} code` : `Copy the ${sample.title} code`} style={copyBtn(copied === 0)}>
          {copied === 0 ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="pro-term-body" style={{ margin: 0, overflowX: "auto", padding: "12px 14px", fontFamily: T.mono, fontSize: 13, lineHeight: 1.6, color: T.ink, whiteSpace: "pre" }}><code>{text}</code></pre>
    </figure>
  );
}
