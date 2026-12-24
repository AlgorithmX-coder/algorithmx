"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { T } from "./tokens";
import type { CodeSample, TerminalSession } from "./types";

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

export function TerminalBlock({ session }: { session: TerminalSession }) {
  const { copied, copy } = useCopied();
  const title = session.title ?? "terminal";
  return (
    <figure className="pro-term" data-kind="terminal" aria-label={`Terminal, ${title}`} style={frame}>
      <div style={bar}><Dots /><span style={barTitle}>{title}</span></div>
      <div className="pro-term-body" style={{ overflowX: "auto", padding: "10px 0 6px" }}>
        <div style={{ display: "grid", width: "max-content", minWidth: "100%" }}>
          {session.lines.map((l, i) => (
            <Fragment key={i}>
              <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "3px 8px 3px 14px" }}>
                <code style={{ fontFamily: T.mono, fontSize: 13.5, color: T.ink, whiteSpace: "pre" }}>
                  <span aria-hidden style={{ color: T.green, fontWeight: 700, marginRight: 9 }}>$</span>{l.cmd}
                </code>
                {/* stays at the panel's right edge while a long line scrolls */}
                <button type="button" onClick={() => copy(i, l.cmd)} aria-label={copied === i ? `Copied: ${l.cmd}` : `Copy the command: ${l.cmd}`} style={{ ...copyBtn(copied === i), position: "sticky", right: 8, marginLeft: "auto" }}>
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
