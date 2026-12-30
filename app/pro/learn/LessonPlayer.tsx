"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { headlineText } from "@/app/lib/labelText";
import { T } from "./tokens";
import InlineVisual from "./learnVisuals";
import TutorChat, { looksBulleted } from "./TutorChat";
import AskTutor from "./AskTutor";
import { askTutorStage, topicTeaching } from "./askTutorContext";
import LessonNotes from "./LessonNotes";
import LessonTestMe from "./LessonTestMe";
import GuidedTour, { useFirstVisitTour } from "./GuidedTour";
import { TOPIC_TOUR } from "./tours";
import { KindChip, STAGE_KIND } from "./stageKinds";
import { CodeBlock, TerminalBlock } from "./TerminalPanel";
import { moduleOfTopic } from "./quizPool";
import type { TopicSave, TutorMsg } from "./proSave";
import SaveTopicButton from "./SaveTopicButton";
import { isSaveableTopicId } from "./savedTopics";
import ReportProblem from "@/app/components/reportProblem/ReportProblem";
import type { SavedTopicsState } from "./useSavedTopics";
import {
  FIVE_CONTROLS,
  type CaseCard,
  type GlossaryEntry,
  type LearnCard,
  type LessonManifest,
  type LessonPhase,
  type TryScore,
} from "./types";

/* Deterministic per-question option shuffle. The quiz answers were authored
 * with the correct option in slot 2 on 94% of checks, which a learner soon
 * pattern-matches. This re-orders each question's options so the correct one
 * lands in a varied slot, while staying STABLE across reloads (seeded by the
 * lesson id + question index) so a saved answer still points at the same
 * option. The authored `answer` index is never touched; only the display
 * order changes, and the chosen original index is what gets stored. */
function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function seededOrder(n: number, seed: number): number[] {
  const order = Array.from({ length: n }, (_, i) => i);
  let s = seed || 1;
  for (let i = n - 1; i > 0; i--) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0; // LCG step
    const j = s % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

/* The engine that runs one lesson through Learn -> See -> Try -> Check.
 * Structure only; every word of content comes from the manifest.
 * Warm, spacious, adult-beginner tone. Its place and answers come in as
 * `initial` and go out through `onSave` on every change; WeekPlayer keeps
 * them in the learner's account save (proSave.ts), so it resumes on any
 * device.
 *
 * A contents rail (desktop) and a Contents sheet (phone) show the whole
 * module and the learner's place, so it reads as a course, not a slideshow. */

type StageKey = Exclude<LessonPhase, "intro" | "done">;
const STAGES: { key: StageKey; label: string; sub: string; desc: string }[] = [
  { key: "learn", label: "Learn", sub: "the idea", desc: "The idea in plain English, with real examples." },
  { key: "see", label: "See", sub: "a real case", desc: "A real company it happened to, and the cost." },
  { key: "try", label: "Try", sub: "hands on", desc: "Do it yourself in a safe browser lab." },
  { key: "check", label: "Check", sub: "prove it", desc: "Explain it back, then a quick quiz." },
];
const STAGE_ORDER = STAGES.map((s) => s.key);

/* Line icons for the four stages (24x24, inherit stroke via currentColor). */
function StageIcon({ kind, size = 22 }: { kind: StageKey; size?: number }) {
  const common = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
  if (kind === "learn") return <svg {...common}><path d="M12 6C10.6 4.9 8.8 4.3 6.7 4.3c-1 0-1.9.1-2.7.4v12.6c.8-.3 1.7-.4 2.7-.4 2.1 0 3.9.6 5.3 1.7M12 6c1.4-1.1 3.2-1.7 5.3-1.7 1 0 1.9.1 2.7.4v12.6c-.8-.3-1.7-.4-2.7-.4-2.1 0-3.9.6-5.3 1.7M12 6v12.6" /></svg>;
  if (kind === "see") return <svg {...common}><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" /><circle cx="12" cy="12" r="3" /></svg>;
  if (kind === "try") return <svg {...common}><path d="M9 3.5h6M10 4v4.7L5.5 17c-.7 1.3.2 2.9 1.7 2.9h9.6c1.5 0 2.4-1.6 1.7-2.9L14 8.7V4" /><path d="M8 14.5h8" /></svg>;
  return <svg {...common}><path d="M12 3.5l7 2.6v5.3c0 4.2-3 6.9-7 8.4-4-1.5-7-4.2-7-8.4V6.1l7-2.6z" /><path d="M9 12l2 2 4-4.4" /></svg>;
}

/* --- the contents rail: status dots --- */
function TickDot({ state }: { state: "done" | "current" | "upcoming" }) {
  /* All three share the SAME 21x21 border-box (an odd size, so the 1px
   * guide line under it can run exactly through its middle). Borders are
   * whole pixels and each inner mark leaves the same whole-pixel gap on
   * every side (21 - 2 - 2 - 9 = 8, so 4 each side; 21 - 1 - 1 - 11 = 8),
   * so nothing lands on a half pixel and blurs off-centre. */
  const ring: React.CSSProperties = { width: 21, height: 21, boxSizing: "border-box", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, lineHeight: 0 };
  if (state === "done") {
    return (
      <span className="pro-toc-dot" style={{ ...ring, background: T.greenSoft, border: `1px solid ${T.green}` }}>
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke={T.green} strokeWidth="3.5" aria-hidden style={{ display: "block" }}><path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </span>
    );
  }
  if (state === "current") {
    return <span className="pro-toc-dot" style={{ ...ring, border: `2px solid ${T.cyan}`, background: T.cyanSoft }}><span style={{ width: 9, height: 9, borderRadius: "50%", background: T.cyan }} /></span>;
  }
  return <span className="pro-toc-dot" style={{ ...ring, border: `1px solid ${T.edge}` }} />;
}

/* The mark beside each Learn idea, drawn rather than typed (a typed "•"
 * sits wherever the font puts it): a tick once read, an arrow for the one
 * open now, a small dot for the rest. Each sits dead-centre in a 14x18 box,
 * the height of one line of the idea's text. */
function IdeaMark({ state }: { state: "seen" | "now" | "todo" }) {
  return (
    <span aria-hidden className="pro-toc-mark" data-m={state}>
      {state === "seen" ? <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M2.5 6.5l2.3 2.3L9.5 3.8" /></svg>
        : state === "now" ? <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M1.5 6h8.5M7 3l3 3-3 3" /></svg>
        : <span className="pro-toc-pip" />}
    </span>
  );
}

const Chevron = ({ open }: { open: boolean }) => (
  <svg className="pro-toc-chev" data-open={open ? "" : undefined} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M6 9l6 6 6-6" /></svg>
);

/* Whether the learner has folded the desktop contents panel away. Kept on
 * this device (localStorage), so it stays folded from topic to topic; read
 * through useSyncExternalStore so the server and the first paint agree. */
const RAIL_KEY = "pro:contents:hidden";
let railMemo = false;
const railListeners = new Set<() => void>();
function railSubscribe(cb: () => void) {
  railListeners.add(cb);
  const onStorage = (e: StorageEvent) => { if (e.key === RAIL_KEY) cb(); };
  window.addEventListener("storage", onStorage);
  return () => { railListeners.delete(cb); window.removeEventListener("storage", onStorage); };
}
function railHidden(): boolean {
  try { return localStorage.getItem(RAIL_KEY) === "1"; } catch { return railMemo; }
}
function setRailHidden(v: boolean) {
  railMemo = v;
  try { if (v) localStorage.setItem(RAIL_KEY, "1"); else localStorage.removeItem(RAIL_KEY); } catch { /* private mode: kept in memory */ }
  railListeners.forEach((l) => l());
}

/* --- the module's contents ---
 * The whole module as a list: every topic (finished ones ticked), each one a
 * link, as on the module page; the open topic expanded into its four stages
 * and its Learn ideas named by their headings. Stages and ideas the learner
 * has reached are links; the rest are shown dimmer. The same list is the
 * desktop rail and the phone's Contents sheet. */
export type ContentsTopic = { title: string; done: boolean; started: boolean; /** the topic id, for its Save star */ id?: string };

/* The Save star for one row of the contents, when the saved list is known. */
function RowStar({ t, save }: { t: ContentsTopic; save?: SavedTopicsState }) {
  if (!save || save.ids === null || !t.id || !isSaveableTopicId(t.id)) return null;
  const id = t.id;
  return <SaveTopicButton variant="icon" title={t.title} saved={save.isSaved(id)} onToggle={() => save.toggle(id)} />;
}

function ContentsList({ topics, current, phase, learnIdx, ideas, onGo, onIdea, onTopic, headingId, save, stagesOpen, onToggleStages }: {
  topics: ContentsTopic[];
  current: number;
  phase: LessonPhase;
  learnIdx: number;
  ideas: string[];
  onGo: (p: StageKey) => void;
  onIdea: (k: number) => void;
  onTopic?: (i: number) => void;
  headingId?: string;
  /** The learner's saved topics: each topic row carries its Save star. */
  save?: SavedTopicsState;
  /** Whether the open topic's stages are shown; its row folds them away. */
  stagesOpen: boolean;
  onToggleStages: () => void;
}) {
  const idx = STAGE_ORDER.indexOf(phase as StageKey);
  return (
    <nav className="pro-toc" aria-labelledby={headingId}>
      <ol className="pro-toc-topics">
        {topics.map((t, i) => {
          if (i !== current) {
            const inner = (
              <>
                <TickDot state={t.done ? "done" : "upcoming"} />
                <span className="pro-toc-t"><span className="pro-toc-n">{i + 1}</span>{t.title}</span>
                <span className="sr-only">{t.done ? ", done" : t.started ? ", started" : ""}</span>
              </>
            );
            return (
              <li key={i} className="pro-toc-item">
                {onTopic
                  ? <button type="button" className="pro-toc-row" onClick={() => onTopic(i)}>{inner}</button>
                  : <span className="pro-toc-row">{inner}</span>}
                <RowStar t={t} save={save} />
              </li>
            );
          }
          return (
            <li key={i} className="pro-toc-open" aria-current="true">
              <span className="pro-toc-item">
                <button type="button" className="pro-toc-row" data-open="" aria-expanded={stagesOpen} aria-controls={`${headingId ?? "pro-toc"}-stages`} onClick={onToggleStages}>
                  <TickDot state={t.done ? "done" : "current"} />
                  <span className="pro-toc-t"><span className="pro-toc-n">{i + 1}</span>{t.title}</span>
                  <span className="sr-only">{stagesOpen ? ", hide its stages" : ", show its stages"}</span>
                  <Chevron open={stagesOpen} />
                </button>
                <RowStar t={t} save={save} />
              </span>
              <ol className="pro-toc-stages" id={`${headingId ?? "pro-toc"}-stages`} hidden={!stagesOpen}>
                {STAGES.map((s, si) => {
                  const state: "done" | "current" | "upcoming" = si < idx ? "done" : si === idx ? "current" : "upcoming";
                  const reached = si <= idx;
                  const label = (
                    <>
                      <TickDot state={state} />
                      <span className="pro-toc-stage"><b>{s.label}</b><small>{s.sub}</small></span>
                      <KindChip kind={STAGE_KIND[s.key]} />
                    </>
                  );
                  return (
                    <li key={s.key}>
                      {reached
                        ? <button type="button" className="pro-toc-row" aria-current={state === "current" ? "step" : undefined} onClick={() => onGo(s.key)}>{label}</button>
                        : <span className="pro-toc-row" data-dim="">{label}<span className="sr-only">, not reached yet</span></span>}
                      {s.key === "learn" && ideas.length > 0 && (
                        <ol className="pro-toc-ideas">
                          {ideas.map((h, k) => {
                            const ideaReached = idx > 0 || (idx === 0 && k <= learnIdx);
                            const now = idx === 0 && k === learnIdx;
                            const seen = idx > 0 || k < learnIdx;
                            return (
                              <li key={k}>
                                {ideaReached
                                  ? <button type="button" className="pro-toc-idea" data-now={now ? "" : undefined} aria-current={now ? "step" : undefined} onClick={() => onIdea(k)}><IdeaMark state={seen ? "seen" : now ? "now" : "todo"} />{h}</button>
                                  : <span className="pro-toc-idea" data-dim=""><IdeaMark state="todo" />{h}</span>}
                              </li>
                            );
                          })}
                        </ol>
                      )}
                    </li>
                  );
                })}
              </ol>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/* The phone's Contents sheet: a modal over the lesson, focus kept inside it,
 * Esc or Close shuts it, and focus goes back to the Contents button. */
function ContentsSheet({ onClose, returnFocus, children }: { onClose: () => void; returnFocus: React.RefObject<HTMLButtonElement | null>; children: ReactNode }) {
  const panel = useRef<HTMLDivElement | null>(null);
  const closeBtn = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    closeBtn.current?.focus();
    const back = returnFocus.current;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prevOverflow; back?.focus(); };
  }, [returnFocus]);
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") { e.preventDefault(); onClose(); return; }
    if (e.key !== "Tab" || !panel.current) return;
    const items = Array.from(panel.current.querySelectorAll<HTMLElement>("button:not([disabled]), a[href]"));
    if (items.length === 0) return;
    const first = items[0], last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };
  return (
    <div className="pro-toc-sheet" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={panel} className="pro-toc-panel" role="dialog" aria-modal="true" aria-labelledby="pro-toc-sheet-h" onKeyDown={onKeyDown}>
        <div className="pro-toc-sheet-head">
          <h2 id="pro-toc-sheet-h" className="pro-toc-h">Contents</h2>
          <button ref={closeBtn} type="button" className="pro-head-btn" onClick={onClose}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg>
            Close
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

const ListIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" /></svg>;
const HomeIcon = () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M3.5 11 12 4l8.5 7" /><path d="M6 9.5V20h4.5v-5.5h3V20H18V9.5" /></svg>;

/* --- inline diagrams (SVG, theme-driven) --- */
function Diagram({ kind }: { kind: NonNullable<LearnCard["diagram"]> }) {
  if (kind === "hash-oneway") {
    return (
      <svg viewBox="0 0 480 186" role="img" aria-label="Your password runs one way through a hash function into the value the website stores; there is no way back to the password" style={{ width: "100%", maxWidth: 480, height: "auto" }}>
        {/* the three boxes */}
        <rect x="8" y="26" width="134" height="46" rx="9" fill={T.primarySoft} stroke={T.primary} />
        <text x="75" y="55" fill={T.ink} fontFamily="monospace" fontSize="15" textAnchor="middle">hunter2</text>

        <rect x="173" y="26" width="134" height="46" rx="9" fill={T.panel} stroke={T.edge} />
        <text x="240" y="49" fill={T.body} fontFamily="monospace" fontSize="14" textAnchor="middle">hash( )</text>
        <text x="240" y="64" fill={T.faint} fontFamily="monospace" fontSize="10" textAnchor="middle">one-way</text>

        <rect x="338" y="26" width="134" height="46" rx="9" fill={T.cyanSoft} stroke={T.cyan} />
        <text x="405" y="55" fill={T.ink} fontFamily="monospace" fontSize="15" textAnchor="middle">f52e9a…</text>

        {/* forward arrows */}
        <path d="M142 49 H171" stroke={T.green} strokeWidth="2.5" markerEnd="url(#fg)" />
        <path d="M307 49 H336" stroke={T.green} strokeWidth="2.5" markerEnd="url(#fg)" />

        {/* plain-English labels under each box */}
        <g fontFamily={T.sans} textAnchor="middle" fontSize="11.5">
          <text x="75" y="92" fill={T.muted}>The password</text>
          <text x="75" y="107" fill={T.muted}>you type</text>
          <text x="240" y="92" fill={T.muted}>A one-way</text>
          <text x="240" y="107" fill={T.muted}>scrambler</text>
          <text x="405" y="92" fill={T.muted}>What the website</text>
          <text x="405" y="107" fill={T.muted}>actually stores</text>
        </g>

        {/* the key point: no reverse */}
        <path d="M405 146 H91" stroke={T.red} strokeWidth="2" strokeDasharray="5 5" markerEnd="url(#rd)" />
        <g stroke={T.red} strokeWidth="2.4">
          <line x1="234" y1="140" x2="246" y2="152" />
          <line x1="246" y1="140" x2="234" y2="152" />
        </g>
        <text x="240" y="176" fill={T.red} fontFamily={T.sans} fontSize="12" fontWeight="700" textAnchor="middle">No way back to your password</text>

        <defs>
          <marker id="fg" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6 Z" fill={T.green} /></marker>
          <marker id="rd" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6 Z" fill={T.red} /></marker>
        </defs>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 480 150" role="img" aria-label="Changing one character of the password completely changes the fingerprint it produces" style={{ width: "100%", maxWidth: 480, height: "auto" }}>
      {/* column headers */}
      <text x="90" y="16" fill={T.faint} fontFamily={T.mono} fontSize="10" textAnchor="middle">THE PASSWORD</text>
      <text x="336" y="16" fill={T.faint} fontFamily={T.mono} fontSize="10" textAnchor="middle">THE FINGERPRINT IT PRODUCES</text>

      {/* row 1: original */}
      <rect x="20" y="28" width="140" height="36" rx="8" fill={T.primarySoft} stroke={T.primary} />
      <text x="90" y="51" fill={T.ink} fontFamily="monospace" fontSize="15" textAnchor="middle">hunter2</text>
      <path d="M166 46 H196" stroke={T.green} strokeWidth="2.5" markerEnd="url(#av)" />
      <text x="336" y="51" fill={T.body} fontFamily="monospace" fontSize="15" textAnchor="middle">f52e9a1c 4b7d…</text>

      {/* row 2: one character different */}
      <rect x="20" y="82" width="140" height="36" rx="8" fill={T.primarySoft} stroke={T.primary} />
      <text x="90" y="105" fontFamily="monospace" fontSize="15" textAnchor="middle"><tspan fill={T.ink}>hunter</tspan><tspan fill={T.amber} fontWeight="700">3</tspan></text>
      <path d="M166 100 H196" stroke={T.green} strokeWidth="2.5" markerEnd="url(#av)" />
      <text x="336" y="105" fill={T.cyan} fontFamily="monospace" fontSize="15" fontWeight="700" textAnchor="middle">9b0c74ef a1c2…</text>

      <text x="240" y="142" fill={T.muted} fontFamily={T.sans} fontSize="12" textAnchor="middle">Change one character, and the whole fingerprint changes.</text>

      <defs><marker id="av" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6 Z" fill={T.green} /></marker></defs>
    </svg>
  );
}

function ControlTag({ control }: { control: CaseCard["control"] }) {
  return (
    <span style={{ fontFamily: T.mono, fontSize: 10.5, fontWeight: 600, letterSpacing: "0.08em", color: T.amber, background: T.amberSoft, border: `1px solid ${T.amber}55`, borderRadius: 5, padding: "3px 8px" }}>
      Cyber Essentials: {FIVE_CONTROLS[control]}
    </span>
  );
}

/* --- company identity ---
 * We show each company's REAL logo, loaded by its domain from a public
 * logo service, with a favicon fallback and finally a brand-coloured
 * wordmark if neither loads. Logos are used only to identify the real
 * company a documented case is about (editorial / nominative use). */
type BrandSpec = { name: string; color: string; domain?: string; lower?: boolean };

const BRANDS: { test: RegExp; spec: BrandSpec }[] = [
  { test: /linkedin/i, spec: { name: "LinkedIn", color: "#0A66C2", domain: "linkedin.com" } },
  { test: /talktalk/i, spec: { name: "TalkTalk", color: "#E6007E", domain: "talktalk.co.uk" } },
  { test: /rockyou/i, spec: { name: "RockYou2024", color: "#E0524A", domain: "" } },
  { test: /\bdyn\b|mirai/i, spec: { name: "Dyn", color: "#F2681C", domain: "dyn.com" } },
  { test: /adobe/i, spec: { name: "Adobe", color: "#FA0F00", domain: "adobe.com" } },
  { test: /dropbox/i, spec: { name: "Dropbox", color: "#0061FF", domain: "dropbox.com" } },
  { test: /reddit/i, spec: { name: "Reddit", color: "#FF4500", domain: "reddit.com" } },
  { test: /google/i, spec: { name: "Google", color: "#4285F4", domain: "google.com" } },
  { test: /colonial/i, spec: { name: "Colonial Pipeline", color: "#D1462A", domain: "colpipe.com" } },
  { test: /equifax/i, spec: { name: "Equifax", color: "#822433", domain: "equifax.com" } },
  { test: /target/i, spec: { name: "Target", color: "#CC0000", domain: "target.com" } },
  { test: /maersk/i, spec: { name: "Maersk", color: "#42B0D5", domain: "maersk.com" } },
  { test: /solarwinds/i, spec: { name: "SolarWinds", color: "#F47B20", domain: "solarwinds.com" } },
  { test: /synnovis/i, spec: { name: "Synnovis", color: "#00A499", domain: "synnovis.co.uk" } },
  { test: /change ?healthcare/i, spec: { name: "Change Healthcare", color: "#E4002B", domain: "changehealthcare.com" } },
  { test: /\bmgm\b/i, spec: { name: "MGM Resorts", color: "#B8975A", domain: "mgmresorts.com" } },
  { test: /log4|apache/i, spec: { name: "Apache Log4j", color: "#D22128", domain: "apache.org" } },
  { test: /3cx/i, spec: { name: "3CX", color: "#0A5CFF", domain: "3cx.com" } },
  { test: /lastpass/i, spec: { name: "LastPass", color: "#D32D27", domain: "lastpass.com" } },
  { test: /23andme/i, spec: { name: "23andMe", color: "#4C9A2A", domain: "23andme.com" } },
  { test: /uber/i, spec: { name: "Uber", color: "#000000", domain: "uber.com" } },
  { test: /cloudflare/i, spec: { name: "Cloudflare", color: "#F38020", domain: "cloudflare.com" } },
  { test: /moveit|progress/i, spec: { name: "MOVEit", color: "#5CE500", domain: "progress.com" } },
  { test: /gitlab/i, spec: { name: "GitLab", color: "#FC6D26", domain: "gitlab.com" } },
  { test: /linux mint/i, spec: { name: "Linux Mint", color: "#87CF3E", domain: "linuxmint.com" } },
];

function brandFor(org: string, color?: string): BrandSpec {
  const hit = BRANDS.find((b) => b.test.test(org));
  if (hit) return hit.spec;
  return { name: org, color: color ?? T.primary };
}

/* A short monogram for anonymised cases with no fetchable logo (e.g.
 * "Conti ransomware group", "UK energy firm (AI-voice CEO fraud)"). The
 * full name shows as text beside the tile, so the tile just needs a clean
 * mark that fits its square instead of a squashed or overflowing wordmark. */
function monogram(name: string): string {
  const words = name.replace(/\([^)]*\)/g, " ").split(/[^A-Za-z0-9]+/).filter(Boolean);
  if (words.length === 0) return name.slice(0, 2).toUpperCase();
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

/* The real company logo, on a clean white tile so any brand reads well
 * on the dark ground. Tries a logo service, then a favicon, then falls
 * back to the brand-coloured wordmark if the company has no fetchable
 * mark (e.g. a long-defunct site). */
function CompanyLogo({ org, color, size = 56 }: { org: string; color?: string; size?: number }) {
  const b = brandFor(org, color);
  const sources = b.domain
    ? [`https://logo.clearbit.com/${b.domain}?size=128`, `https://www.google.com/s2/favicons?domain=${b.domain}&sz=128`]
    : [];
  const [step, setStep] = useState(0);

  if (sources.length > 0 && step < sources.length) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={sources[step]}
        alt={`${b.name} logo`}
        onError={() => setStep((s) => s + 1)}
        style={{ width: size, height: size, objectFit: "contain", borderRadius: 12, background: "#fff", padding: Math.round(size * 0.14), flexShrink: 0, boxShadow: "0 1px 0 rgba(255,255,255,0.05)" }}
      />
    );
  }
  // final fallback: brand-coloured monogram tile (a clean mark that always
  // fits; the full company name is shown as text beside it).
  return (
    <span aria-label={`${b.name} logo`} style={{ width: size, height: size, boxSizing: "border-box", borderRadius: 12, background: `${b.color}1f`, border: `1px solid ${b.color}55`, display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0, fontFamily: T.display, fontWeight: 800, fontSize: Math.round(size * 0.4), lineHeight: 1, letterSpacing: "0.02em", color: b.color }}>
      {monogram(b.name)}
    </span>
  );
}

/* A sourced press-coverage card: the real headline, outlet and date,
 * with a link to the original. Never a copyrighted article screenshot. */
function NewsCard({ news }: { news: NonNullable<CaseCard["news"]> }) {
  const inner = (
    <>
      <div style={{ fontFamily: T.mono, fontSize: 9.5, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: T.faint, marginBottom: 6 }}>In the news</div>
      <div style={{ fontSize: 14.5, fontWeight: 700, color: T.ink, lineHeight: 1.4 }}>&ldquo;{news.headline}&rdquo;</div>
      <div style={{ fontSize: 12, color: T.muted, marginTop: 5 }}>{news.outlet}, {news.date}{news.url ? " ›" : ""}</div>
    </>
  );
  const style: React.CSSProperties = { display: "block", background: T.bgRaise, border: `1px solid ${T.edge}`, borderRadius: 9, padding: "12px 15px", textDecoration: "none" };
  return news.url
    ? <a href={news.url} target="_blank" rel="noopener noreferrer" style={style}>{inner}</a>
    : <div style={style}>{inner}</div>;
}

/* The real case, styled like a newspaper clipping on white stock: a real
 * company logo, a masthead, a serif headline, a "by the numbers" factbox
 * of real impact figures, and a plain-text credit to the coverage. It is
 * not a link, and never reproduces the article, only cites it. */
function NewsStory({ c }: { c: CaseCard }) {
  const b = brandFor(c.org, c.brandColor);
  return (
    <article className="pns">
      <div className="pns-masthead">
        <span className="pns-kicker">In the news</span>
        <span className="pns-dateline">{c.year}</span>
      </div>
      <div className="pns-lead">
        <CompanyLogo org={c.org} color={c.brandColor} size={58} />
        <div style={{ minWidth: 0 }}>
          <div className="pns-subject" style={{ color: b.color }}>{b.name}</div>
          <h3 className="pns-headline">{c.headline}</h3>
        </div>
      </div>
      <p className="pns-standfirst">You&apos;ll investigate exactly how it happened, and find the one measure that would have stopped it.</p>
      {c.impact && c.impact.length > 0 && (
        <div className="pns-impact">
          <span className="pns-impact-label">The damage</span>
          <div className="pns-stats">
            {c.impact.map((s, i) => <span key={i} className="pns-stat">{s}</span>)}
          </div>
        </div>
      )}
      {c.news && (
        <div className="pns-source">
          <span className="pns-outlet">{c.news.outlet}</span>
          <span className="pns-cite">&ldquo;{c.news.headline}&rdquo;, {c.news.date}</span>
        </div>
      )}
    </article>
  );
}

/* A key term the learner can hover (desktop) or tap (mobile) to see a
 * plain-language meaning. */
function GlossaryTerm({ term, definition }: { term: string; definition: string }) {
  const [open, setOpen] = useState(false);
  return (
    <span style={{ position: "relative", display: "inline-block" }}>
      <button type="button"
        onClick={() => setOpen((o) => !o)}
        onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)} onBlur={() => setOpen(false)}
        aria-expanded={open}
        style={{ font: "inherit", color: T.cyan, background: "transparent", border: "none", padding: 0, cursor: "help", borderBottom: `1.5px dotted ${T.cyan}99` }}>
        {term}
      </button>
      {open && (
        <span role="tooltip" style={{ position: "absolute", left: 0, bottom: "calc(100% + 8px)", zIndex: 30, width: 268, maxWidth: "80vw", background: T.panel, border: `1px solid ${T.cyan}66`, borderRadius: 10, padding: "11px 13px", boxShadow: "0 10px 28px rgba(0,0,0,0.55)", fontFamily: T.sans, fontSize: 13.5, fontWeight: 400, lineHeight: 1.55, color: T.body, whiteSpace: "normal", letterSpacing: "normal", textTransform: "none" }}>
          <span style={{ display: "block", fontFamily: T.mono, fontSize: 11, fontWeight: 700, letterSpacing: "0.06em", color: T.cyan, marginBottom: 5 }}>{term.toUpperCase()}</span>
          {definition}
        </span>
      )}
    </span>
  );
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/* A command or path written between backticks in authored copy, e.g. "run
 * `pwd` to see where you are". Rendered as a small monospace chip so it
 * stands out from the surrounding prose - mainly for Module 22's terminal
 * commands, but any lesson can use the same `markup`. */
function InlineCode({ children }: { children: string }) {
  return (
    <code style={{ fontFamily: T.mono, fontSize: "0.92em", color: T.cyan, background: T.cyanSoft, border: `1px solid ${T.cyan}44`, borderRadius: 5, padding: "1.5px 6px" }}>{children}</code>
  );
}

/* Splits text on `backtick` spans into plain strings and InlineCode nodes,
 * then runs the glossary pass over each plain span. Keeps the two markups
 * from fighting over the same word (a glossary term inside backticks stays
 * code, never a tooltip). */
function renderWithGlossary(text: string, glossary: GlossaryEntry[] | undefined, seen: Set<string>, keyPrefix: string): ReactNode {
  const codePattern = /`([^`]+)`/g;
  const pieces: ReactNode[] = [];
  let last = 0;
  let cm: RegExpExecArray | null;
  let hasCode = false;
  while ((cm = codePattern.exec(text)) !== null) {
    hasCode = true;
    if (cm.index > last) pieces.push(renderGlossaryOnly(text.slice(last, cm.index), glossary, seen, `${keyPrefix}-${last}`));
    pieces.push(<InlineCode key={`${keyPrefix}-code-${cm.index}`}>{cm[1]}</InlineCode>);
    last = cm.index + cm[0].length;
  }
  if (!hasCode) return renderGlossaryOnly(text, glossary, seen, keyPrefix);
  if (last < text.length) pieces.push(renderGlossaryOnly(text.slice(last), glossary, seen, `${keyPrefix}-${last}`));
  return pieces;
}

/* Wraps the first unseen occurrence of each glossary term (across the
 * shared `seen` set, so a term lights up once per card, not per line). */
function renderGlossaryOnly(text: string, glossary: GlossaryEntry[] | undefined, seen: Set<string>, keyPrefix: string): ReactNode {
  if (!glossary || glossary.length === 0) return text;
  const sorted = [...glossary].sort((a, b) => b.term.length - a.term.length);
  const pattern = new RegExp(`\\b(${sorted.map((g) => escapeRegExp(g.term)).join("|")})\\b`, "gi");
  const out: ReactNode[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = pattern.exec(text)) !== null) {
    const matched = m[0];
    const key = matched.toLowerCase();
    const entry = sorted.find((g) => g.term.toLowerCase() === key);
    if (!entry || seen.has(key)) continue;
    seen.add(key);
    if (m.index > last) out.push(text.slice(last, m.index));
    out.push(<GlossaryTerm key={`${keyPrefix}-${m.index}`} term={matched} definition={entry.definition} />);
    last = m.index + matched.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out.length ? out : text;
}

/* When a lesson runs as one topic inside a week, the player takes a few
 * extra props: a topic counter for the header, and callbacks to finish
 * the topic (advance the week) or jump back to the week overview. */
export default function LessonPlayer({ lesson, topicIndex, topicCount, onComplete, onExit, initial, onSave, resumed, contents, onOpenTopic, tourAccount, saved }: {
  lesson: LessonManifest;
  topicIndex?: number; // 0-based position within the week
  topicCount?: number; // total topics in the week
  weekTitle?: string;
  onComplete?: () => void; // finished this topic; advance the week
  onExit?: () => void; // jump back to the week overview
  /** Where this topic was left, read once when the player mounts. */
  initial?: TopicSave | null;
  /** Called with the topic's place and answers after every change. */
  onSave?: (cp: TopicSave) => void;
  /** Opened by "Carry on where you left off": bring the exact question into view. */
  resumed?: boolean;
  /** Every topic of the module, for the contents list. */
  contents?: ContentsTopic[];
  /** Open another topic of the module from the contents list. */
  onOpenTopic?: (i: number) => void;
  /** The signed-in account's tag, for remembering the first-visit tour on this device. */
  tourAccount?: string | null;
  /** The learner's saved topics (useSavedTopics), for the Save star on this topic and in the contents. */
  saved?: SavedTopicsState;
}) {
  const embedded = typeof topicIndex === "number" && typeof topicCount === "number";
  const [sheetOpen, setSheetOpen] = useState(false);
  const contentsBtn = useRef<HTMLButtonElement | null>(null);
  const nQ = lesson.check.quiz.length;
  const [phase, setPhase] = useState<LessonPhase>(() => initial?.phase ?? "intro");
  const [learnIdx, setLearnIdx] = useState(() => Math.min(Math.max(0, initial?.learnIdx ?? 0), Math.max(0, lesson.learn.length - 1)));
  const [didTry, setDidTry] = useState(() => !!initial?.didTry);
  /* The Try activity's score (when the lab measures one) and a remount counter
   * so "Redo the task" gives a fresh attempt. The score is saved; the lab's
   * own inner state is not, so a lab left part-way starts from its beginning. */
  const [tryScore, setTryScore] = useState<TryScore | null>(() => initial?.tryScore ?? null);
  const [tryAttempt, setTryAttempt] = useState(0);
  const [explainDraft, setExplainDraft] = useState(() => initial?.explainDraft ?? "");
  const [quizAnswers, setQuizAnswers] = useState<(number | null)[]>(() =>
    Array.isArray(initial?.quizAnswers) && initial.quizAnswers.length === nQ ? initial.quizAnswers : lesson.check.quiz.map(() => null));
  /* Wrong option indices the learner has tried, per question (rich reveal
   * mode). A question stays open until the correct option is picked. */
  const [quizWrong, setQuizWrong] = useState<number[][]>(() =>
    Array.isArray(initial?.quizWrong) && initial.quizWrong.length === nQ ? initial.quizWrong.map((w) => (Array.isArray(w) ? w : [])) : lesson.check.quiz.map(() => []));
  /* The AI tutor conversation on the Check screen. */
  const [chat, setChat] = useState<TutorMsg[]>(() => (Array.isArray(initial?.chat) ? initial.chat : []));

  /* Report the place on every change, in the same moment as the click or
   * keystroke (a layout effect), so a tab closed straight after still has it.
   * A finished topic is reported as just { phase: "done" }: its answers are
   * not needed again. */
  const onSaveRef = useRef(onSave);
  useLayoutEffect(() => { onSaveRef.current = onSave; }, [onSave]);
  useLayoutEffect(() => {
    const cp: TopicSave = phase === "done"
      ? { phase }
      : { phase, learnIdx, didTry, tryScore, explainDraft, quizAnswers, quizWrong, chat: chat.length ? chat : undefined };
    onSaveRef.current?.(cp);
  }, [phase, learnIdx, didTry, tryScore, explainDraft, quizAnswers, quizWrong, chat]);

  /* Open every phase at the top. Moving between intro/learn/see/try/check is a
   * state change, not a route change, so the window keeps its old scroll and a
   * new phase would otherwise open part-way down the page. Reset to the top
   * whenever the phase (or the Learn card) changes. */
  useEffect(() => { window.scrollTo(0, 0); }, [phase, learnIdx]);

  /* Carrying on into Check: the explain box and every quick check are one
   * screen, so bring the exact question they were on into view (the first one
   * not yet answered), after the module's own scroll-to-top has run. */
  const [resumeAt] = useState(() => (resumed && initial?.phase === "check" ? initial.quizAnswers ?? [] : null));
  useEffect(() => {
    if (!resumeAt || !resumeAt.some((a) => a !== null)) return;
    const first = resumeAt.findIndex((a) => a === null);
    const t = window.setTimeout(() => {
      const el = document.querySelector(first >= 0 ? `[data-pro-q="${first}"]` : "[data-pro-finish]");
      if (el) el.scrollIntoView({ block: "center" });
    }, 80);
    return () => window.clearTimeout(t);
  }, [resumeAt]);

  const onDidTry = useCallback((score?: TryScore) => { setDidTry(true); if (score) setTryScore(score); }, []);
  const redoTry = useCallback(() => { setDidTry(false); setTryScore(null); setTryAttempt((n) => n + 1); }, []);
  const Lab = lesson.lab.component;
  const heroCase = lesson.cases[0];

  const quizDone = useMemo(() => quizAnswers.every((a) => a !== null), [quizAnswers]);
  /* "Explain it back" is a retrieval-practice step, so a lesson is not finished
   * until the learner has written their own explanation (not just answered the
   * quiz below it). A short minimum keeps out "ok"/"done" while never blocking
   * a genuine short answer. */
  const EXPLAIN_MIN = 20;
  /* Must be a genuine paragraph in their own words: long enough, and not just
   * the bulleted model answer pasted back (which the tutor also refuses). */
  const explainIsParagraph = !looksBulleted(explainDraft);
  const explainWritten = explainDraft.trim().length >= EXPLAIN_MIN && explainIsParagraph;
  const canFinish = quizDone && explainWritten;
  /* Per-question display order of the options (see seededOrder above). */
  const quizOrder = useMemo(
    () => lesson.check.quiz.map((q, qi) => seededOrder(q.options.length, hashStr(`${lesson.id}:${qi}`))),
    [lesson.id, lesson.check.quiz],
  );
  const inLesson = phase !== "intro" && phase !== "done";
  const tour = useFirstVisitTour("topic", tourAccount ?? null, phase === "learn" && !sheetOpen);
  /* The desktop contents panel folds away to a slim button, and the open
   * topic's stages fold under its row. The tour always shows both, since
   * it points at them. */
  const railFolded = useSyncExternalStore(railSubscribe, railHidden, () => false) && !tour.open;
  const [stagesShut, setStagesShut] = useState(false);
  const stagesOpen = !stagesShut || tour.open;
  /* Notes are kept per MODULE, so they build up across its five topics. The
   * topic id is like "m1t3" (or "w1t3" for module 3); strip the topic suffix. */
  const notebookKey = lesson.id.replace(/t\d+$/, "");
  /* Which module this topic belongs to, for the in-lesson "Test me" button.
   * null for the Code Lab module (no quiz), which hides the button. */
  const moduleN = useMemo(() => moduleOfTopic(lesson.id), [lesson.id]);

  /* The teaching material for this topic, compiled for the AI tutor so it
     answers from the lesson rather than the open web. Bounded to stay
     within the tutor route's input limit. */
  const tutorTeaching = useMemo(() => {
    const parts: string[] = lesson.learn.map((c) => {
      const bits = [`${c.heading}`, c.body.join(" ")];
      if (c.examples?.length) bits.push(`Examples: ${c.examples.join("; ")}`);
      if (c.analogy) bits.push(`Analogy: ${c.analogy.plain} (the real term is ${c.analogy.realTerm}).`);
      return bits.join("\n");
    });
    if (lesson.glossary?.length) parts.push(`Key terms: ${lesson.glossary.map((g) => `${g.term} = ${g.definition}`).join("; ")}`);
    parts.push(`The question the learner is answering: ${lesson.check.explain.prompt}`);
    parts.push(`A strong answer looks like: ${lesson.check.explain.modelAnswer}`);
    return parts.join("\n\n").slice(0, 9900);
  }, [lesson]);

  /* "Ask the tutor" on the Learn, See and Try screens: the same tutor, given
     this topic's teaching without the explain-back model answer, and where
     in the topic the learner is. (Check has the tutor under Explain it back.) */
  const askTeaching = useMemo(() => topicTeaching(lesson), [lesson]);
  const askStage = askTutorStage(lesson, phase, learnIdx);

  const btn = (label: string, onClick: () => void, opts?: { disabled?: boolean; ghost?: boolean }) => (
    <button onClick={onClick} disabled={opts?.disabled}
      style={{
        fontFamily: T.display, fontSize: 14, fontWeight: 700, letterSpacing: "0.03em",
        padding: "12px 24px", borderRadius: 10, cursor: opts?.disabled ? "not-allowed" : "pointer",
        color: opts?.ghost ? T.muted : "#fff",
        background: opts?.ghost ? "transparent" : `linear-gradient(135deg, ${T.primary}, ${T.cyan})`,
        border: opts?.ghost ? `1px solid ${T.edge}` : "none",
        opacity: opts?.disabled ? 0.5 : 1,
      }}>
      {label}
    </button>
  );

  /* The module's contents: the desktop rail, and the phone's sheet, which
   * closes once the learner has picked somewhere. */
  const contentsList = (headingId: string, after?: () => void) => (
    <ContentsList
      topics={contents ?? [{ title: lesson.title, done: false, started: true }]}
      current={topicIndex ?? 0}
      phase={phase}
      learnIdx={learnIdx}
      ideas={lesson.learn.map((c) => c.heading)}
      onGo={(p) => { setPhase(p); after?.(); }}
      onIdea={(k) => { setPhase("learn"); setLearnIdx(k); after?.(); }}
      onTopic={onOpenTopic ? (i) => { after?.(); onOpenTopic(i); } : undefined}
      headingId={headingId}
      save={saved}
      stagesOpen={stagesOpen}
      onToggleStages={() => setStagesShut(stagesOpen)}
    />
  );

  return (
    <div className="pro-learn" style={{ minHeight: "100vh", color: T.body, fontFamily: T.sans }}>
      <style>{`
        .pro-learn {
          background:
            radial-gradient(1100px 560px at 50% -8%, rgba(139,109,255,0.13), transparent 60%),
            radial-gradient(820px 460px at 90% 2%, rgba(53,214,240,0.08), transparent 55%),
            ${T.bg};
        }
        .pro-learn :focus-visible { outline: 2px solid ${T.cyan}; outline-offset: 2px; }
        .pro-learn ::selection { background: ${T.primary}; color: #fff; }
        .pro-learn textarea::placeholder, .pro-learn input::placeholder { color: ${T.muted}; }
        .pro-learn p { margin: 0 0 14px; }
        .pro-learn .quiz-opt:not([disabled]):hover { border-color: ${T.primary}; background: ${T.primarySoft}; }
        .pro-shell { display: flex; justify-content: center; gap: 34px; max-width: 760px; margin: 0 auto; padding: 20px 24px 90px; }
        .pro-shell.with-rail { max-width: 1040px; }
        .pro-shell--intro { max-width: 900px; }
        .pro-shell--intro .pro-main { max-width: 900px; }
        .pro-rail { display: none; }
        .pro-main { flex: 1 1 auto; min-width: 0; max-width: 720px; }
        .pro-topbar { display: flex; align-items: center; gap: 8px; }
        @media (min-width: 940px) {
          .pro-rail { display: block; width: 244px; flex-shrink: 0; }
          .pro-topbar { display: none; }
          .pro-shell.with-rail.rail-folded { max-width: 870px; }
          .rail-folded .pro-rail { width: 44px; }
        }
        /* the header's own links: Course home, at every width and stage */
        .pro-head-actions { display: flex; align-items: center; gap: 6px; margin-left: auto; }
        .pro-head-btn, .pro-home { display: inline-flex; align-items: center; gap: 7px; font-family: ${T.mono}; font-size: 11px; font-weight: 600; letter-spacing: 0.06em; color: ${T.muted}; background: transparent; border: 1px solid ${T.edge}; border-radius: 8px; padding: 6px 10px; cursor: pointer; text-decoration: none; white-space: nowrap; }
        .pro-head-btn:hover, .pro-home:hover { color: ${T.ink}; border-color: ${T.primary}; }
        @media (max-width: 559px) { .pro-home-word { display: none; } .pro-home, .pro-head-btn { padding: 6px 8px; gap: 5px; } }
        .pro-topbar { flex-basis: 100%; flex-wrap: wrap; gap: 6px 10px; }

        /* ---- the module's contents: rail (desktop) and sheet (phone) ---- */
        @media (min-width: 940px) { .pro-contents-btn { display: none !important; } }
        .pro-toc-h { font-family: ${T.mono}; font-size: 10px; line-height: 14px; font-weight: 700; letter-spacing: 0.2em; text-transform: uppercase; color: ${T.faint}; margin: 0 0 12px; }
        /* the desktop panel scrolls without a visible scrollbar; a soft fade
           at the bottom edge shows there is more below */
        .pro-rail-scroll { position: sticky; top: 22px; max-height: calc(100vh - 44px); overflow-y: auto; overscroll-behavior: contain; scrollbar-width: none; padding-bottom: 28px; box-sizing: border-box; -webkit-mask-image: linear-gradient(to bottom, #000 calc(100% - 28px), transparent); mask-image: linear-gradient(to bottom, #000 calc(100% - 28px), transparent); }
        .pro-rail-scroll::-webkit-scrollbar { display: none; }
        .pro-rail-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin: 0 0 12px; }
        .pro-rail-head .pro-toc-h { margin: 0; }
        .pro-rail-fold, .pro-rail-open { display: inline-flex; align-items: center; gap: 5px; font-family: ${T.mono}; font-size: 10.5px; font-weight: 600; letter-spacing: 0.08em; color: ${T.muted}; background: transparent; border: 1px solid ${T.edge}; border-radius: 7px; padding: 3px 8px 3px 6px; cursor: pointer; }
        .pro-rail-fold:hover, .pro-rail-open:hover { color: ${T.ink}; border-color: ${T.primary}; }
        .pro-rail-open { position: sticky; top: 22px; flex-direction: column; gap: 10px; width: 40px; padding: 12px 0; justify-content: center; }
        .pro-rail-open-word { writing-mode: vertical-rl; letter-spacing: 0.2em; text-transform: uppercase; font-size: 10px; font-weight: 700; }
        .pro-toc ol { list-style: none; margin: 0; padding: 0; }
        .pro-toc-topics { display: flex; flex-direction: column; gap: 2px; }
        .pro-toc-row { display: flex; align-items: center; gap: 10px; width: 100%; text-align: left; background: transparent; border: none; border-radius: 8px; padding: 6px; margin: 0 -6px; font: inherit; color: ${T.body}; cursor: pointer; }
        button.pro-toc-row:hover { background: ${T.panelSoft}; }
        .pro-toc-row[data-dim] { cursor: default; }
        .pro-toc-chev { flex-shrink: 0; margin-left: auto; color: ${T.faint}; transform: rotate(-90deg); transition: transform 160ms ease; }
        .pro-toc-chev[data-open] { transform: none; }
        button.pro-toc-row:hover .pro-toc-chev { color: ${T.ink}; }
        @media (prefers-reduced-motion: reduce) { .pro-toc-chev { transition: none; } }
        .pro-toc-t { font-family: ${T.display}; font-size: 13.5px; font-weight: 700; line-height: 18px; color: ${T.ink}; }
        .pro-toc-row:not([data-open]) .pro-toc-t { font-weight: 600; color: ${T.body}; }
        .pro-toc-n { font-family: ${T.mono}; font-size: 11px; color: ${T.faint}; margin-right: 7px; }
        .pro-toc-open { padding-bottom: 6px; }
        /* the guide lines run through the middle of the 21px rings above
           them: 10px in, 1px wide (pixels 10 to 11, centre 10.5) */
        .pro-toc-stages { margin: 2px 0 4px 10px !important; padding-left: 12px !important; border-left: 1px solid ${T.edge}; display: flex; flex-direction: column; gap: 1px; }
        .pro-toc-stages[hidden] { display: none; }
        .pro-toc-stage { display: flex; flex-direction: column; flex: 1; min-width: 0; }
        .pro-toc-stage b { font-family: ${T.display}; font-size: 13.5px; line-height: 18px; font-weight: 700; color: ${T.ink}; }
        .pro-toc-stage small { font-size: 11.5px; line-height: 16px; color: ${T.faint}; }
        .pro-toc-row[aria-current="step"] .pro-toc-stage small { color: ${T.cyan}; }
        .pro-toc-row[data-dim] .pro-toc-stage b { color: ${T.faint}; }
        .pro-toc-ideas { margin: 0 0 4px 10px !important; padding-left: 13px !important; border-left: 1px solid ${T.edge}; display: flex; flex-direction: column; gap: 2px; }
        .pro-toc-idea { display: flex; gap: 7px; width: 100%; text-align: left; background: transparent; border: none; padding: 4px 0; font-family: ${T.sans}; font-size: 12.5px; line-height: 18px; color: ${T.muted}; cursor: pointer; }
        button.pro-toc-idea:hover { color: ${T.ink}; }
        .pro-toc-idea[data-now] { color: ${T.cyan}; font-weight: 700; }
        .pro-toc-idea[data-dim] { cursor: default; color: ${T.faint}; }
        .pro-toc-mark { flex-shrink: 0; width: 14px; height: 18px; display: flex; align-items: center; justify-content: center; }
        .pro-toc-mark svg { display: block; }
        .pro-toc-pip { width: 6px; height: 6px; border-radius: 50%; background: currentColor; opacity: 0.7; }
        .pro-toc-sheet { position: fixed; inset: 0; z-index: 70; background: rgba(4,3,10,0.66); display: flex; align-items: flex-end; }
        .pro-toc-panel { width: 100%; max-height: 86vh; overflow-y: auto; scrollbar-width: thin; scrollbar-color: ${T.edge} transparent; box-sizing: border-box; background: ${T.panel}; border-top: 1px solid ${T.edge}; border-radius: 16px 16px 0 0; padding: 16px 20px 28px; box-shadow: 0 -16px 40px rgba(0,0,0,0.5); }
        .pro-toc-sheet-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 10px; }
        .pro-toc-sheet-head .pro-toc-h { margin: 0; }

        /* ---- intro ---- */
        .pro-intro { padding-top: 40px; }
        .pro-eyebrow { display: inline-flex; align-items: center; gap: 9px; font-family: ${T.mono}; font-size: 11px; font-weight: 600; letter-spacing: 0.2em; text-transform: uppercase; color: ${T.primary}; margin-bottom: 16px; }
        .pro-eyebrow-dot { width: 6px; height: 6px; border-radius: 50%; background: ${T.primary}; box-shadow: 0 0 10px ${T.primary}; }
        .pro-h1 { font-family: ${T.display}; font-size: 40px; font-weight: 700; line-height: 1.12; letter-spacing: -0.01em; margin: 0 0 20px; color: ${T.ink}; text-wrap: balance; }

        /* spoken introduction */
        .pro-brief { max-width: 66ch; margin: 0 0 8px; }
        .pro-brief-lead { font-size: 20px; line-height: 1.6; color: ${T.body}; margin: 0 0 18px; }
        .pro-brief-why { border-left: 3px solid ${T.cyan}; background: ${T.cyanSoft}; border-radius: 0 10px 10px 0; padding: 13px 18px; }
        .pro-brief-why-label { font-family: ${T.mono}; font-size: 11px; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; color: ${T.cyan}; margin-bottom: 6px; }
        .pro-brief-why p { font-size: 15.5px; line-height: 1.6; color: ${T.body}; margin: 0; }

        .pro-block { margin: 34px 0 0; }
        .pro-newswrap { max-width: 560px; margin-top: 4px; }

        /* clear section headings */
        .pro-section-label { display: flex; align-items: center; gap: 10px; font-family: ${T.display}; font-size: 18px; font-weight: 800; color: ${T.ink}; margin-bottom: 5px; letter-spacing: -0.01em; }
        .pro-section-num { flex-shrink: 0; width: 24px; height: 24px; border-radius: 7px; background: linear-gradient(135deg, ${T.primary}, ${T.cyan}); color: #fff; font-family: ${T.mono}; font-size: 12.5px; font-weight: 700; display: inline-flex; align-items: center; justify-content: center; }
        .pro-section-note { font-size: 14px; line-height: 1.5; color: ${T.muted}; margin: 0 0 18px; padding-left: 34px; }
        .pro-kicker { font-family: ${T.mono}; font-size: 11px; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; color: ${T.muted}; margin-bottom: 14px; }

        /* horizontal step strip */
        .pro-steps-row { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: 1fr; gap: 12px; }
        @media (min-width: 560px) { .pro-steps-row { grid-template-columns: 1fr 1fr; } }
        @media (min-width: 820px) { .pro-steps-row { grid-template-columns: repeat(4, 1fr); } }
        .pro-stepcard { background: ${T.panel}; border: 1px solid ${T.edge}; border-radius: 12px; padding: 15px 15px 14px; }
        .pro-step-mark { width: 38px; height: 38px; flex-shrink: 0; border-radius: 11px; display: inline-flex; align-items: center; justify-content: center; color: ${T.cyan}; background: ${T.cyanSoft}; border: 1px solid ${T.cyan}44; margin-bottom: 11px; }
        .pro-step-head { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; }
        .pro-step-n { font-family: ${T.mono}; font-size: 11px; font-weight: 700; color: ${T.cyan}; }
        .pro-step-label { font-family: ${T.display}; font-size: 16px; font-weight: 700; color: ${T.ink}; }
        .pro-step-sub { font-size: 12px; color: ${T.muted}; }
        .pro-step-desc { font-size: 13.5px; line-height: 1.5; color: ${T.body}; margin-top: 6px; }
        .pro-facts { display: flex; align-items: center; flex-wrap: wrap; gap: 12px; margin-top: 20px; padding-top: 16px; border-top: 1px solid ${T.edge}; font-size: 13px; color: ${T.muted}; }
        .pro-fact b { color: ${T.ink}; font-weight: 700; }
        .pro-fact-sep { width: 3px; height: 3px; border-radius: 50%; background: ${T.muted}; }

        /* the real case, as a newspaper clipping on white stock */
        .pns { display: block; overflow: hidden; background: #fbfbf6; border: 1px solid rgba(0,0,0,0.14); border-radius: 12px; box-shadow: 0 16px 34px rgba(0,0,0,0.4); }
        .pns-masthead { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 10px 16px; border-bottom: 2px solid #17161d; }
        .pns-kicker { font-family: ${T.mono}; font-size: 10.5px; font-weight: 800; letter-spacing: 0.17em; text-transform: uppercase; color: #b3271b; }
        .pns-dateline { font-family: ${T.mono}; font-size: 11px; font-weight: 600; color: #6c6b74; }
        .pns-lead { display: flex; gap: 14px; align-items: flex-start; padding: 15px 16px 9px; }
        .pns-subject { font-family: ${T.mono}; font-size: 11px; font-weight: 800; letter-spacing: 0.05em; text-transform: uppercase; margin-bottom: 5px; }
        .pns-headline { font-family: Georgia, "Times New Roman", "Noto Serif", serif; font-size: 22px; font-weight: 700; line-height: 1.18; letter-spacing: -0.01em; color: #16151d; margin: 0; }
        .pns-standfirst { font-size: 14px; line-height: 1.55; color: #44434e; margin: 0; padding: 0 16px 14px; }
        .pns-impact { padding: 11px 16px; background: #f1f0e8; border-top: 1px solid rgba(0,0,0,0.09); border-bottom: 1px solid rgba(0,0,0,0.09); }
        .pns-impact-label { display: block; font-family: ${T.mono}; font-size: 9.5px; font-weight: 800; letter-spacing: 0.16em; text-transform: uppercase; color: #b3271b; margin-bottom: 7px; }
        .pns-stats { display: flex; flex-wrap: wrap; gap: 5px 0; }
        .pns-stat { font-size: 12.5px; font-weight: 700; color: #16151d; line-height: 1.35; padding-right: 13px; margin-right: 13px; position: relative; }
        .pns-stat:not(:last-child)::after { content: ""; position: absolute; right: 0; top: 15%; height: 70%; width: 1px; background: rgba(0,0,0,0.18); }
        .pns-source { display: flex; align-items: center; gap: 9px; padding: 10px 16px; background: #efeee6; }
        .pns-outlet { font-family: ${T.display}; font-weight: 800; font-size: 12.5px; color: #16151d; white-space: nowrap; }
        .pns-cite { flex: 1; min-width: 0; font-size: 11.5px; font-style: italic; color: #55545f; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

        .pro-why { max-width: 66ch; font-size: 15px; line-height: 1.6; color: ${T.body}; margin: 4px 0 28px; }
        .pro-why-label { display: block; font-family: ${T.mono}; font-size: 10.5px; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; color: ${T.cyan}; margin-bottom: 6px; }
        .pro-cta-row { display: flex; align-items: center; gap: 18px; flex-wrap: wrap; margin-top: 40px; padding-top: 28px; border-top: 1px solid ${T.edge}; }
        .pro-cta { display: inline-flex; align-items: center; gap: 10px; font-family: ${T.display}; font-size: 16px; font-weight: 700; letter-spacing: 0.01em; color: #fff; background: linear-gradient(135deg, ${T.primary}, ${T.cyan}); border: none; border-radius: 12px; padding: 15px 28px; cursor: pointer; box-shadow: 0 8px 26px rgba(139,109,255,0.34); transition: transform 160ms ease, box-shadow 160ms ease; }
        .pro-cta:hover { transform: translateY(-1px); box-shadow: 0 12px 32px rgba(139,109,255,0.44); }
        .pro-cta svg { transition: transform 160ms ease; }
        .pro-cta:hover svg { transform: translateX(3px); }
        .pro-cta-note { font-size: 13px; color: ${T.faint}; max-width: 34ch; line-height: 1.45; }
        @media (prefers-reduced-motion: reduce) { .pro-cta, .pro-cta svg { transition: none; } .pro-cta:hover { transform: none; } .pro-cta:hover svg { transform: none; } }
        @media (max-width: 520px) { .pro-h1 { font-size: 31px; } .pro-intro { padding-top: 24px; } }
      `}</style>

      <div className={`pro-shell${inLesson ? ` with-rail${railFolded ? " rail-folded" : ""}` : phase === "intro" ? " pro-shell--intro" : ""}`}>
        {inLesson && (
          <aside className="pro-rail">
            {railFolded ? (
              <button type="button" className="pro-rail-open" aria-expanded={false} aria-controls="pro-rail-panel" onClick={() => setRailHidden(false)}>
                <ListIcon /><span className="pro-rail-open-word">Contents</span>
              </button>
            ) : (
              <div className="pro-rail-scroll" id="pro-rail-panel">
                <div className="pro-rail-head">
                  <h2 id="pro-toc-rail-h" className="pro-toc-h">Contents</h2>
                  <button type="button" className="pro-rail-fold" aria-expanded={true} aria-controls="pro-rail-panel" onClick={() => setRailHidden(true)}>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M15 6l-6 6 6 6" /></svg>Hide
                  </button>
                </div>
                {contentsList("pro-toc-rail-h")}
              </div>
            )}
          </aside>
        )}
        {sheetOpen && (
          <ContentsSheet onClose={() => setSheetOpen(false)} returnFocus={contentsBtn}>
            {contentsList("pro-toc-sheet-h", () => setSheetOpen(false))}
          </ContentsSheet>
        )}

        <div className="pro-main">
          {/* header */}
          <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "6px 0 18px", borderBottom: `1px solid ${T.edge}`, flexWrap: "wrap" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", minWidth: 0 }}>
              {embedded && onExit ? (
                <button onClick={onExit} style={{ display: "inline-flex", alignItems: "center", gap: 7, background: "transparent", border: "none", padding: 0, cursor: "pointer", fontFamily: T.mono, fontSize: 11, fontWeight: 600, letterSpacing: "0.08em", color: T.muted }}>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
                  {lesson.weekLabel}
                </button>
              ) : (
                <>
                  <span style={{ fontFamily: T.display, fontWeight: 700, fontSize: 16, letterSpacing: "0.07em", color: T.ink }}>CYBER PRO</span>
                  <span style={{ fontFamily: T.mono, fontSize: 11, color: T.muted }}>
                    {lesson.weekLabel}
                    {lesson.title ? (<>{": "}<span style={{ color: T.ink }}>{lesson.title}</span></>) : null}
                  </span>
                </>
              )}
              {embedded && (
                <span style={{ fontFamily: T.mono, fontSize: 11, fontWeight: 700, color: T.cyan, background: T.cyanSoft, border: `1px solid ${T.cyan}44`, borderRadius: 6, padding: "2px 9px" }}>Topic {(topicIndex as number) + 1} / {topicCount}</span>
              )}
            </div>
            <div className="pro-head-actions">
              {askStage && <AskTutor key={lesson.id} lesson={{ title: lesson.title, teaching: askTeaching }} stage={askStage} />}
              {saved && saved.ids !== null && isSaveableTopicId(lesson.id) && (
                <SaveTopicButton saved={saved.isSaved(lesson.id)} onToggle={() => saved.toggle(lesson.id)} />
              )}
              {inLesson && (
                <button ref={contentsBtn} type="button" className="pro-head-btn pro-contents-btn" aria-haspopup="dialog" aria-expanded={sheetOpen} onClick={() => setSheetOpen(true)}>
                  <ListIcon />Contents
                </button>
              )}
              <ReportProblem
                course="pro"
                look="pro"
                buttonClass="pro-head-btn"
                accent={T.primary}
                place={() => `${lesson.weekLabel}${embedded ? `, topic ${(topicIndex as number) + 1} of ${topicCount}` : ""}${lesson.title ? ` (${lesson.title})` : ""}, ${phase}${phase === "learn" ? ` ${learnIdx + 1} of ${lesson.learn.length}` : ""}`}
              />
              {/* a full page load: the place is already saved on every change
                  (onSave runs in a layout effect), and the shared save sends it
                  once more as the page hides */}
              <a href="/pro/course" className="pro-home" aria-label="Course home">
                <HomeIcon /><span className="pro-home-word" aria-hidden>Course home</span>
              </a>
            </div>
            {inLesson && (
              <div className="pro-topbar">
                {/* the stages in their two kinds: [Theory] LEARN · SEE  [Interactive] TRY · CHECK */}
                {(["theory", "interactive"] as const).map((kind) => (
                  <span key={kind} style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                    <KindChip kind={kind} compact />
                    {STAGES.filter((s) => STAGE_KIND[s.key] === kind).map((s, j) => {
                      const i = STAGE_ORDER.indexOf(s.key);
                      const idx = STAGE_ORDER.indexOf(phase as (typeof STAGE_ORDER)[number]);
                      return (
                        <span key={s.key} style={{ marginRight: j === 0 ? 8 : 0, fontFamily: T.mono, fontSize: 10, fontWeight: 600, letterSpacing: "0.06em", color: i === idx ? T.cyan : i < idx ? T.green : T.faint }}>
                          {s.label.toUpperCase()}
                        </span>
                      );
                    })}
                  </span>
                ))}
              </div>
            )}
          </header>
          <div role="status" aria-live="polite">{saved?.message && <p className="pro-save-msg">{saved.message}</p>}</div>

          {/* INTRO */}
          {phase === "intro" && (
            <main className="pro-intro">
              <div className="pro-eyebrow"><span className="pro-eyebrow-dot" />{lesson.act}</div>
              <h1 className="pro-h1">{lesson.title}</h1>

              {/* spoken introduction: talk directly to the learner */}
              <div className="pro-brief">
                <p className="pro-brief-lead">{lesson.brief ?? lesson.promise}</p>
                <div className="pro-brief-why">
                  <div className="pro-brief-why-label">Why this matters</div>
                  <p>{lesson.role}</p>
                </div>
              </div>

              {/* how you'll learn it: full-width horizontal step strip */}
              <section className="pro-block">
                <div className="pro-section-label"><span className="pro-section-num">1</span>How you&apos;ll learn it</div>
                <p className="pro-section-note">Every lesson follows the same four steps, so you always know where you are.</p>
                <ol className="pro-steps-row">
                  {STAGES.map((s, i) => (
                    <li key={s.key} className="pro-stepcard">
                      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8 }}>
                        <span className="pro-step-mark"><StageIcon kind={s.key} /></span>
                        <KindChip kind={STAGE_KIND[s.key]} />
                      </div>
                      <div className="pro-step-head">
                        <span className="pro-step-n">{i + 1}</span>
                        <span className="pro-step-label">{s.label}</span>
                        <span className="pro-step-sub">{s.sub}</span>
                      </div>
                      <div className="pro-step-desc">{s.desc}</div>
                    </li>
                  ))}
                </ol>
                <div className="pro-facts">
                  <span className="pro-fact"><b>~{lesson.minutes} min</b> this lesson</span>
                  <span className="pro-fact-sep" />
                  <span className="pro-fact"><b>4 steps</b></span>
                  <span className="pro-fact-sep" />
                  <span className="pro-fact"><b>nothing to install</b></span>
                </div>
              </section>

              {/* the real case, as a newspaper clipping */}
              {heroCase && (
                <section className="pro-block">
                  <div className="pro-section-label"><span className="pro-section-num">2</span>The real case you&apos;ll dig into</div>
                  <p className="pro-section-note">A true story that shows why this matters, not a made-up example.</p>
                  <div className="pro-newswrap"><NewsStory c={heroCase} /></div>
                </section>
              )}

              <div className="pro-cta-row">
                <button className="pro-cta" onClick={() => setPhase("learn")}>
                  Start the lesson
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                </button>
                <span className="pro-cta-note">We start with the idea, in plain English. Your place is saved, so you can stop and pick up any time.</span>
              </div>
            </main>
          )}

          {/* LEARN */}
          {phase === "learn" && (() => {
            const card = lesson.learn[learnIdx];
            const last = learnIdx === lesson.learn.length - 1;
            const seen = new Set<string>(); // glossary terms light up once per card
            return (
              <main style={{ marginTop: 26 }}>
                <div style={{ fontFamily: T.mono, fontSize: 11, color: T.muted, marginBottom: 10 }}>Idea {learnIdx + 1} of {lesson.learn.length}</div>
                <h2 style={{ fontFamily: T.display, fontSize: 25, fontWeight: 700, lineHeight: 1.25, margin: "0 0 16px", color: T.ink }}>{card.heading}</h2>
                {card.body.map((p, i) => <p key={i} style={{ fontSize: 16.5, lineHeight: 1.75, color: T.body, maxWidth: "62ch" }}>{renderWithGlossary(p, lesson.glossary, seen, `l${learnIdx}b${i}`)}</p>)}
                {card.terminal && <TerminalBlock session={card.terminal} />}
                {card.code && <CodeBlock sample={card.code} />}
                {card.examples && card.examples.length > 0 && (
                  <div style={{ margin: "6px 0 6px", maxWidth: "62ch", display: "flex", flexDirection: "column", gap: 9 }}>
                    <div style={{ fontFamily: T.mono, fontSize: 12, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: T.cyan }}>A few examples</div>
                    {card.examples.map((ex, i) => (
                      <div key={i} style={{ display: "flex", gap: 10, fontSize: 15, color: T.body, lineHeight: 1.55 }}>
                        <span aria-hidden style={{ color: T.cyan, flexShrink: 0, fontWeight: 700 }}>&rsaquo;</span>
                        <span>{renderWithGlossary(ex, lesson.glossary, seen, `l${learnIdx}e${i}`)}</span>
                      </div>
                    ))}
                  </div>
                )}
                {card.analogy && (
                  <div style={{ background: T.panel, border: `1px solid ${T.edge}`, borderLeft: `3px solid ${T.primary}`, borderRadius: "0 10px 10px 0", padding: "15px 18px", margin: "18px 0", maxWidth: "62ch" }}>
                    <div style={{ fontFamily: T.mono, fontSize: 10.5, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: T.cyan, marginBottom: 8 }}>In plain terms</div>
                    <div style={{ fontSize: 16, color: T.ink, lineHeight: 1.6 }}>{card.analogy.plain}</div>
                    <div style={{ fontSize: 13.5, color: T.muted, marginTop: 10 }}>The real term is <b style={{ color: T.ink, fontFamily: T.mono, fontSize: 13 }}>{card.analogy.realTerm}</b>.</div>
                  </div>
                )}
                {card.diagram && (
                  <div style={{ background: T.bgRaise, border: `1px solid ${T.edge}`, borderRadius: 12, padding: "18px 20px", margin: "18px 0", maxWidth: "62ch" }}>
                    <Diagram kind={card.diagram} />
                  </div>
                )}
                {card.visual && <InlineVisual spec={card.visual} />}
                <div style={{ display: "flex", gap: 12, marginTop: 26 }}>
                  {learnIdx > 0 && btn("Back", () => setLearnIdx((i) => i - 1), { ghost: true })}
                  {last ? btn("See it happen for real", () => setPhase("see")) : btn("Next idea", () => setLearnIdx((i) => i + 1))}
                </div>
              </main>
            );
          })()}

          {/* SEE */}
          {phase === "see" && (
            <main style={{ marginTop: 26 }}>
              <div style={{ fontFamily: T.mono, fontSize: 11, letterSpacing: "0.2em", textTransform: "uppercase", color: T.cyan, marginBottom: 8 }}>Real cases, real record</div>
              <h2 style={{ fontFamily: T.display, fontSize: 25, fontWeight: 700, margin: "0 0 8px", color: T.ink }}>{lesson.seeHeading ?? "The real record"}</h2>
              <p style={{ fontSize: 15, color: T.muted, maxWidth: "60ch", marginBottom: 22 }}>Everything below is the documented public record. As you read, ask the question we will ask of every breach in this course: which basic measure would have stopped it?</p>
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                {lesson.cases.map((c, i) => (
                  <article key={i} style={{ background: T.panel, border: `1px solid ${T.edge}`, borderRadius: 12, padding: "20px 22px" }}>
                    <div style={{ display: "flex", gap: 14, alignItems: "flex-start", marginBottom: 12 }}>
                      <CompanyLogo org={c.org} color={c.brandColor} size={46} />
                      <div style={{ minWidth: 0 }}>
                        <div style={{ display: "flex", alignItems: "baseline", gap: 9, flexWrap: "wrap" }}>
                          <span style={{ fontFamily: T.display, fontWeight: 800, fontSize: 18, color: brandFor(c.org, c.brandColor).color }}>{brandFor(c.org, c.brandColor).name}</span>
                          <span style={{ fontFamily: T.mono, fontSize: 12, color: T.muted }}>{c.year}</span>
                        </div>
                        <div style={{ fontSize: 15, fontWeight: 700, color: T.cyan, marginTop: 4 }}>{c.headline}</div>
                      </div>
                    </div>
                    <p style={{ fontSize: 15, lineHeight: 1.65, color: T.body }}>{c.whatHappened}</p>
                    <div style={{ background: T.redSoft, borderRadius: 8, padding: "10px 14px", margin: "6px 0 12px" }}>
                      <div style={{ fontFamily: T.mono, fontSize: 10, letterSpacing: "0.14em", color: T.red, marginBottom: 4 }}>THE MISSED MEASURE</div>
                      <div style={{ fontSize: 14.5, color: T.ink, lineHeight: 1.55 }}>{c.theMissedMeasure}</div>
                    </div>
                    <p style={{ fontSize: 15, lineHeight: 1.65, color: T.body }}><b style={{ color: T.ink }}>What it cost:</b> {c.theCost}</p>
                    {c.news && <div style={{ marginTop: 12 }}><NewsCard news={c.news} /></div>}
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
                      <ControlTag control={c.control} />
                      <span style={{ fontSize: 11, color: T.faint, fontStyle: "italic" }}>{c.source}</span>
                    </div>
                  </article>
                ))}
              </div>
              <div style={{ display: "flex", gap: 12, marginTop: 26 }}>
                {btn("Back", () => setPhase("learn"), { ghost: true })}
                {btn("Now try it yourself", () => setPhase("try"))}
              </div>
            </main>
          )}

          {/* TRY */}
          {phase === "try" && (
            <main style={{ marginTop: 26 }}>
              <div style={{ fontFamily: T.mono, fontSize: 11, letterSpacing: "0.2em", textTransform: "uppercase", color: T.green, marginBottom: 8 }}>Your turn, hands on</div>
              <h2 style={{ fontFamily: T.display, fontSize: 25, fontWeight: 700, margin: "0 0 8px", color: T.ink }}>{lesson.lab.title}</h2>
              <p style={{ fontSize: 15, color: T.muted, maxWidth: "60ch", marginBottom: 18 }}>{lesson.lab.intro ?? "This runs entirely in your own browser. Nothing you do here is sent anywhere."}</p>

              {/* prominent, numbered instructions — written for a total beginner */}
              <div style={{ background: T.panel, border: `1px solid ${T.cyan}44`, borderRadius: 12, padding: "16px 20px", marginBottom: 18 }}>
                <div style={{ fontFamily: T.mono, fontSize: 10.5, fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase", color: T.cyan, marginBottom: 12 }}>Follow these steps</div>
                <ol style={{ margin: 0, padding: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: 11 }}>
                  {lesson.lab.prompts.map((p, i) => (
                    <li key={i} style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                      <span style={{ flexShrink: 0, width: 22, height: 22, borderRadius: "50%", background: T.cyanSoft, border: `1px solid ${T.cyan}66`, color: T.cyan, fontFamily: T.mono, fontSize: 12, fontWeight: 700, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>{i + 1}</span>
                      <span style={{ fontSize: 15, color: T.body, lineHeight: 1.55, paddingTop: 1 }}>{p}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div style={{ background: T.bgRaise, border: `1px solid ${T.edge}`, borderRadius: 12, padding: "20px 22px" }}>
                <Lab key={tryAttempt} onDidTry={onDidTry} />
              </div>

              <div style={{ marginTop: 26 }}>
                {!didTry ? (
                  <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                    {btn("I've had a go", () => setPhase("check"), { disabled: true })}
                    <span style={{ fontSize: 13, color: T.muted }}>work through the activity above to continue</span>
                  </div>
                ) : (() => {
                  const pct = tryScore && tryScore.total > 0 ? Math.round((tryScore.correct / tryScore.total) * 100) : null;
                  if (pct !== null && pct < 80) {
                    return (
                      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                        <div style={{ background: T.amberSoft, border: `1px solid ${T.amber}55`, borderRadius: 10, padding: "12px 15px" }}>
                          <div style={{ fontFamily: T.mono, fontSize: 10.5, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: T.amber, marginBottom: 5 }}>You scored {pct}%</div>
                          <div style={{ fontSize: 14.5, color: T.body, lineHeight: 1.55 }}>You got {tryScore!.correct} of {tryScore!.total} right. Aim for 80% or more to be sure it has stuck. Redo the task to try again, or continue if you would rather move on.</div>
                        </div>
                        <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
                          {btn("Redo the task", redoTry)}
                          {btn("Continue anyway", () => setPhase("check"), { ghost: true })}
                        </div>
                      </div>
                    );
                  }
                  return (
                    <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
                      {btn(pct === null ? "I've had a go" : "Continue", () => setPhase("check"))}
                      {pct !== null && <span style={{ fontSize: 13, color: T.green }}>You got {tryScore!.correct} of {tryScore!.total} right.</span>}
                    </div>
                  );
                })()}
              </div>
            </main>
          )}

          {/* CHECK */}
          {phase === "check" && (
            <main style={{ marginTop: 26 }}>
              <div style={{ fontFamily: T.mono, fontSize: 11, letterSpacing: "0.2em", textTransform: "uppercase", color: T.primary, marginBottom: 8 }}>Make it stick</div>
              <h2 style={{ fontFamily: T.display, fontSize: 25, fontWeight: 700, margin: "0 0 18px", color: T.ink }}>Explain it back</h2>
              <div style={{ background: T.panel, border: `1px solid ${T.edge}`, borderRadius: 12, padding: "18px 20px", marginBottom: 24 }}>
                <p style={{ fontSize: 15.5, color: T.body, lineHeight: 1.6 }}>{lesson.check.explain.prompt}</p>
                <p style={{ fontSize: 13.5, color: T.muted, lineHeight: 1.55, margin: "10px 0 10px" }}>Write your answer as a short paragraph in your own words. Bullet points, or the model answer copied back, are not accepted.</p>
                <textarea value={explainDraft} onChange={(e) => setExplainDraft(e.target.value)} rows={4} placeholder="In your own words, as a paragraph..."
                  style={{ width: "100%", boxSizing: "border-box", resize: "vertical", background: T.bgRaise, color: T.ink, border: `1px solid ${T.edge}`, borderRadius: 8, fontFamily: T.sans, fontSize: 15, lineHeight: 1.6, padding: "11px 13px" }} />
                <TutorChat lesson={{ title: lesson.title, teaching: tutorTeaching }} getDraft={() => explainDraft} modelAnswer={lesson.check.explain.modelAnswer} initialMessages={chat} onMessages={setChat} />
              </div>

              <h3 style={{ fontFamily: T.display, fontSize: 18, fontWeight: 700, margin: "0 0 14px", color: T.ink }}>Quick checks</h3>
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                {lesson.check.quiz.map((que, qi) => {
                  const chosen = quizAnswers[qi];
                  const wrongTried = quizWrong[qi] ?? [];
                  /* Rich mode when the question carries a reason per option: the
                   * check then reveals Ops-style with retry. Otherwise the
                   * legacy single-attempt + single `why` behaviour. */
                  const rich = Array.isArray(que.reasons) && que.reasons.length === que.options.length;
                  const solved = chosen !== null;
                  return (
                    <div key={qi} data-pro-q={qi} style={{ background: T.panel, border: `1px solid ${T.edge}`, borderRadius: 12, padding: "16px 18px" }}>
                      <div style={{ fontSize: 15.5, fontWeight: 700, color: T.ink, marginBottom: 12 }}>{que.q}</div>
                      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                        {quizOrder[qi].map((origIdx) => {
                          const isCorrect = origIdx === que.answer;
                          if (!rich) {
                            const answered = solved;
                            const isChosen = chosen === origIdx;
                            let border: string = T.edgeSoft, bg: string = T.panelSoft, fg: string = T.ink;
                            if (answered && isCorrect) { border = T.green; bg = T.greenSoft; fg = T.ink; }
                            else if (answered && isChosen && !isCorrect) { border = T.red; bg = T.redSoft; fg = T.ink; }
                            else if (answered) { fg = T.muted; }
                            return (
                              <button key={origIdx} className="quiz-opt" onClick={() => { if (chosen === null) setQuizAnswers((a) => a.map((v, i) => i === qi ? origIdx : v)); }}
                                disabled={answered}
                                style={{ textAlign: "left", fontFamily: T.sans, fontSize: 15, fontWeight: 600, lineHeight: 1.45, color: fg, background: bg, border: `1px solid ${border}`, borderRadius: 9, padding: "12px 15px", cursor: answered ? "default" : "pointer" }}>
                                {que.options[origIdx]}
                              </button>
                            );
                          }
                          /* Rich reveal + retry. A wrong pick is spent and shows
                           * its own "WHY NOT"; the correct pick solves it and
                           * every option's reason is revealed. */
                          const isWrongPick = wrongTried.includes(origIdx);
                          const spent = solved || isWrongPick;
                          const showReason = solved || isWrongPick;
                          let border: string = T.edgeSoft, bg: string = T.panelSoft, fg: string = T.ink;
                          if (solved && isCorrect) { border = T.green; bg = T.greenSoft; fg = T.ink; }
                          else if (isWrongPick) { border = T.red; bg = T.redSoft; fg = T.ink; }
                          else if (solved) { fg = T.muted; }
                          return (
                            <div key={origIdx} style={{ display: "flex", flexDirection: "column" }}>
                              <button className="quiz-opt" disabled={spent}
                                onClick={() => {
                                  if (spent) return;
                                  if (isCorrect) setQuizAnswers((a) => a.map((v, i) => i === qi ? origIdx : v));
                                  else setQuizWrong((w) => w.map((arr, i) => i === qi ? [...arr, origIdx] : arr));
                                }}
                                style={{ textAlign: "left", fontFamily: T.sans, fontSize: 15, fontWeight: 600, lineHeight: 1.45, color: fg, background: bg, border: `1px solid ${border}`, borderRadius: 9, padding: "12px 15px", cursor: spent ? "default" : "pointer" }}>
                                {que.options[origIdx]}
                              </button>
                              {showReason && que.reasons && (
                                <div style={{ fontSize: 13, lineHeight: 1.5, color: isCorrect ? T.body : T.muted, padding: "7px 4px 2px 16px" }}>
                                  <span style={{ fontFamily: T.mono, fontSize: 9.5, fontWeight: 700, letterSpacing: "0.08em", color: isCorrect ? T.green : T.red, marginRight: 7 }}>{isCorrect ? "WHY THIS WORKS" : "WHY NOT"}</span>
                                  {que.reasons[origIdx]}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                      {!rich && chosen !== null && que.why && (
                        <div style={{ fontSize: 13.5, color: T.muted, marginTop: 10, lineHeight: 1.55 }}>{que.why}</div>
                      )}
                      {rich && !solved && wrongTried.length > 0 && (
                        <div style={{ fontSize: 13, color: T.amber, marginTop: 10, lineHeight: 1.5 }}>Not quite. Read why, then pick another.</div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div data-pro-finish style={{ display: "flex", gap: 12, marginTop: 26, alignItems: "center" }}>
                {btn("Finish the lesson", () => setPhase("done"), { disabled: !canFinish })}
                {!canFinish && <span style={{ fontSize: 13, color: T.muted }}>{explainDraft.trim().length >= EXPLAIN_MIN && !explainIsParagraph ? "write your answer as a paragraph in your own words, not bullet points" : !explainWritten ? "write your answer in “Explain it back” to finish" : "answer the checks to finish"}</span>}
              </div>
            </main>
          )}

          {/* DONE */}
          {phase === "done" && (
            <main style={{ marginTop: 34 }}>
              <div style={{ background: T.greenSoft, border: `1px solid ${T.green}66`, borderRadius: 12, padding: "16px 20px", marginBottom: 22 }}>
                <span style={{ fontFamily: T.mono, fontSize: 11, letterSpacing: "0.18em", color: T.green, fontWeight: 600 }}>{embedded ? `TOPIC ${(topicIndex as number) + 1} OF ${topicCount} COMPLETE` : "LESSON COMPLETE"}</span>
                <div style={{ fontFamily: T.display, fontSize: 22, fontWeight: 700, color: T.ink, marginTop: 6 }}>{headlineText(lesson.wrap.headline ?? "Lesson complete, well done")}</div>
              </div>

              <h3 style={{ fontFamily: T.display, fontSize: 18, fontWeight: 700, margin: "0 0 12px", color: T.ink }}>What you learned</h3>
              <ul style={{ margin: "0 0 24px", paddingLeft: 20, display: "flex", flexDirection: "column", gap: 8 }}>
                {lesson.wrap.takeaways.map((t, i) => <li key={i} style={{ fontSize: 15.5, color: T.body, lineHeight: 1.6 }}>{t}</li>)}
              </ul>

              <div style={{ background: T.panel, border: `1px solid ${T.primary}44`, borderRadius: 12, padding: "18px 20px", marginBottom: 18 }}>
                <div style={{ fontFamily: T.mono, fontSize: 10.5, letterSpacing: "0.16em", textTransform: "uppercase", color: T.primary, marginBottom: 8 }}>Your first real project</div>
                <div style={{ fontFamily: T.display, fontSize: 18, fontWeight: 700, color: T.ink, marginBottom: 8 }}>{lesson.wrap.project.name}</div>
                <p style={{ fontSize: 15, color: T.body, lineHeight: 1.65 }}>{lesson.wrap.project.blurb}</p>
              </div>

              {lesson.wrap.ethicsNote && (
                <div style={{ background: T.amberSoft, border: `1px solid ${T.amber}55`, borderRadius: 12, padding: "16px 20px" }}>
                  <div style={{ fontFamily: T.mono, fontSize: 10.5, letterSpacing: "0.16em", textTransform: "uppercase", color: T.amber, marginBottom: 8 }}>Ground rule, from day one</div>
                  <p style={{ fontSize: 14.5, color: T.body, lineHeight: 1.65 }}>{lesson.wrap.ethicsNote}</p>
                </div>
              )}

              <div style={{ marginTop: 26, display: "flex", gap: 12, flexWrap: "wrap" }}>
                {embedded ? (
                  <>
                    {btn((topicIndex as number) + 1 >= (topicCount as number) ? "Finish the module" : "Next topic", () => onComplete?.())}
                    {btn("Module overview", () => onExit?.(), { ghost: true })}
                  </>
                ) : (
                  <>
                    <a href="/pro/course" style={{ fontFamily: T.display, fontSize: 14, fontWeight: 700, letterSpacing: "0.03em", padding: "12px 24px", borderRadius: 10, color: "#fff", textDecoration: "none", background: `linear-gradient(135deg, ${T.primary}, ${T.cyan})` }}>Back to all modules</a>
                    {btn("Review the lesson", () => { setPhase("intro"); setLearnIdx(0); }, { ghost: true })}
                  </>
                )}
              </div>
            </main>
          )}
        </div>
      </div>

      {inLesson && (
        <LessonNotes
          notebookKey={notebookKey}
          title={lesson.title}
          leftSlot={moduleN !== null ? <LessonTestMe moduleN={moduleN} /> : undefined}
        />
      )}
      {tour.open && <GuidedTour steps={TOPIC_TOUR} label="A quick tour of a topic" onClose={tour.close} />}
    </div>
  );
}
