"use client";

import { useEffect, useRef, type ReactNode } from "react";
import Link from "next/link";
import CoachGrip, { useCoachWidth } from "./CoachGrip";
import { DoThis, type TaskGuide } from "./DoThis";
import { eyebrowText } from "./eyebrowText";
import { revealInCoach, shouldReveal } from "./reveal";
import "./v2.css";

/* Corporate v2 shell. One rule holds the whole design together: the screen
 * on the left is the real tool and shows only what the real tool would
 * show. Every word the course says (the task, the marker's verdict, the
 * quick reference, Back and Next) lives in the coach strip on the right. */

export type ToolId = "copilot" | "chatgpt" | "claude" | "gemini";

export const TOOLS: Record<ToolId, { name: string; maker: string; logo: string; url: string; domain: string; tabTitle: string }> = {
  copilot: { name: "Copilot", maker: "Microsoft", logo: "/corporate-v2/brand/copilot.png", url: "https://copilot.cloud.microsoft/chat", domain: "copilot.cloud.microsoft", tabTitle: "Chat | Microsoft Copilot" },
  chatgpt: { name: "ChatGPT", maker: "OpenAI", logo: "/corporate-v2/brand/chatgpt.svg", url: "https://chatgpt.com/", domain: "chatgpt.com", tabTitle: "ChatGPT" },
  claude: { name: "Claude", maker: "Anthropic", logo: "/corporate-v2/brand/claude.svg", url: "https://claude.ai/new", domain: "claude.ai", tabTitle: "Claude" },
  gemini: { name: "Gemini", maker: "Google", logo: "/corporate-v2/brand/gemini.svg", url: "https://gemini.google.com/app", domain: "gemini.google.com", tabTitle: "Google Gemini" },
};

export function Workstation({
  course,
  where,
  steps,
  at,
  tool,
  onChangeTool,
  exitHref,
  coach,
  children,
  look,
  mark,
  backdrop,
  resizable = false,
  actions,
  overlay,
  chip = "Practice copy, nothing is sent",
}: {
  course: string;
  /** The top bar chip: what happens to what the learner types here. The
   * course player sets it per practice (player/practice/disclosure.ts). */
  chip?: string;
  /** A course's own look (AI Cleared, owner 2026-12-09): its lockup in
   * place of the wordmark, and a backdrop behind the desk. */
  look?: string;
  mark?: ReactNode;
  backdrop?: ReactNode;
  /** A drag handle between the screen and the coach (the course player;
   * off for the marketing hero and the galleries). */
  resizable?: boolean;
  /** More top-bar buttons, before Course (the course player's drawers). */
  actions?: ReactNode;
  /** Drawn over the desk inside the shell, so it takes the course's look
   * (the course player's drawers). */
  overlay?: ReactNode;
  /** Not shown: the top bar names no company (owner, 2026-12-09). Kept so
   * existing callers need not change. */
  firm?: string;
  where: string;
  /** How many steps this activity has, and which one is live (0-based). */
  steps: number;
  at: number;
  tool?: ToolId;
  onChangeTool?: () => void;
  exitHref: string;
  coach: ReactNode;
  children: ReactNode;
}) {
  const coachW = useCoachWidth(resizable);
  return (
    <div className="cv2" data-look={look}>
      {backdrop}
      <header className="cv2-top">
        {mark ? <Link href={exitHref} className="cv2-mark" aria-label={`${course}, your course`}>{mark}</Link> : <span className="cv2-word">{course}</span>}
        <span className="cv2-sep" />
        <span className="cv2-where">{eyebrowText(where)}</span>
        <span className="cv2-steps" aria-label={`Step ${at + 1} of ${steps}`}>
          {Array.from({ length: steps }, (_, i) => (
            <i key={i} className={i < at ? "done" : i === at ? "now" : ""} />
          ))}
        </span>
        <span className="cv2-chip">{chip}</span>
        {tool && (
          <button type="button" className="cv2-toolchip" onClick={onChangeTool} title="Change the tool you practise on">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={TOOLS[tool].logo} alt="" />
            {TOOLS[tool].name}
            <small>Change</small>
          </button>
        )}
        {actions}
        <Link href={exitHref} className="cv2-exit">Course</Link>
      </header>
      <div className="cv2-body" style={coachW.style}>
        <div className="cv2-screen">{children}</div>
        {resizable && <CoachGrip width={coachW.width} setWidth={coachW.setWidth} viewport={coachW.viewport} />}
        {coach}
      </div>
      {overlay}
    </div>
  );
}

/* quiet: the same verdict is read out elsewhere on the screen (a Prove
 * item's reason under its answers), so this copy is not a live region.
 * onScreen: the practice shows its own copy of the verdict on the screen,
 * where the learner tapped (Module 6's approvals, under the card's
 * buttons), so the coach never moves the page to its copy (reveal.ts). */
export type Verdict = { tone: "ok" | "warn" | "crit"; title: string; body?: ReactNode; quiet?: boolean; onScreen?: boolean };

export function Coach({
  eyebrow,
  title,
  task,
  guide,
  children,
  verdict,
  rules,
  hint,
  back,
  next,
  label,
}: {
  eyebrow: string;
  title: string;
  /** A small label after the eyebrow (the player's Theory / Interactive chip,
   * on courses that opt in). Absent: the eyebrow is drawn exactly as before. */
  label?: ReactNode;
  /** The one thing to do on the screen, in the learner's words. */
  task?: ReactNode;
  /** Steps to tick, the shape of a good prompt and a hint, drawn inside the
   * Do-this box (AI Fluent). Absent: the box is the plain sentence. */
  guide?: TaskGuide | null;
  children?: ReactNode;
  /** The marker's verdict. Shown here and nowhere else. */
  verdict?: Verdict | null;
  /** The module's quick reference, folded away until wanted. */
  rules?: ReactNode;
  hint?: string;
  back?: () => void;
  next?: { label: string; onClick: () => void; disabled?: boolean };
}) {
  /* A verdict that has just appeared, or whose words have changed (a second
   * wrong pick with the same title), is brought into view by itself, with
   * Next right below it (reveal.ts). Not on the first paint (a resumed
   * screen stays where it opens) and not for a quiet verdict, which is read
   * out elsewhere on the screen. With onScreen the page stays put. Runs
   * after every render: it compares the verdict's own text, which is all
   * that decides it. */
  const fbRef = useRef<HTMLDivElement>(null);
  const live = !!verdict && !verdict.quiet;
  const pageStays = !!verdict?.onScreen;
  const lastShown = useRef<string | null | undefined>(undefined);
  useEffect(() => {
    const el = fbRef.current;
    const text = live && el ? el.textContent ?? "" : null;
    const was = lastShown.current;
    lastShown.current = text;
    if (el && shouldReveal(was, text)) revealInCoach(el, { pageStays });
  });
  return (
    <aside className="cv2-coach" aria-label="Your coach">
      <div className="cv2-coach-scroll">
        <div className="cv2-eyebrow">{eyebrowText(eyebrow)}{label}</div>
        <h1 className="cv2-title">{title}</h1>
        {guide ? (
          <DoThis task={task} guide={guide} />
        ) : (
          task && (
            <p className="cv2-task">
              <b>Do this</b>
              {task}
            </p>
          )
        )}
        {children}
        {verdict && (
          <div ref={fbRef} className={`cv2-fb ${verdict.tone}`} role={verdict.quiet ? undefined : "status"} aria-live={verdict.quiet ? undefined : "polite"}>
            <b className="h">{verdict.title}</b>
            {verdict.body}
          </div>
        )}
        {/* Open from the start: staff see their company's AI rules without hunting (owner, 2026-12-10). */}
        {rules && (
          <details className="cv2-rules" open>
            <summary>Quick reference</summary>
            {rules}
          </details>
        )}
      </div>
      <div className="cv2-nav">
        {back && <button type="button" className="cv2-btn" onClick={back}>Back</button>}
        {/* A step counter ("2 of 4") stays on one line; a sentence wraps. */}
        <span className="hint" data-count={hint && /^\d+ of \d+/.test(hint) ? "" : undefined}>{hint}</span>
        {next && <button type="button" className="cv2-btn pri" onClick={next.onClick} disabled={next.disabled}>{next.label}</button>}
      </div>
    </aside>
  );
}

export type BrowserTab = { id: string; title: string; icon: string; url: string };

/* Microsoft Edge on Windows 11, as the learner's work browser. The address
 * bar is part of the lesson: it is where a real page says who it is. */
export function BrowserFrame({
  tabs,
  active,
  onTab,
  initials,
  status,
  actions,
  onCloseTab,
  children,
}: {
  tabs: BrowserTab[];
  active: string;
  onTab?: (id: string) => void;
  initials: string;
  /** Link target shown bottom-left while a link is hovered. */
  status?: string | null;
  /** Toolbar buttons between the address bar and the star (extensions, downloads). */
  actions?: ReactNode;
  /** The tab's × closes it. Without this the × is inert. */
  onCloseTab?: (id: string) => void;
  children: ReactNode;
}) {
  const cur = tabs.find((t) => t.id === active) ?? tabs[0];
  const m = cur.url.match(/^(https?:\/\/)([^/]+)(.*)$/);
  const secure = cur.url.startsWith("https://");
  return (
    <div className="cv2-bf">
      <div className="cv2-bf-tabs" role="tablist">
        {tabs.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={t.id === cur.id} className={`cv2-bf-tab ${t.id === cur.id ? "on" : ""}`} onClick={() => onTab?.(t.id)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={t.icon} alt="" />
            <span>{t.title}</span>
            <i
              className="x"
              aria-hidden
              onClick={
                onCloseTab
                  ? (e) => {
                      e.stopPropagation();
                      onCloseTab(t.id);
                    }
                  : undefined
              }
            >
              ×
            </i>
          </button>
        ))}
        <span className="cv2-bf-plus" aria-hidden>+</span>
        <span className="cv2-bf-win" aria-hidden>
          <i><svg viewBox="0 0 10 10"><path d="M0 5h10" stroke="currentColor" strokeWidth="1" /></svg></i>
          <i><svg viewBox="0 0 10 10"><rect x="0.5" y="0.5" width="9" height="9" fill="none" stroke="currentColor" strokeWidth="1" /></svg></i>
          <i><svg viewBox="0 0 10 10"><path d="M0 0l10 10M10 0L0 10" stroke="currentColor" strokeWidth="1" /></svg></i>
        </span>
      </div>
      <div className="cv2-bf-bar">
        <span className="cv2-bf-ic" aria-hidden><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"><path d="M13 8H3M7 4L3 8l4 4" /></svg></span>
        <span className="cv2-bf-ic off" aria-hidden><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"><path d="M3 8h10M9 4l4 4-4 4" /></svg></span>
        <span className="cv2-bf-ic" aria-hidden><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"><path d="M13 8a5 5 0 1 1-1.5-3.6M13 2.5v2.4h-2.4" /></svg></span>
        <div className="cv2-bf-url" aria-label={`Address: ${cur.url}`}>
          {secure ? (
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"><rect x="3.5" y="7" width="9" height="6.5" rx="1.5" /><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" /></svg>
          ) : (
            /* Edge shows an info icon, not a padlock, for local files and plain http. */
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"><circle cx="8" cy="8" r="5.6" /><path d="M8 7.3v3.6" /><circle cx="8" cy="5.2" r="0.4" fill="currentColor" /></svg>
          )}
          <span>{m ? (<>{m[1]}<b>{m[2]}</b>{m[3]}</>) : cur.url}</span>
        </div>
        {actions}
        <span className="cv2-bf-ic" aria-hidden><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"><path d="M8 2.2l1.8 3.7 4 .6-2.9 2.8.7 4L8 11.4l-3.6 1.9.7-4L2.2 6.5l4-.6z" /></svg></span>
        <span className="cv2-bf-me" aria-hidden>{initials}</span>
        <span className="cv2-bf-ic" aria-hidden><svg viewBox="0 0 16 16" fill="currentColor"><circle cx="3.5" cy="8" r="1.1" /><circle cx="8" cy="8" r="1.1" /><circle cx="12.5" cy="8" r="1.1" /></svg></span>
      </div>
      <div className="cv2-bf-view">
        {children}
        {status && <div className="cv2-bf-status">{status}</div>}
      </div>
    </div>
  );
}
