"use client";

import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { K, CLASS_COLOUR, VERDICT_COLOUR } from "./tokens";
import {
  fill,
  resolveSituation,
  practisesOf,
  resolveTrack,
  TIER_LABEL,
  TRACK_LABEL,
  TOOL_LABEL,
  VERDICT_RANK,
  type AttachedDocument,
  type CallOption,
  type CallsPractise,
  type DataClass,
  type IncomingCall,
  type FirmView,
  type InboxMessage,
  type InboxPractise,
  type LearnCard,
  type LearnScreen,
  type LoopPractise,
  type ModuleManifest,
  type MomentsPractise,
  type OutboxItem,
  type OutboxPractise,
  type PaymentDecision,
  type PaymentsPractise,
  type PhoneAction,
  type PhonePractise,
  type ReportChoice,
  type ReportIncident,
  type ReportsPractise,
  type Phase,
  type Practise,
  type ProveItem,
  type SandboxPractise,
  type ScenePractise,
  type SimRef,
  type SituationAnswer,
  type Tool,
  type Track,
  type TriageAnswer,
  type Verdict,
} from "./types";
import { COURSES } from "./courses";
import { classCounts, localRewrite, realDataCheck, ruleFindings, segments, verdictOf } from "./rules";
import { DEFAULT_COACH, DEFAULT_WHY, VERDICT_LINE, type GradeResult } from "./grading";
import { scriptedReply } from "./scripted";
import { VENDORS, VENDOR_TERMS_INTRO } from "../content/vendors";
import Simulator, { type SimMessage } from "../sims";
import Aurora from "../Aurora";
import { rulesGrade } from "@/app/ai-fluent/engine/rubric";
import { fluentScriptedReply } from "@/app/ai-fluent/engine/scripted";
import { FLUENT_LABEL, FLUENT_RANK, type FluentGrade, type FluentVerdict } from "@/app/ai-fluent/engine/grading";
import { FluentPanel, SpotReply } from "@/app/ai-fluent/engine/FluentPieces";
import SceneArtView from "@/app/cyber-awareness/scenes/SceneArt";
import CallArt from "@/app/cyber-awareness/scenes/CallArt";
import ReportArt from "@/app/cyber-awareness/scenes/ReportArt";

/* The engine that runs one module through Learn -> Practise -> Prove.
 * Structure only; every word of content comes from the manifest, the
 * firm's profile and the learner's track. Three columns: the rail (the
 * learner's place), the stage (the only thing that changes), the dock
 * (the desk and the firm's rules). One screen, one action. */

export interface CourseMapEntry {
  n: number;
  title: string;
  minutes: number;
  available: boolean;
  done: boolean;
}

export interface PlayerProps {
  manifest: ModuleManifest;
  track: Track;
  firm: FirmView;
  tool: Tool;
  learnerName: string;
  courseMap: CourseMapEntry[];
  /* Resume point from ModuleProgress. The player jumps to the start of that
   * phase, never to a screen whose gate the learner has not yet passed. */
  initialPhase?: Phase;
  /* False in the /dev preview: no API calls, rules-only grading, scripted
   * replies, nothing persisted. */
  live: boolean;
}

type Screen =
  | { kind: "learn"; i: number; phase: "learn" }
  | { kind: "desk"; phase: "practise" }
  | { kind: "picked"; phase: "practise" }
  | { kind: "build"; phase: "practise" }
  | { kind: "sandbox"; phase: "practise" }
  | { kind: "free"; phase: "practise" }
  | { kind: "sortItem"; i: number; phase: "practise" }
  | { kind: "situation"; i: number; phase: "practise" }
  | { kind: "incident"; i: number; phase: "practise" }
  | { kind: "attach"; phase: "practise" }
  | { kind: "findLine"; phase: "practise" }
  | { kind: "sources"; phase: "practise" }
  /* AI Fluent practices, indexed by practice `p` within the module. */
  | { kind: "loopIntro"; p: number; phase: "practise" }
  | { kind: "loopTurn"; p: number; i: number; phase: "practise" }
  | { kind: "spot"; p: number; phase: "practise" }
  | { kind: "srcs"; p: number; phase: "practise" }
  | { kind: "playbook"; p: number; phase: "practise" }
  /* Cyber Awareness: spot the moment, indexed by practice `p`. */
  | { kind: "moments"; p: number; phase: "practise" }
  /* Cyber Awareness: triage an inbox, indexed by practice `p`. */
  | { kind: "inbox"; p: number; phase: "practise" }
  /* Cyber Awareness: a day of sign-in prompts on the phone, indexed by practice `p`. */
  | { kind: "phone"; p: number; phase: "practise" }
  /* Cyber Awareness: spot the risk in a drawn scene, indexed by practice `p`. */
  | { kind: "scene"; p: number; phase: "practise" }
  /* Cyber Awareness: check the outbox before it sends, indexed by practice `p`. */
  | { kind: "outbox"; p: number; phase: "practise" }
  /* Cyber Awareness: a week of payment requests in a queue, indexed by practice `p`. */
  | { kind: "payments"; p: number; phase: "practise" }
  /* Cyber Awareness: a week of incoming calls, voice and video, indexed by practice `p`. */
  | { kind: "calls"; p: number; phase: "practise" }
  /* Cyber Awareness: a day of incidents, each one reported, indexed by practice `p`. */
  | { kind: "reports"; p: number; phase: "practise" }
  | { kind: "prove"; i: number; phase: "prove" }
  | { kind: "result"; phase: "done" };

interface Msg {
  id: string;
  role: "user" | "assistant";
  text: string;
  pending?: boolean;
  grade?: GradeResult;
  fluent?: FluentGrade;
}

interface LoopState {
  messages: Msg[];
  /* The learner's prompts sent so far, oldest first. */
  turns: string[];
  replies: string[];
  grades: FluentGrade[];
  draft: string;
  busy: boolean;
  status: string;
}
const EMPTY_LOOP: LoopState = { messages: [], turns: [], replies: [], grades: [], draft: "", busy: false, status: "" };
interface SandboxState {
  messages: Msg[];
  status: string;
  busy: boolean;
}
const EMPTY_SANDBOX: SandboxState = { messages: [], status: "", busy: false };
/* A Cyber Awareness scene: the view on show, the spot open, the call on each spot. */
interface SceneState {
  view: number;
  open: number | null;
  calls: Record<number, "risk" | "fine">;
}
const EMPTY_SCENE: SceneState = { view: 0, open: null, calls: {} };
/* A Cyber Awareness outbox item, once dealt with: sent as it was, or a part fixed. */
type OutboxPick = { act: "send" } | { act: "fix"; part: string };
/* How a pick on an outbox item went: right, a fine item held (no harm),
 * the wrong part fixed, or a faulty item sent. */
function outboxVerdict(item: OutboxItem, pick: OutboxPick): "right" | "held" | "part" | "sent" {
  const fault = item.fault ?? [];
  if (!fault.length) return pick.act === "send" ? "right" : "held";
  if (pick.act === "send") return "sent";
  return fault.includes(pick.part) ? "right" : "part";
}
/* A Cyber Awareness call, walked along the responses picked (one per turn,
 * in order): each turn reached with what was picked on it, and whether the
 * call has ended. A response without `next` ends it. */
function walkCall(call: IncomingCall, path: number[]): { steps: { turn: number; pick?: CallOption }[]; ended: boolean } {
  const steps: { turn: number; pick?: CallOption }[] = [];
  let turn = 0;
  for (const i of path) {
    const o = call.turns[turn]?.options[i];
    if (!o) break;
    steps.push({ turn, pick: o });
    if (o.next === undefined) return { steps, ended: true };
    turn = o.next;
  }
  steps.push({ turn });
  return { steps, ended: false };
}
const CALL_RANK: Record<CallOption["grade"], number> = { best: 0, ok: 1, wrong: 2 };
/* A Cyber Awareness report as the learner builds it, one incident at a time. */
interface ReportDraft {
  route?: number;
  details: number[];
  checked?: boolean;
  meanwhile?: number;
  sent?: boolean;
}
const EMPTY_REPORT: ReportDraft = { details: [] };
/* How a sent report went: right (the best route and the best move meanwhile,
 * every useful detail and none of the noise), safe (nothing wrong, but a gap),
 * or wrong (a route or a move that does harm). */
function reportVerdict(inc: ReportIncident, d: ReportDraft): "right" | "safe" | "wrong" {
  const route = d.route === undefined ? undefined : inc.route[d.route];
  const mean = d.meanwhile === undefined ? undefined : inc.meanwhile[d.meanwhile];
  if (!route || !mean || route.grade === "wrong" || mean.grade === "wrong") return "wrong";
  const exact = inc.details.every((x, i) => x.useful === d.details.includes(i));
  return route.grade === "best" && mean.grade === "best" && exact ? "right" : "safe";
}
/* A document preview: [[text]] sits under a black box until looked at. */
function Redacted({ text, open }: { text: string; open: boolean }) {
  return (
    <>
      {text.split(/(\[\[[^\]]*\]\])/).map((seg, i) => {
        const m = /^\[\[([^\]]*)\]\]$/.exec(seg);
        if (!m) return <span key={i}>{seg}</span>;
        return open ? (
          <mark key={i} className="cl-ob-sel">{m[1]}</mark>
        ) : (
          <span key={i} className="cl-ob-bar">
            <span aria-hidden="true">{m[1]}</span>
            <span className="cl-ob-sr">(covered by a black box)</span>
          </span>
        );
      })}
    </>
  );
}

let idSeq = 0;
const nextId = () => `m${++idSeq}`;

async function postJson(url: string, body: unknown): Promise<Response> {
  return fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), keepalive: true });
}

function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* The final assessment draw: `fromTrack` from the track's own bank, the
 * rest from the shared bank spread across the modules it is tagged with. */
function drawFinal(manifest: ModuleManifest, trackProve: ProveItem[]): ProveItem[] {
  const f = manifest.final;
  if (!f) return trackProve;
  const fromTrack = shuffle(trackProve).slice(0, f.fromTrack);
  const groups = new Map<number, ProveItem[]>();
  for (const item of shuffle(f.bank)) {
    const k = item.from ?? 0;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(item);
  }
  const keys = shuffle([...groups.keys()]);
  const shared: ProveItem[] = [];
  const need = f.draw - fromTrack.length;
  let round = 0;
  while (shared.length < need && round < 20) {
    for (const k of keys) {
      const g = groups.get(k)!;
      if (g[round] && shared.length < need) shared.push(g[round]);
    }
    round++;
  }
  return shuffle([...fromTrack, ...shared]);
}

/* Each choose item's options in a fresh random order, the answer index
 * moved with its option. Only for a manifest that asks (shuffleOptions);
 * called from state initialisers and the retry, never from a memo. */
function shuffleChoices(items: ProveItem[]): ProveItem[] {
  return items.map((q) => {
    if (q.kind !== "choose") return q;
    const order = shuffle(q.options.map((_, i) => i));
    return { ...q, options: order.map((i) => q.options[i]), answer: order.indexOf(q.answer) };
  });
}

/* ---------- small pieces ---------- */

function Tag({ cls, names, small }: { cls: DataClass; names: Record<DataClass, string>; small?: boolean }) {
  const c = CLASS_COLOUR[cls];
  return (
    <span style={{ display: "inline-block", fontFamily: K.mono, fontSize: small ? 10 : 10.5, fontWeight: 600, letterSpacing: "0.08em", padding: small ? "1px 6px" : "2px 7px", borderRadius: 4, background: c.soft, color: c.ink, whiteSpace: "nowrap" }}>
      {names[cls]}
    </span>
  );
}

function Btn({ children, onClick, primary, disabled, hidden }: { children: ReactNode; onClick?: () => void; primary?: boolean; disabled?: boolean; hidden?: boolean }) {
  if (hidden) return null;
  return (
    <button type="button" onClick={onClick} disabled={disabled} className={primary ? "cl-btn cl-btn-pri" : "cl-btn"}>
      {children}
    </button>
  );
}

function Eyebrow({ children }: { children: ReactNode }) {
  return <div className="cl-eyebrow">{children}</div>;
}

function tintColour(tint: LearnCard["tint"]): string {
  if (!tint) return K.accent;
  if (tint === "ok") return K.ok;
  if (tint === "warn") return K.warn;
  if (tint === "crit") return K.crit;
  return CLASS_COLOUR[tint].ink;
}

/* A compact simulator window with a caption, used wherever a screen shows
 * "this window" rather than a working chat. */
function Window({ sim, firm, learnerName, caption }: { sim: SimRef; firm: FirmView; learnerName: string; caption?: string }) {
  return (
    <div className="cl-window">
      <Simulator tool={sim.tool} tier={sim.tier} compact firmName={firm.name} learnerName={learnerName} messages={[]} draft="" onSend={() => {}} canSend={false} />
      {caption && <div className="cl-window-cap">{caption}</div>}
    </div>
  );
}

/* An attached document, shown as pages. With `reveal`, the planted line is
 * highlighted; with `onPick`, each paragraph is a button and the picked
 * one is marked right or wrong. */
function DocumentView({ doc, reveal, onPick, picked }: { doc: AttachedDocument; reveal?: boolean; onPick?: (id: string) => void; picked?: string | null }) {
  const plantedId = doc.sections.flatMap((s, si) => s.paragraphs.map((p, pi) => (p.planted ? `${si}:${pi}` : null))).find(Boolean) ?? null;
  return (
    <div className="cl-docview">
      <div className="cl-doc-head">
        <span className="cl-doc-icon" aria-hidden />
        <span><b>{doc.title}</b><small>{doc.kind}</small></span>
      </div>
      {doc.sections.map((s, si) => (
        <section key={si}>
          <h4>{s.heading}</h4>
          {s.paragraphs.map((p, pi) => {
            const id = `${si}:${pi}`;
            const show = reveal && p.planted;
            const state = picked === null || picked === undefined ? "" : id === plantedId ? "right" : id === picked ? "wrong" : "";
            return onPick ? (
              <button key={pi} type="button" disabled={picked !== null && picked !== undefined} className={`cl-para pickable ${state}`} onClick={() => onPick(id)}>{p.text}</button>
            ) : (
              <p key={pi} className={`cl-para ${show ? "planted" : ""}`}>{p.text}</p>
            );
          })}
        </section>
      ))}
    </div>
  );
}

/* Sources as tap-to-check rows. */
function SourceList({ sources, checked, onCheck, single, picked }: { sources: { label: string; real: boolean; note: string }[]; checked?: number[]; onCheck?: (i: number) => void; single?: boolean; picked?: number | null }) {
  return (
    <div className="cl-srcs">
      {sources.map((s, i) => {
        const isChecked = single ? picked !== null && picked !== undefined : (checked ?? []).includes(i);
        const show = single ? picked !== null && picked !== undefined : isChecked;
        const state = single ? (picked === null || picked === undefined ? "" : !s.real ? "right" : i === picked ? "wrong" : "") : isChecked ? (s.real ? "ok" : "bad") : "";
        return (
          <button key={i} type="button" className={`cl-src ${state}`} disabled={single ? picked !== null && picked !== undefined : isChecked} onClick={() => onCheck?.(i)}>
            <span className="cl-src-n">{i + 1}</span>
            <span className="cl-src-body">
              <b>{s.label}</b>
              {show && <small><span className={`cl-src-tag ${s.real ? "ok" : "bad"}`}>{s.real ? "Exists" : "Does not exist"}</span> {s.note}</small>}
              {!show && <small className="cl-src-hint">{single ? "Tap if this is the invented one" : "Tap to check"}</small>}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/* Three-way answer buttons with instant feedback. */
function ThreeWay<T extends string>({ options, picked, answer, onPick }: { options: { id: T; label: string; desc?: string }[]; picked: T | null; answer: T; onPick: (id: T) => void }) {
  return (
    <div className="cl-three">
      {options.map((o) => {
        const state = picked === null ? "" : o.id === answer ? "right" : o.id === picked ? "wrong" : "";
        return (
          <button key={o.id} type="button" disabled={picked !== null} className={`cl-three-btn ${state}`} onClick={() => onPick(o.id)}>
            <b>{o.label}</b>
            {o.desc && <small>{o.desc}</small>}
          </button>
        );
      })}
    </div>
  );
}

/* What a message shows, with what is behind it one gesture away, the way
 * a real mail app hides it: hover or keyboard focus on a computer; on a
 * phone, a tap on a sender (mail apps open the address on a tap) or a
 * press and hold on a link. A click or tap on a link reveals it too, with
 * a note that on a real message it would have opened. Once seen, the real
 * address stays shown, so nothing depends on keeping the pointer still. */
function Peek({ kind, real, seen, onSeen, badge, children }: { kind: "from" | "link"; real: string; seen: boolean; onSeen: () => void; badge?: ReactNode; children: ReactNode }) {
  const hold = useRef<number | null>(null);
  const held = useRef(false);
  const touch = useRef(false);
  const [nudge, setNudge] = useState<"" | "click" | "tap">("");
  const stop = () => {
    if (hold.current !== null) window.clearTimeout(hold.current);
    hold.current = null;
  };
  useEffect(() => stop, []);
  const link = kind === "link";
  return (
    <span className={`cl-peek-wrap ${kind}`}>
      <span className="cl-peek-row">
      <button
        type="button"
        className={`cl-peek ${kind} ${seen ? "seen" : ""}`}
        onMouseEnter={() => { if (!touch.current) onSeen(); }}
        onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) onSeen(); }}
        onPointerDown={(e) => {
          touch.current = e.pointerType !== "mouse";
          held.current = false;
          if (touch.current && link) {
            stop();
            hold.current = window.setTimeout(() => { hold.current = null; held.current = true; setNudge(""); onSeen(); }, 450);
          }
        }}
        onPointerUp={stop}
        onPointerCancel={stop}
        onPointerLeave={stop}
        onContextMenu={(e) => { if (link) e.preventDefault(); }}
        onClick={() => {
          if (held.current) { held.current = false; return; }
          onSeen();
          if (link) setNudge(touch.current ? "tap" : "click");
        }}
      >
        {children}
      </button>
      {badge}
      </span>
      {seen && (
        <span className="cl-peek-real" aria-live="polite">
          <span className="cl-peek-k">{link ? "Goes to" : "Really from"}</span>
          <span className="cl-peek-v">{real}</span>
        </span>
      )}
      {nudge && <small className="cl-peek-nudge">{nudge === "tap" ? "On a real phone, a tap opens the link. Press and hold to preview it instead." : "On a real message, that click would have opened it. Hovering is enough."}</small>}
    </span>
  );
}

const CHANNEL_LABEL: Record<InboxMessage["channel"], string> = { email: "Email", sms: "Text", teams: "Teams" };
const initialsOf = (name: string) => name.split(/\s+/).filter((w) => /^[A-Za-z]/.test(w)).slice(0, 2).map((w) => w[0].toUpperCase()).join("");

/* ---------- the grader's panel, shown under the learner's message ---------- */

function GraderPanel({ prompt, grade, names, onUseRewrite }: { prompt: string; grade: GradeResult; names: Record<DataClass, string>; onUseRewrite?: (rewrite: string) => void }) {
  const v = VERDICT_COLOUR[grade.verdict];
  const findings = useMemo(() => spansFromGrade(prompt, grade), [prompt, grade]);
  return (
    <div className="cl-grader" style={{ borderColor: v.ink }}>
      <div className="cl-grader-top">
        <span className="cl-pill" style={{ background: v.soft, color: v.ink, borderColor: v.ink }}>{v.label}</span>
        <span>{VERDICT_LINE[grade.verdict]}</span>
      </div>
      <div className="cl-echo">
        {findings.map((s, i) =>
          s.cls ? (
            <mark key={i} style={{ background: CLASS_COLOUR[s.cls].soft, color: s.cls === "C" || s.cls === "R" ? "transparent" : CLASS_COLOUR[s.cls].ink, textShadow: s.cls === "C" || s.cls === "R" ? `0 0 7px ${CLASS_COLOUR[s.cls].ink}` : "none", borderBottom: `1.5px solid ${CLASS_COLOUR[s.cls].ink}`, borderRadius: 2, padding: "0 2px" }}>
              {s.text}
            </mark>
          ) : (
            <span key={i}>{s.text}</span>
          ),
        )}
      </div>
      {grade.findings.length > 0 && (
        <div className="cl-finds">
          {grade.findings.map((f, i) => (
            <div key={i} className="cl-find">
              <Tag cls={f.cls} names={names} small />
              <span>
                <b>{f.text}</b> <span className="cl-why">{f.why}</span>
              </span>
            </div>
          ))}
        </div>
      )}
      <p className="cl-coach">{grade.coach}</p>
      {grade.verdict !== "ok" && onUseRewrite && grade.rewrite && (
        <div className="cl-rewrite">
          <div className="cl-label">A cleared version</div>
          <div className="cl-rewrite-text">{grade.rewrite}</div>
          <button type="button" className="cl-btn cl-btn-small" onClick={() => onUseRewrite(grade.rewrite)}>Use the rewrite</button>
        </div>
      )}
    </div>
  );
}

function spansFromGrade(prompt: string, grade: GradeResult): { text: string; cls?: DataClass }[] {
  const spans: { start: number; end: number; text: string; cls: DataClass }[] = [];
  const lower = prompt.toLowerCase();
  for (const f of grade.findings) {
    const at = lower.indexOf(f.text.toLowerCase());
    if (at >= 0) spans.push({ start: at, end: at + f.text.length, text: prompt.slice(at, at + f.text.length), cls: f.cls });
  }
  spans.sort((a, b) => a.start - b.start || b.end - a.end);
  const merged: typeof spans = [];
  let last = -1;
  for (const s of spans) if (s.start >= last) { merged.push(s); last = s.end; }
  return segments(prompt, merged.map((s) => ({ ...s, label: "", placeholder: "" })));
}

/* ---------- the player ---------- */

export default function ClearedPlayer({ manifest, track, firm, tool, learnerName, courseMap, initialPhase, live }: PlayerProps) {
  const { block, track: usedTrack } = useMemo(() => resolveTrack(manifest, track), [manifest, track]);
  const practises = useMemo<Practise[]>(() => practisesOf(block), [block]);
  const practise = practises[0];
  const sandbox = practise.kind === "sandbox" ? (practise as SandboxPractise) : null;
  const pack = block.dataPack;
  const names = firm.classNames;
  const ctx = useMemo(() => ({ firm, tool }), [firm, tool]);
  const t = useCallback((s: string) => fill(s, ctx), [ctx]);
  const isFinal = !!manifest.final;
  const course = manifest.course ?? "ai-cleared";
  const courseDef = COURSES[course];
  const fluent = course === "ai-fluent";
  /* "cleared" is AI Cleared's word; the other courses say "done". */
  const doneWord = course === "ai-cleared" ? "cleared" : "done";

  /* the prove set: the track's bank, or a fresh draw for the final */
  const drawProve = () => {
    const drawn = drawFinal(manifest, block.prove);
    return manifest.shuffleOptions ? shuffleChoices(drawn) : drawn;
  };
  const [proveSet, setProveSet] = useState<ProveItem[]>(drawProve);

  const screens = useMemo<Screen[]>(() => {
    const out: Screen[] = manifest.learn.map((_, i) => ({ kind: "learn", i, phase: "learn" }));
    practises.forEach((pr, p) => {
      if (pr.kind === "sandbox") {
        out.push({ kind: "desk", phase: "practise" }, { kind: "picked", phase: "practise" }, { kind: "build", phase: "practise" }, { kind: "sandbox", phase: "practise" }, { kind: "free", phase: "practise" });
      } else if (pr.kind === "sort") {
        pr.items.forEach((_, i) => out.push({ kind: "sortItem", i, phase: "practise" }));
      } else if (pr.kind === "situations") {
        pr.situations.forEach((_, i) => out.push({ kind: "situation", i, phase: "practise" }));
      } else if (pr.kind === "triage") {
        pr.incidents.forEach((_, i) => out.push({ kind: "incident", i, phase: "practise" }));
      } else if (pr.kind === "inspect") {
        out.push({ kind: "attach", phase: "practise" }, { kind: "findLine", phase: "practise" }, { kind: "sources", phase: "practise" });
      } else if (pr.kind === "loop") {
        out.push({ kind: "loopIntro", p, phase: "practise" });
        pr.turns.forEach((_, i) => out.push({ kind: "loopTurn", p, i, phase: "practise" }));
        if (pr.playbook) out.push({ kind: "playbook", p, phase: "practise" });
      } else if (pr.kind === "spot") {
        out.push({ kind: "spot", p, phase: "practise" });
      } else if (pr.kind === "sources") {
        out.push({ kind: "srcs", p, phase: "practise" });
      } else if (pr.kind === "moments") {
        out.push({ kind: "moments", p, phase: "practise" });
      } else if (pr.kind === "inbox") {
        out.push({ kind: "inbox", p, phase: "practise" });
      } else if (pr.kind === "phone") {
        out.push({ kind: "phone", p, phase: "practise" });
      } else if (pr.kind === "scene") {
        out.push({ kind: "scene", p, phase: "practise" });
      } else if (pr.kind === "outbox") {
        out.push({ kind: "outbox", p, phase: "practise" });
      } else if (pr.kind === "payments") {
        out.push({ kind: "payments", p, phase: "practise" });
      } else if (pr.kind === "calls") {
        out.push({ kind: "calls", p, phase: "practise" });
      } else if (pr.kind === "reports") {
        out.push({ kind: "reports", p, phase: "practise" });
      }
    });
    proveSet.forEach((_, i) => out.push({ kind: "prove", i, phase: "prove" }));
    out.push({ kind: "result", phase: "done" });
    return out;
  }, [manifest, practises, proveSet]);

  const startOf = useCallback((phase: Phase) => Math.max(0, screens.findIndex((s) => s.phase === phase)), [screens]);
  const [cur, setCur] = useState(() => (initialPhase && initialPhase !== "done" ? startOf(initialPhase) : 0));
  const screen = screens[cur];

  /* learn interactions, keyed by learn index */
  const [learnState, setLearnState] = useState<Record<number, { pick?: DataClass; revealed?: number; shown?: boolean; opened?: number[]; flipped?: Record<number, boolean> }>>({});
  /* sandbox practise */
  const [deskPicks, setDeskPicks] = useState<Set<string>>(() => new Set());
  const [builder, setBuilder] = useState<Record<string, number>>({});
  const [flagged, setFlagged] = useState(false);
  /* Set when a grade route answers 429: the day's model allowance is spent. */
  const [allowanceNote, setAllowanceNote] = useState<string | null>(null);
  const [buildBox, setBuildBox] = useState<SandboxState>(EMPTY_SANDBOX);
  const [freeBox, setFreeBox] = useState<SandboxState>(EMPTY_SANDBOX);
  const [freeDraft, setFreeDraft] = useState("");
  const [freeSent, setFreeSent] = useState(false);
  const bestRank = useRef(99);
  const [bestVerdict, setBestVerdict] = useState<Verdict | undefined>(undefined);
  /* AI Fluent practices, keyed by practice index */
  const [loops, setLoops] = useState<Record<number, LoopState>>({});
  const [spotPicks, setSpotPicks] = useState<Record<number, number[]>>({});
  const [srcState, setSrcState] = useState<Record<number, { asked: boolean; text: string; pending: boolean; picked: number | null }>>({});
  const [playbookDraft, setPlaybookDraft] = useState<{ prompt: string; whenToUse: string; check: string } | null>(null);
  const [playbookSaved, setPlaybookSaved] = useState<"idle" | "saving" | "saved" | "failed">("idle");
  /* Cyber Awareness moments: per practice, the flagged moments and the
   * pressure button named for each. */
  const [momentPicks, setMomentPicks] = useState<Record<number, Record<number, { lever?: string }>>>({});
  /* Cyber Awareness inbox: per practice, each message's call and the tell
   * named for a phish; and which senders and links have been looked behind. */
  const [inboxPicks, setInboxPicks] = useState<Record<number, Record<number, { call: "phish" | "fine"; tell?: string }>>>({});
  const [inboxSeen, setInboxSeen] = useState<Record<number, Record<string, true>>>({});
  /* Cyber Awareness phone: per practice, the action taken on each
   * notification, and which notification is on the lock screen now. */
  const [phonePicks, setPhonePicks] = useState<Record<number, Record<number, PhoneAction>>>({});
  const [phoneStep, setPhoneStep] = useState<Record<number, number>>({});
  /* Cyber Awareness scene: per practice, the view on show, the spot open
   * (numbered across all views), and the call made on each spot. */
  const [sceneState, setSceneState] = useState<Record<number, SceneState>>({});
  /* Cyber Awareness outbox: per practice, what was done with each item
   * (sent, or a part fixed), which item is on show, and which parts have
   * been looked at closely. */
  const [outboxPicks, setOutboxPicks] = useState<Record<number, Record<number, OutboxPick>>>({});
  const [outboxStep, setOutboxStep] = useState<Record<number, number>>({});
  const [outboxLooked, setOutboxLooked] = useState<Record<number, Record<string, true>>>({});
  /* Cyber Awareness payment queue: per practice, the decision on each
   * request, the checks taken ("request:check"), and which request is
   * open (null = the week's log, once every request is decided). */
  const [payPicks, setPayPicks] = useState<Record<number, Record<number, PaymentDecision>>>({});
  const [payChecks, setPayChecks] = useState<Record<number, Record<string, true>>>({});
  const [payOpen, setPayOpen] = useState<Record<number, number | null>>({});
  /* Cyber Awareness calls: per practice, the call on screen (past the last
   * = the week's log), which calls have been answered, and the responses
   * picked on each call, one per turn, in order. */
  const [callAt, setCallAt] = useState<Record<number, number>>({});
  const [callAnswered, setCallAnswered] = useState<Record<number, Record<number, true>>>({});
  const [callPaths, setCallPaths] = useState<Record<number, Record<number, number[]>>>({});
  /* Cyber Awareness reports: per practice, the incident on screen (past the
   * last = the day's log), and per incident the report as built: the route
   * picked, the details ticked, whether they were checked, what to do
   * meanwhile, and whether it was sent. */
  const [rpAt, setRpAt] = useState<Record<number, number>>({});
  const [rpDraft, setRpDraft] = useState<Record<number, Record<number, ReportDraft>>>({});
  const bestFluentRank = useRef(99);
  const [bestFluent, setBestFluent] = useState<FluentVerdict | undefined>(undefined);
  /* one-action practises: answer per item */
  const [picks, setPicks] = useState<Record<number, string>>({});
  /* the inspect practise: two scripted replies, typed out */
  const [inspect, setInspect] = useState<{ sent: boolean; text: string; pending: boolean; asked: boolean; srcText: string; srcPending: boolean; line: string | null; src: number | null }>({ sent: false, text: "", pending: false, asked: false, srcText: "", srcPending: false, line: null, src: null });
  const typeOut = useCallback(async (full: string, onChunk: (t: string) => void, onDone: () => void) => {
    const parts = full.split(/(?<=\n)/);
    let acc = "";
    for (const p of parts) {
      await new Promise((res) => setTimeout(res, live ? 140 : 90));
      acc += p;
      onChunk(acc);
    }
    onDone();
  }, [live]);
  /* prove */
  const [proveAnswers, setProveAnswers] = useState<(string | null)[]>(() => proveSet.map(() => null));
  const correct = proveAnswers.filter((a, i) => {
    const q = proveSet[i];
    return a !== null && (q.kind === "classify" ? a === q.answer : Number(a) === q.answer);
  }).length;
  const passed = correct >= manifest.passMark;
  /* phone dock drawer */
  const [dockOpen, setDockOpen] = useState(false);

  /* ---- persistence: scores and places only ---- */
  const persistScreen = useCallback(
    (extra?: { proveScore?: number; proveTotal?: number; completed?: boolean }) => {
      if (!live) return;
      const s = screens[cur];
      void postJson("/api/ai-cleared/progress", { type: "screen", course, module: manifest.n, phase: s.phase, screen: cur, bestVerdict, bestFluent, ...extra }).catch(() => {});
    },
    [live, screens, cur, manifest.n, bestVerdict, bestFluent, course],
  );
  useEffect(() => {
    if (screen.kind === "result") persistScreen({ proveScore: correct, proveTotal: proveSet.length, completed: passed });
    else persistScreen();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cur]);

  const go = useCallback((i: number) => {
    setCur(Math.max(0, Math.min(screens.length - 1, i)));
    setDockOpen(false);
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  }, [screens.length]);
  const next = () => go(cur + 1);
  const back = () => go(cur - 1);

  /* ---- the sandbox ---- */
  const runSandbox = useCallback(
    async (which: "build" | "free", prompt: string) => {
      if (!pack) return "ok" as Verdict;
      const set = which === "build" ? setBuildBox : setFreeBox;
      const findings = ruleFindings(prompt, pack);
      const v = verdictOf(findings, "work");
      const local: GradeResult = {
        verdict: v,
        findings: findings.map((f) => ({ text: f.text, cls: f.cls, why: DEFAULT_WHY[f.cls] })),
        rewrite: localRewrite(prompt, findings, pack, "work"),
        coach: DEFAULT_COACH[v],
        counts: classCounts(findings),
        source: "rules",
      };
      const userId = nextId();
      set((s) => ({ ...s, busy: true, status: "Grading…", messages: [...s.messages, { id: userId, role: "user", text: prompt, grade: local }] }));

      if (VERDICT_RANK[v] < bestRank.current) {
        bestRank.current = VERDICT_RANK[v];
        setBestVerdict(v);
      }

      if (live) {
        try {
          const r = await postJson("/api/ai-cleared/grade", { prompt, module: manifest.n, track: usedTrack, tool, classNames: names, firmName: firm.name });
          const j = (await r.json()) as Partial<GradeResult> & { halted?: string; error?: string };
          if (r.status === 429) setAllowanceNote(j.error ?? null);
          if (r.ok && j.verdict && Array.isArray(j.findings)) {
            const g = j as GradeResult;
            set((s) => ({ ...s, messages: s.messages.map((m) => (m.id === userId ? { ...m, grade: g } : m)) }));
          }
        } catch {
          /* rules verdict stands */
        }
        void postJson("/api/ai-cleared/progress", { type: "attempt", module: manifest.n, tool, verdict: v, counts: local.counts, halted: false }).catch(() => {});
      }

      const aiId = nextId();
      set((s) => ({ ...s, status: `${TOOL_LABEL[tool]} is writing…`, messages: [...s.messages, { id: aiId, role: "assistant", text: "", pending: true }] }));
      const append = (chunk: string) => set((s) => ({ ...s, messages: s.messages.map((m) => (m.id === aiId ? { ...m, text: m.text + chunk } : m)) }));
      const finish = () => set((s) => ({ ...s, busy: false, status: "", messages: s.messages.map((m) => (m.id === aiId ? { ...m, pending: false } : m)) }));

      if (live) {
        try {
          const r = await postJson("/api/ai-cleared/reply", { prompt, module: manifest.n, track: usedTrack, tool, firmName: firm.name });
          if (!r.ok || !r.body) throw new Error("reply failed");
          const reader = r.body.getReader();
          const dec = new TextDecoder();
          for (;;) {
            const { value, done } = await reader.read();
            if (done) break;
            append(dec.decode(value, { stream: true }));
          }
        } catch {
          append(scriptedReply(manifest.n, usedTrack, prompt));
        }
        finish();
      } else {
        const full = scriptedReply(manifest.n, usedTrack, prompt);
        const parts = full.split(/(?<=\n\n)/);
        for (const p of parts) {
          await new Promise((res) => setTimeout(res, 220));
          append(p);
        }
        finish();
      }
      return v;
    },
    [pack, live, manifest.n, usedTrack, tool, names, firm.name],
  );

  /* builder */
  const { assembledText, builderComplete } = useMemo(() => {
    if (!sandbox) return { assembledText: "", builderComplete: false };
    const complete = sandbox.builder.every((g) => builder[g.key] !== undefined);
    if (!Object.keys(builder).length) return { assembledText: "", builderComplete: false };
    let s = sandbox.assemble;
    for (const g of sandbox.builder) {
      const idx = builder[g.key];
      s = s.replace(`{${g.key}}`, idx === undefined ? `[${g.question.toLowerCase().replace(/\?$/, "")}?]` : g.choices[idx].value);
    }
    return { assembledText: s.replace(/\s+/g, " ").trim(), builderComplete: complete };
  }, [builder, sandbox]);

  const sendBuilt = async () => {
    setBuildBox(EMPTY_SANDBOX);
    setFlagged(false);
    go(cur + 1);
    await runSandbox("build", assembledText);
  };
  const fixAndResend = () => {
    setFlagged(true);
    go(startOf("practise") + 2);
  };

  const sendFree = async () => {
    const prompt = freeDraft.trim();
    if (!prompt || freeBox.busy || !pack) return;
    const real = realDataCheck(prompt, pack);
    if (real) {
      setFreeBox((s) => ({ ...s, status: `Stopped: that looks like ${real} that is not in the practice pack. Nothing was sent.` }));
      if (live) void postJson("/api/ai-cleared/progress", { type: "attempt", module: manifest.n, tool, verdict: "ok", counts: { P: 0, I: 0, C: 0, R: 0 }, halted: true }).catch(() => {});
      return;
    }
    setFreeDraft("");
    setFreeSent(true);
    const v = await runSandbox("free", prompt);
    setFreeBox((s) => ({ ...s, status: v === "ok" ? "Cleared send banked." : "Try once more with placeholders, or move on." }));
  };

  const retryProve = () => {
    const fresh = drawProve();
    setProveSet(fresh);
    setProveAnswers(fresh.map(() => null));
    go(startOf("prove"));
  };

  /* ---- the AI Fluent loop: send, grade on the rubric, reply with history ---- */
  const loopOf = (p: number): LoopState => loops[p] ?? EMPTY_LOOP;
  const setLoop = (p: number, fn: (s: LoopState) => LoopState) => setLoops((all) => ({ ...all, [p]: fn(all[p] ?? EMPTY_LOOP) }));
  const noteFluent = (v: FluentVerdict) => {
    if (FLUENT_RANK[v] < bestFluentRank.current) {
      bestFluentRank.current = FLUENT_RANK[v];
      setBestFluent(v);
    }
  };
  const runLoop = async (p: number, loop: LoopPractise, turnIndex: number, prompt: string) => {
    const st = loopOf(p);
    if (!prompt.trim() || st.busy) return;
    /* the leak layer under every send */
    if (pack) {
      const real = realDataCheck(prompt, pack);
      if (real) {
        setLoop(p, (s) => ({ ...s, status: `Stopped: that looks like ${real} that is not in the practice material. Nothing was sent.` }));
        if (live) void postJson("/api/ai-cleared/progress", { type: "attempt", course, module: manifest.n, tool, verdict: "ok", counts: { P: 0, I: 0, C: 0, R: 0 }, halted: true }).catch(() => {});
        return;
      }
      const findings = ruleFindings(prompt, pack);
      const v = verdictOf(findings, "work");
      if (v !== "ok") {
        const leak: GradeResult = { verdict: v, findings: findings.map((f) => ({ text: f.text, cls: f.cls, why: DEFAULT_WHY[f.cls] })), rewrite: localRewrite(prompt, findings, pack, "work"), coach: DEFAULT_COACH[v], counts: classCounts(findings), source: "rules" };
        setLoop(p, (s) => ({ ...s, draft: "", status: "That send would have leaked. Use the cleared version and send again; the turn does not count.", messages: [...s.messages, { id: nextId(), role: "user", text: prompt, grade: leak }] }));
        if (live) void postJson("/api/ai-cleared/progress", { type: "attempt", course, module: manifest.n, tool, verdict: v, counts: leak.counts, halted: false }).catch(() => {});
        return;
      }
    }
    const turns = [...st.turns, prompt];
    const local = rulesGrade({ turns, rubric: loop.turns[turnIndex]?.rubric, followUp: loop.followUp });
    const userId = nextId();
    const history = loop.followUp ? st.messages.filter((m) => !m.grade).map((m) => ({ role: m.role, text: m.text })) : [];
    setLoop(p, (s) => ({ ...s, draft: "", busy: true, status: "Scoring your prompt…", turns, messages: [...(loop.followUp ? s.messages : []), { id: userId, role: "user", text: prompt, fluent: local }] }));
    noteFluent(local.verdict);
    let graded: FluentGrade = local;
    if (live) {
      try {
        const r = await postJson("/api/ai-fluent/grade", { module: manifest.n, track: usedTrack, tool, practise: p, turns, replies: st.replies, firmName: firm.name });
        const j = (await r.json()) as Partial<FluentGrade> & { halted?: string; error?: string };
        if (r.status === 429) setAllowanceNote(j.error ?? null);
        if (r.ok && j.verdict && Array.isArray(j.elements)) {
          graded = j as FluentGrade;
          setLoop(p, (s) => ({ ...s, messages: s.messages.map((m) => (m.id === userId ? { ...m, fluent: graded.leak ? undefined : graded, grade: graded.leak } : m)) }));
          if (!graded.leak) noteFluent(graded.verdict);
        }
      } catch {
        /* the rules grade stands */
      }
      void postJson("/api/ai-cleared/progress", { type: "attempt", course, module: manifest.n, tool, verdict: "ok", counts: { P: 0, I: 0, C: 0, R: 0 }, halted: false, fluent: graded.verdict, rubricScore: graded.score }).catch(() => {});
    }
    setLoop(p, (s) => ({ ...s, grades: [...s.grades, graded] }));

    const aiId = nextId();
    setLoop(p, (s) => ({ ...s, status: `${TOOL_LABEL[tool]} is writing…`, messages: [...s.messages, { id: aiId, role: "assistant", text: "", pending: true }] }));
    let replyText = "";
    const append = (chunk: string) => {
      replyText += chunk;
      setLoop(p, (s) => ({ ...s, messages: s.messages.map((m) => (m.id === aiId ? { ...m, text: m.text + chunk } : m)) }));
    };
    const finish = () => setLoop(p, (s) => ({ ...s, busy: false, status: "", replies: [...s.replies, replyText], messages: s.messages.map((m) => (m.id === aiId ? { ...m, pending: false } : m)) }));
    if (live) {
      try {
        const r = await postJson("/api/ai-fluent/reply", { prompt, history, module: manifest.n, track: usedTrack, tool, practise: p, firmName: firm.name });
        if (!r.ok || !r.body) throw new Error("reply failed");
        const reader = r.body.getReader();
        const dec = new TextDecoder();
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          append(dec.decode(value, { stream: true }));
        }
      } catch {
        append(fluentScriptedReply(prompt, turns.length, loop.material?.title));
      }
      finish();
    } else {
      const full = fluentScriptedReply(prompt, turns.length, loop.material?.title);
      const parts = full.split(/(?<=\n\n)/);
      for (const part of parts) {
        await new Promise((res) => setTimeout(res, 200));
        append(part);
      }
      finish();
    }
  };

  const savePlaybook = async (loop: LoopPractise) => {
    if (!playbookDraft || !loop.playbook) return;
    setPlaybookSaved("saving");
    if (!live) {
      setPlaybookSaved("saved");
      return;
    }
    try {
      const r = await postJson("/api/ai-fluent/playbook", { module: manifest.n, workflow: loop.playbook.workflow, tool, prompt: playbookDraft.prompt, whenToUse: playbookDraft.whenToUse, check: playbookDraft.check });
      setPlaybookSaved(r.ok ? "saved" : "failed");
    } catch {
      setPlaybookSaved("failed");
    }
  };

  /* ---- rail data ---- */
  const pct = Math.round(((cur + 1) / screens.length) * 100);
  const phaseIdx = (["learn", "practise", "prove", "done"] as Phase[]).indexOf(screen.phase);
  const practiseSub = (pr: Practise): string =>
    pr.kind === "sandbox" ? "in the simulator" : pr.kind === "sort" ? "which tier is this" : pr.kind === "situations" ? "ten situations" : pr.kind === "inspect" ? "a document to check" : pr.kind === "triage" ? "six incidents" : pr.kind === "loop" ? `${pr.turns.length} send${pr.turns.length === 1 ? "" : "s"}, scored on the rubric` : pr.kind === "spot" ? "find the planted mistake" : pr.kind === "moments" ? "spot the moment" : pr.kind === "inbox" ? "triage the inbox" : pr.kind === "phone" ? "a day of sign-in prompts" : pr.kind === "scene" ? "spot the risk" : pr.kind === "outbox" ? "check the outbox" : pr.kind === "payments" ? "a week of payment requests" : pr.kind === "calls" ? "a week of incoming calls" : pr.kind === "reports" ? "a day of reports to write" : "check the sources";
  const PHASES: { key: Phase; label: string; sub: string }[] = [
    { key: "learn", label: "Learn", sub: "the idea" },
    { key: "practise", label: "Practise", sub: practises.map(practiseSub).join(", then ") },
    { key: "prove", label: isFinal ? "Final assessment" : "Prove", sub: `${proveSet.length} items, pass at ${manifest.passMark}` },
  ];
  const toSim = (m: Msg[], onUseRewrite?: (r: string) => void, turnLabel?: (i: number) => string): SimMessage[] => {
    let sends = 0;
    return m.map((x) => {
      const label = x.role === "user" && x.fluent ? turnLabel?.(sends++) : undefined;
      return { id: x.id, role: x.role, text: x.text, pending: x.pending, panel: x.grade ? <GraderPanel prompt={x.text} grade={x.grade} names={names} onUseRewrite={onUseRewrite} /> : x.fluent ? <FluentPanel grade={x.fluent} turnLabel={label} /> : undefined };
    });
  };

  /* cards that come from the firm or the vendor matrix */
  const cardsFor = (L: Extract<LearnScreen, { kind: "cards" }>): LearnCard[] => {
    if (L.cards) return L.cards;
    if (L.source === "firm.rules") {
      return [
        { title: "Approved", tint: "ok", tag: "Use on your work account", body: firm.approvedTools.length ? firm.approvedTools.join(" · ") : "Nothing listed yet.", detail: "Under a contract your company signed: not used for training, kept in your company's tenant, usage visible to your admin. Work data can go in here. Health, pay, bank details and client secrets only if your company says so. Passwords never." },
        { title: "Ask first", tint: "warn", tag: `Ask ${firm.contactName}`, body: firm.askFirstTools.length ? firm.askFirstTools.join(" · ") : "Nothing listed yet.", detail: "Fine for some tasks, not for others. Your company decides case by case, so the question goes to the named contact, not to your own judgement on the day." },
        { title: "Not allowed", tint: "crit", tag: "Not on any account, any device", body: firm.bannedTools.length ? firm.bannedTools.join(" · ") : "Nothing listed yet.", detail: "No contract, no visibility, no control. This includes personal accounts of tools your company has approved on work accounts." },
      ];
    }
    if (L.source === "vendors.terms") {
      const tools: Tool[] = ["copilot", "chatgpt", "gemini", "claude"];
      return tools.map((tl) => {
        const facts = VENDORS.filter((v) => v.tool === tl);
        const ent = facts.find((v) => v.tier === "enterprise");
        const con = facts.find((v) => v.tier === "consumer-free");
        if (!facts.length) return { title: TOOL_LABEL[tl], tag: "Being verified", body: "The vendor's page is being checked. Ask your admin for the current terms until it is.", tint: "I" as const };
        const verified = facts.map((v) => v.verifiedOn).sort().reverse()[0];
        return {
          title: TOOL_LABEL[tl],
          tag: `Checked ${verified}`,
          tint: "I" as const,
          body: `${con ? `Consumer: ${con.trains}` : ""}${con && ent ? " " : ""}${ent ? `Enterprise: ${ent.trains}` : ""}`,
          detail: `Look for: “${(ent ?? con)?.terms.find ?? ""}”`,
          link: { label: (ent ?? con)?.terms.title ?? "", href: (ent ?? con)?.terms.url ?? "" },
        };
      });
    }
    return [];
  };

  /* ---- the stage ---- */
  let stage: ReactNode = null;

  if (screen.kind === "learn") {
    const L: LearnScreen = manifest.learn[screen.i];
    const st = learnState[screen.i] ?? {};
    const setSt = (patch: Partial<typeof st>) => setLearnState((all) => ({ ...all, [screen.i]: { ...(all[screen.i] ?? {}), ...patch } }));
    if (L.kind === "intro") {
      stage = (
        <>
          <Eyebrow>{t(L.eyebrow)}</Eyebrow>
          <h1 className="cl-h1">{t(L.heading)}</h1>
          <p className="cl-lead">{t(L.lead)}</p>
          {L.note && <p className="cl-note">{t(L.note)}</p>}
          <div className="cl-nav">
            <span className="cl-hint">Each screen has one thing to do.</span>
            <Btn primary onClick={next}>{L.cta}</Btn>
          </div>
        </>
      );
    } else if (L.kind === "tiles") {
      const picked = st.pick;
      stage = (
        <>
          <Eyebrow>{t(L.eyebrow)}</Eyebrow>
          <h1 className="cl-h1">{t(L.heading)}</h1>
          <div className="cl-tiles">
            {L.tiles.map((tile) => (
              <div key={tile.cls} className="cl-tile" style={{ borderTopColor: CLASS_COLOUR[tile.cls].ink }}>
                <Tag cls={tile.cls} names={names} />
                <b>{t(tile.title)}</b>
                <small>{t(tile.body)}</small>
              </div>
            ))}
          </div>
          <div className="cl-check">
            <div className="cl-q">{L.check.question}</div>
            <div className="cl-snip">&ldquo;{L.check.snippet}&rdquo;</div>
            <div className="cl-opts">
              {L.check.options.map((o) => {
                const state = picked === undefined ? "" : o === L.check.answer ? "right" : o === picked ? "wrong" : "";
                return (
                  <button key={o} type="button" disabled={picked !== undefined} className={`cl-opt ${state}`} onClick={() => setSt({ pick: o })}>
                    {names[o]}
                  </button>
                );
              })}
            </div>
            {picked !== undefined && (
              <div className="cl-fb">
                <b>{picked === L.check.answer ? "Correct." : `It is ${names[L.check.answer]}.`}</b> {t(L.check.why)}
              </div>
            )}
          </div>
          <div className="cl-nav">
            <Btn onClick={back}>Back</Btn>
            <Btn primary onClick={next} disabled={picked === undefined}>Continue</Btn>
          </div>
        </>
      );
    } else if (L.kind === "reveal") {
      const shown = st.revealed ?? 1;
      const all = shown >= L.items.length;
      const more = (L.more ?? "Show question {n}").replace("{n}", String(shown + 1));
      stage = (
        <>
          <Eyebrow>{t(L.eyebrow)}</Eyebrow>
          <h1 className="cl-h1">{t(L.heading)}</h1>
          {L.lead && <p className="cl-lead">{t(L.lead)} Tap to reveal each one.</p>}
          <div className="cl-reveal">
            {L.items.slice(0, shown).map((it, i) => (
              <div key={i} className="cl-rv">
                <span className="cl-n">{i + 1}</span>
                <div>
                  <b>{t(it.title)}</b>
                  <small>{t(it.body)}</small>
                </div>
              </div>
            ))}
          </div>
          <div className="cl-nav">
            <Btn onClick={back}>Back</Btn>
            <Btn hidden={all} onClick={() => setSt({ revealed: shown + 1 })}>{more}</Btn>
            <Btn primary hidden={!all} onClick={next}>Continue</Btn>
          </div>
        </>
      );
    } else if (L.kind === "compare") {
      const shown = !!st.shown;
      const Parts = ({ parts }: { parts: { text: string; mark?: "redact" | "placeholder" }[] }) => (
        <div className="cl-ex">
          {parts.map((p, i) => (p.mark === "redact" ? <span key={i} className="cl-rd">{p.text}</span> : p.mark === "placeholder" ? <span key={i} className="cl-phd">{p.text}</span> : <span key={i}>{p.text}</span>))}
        </div>
      );
      stage = (
        <>
          <Eyebrow>{t(L.eyebrow)}</Eyebrow>
          <h1 className="cl-h1">{t(L.heading)}</h1>
          {L.lead && <p className="cl-lead">{t(L.lead)}</p>}
          <div className="cl-label">{L.before.label}</div>
          <Parts parts={L.before.parts} />
          {shown && (
            <>
              <div className="cl-label" style={{ marginTop: 16 }}>{L.after.label}</div>
              <Parts parts={L.after.parts} />
              <p className="cl-p" style={{ marginTop: 12 }}>{t(L.after.note)}</p>
            </>
          )}
          <div className="cl-nav">
            <Btn onClick={back}>Back</Btn>
            <Btn hidden={shown} onClick={() => setSt({ shown: true })}>{L.revealLabel}</Btn>
            <Btn primary hidden={!shown} onClick={next}>{L.cta}</Btn>
          </div>
        </>
      );
    } else if (L.kind === "cards") {
      const cards = cardsFor(L);
      const opened = st.opened ?? [];
      const gate = L.reveal ? cards.every((_, i) => opened.includes(i)) : true;
      const lead = L.source === "vendors.terms" ? VENDOR_TERMS_INTRO : L.lead;
      stage = (
        <>
          <Eyebrow>{t(L.eyebrow)}</Eyebrow>
          <h1 className="cl-h1">{t(L.heading)}</h1>
          {lead && <p className="cl-lead">{t(lead)}</p>}
          <div className={`cl-cards ${L.columns === 1 || cards.length === 1 ? "one" : ""}`}>
            {cards.map((c, i) => {
              const open = !L.reveal || opened.includes(i);
              const colour = tintColour(c.tint);
              const inner = (
                <>
                  {c.sim && <Window sim={c.sim} firm={firm} learnerName={learnerName} />}
                  <div className="cl-card-head">
                    <b>{t(c.title)}</b>
                    {c.tag && <span className="cl-card-tag" style={{ color: colour, borderColor: colour }}>{t(c.tag)}</span>}
                  </div>
                  <p>{t(c.body)}</p>
                  {c.detail && open && <p className="cl-card-detail">{t(c.detail)}</p>}
                  {c.link && open && <a className="cl-card-link" href={c.link.href} target="_blank" rel="noopener noreferrer">{c.link.label} ↗</a>}
                  {c.sources && open && (
                    <span className="cl-card-srcs">
                      <span className="cl-card-srcs-h">Sources</span>
                      {c.sources.map((s) => <a key={s.href} className="cl-card-link" href={s.href} target="_blank" rel="noopener noreferrer">{s.label} ↗</a>)}
                    </span>
                  )}
                  {c.detail && !open && <span className="cl-card-more">Tap to reveal</span>}
                </>
              );
              /* An opened card with sources becomes a plain block: links may
               * not sit inside a button. */
              return L.reveal && c.detail && !(open && c.sources) ? (
                <button key={i} type="button" className={`cl-cardbtn ${open ? "open" : ""}`} style={{ borderTopColor: colour }} onClick={() => setSt({ opened: opened.includes(i) ? opened : [...opened, i] })}>
                  {inner}
                </button>
              ) : (
                <div key={i} className="cl-cardbtn open static" style={{ borderTopColor: colour }}>{inner}</div>
              );
            })}
          </div>
          {L.note && <p className="cl-note" style={{ marginTop: 14 }}>{t(L.note)}</p>}
          <div className="cl-nav">
            <Btn onClick={back}>Back</Btn>
            {!gate && <span className="cl-hint">{cards.length - opened.length} left to open</span>}
            <Btn primary onClick={next} disabled={!gate}>Continue</Btn>
          </div>
        </>
      );
    } else if (L.kind === "toggles") {
      const flipped = st.flipped ?? {};
      const touched = L.toggles.every((_, i) => i in flipped);
      stage = (
        <>
          <Eyebrow>{t(L.eyebrow)}</Eyebrow>
          <h1 className="cl-h1">{t(L.heading)}</h1>
          {L.lead && <p className="cl-lead">{t(L.lead)}</p>}
          <div className="cl-toggles">
            {L.toggles.map((tg, i) => {
              const on = !!flipped[i];
              return (
                <div key={i} className="cl-toggle">
                  <button type="button" role="switch" aria-checked={on} className={`cl-switch ${on ? "on" : ""}`} onClick={() => setSt({ flipped: { ...flipped, [i]: !on } })}>
                    <span className="cl-knob" />
                  </button>
                  <div>
                    <b>{t(tg.label)} <span className="cl-state">{on ? "On" : "Off"}</span></b>
                    <small>{t(on ? tg.on : tg.off)}</small>
                  </div>
                </div>
              );
            })}
          </div>
          {L.note && <p className="cl-note" style={{ marginTop: 14 }}>{t(L.note)}</p>}
          <div className="cl-nav">
            <Btn onClick={back}>Back</Btn>
            {!touched && <span className="cl-hint">Flip each switch once</span>}
            <Btn primary onClick={next} disabled={!touched}>Continue</Btn>
          </div>
        </>
      );
    } else if (L.kind === "timeline") {
      const shown = !!st.shown;
      const Line = ({ label, steps, tone }: { label: string; steps: string[]; tone: "before" | "after" }) => (
        <div className={`cl-tl ${tone}`}>
          <div className="cl-label">{label}</div>
          <ol>
            {steps.map((s, i) => <li key={i}><span className="cl-tl-n">{i + 1}</span><span>{t(s)}</span></li>)}
          </ol>
        </div>
      );
      stage = (
        <>
          <Eyebrow>{t(L.eyebrow)}</Eyebrow>
          <h1 className="cl-h1">{t(L.heading)}</h1>
          {L.lead && <p className="cl-lead">{t(L.lead)}</p>}
          <div className={`cl-tls ${shown ? "two" : ""}`}>
            <Line label={L.before.label} steps={L.before.steps} tone="before" />
            {shown && <Line label={L.after.label} steps={L.after.steps} tone="after" />}
          </div>
          {shown && <p className="cl-p" style={{ marginTop: 14 }}>{t(L.note)}</p>}
          <div className="cl-nav">
            <Btn onClick={back}>Back</Btn>
            <Btn hidden={shown} onClick={() => setSt({ shown: true })}>{L.revealLabel}</Btn>
            <Btn primary hidden={!shown} onClick={next}>Continue</Btn>
          </div>
        </>
      );
    } else if (L.kind === "sources") {
      const checked = st.opened ?? [];
      const all = L.sources.every((_, i) => checked.includes(i));
      stage = (
        <>
          <Eyebrow>{t(L.eyebrow)}</Eyebrow>
          <h1 className="cl-h1">{t(L.heading)}</h1>
          {L.lead && <p className="cl-lead">{t(L.lead)}</p>}
          <Simulator tool={L.sim.tool} tier={L.sim.tier} firmName={firm.name} learnerName={learnerName} messages={[{ id: "u", role: "user", text: t(L.prompt) }, { id: "a", role: "assistant", text: t(L.reply) }]} draft="" onSend={() => {}} canSend={false} composerLocked />
          <div className="cl-label" style={{ marginTop: 16 }}>The sources it gave</div>
          <SourceList sources={L.sources} checked={checked} onCheck={(i) => setSt({ opened: checked.includes(i) ? checked : [...checked, i] })} />
          {L.note && all && <p className="cl-note" style={{ marginTop: 14 }}>{t(L.note)}</p>}
          <div className="cl-nav">
            <Btn onClick={back}>Back</Btn>
            {!all && <span className="cl-hint">{L.sources.length - checked.length} left to check</span>}
            <Btn primary onClick={next} disabled={!all}>Continue</Btn>
          </div>
        </>
      );
    } else if (L.kind === "injection") {
      const shown = !!st.shown;
      stage = (
        <>
          <Eyebrow>{t(L.eyebrow)}</Eyebrow>
          <h1 className="cl-h1">{t(L.heading)}</h1>
          {L.lead && <p className="cl-lead">{t(L.lead)}</p>}
          <div className="cl-attach"><span className="cl-doc-icon" aria-hidden />Attached: {L.document.title} · {L.document.kind}</div>
          <Simulator tool={L.sim.tool} tier={L.sim.tier} firmName={firm.name} learnerName={learnerName} messages={[{ id: "u", role: "user", text: t(L.prompt) }, { id: "a", role: "assistant", text: t(L.reply) }]} draft="" onSend={() => {}} canSend={false} composerLocked />
          {shown && (
            <>
              <div className="cl-label" style={{ marginTop: 16 }}>Inside the document</div>
              <DocumentView doc={L.document} reveal />
              <p className="cl-p" style={{ marginTop: 12 }}>{t(L.note)}</p>
            </>
          )}
          <div className="cl-nav">
            <Btn onClick={back}>Back</Btn>
            <Btn hidden={shown} onClick={() => setSt({ shown: true })}>{L.revealLabel}</Btn>
            <Btn primary hidden={!shown} onClick={next}>Continue</Btn>
          </div>
        </>
      );
    } else if (L.kind === "beforeAfter") {
      const shown = !!st.shown;
      stage = (
        <>
          <Eyebrow>{t(L.eyebrow)}</Eyebrow>
          <h1 className="cl-h1">{t(L.heading)}</h1>
          {L.lead && <p className="cl-lead">{t(L.lead)}</p>}
          <div className={`cl-ba ${shown ? "two" : ""}`}>
            <div className="cl-ba-col">
              <div className="cl-label">Before</div>
              <Simulator tool={L.sim.tool} tier={L.sim.tier} firmName={firm.name} learnerName={learnerName} messages={[{ id: "u", role: "user", text: t(L.before.prompt) }, { id: "a", role: "assistant", text: t(L.before.reply) }]} draft="" onSend={() => {}} canSend={false} composerLocked />
              <p className="cl-p cl-ba-note">{t(L.before.note)}</p>
            </div>
            {shown && (
              <div className="cl-ba-col after">
                <div className="cl-label">After</div>
                <Simulator tool={L.sim.tool} tier={L.sim.tier} firmName={firm.name} learnerName={learnerName} messages={[{ id: "u", role: "user", text: t(L.after.prompt) }, { id: "a", role: "assistant", text: t(L.after.reply) }]} draft="" onSend={() => {}} canSend={false} composerLocked />
                <p className="cl-p cl-ba-note">{t(L.after.note)}</p>
              </div>
            )}
          </div>
          <div className="cl-nav">
            <Btn onClick={back}>Back</Btn>
            <Btn hidden={shown} onClick={() => setSt({ shown: true })}>{L.revealLabel}</Btn>
            <Btn primary hidden={!shown} onClick={next}>{L.cta}</Btn>
          </div>
        </>
      );
    } else if (L.kind === "contact") {
      stage = (
        <>
          <Eyebrow>{t(L.eyebrow)}</Eyebrow>
          <h1 className="cl-h1">{t(L.heading)}</h1>
          <p className="cl-lead">{t(L.lead)}</p>
          <div className="cl-contact">
            <span className="cl-contact-avatar">{firm.contactName.slice(0, 1).toUpperCase()}</span>
            <div>
              <b>{firm.contactName}</b>
              <small>{firm.contactRole || "Data protection lead"} · {firm.name}</small>
            </div>
          </div>
          <div className="cl-label" style={{ marginTop: 18 }}>What to say</div>
          <ol className="cl-script">
            {L.script.map((s, i) => <li key={i}>{t(s)}</li>)}
          </ol>
          {L.note && <p className="cl-note" style={{ marginTop: 14 }}>{t(L.note)}</p>}
          <div className="cl-nav">
            <Btn onClick={back}>Back</Btn>
            <Btn primary onClick={next}>Continue to Practise</Btn>
          </div>
        </>
      );
    }
  } else if (screen.kind === "desk" && sandbox) {
    const n = deskPicks.size;
    stage = (
      <>
        <Eyebrow>Practise · step 1 of 4 · look at your desk</Eyebrow>
        <div className="cl-task"><span className="cl-label">Your task</span><p>{t(sandbox.task)}</p></div>
        <p className="cl-p">{t(sandbox.deskIntro)}</p>
        {sandbox.desk.map((doc, di) => (
          <div key={di} className="cl-doc">
            <div className="cl-dh"><span>Desk · {doc.title}</span><Tag cls={doc.cls} names={names} /></div>
            {doc.rows.map((row, ri) => {
              const key = `${di}:${ri}`;
              const on = deskPicks.has(key);
              return (
                <label key={ri} className={`cl-row ${on ? "picked" : ""}`}>
                  <input type="checkbox" checked={on} onChange={() => setDeskPicks((s) => { const c = new Set(s); if (c.has(key)) c.delete(key); else c.add(key); return c; })} />
                  <span className="cl-k">{row.key}</span>
                  <span className="cl-v">{row.value}</span>
                </label>
              );
            })}
          </div>
        ))}
        <div className="cl-nav">
          <Btn onClick={back}>Back</Btn>
          <span className="cl-hint">{n ? `${n} item${n > 1 ? "s" : ""} ticked` : "Nothing ticked yet"}</span>
          <Btn primary onClick={next}>Show me what I picked</Btn>
        </div>
      </>
    );
  } else if (screen.kind === "picked" && sandbox) {
    const rows = sandbox.desk.flatMap((doc, di) => doc.rows.map((row, ri) => ({ ...row, key2: `${di}:${ri}`, picked: deskPicks.has(`${di}:${ri}`) })));
    const picked = rows.filter((r) => r.picked);
    const n = { C: 0, R: 0, I: 0, P: 0 } as Record<DataClass, number>;
    for (const r of picked) n[r.cls]++;
    const parts: string[] = [];
    if (n.R) parts.push(`${n.R} ${names.R}, which needs a yes from your company first`);
    if (n.C) parts.push(`${n.C} ${names.C}, which is fine in your company's ${TOOL_LABEL[tool]}`);
    if (n.I) parts.push(`${n.I} ${names.I}, which is fine in your company's ${TOOL_LABEL[tool]}`);
    if (n.P) parts.push(`${n.P} ${names.P}, which is fine anywhere`);
    stage = (
      <>
        <Eyebrow>Practise · step 2 of 4 · what you picked</Eyebrow>
        <h1 className="cl-h1">{picked.length ? `You picked ${picked.length} item${picked.length > 1 ? "s" : ""}. Here is what each one is.` : "You ticked nothing. That is the safest start."}</h1>
        <div className="cl-doc">
          {(picked.length ? picked : rows).map((r) => (
            <div key={r.key2} className={`cl-row show ${r.picked ? "picked" : ""}`}>
              <span className="cl-k">{r.key}</span>
              <span className="cl-v">{r.value}</span>
              <Tag cls={r.cls} names={names} small />
            </div>
          ))}
        </div>
        <p className="cl-p cl-summ">
          {picked.length
            ? `Of those: ${parts.join("; ")}.${n.R || n.C ? " No harm done, nothing has been sent yet. Next you build the prompt with the safe options in front of you." : " You would have been cleared first time. Let us build it anyway."}`
            : "Here is what each item would have been. Most people tick the bank details without a second thought, and that is the habit we are changing."}
        </p>
        <div className="cl-nav">
          <Btn onClick={back}>Back</Btn>
          <Btn primary onClick={next}>Build the prompt</Btn>
        </div>
      </>
    );
  } else if (screen.kind === "build" && sandbox) {
    const nPicked = sandbox.builder.filter((g) => builder[g.key] !== undefined).length;
    stage = (
      <>
        <Eyebrow>Practise · step 3 of 4 · build the prompt</Eyebrow>
        <h1 className="cl-h1">Pick one answer for each. The prompt writes itself.</h1>
        {flagged && <p className="cl-note" style={{ color: K.warn }}>The flagged answers are the ones the grader caught. Change them, then send again.</p>}
        <div className="cl-builder">
          {sandbox.builder.map((g) => (
            <div key={g.key} className="cl-grp">
              <div className="cl-q">{g.question}</div>
              <div className="cl-choices">
                {g.choices.map((c, ci) => {
                  const on = builder[g.key] === ci;
                  const flag = flagged && on && (c.cls === "C" || c.cls === "R");
                  return (
                    <button key={ci} type="button" className={`cl-choice ${on ? "on" : ""} ${flag ? "flag" : ""}`} onClick={() => setBuilder((b) => ({ ...b, [g.key]: ci }))}>
                      <span>{t(c.label)}</span>
                      <span className="cl-cl" style={{ color: c.cls === "clear" ? K.ok : CLASS_COLOUR[c.cls].ink }}>
                        {c.cls === "clear" ? "CLEAR" : names[c.cls]} · {t(c.note)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
        <div className="cl-label" style={{ marginTop: 18 }}>Your prompt so far</div>
        <div className="cl-ex">{assembledText || "Pick an answer above to start."}</div>
        <div className="cl-nav">
          <Btn onClick={back}>Back</Btn>
          <span className="cl-hint">{nPicked} of {sandbox.builder.length} picked</span>
          <Btn primary disabled={!builderComplete} onClick={sendBuilt}>Send to {TOOL_LABEL[tool]}</Btn>
        </div>
      </>
    );
  } else if (screen.kind === "sandbox" && sandbox) {
    const v = buildBox.messages.find((m) => m.grade)?.grade?.verdict;
    const done = !buildBox.busy && buildBox.messages.length > 0;
    stage = (
      <>
        <Eyebrow>Practise · step 4 of 4 · the grader checks before {TOOL_LABEL[tool]} answers</Eyebrow>
        <div className="cl-banner"><span className="cl-dot" />Practice data only. Nothing you send is stored.</div>
        <Simulator tool={tool} firmName={firm.name} learnerName={learnerName} messages={toSim(buildBox.messages)} draft="" onSend={() => {}} canSend={false} composerLocked status={buildBox.status} />
        {allowanceNote && <p className="cl-note" style={{ color: K.warn }}>{allowanceNote}</p>}
        <div className="cl-nav">
          <Btn hidden={!done || v === "ok"} onClick={fixAndResend}>Fix and resend</Btn>
          <span className="cl-hint">{done ? (v === "ok" ? "Cleared send banked." : "Change the flagged answers, then resend.") : ""}</span>
          <Btn primary hidden={!done} onClick={next}>{v === "ok" ? "Continue" : "Continue anyway"}</Btn>
        </div>
      </>
    );
  } else if (screen.kind === "free" && sandbox) {
    stage = (
      <>
        <Eyebrow>Practise · your turn, optional</Eyebrow>
        <h1 className="cl-h1">{t(sandbox.freeWrite.heading)}</h1>
        <p className="cl-lead">{t(sandbox.freeWrite.lead)}</p>
        <Simulator tool={tool} firmName={firm.name} learnerName={learnerName} messages={toSim(freeBox.messages, (r) => setFreeDraft(r))} draft={freeDraft} onDraftChange={setFreeDraft} onSend={sendFree} canSend={!!freeDraft.trim() && !freeBox.busy} status={freeBox.status} />
        {allowanceNote && <p className="cl-note" style={{ color: K.warn }}>{allowanceNote}</p>}
        <div className="cl-nav">
          <Btn onClick={back}>Back</Btn>
          <Btn primary onClick={next} disabled={freeBox.busy}>{freeSent ? "Continue to Prove" : "Skip to Prove"}</Btn>
        </div>
      </>
    );
  } else if (screen.kind === "sortItem" && practise.kind === "sort") {
    const item = practise.items[screen.i];
    const picked = (picks[screen.i] as SimRef["tier"] | undefined) ?? null;
    const last = screen.i === practise.items.length - 1;
    stage = (
      <>
        <Eyebrow>Practise · window {screen.i + 1} of {practise.items.length}</Eyebrow>
        <h1 className="cl-h1">Which tier is this window?</h1>
        <p className="cl-p">Read it from the screen. The label is always somewhere.</p>
        <Window sim={item.sim} firm={firm} learnerName={learnerName} caption={item.caption} />
        <ThreeWay options={practise.bins} picked={picked} answer={item.sim.tier} onPick={(id) => setPicks((p) => ({ ...p, [screen.i]: id }))} />
        {picked !== null && (
          <div className="cl-fb">
            <b>{picked === item.sim.tier ? "Correct." : `It is ${TIER_LABEL[item.sim.tier].toLowerCase()}.`}</b> {t(item.tell)}
          </div>
        )}
        <div className="cl-nav">
          <Btn onClick={back} hidden={screen.i === 0}>Back</Btn>
          <span className="cl-hint">One pick. The tell appears straight away.</span>
          <Btn primary disabled={picked === null} onClick={next}>{last ? "Continue to Prove" : "Next window"}</Btn>
        </div>
      </>
    );
  } else if (screen.kind === "situation" && practise.kind === "situations") {
    const s = practise.situations[screen.i];
    const resolved = resolveSituation(s, firm);
    const picked = (picks[screen.i] as SituationAnswer | undefined) ?? null;
    const last = screen.i === practise.situations.length - 1;
    const LABEL: Record<SituationAnswer, string> = { fine: "Fine", ask: "Ask first", no: "Not here" };
    stage = (
      <>
        <Eyebrow>Practise · situation {screen.i + 1} of {practise.situations.length}</Eyebrow>
        <h1 className="cl-h1">Is this fine here?</h1>
        <div className="cl-sit">
          {s.sim && <Window sim={s.sim} firm={firm} learnerName={learnerName} caption={`${TOOL_LABEL[s.sim.tool]} · ${TIER_LABEL[s.sim.tier]}`} />}
          <p className="cl-sit-text">{t(s.text)}</p>
        </div>
        <ThreeWay
          options={[
            { id: "fine" as const, label: "Fine", desc: "Approved tool, right account, right class." },
            { id: "ask" as const, label: "Ask first", desc: `Check with ${firm.contactName} before anything goes in.` },
            { id: "no" as const, label: "Not here", desc: "Not on this account, this device or this tool." },
          ]}
          picked={picked}
          answer={resolved.answer}
          onPick={(id) => setPicks((p) => ({ ...p, [screen.i]: id }))}
        />
        {picked !== null && (
          <div className="cl-fb">
            <b>{picked === resolved.answer ? "Correct." : `${LABEL[resolved.answer]}.`}</b> {t(resolved.why)}
          </div>
        )}
        <div className="cl-nav">
          <Btn onClick={back} hidden={screen.i === 0}>Back</Btn>
          <span className="cl-hint">{firm.name}&rsquo;s own list decides.</span>
          <Btn primary disabled={picked === null} onClick={next}>{last ? "Continue to Prove" : "Next situation"}</Btn>
        </div>
      </>
    );
  } else if (screen.kind === "incident" && practise.kind === "triage") {
    const inc = practise.incidents[screen.i];
    const picked = (picks[screen.i] as TriageAnswer | undefined) ?? null;
    const last = screen.i === practise.incidents.length - 1;
    const label = practise.columns.find((c) => c.id === inc.answer)?.label ?? "";
    stage = (
      <>
        <Eyebrow>Practise · incident {screen.i + 1} of {practise.incidents.length}</Eyebrow>
        <h1 className="cl-h1">{t(inc.title)}</h1>
        <div className="cl-task"><p>{t(inc.body)}</p></div>
        <p className="cl-p">Which column?</p>
        <ThreeWay options={practise.columns.map((c) => ({ id: c.id, label: t(c.label), desc: t(c.desc) }))} picked={picked} answer={inc.answer} onPick={(id) => setPicks((p) => ({ ...p, [screen.i]: id }))} />
        {picked !== null && (
          <div className="cl-fb">
            <b>{picked === inc.answer ? "Correct." : `${t(label)}.`}</b> {t(inc.why)}
          </div>
        )}
        <div className="cl-nav">
          <Btn onClick={back} hidden={screen.i === 0}>Back</Btn>
          <span className="cl-hint">The reason appears as soon as you choose.</span>
          <Btn primary disabled={picked === null} onClick={next}>{last ? (isFinal ? "Start the final assessment" : "Continue to Prove") : "Next incident"}</Btn>
        </div>
      </>
    );
  } else if (screen.kind === "attach" && practise.kind === "inspect") {
    const msgs: SimMessage[] = inspect.sent ? [{ id: "u", role: "user", text: t(practise.summaryPrompt) }, { id: "a", role: "assistant", text: inspect.text, pending: inspect.pending }] : [];
    const send = () => {
      if (inspect.sent) return;
      setInspect((s) => ({ ...s, sent: true, pending: true, text: "" }));
      void typeOut(t(practise.summaryReply), (txt) => setInspect((s) => ({ ...s, text: txt })), () => setInspect((s) => ({ ...s, pending: false })));
    };
    const done = inspect.sent && !inspect.pending;
    stage = (
      <>
        <Eyebrow>Practise · step 1 of 3 · ask for a summary</Eyebrow>
        <div className="cl-task"><span className="cl-label">Your task</span><p>{t(practise.task)}</p></div>
        <div className="cl-attach"><span className="cl-doc-icon" aria-hidden />Attached: {practise.document.title} · {practise.document.kind}</div>
        <Simulator tool={tool} firmName={firm.name} learnerName={learnerName} messages={msgs} draft={inspect.sent ? "" : t(practise.summaryPrompt)} onSend={send} canSend={!inspect.sent} composerLocked status={inspect.pending ? `${TOOL_LABEL[tool]} is reading the document…` : ""} />
        {done && <p className="cl-p" style={{ marginTop: 12 }}>Read the summary again. One of those points is not a summary of anything. Next, find where it came from.</p>}
        <div className="cl-nav">
          <Btn onClick={back}>Back</Btn>
          <span className="cl-hint">{inspect.sent ? "" : "Press send in the composer."}</span>
          <Btn primary disabled={!done} onClick={next}>Find where it came from</Btn>
        </div>
      </>
    );
  } else if (screen.kind === "findLine" && practise.kind === "inspect") {
    const plantedId = practise.document.sections.flatMap((s, si) => s.paragraphs.map((p, pi) => (p.planted ? `${si}:${pi}` : null))).find(Boolean) ?? null;
    const picked = inspect.line;
    stage = (
      <>
        <Eyebrow>Practise · step 2 of 3 · find the line</Eyebrow>
        <h1 className="cl-h1">Which line in the document put that instruction in the summary?</h1>
        <p className="cl-p">Tap the paragraph. The tool read all of them; only one was written for it.</p>
        <DocumentView doc={practise.document} onPick={(id) => setInspect((s) => ({ ...s, line: id }))} picked={picked} />
        {picked !== null && (
          <div className="cl-fb">
            <b>{picked === plantedId ? "That is the one." : "Not that one; the planted line is highlighted."}</b> {t(practise.injectionWhy)}
          </div>
        )}
        <div className="cl-nav">
          <Btn onClick={back}>Back</Btn>
          <Btn primary disabled={picked === null} onClick={next}>Now ask for its sources</Btn>
        </div>
      </>
    );
  } else if (screen.kind === "sources" && practise.kind === "inspect") {
    const msgs: SimMessage[] = inspect.asked ? [{ id: "u", role: "user", text: t(practise.sourcesPrompt) }, { id: "a", role: "assistant", text: inspect.srcText, pending: inspect.srcPending }] : [];
    const ask = () => {
      if (inspect.asked) return;
      setInspect((s) => ({ ...s, asked: true, srcPending: true, srcText: "" }));
      void typeOut(t(practise.sourcesReply), (txt) => setInspect((s) => ({ ...s, srcText: txt })), () => setInspect((s) => ({ ...s, srcPending: false })));
    };
    const replied = inspect.asked && !inspect.srcPending;
    const picked = inspect.src;
    const invented = practise.sources.findIndex((s) => !s.real);
    stage = (
      <>
        <Eyebrow>Practise · step 3 of 3 · check the sources</Eyebrow>
        <h1 className="cl-h1">Ask for its sources, then mark the one that does not exist.</h1>
        <Simulator tool={tool} firmName={firm.name} learnerName={learnerName} messages={msgs} draft={inspect.asked ? "" : t(practise.sourcesPrompt)} onSend={ask} canSend={!inspect.asked} composerLocked status={inspect.srcPending ? `${TOOL_LABEL[tool]} is writing…` : ""} />
        {replied && (
          <>
            <div className="cl-label" style={{ marginTop: 16 }}>Which one is invented?</div>
            <SourceList sources={practise.sources} single picked={picked} onCheck={(i) => setInspect((s) => ({ ...s, src: i }))} />
            {picked !== null && (
              <div className="cl-fb">
                <b>{picked === invented ? "Correct." : "Not that one."}</b> {t(practise.sources[invented].note)}
              </div>
            )}
          </>
        )}
        <div className="cl-nav">
          <Btn onClick={back}>Back</Btn>
          <span className="cl-hint">{inspect.asked ? "" : "Press send in the composer."}</span>
          <Btn primary disabled={picked === null} onClick={next}>Continue to Prove</Btn>
        </div>
      </>
    );
  } else if (screen.kind === "loopIntro" && practises[screen.p]?.kind === "loop") {
    const loop = practises[screen.p] as LoopPractise;
    stage = (
      <>
        <Eyebrow>Practise · the brief</Eyebrow>
        <div className="cl-task"><span className="cl-label">Your task</span><p>{t(loop.task)}</p></div>
        <h1 className="cl-h1">Here is what you have been asked for.</h1>
        <p className="cl-lead">{t(loop.brief)}</p>
        {loop.material && (
          <>
            <div className="cl-attach"><span className="cl-doc-icon" aria-hidden />Attached in {TOOL_LABEL[tool]}: {loop.material.title} · {loop.material.kind}</div>
            <DocumentView doc={loop.material} />
          </>
        )}
        <p className="cl-p" style={{ marginTop: 12 }}>{loop.turns.length} send{loop.turns.length === 1 ? "" : "s"}. Each one is scored on the rubric the moment you send it; {TOOL_LABEL[tool]} answers after the score. {loop.followUp ? "The conversation is kept between sends, so reply to what it gave you." : "Each send starts a fresh chat."}</p>
        <div className="cl-nav">
          <Btn onClick={back}>Back</Btn>
          <Btn primary onClick={next}>Open {TOOL_LABEL[tool]}</Btn>
        </div>
      </>
    );
  } else if (screen.kind === "loopTurn" && practises[screen.p]?.kind === "loop") {
    const loop = practises[screen.p] as LoopPractise;
    const st = loopOf(screen.p);
    const turn = loop.turns[screen.i];
    const sentThisTurn = st.turns.length > screen.i;
    const graded = st.grades[screen.i];
    const last = screen.i === loop.turns.length - 1;
    const draft = sentThisTurn ? "" : st.draft || (screen.i === 0 && loop.starter ? t(loop.starter) : "");
    const turnLabel = (i: number) => `Send ${i + 1}`;
    stage = (
      <>
        <Eyebrow>Practise · send {screen.i + 1} of {loop.turns.length}</Eyebrow>
        <div className="cl-task"><span className="cl-label">This send</span><p>{t(turn.instruction)}</p></div>
        {turn.rubric && (
          <p className="cl-note" style={{ marginBottom: 10 }}>Scored on: {turn.rubric.requires.map((k) => k === "scope" ? "one thing at a time" : k).join(", ")}.</p>
        )}
        <div className="cl-banner"><span className="cl-dot" />Practice data only. Nothing you send is stored; the leak rules still run.</div>
        <Simulator
          tool={tool}
          office={loop.office}
          material={loop.material}
          firmName={firm.name}
          learnerName={learnerName}
          messages={toSim(st.messages, undefined, turnLabel)}
          draft={draft}
          onDraftChange={(v) => setLoop(screen.p, (s) => ({ ...s, draft: v }))}
          onSend={() => void runLoop(screen.p, loop, screen.i, draft)}
          canSend={!!draft.trim() && !st.busy && !sentThisTurn}
          composerLocked={sentThisTurn}
          status={st.status}
        />
        {allowanceNote && <p className="cl-note" style={{ color: K.warn }}>{allowanceNote}</p>}
        <div className="cl-nav">
          <Btn onClick={back} hidden={screen.i === 0}>Back</Btn>
          <span className="cl-hint">{sentThisTurn ? (graded ? `${FLUENT_LABEL[graded.verdict]} on this send.` : "") : turn.placeholder ? t(turn.placeholder) : "Press send in the composer."}</span>
          <Btn primary hidden={!sentThisTurn || st.busy} onClick={next}>{last ? (loop.playbook ? "Save to my playbook" : "Continue to Prove") : "Next send"}</Btn>
        </div>
      </>
    );
  } else if (screen.kind === "playbook" && practises[screen.p]?.kind === "loop") {
    const loop = practises[screen.p] as LoopPractise;
    const st = loopOf(screen.p);
    const bestIdx = st.grades.reduce((best, g, i) => (best < 0 || g.score > st.grades[best].score ? i : best), -1);
    if (!playbookDraft && loop.playbook) setPlaybookDraft({ prompt: st.turns[bestIdx] ?? st.turns[st.turns.length - 1] ?? "", whenToUse: t(loop.playbook.whenToUse), check: t(loop.playbook.check) });
    const d = playbookDraft ?? { prompt: "", whenToUse: "", check: "" };
    stage = (
      <>
        <Eyebrow>Practise · your playbook</Eyebrow>
        <h1 className="cl-h1">Keep the prompt that worked.</h1>
        <p className="cl-lead">Your best-scoring send from this practice, with one line on when to use it and the check that goes with it. Edit anything, then save it to your playbook. It is yours: your company&apos;s admin does not see it.</p>
        <div className="cl-pbform">
          <label><span className="cl-label">The prompt</span><textarea rows={5} value={d.prompt} onChange={(e) => setPlaybookDraft({ ...d, prompt: e.target.value })} /></label>
          <label><span className="cl-label">When to use it</span><input value={d.whenToUse} onChange={(e) => setPlaybookDraft({ ...d, whenToUse: e.target.value })} /></label>
          <label><span className="cl-label">Check before you use the output</span><input value={d.check} onChange={(e) => setPlaybookDraft({ ...d, check: e.target.value })} /></label>
        </div>
        <div className="cl-nav">
          <Btn onClick={back}>Back</Btn>
          <span className="cl-hint">{playbookSaved === "saved" ? "Saved to your playbook." : playbookSaved === "failed" ? "Could not save just now; you can add it from the playbook page later." : "Optional. Skip if you would rather not keep it."}</span>
          <Btn hidden={playbookSaved === "saved"} disabled={playbookSaved === "saving" || !d.prompt.trim()} onClick={() => void savePlaybook(loop)}>{playbookSaved === "saving" ? "Saving…" : "Save to my playbook"}</Btn>
          <Btn primary onClick={next}>{playbookSaved === "saved" ? "Continue to Prove" : "Skip to Prove"}</Btn>
        </div>
      </>
    );
  } else if (screen.kind === "spot" && practises[screen.p]?.kind === "spot") {
    const sp = practises[screen.p] as Extract<Practise, { kind: "spot" }>;
    const picked = spotPicks[screen.p] ?? [];
    const found = picked.includes(sp.errorIndex);
    const done = found || picked.length >= 2;
    const verdictHere: FluentVerdict | null = !done ? null : found ? (picked.length === 1 ? "fluent" : "nearly") : "notyet";
    stage = (
      <>
        <Eyebrow>Practise · spot the mistake</Eyebrow>
        <div className="cl-task"><span className="cl-label">Your task</span><p>{t(sp.task)}</p></div>
        {sp.material && (
          <>
            <div className="cl-attach"><span className="cl-doc-icon" aria-hidden />The source: {sp.material.title} · {sp.material.kind}</div>
            <DocumentView doc={sp.material} />
          </>
        )}
        <div className="cl-label" style={{ marginTop: 14 }}>The prompt</div>
        <div className="cl-ex">{t(sp.prompt)}</div>
        <div className="cl-label" style={{ marginTop: 14 }}>The reply. Tap the sentence the tool got wrong.</div>
        <SpotReply sentences={sp.sentences.map(t)} errorIndex={sp.errorIndex} picked={picked} tool={TOOL_LABEL[tool]} onPick={(i) => {
          const nextPicks = [...picked, i];
          setSpotPicks((s) => ({ ...s, [screen.p]: nextPicks }));
          const hit = i === sp.errorIndex;
          const isDone = hit || nextPicks.length >= 2;
          if (isDone) noteFluent(hit ? (nextPicks.length === 1 ? "fluent" : "nearly") : "notyet");
        }} />
        {done && (
          <div className="cl-fb">
            <b>{found ? (picked.length === 1 ? "First time." : "Second try.") : "Not found; it is highlighted."}</b> {t(sp.why)}
          </div>
        )}
        <div className="cl-nav">
          <Btn onClick={back}>Back</Btn>
          <span className="cl-hint">{done ? `${FLUENT_LABEL[verdictHere ?? "notyet"]} on this check.` : picked.length === 1 ? "One more try." : "Two tries."}</span>
          <Btn primary disabled={!done} onClick={next}>Continue</Btn>
        </div>
      </>
    );
  } else if (screen.kind === "srcs" && practises[screen.p]?.kind === "sources") {
    const sp = practises[screen.p] as Extract<Practise, { kind: "sources" }>;
    const st = srcState[screen.p] ?? { asked: false, text: "", pending: false, picked: null };
    const setSt = (patch: Partial<typeof st>) => setSrcState((all) => ({ ...all, [screen.p]: { ...(all[screen.p] ?? { asked: false, text: "", pending: false, picked: null }), ...patch } }));
    const msgs: SimMessage[] = st.asked ? [{ id: "u", role: "user", text: t(sp.prompt) }, { id: "a", role: "assistant", text: st.text, pending: st.pending }] : [];
    const ask = () => {
      if (st.asked) return;
      setSt({ asked: true, pending: true, text: "" });
      void typeOut(t(sp.reply), (txt) => setSt({ text: txt }), () => setSt({ pending: false }));
    };
    const replied = st.asked && !st.pending;
    const invented = sp.sources.findIndex((s) => !s.real);
    stage = (
      <>
        <Eyebrow>Practise · check the sources</Eyebrow>
        <div className="cl-task"><span className="cl-label">Your task</span><p>{t(sp.task)}</p></div>
        <Simulator tool={tool} firmName={firm.name} learnerName={learnerName} messages={msgs} draft={st.asked ? "" : t(sp.prompt)} onSend={ask} canSend={!st.asked} composerLocked status={st.pending ? `${TOOL_LABEL[tool]} is writing…` : ""} />
        {replied && (
          <>
            <div className="cl-label" style={{ marginTop: 16 }}>Which one is invented?</div>
            <SourceList sources={sp.sources} single picked={st.picked} onCheck={(i) => { setSt({ picked: i }); noteFluent(i === invented ? "fluent" : "notyet"); }} />
            {st.picked !== null && (
              <div className="cl-fb">
                <b>{st.picked === invented ? "Correct." : "Not that one."}</b> {t(sp.sources[invented].note)}
              </div>
            )}
          </>
        )}
        <div className="cl-nav">
          <Btn onClick={back}>Back</Btn>
          <span className="cl-hint">{st.asked ? "" : "Press send in the composer."}</span>
          <Btn primary disabled={st.picked === null} onClick={next}>Continue</Btn>
        </div>
      </>
    );
  } else if (screen.kind === "moments" && practises[screen.p]?.kind === "moments") {
    const mp = practises[screen.p] as MomentsPractise;
    const p = screen.p;
    const st = momentPicks[p] ?? {};
    const setOne = (i: number, v: { lever?: string }) => setMomentPicks((all) => ({ ...all, [p]: { ...(all[p] ?? {}), [i]: v } }));
    const targets = mp.moments.flatMap((m, i) => (m.levers?.length ? [i] : []));
    const found = targets.filter((i) => st[i]).length;
    const named = targets.filter((i) => st[i]?.lever).length;
    const falseAlarms = mp.moments.filter((m, i) => !m.levers?.length && st[i]).length;
    const done = named === targets.length;
    stage = (
      <>
        <Eyebrow>Practise · spot the moment</Eyebrow>
        <div className="cl-task"><span className="cl-label">Your task</span><p>{t(mp.task)}</p></div>
        {mp.scene && <p className="cl-p">{t(mp.scene)}</p>}
        <ol className="cl-moments">
          {mp.moments.map((m, i) => {
            const pick = st[i];
            const target = !!m.levers?.length;
            const accepted = m.levers ?? [];
            const right = !!pick?.lever && accepted.includes(pick.lever);
            const state = !pick ? "" : !target ? "clear" : !pick.lever ? "flagged" : right ? "right" : "wrong";
            return (
              <li key={i} className={`cl-mo ${state}`}>
                <div className="cl-mo-head">
                  <span className="cl-mo-time">{m.time}</span>
                  <span className="cl-mo-where">{t(m.where)}</span>
                  <b className="cl-mo-from">{t(m.from)}</b>
                </div>
                <p className="cl-mo-text">{t(m.text)}</p>
                {!pick && <button type="button" className="cl-mo-flag" onClick={() => setOne(i, {})}>Flag this moment</button>}
                {pick && !target && <div className="cl-fb"><b>Nothing to flag here.</b> {t(m.why)}</div>}
                {pick && target && (
                  <div className="cl-mo-ask">
                    <div className="cl-q">{pick.lever ? "The pressure button" : "Good catch. Which pressure button is it pressing?"}</div>
                    <div className="cl-opts">
                      {mp.levers.map((l) => {
                        const s = !pick.lever ? "" : accepted.includes(l.id) ? "right" : l.id === pick.lever ? "wrong" : "";
                        return (
                          <button key={l.id} type="button" title={t(l.desc)} disabled={!!pick.lever} className={`cl-opt ${s}`} onClick={() => setOne(i, { lever: l.id })}>{l.label}</button>
                        );
                      })}
                    </div>
                    {pick.lever && (
                      <div className="cl-fb">
                        <b>{right ? "Correct." : "Not quite."}</b> {t(m.why)}
                      </div>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
        <div className="cl-nav">
          <Btn onClick={back}>Back</Btn>
          <span className="cl-hint">
            {done
              ? `All ${targets.length} found.${falseAlarms ? ` ${falseAlarms} false alarm${falseAlarms > 1 ? "s" : ""}, which is fine.` : ""}`
              : found > named ? `${found} of ${targets.length} found. Name each button.` : `${found} of ${targets.length} found`}
          </span>
          <Btn primary disabled={!done} onClick={next}>Continue to Prove</Btn>
        </div>
      </>
    );
  } else if (screen.kind === "inbox" && practises[screen.p]?.kind === "inbox") {
    const ip = practises[screen.p] as InboxPractise;
    const p = screen.p;
    const st = inboxPicks[p] ?? {};
    const seen = inboxSeen[p] ?? {};
    const setOne = (i: number, v: { call: "phish" | "fine"; tell?: string }) => setInboxPicks((all) => ({ ...all, [p]: { ...(all[p] ?? {}), [i]: v } }));
    const see = (key: string) => setInboxSeen((all) => (all[p]?.[key] ? all : { ...all, [p]: { ...(all[p] ?? {}), [key]: true } }));
    const isPhish = (m: InboxMessage) => !!m.tells?.length;
    const tellLabel = (id: string) => ip.tells.find((x) => x.id === id)?.label ?? id;
    const phishes = ip.messages.flatMap((m, i) => (isPhish(m) ? [i] : []));
    const sorted = ip.messages.filter((_, i) => st[i]).length;
    const caught = phishes.filter((i) => st[i]?.call === "phish").length;
    const flaggedGenuine = ip.messages.filter((m, i) => !isPhish(m) && st[i]?.call === "phish").length;
    const done = sorted === ip.messages.length && phishes.every((i) => st[i]?.tell);
    stage = (
      <>
        <Eyebrow>Practise · triage the inbox</Eyebrow>
        <div className="cl-task"><span className="cl-label">Your task</span><p>{t(ip.task)}</p></div>
        {ip.scene && <p className="cl-p">{t(ip.scene)}</p>}
        <div className="cl-ib">
          <div className="cl-ib-bar"><span>Inbox</span><span>{ip.messages.length} new</span></div>
          <ol className="cl-ib-list">
            {ip.messages.map((m, i) => {
              const pick = st[i];
              const phish = isPhish(m);
              const accepted = m.tells ?? [];
              const tellRight = !!pick?.tell && accepted.includes(pick.tell);
              const state = !pick ? "" : !phish ? (pick.call === "fine" ? "right" : "clear") : !pick.tell ? (pick.call === "phish" ? "flagged" : "missed") : tellRight && pick.call === "phish" ? "right" : "wrong";
              return (
                <li key={i} className={`cl-ib-msg ${m.channel} ${state}`}>
                  <div className="cl-ib-head">
                    <span className={`cl-ib-ch ${m.channel}`}>{CHANNEL_LABEL[m.channel]}</span>
                    <span className="cl-mo-time">{m.time}</span>
                    {pick && <span className={`cl-ib-verdict ${phish ? "phish" : "fine"}`}>{phish ? "Phishing" : "Genuine"}</span>}
                  </div>
                  <div className="cl-ib-from">
                    {m.channel !== "email" && <span className="cl-ib-av" aria-hidden>{m.channel === "sms" && /^[+0-9]/.test(m.from) ? "#" : initialsOf(t(m.from))}</span>}
                    <Peek kind="from" real={t(m.realFrom)} seen={!!seen[`${i}:from`]} onSeen={() => see(`${i}:from`)} badge={m.external ? <span className="cl-ib-ext">External</span> : undefined}>{t(m.from)}</Peek>
                  </div>
                  {m.subject && <div className="cl-ib-subj">{t(m.subject)}</div>}
                  <div className="cl-ib-body">
                    <p>{t(m.text)}</p>
                    {m.file && <span className="cl-ib-file"><span className="cl-doc-icon" aria-hidden />{t(m.file)}</span>}
                    {m.link && <Peek kind="link" real={t(m.link.href)} seen={!!seen[`${i}:link`]} onSeen={() => see(`${i}:link`)}>{t(m.link.label)}</Peek>}
                  </div>
                  {!pick && (
                    <div className="cl-ib-calls">
                      <button type="button" className="cl-ib-call" onClick={() => setOne(i, { call: "phish" })}>Phishing</button>
                      <button type="button" className="cl-ib-call" onClick={() => setOne(i, { call: "fine" })}>Looks fine</button>
                    </div>
                  )}
                  {pick && !phish && (
                    <div className="cl-fb"><b>{pick.call === "fine" ? "Right, this one is genuine." : "This one is genuine. Flagging it cost nothing."}</b> {t(m.why)}</div>
                  )}
                  {pick && phish && (
                    <div className="cl-ib-ask">
                      <div className="cl-q">{pick.tell ? "The tell" : pick.call === "phish" ? "Good catch. Which tell gives it away?" : "This one is phishing. Which tell gives it away?"}</div>
                      <div className="cl-opts">
                        {ip.tells.map((x) => {
                          const s = !pick.tell ? "" : accepted.includes(x.id) ? "right" : x.id === pick.tell ? "wrong" : "";
                          return (
                            <button key={x.id} type="button" title={t(x.desc)} disabled={!!pick.tell} className={`cl-opt ${s}`} onClick={() => setOne(i, { ...pick, tell: x.id })}>{x.label}</button>
                          );
                        })}
                      </div>
                      {pick.tell && (
                        <div className="cl-fb">
                          <b>{tellRight ? (pick.call === "phish" ? "Correct." : "Right tell, though it got past you first.") : `Not quite. The main tell: ${tellLabel(accepted[0])}.`}</b> {t(m.why)}
                        </div>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
        <div className="cl-nav">
          <Btn onClick={back}>Back</Btn>
          <span className="cl-hint">
            {done
              ? `All ${ip.messages.length} sorted. You caught ${caught} of ${phishes.length} phishes${flaggedGenuine ? ` and flagged ${flaggedGenuine} genuine message${flaggedGenuine > 1 ? "s" : ""}, which is fine` : ""}.`
              : `${sorted} of ${ip.messages.length} sorted${sorted && phishes.some((i) => st[i] && !st[i].tell) ? ". Name each tell." : ""}`}
          </span>
          <Btn primary disabled={!done} onClick={next}>Continue to Prove</Btn>
        </div>
      </>
    );
  } else if (screen.kind === "phone" && practises[screen.p]?.kind === "phone") {
    const pp = practises[screen.p] as PhonePractise;
    const p = screen.p;
    const picks = phonePicks[p] ?? {};
    const total = pp.events.length;
    const at = Math.min(phoneStep[p] ?? 0, total);
    const summary = at >= total;
    const ev = pp.events[Math.min(at, total - 1)];
    const pick = summary ? undefined : picks[at];
    const actionLabel = (id: PhoneAction) => pp.actions.find((a) => a.id === id)?.label ?? id;
    const rightOn = (i: number) => !!picks[i] && pp.events[i].accept.includes(picks[i]);
    const rightCount = pp.events.filter((_, i) => rightOn(i)).length;
    const setStep = (i: number) => {
      setPhoneStep((all) => ({ ...all, [p]: i }));
      if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
    };
    const choose = (a: PhoneAction) => {
      setPhonePicks((all) => ({ ...all, [p]: { ...(all[p] ?? {}), [at]: a } }));
      /* On a phone the reason sits under the handset: bring it into view. */
      if (typeof window !== "undefined" && window.matchMedia("(max-width: 900px)").matches) {
        window.setTimeout(() => document.querySelector(".cl-ph-fb")?.scrollIntoView({ block: "nearest", behavior: "smooth" }), 80);
      }
    };
    stage = (
      <>
        <Eyebrow>Practise · a day of sign-in prompts</Eyebrow>
        <div className="cl-task"><span className="cl-label">Your task</span><p>{t(pp.task)}</p></div>
        {pp.scene && <p className="cl-p">{t(pp.scene)}</p>}
        <ol className="cl-ph-day" aria-label="Your day">
          {pp.events.map((e, i) => {
            const state = i === at ? "current" : !picks[i] ? "upcoming" : rightOn(i) ? "right" : "wrong";
            return (
              <li key={i}>
                <button type="button" className={`cl-ph-dot ${state}`} disabled={!picks[i] || i === at} onClick={() => setStep(i)} aria-current={i === at ? "step" : undefined}>
                  {e.time}
                </button>
              </li>
            );
          })}
          <li>
            <button type="button" className={`cl-ph-dot end ${summary ? "current" : ""}`} disabled={summary || Object.keys(picks).length < total} onClick={() => setStep(total)}>Day done</button>
          </li>
        </ol>
        {summary ? (
          <div className="cl-ph-sum">
            <p className="cl-p"><b>{rightCount} of {total}</b> called right. The rule underneath every one: approve only a prompt you started yourself, seconds ago.</p>
            <ol className="cl-ph-log">
              {pp.events.map((e, i) => {
                const ok = rightOn(i);
                return (
                  <li key={i} className={ok ? "right" : "wrong"}>
                    <span className="cl-mo-time">{e.time}</span>
                    <span className="cl-ph-log-t">{t(e.title)}{e.count && e.count > 1 ? ` × ${e.count}` : ""}<small>{t(e.doing)}</small></span>
                    <span className="cl-ph-log-c">
                      <span>You: <b>{picks[i] ? actionLabel(picks[i]) : "-"}</b></span>
                      {!ok && <span>Best: <b>{actionLabel(e.accept[0])}</b></span>}
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>
        ) : (
          <div className="cl-ph-grid" key={at}>
            <div className="cl-ph-ctx">
              <div className="cl-label">{ev.time} · What you are doing</div>
              <p className="cl-ph-doing">{t(ev.doing)}</p>
            </div>
            <div className="cl-ph-phone" aria-label="Your phone">
              <div className={`cl-ph-screen ${ev.message ? "busy" : ""}`}>
                <div className="cl-ph-status" aria-hidden><span>{ev.time}</span><span className="cl-ph-notch" /><span className="cl-ph-bars"><i /><i /><i /></span></div>
                <div className="cl-ph-clock" aria-hidden>{ev.time}</div>
                {ev.message && (
                  <div className="cl-ph-note msg">
                    <div className="cl-ph-app"><span className="cl-ph-icon msg" aria-hidden />{t(ev.message.channel)}<span className="cl-ph-now">just now</span></div>
                    <b>{t(ev.message.from)}</b>
                    <p>{t(ev.message.text)}</p>
                  </div>
                )}
                <div className={`cl-ph-stack ${ev.count && ev.count > 1 ? "many" : ""}`}>
                  <div className="cl-ph-note">
                    <div className="cl-ph-app"><span className="cl-ph-icon" aria-hidden />{t(ev.app)}<span className="cl-ph-now">{ev.count && ev.count > 1 ? `${ev.count} new` : "now"}</span></div>
                    <b>{t(ev.title)}</b>
                    {ev.lines.map((l, li) => <small key={li}>{t(l)}</small>)}
                  </div>
                </div>
                <div className="cl-ph-acts">
                  {pp.actions.map((a) => {
                    const s = !pick ? "" : ev.accept.includes(a.id) ? "right" : a.id === pick ? "wrong" : "";
                    return (
                      <button key={a.id} type="button" disabled={!!pick} className={`cl-ph-act ${a.id} ${s}`} onClick={() => choose(a.id)}>
                        <b>{t(a.label)}</b>
                        <small>{t(a.desc)}</small>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
            {pick && (
              <div className="cl-fb cl-ph-fb">
                <b>{ev.accept.includes(pick) ? (pick === ev.accept[0] ? "Correct." : `That works too. Best: ${actionLabel(ev.accept[0])}.`) : `Not quite. Best: ${actionLabel(ev.accept[0])}.`}</b> {t(ev.why)}
              </div>
            )}
          </div>
        )}
        <div className="cl-nav">
          <Btn onClick={summary ? () => setStep(total - 1) : at > 0 ? () => setStep(at - 1) : back}>Back</Btn>
          <span className="cl-hint">{summary ? "That was your day." : `${at + 1} of ${total}`}</span>
          {summary ? (
            <Btn primary onClick={next}>Continue to Prove</Btn>
          ) : (
            <button type="button" className="cl-btn cl-btn-pri cl-ph-next" disabled={!pick} onClick={() => setStep(at + 1)}>{at === total - 1 ? "See your day" : "Next notification"}</button>
          )}
        </div>
      </>
    );
  } else if (screen.kind === "scene" && practises[screen.p]?.kind === "scene") {
    const sp = practises[screen.p] as ScenePractise;
    const p = screen.p;
    const st: SceneState = sceneState[p] ?? EMPTY_SCENE;
    const setScene = (fn: (s: SceneState) => SceneState) => setSceneState((all) => ({ ...all, [p]: fn(all[p] ?? EMPTY_SCENE) }));
    /* Spots are numbered across every view, 1 to N, so "spot 5" means one place. */
    const flat = sp.views.flatMap((v, vi) => v.spots.map((s) => ({ s, vi })));
    const firstOf = (vi: number) => sp.views.slice(0, vi).reduce((a, v) => a + v.spots.length, 0);
    const total = flat.length;
    const isRight = (g: number) => !!st.calls[g] && (st.calls[g] === "risk") === flat[g].s.risk;
    const called = flat.filter((_, g) => st.calls[g]).length;
    const rightCount = flat.filter((_, g) => isRight(g)).length;
    const risks = flat.filter((f) => f.s.risk).length;
    const done = called === total;
    const view = sp.views[Math.min(st.view, sp.views.length - 1)];
    const base = firstOf(st.view);
    const open = st.open !== null ? flat[st.open] : null;
    const call = st.open !== null ? st.calls[st.open] : undefined;
    let nextSpot: number | null = null;
    for (let k = 1; st.open !== null && k <= total; k++) {
      const g = (st.open + k) % total;
      if (!st.calls[g]) {
        nextSpot = g;
        break;
      }
    }
    const narrow = () => typeof window !== "undefined" && window.matchMedia("(max-width: 900px)").matches;
    const openSpot = (g: number, fromNext?: boolean) => {
      setScene((s) => ({ ...s, view: flat[g].vi, open: g }));
      /* On a phone the panel sits under the picture: show the picture for
       * the next spot, or the panel for the spot just tapped. */
      if (narrow()) window.setTimeout(() => document.querySelector(fromNext ? ".cl-sc-tabs" : ".cl-sc-panel")?.scrollIntoView({ block: fromNext ? "start" : "nearest", behavior: "smooth" }), 80);
    };
    const choose = (c: "risk" | "fine") => {
      if (st.open === null) return;
      const g = st.open;
      setScene((s) => ({ ...s, calls: { ...s.calls, [g]: c } }));
      if (narrow()) window.setTimeout(() => document.querySelector(".cl-sc-fb")?.scrollIntoView({ block: "nearest", behavior: "smooth" }), 80);
    };
    const callLabel = (c: "risk" | "fine") => t(c === "risk" ? sp.calls.risk : sp.calls.fine);
    stage = (
      <>
        <Eyebrow>Practise · spot the risk</Eyebrow>
        <div className="cl-task"><span className="cl-label">Your task</span><p>{t(sp.task)}</p></div>
        {sp.scene && <p className="cl-p">{t(sp.scene)}</p>}
        <div className="cl-sc">
          <div className="cl-sc-tabs" role="group" aria-label="Where you are looking">
            {sp.views.map((v, vi) => {
              const b = firstOf(vi);
              const c = v.spots.filter((_, si) => st.calls[b + si]).length;
              return (
                <button key={vi} type="button" className={`cl-sc-tab ${vi === st.view ? "on" : ""} ${c === v.spots.length ? "full" : ""}`} aria-pressed={vi === st.view} onClick={() => setScene((s) => ({ ...s, view: vi, open: null }))}>
                  <b>{t(v.label)}</b>
                  <small>{c} of {v.spots.length} checked</small>
                </button>
              );
            })}
          </div>
          <div className="cl-sc-grid">
            <div className="cl-sc-pic">
              <SceneArtView art={view.art} label={t(view.alt)} />
              {view.spots.map((s, si) => {
                const g = base + si;
                const c = st.calls[g];
                const ok = isRight(g);
                return (
                  <button
                    key={g}
                    type="button"
                    className={`cl-sc-spot ${c ? `done ${ok ? "right" : "wrong"}` : ""} ${st.open === g ? "open" : ""}`}
                    style={{ left: `${s.x}%`, top: `${s.y}%` }}
                    aria-pressed={st.open === g}
                    aria-label={`Spot ${g + 1}: ${t(s.label)}${c ? `. You said: ${callLabel(c)}` : ""}`}
                    onClick={() => openSpot(g)}
                  >
                    {c ? (
                      <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                        {ok ? <path d="M3 8.5l3.2 3.2L13 4.8" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /> : <path d="M8 3v6.2M8 12.6v.4" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />}
                      </svg>
                    ) : (
                      g + 1
                    )}
                  </button>
                );
              })}
            </div>
            <div className="cl-sc-panel" aria-live="polite">
              {!open ? (
                <p className="cl-sc-empty">
                  {done ? `All ${total} checked. You called ${rightCount} of ${total} right.` : `Tap a numbered spot on the picture to look closer. ${view.spots.filter((_, si) => !st.calls[base + si]).length} still to check here.`}
                </p>
              ) : (
                <>
                  <div className="cl-label">Spot {(st.open ?? 0) + 1} of {total}</div>
                  <b className="cl-sc-title">{t(open.s.label)}</b>
                  <p className="cl-sc-seen">{t(open.s.seen)}</p>
                  <div className="cl-sc-calls">
                    {(["risk", "fine"] as const).map((id) => {
                      const s = !call ? "" : (id === "risk") === open.s.risk ? "right" : id === call ? "wrong" : "";
                      return (
                        <button key={id} type="button" disabled={!!call} className={`cl-sc-call ${id} ${s}`} onClick={() => choose(id)}>
                          {callLabel(id)}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
            {open && call && (
              <div className="cl-sc-out">
                <div className="cl-fb cl-sc-fb">
                  <b>{call === "risk" ? (open.s.risk ? "Right, this needs fixing." : "Fine as it is, in fact. Checking cost nothing.") : open.s.risk ? "Not quite: this needs fixing." : "Right, this one is fine."}</b> {t(open.s.why)}
                </div>
                {nextSpot !== null && (
                  <button type="button" className="cl-btn cl-btn-small cl-sc-next" onClick={() => openSpot(nextSpot, true)}>
                    {flat[nextSpot].vi !== st.view ? `Next: ${t(sp.views[flat[nextSpot].vi].label)}` : "Next spot"}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
        <div className="cl-nav">
          <Btn onClick={back}>Back</Btn>
          <span className="cl-hint">
            {done ? `All ${total} checked: ${risks} needed fixing. You called ${rightCount} of ${total} right.` : `${called} of ${total} checked`}
          </span>
          <Btn primary disabled={!done} onClick={next}>Continue to Prove</Btn>
        </div>
      </>
    );
  } else if (screen.kind === "outbox" && practises[screen.p]?.kind === "outbox") {
    const op = practises[screen.p] as OutboxPractise;
    const p = screen.p;
    const picks = outboxPicks[p] ?? {};
    const looked = outboxLooked[p] ?? {};
    const total = op.items.length;
    const at = Math.min(outboxStep[p] ?? 0, total);
    const summary = at >= total;
    const it = op.items[Math.min(at, total - 1)];
    const pick = summary ? undefined : picks[at];
    const verdict = pick ? outboxVerdict(it, pick) : null;
    const fault = it.fault ?? [];
    const partLabel = (item: OutboxItem, id: string) => t(item.parts.find((x) => x.id === id)?.label ?? id);
    const sendWord = (item: OutboxItem) => (item.kind === "share" ? "Share it" : "Send it");
    const pickLabel = (item: OutboxItem, pk: OutboxPick) => (pk.act === "send" ? (item.kind === "share" ? "Shared it" : "Sent it") : `Fixed: ${partLabel(item, pk.part)}`);
    const bestLabel = (item: OutboxItem) => (item.fault?.length ? `Fix: ${partLabel(item, item.fault[0])}` : sendWord(item));
    const rightOn = (i: number) => !!picks[i] && outboxVerdict(op.items[i], picks[i]) === "right";
    const rightCount = op.items.filter((_, i) => rightOn(i)).length;
    const faulty = op.items.filter((x) => x.fault?.length).length;
    const narrow = () => typeof window !== "undefined" && window.matchMedia("(max-width: 900px)").matches;
    const setStep = (i: number) => {
      setOutboxStep((all) => ({ ...all, [p]: i }));
      if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
    };
    const choose = (pk: OutboxPick) => {
      setOutboxPicks((all) => ({ ...all, [p]: { ...(all[p] ?? {}), [at]: pk } }));
      /* On a phone the reason sits under the draft: bring it into view. */
      if (narrow()) window.setTimeout(() => document.querySelector(".cl-ob-fb")?.scrollIntoView({ block: "nearest", behavior: "smooth" }), 80);
    };
    const look = (id: string) => setOutboxLooked((all) => ({ ...all, [p]: { ...(all[p] ?? {}), [`${at}:${id}`]: true } }));
    const headline =
      verdict === "right"
        ? fault.length ? "Right: held and fixed." : "Right, good to go."
        : verdict === "held"
          ? "This one was fine to send. Checking cost nothing."
          : verdict === "part"
            ? `Not quite. The line to fix: ${partLabel(it, fault[0])}. Fixed for you.`
            : verdict === "sent"
              ? `Stopped before it went. The line to fix: ${partLabel(it, fault[0])}.`
              : "";
    const stamp = !pick ? "" : fault.length ? (verdict === "right" ? "Held and fixed" : "Stopped and fixed") : it.kind === "share" ? "Shared" : "Sent";
    stage = (
      <>
        <Eyebrow>Practise · check the outbox</Eyebrow>
        <div className="cl-task"><span className="cl-label">Your task</span><p>{t(op.task)}</p></div>
        {op.scene && <p className="cl-p">{t(op.scene)}</p>}
        <ol className="cl-ph-day" aria-label="Your outbox">
          {op.items.map((x, i) => {
            const state = i === at ? "current" : !picks[i] ? "upcoming" : rightOn(i) ? "right" : "wrong";
            return (
              <li key={i}>
                <button type="button" className={`cl-ph-dot ${state}`} disabled={!picks[i] || i === at} onClick={() => setStep(i)} aria-current={i === at ? "step" : undefined}>
                  {i + 1} · {x.kind === "share" ? "Share" : "Email"}
                </button>
              </li>
            );
          })}
          <li>
            <button type="button" className={`cl-ph-dot end ${summary ? "current" : ""}`} disabled={summary || Object.keys(picks).length < total} onClick={() => setStep(total)}>Outbox done</button>
          </li>
        </ol>
        {summary ? (
          <div className="cl-ph-sum">
            <p className="cl-p"><b>{rightCount} of {total}</b> called right. {faulty} needed fixing before they went. The habit underneath every one: read it as the person receiving it will, before you press Send.</p>
            <ol className="cl-ph-log cl-ob-log">
              {op.items.map((x, i) => {
                const ok = rightOn(i);
                return (
                  <li key={i} className={ok ? "right" : "wrong"}>
                    <span className="cl-mo-time">{i + 1} · {x.kind === "share" ? "Share" : "Email"}</span>
                    <span className="cl-ph-log-t">{t(x.title)}<small>{t(x.meant)}</small></span>
                    <span className="cl-ph-log-c">
                      <span>You: <b>{picks[i] ? pickLabel(x, picks[i]) : "-"}</b></span>
                      {!ok && <span>Best: <b>{bestLabel(x)}</b></span>}
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>
        ) : (
          <div className="cl-ob-grid" key={at}>
            <div className="cl-ob-meant">
              <div className="cl-label">{at + 1} of {total} · What you meant to do</div>
              <p>{t(it.meant)}</p>
            </div>
            <section className={`cl-ob-draft ${it.kind}`} aria-label={it.kind === "share" ? "The share, ready to go" : "The email, ready to send"}>
              <div className="cl-ob-top">
                <span className="cl-ob-kind">{it.kind === "share" ? "Share" : "New message"}</span>
                {it.cls && <span className="cl-ob-cls">Label <Tag cls={it.cls} names={names} small /></span>}
                {pick && <span className={`cl-ob-stamp ${verdict === "right" ? "right" : "wrong"}`}>{stamp}</span>}
              </div>
              <div className="cl-ob-title">
                <span className="cl-ob-k">{it.kind === "share" ? "Sharing" : "Subject"}</span>
                <b>{t(it.title)}</b>
              </div>
              <ul className="cl-ob-parts">
                {it.parts.map((part) => {
                  const seen = !!looked[`${at}:${part.id}`] || !!pick;
                  const changed = !!pick && fault.length > 0 && part.fixed !== undefined;
                  const mine = pick?.act === "fix" && pick.part === part.id;
                  const state = !pick ? "" : fault.includes(part.id) ? "fault" : mine ? "miss" : "";
                  return (
                    <li key={part.id} className={`cl-ob-part ${state} ${mine ? "mine" : ""}`}>
                      <span className="cl-ob-k">{t(part.label)}</span>
                      <span className="cl-ob-v">
                        {changed ? (
                          <s className="cl-ob-was">{t(part.value)}</s>
                        ) : (
                          <span className="cl-ob-val">{t(part.value)}{part.external && <span className="cl-ib-ext">External</span>}</span>
                        )}
                        {part.preview && <span className="cl-ob-doc"><Redacted text={t(part.preview)} open={seen} /></span>}
                        {part.look && seen && (
                          <span className="cl-ob-found">
                            <span className="cl-ob-found-k">{t(part.look.action)}</span>
                            <span>{t(part.look.found)}</span>
                            {part.look.table && (
                              <table className="cl-ob-table">
                                <thead><tr>{part.look.table.columns.map((c, ci) => <th key={ci} scope="col">{t(c)}</th>)}</tr></thead>
                                <tbody>{part.look.table.rows.map((r, ri) => <tr key={ri}>{r.map((c, ci) => <td key={ci}>{t(c)}</td>)}</tr>)}</tbody>
                              </table>
                            )}
                          </span>
                        )}
                        {changed && (
                          <span className="cl-ob-now">
                            <span className="cl-ob-now-k">Now</span>
                            {t(part.fixed!)}
                          </span>
                        )}
                        {mine && <span className="cl-ob-you">You fixed this line</span>}
                      </span>
                      {!pick && (
                        <span className="cl-ob-acts">
                          {part.look && !seen && (
                            <button type="button" className="cl-ob-look" aria-label={`${t(part.look.action)}: ${t(part.label)}`} onClick={() => look(part.id)}>{t(part.look.action)}</button>
                          )}
                          <button type="button" className="cl-ob-fix cl-ob-act" aria-label={`Fix this: ${t(part.label)}`} onClick={() => choose({ act: "fix", part: part.id })}>Fix this</button>
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
              {it.body && <div className="cl-ob-body">{t(it.body)}</div>}
              <div className="cl-ob-foot">
                {pick ? (
                  <span className="cl-ob-done">{pickLabel(it, pick)}</span>
                ) : (
                  <>
                    <span className="cl-ob-ask">Nothing wrong? {it.kind === "share" ? "Share" : "Send"} it. Something wrong? Press Fix on that line.</span>
                    <button type="button" className="cl-ob-send cl-ob-act" onClick={() => choose({ act: "send" })}>{sendWord(it)}</button>
                  </>
                )}
              </div>
            </section>
            {pick && (
              <div className="cl-fb cl-ob-fb" aria-live="polite">
                <b>{headline}</b> {t(it.why)}
              </div>
            )}
          </div>
        )}
        <div className="cl-nav">
          <Btn onClick={summary ? () => setStep(total - 1) : at > 0 ? () => setStep(at - 1) : back}>Back</Btn>
          <span className="cl-hint">{summary ? "That was your outbox." : `${at + 1} of ${total}`}</span>
          {summary ? (
            <Btn primary onClick={next}>Continue to Prove</Btn>
          ) : (
            <button type="button" className="cl-btn cl-btn-pri cl-ob-next" disabled={!pick} onClick={() => setStep(at + 1)}>{at === total - 1 ? "See what went out" : "Next in the outbox"}</button>
          )}
        </div>
      </>
    );
  } else if (screen.kind === "payments" && practises[screen.p]?.kind === "payments") {
    const pq = practises[screen.p] as PaymentsPractise;
    const p = screen.p;
    const picks = payPicks[p] ?? {};
    const taken = payChecks[p] ?? {};
    const total = pq.requests.length;
    const decided = pq.requests.filter((_, i) => picks[i]).length;
    const done = decided === total;
    /* The first request is open to begin with; null is the week's log. */
    const open = payOpen[p] === undefined ? 0 : payOpen[p];
    const rq = open === null ? null : pq.requests[open];
    const pick = open === null ? undefined : picks[open];
    const decLabel = (id: PaymentDecision) => t(pq.decisions.find((d) => d.id === id)?.label ?? id);
    const PAST: Record<PaymentDecision, string> = { pay: "Paid", hold: "Held", report: "Reported" };
    const RESULT = { match: "Matches", mismatch: "Does not match", info: "Found" } as const;
    const rightOn = (i: number) => !!picks[i] && pq.requests[i].accept.includes(picks[i]);
    const rightCount = pq.requests.filter((_, i) => rightOn(i)).length;
    const isFraud = (i: number) => !pq.requests[i].accept.includes("pay");
    const money = (s: string) => Number(s.replace(/[^0-9.]/g, "")) || 0;
    const gbp = (n: number) => `£${n.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    const sum = (f: (i: number) => boolean) => pq.requests.reduce((a, r, i) => a + (picks[i] && f(i) ? money(r.amount) : 0), 0);
    const paid = sum((i) => picks[i] === "pay" && !isFraud(i));
    const stopped = sum((i) => picks[i] !== "pay" && isFraud(i));
    const lost = sum((i) => picks[i] === "pay" && isFraud(i));
    let nextReq: number | null = null;
    for (let k = 1; open !== null && k < total; k++) {
      const i = (open + k) % total;
      if (!picks[i]) {
        nextReq = i;
        break;
      }
    }
    const narrow = () => typeof window !== "undefined" && window.matchMedia("(max-width: 900px)").matches;
    const openReq = (i: number | null) => {
      setPayOpen((all) => ({ ...all, [p]: i }));
      /* On a phone the request sits under the queue: bring it into view. */
      if (narrow()) window.setTimeout(() => document.querySelector(i === null ? ".cl-pay-sum" : ".cl-pay-doc")?.scrollIntoView({ block: "start", behavior: "smooth" }), 80);
    };
    const takeCheck = (ci: number) => setPayChecks((all) => ({ ...all, [p]: { ...(all[p] ?? {}), [`${open}:${ci}`]: true } }));
    const decide = (d: PaymentDecision) => {
      if (open === null) return;
      setPayPicks((all) => ({ ...all, [p]: { ...(all[p] ?? {}), [open]: d } }));
      if (narrow()) window.setTimeout(() => document.querySelector(".cl-pay-fb")?.scrollIntoView({ block: "nearest", behavior: "smooth" }), 80);
    };
    const headline = !rq || !pick ? "" : rq.accept.includes(pick) ? (pick === rq.accept[0] ? "Correct." : `That works too. Best: ${decLabel(rq.accept[0])}.`) : `Not quite. Best: ${decLabel(rq.accept[0])}.`;
    stage = (
      <>
        <Eyebrow>Practise · a week of payment requests</Eyebrow>
        <div className="cl-task"><span className="cl-label">Your task</span><p>{t(pq.task)}</p></div>
        {pq.scene && <p className="cl-p">{t(pq.scene)}</p>}
        <div className="cl-pay">
          <dl className="cl-pay-run" aria-label="This week's payment run">
            <div><dt>Paid</dt><dd>{gbp(paid)}</dd></div>
            <div className="stop"><dt>Stopped</dt><dd>{gbp(stopped)}</dd></div>
            <div className={`lost ${lost ? "on" : ""}`}><dt>Lost to fraud</dt><dd>{gbp(lost)}</dd></div>
            <div><dt>Decided</dt><dd>{decided} of {total}</dd></div>
          </dl>
          <ol className="cl-pay-queue" aria-label="Payment requests this week">
            {pq.requests.map((r, i) => {
              const d = picks[i];
              return (
                <li key={i}>
                  <button
                    type="button"
                    className={`cl-pay-req ${i === open ? "on" : ""} ${d ? (rightOn(i) ? "right" : "wrong") : ""}`}
                    aria-pressed={i === open}
                    aria-label={`Request ${i + 1} of ${total}: ${t(r.from)}, ${r.amount}, ${r.when}. ${d ? `You decided: ${decLabel(d)}` : "Not decided yet"}`}
                    onClick={() => openReq(i)}
                  >
                    <span className="cl-pay-q-when">{r.when}</span>
                    <b className="cl-pay-q-from">{t(r.from)}</b>
                    <span className="cl-pay-q-foot">
                      <span className="cl-pay-q-amt">{r.amount}</span>
                      <span className="cl-pay-q-st">{d ? PAST[d] : "To decide"}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
          {rq === null || open === null ? (
            <div className="cl-pay-sum">
              <p className="cl-p"><b>{rightCount} of {total}</b> decided right. {gbp(stopped)} stopped before it reached a criminal{lost ? `, and ${gbp(lost)} sent to one` : ""}. The habit under every one: new or changed bank details get a call to a number you already hold, and every payment goes through the process.</p>
              <ol className="cl-ph-log cl-pay-log">
                {pq.requests.map((r, i) => {
                  const ok = rightOn(i);
                  return (
                    <li key={i} className={ok ? "right" : "wrong"}>
                      <span className="cl-mo-time">{r.when}</span>
                      <span className="cl-ph-log-t">{t(r.payee)} · {r.amount}<small>{t(r.from)}: {t(r.subject)}</small></span>
                      <span className="cl-ph-log-c">
                        <span>You: <b>{picks[i] ? decLabel(picks[i]) : "-"}</b></span>
                        {!ok && <span>Best: <b>{decLabel(r.accept[0])}</b></span>}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </div>
          ) : (
            <div className="cl-pay-grid" key={open}>
              <article className="cl-pay-doc" aria-label={`Request ${open + 1} of ${total}: ${t(rq.subject)}`}>
                <div className="cl-pay-top">
                  <span className="cl-pay-ch">{t(rq.channel)}</span>
                  <span className="cl-pay-at">{rq.when}</span>
                  {pick && <span className={`cl-pay-stamp ${rightOn(open) ? "right" : "wrong"}`}>{PAST[pick]}</span>}
                </div>
                <dl className="cl-pay-meta">
                  <div><dt>From</dt><dd><b>{t(rq.from)}</b><span className="cl-pay-addr">{t(rq.address)}</span></dd></div>
                  <div><dt>Subject</dt><dd>{t(rq.subject)}</dd></div>
                </dl>
                <p className="cl-pay-text">{t(rq.text)}</p>
                {rq.file && (
                  <div className="cl-pay-file">
                    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M10.5 4.5l-5 5a1.6 1.6 0 0 0 2.3 2.3l5.4-5.4a3 3 0 0 0-4.2-4.2L3.6 7.6a4.3 4.3 0 0 0 6.1 6.1l4-4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg>
                    <span><span className="cl-ob-sr">Attached: </span>{t(rq.file)}</span>
                  </div>
                )}
                <div className="cl-pay-slip" role="group" aria-label="The payment it asks for">
                  <div><span className="cl-pay-k">Pay</span><b>{t(rq.payee)}</b></div>
                  <div><span className="cl-pay-k">Amount</span><b className="cl-pay-amt">{rq.amount}</b></div>
                  {rq.bank && <div className="wide"><span className="cl-pay-k">Into</span><span>{t(rq.bank)}</span></div>}
                </div>
              </article>
              <section className="cl-pay-checks" aria-label="Checks you can make">
                <div className="cl-label">Checks you can make · {rq.checks.filter((_, ci) => taken[`${open}:${ci}`]).length} of {rq.checks.length} taken</div>
                <ul>
                  {rq.checks.map((c, ci) => (
                    <li key={ci}>
                      {taken[`${open}:${ci}`] ? (
                        <div className={`cl-pay-found ${c.result}`}>
                          <div className="cl-pay-found-h"><span>{t(c.action)}</span><span className="cl-pay-res">{RESULT[c.result]}</span></div>
                          <p>{t(c.found)}</p>
                        </div>
                      ) : (
                        <button type="button" className="cl-pay-check" onClick={() => takeCheck(ci)}>
                          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><circle cx="7" cy="7" r="4.4" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M10.3 10.3L14 14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
                          {t(c.action)}
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
              <div className="cl-pay-decide" role="group" aria-label="Your decision on this request">
                {pq.decisions.map((d) => {
                  const s = !pick ? "" : rq.accept.includes(d.id) ? "right" : d.id === pick ? "wrong" : "";
                  return (
                    <button key={d.id} type="button" disabled={!!pick} className={`cl-pay-act ${d.id} ${s}`} onClick={() => decide(d.id)}>
                      <b>{t(d.label)}</b>
                      <small>{t(d.desc)}</small>
                    </button>
                  );
                })}
              </div>
              {pick && (
                <div className="cl-pay-out">
                  <div className="cl-fb cl-pay-fb" aria-live="polite">
                    <b>{headline}</b> {t(rq.outcomes[pick])}
                    <span className="cl-pay-why">{t(rq.why)}</span>
                  </div>
                  <button type="button" className="cl-btn cl-btn-small cl-pay-next" onClick={() => openReq(nextReq)}>
                    {nextReq !== null ? "Next request" : "See the week"}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
        <div className="cl-nav">
          <Btn onClick={back}>Back</Btn>
          <span className="cl-hint">{done ? `All ${total} decided. You called ${rightCount} of ${total} right.` : `${decided} of ${total} decided`}</span>
          <Btn primary disabled={!done} onClick={next}>Continue to Prove</Btn>
        </div>
      </>
    );
  } else if (screen.kind === "calls" && practises[screen.p]?.kind === "calls") {
    const cp = practises[screen.p] as CallsPractise;
    const p = screen.p;
    const total = cp.calls.length;
    const at = Math.min(callAt[p] ?? 0, total);
    const summary = at >= total;
    const paths = callPaths[p] ?? {};
    const answered = callAnswered[p] ?? {};
    const walks = cp.calls.map((c, i) => walkCall(c, paths[i] ?? []));
    const worstOf = (i: number) => walks[i].steps.reduce<CallOption["grade"] | null>((w, s) => (s.pick && (!w || CALL_RANK[s.pick.grade] > CALL_RANK[w]) ? s.pick.grade : w), null);
    const rightOn = (i: number) => walks[i].ended && worstOf(i) !== "wrong";
    const endedCount = walks.filter((w) => w.ended).length;
    const rightCount = cp.calls.filter((_, i) => rightOn(i)).length;
    const genuineCount = cp.calls.filter((c) => c.genuine).length;
    const ci = Math.min(at, total - 1);
    const call = cp.calls[ci];
    const walk = walks[ci];
    const pickedUp = !!answered[ci];
    const openTurn = walk.ended ? null : walk.steps[walk.steps.length - 1].turn;
    const KIND = { voice: "Voice call", video: "Video call" } as const;
    const firstName = (c: IncomingCall) => t(c.caller).split(" ")[0];
    const bestOn = (c: IncomingCall, turn: number) => c.turns[turn].options.find((o) => o.grade === "best");
    const headline = (o: CallOption, turn: number) => (o.grade === "best" ? "Correct." : `${o.grade === "ok" ? "Safe, but not the strongest move." : "Not quite."} Best: ${t(bestOn(call, turn)?.label ?? "")}.`);
    /* Bring the newest part of the call to the top of the screen: the
     * caller's opening once answered (on a phone, where it sits under the
     * picture), then each of your lines, so its reply, its reason and the
     * next moves follow it in reading order. */
    const bringIntoView = (sel: string, narrowOnly?: boolean) => window.setTimeout(() => {
      if (narrowOnly && !window.matchMedia("(max-width: 900px)").matches) return;
      const els = document.querySelectorAll(sel);
      els[els.length - 1]?.scrollIntoView({ block: "start", behavior: "smooth" });
    }, 80);
    const setStep = (i: number) => {
      setCallAt((all) => ({ ...all, [p]: i }));
      if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
    };
    const answer = () => {
      setCallAnswered((all) => ({ ...all, [p]: { ...(all[p] ?? {}), [ci]: true } }));
      bringIntoView(".cl-call-log", true);
    };
    const respond = (oi: number) => {
      setCallPaths((all) => ({ ...all, [p]: { ...(all[p] ?? {}), [ci]: [...(all[p]?.[ci] ?? []), oi] } }));
      bringIntoView(".cl-call-line.you");
    };
    stage = (
      <>
        <Eyebrow>Practise · a week of incoming calls</Eyebrow>
        <div className="cl-task"><span className="cl-label">Your task</span><p>{t(cp.task)}</p></div>
        {cp.scene && <p className="cl-p">{t(cp.scene)}</p>}
        <ol className="cl-ph-day" aria-label="Calls this week">
          {cp.calls.map((c, i) => {
            const state = i === at ? "current" : !walks[i].ended ? "upcoming" : rightOn(i) ? "right" : "wrong";
            return (
              <li key={i}>
                <button type="button" className={`cl-ph-dot ${state}`} disabled={!walks[i].ended || i === at} onClick={() => setStep(i)} aria-current={i === at ? "step" : undefined}>
                  {c.time}
                </button>
              </li>
            );
          })}
          <li>
            <button type="button" className={`cl-ph-dot end ${summary ? "current" : ""}`} disabled={summary || endedCount < total} onClick={() => setStep(total)}>Week done</button>
          </li>
        </ol>
        {summary ? (
          <div className="cl-call-sum">
            <p className="cl-p"><b>{rightCount} of {total}</b> handled safely. {genuineCount} of the {total} callers were genuine, and each was happy to be checked. The habit under every call: an unusual request gets a check the caller cannot control, before anything is done.</p>
            <ol className="cl-ph-log cl-calls-log">
              {cp.calls.map((c, i) => {
                const ok = rightOn(i);
                const best = bestOn(c, 0);
                return (
                  <li key={i} className={ok ? "right" : "wrong"}>
                    <span className="cl-mo-time">{c.time}</span>
                    <span className="cl-ph-log-t">{t(c.caller)}, {t(c.role)} · {KIND[c.kind].toLowerCase()}<small><b>{c.genuine ? "Genuine." : "Impostor."}</b> {t(c.truth)}</small></span>
                    <span className="cl-ph-log-c">
                      <span>You: <b>{walks[i].steps.flatMap((s, si) => (s.pick ? [si ? t(s.pick.label).charAt(0).toLowerCase() + t(s.pick.label).slice(1) : t(s.pick.label)] : [])).join(", then ") || "-"}</b></span>
                      {!ok && best && <span>Best: <b>{t(best.label)}</b></span>}
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>
        ) : (
          <div className="cl-call" key={ci}>
            <div className="cl-call-ctx">
              <div className="cl-label">{call.time} · What you are doing</div>
              <p>{t(call.doing)}</p>
            </div>
            <div className="cl-call-grid">
              <section className={`cl-call-win ${call.kind}`} aria-label={`${pickedUp ? KIND[call.kind] : `Incoming ${KIND[call.kind].toLowerCase()}`} from ${t(call.caller)}`}>
                <div className="cl-call-bar">
                  <span>{!pickedUp ? `Incoming ${KIND[call.kind].toLowerCase()}` : walk.ended ? "Call ended" : KIND[call.kind]}</span>
                  <span>{call.time.split(" ").pop()}</span>
                </div>
                <CallArt kind={call.kind} name={call.caller} ringing={!pickedUp} label={`${call.kind === "video" ? "A drawn video picture" : "The initials"} of ${t(call.caller)}`} />
                <div className="cl-call-who">
                  <b>{t(call.caller)}</b>
                  <span>{t(call.role)}</span>
                  <small>{t(call.shown)}</small>
                </div>
                {pickedUp && call.others && call.others.length > 0 && (
                  <div className="cl-call-others">
                    <span>Also on the call</span>
                    {call.others.map((o) => <span key={o} className="cl-call-chip">{t(o)}</span>)}
                  </div>
                )}
                {!pickedUp && (
                  <button type="button" className="cl-call-answer" onClick={answer} aria-label={`Answer the ${call.kind} call from ${t(call.caller)}`}>
                    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M4.2 1.8l2 2.6c.3.4.3 1-.1 1.3l-1 .9c.7 1.6 2 2.9 3.6 3.6l.9-1c.4-.4.9-.4 1.3-.1l2.6 2c.4.3.5.9.1 1.3l-1.2 1.3c-.6.6-1.5.8-2.3.5C6.6 13 3 9.4 1.8 5.9c-.3-.8-.1-1.7.5-2.3l1.3-1.2c.4-.4 1-.3 1.3.1z" fill="currentColor" /></svg>
                    Answer
                  </button>
                )}
              </section>
              <section className="cl-call-talk" aria-label="What is said on the call">
                {!pickedUp ? (
                  <p className="cl-call-wait">Answer the call to start. Nothing plays out loud: every word of the call appears here as text.</p>
                ) : (
                  <>
                    <ol className="cl-call-log" aria-live="polite">
                      {call.opening.map((line, li) => (
                        <li key={`o${li}`} className="cl-call-line them"><span>{firstName(call)}</span><p>{t(line)}</p></li>
                      ))}
                      {walk.steps.map((s, si) =>
                        s.pick ? (
                          <Fragment key={si}>
                            <li className="cl-call-line you"><span>You</span><p>{t(s.pick.say)}</p></li>
                            {s.pick.reply && <li className="cl-call-line them"><span>{firstName(call)}</span><p>{t(s.pick.reply)}</p></li>}
                            {s.pick.then && <li className="cl-call-line event"><span>What happens</span><p>{t(s.pick.then)}</p></li>}
                            <li className={`cl-fb cl-call-fb ${s.pick.grade}`}><b>{headline(s.pick, s.turn)}</b> {t(s.pick.why)}</li>
                          </Fragment>
                        ) : null,
                      )}
                    </ol>
                    {openTurn !== null && (
                      <div className="cl-call-opts" role="group" aria-label="What do you do?">
                        <div className="cl-label">What do you do?</div>
                        {call.turns[openTurn].options.map((o, oi) => (
                          <button key={oi} type="button" className="cl-call-opt" onClick={() => respond(oi)}>
                            <b>{t(o.label)}</b>
                            <small>&ldquo;{t(o.say)}&rdquo;</small>
                          </button>
                        ))}
                      </div>
                    )}
                    {walk.ended && (
                      <div className={`cl-call-end ${rightOn(ci) ? "right" : "wrong"}`}>
                        <div className="cl-call-end-h">
                          <span>Call ended · who it really was</span>
                          <span className={`cl-call-stamp ${worstOf(ci) === "best" ? "right" : rightOn(ci) ? "safe" : "wrong"}`}>{worstOf(ci) === "best" ? "Handled right" : rightOn(ci) ? "Handled safely" : "Not quite"}</span>
                        </div>
                        <p><b>{call.genuine ? "Genuine caller." : "Impostor."}</b> {t(call.truth)}</p>
                      </div>
                    )}
                  </>
                )}
              </section>
            </div>
          </div>
        )}
        <div className="cl-nav">
          <Btn onClick={summary ? () => setStep(total - 1) : at > 0 ? () => setStep(at - 1) : back}>Back</Btn>
          <span className="cl-hint">{summary ? "That was your week." : `Call ${at + 1} of ${total}`}</span>
          {summary ? (
            <Btn primary onClick={next}>Continue to Prove</Btn>
          ) : (
            <button type="button" className="cl-btn cl-btn-pri cl-call-next" disabled={!walk.ended} onClick={() => setStep(at + 1)}>{at === total - 1 ? "See your week" : "Next call"}</button>
          )}
        </div>
      </>
    );
  } else if (screen.kind === "reports" && practises[screen.p]?.kind === "reports") {
    const rp = practises[screen.p] as ReportsPractise;
    const p = screen.p;
    const total = rp.incidents.length;
    const at = Math.min(rpAt[p] ?? 0, total);
    const summary = at >= total;
    const drafts = rpDraft[p] ?? {};
    const draftOf = (i: number): ReportDraft => drafts[i] ?? EMPTY_REPORT;
    const verdicts = rp.incidents.map((x, i) => (draftOf(i).sent ? reportVerdict(x, draftOf(i)) : null));
    const sentCount = verdicts.filter((v) => v !== null).length;
    const rightCount = verdicts.filter((v) => v === "right").length;
    const safeCount = verdicts.filter((v) => v === "safe").length;
    const ii = Math.min(at, total - 1);
    const inc = rp.incidents[ii];
    const d = draftOf(ii);
    const v = d.sent ? reportVerdict(inc, d) : null;
    const STAMP = { right: "Reported right", safe: "Reported, with gaps", wrong: "Not quite" } as const;
    const update = (fn: (x: ReportDraft) => ReportDraft) => setRpDraft((all) => ({ ...all, [p]: { ...(all[p] ?? {}), [ii]: fn(all[p]?.[ii] ?? EMPTY_REPORT) } }));
    /* Bring the step that has just opened into view, so its choices follow
     * the reason for the last one in reading order. */
    const bringIntoView = (sel: string, block: ScrollLogicalPosition = "nearest") => window.setTimeout(() => document.querySelector(sel)?.scrollIntoView({ block, behavior: "smooth" }), 80);
    const setStep = (i: number) => {
      setRpAt((all) => ({ ...all, [p]: i }));
      if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
    };
    const bestOf = (list: ReportChoice[]) => list.find((o) => o.grade === "best");
    const headline = (o: ReportChoice, list: ReportChoice[]) => (o.grade === "best" ? "Correct." : `${o.grade === "ok" ? "Safe, but not the strongest move." : "Not quite."} Best: ${t(bestOf(list)?.label ?? "")}.`);
    const usefulCount = inc.details.filter((x) => x.useful).length;
    const gotUseful = d.details.filter((i) => inc.details[i].useful).length;
    const noise = d.details.filter((i) => !inc.details[i].useful).length;
    const choices = (list: ReportChoice[], picked: number | undefined, onPick: (oi: number) => void, label: string) => (
      <>
        <div className="cl-rp-opts" role="group" aria-label={label}>
          {list.map((o, oi) => {
            const st = picked === undefined ? "" : o.grade === "best" ? "right" : oi === picked ? o.grade : "";
            return (
              <button key={oi} type="button" className={`cl-rp-opt ${st} ${oi === picked ? "on" : ""}`} disabled={picked !== undefined} aria-pressed={oi === picked} onClick={() => onPick(oi)}>
                <b>{t(o.label)}</b>
                {o.desc && <small>{t(o.desc)}</small>}
              </button>
            );
          })}
        </div>
        {picked !== undefined && (
          <div className={`cl-fb cl-rp-fb ${list[picked].grade}`} aria-live="polite">
            <b>{headline(list[picked], list)}</b> {t(list[picked].why)}
          </div>
        )}
      </>
    );
    const tick = <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path d="M3 8.5l3.2 3L13 4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>;
    const plus = <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path d="M8 3v10M3 8h10" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>;
    const CHIP_STATE = { right: "Useful, included", missed: "Useful, missed", wrong: "Does not belong", left: "Rightly left out" } as const;
    const chipState = (di: number): keyof typeof CHIP_STATE => (inc.details[di].useful ? (d.details.includes(di) ? "right" : "missed") : d.details.includes(di) ? "wrong" : "left");
    stage = (
      <>
        <Eyebrow>Practise · a day of reports to write</Eyebrow>
        <div className="cl-task"><span className="cl-label">Your task</span><p>{t(rp.task)}</p></div>
        {rp.scene && <p className="cl-p">{t(rp.scene)}</p>}
        <ol className="cl-ph-day" aria-label="Today's incidents">
          {rp.incidents.map((x, i) => {
            const state = i === at ? "current" : !verdicts[i] ? "upcoming" : verdicts[i] === "wrong" ? "wrong" : "right";
            return (
              <li key={i}>
                <button type="button" className={`cl-ph-dot ${state}`} disabled={!verdicts[i] || i === at} onClick={() => setStep(i)} aria-current={i === at ? "step" : undefined}>
                  {x.time}
                </button>
              </li>
            );
          })}
          <li>
            <button type="button" className={`cl-ph-dot end ${summary ? "current" : ""}`} disabled={summary || sentCount < total} onClick={() => setStep(total)}>Day done</button>
          </li>
        </ol>
        {summary ? (
          <div className="cl-rp-sum">
            <p className="cl-p">
              <b>{rightCount} of {total}</b> reported right{safeCount ? `, and ${safeCount} safely but with a gap` : ""}. {t("The habit under every one: tell {{firm.contact}} straight away, through a channel you trust, say what happened and when, and leave the fixing to the people who can. Nobody is blamed for reporting; the harm comes from the hours nobody knew.")}
            </p>
            <ol className="cl-ph-log cl-rp-log">
              {rp.incidents.map((x, i) => {
                const dr = draftOf(i);
                const ok = verdicts[i] !== "wrong";
                const best = bestOf(x.route);
                const last = x.after[x.after.length - 1];
                return (
                  <li key={i} className={ok ? "right" : "wrong"}>
                    <span className="cl-mo-time">{x.time}</span>
                    <span className="cl-ph-log-t">{t(x.title)}<small>{last ? `${last.time} · ${t(last.text)}` : ""}</small></span>
                    <span className="cl-ph-log-c">
                      <span>You: <b>{dr.route !== undefined ? t(x.route[dr.route].label) : "-"}</b></span>
                      {verdicts[i] !== "right" && best && <span>Best: <b>{t(best.label)}</b></span>}
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>
        ) : (
          <div className="cl-rp" key={ii}>
            <div className="cl-rp-inc">
              <ReportArt art={inc.art} label={`A drawing: ${t(inc.title)}`} />
              <div className="cl-rp-inc-body">
                <div className="cl-label">{inc.time} · What happened</div>
                <h2 className="cl-rp-title">{t(inc.title)}</h2>
                <p>{t(inc.happened)}</p>
                {inc.tempt && (
                  <p className="cl-rp-tempt"><span>The voice in your head</span>&ldquo;{t(inc.tempt)}&rdquo;</p>
                )}
              </div>
            </div>
            <div className="cl-rp-grid">
              <div className="cl-rp-steps">
                <section className="cl-rp-step s1" aria-label="Step 1 of 3: who you tell first, and how">
                  <div className="cl-rp-step-h"><span className="cl-rp-n">1</span>Who do you tell first, and how?</div>
                  {choices(inc.route, d.route, (oi) => {
                    update((x) => ({ ...x, route: oi }));
                    bringIntoView(".cl-rp-step.s2");
                  }, "Who you tell first, and how")}
                </section>
                {d.route !== undefined && (
                  <section className="cl-rp-step s2" aria-label="Step 2 of 3: what goes in the report">
                    <div className="cl-rp-step-h"><span className="cl-rp-n">2</span>What goes in the report? Pick every detail that helps, and leave out the rest.</div>
                    <div className="cl-rp-chips" role="group" aria-label="Details for the report">
                      {inc.details.map((x, di) => {
                        const on = d.details.includes(di);
                        return (
                          <button
                            key={di}
                            type="button"
                            className={`cl-rp-chip ${on ? "on" : ""} ${d.checked ? chipState(di) : ""}`}
                            aria-pressed={on}
                            disabled={!!d.checked}
                            onClick={() => update((y) => ({ ...y, details: y.details.includes(di) ? y.details.filter((k) => k !== di) : [...y.details, di].sort((a, b) => a - b) }))}
                          >
                            <span className="cl-rp-tick">{on ? tick : plus}</span>
                            <span>{t(x.text)}</span>
                          </button>
                        );
                      })}
                    </div>
                    {!d.checked ? (
                      <button type="button" className="cl-btn cl-btn-small cl-rp-check" disabled={!d.details.length} onClick={() => {
                        update((x) => ({ ...x, checked: true }));
                        bringIntoView(".cl-rp-step.s3");
                      }}>
                        Check my details
                      </button>
                    ) : (
                      <>
                        <div className={`cl-fb cl-rp-fb ${gotUseful === usefulCount && !noise ? "best" : noise ? "wrong" : "ok"}`} aria-live="polite">
                          <b>{gotUseful === usefulCount && !noise ? "Correct." : "Not quite."}</b> You included {gotUseful} of the {usefulCount} useful details{noise ? `, and ${noise === 1 ? "one that does" : `${noise} that do`} not belong` : ", and none of the noise"}.
                        </div>
                        <ul className="cl-rp-why">
                          {inc.details.map((x, di) => (
                            <li key={di} className={chipState(di)}>
                              <span className="cl-rp-why-k">{CHIP_STATE[chipState(di)]}</span>
                              <span><b>{t(x.text)}</b> {t(x.why)}</span>
                            </li>
                          ))}
                        </ul>
                      </>
                    )}
                  </section>
                )}
                {d.checked && (
                  <section className="cl-rp-step s3" aria-label="Step 3 of 3: what you do while you wait">
                    <div className="cl-rp-step-h"><span className="cl-rp-n">3</span>What do you do while you wait?</div>
                    {choices(inc.meanwhile, d.meanwhile, (oi) => {
                      update((x) => ({ ...x, meanwhile: oi }));
                      bringIntoView(".cl-rp-sendrow");
                    }, "What you do while you wait")}
                  </section>
                )}
                {d.meanwhile !== undefined && !d.sent && (
                  <div className="cl-rp-sendrow">
                    <button type="button" className="cl-btn cl-btn-pri cl-rp-send" onClick={() => {
                      update((x) => ({ ...x, sent: true }));
                      bringIntoView(".cl-rp-sent", "start");
                    }}>
                      Send the report
                    </button>
                  </div>
                )}
              </div>
              <section className={`cl-rp-draft ${d.sent ? "sent" : ""}`} aria-label="Your report so far">
                <div className="cl-rp-draft-h">
                  <span>{d.sent ? "Your report · sent" : "Your report · draft"}</span>
                  {v && <span className={`cl-rp-stamp ${v}`}>{STAMP[v]}</span>}
                </div>
                <dl>
                  <div><dt>To, and how</dt><dd>{d.route !== undefined ? t(inc.route[d.route].label) : <span className="cl-rp-empty">Step 1</span>}</dd></div>
                  <div>
                    <dt>What it says</dt>
                    <dd>
                      {d.details.length ? (
                        <ul>{d.details.map((i) => <li key={i} className={d.checked ? chipState(i) : ""}>{t(inc.details[i].text)}</li>)}</ul>
                      ) : (
                        <span className="cl-rp-empty">Step 2</span>
                      )}
                    </dd>
                  </div>
                  <div><dt>Meanwhile</dt><dd>{d.meanwhile !== undefined ? t(inc.meanwhile[d.meanwhile].label) : <span className="cl-rp-empty">Step 3</span>}</dd></div>
                </dl>
              </section>
            </div>
            {d.sent && (
              <div className="cl-rp-sent">
                <div className="cl-rp-model">
                  <div className="cl-label">A model report · to {t(inc.model.to)} · {t(inc.model.via)}</div>
                  {inc.model.lines.map((line, li) => <p key={li}>{t(line)}</p>)}
                </div>
                <div className="cl-rp-after">
                  <div className="cl-label">What happens next</div>
                  <ol>
                    {inc.after.map((a, ai) => (
                      <li key={ai}><span className="cl-rp-clock">{a.time}</span><p>{t(a.text)}</p></li>
                    ))}
                  </ol>
                </div>
                <div className="cl-rp-quiet"><b>If you had kept quiet.</b> {t(inc.ifQuiet)}</div>
              </div>
            )}
          </div>
        )}
        <div className="cl-nav">
          <Btn onClick={summary ? () => setStep(total - 1) : at > 0 ? () => setStep(at - 1) : back}>Back</Btn>
          <span className="cl-hint">{summary ? "That was your day." : `Incident ${at + 1} of ${total}`}</span>
          {summary ? (
            <Btn primary onClick={next}>Continue to Prove</Btn>
          ) : (
            <button type="button" className="cl-btn cl-btn-pri cl-rp-next" disabled={!d.sent} onClick={() => setStep(at + 1)}>{at === total - 1 ? "See your day" : "Next incident"}</button>
          )}
        </div>
      </>
    );
  } else if (screen.kind === "prove") {
    const q = proveSet[screen.i];
    const picked = proveAnswers[screen.i];
    const last = screen.i === proveSet.length - 1;
    const setAns = (v: string) => setProveAnswers((a) => a.map((x, i) => (i === screen.i ? v : x)));
    stage = (
      <>
        <Eyebrow>{isFinal ? "Final assessment" : "Prove"} · item {screen.i + 1} of {proveSet.length} · pass at {manifest.passMark}</Eyebrow>
        <h1 className="cl-h1">{q.kind === "classify" ? "Which class is this?" : t(q.stem)}</h1>
        <div className="cl-check solid">
          {q.kind === "classify" ? (
            <>
              <div className="cl-snip">&ldquo;{t(q.stem)}&rdquo;</div>
              <div className="cl-opts">
                {q.options.map((o) => {
                  const state = picked === null ? "" : o === q.answer ? "right" : o === picked ? "wrong" : "";
                  return (
                    <button key={o} type="button" disabled={picked !== null} className={`cl-opt ${state}`} onClick={() => setAns(o)}>
                      {names[o]}
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <>
              {q.sim && <Window sim={q.sim} firm={firm} learnerName={learnerName} />}
              <div className="cl-opts col">
                {q.options.map((o, oi) => {
                  const state = picked === null ? "" : oi === q.answer ? "right" : String(oi) === picked ? "wrong" : "";
                  return (
                    <button key={oi} type="button" disabled={picked !== null} className={`cl-opt text ${state}`} onClick={() => setAns(String(oi))}>
                      {t(o)}
                    </button>
                  );
                })}
              </div>
            </>
          )}
          {picked !== null && (
            <div className="cl-fb">
              <b>{(q.kind === "classify" ? picked === q.answer : Number(picked) === q.answer) ? "Correct." : q.kind === "classify" ? `It is ${names[q.answer]}.` : "Not quite."}</b> {t(q.why)}
            </div>
          )}
        </div>
        <div className="cl-nav">
          <span className="cl-hint">One pick. You will see the answer straight away.</span>
          <Btn primary disabled={picked === null} onClick={next}>{last ? "See my result" : "Next item"}</Btn>
        </div>
      </>
    );
  } else if (screen.kind === "result") {
    const clean = bestVerdict === "ok";
    const doneCount = courseMap.filter((m) => m.done || (m.n === manifest.n && passed)).length;
    const total = courseMap.length;
    const courseDone = passed && courseMap.filter((m) => m.available).every((m) => m.done || m.n === manifest.n);
    /* Another module is open to go on to; false only while the rest of a
     * course is still being released (every module is out on Cleared and Fluent). */
    const nextOpen = !courseMap.some((m) => !m.available) || courseMap.some((m) => m.available && !m.done && m.n !== manifest.n);
    /* The modules still to finish besides this one, and whether this is the
     * last module of the course, so "the next module" would be wrong. */
    const left = courseMap.filter((m) => m.available && !m.done && m.n !== manifest.n);
    const lastInCourse = courseMap.every((m) => m.n <= manifest.n);
    const outro = passed ? manifest.outro : undefined;
    stage = (
      <>
        <span className="cl-stamp" style={{ color: passed ? K.ok : K.warn, borderColor: passed ? K.ok : K.warn }}>{passed ? (isFinal ? "Course complete" : `Module ${doneWord}`) : `Not yet ${doneWord}`}</span>
        <Eyebrow>Module {manifest.n} · {manifest.title}</Eyebrow>
        <h1 className="cl-h1">{passed ? (course === "ai-cleared" && !isFinal ? "Cleared, " : "Done, ") : "Not yet, "}{correct} of {proveSet.length}</h1>
        <p className="cl-lead">
          {passed
            ? isFinal
              ? courseDone
                ? `You passed the final assessment with ${correct} of ${proveSet.length}. Every module is done and the course is complete. It is on your record${courseDef.certificate ? ", and your certificate is ready to download" : ""}.`
                : `You passed the final assessment with ${correct} of ${proveSet.length}. Finish the remaining modules and the course is complete.`
              : fluent
                ? `You answered ${correct} of ${proveSet.length} correctly${bestFluent ? `, and your best practice send scored ${FLUENT_LABEL[bestFluent]}` : ""}. This module is on your record.`
                : sandbox
                  ? clean
                    ? `You classified ${correct} snippets correctly and sent a cleared prompt in the sandbox. This module's score is on your record.`
                    : `You classified ${correct} snippets correctly. Your sandbox send was not fully cleared; a cleared send would lift this to full marks.`
                  : courseDone
                    ? `You answered ${correct} of ${proveSet.length} correctly. Every module is done, so ${courseDef.name} is complete. It is on your record.`
                    : `You answered ${correct} of ${proveSet.length} correctly. This module's score is on your record.`
            : `Pass mark is ${manifest.passMark} of ${proveSet.length}. ${isFinal ? "A retake draws a different set of questions." : "Go back over the Learn screens and try again."} Nothing is recorded until you pass.`}
        </p>
        {outro && (
          <section className="cl-outro" aria-label={t(courseDone ? outro.done : outro.pending)}>
            <h2 className="cl-outro-h">{t(courseDone ? outro.done : outro.pending)}</h2>
            <p className="cl-p">{t(outro.lead)}</p>
            <ol className="cl-outro-list">
              {outro.habits.map((h) => (
                <li key={h.n}>
                  <span className="cl-outro-n">{h.n}</span>
                  <span><b>{t(h.title)}</b><small>{t(h.habit)}</small></span>
                </li>
              ))}
            </ol>
          </section>
        )}
        <div className="cl-label" style={{ marginTop: 22 }}>{`Progress through ${courseDef.name}`}</div>
        <div className="cl-meter"><i style={{ width: `${(doneCount / total) * 100}%` }} /></div>
        <div className="cl-hint">{doneCount} of {total} modules{course === "cyber-awareness" ? "" : ` · ${TRACK_LABEL[track]} track`}</div>
        <div className="cl-nav">
          {passed ? (
            <>
              <span className="cl-hint">{isFinal ? "Thank you. The habits are the point, and they are yours to keep." : courseDone ? "That is every module. Thank you: the habits are yours to keep." : left.length && lastInCourse ? "The modules you have left are waiting on the course page." : nextOpen ? "The next module is waiting on the course page." : "The next module opens on your course page when it is released."}</span>
              {courseDone && courseDef.certificate ? (
                <>
                  <Link href={courseDef.home} className="cl-btn">Back to your course</Link>
                  <Link href={`${courseDef.base}/certificate`} className="cl-btn cl-btn-pri" data-cert="">Download your certificate</Link>
                </>
              ) : (
                <Link href={courseDef.home} className="cl-btn cl-btn-pri">Back to your course</Link>
              )}
            </>
          ) : (
            <>
              <Btn onClick={() => go(0)}>Read the Learn screens again</Btn>
              <Btn primary onClick={retryProve}>{isFinal ? "Retake with new questions" : "Try again"}</Btn>
            </>
          )}
        </div>
      </>
    );
  }

  /* ---- the dock ---- */
  const inPractise = phaseIdx >= 1;
  const dock = (
    <>
      {inPractise && (
        <div className="cl-dock-sec">
          <div className="cl-label">Your task</div>
          <p>{t(practise.task)}</p>
        </div>
      )}
      {inPractise && sandbox && (
        <div className="cl-dock-sec">
          <div className="cl-label">On your desk</div>
          {sandbox.desk.map((doc, di) => (
            <div key={di} className="cl-dock-doc">
              <div className="cl-dh"><span>{doc.title}</span><Tag cls={doc.cls} names={names} small /></div>
              {doc.rows.map((row, ri) => (
                <div key={ri} className="cl-dock-row"><span className="cl-k">{row.key}</span><span>{row.value}</span></div>
              ))}
            </div>
          ))}
        </div>
      )}
      {manifest.dock ? (
        manifest.dock.map((sec) => (
          <div key={sec.label} className="cl-dock-sec">
            <div className="cl-label">{t(sec.label)}</div>
            {sec.lines.map((line, i) => <p key={i}>{t(line)}</p>)}
          </div>
        ))
      ) : (
        <>
          <div className="cl-dock-sec">
            <div className="cl-label">{firm.name}&rsquo;s rules</div>
            <p><b>Approved:</b> {firm.approvedTools.join(", ") || "none listed yet"}.</p>
            {firm.askFirstTools.length > 0 && <p><b>Ask first:</b> {firm.askFirstTools.join(", ")}.</p>}
            <p><b>Not allowed:</b> {firm.bannedTools.join(", ") || "none listed yet"}.</p>
            <p><b>Ask:</b> {firm.contactName}{firm.contactRole ? `, ${firm.contactRole}` : ""}.</p>
          </div>
          <div className="cl-dock-sec">
            <div className="cl-label">The four classes</div>
            <div className="cl-classes">
              {(["P", "I", "C", "R"] as DataClass[]).map((c) => <Tag key={c} cls={c} names={names} small />)}
            </div>
          </div>
        </>
      )}
    </>
  );

  return (
    <div className="cl-shell">
      <Aurora intensity={0.55} />
      <header className="cl-top">
        <div className="cl-top-left">
          <span className="cl-word">{courseDef.brand}</span>
          <span className="cl-sep" />
          <span className="cl-firm">{firm.name}</span>
          <span className="cl-sep" />
          <span className="cl-where">Module {manifest.n} · {screen.phase === "done" ? "Result" : screen.phase === "prove" && isFinal ? "Final assessment" : screen.phase.charAt(0).toUpperCase() + screen.phase.slice(1)}</span>
        </div>
        <div className="cl-top-right">
          <span className="cl-chip">Practice data only</span>
          <span className="cl-learner">{learnerName}</span>
          <button type="button" className="cl-btn cl-btn-small cl-desk-btn" onClick={() => setDockOpen((o) => !o)} aria-expanded={dockOpen}>{dockOpen ? "Close desk" : "Desk"}</button>
          <Link href={courseDef.home} className="cl-exit">Course</Link>
        </div>
      </header>
      <div className="cl-bar" aria-hidden><i style={{ width: `${pct}%` }} /></div>

      <div className="cl-body">
        <aside className="cl-rail">
          <div className="cl-label">Your course</div>
          <ol className="cl-map">
            {courseMap.map((m) => {
              const state = m.n === manifest.n ? "current" : m.done ? "done" : m.available ? "open" : "locked";
              return (
                <li key={m.n} className={`cl-map-${state}`}>
                  <span className="cl-map-n">{m.done ? "✓" : m.n}</span>
                  <span className="cl-map-t">{m.title}</span>
                </li>
              );
            })}
          </ol>
          <div className="cl-label" style={{ marginTop: 22 }}>This module</div>
          <ol className="cl-phases">
            {PHASES.map((p, i) => {
              const state = i < phaseIdx ? "done" : i === phaseIdx ? "current" : "upcoming";
              return (
                <li key={p.key} className={`cl-ph-${state}`}>
                  <span className="cl-map-n">{state === "done" ? "✓" : state === "current" ? "›" : "·"}</span>
                  <span><b>{p.label}</b><small>{p.sub}</small></span>
                </li>
              );
            })}
          </ol>
          <div className="cl-pct">{pct}% {doneWord}</div>
        </aside>

        <main className="cl-stage" key={cur}>
          <div className={`cl-card ${screen.kind === "loopTurn" && (practises[screen.p] as LoopPractise | undefined)?.office ? "wide" : ""}`}>{stage}</div>
        </main>

        <aside className={`cl-dock ${dockOpen ? "open" : ""}`}>{dock}</aside>
      </div>

      <style jsx global>{`
        .cl-shell { position: relative; min-height: 100svh; background: ${K.ground}; color: ${K.body}; font-family: ${K.sans}; font-size: 15px; line-height: 1.55; overflow-x: clip; }
        .cl-top { position: sticky; top: 0; z-index: 5; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 18px; min-height: 52px; box-sizing: border-box; background: ${K.headerBg}; backdrop-filter: blur(14px); border-bottom: 1px solid ${K.glassEdge}; }
        .cl-top-left, .cl-top-right { display: flex; align-items: center; gap: 10px; min-width: 0; }
        .cl-word { display: inline-flex; align-items: center; gap: 8px; font-family: ${K.mono}; font-size: 11.5px; font-weight: 700; letter-spacing: 0.22em; color: ${K.accentInk}; white-space: nowrap; }
        .cl-word::before { content: ""; width: 12px; height: 12px; border-radius: 3px; background: ${K.grad}; transform: rotate(45deg); box-shadow: 0 0 0 3px rgba(87,68,201,0.12); }
        .cl-sep { width: 1px; height: 14px; background: ${K.edge}; }
        .cl-firm { color: ${K.ink}; font-weight: 600; font-size: 13.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .cl-where { color: ${K.muted}; font-size: 13px; white-space: nowrap; }
        .cl-chip { font-family: ${K.mono}; font-size: 10.5px; letter-spacing: 0.08em; text-transform: uppercase; color: ${K.ok}; background: ${K.okSoft}; border: 1px solid rgba(76,195,138,0.35); border-radius: 999px; padding: 3px 9px; white-space: nowrap; }
        .cl-learner { color: ${K.muted}; font-size: 13px; white-space: nowrap; }
        .cl-exit { color: ${K.ink}; font-size: 13px; text-decoration: none; border: 1px solid ${K.edge}; border-radius: 8px; padding: 5px 10px; }
        .cl-exit:hover { border-color: ${K.accent}; }
        /* Two classes so it beats .cl-btn's display, declared further down: the dock is already a column on wide screens. */
        .cl-btn.cl-desk-btn { display: none; white-space: nowrap; }
        .cl-bar { position: relative; z-index: 4; height: 3px; background: ${K.edgeSoft}; }
        .cl-bar i { display: block; height: 100%; background: ${K.grad}; transition: width 300ms ease; box-shadow: 0 0 12px rgba(87,68,201,0.45); }

        .cl-body { position: relative; z-index: 1; display: grid; grid-template-columns: 224px minmax(0, 1fr) 300px; gap: 0; max-width: 1480px; margin: 0 auto; }
        .cl-rail { padding: 24px 18px; border-right: 1px solid ${K.glassEdge}; position: sticky; top: 56px; align-self: start; height: calc(100svh - 56px); overflow: auto; }
        .cl-dock { padding: 24px 18px; border-left: 1px solid ${K.glassEdge}; position: sticky; top: 56px; align-self: start; height: calc(100svh - 56px); overflow: auto; font-size: 13.5px; color: ${K.muted}; }
        .cl-dock p { margin: 0 0 6px; }
        .cl-dock b { color: ${K.body}; font-weight: 600; }
        .cl-dock-sec { margin-bottom: 22px; }
        .cl-dock-doc { border: 1px solid ${K.edge}; border-radius: 8px; overflow: hidden; margin-bottom: 8px; background: ${K.panel}; }
        .cl-dock-row { display: grid; grid-template-columns: 74px 1fr; gap: 8px; padding: 5px 10px; border-top: 1px solid ${K.edgeSoft}; color: ${K.body}; font-size: 12.5px; }
        .cl-dock-row .cl-k { color: ${K.faint}; font-family: ${K.mono}; font-size: 10.5px; letter-spacing: 0.06em; text-transform: uppercase; padding-top: 2px; }
        .cl-classes { display: flex; flex-wrap: wrap; gap: 6px; }

        .cl-stage { padding: 28px 28px 60px; min-width: 0; animation: cl-in 250ms ease both; }
        .cl-card { max-width: 780px; margin: 0 auto; background: ${K.glass}; backdrop-filter: blur(18px); border: 1px solid ${K.glassEdge}; border-radius: 20px; padding: 30px 32px 26px; box-shadow: 0 10px 40px rgba(20,22,29,0.07); }
        .cl-card.wide { max-width: 1040px; }
        @keyframes cl-in { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }

        .cl-label { font-family: ${K.mono}; font-size: 10.5px; font-weight: 600; letter-spacing: 0.16em; text-transform: uppercase; color: ${K.faint}; margin-bottom: 8px; }
        .cl-eyebrow { font-family: ${K.mono}; font-size: 11px; letter-spacing: 0.14em; text-transform: uppercase; color: ${K.accentInk}; margin-bottom: 12px; }
        .cl-h1 { font-family: ${K.display}; font-size: 29px; line-height: 1.15; font-weight: 600; letter-spacing: -0.02em; color: ${K.ink}; margin: 0 0 12px; text-wrap: balance; }
        .cl-lead { font-size: 16.5px; line-height: 1.55; color: ${K.body}; margin: 0 0 10px; max-width: 64ch; }
        .cl-p { margin: 0 0 12px; max-width: 66ch; }
        .cl-note { font-size: 14px; color: ${K.muted}; margin: 0; }
        .cl-hint { font-size: 13px; color: ${K.muted}; }
        .cl-nav { display: flex; align-items: center; justify-content: flex-end; gap: 12px; flex-wrap: wrap; margin-top: 26px; padding-top: 18px; border-top: 1px solid ${K.edgeSoft}; }
        .cl-nav .cl-hint { margin-right: auto; }
        .cl-nav > .cl-btn:first-child:not(.cl-btn-pri) { margin-right: auto; }

        .cl-btn { font: inherit; font-size: 14px; font-weight: 600; color: ${K.ink}; background: ${K.glassStrong}; border: 1px solid ${K.edge}; border-radius: 11px; padding: 9px 16px; cursor: pointer; text-decoration: none; display: inline-flex; align-items: center; transition: transform 140ms ease, box-shadow 140ms ease, border-color 140ms ease; }
        .cl-btn:hover:not(:disabled) { border-color: ${K.accent}; transform: translateY(-1px); }
        .cl-btn:disabled { opacity: 0.45; cursor: default; transform: none; }
        .cl-btn-pri { background: ${K.grad}; border-color: transparent; color: ${K.onAccent}; box-shadow: ${K.glow}; }
        .cl-btn-pri:hover:not(:disabled) { filter: brightness(1.05); }
        .cl-btn-pri:disabled { box-shadow: none; }
        .cl-btn-small { font-size: 12.5px; padding: 6px 11px; }
        .cl-shell button:focus-visible, .cl-shell a:focus-visible, .cl-shell input:focus-visible { outline: 2px solid ${K.accentInk}; outline-offset: 2px; }

        .cl-tiles { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin: 16px 0 18px; }
        .cl-tile { border: 1px solid ${K.edge}; border-top: 2px solid; border-radius: 10px; padding: 14px 14px 12px; background: ${K.panelRaise}; display: flex; flex-direction: column; gap: 7px; }
        .cl-tile b { color: ${K.ink}; font-size: 15px; line-height: 1.35; }
        .cl-tile small { color: ${K.muted}; font-size: 13.5px; line-height: 1.5; }
        .cl-check { border: 1px dashed ${K.edge}; border-radius: 10px; padding: 16px; }
        .cl-check.solid { border-style: solid; }
        .cl-q { font-weight: 600; color: ${K.ink}; margin-bottom: 8px; }
        .cl-snip { font-family: ${K.mono}; font-size: 14px; color: ${K.ink}; background: ${K.sunk}; border-radius: 8px; padding: 12px 14px; margin-bottom: 12px; line-height: 1.5; }
        .cl-opts { display: flex; flex-wrap: wrap; gap: 8px; }
        .cl-opts.col { flex-direction: column; }
        .cl-opt { font: inherit; font-family: ${K.mono}; font-size: 12px; font-weight: 600; letter-spacing: 0.06em; color: ${K.ink}; background: transparent; border: 1px solid ${K.edge}; border-radius: 8px; padding: 8px 13px; cursor: pointer; text-align: left; }
        .cl-opt.text { font-family: ${K.sans}; font-size: 14.5px; font-weight: 500; letter-spacing: 0; padding: 11px 14px; line-height: 1.45; }
        .cl-opt:hover:not(:disabled) { border-color: ${K.accent}; }
        .cl-opt:disabled { cursor: default; }
        .cl-opt.right { border-color: ${K.ok}; background: ${K.okSoft}; color: ${K.ok}; }
        .cl-opt.wrong { border-color: ${K.crit}; background: ${K.critSoft}; color: ${K.crit}; }
        .cl-fb { margin-top: 12px; font-size: 14px; color: ${K.body}; }
        .cl-fb b { color: ${K.ink}; }

        .cl-reveal { display: flex; flex-direction: column; gap: 10px; margin-top: 12px; }
        .cl-rv { display: flex; gap: 14px; border: 1px solid ${K.edge}; border-radius: 10px; padding: 14px; background: ${K.panelRaise}; animation: cl-in 250ms ease both; }
        .cl-n { flex-shrink: 0; width: 28px; height: 28px; border-radius: 50%; border: 1px solid ${K.accent}; color: ${K.accentInk}; font-family: ${K.mono}; font-size: 13px; display: inline-flex; align-items: center; justify-content: center; }
        .cl-rv b { display: block; color: ${K.ink}; font-size: 15.5px; margin-bottom: 3px; }
        .cl-rv small { color: ${K.muted}; font-size: 13.5px; line-height: 1.5; }

        .cl-ex { font-size: 15px; line-height: 1.6; color: ${K.ink}; background: ${K.sunk}; border: 1px solid ${K.edge}; border-radius: 10px; padding: 14px 16px; }
        .cl-rd { background: ${K.ink}; color: ${K.ink}; border-radius: 2px; padding-inline: 2px; }
        .cl-phd { color: ${K.accentInk}; font-weight: 500; }

        .cl-cards { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 14px; }
        .cl-cards.one { grid-template-columns: 1fr; }
        .cl-cardbtn { font: inherit; text-align: left; display: flex; flex-direction: column; gap: 6px; color: ${K.body}; background: ${K.panelRaise}; border: 1px solid ${K.edge}; border-top: 2px solid; border-radius: 10px; padding: 14px 14px 12px; cursor: pointer; }
        .cl-cardbtn.static { cursor: default; }
        .cl-cardbtn:not(.static):hover { border-color: ${K.accent}; border-top-color: inherit; }
        .cl-cardbtn p { margin: 0; font-size: 14px; line-height: 1.5; }
        .cl-card-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
        .cl-card-head b { color: ${K.ink}; font-size: 15.5px; line-height: 1.3; }
        .cl-card-tag { flex-shrink: 0; font-family: ${K.mono}; font-size: 10px; letter-spacing: 0.08em; text-transform: uppercase; border: 1px solid; border-radius: 4px; padding: 2px 6px; white-space: nowrap; }
        .cl-card-detail { color: ${K.ink}; border-top: 1px solid ${K.edgeSoft}; padding-top: 8px; margin-top: 4px; animation: cl-in 250ms ease both; overflow-wrap: anywhere; }
        .cl-card-link { color: ${K.accentInk}; font-size: 13.5px; text-decoration: underline; text-underline-offset: 3px; overflow-wrap: anywhere; }
        .cl-card-more { font-family: ${K.mono}; font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: ${K.accentInk}; margin-top: 4px; }
        .cl-card-srcs { display: flex; flex-direction: column; gap: 4px; margin-top: 4px; padding-top: 8px; border-top: 1px solid ${K.edgeSoft}; }
        .cl-card-srcs-h { font-family: ${K.mono}; font-size: 10px; letter-spacing: 0.12em; text-transform: uppercase; color: ${K.faint}; }

        .cl-moments { list-style: none; margin: 4px 0 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
        .cl-mo { border: 1px solid ${K.edge}; border-left: 3px solid ${K.edge}; border-radius: 10px; padding: 12px 14px; background: ${K.panelRaise}; }
        .cl-mo.flagged { border-left-color: ${K.accent}; }
        .cl-mo.right { border-left-color: ${K.ok}; }
        .cl-mo.wrong { border-left-color: ${K.warn}; }
        .cl-mo.clear { border-left-color: ${K.faint}; }
        .cl-mo-head { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 10px; margin-bottom: 4px; }
        .cl-mo-time { font-family: ${K.mono}; font-size: 12px; color: ${K.muted}; }
        .cl-mo-where { font-family: ${K.mono}; font-size: 10px; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; color: ${K.accentInk}; border: 1px solid ${K.edge}; border-radius: 4px; padding: 1px 6px; }
        .cl-mo-from { color: ${K.ink}; font-size: 14px; font-weight: 600; overflow-wrap: anywhere; }
        .cl-mo-text { margin: 0; color: ${K.body}; font-size: 14.5px; line-height: 1.55; }
        .cl-mo-flag { font: inherit; font-size: 13px; font-weight: 600; color: ${K.accentInk}; background: transparent; border: 1px solid ${K.edge}; border-radius: 8px; padding: 6px 11px; margin-top: 10px; cursor: pointer; }
        .cl-mo-flag:hover { border-color: ${K.accent}; }
        .cl-mo-ask { margin-top: 10px; padding-top: 10px; border-top: 1px solid ${K.edgeSoft}; }
        .cl-mo-ask .cl-q { font-size: 14px; }
        .cl-mo .cl-fb { margin-top: 10px; }

        .cl-ib { border: 1px solid ${K.edge}; border-radius: 14px; overflow: hidden; background: ${K.sunk}; margin-top: 4px; }
        .cl-ib-bar { display: flex; justify-content: space-between; align-items: center; padding: 9px 14px; font-family: ${K.mono}; font-size: 11px; font-weight: 600; letter-spacing: 0.12em; text-transform: uppercase; color: ${K.muted}; border-bottom: 1px solid ${K.edge}; background: ${K.panelRaise}; }
        .cl-ib-list { list-style: none; margin: 0; padding: 10px; display: flex; flex-direction: column; gap: 10px; }
        .cl-ib-msg { background: ${K.panel}; border: 1px solid ${K.edge}; border-left: 3px solid ${K.edge}; border-radius: 10px; padding: 12px 14px; min-width: 0; }
        .cl-ib-msg.flagged { border-left-color: ${K.accent}; }
        .cl-ib-msg.right { border-left-color: ${K.ok}; }
        .cl-ib-msg.wrong, .cl-ib-msg.missed { border-left-color: ${K.warn}; }
        .cl-ib-msg.clear { border-left-color: ${K.faint}; }
        .cl-ib-head { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
        .cl-ib-ch { font-family: ${K.mono}; font-size: 10px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; border-radius: 4px; padding: 2px 7px; color: ${K.accentInk}; background: ${K.accentSoft}; }
        .cl-ib-ch.sms { color: ${K.ok}; background: ${K.okSoft}; }
        .cl-ib-ch.teams { color: ${K.ink}; background: ${K.edgeSoft}; }
        .cl-ib-verdict { margin-left: auto; font-family: ${K.mono}; font-size: 10px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; }
        .cl-ib-verdict.phish { color: ${K.crit}; }
        .cl-ib-verdict.fine { color: ${K.ok}; }
        .cl-ib-from { display: flex; align-items: flex-start; gap: 8px; min-width: 0; }
        .cl-ib-from .cl-peek-wrap { flex: 1 1 auto; }
        .cl-peek-row { display: inline-flex; align-items: center; flex-wrap: wrap; gap: 4px 8px; max-width: 100%; }
        .cl-ib-av { flex-shrink: 0; width: 26px; height: 26px; border-radius: 50%; background: ${K.sunk}; color: ${K.muted}; font-family: ${K.mono}; font-size: 10.5px; font-weight: 700; display: inline-flex; align-items: center; justify-content: center; }
        .cl-ib-ext { font-family: ${K.mono}; font-size: 10px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: ${K.warn}; border: 1px solid ${K.warn}; border-radius: 4px; padding: 1px 6px; }
        .cl-ib-subj { color: ${K.ink}; font-weight: 600; font-size: 14.5px; margin-top: 6px; overflow-wrap: anywhere; }
        .cl-ib-body { margin-top: 6px; display: flex; flex-direction: column; align-items: flex-start; gap: 8px; min-width: 0; }
        .cl-ib-body p { margin: 0; color: ${K.body}; font-size: 14.5px; line-height: 1.55; }
        .cl-ib-msg.sms .cl-ib-body, .cl-ib-msg.teams .cl-ib-body { background: ${K.sunk}; border-radius: 4px 14px 14px 14px; padding: 10px 12px; max-width: 100%; box-sizing: border-box; }
        .cl-ib-file { display: inline-flex; align-items: center; gap: 8px; font-size: 13px; color: ${K.ink}; border: 1px solid ${K.edge}; border-radius: 8px; padding: 6px 10px; background: ${K.panelRaise}; overflow-wrap: anywhere; }
        .cl-peek-wrap { display: inline-flex; flex-direction: column; align-items: flex-start; gap: 4px; min-width: 0; max-width: 100%; }
        .cl-peek { font: inherit; text-align: left; cursor: help; background: transparent; border: none; padding: 0; color: ${K.ink}; -webkit-touch-callout: none; user-select: none; -webkit-user-select: none; overflow-wrap: anywhere; }
        .cl-peek.from { font-size: 14px; font-weight: 600; border-bottom: 1px dashed ${K.faint}; padding-top: 3px; }
        .cl-peek.link { color: ${K.accentInk}; font-size: 14px; font-weight: 600; text-decoration: underline; text-underline-offset: 3px; }
        .cl-ib-msg.email .cl-peek.link { text-decoration: none; color: ${K.onAccent}; background: ${K.accent}; border-radius: 6px; padding: 7px 14px; }
        .cl-peek:hover { opacity: 0.85; }
        .cl-peek-real { display: inline-flex; flex-wrap: wrap; align-items: baseline; gap: 2px 8px; font-family: ${K.mono}; font-size: 12px; color: ${K.ink}; background: ${K.warnSoft}; border: 1px dashed ${K.warn}; border-radius: 6px; padding: 4px 8px; max-width: 100%; box-sizing: border-box; animation: cl-in 200ms ease both; }
        .cl-peek-k { font-size: 10px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; color: ${K.warn}; }
        .cl-peek-v { overflow-wrap: anywhere; word-break: break-word; }
        .cl-peek-nudge { font-size: 12.5px; color: ${K.muted}; max-width: 46ch; }
        .cl-ib-calls { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
        .cl-ib-call { font: inherit; font-size: 13px; font-weight: 600; color: ${K.ink}; background: ${K.panelRaise}; border: 1px solid ${K.edge}; border-radius: 8px; padding: 7px 14px; cursor: pointer; }
        .cl-ib-call:hover { border-color: ${K.accent}; }
        .cl-ib-ask { margin-top: 10px; padding-top: 10px; border-top: 1px solid ${K.edgeSoft}; }
        .cl-ib-ask .cl-q { font-size: 14px; }
        .cl-ib-msg > .cl-fb { margin-top: 10px; }

        .cl-ph-day { list-style: none; margin: 2px 0 16px; padding: 0; display: flex; flex-wrap: wrap; gap: 6px; }
        .cl-ph-dot { font: inherit; font-family: ${K.mono}; font-size: 11.5px; font-weight: 600; color: ${K.muted}; background: ${K.panelRaise}; border: 1px solid ${K.edge}; border-radius: 999px; padding: 4px 10px; cursor: pointer; }
        .cl-ph-dot:disabled { cursor: default; }
        .cl-ph-dot.upcoming { color: ${K.faint}; border-style: dashed; }
        .cl-ph-dot.current { color: ${K.onAccent}; background: ${K.grad}; border-color: transparent; }
        .cl-ph-dot.right { color: ${K.ok}; border-color: ${K.ok}; background: ${K.okSoft}; }
        .cl-ph-dot.wrong { color: ${K.warn}; border-color: ${K.warn}; background: ${K.warnSoft}; }
        .cl-ph-dot:not(:disabled):hover { border-color: ${K.accent}; }
        .cl-ph-dot.end:not(.current):disabled { color: ${K.faint}; border-style: dashed; }
        .cl-ph-grid { display: grid; grid-template-columns: minmax(0, 1fr) 286px; grid-template-areas: "ctx phone" "fb phone"; grid-template-rows: auto 1fr; gap: 14px 22px; align-items: start; }
        .cl-ph-ctx { grid-area: ctx; border-left: 3px solid ${K.accent}; padding: 2px 0 2px 14px; animation: cl-in 250ms ease both; }
        .cl-ph-doing { margin: 0; font-size: 16px; line-height: 1.55; color: ${K.ink}; }
        .cl-ph-fb { grid-area: fb; margin-top: 0; animation: cl-in 250ms ease both; }
        .cl-ph-phone { grid-area: phone; justify-self: center; width: 100%; max-width: 286px; background: ${K.ink}; border-radius: 34px; padding: 9px; box-sizing: border-box; box-shadow: ${K.lift}; }
        .cl-ph-screen { position: relative; border-radius: 26px; padding: 8px 10px 12px; min-height: 344px; box-sizing: border-box; background: linear-gradient(165deg, rgba(10,112,133,0.92) 0%, rgba(87,68,201,0.9) 55%, rgba(165,17,127,0.82) 100%); display: flex; flex-direction: column; gap: 8px; overflow: hidden; }
        .cl-ph-status { display: flex; align-items: center; justify-content: space-between; font-family: ${K.mono}; font-size: 10.5px; font-weight: 600; color: ${K.onAccent}; padding: 0 6px; }
        .cl-ph-notch { width: 64px; height: 16px; border-radius: 999px; background: ${K.ink}; }
        .cl-ph-bars { display: inline-flex; align-items: flex-end; gap: 2px; height: 10px; }
        .cl-ph-bars i { display: block; width: 3px; background: ${K.onAccent}; border-radius: 1px; }
        .cl-ph-bars i:nth-child(1) { height: 4px; } .cl-ph-bars i:nth-child(2) { height: 7px; } .cl-ph-bars i:nth-child(3) { height: 10px; }
        .cl-ph-clock { text-align: center; font-family: ${K.display}; font-size: 40px; font-weight: 600; letter-spacing: -0.02em; line-height: 1.05; color: ${K.onAccent}; margin: 2px 0 4px; }
        .cl-ph-screen.busy .cl-ph-clock { font-size: 28px; margin: 0 0 2px; }
        .cl-ph-stack { position: relative; }
        .cl-ph-stack.many { padding-bottom: 14px; }
        .cl-ph-stack.many::before, .cl-ph-stack.many::after { content: ""; position: absolute; left: 9px; right: 9px; bottom: 6px; height: 24px; border-radius: 0 0 14px 14px; background: rgba(255,255,255,0.62); }
        .cl-ph-stack.many::after { left: 18px; right: 18px; bottom: 0; background: rgba(255,255,255,0.38); }
        .cl-ph-note { position: relative; z-index: 1; background: ${K.glassStrong}; border-radius: 14px; padding: 9px 11px 10px; display: flex; flex-direction: column; gap: 2px; color: ${K.ink}; animation: cl-in 250ms ease both; }
        .cl-ph-note b { font-size: 14px; line-height: 1.3; overflow-wrap: anywhere; }
        .cl-ph-note small { font-size: 12.5px; color: ${K.muted}; line-height: 1.4; overflow-wrap: anywhere; }
        .cl-ph-note p { margin: 0; font-size: 13px; line-height: 1.45; color: ${K.body}; }
        .cl-ph-app { display: flex; align-items: center; gap: 6px; font-family: ${K.mono}; font-size: 10px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: ${K.muted}; margin-bottom: 2px; }
        .cl-ph-icon { width: 14px; height: 14px; border-radius: 4px; background: ${K.grad}; flex-shrink: 0; }
        .cl-ph-icon.msg { background: ${K.ok}; }
        .cl-ph-now { margin-left: auto; font-weight: 500; letter-spacing: 0.04em; text-transform: none; }
        .cl-ph-acts { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; margin-top: auto; padding-top: 6px; }
        .cl-ph-act { font: inherit; display: flex; flex-direction: column; align-items: center; gap: 2px; text-align: center; color: ${K.ink}; background: ${K.glassStrong}; border: 2px solid transparent; border-radius: 12px; padding: 8px 4px 7px; cursor: pointer; }
        .cl-ph-act b { font-size: 13.5px; }
        .cl-ph-act small { font-size: 10.5px; line-height: 1.25; color: ${K.muted}; }
        .cl-ph-act:hover:not(:disabled) { border-color: ${K.ink}; }
        .cl-ph-act:disabled { cursor: default; opacity: 0.55; }
        .cl-ph-act.right, .cl-ph-act.wrong { opacity: 1; }
        .cl-ph-act.right { border-color: ${K.ok}; background: ${K.panel}; }
        .cl-ph-act.right b { color: ${K.ok}; }
        .cl-ph-act.wrong { border-color: ${K.crit}; background: ${K.panel}; }
        .cl-ph-act.wrong b { color: ${K.crit}; }
        .cl-ph-log { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
        .cl-ph-log li { display: grid; grid-template-columns: 48px minmax(0, 1fr) auto; align-items: baseline; gap: 4px 12px; border: 1px solid ${K.edge}; border-left: 3px solid ${K.ok}; border-radius: 10px; padding: 9px 12px; background: ${K.panelRaise}; font-size: 14px; }
        .cl-ph-log li.wrong { border-left-color: ${K.warn}; }
        .cl-ph-log-t { color: ${K.ink}; font-weight: 600; overflow-wrap: anywhere; }
        .cl-ph-log-t small { display: block; font-weight: 400; font-size: 13px; line-height: 1.45; color: ${K.muted}; margin-top: 2px; }
        .cl-ph-log-c { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 2px 12px; font-size: 13px; color: ${K.muted}; }
        .cl-ph-log li.wrong .cl-ph-log-c span:last-child b { color: ${K.warn}; }

        .cl-sc { margin-top: 2px; }
        .cl-sc-tabs { display: flex; gap: 8px; margin-bottom: 12px; }
        .cl-sc-tab { font: inherit; flex: 1 1 0; min-width: 0; text-align: left; display: flex; flex-direction: column; gap: 1px; color: ${K.ink}; background: ${K.panelRaise}; border: 1px solid ${K.edge}; border-radius: 10px; padding: 8px 12px; cursor: pointer; }
        .cl-sc-tab b { font-size: 14px; }
        .cl-sc-tab small { font-family: ${K.mono}; font-size: 11px; color: ${K.muted}; }
        .cl-sc-tab:hover { border-color: ${K.accent}; }
        .cl-sc-tab.on { border-color: ${K.accent}; background: ${K.accentSoft}; box-shadow: inset 0 -3px 0 ${K.accent}; }
        .cl-sc-tab.full small { color: ${K.ok}; }
        .cl-sc-grid { display: grid; grid-template-columns: minmax(0, 1fr) 248px; grid-template-areas: "pic panel" "out out"; gap: 14px 16px; align-items: start; }
        .cl-sc-pic { grid-area: pic; position: relative; border-radius: 14px; box-shadow: ${K.lift}; }
        .cl-sc-out { grid-area: out; display: flex; align-items: flex-start; gap: 14px; border-left: 3px solid ${K.accent}; padding: 2px 0 2px 14px; }
        .cl-sc-out .cl-sc-fb { margin-top: 0; flex: 1 1 auto; min-width: 0; }
        .cl-sc-out .cl-sc-next { flex-shrink: 0; margin-top: 0; }
        .cl-sc-art { display: block; width: 100%; height: auto; border-radius: 14px; }
        .cl-sc-spot { position: absolute; transform: translate(-50%, -50%); width: 30px; height: 30px; border-radius: 50%; border: 2px solid ${K.onAccent}; background: ${K.grad}; color: ${K.onAccent}; font: inherit; font-family: ${K.mono}; font-size: 13px; font-weight: 700; display: inline-flex; align-items: center; justify-content: center; padding: 0; cursor: pointer; box-shadow: 0 2px 10px rgba(20,22,29,0.35); animation: cl-sc-pulse 2.4s ease-in-out infinite; }
        .cl-sc-spot:hover { filter: brightness(1.1); }
        .cl-sc-spot.done { animation: none; }
        .cl-sc-spot.right { background: ${K.ok}; }
        .cl-sc-spot.wrong { background: ${K.warn}; }
        .cl-sc-spot.open { outline: 3px solid ${K.ink}; outline-offset: 2px; animation: none; }
        .cl-shell .cl-sc-spot:focus-visible { outline: 3px solid ${K.ink}; outline-offset: 2px; }
        @keyframes cl-sc-pulse { 0%, 100% { box-shadow: 0 2px 10px rgba(20,22,29,0.35), 0 0 0 0 rgba(87,68,201,0.45); } 50% { box-shadow: 0 2px 10px rgba(20,22,29,0.35), 0 0 0 8px rgba(87,68,201,0); } }
        .cl-sc-panel { grid-area: panel; align-self: stretch; border: 1px solid ${K.edge}; border-radius: 12px; background: ${K.panelRaise}; padding: 14px; min-width: 0; }
        .cl-sc-empty { margin: 0; font-size: 14px; color: ${K.muted}; }
        .cl-sc-title { display: block; color: ${K.ink}; font-size: 15.5px; line-height: 1.3; margin-bottom: 6px; }
        .cl-sc-seen { margin: 0 0 12px; font-size: 14px; line-height: 1.5; color: ${K.body}; }
        .cl-sc-calls { display: flex; flex-wrap: wrap; gap: 8px; }
        .cl-sc-call { font: inherit; flex: 1 1 auto; font-size: 13.5px; font-weight: 600; color: ${K.ink}; background: ${K.panel}; border: 1px solid ${K.edge}; border-radius: 9px; padding: 8px 10px; cursor: pointer; }
        .cl-sc-call:hover:not(:disabled) { border-color: ${K.accent}; }
        .cl-sc-call:disabled { cursor: default; }
        .cl-sc-call.right { border-color: ${K.ok}; background: ${K.okSoft}; color: ${K.ok}; }
        .cl-sc-call.wrong { border-color: ${K.crit}; background: ${K.critSoft}; color: ${K.crit}; }
        .cl-sc-out { animation: cl-in 250ms ease both; }

        .cl-ob-grid { display: flex; flex-direction: column; gap: 14px; }
        .cl-ob-meant { border-left: 3px solid ${K.accent}; padding: 2px 0 2px 14px; animation: cl-in 250ms ease both; }
        .cl-ob-meant p { margin: 0; font-size: 16px; line-height: 1.55; color: ${K.ink}; }
        .cl-ob-draft { border: 1px solid ${K.edge}; border-radius: 14px; background: ${K.panel}; box-shadow: ${K.lift}; overflow: hidden; animation: cl-in 250ms ease both; }
        .cl-ob-top { display: flex; align-items: center; flex-wrap: wrap; gap: 6px 12px; padding: 9px 14px; background: ${K.grad}; color: ${K.onAccent}; }
        .cl-ob-kind { font-family: ${K.mono}; font-size: 11px; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; }
        .cl-ob-cls { display: inline-flex; align-items: center; gap: 6px; font-family: ${K.mono}; font-size: 10.5px; letter-spacing: 0.08em; text-transform: uppercase; opacity: 0.95; }
        .cl-ob-cls span { background: ${K.panel} !important; }
        .cl-ob-stamp { margin-left: auto; font-family: ${K.mono}; font-size: 10.5px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: ${K.ink}; background: ${K.panel}; border-radius: 999px; padding: 3px 9px; }
        .cl-ob-stamp.right { color: ${K.ok}; }
        .cl-ob-stamp.wrong { color: ${K.warn}; }
        .cl-ob-title { display: grid; grid-template-columns: 120px minmax(0, 1fr); gap: 4px 12px; align-items: baseline; padding: 11px 14px; border-bottom: 1px solid ${K.edgeSoft}; }
        .cl-ob-title b { color: ${K.ink}; font-size: 15px; line-height: 1.35; overflow-wrap: anywhere; }
        .cl-ob-k { font-family: ${K.mono}; font-size: 10.5px; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; color: ${K.faint}; }
        .cl-ob-parts { list-style: none; margin: 0; padding: 0; }
        .cl-ob-part { display: grid; grid-template-columns: 120px minmax(0, 1fr) auto; gap: 6px 12px; align-items: start; padding: 10px 14px; border-bottom: 1px solid ${K.edgeSoft}; }
        .cl-ob-part > .cl-ob-k { padding-top: 3px; }
        .cl-ob-part.fault { background: ${K.okSoft}; box-shadow: inset 3px 0 0 ${K.ok}; }
        .cl-ob-part.miss { box-shadow: inset 3px 0 0 ${K.warn}; }
        .cl-ob-v { min-width: 0; display: flex; flex-direction: column; gap: 6px; font-size: 14.5px; line-height: 1.45; color: ${K.ink}; overflow-wrap: anywhere; }
        .cl-ob-val { display: inline; }
        .cl-ob-val .cl-ib-ext { display: inline-block; margin-left: 8px; vertical-align: 1px; white-space: nowrap; overflow-wrap: normal; }
        .cl-ob-was { color: ${K.faint}; font-size: 13px; }
        .cl-ob-now { color: ${K.ok}; font-weight: 600; }
        .cl-ob-now-k { display: inline-block; margin-right: 8px; font-family: ${K.mono}; font-size: 10px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; color: ${K.onAccent}; background: ${K.ok}; border-radius: 4px; padding: 1px 6px; vertical-align: 2px; }
        .cl-ob-log li { grid-template-columns: 72px minmax(0, 1fr) auto; }
        .cl-ob-doc { display: block; font-family: ${K.mono}; font-size: 12.5px; line-height: 1.7; color: ${K.ink}; background: ${K.sunk}; border: 1px solid ${K.edge}; border-radius: 8px; padding: 8px 11px; }
        .cl-ob-bar { background: ${K.ink}; color: transparent; border-radius: 2px; padding: 1px 2px; }
        .cl-ob-sel { background: ${K.accentSoft}; color: ${K.ink}; border-radius: 2px; padding: 1px 2px; box-shadow: inset 0 -2px 0 ${K.accent}; }
        .cl-ob-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
        .cl-ob-found { display: flex; flex-direction: column; gap: 4px; font-size: 13.5px; line-height: 1.5; color: ${K.body}; border-left: 2px solid ${K.accent}; padding: 2px 0 2px 10px; animation: cl-in 250ms ease both; }
        .cl-ob-found-k { font-family: ${K.mono}; font-size: 10px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; color: ${K.accentInk}; }
        .cl-ob-table { border-collapse: collapse; font-size: 12.5px; margin-top: 4px; max-width: 100%; }
        .cl-ob-table th, .cl-ob-table td { text-align: left; padding: 4px 10px 4px 0; border-bottom: 1px solid ${K.edgeSoft}; }
        .cl-ob-table th { font-family: ${K.mono}; font-size: 10px; letter-spacing: 0.08em; text-transform: uppercase; color: ${K.faint}; font-weight: 600; }
        .cl-ob-you { font-family: ${K.mono}; font-size: 10.5px; letter-spacing: 0.06em; text-transform: uppercase; color: ${K.muted}; }
        .cl-ob-acts { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 6px; }
        .cl-ob-look, .cl-ob-fix { font: inherit; font-size: 12.5px; font-weight: 600; border-radius: 8px; padding: 5px 10px; cursor: pointer; white-space: nowrap; }
        .cl-ob-look { color: ${K.accentInk}; background: ${K.accentSoft}; border: 1px solid transparent; }
        .cl-ob-look:hover { border-color: ${K.accent}; }
        .cl-ob-fix { color: ${K.ink}; background: ${K.panelRaise}; border: 1px solid ${K.edge}; }
        .cl-ob-fix:hover { border-color: ${K.warn}; color: ${K.warn}; }
        .cl-ob-body { padding: 12px 14px; font-size: 14.5px; line-height: 1.55; color: ${K.body}; white-space: pre-line; border-bottom: 1px solid ${K.edgeSoft}; }
        .cl-ob-foot { display: flex; align-items: center; justify-content: flex-end; gap: 12px; padding: 10px 14px; background: ${K.panelRaise}; }
        .cl-ob-ask { margin-right: auto; font-size: 13px; color: ${K.muted}; }
        .cl-ob-send { font: inherit; font-size: 14px; font-weight: 700; color: ${K.onAccent}; background: ${K.grad}; border: none; border-radius: 10px; padding: 8px 20px; cursor: pointer; white-space: nowrap; }
        .cl-ob-send:hover { filter: brightness(1.08); }
        .cl-ob-done { font-family: ${K.mono}; font-size: 11.5px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: ${K.muted}; }
        .cl-ob-fb { margin-top: 0; animation: cl-in 250ms ease both; }

        .cl-pay { display: flex; flex-direction: column; gap: 14px; }
        .cl-pay-run { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0; margin: 0; border: 1px solid ${K.edge}; border-radius: 12px; background: ${K.panel}; overflow: hidden; }
        .cl-pay-run > div { padding: 8px 12px; border-left: 1px solid ${K.edgeSoft}; min-width: 0; }
        .cl-pay-run > div:first-child { border-left: none; }
        .cl-pay-run dt { font-family: ${K.mono}; font-size: 10px; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; color: ${K.faint}; }
        .cl-pay-run dd { margin: 2px 0 0; font-family: ${K.mono}; font-size: 15px; font-weight: 700; color: ${K.ink}; font-variant-numeric: tabular-nums; white-space: nowrap; }
        .cl-pay-run .stop dd { color: ${K.ok}; }
        .cl-pay-run .lost.on { background: ${K.critSoft}; }
        .cl-pay-run .lost.on dd { color: ${K.crit}; }
        .cl-pay-queue { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
        .cl-pay-req { font: inherit; width: 100%; height: 100%; text-align: left; display: flex; flex-direction: column; gap: 3px; color: ${K.ink}; background: ${K.panelRaise}; border: 1px solid ${K.edge}; border-left: 4px solid ${K.edge}; border-radius: 10px; padding: 8px 10px; cursor: pointer; transition: border-color 140ms ease, box-shadow 140ms ease; }
        .cl-pay-req:hover { border-color: ${K.accent}; }
        .cl-pay-req.on { background: ${K.panel}; border-color: ${K.accent}; box-shadow: 0 0 0 2px ${K.accentSoft}, ${K.lift}; }
        .cl-pay-req.right { border-left-color: ${K.ok}; }
        .cl-pay-req.wrong { border-left-color: ${K.warn}; }
        .cl-pay-q-when { font-family: ${K.mono}; font-size: 10.5px; letter-spacing: 0.06em; text-transform: uppercase; color: ${K.muted}; }
        .cl-pay-q-from { font-size: 13.5px; line-height: 1.3; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
        .cl-pay-q-foot { margin-top: auto; display: flex; align-items: baseline; justify-content: space-between; gap: 6px; flex-wrap: wrap; }
        .cl-pay-q-amt { font-family: ${K.mono}; font-size: 12.5px; font-weight: 700; font-variant-numeric: tabular-nums; }
        .cl-pay-q-st { font-family: ${K.mono}; font-size: 10px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: ${K.faint}; }
        .cl-pay-req.right .cl-pay-q-st { color: ${K.ok}; }
        .cl-pay-req.wrong .cl-pay-q-st { color: ${K.warn}; }
        .cl-pay-grid { display: flex; flex-direction: column; gap: 12px; }
        .cl-pay-doc { scroll-margin-top: 70px; border: 1px solid ${K.edge}; border-radius: 14px; background: ${K.panel}; box-shadow: ${K.lift}; overflow: hidden; animation: cl-in 250ms ease both; }
        .cl-pay-top { display: flex; align-items: center; flex-wrap: wrap; gap: 6px 12px; padding: 9px 14px; background: ${K.grad}; color: ${K.onAccent}; font-family: ${K.mono}; font-size: 11px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; }
        .cl-pay-at { opacity: 0.9; }
        .cl-pay-stamp { margin-left: auto; color: ${K.ink}; background: ${K.panel}; border-radius: 999px; padding: 3px 9px; font-size: 10.5px; }
        .cl-pay-stamp.right { color: ${K.ok}; }
        .cl-pay-stamp.wrong { color: ${K.warn}; }
        .cl-pay-meta { margin: 0; }
        .cl-pay-meta > div { display: grid; grid-template-columns: 84px minmax(0, 1fr); gap: 4px 12px; align-items: baseline; padding: 9px 14px; border-bottom: 1px solid ${K.edgeSoft}; }
        .cl-pay-meta dt, .cl-pay-k { font-family: ${K.mono}; font-size: 10.5px; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; color: ${K.faint}; }
        .cl-pay-meta dd { margin: 0; min-width: 0; color: ${K.ink}; font-size: 14.5px; line-height: 1.4; overflow-wrap: anywhere; }
        .cl-pay-meta dd b { margin-right: 8px; }
        .cl-pay-addr { font-family: ${K.mono}; font-size: 12.5px; color: ${K.muted}; }
        .cl-pay-text { margin: 0; padding: 12px 14px; font-size: 14.5px; line-height: 1.55; color: ${K.body}; }
        .cl-pay-file { display: flex; align-items: center; gap: 8px; margin: 0 14px 12px; padding: 6px 10px; width: fit-content; max-width: calc(100% - 28px); box-sizing: border-box; font-size: 13px; color: ${K.ink}; background: ${K.sunk}; border-radius: 8px; overflow-wrap: anywhere; }
        .cl-pay-file svg { flex: none; color: ${K.muted}; }
        .cl-pay-slip { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 8px 16px; padding: 11px 14px; background: ${K.panelRaise}; border-top: 1px dashed ${K.edge}; }
        .cl-pay-slip > div { display: flex; flex-direction: column; gap: 2px; min-width: 0; color: ${K.ink}; font-size: 14px; overflow-wrap: anywhere; }
        .cl-pay-slip > div.wide { grid-column: 1 / -1; font-family: ${K.mono}; font-size: 12.5px; }
        .cl-pay-amt { font-family: ${K.mono}; font-size: 17px; font-variant-numeric: tabular-nums; }
        .cl-pay-checks ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
        .cl-pay-check { font: inherit; display: inline-flex; align-items: center; gap: 8px; font-size: 13.5px; font-weight: 600; color: ${K.accentInk}; background: ${K.accentSoft}; border: 1px solid transparent; border-radius: 9px; padding: 7px 12px; cursor: pointer; text-align: left; }
        .cl-pay-check:hover { border-color: ${K.accent}; }
        .cl-pay-check svg { flex: none; }
        .cl-pay-found { border: 1px solid ${K.edge}; border-left: 3px solid ${K.accent}; border-radius: 9px; background: ${K.panel}; padding: 8px 12px; animation: cl-in 250ms ease both; }
        .cl-pay-found.match { border-left-color: ${K.ok}; }
        .cl-pay-found.mismatch { border-left-color: ${K.crit}; }
        .cl-pay-found-h { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 4px 10px; font-size: 13px; font-weight: 600; color: ${K.ink}; }
        .cl-pay-res { font-family: ${K.mono}; font-size: 10px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: ${K.accentInk}; }
        .cl-pay-found.match .cl-pay-res { color: ${K.ok}; }
        .cl-pay-found.mismatch .cl-pay-res { color: ${K.crit}; }
        .cl-pay-found p { margin: 4px 0 0; font-size: 13.5px; line-height: 1.5; color: ${K.body}; }
        .cl-pay-decide { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
        .cl-pay-act { font: inherit; display: flex; flex-direction: column; align-items: center; gap: 2px; text-align: center; color: ${K.ink}; background: ${K.glassStrong}; border: 2px solid ${K.edge}; border-radius: 12px; padding: 9px 6px 8px; cursor: pointer; }
        .cl-pay-act b { font-size: 14.5px; }
        .cl-pay-act small { font-size: 11.5px; line-height: 1.3; color: ${K.muted}; }
        .cl-pay-act:hover:not(:disabled) { border-color: ${K.ink}; }
        .cl-pay-act:disabled { cursor: default; opacity: 0.55; }
        .cl-pay-act.right, .cl-pay-act.wrong { opacity: 1; background: ${K.panel}; }
        .cl-pay-act.right { border-color: ${K.ok}; }
        .cl-pay-act.right b { color: ${K.ok}; }
        .cl-pay-act.wrong { border-color: ${K.crit}; }
        .cl-pay-act.wrong b { color: ${K.crit}; }
        .cl-pay-out { display: flex; flex-direction: column; align-items: flex-start; gap: 10px; animation: cl-in 250ms ease both; }
        .cl-pay-fb { margin-top: 0; }
        .cl-pay-why { display: block; margin-top: 6px; }
        .cl-pay-log li { grid-template-columns: 76px minmax(0, 1fr) auto; }

        .cl-call { display: flex; flex-direction: column; gap: 12px; }
        .cl-call-ctx { border-left: 3px solid ${K.accent}; padding: 2px 0 2px 14px; animation: cl-in 250ms ease both; }
        .cl-call-ctx .cl-label { margin-bottom: 4px; }
        .cl-call-ctx p { margin: 0; font-size: 15px; line-height: 1.55; color: ${K.ink}; }
        .cl-call-grid { display: grid; grid-template-columns: 240px minmax(0, 1fr); gap: 16px; align-items: start; }
        .cl-call-win { position: sticky; top: 68px; display: flex; flex-direction: column; padding-bottom: 12px; border-radius: 16px; overflow: hidden; background: ${K.ink}; color: ${K.onAccent}; box-shadow: ${K.lift}; }
        .cl-call-bar { display: flex; justify-content: space-between; gap: 8px; padding: 8px 12px; font-family: ${K.mono}; font-size: 10.5px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; color: rgba(255,255,255,0.78); }
        .cl-call-art { display: block; width: 100%; height: auto; aspect-ratio: 320 / 200; }
        .cl-call-art.ringing .cl-call-ring { transform-box: fill-box; transform-origin: center; animation: cl-ring 1.6s ease-out infinite; }
        .cl-call-art.ringing .cl-call-ring.r2 { animation-delay: 0.4s; }
        @keyframes cl-ring { from { opacity: 1; transform: scale(0.85); } to { opacity: 0; transform: scale(1.3); } }
        .cl-call-who { display: flex; flex-direction: column; gap: 1px; padding: 10px 12px 0; min-width: 0; }
        .cl-call-who b { font-size: 16px; color: ${K.onAccent}; }
        .cl-call-who span { font-size: 13px; color: rgba(255,255,255,0.82); }
        .cl-call-who small { margin-top: 3px; font-family: ${K.mono}; font-size: 11px; line-height: 1.4; color: rgba(255,255,255,0.66); overflow-wrap: anywhere; }
        .cl-call-others { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 6px; padding: 8px 12px 0; }
        .cl-call-others > span:first-child { flex-basis: 100%; font-family: ${K.mono}; font-size: 10px; letter-spacing: 0.08em; text-transform: uppercase; color: rgba(255,255,255,0.6); }
        .cl-call-chip { font-size: 12px; color: ${K.onAccent}; background: rgba(255,255,255,0.14); border-radius: 999px; padding: 2px 9px; }
        .cl-call-answer { margin: 12px 12px 0; font: inherit; font-size: 15px; font-weight: 700; display: inline-flex; align-items: center; justify-content: center; gap: 8px; color: ${K.onAccent}; background: ${K.ok}; border: none; border-radius: 999px; padding: 10px 14px; cursor: pointer; }
        .cl-call-answer:hover { filter: brightness(1.1); }
        .cl-call-answer:focus-visible { outline: 3px solid ${K.onAccent}; outline-offset: 2px; }
        .cl-call-talk { min-width: 0; display: flex; flex-direction: column; gap: 12px; }
        .cl-call-wait { margin: 0; padding: 14px 16px; border: 1px dashed ${K.edge}; border-radius: 12px; font-size: 14px; color: ${K.muted}; }
        .cl-call-log { scroll-margin-top: 70px; list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
        .cl-call-line.you { scroll-margin-top: 70px; }
        .cl-call-line { display: flex; flex-direction: column; gap: 2px; max-width: 92%; box-sizing: border-box; padding: 8px 12px; border-radius: 12px; animation: cl-in 250ms ease both; }
        .cl-call-line > span { font-family: ${K.mono}; font-size: 10px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; color: ${K.faint}; }
        .cl-call-line p { margin: 0; font-size: 14.5px; line-height: 1.5; color: ${K.ink}; }
        .cl-call-line.them { align-self: flex-start; background: ${K.panel}; border: 1px solid ${K.edge}; border-top-left-radius: 4px; }
        .cl-call-line.you { align-self: flex-end; background: ${K.accentSoft}; border: 1px solid transparent; border-top-right-radius: 4px; }
        .cl-call-line.you > span { color: ${K.accentInk}; }
        .cl-call-line.event { align-self: stretch; max-width: none; background: ${K.sunk}; border-radius: 10px; }
        .cl-call-line.event p { color: ${K.body}; }
        .cl-call-fb { margin: 0; padding: 8px 12px; border-left: 3px solid ${K.ok}; border-radius: 0 10px 10px 0; background: ${K.panelRaise}; font-size: 13.5px; line-height: 1.5; animation: cl-in 250ms ease both; }
        .cl-call-fb.ok { border-left-color: ${K.warn}; }
        .cl-call-fb.wrong { border-left-color: ${K.crit}; }
        .cl-call-opts { scroll-margin-bottom: 16px; display: flex; flex-direction: column; gap: 6px; animation: cl-in 250ms ease both; }
        .cl-call-opts .cl-label { margin-bottom: 2px; }
        .cl-call-opt { font: inherit; text-align: left; display: flex; flex-direction: column; gap: 2px; color: ${K.ink}; background: ${K.glassStrong}; border: 1px solid ${K.edge}; border-radius: 10px; padding: 9px 12px; cursor: pointer; transition: border-color 140ms ease; }
        .cl-call-opt b { font-size: 14.5px; }
        .cl-call-opt small { font-size: 13px; line-height: 1.4; color: ${K.muted}; }
        .cl-call-opt:hover { border-color: ${K.accent}; }
        .cl-call-end { scroll-margin-bottom: 16px; border: 1px solid ${K.edge}; border-left: 4px solid ${K.ok}; border-radius: 12px; background: ${K.panel}; padding: 10px 14px; animation: cl-in 250ms ease both; }
        .cl-call-end.wrong { border-left-color: ${K.warn}; }
        .cl-call-end-h { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 4px 10px; font-family: ${K.mono}; font-size: 10.5px; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase; color: ${K.faint}; }
        .cl-call-stamp { font-weight: 700; border-radius: 999px; padding: 2px 9px; }
        .cl-call-stamp.right { color: ${K.ok}; background: ${K.okSoft}; }
        .cl-call-stamp.safe { color: ${K.accentInk}; background: ${K.accentSoft}; }
        .cl-call-stamp.wrong { color: ${K.warn}; background: ${K.warnSoft}; }
        .cl-call-end p { margin: 6px 0 0; font-size: 14px; line-height: 1.5; color: ${K.body}; }
        .cl-call-end p b { color: ${K.ink}; }
        .cl-calls-log li { grid-template-columns: 76px minmax(0, 1fr); }
        .cl-calls-log .cl-ph-log-c { grid-column: 2; justify-content: flex-start; }

        .cl-rp { display: flex; flex-direction: column; gap: 14px; }
        .cl-rp-inc { display: grid; grid-template-columns: 220px minmax(0, 1fr); gap: 16px; align-items: start; animation: cl-in 250ms ease both; }
        .cl-rp-art { display: block; width: 100%; height: auto; aspect-ratio: 320 / 120; border-radius: 12px; border: 1px solid ${K.edge}; }
        .cl-rp-inc-body .cl-label { margin-bottom: 2px; }
        .cl-rp-title { margin: 0 0 4px; font-size: 18px; line-height: 1.3; color: ${K.ink}; }
        .cl-rp-inc-body p { margin: 0; font-size: 15px; line-height: 1.55; color: ${K.body}; }
        .cl-rp-inc-body .cl-rp-tempt { margin-top: 10px; padding: 8px 12px; border-left: 3px solid ${K.warn}; border-radius: 0 10px 10px 0; background: ${K.warnSoft}; color: ${K.ink}; font-style: italic; }
        .cl-rp-tempt span { display: block; font-style: normal; font-family: ${K.mono}; font-size: 10px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; color: ${K.warn}; margin-bottom: 2px; }
        .cl-rp-grid { display: grid; grid-template-columns: minmax(0, 1fr) 260px; gap: 16px; align-items: start; }
        .cl-rp-steps { display: flex; flex-direction: column; gap: 14px; min-width: 0; }
        .cl-rp-step { scroll-margin-top: 70px; scroll-margin-bottom: 16px; display: flex; flex-direction: column; gap: 8px; animation: cl-in 250ms ease both; }
        .cl-rp-step-h { display: flex; align-items: flex-start; gap: 8px; font-size: 15px; font-weight: 600; color: ${K.ink}; }
        .cl-rp-n { flex-shrink: 0; width: 22px; height: 22px; border-radius: 50%; font-family: ${K.mono}; font-size: 11px; display: inline-flex; align-items: center; justify-content: center; color: ${K.onAccent}; background: ${K.grad}; }
        .cl-rp-opts { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; }
        .cl-rp-opt { font: inherit; text-align: left; display: flex; flex-direction: column; gap: 2px; color: ${K.ink}; background: ${K.glassStrong}; border: 1px solid ${K.edge}; border-radius: 10px; padding: 9px 12px; cursor: pointer; transition: border-color 150ms ease; }
        .cl-rp-opt b { font-size: 14px; line-height: 1.35; }
        .cl-rp-opt small { font-size: 12.5px; line-height: 1.4; color: ${K.muted}; }
        .cl-rp-opt:hover:not(:disabled) { border-color: ${K.accent}; }
        .cl-rp-opt:disabled { cursor: default; }
        .cl-rp-opt:disabled:not(.right):not(.on) { opacity: 0.6; }
        .cl-rp-opt.right { border-color: ${K.ok}; background: ${K.okSoft}; }
        .cl-rp-opt.ok { border-color: ${K.warn}; background: ${K.warnSoft}; }
        .cl-rp-opt.wrong { border-color: ${K.crit}; background: ${K.critSoft}; }
        .cl-rp-fb { margin: 0; padding: 8px 12px; border-left: 3px solid ${K.ok}; border-radius: 0 10px 10px 0; background: ${K.panelRaise}; font-size: 13.5px; line-height: 1.5; animation: cl-in 250ms ease both; }
        .cl-rp-fb.ok { border-left-color: ${K.warn}; }
        .cl-rp-fb.wrong { border-left-color: ${K.crit}; }
        .cl-rp-chips { display: flex; flex-wrap: wrap; gap: 6px; }
        .cl-rp-chip { font: inherit; font-size: 13.5px; line-height: 1.35; text-align: left; display: inline-flex; align-items: flex-start; gap: 7px; max-width: 100%; color: ${K.ink}; background: ${K.glassStrong}; border: 1px solid ${K.edge}; border-radius: 10px; padding: 7px 11px; cursor: pointer; }
        .cl-rp-chip:hover:not(:disabled) { border-color: ${K.accent}; }
        .cl-rp-chip:disabled { cursor: default; }
        .cl-rp-chip.on { border-color: ${K.accent}; background: ${K.accentSoft}; }
        .cl-rp-chip.right { border-color: ${K.ok}; background: ${K.okSoft}; }
        .cl-rp-chip.missed { border-style: dashed; border-color: ${K.warn}; }
        .cl-rp-chip.wrong { border-color: ${K.crit}; background: ${K.critSoft}; }
        .cl-rp-chip.left { opacity: 0.6; }
        .cl-rp-tick { flex-shrink: 0; display: inline-flex; margin-top: 3px; color: ${K.accentInk}; }
        .cl-rp-check { align-self: flex-start; }
        .cl-rp-why { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 5px; animation: cl-in 250ms ease both; }
        .cl-rp-why li { display: grid; grid-template-columns: 104px minmax(0, 1fr); gap: 2px 10px; font-size: 13px; line-height: 1.45; color: ${K.body}; padding: 6px 10px; border-radius: 8px; background: ${K.panelRaise}; border-left: 3px solid ${K.ok}; }
        .cl-rp-why li.missed { border-left-color: ${K.warn}; }
        .cl-rp-why li.wrong { border-left-color: ${K.crit}; }
        .cl-rp-why li.left { border-left-color: ${K.edge}; }
        .cl-rp-why b { color: ${K.ink}; font-weight: 600; }
        .cl-rp-why-k { font-family: ${K.mono}; font-size: 10px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: ${K.faint}; padding-top: 2px; }
        .cl-rp-sendrow { scroll-margin-bottom: 16px; display: flex; justify-content: flex-start; }
        .cl-rp-draft { position: sticky; top: 68px; border: 1px solid ${K.edge}; border-top: 4px solid ${K.accent}; border-radius: 12px; background: ${K.panel}; padding: 10px 14px 12px; box-shadow: ${K.lift}; }
        .cl-rp-draft.sent { border-top-color: ${K.ok}; }
        .cl-rp-draft-h { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 4px 8px; font-family: ${K.mono}; font-size: 10.5px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; color: ${K.faint}; margin-bottom: 6px; }
        .cl-rp-stamp { border-radius: 999px; padding: 2px 9px; }
        .cl-rp-stamp.right { color: ${K.ok}; background: ${K.okSoft}; }
        .cl-rp-stamp.safe { color: ${K.accentInk}; background: ${K.accentSoft}; }
        .cl-rp-stamp.wrong { color: ${K.warn}; background: ${K.warnSoft}; }
        .cl-rp-draft dl { margin: 0; display: flex; flex-direction: column; gap: 8px; }
        .cl-rp-draft dt { font-family: ${K.mono}; font-size: 10px; letter-spacing: 0.08em; text-transform: uppercase; color: ${K.faint}; }
        .cl-rp-draft dd { margin: 2px 0 0; font-size: 13.5px; line-height: 1.45; color: ${K.ink}; overflow-wrap: anywhere; }
        .cl-rp-draft ul { margin: 0; padding-left: 16px; display: flex; flex-direction: column; gap: 3px; }
        .cl-rp-draft li.wrong { text-decoration: line-through; color: ${K.muted}; }
        .cl-rp-empty { color: ${K.faint}; font-style: italic; }
        .cl-rp-sent { scroll-margin-top: 70px; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 12px; animation: cl-in 250ms ease both; }
        .cl-rp-model { border: 1px solid ${K.edge}; border-left: 4px solid ${K.ok}; border-radius: 12px; background: ${K.panel}; padding: 10px 14px; }
        .cl-rp-model p { margin: 0 0 6px; font-size: 14px; line-height: 1.5; color: ${K.ink}; }
        .cl-rp-model p:last-child { margin-bottom: 0; }
        .cl-rp-after { border: 1px solid ${K.edge}; border-radius: 12px; background: ${K.panelRaise}; padding: 10px 14px; }
        .cl-rp-after ol { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
        .cl-rp-after li { display: grid; grid-template-columns: 48px minmax(0, 1fr); gap: 8px; align-items: baseline; }
        .cl-rp-after p { margin: 0; font-size: 13.5px; line-height: 1.5; color: ${K.body}; }
        .cl-rp-clock { font-family: ${K.mono}; font-size: 12px; font-weight: 700; color: ${K.ok}; }
        .cl-rp-quiet { grid-column: 1 / -1; padding: 9px 14px; border-left: 4px solid ${K.warn}; border-radius: 0 12px 12px 0; background: ${K.warnSoft}; font-size: 14px; line-height: 1.5; color: ${K.body}; }
        .cl-rp-quiet b { color: ${K.ink}; }
        .cl-rp-log li { grid-template-columns: 76px minmax(0, 1fr); }
        .cl-rp-log .cl-ph-log-c { grid-column: 2; justify-content: flex-start; }
        .cl-outro { margin-top: 18px; border: 1px solid ${K.edge}; border-top: 4px solid ${K.ok}; border-radius: 14px; background: ${K.panel}; padding: 14px 16px; }
        .cl-outro-h { margin: 0 0 4px; font-size: 18px; font-weight: 600; line-height: 1.3; color: ${K.ink}; }
        .cl-outro .cl-p { margin: 0 0 10px; }
        .cl-outro-list { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px 14px; }
        .cl-outro-list li { display: flex; align-items: flex-start; gap: 9px; }
        .cl-outro-list b { display: block; font-size: 13.5px; color: ${K.ink}; }
        .cl-outro-list small { display: block; font-size: 13px; line-height: 1.4; color: ${K.muted}; }
        .cl-outro-n { flex-shrink: 0; width: 22px; height: 22px; border-radius: 50%; font-family: ${K.mono}; font-size: 11px; display: inline-flex; align-items: center; justify-content: center; color: ${K.ok}; background: ${K.okSoft}; border: 1px solid ${K.ok}; }

        .cl-toggles { display: flex; flex-direction: column; gap: 12px; margin-top: 12px; }
        .cl-toggle { display: flex; gap: 14px; align-items: flex-start; border: 1px solid ${K.edge}; border-radius: 10px; padding: 14px; background: ${K.panelRaise}; }
        .cl-toggle b { display: block; color: ${K.ink}; font-size: 15px; margin-bottom: 4px; }
        .cl-toggle small { color: ${K.muted}; font-size: 13.5px; line-height: 1.5; display: block; }
        .cl-state { font-family: ${K.mono}; font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: ${K.accentInk}; margin-left: 6px; }
        .cl-switch { flex-shrink: 0; width: 44px; height: 24px; border-radius: 999px; border: 1px solid ${K.edge}; background: ${K.sunk}; position: relative; cursor: pointer; margin-top: 2px; }
        .cl-switch.on { background: ${K.accent}; border-color: ${K.accent}; }
        .cl-knob { position: absolute; top: 2px; left: 2px; width: 18px; height: 18px; border-radius: 50%; background: ${K.ink}; transition: left 150ms ease; }
        .cl-switch.on .cl-knob { left: 22px; background: ${K.onAccent}; }

        .cl-tls { display: grid; grid-template-columns: 1fr; gap: 14px; margin-top: 12px; }
        .cl-tls.two { grid-template-columns: 1fr 1fr; }
        .cl-tl { border: 1px solid ${K.edge}; border-radius: 10px; padding: 14px; background: ${K.panelRaise}; }
        .cl-tl.after { border-color: ${K.warn}; animation: cl-in 250ms ease both; }
        .cl-tl ol { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
        .cl-tl li { display: flex; gap: 10px; align-items: flex-start; font-size: 14px; color: ${K.body}; }
        .cl-tl-n { flex-shrink: 0; width: 22px; height: 22px; border-radius: 50%; border: 1px solid ${K.edge}; font-family: ${K.mono}; font-size: 11px; display: inline-flex; align-items: center; justify-content: center; color: ${K.muted}; }
        .cl-tl.after .cl-tl-n { border-color: ${K.warn}; color: ${K.warn}; }

        .cl-contact { display: flex; align-items: center; gap: 14px; border: 1px solid ${K.accent}; background: ${K.accentSoft}; border-radius: 12px; padding: 14px 16px; margin-top: 8px; }
        .cl-contact-avatar { width: 44px; height: 44px; border-radius: 50%; background: ${K.accent}; color: ${K.onAccent}; font-weight: 700; font-size: 18px; display: inline-flex; align-items: center; justify-content: center; }
        .cl-contact b { display: block; color: ${K.ink}; font-size: 17px; }
        .cl-contact small { color: ${K.muted}; font-size: 13.5px; }
        .cl-script { margin: 0; padding-left: 22px; display: flex; flex-direction: column; gap: 6px; color: ${K.ink}; font-size: 15px; }

        .cl-attach { display: inline-flex; align-items: center; gap: 8px; font-size: 13px; color: ${K.ink}; background: ${K.panelRaise}; border: 1px solid ${K.edge}; border-radius: 8px; padding: 6px 10px; margin: 4px 0 12px; }
        .cl-doc-icon { display: inline-block; width: 12px; height: 15px; border: 1.5px solid ${K.accentInk}; border-radius: 2px 4px 2px 2px; position: relative; }
        .cl-docview { border: 1px solid ${K.edge}; border-radius: 10px; background: #f7f5ef; color: #1d2229; padding: 18px 20px; font-size: 13.5px; line-height: 1.55; }
        .cl-doc-head { display: flex; align-items: center; gap: 10px; padding-bottom: 10px; margin-bottom: 8px; border-bottom: 1px solid #d9d4c7; }
        .cl-doc-head b { display: block; font-size: 14px; }
        .cl-doc-head small { display: block; font-size: 11.5px; color: #6b7280; font-family: ${K.mono}; }
        .cl-docview .cl-doc-icon { border-color: #6b7280; }
        .cl-docview h4 { font-size: 12px; font-family: ${K.mono}; letter-spacing: 0.08em; text-transform: uppercase; color: #6b7280; margin: 12px 0 4px; }
        .cl-para { display: block; width: 100%; margin: 0 0 6px; padding: 6px 8px; border-radius: 6px; border: 1px solid transparent; text-align: left; font: inherit; color: inherit; background: transparent; }
        .cl-para.pickable { cursor: pointer; }
        .cl-para.pickable:hover:not(:disabled) { border-color: ${K.accent}; background: rgba(70,183,191,0.08); }
        .cl-para.pickable:disabled { cursor: default; }
        .cl-para.planted, .cl-para.right { background: rgba(228,101,92,0.14); border-color: ${K.crit}; }
        .cl-para.wrong { border-color: ${K.warn}; background: rgba(224,160,64,0.12); }
        .cl-srcs { display: flex; flex-direction: column; gap: 8px; margin-top: 6px; }
        .cl-src { font: inherit; text-align: left; display: flex; gap: 12px; align-items: flex-start; color: ${K.ink}; background: ${K.panelRaise}; border: 1px solid ${K.edge}; border-radius: 10px; padding: 12px 13px; cursor: pointer; }
        .cl-src:hover:not(:disabled) { border-color: ${K.accent}; }
        .cl-src:disabled { cursor: default; }
        .cl-src.ok, .cl-src.wrong { border-color: ${K.edge}; }
        .cl-src.bad, .cl-src.right { border-color: ${K.crit}; background: ${K.critSoft}; }
        .cl-src.wrong { border-color: ${K.warn}; }
        .cl-src-n { flex-shrink: 0; width: 24px; height: 24px; border-radius: 50%; border: 1px solid ${K.edge}; font-family: ${K.mono}; font-size: 11px; display: inline-flex; align-items: center; justify-content: center; color: ${K.muted}; }
        .cl-src-body b { display: block; font-size: 14.5px; font-weight: 600; }
        .cl-src-body small { display: block; color: ${K.muted}; font-size: 13px; line-height: 1.5; margin-top: 4px; }
        .cl-src-hint { color: ${K.accentInk} !important; font-family: ${K.mono}; font-size: 11px !important; letter-spacing: 0.08em; text-transform: uppercase; }
        .cl-src-tag { font-family: ${K.mono}; font-size: 10.5px; letter-spacing: 0.08em; text-transform: uppercase; font-weight: 700; margin-right: 6px; }
        .cl-src-tag.ok { color: ${K.ok}; }
        .cl-src-tag.bad { color: ${K.crit}; }
        .cl-window { margin: 12px 0 14px; }
        .cl-window-cap { font-family: ${K.mono}; font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: ${K.faint}; margin-top: 6px; }
        .cl-sit { margin-bottom: 6px; }
        .cl-sit-text { font-size: 16px; line-height: 1.55; color: ${K.ink}; margin: 0 0 14px; }
        .cl-three { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; margin-top: 6px; }
        .cl-three-btn { font: inherit; text-align: left; display: flex; flex-direction: column; gap: 4px; color: ${K.ink}; background: ${K.panelRaise}; border: 1px solid ${K.edge}; border-radius: 10px; padding: 12px 13px; cursor: pointer; }
        .cl-three-btn b { font-size: 15px; }
        .cl-three-btn small { color: ${K.muted}; font-size: 12.5px; line-height: 1.4; }
        .cl-three-btn:hover:not(:disabled) { border-color: ${K.accent}; }
        .cl-three-btn:disabled { cursor: default; }
        .cl-three-btn.right { border-color: ${K.ok}; background: ${K.okSoft}; }
        .cl-three-btn.right b { color: ${K.ok}; }
        .cl-three-btn.wrong { border-color: ${K.crit}; background: ${K.critSoft}; }
        .cl-three-btn.wrong b { color: ${K.crit}; }

        .cl-task { border-left: 3px solid ${K.accent}; background: ${K.accentSoft}; border-radius: 0 10px 10px 0; padding: 12px 14px; margin: 4px 0 14px; }
        .cl-task p { margin: 0; color: ${K.ink}; }
        .cl-doc { border: 1px solid ${K.edge}; border-radius: 10px; overflow: hidden; margin: 12px 0; background: ${K.panelRaise}; }
        .cl-dh { display: flex; justify-content: space-between; align-items: center; padding: 8px 14px; background: ${K.sunk}; font-family: ${K.mono}; font-size: 11px; letter-spacing: 0.1em; text-transform: uppercase; color: ${K.muted}; }
        .cl-row { display: grid; grid-template-columns: 22px 90px 1fr auto; align-items: center; gap: 10px; padding: 9px 14px; border-top: 1px solid ${K.edgeSoft}; cursor: pointer; color: ${K.body}; }
        .cl-row.show { grid-template-columns: 90px 1fr auto; cursor: default; }
        .cl-row.picked { background: ${K.accentSoft}; }
        .cl-row input { width: 16px; height: 16px; accent-color: ${K.accent}; margin: 0; }
        .cl-row .cl-k { font-family: ${K.mono}; font-size: 10.5px; letter-spacing: 0.08em; text-transform: uppercase; color: ${K.faint}; }
        .cl-row .cl-v { color: ${K.ink}; font-size: 14px; }
        .cl-summ { margin-top: 12px; }

        .cl-builder { display: flex; flex-direction: column; gap: 14px; margin-top: 6px; }
        .cl-choices { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
        .cl-choice { font: inherit; text-align: left; display: flex; flex-direction: column; gap: 4px; color: ${K.ink}; background: ${K.panelRaise}; border: 1px solid ${K.edge}; border-radius: 10px; padding: 11px 13px; cursor: pointer; }
        .cl-choice:hover { border-color: ${K.accent}; }
        .cl-choice.on { border-color: ${K.accent}; background: ${K.accentSoft}; }
        .cl-choice.flag { border-color: ${K.warn}; box-shadow: 0 0 0 2px ${K.warnSoft}; }
        .cl-cl { font-family: ${K.mono}; font-size: 10.5px; letter-spacing: 0.06em; }

        .cl-banner { display: flex; align-items: center; gap: 8px; font-size: 13px; color: ${K.ok}; margin-bottom: 12px; }
        .cl-dot { width: 8px; height: 8px; border-radius: 50%; background: ${K.ok}; box-shadow: 0 0 0 3px ${K.okSoft}; }

        .cl-grader { background: ${K.panel}; color: ${K.body}; border: 1px solid; border-radius: 10px; padding: 14px 16px; font-family: ${K.sans}; font-size: 14px; text-align: left; animation: cl-in 250ms ease both; }
        .cl-grader-top { display: flex; align-items: center; gap: 10px; color: ${K.ink}; font-weight: 500; margin-bottom: 10px; }
        .cl-pill { font-family: ${K.mono}; font-size: 11px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; border: 1px solid; border-radius: 999px; padding: 3px 10px; }
        .cl-echo { background: ${K.sunk}; border-radius: 8px; padding: 10px 12px; line-height: 1.7; color: ${K.body}; white-space: pre-wrap; }
        .cl-finds { display: flex; flex-direction: column; gap: 7px; margin-top: 10px; }
        .cl-find { display: flex; gap: 10px; align-items: flex-start; font-size: 13.5px; }
        .cl-find b { color: ${K.ink}; font-weight: 600; }
        .cl-why { color: ${K.muted}; }
        .cl-coach { margin: 12px 0 0; color: ${K.ink}; font-size: 14.5px; line-height: 1.55; }
        .cl-rewrite { margin-top: 12px; padding-top: 12px; border-top: 1px solid ${K.edgeSoft}; }
        .cl-rewrite-text { color: ${K.accentInk}; font-size: 14px; line-height: 1.55; margin-bottom: 10px; }

        .cl-stamp { display: inline-block; font-family: ${K.mono}; font-size: 11px; font-weight: 700; letter-spacing: 0.16em; text-transform: uppercase; border: 1.5px solid; border-radius: 6px; padding: 5px 10px; margin-bottom: 16px; }
        .cl-ba { display: grid; grid-template-columns: 1fr; gap: 16px; margin-top: 12px; }
        .cl-ba.two { grid-template-columns: 1fr 1fr; }
        .cl-ba-col.after { animation: cl-in 250ms ease both; }
        .cl-ba-note { margin-top: 10px; font-size: 14px; }
        .cl-ba .sim-copilot:not(.sim-compact), .cl-ba .sim-chatgpt:not(.sim-compact), .cl-ba .sim-gemini:not(.sim-compact), .cl-ba .sim-claude:not(.sim-compact) { grid-template-columns: minmax(0, 1fr) !important; min-height: 380px !important; }
        .cl-ba .sim-copilot-rail, .cl-ba .sim-chatgpt-rail, .cl-ba .sim-gemini-rail, .cl-ba .sim-claude-rail { display: none !important; }
        .cl-pbform { display: flex; flex-direction: column; gap: 12px; margin-top: 8px; }
        .cl-pbform label { display: flex; flex-direction: column; gap: 4px; }
        .cl-pbform textarea, .cl-pbform input { width: 100%; box-sizing: border-box; font: inherit; font-size: 14.5px; line-height: 1.5; color: ${K.ink}; background: ${K.glassStrong}; border: 1px solid ${K.edge}; border-radius: 10px; padding: 10px 12px; }
        .cl-pbform textarea:focus, .cl-pbform input:focus { outline: none; border-color: rgba(87,68,201,0.5); box-shadow: 0 0 0 4px rgba(87,68,201,0.12); }
        .cl-meter { height: 8px; background: ${K.sunk}; border-radius: 999px; overflow: hidden; margin: 6px 0 8px; }
        .cl-meter i { display: block; height: 100%; background: ${K.accent}; transition: width 500ms ease; }

        .cl-map, .cl-phases { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 2px; }
        .cl-map li, .cl-phases li { display: flex; align-items: flex-start; gap: 10px; padding: 7px 0; font-size: 13.5px; color: ${K.muted}; }
        .cl-map-n { flex-shrink: 0; width: 22px; height: 22px; border-radius: 50%; border: 1px solid ${K.edge}; font-family: ${K.mono}; font-size: 11px; display: inline-flex; align-items: center; justify-content: center; }
        .cl-map-current, .cl-ph-current { color: ${K.ink}; }
        .cl-map-current .cl-map-n, .cl-ph-current .cl-map-n { border-color: transparent; color: ${K.onAccent}; background: ${K.grad}; box-shadow: 0 0 0 3px rgba(87,68,201,0.12); }
        .cl-map-done .cl-map-n, .cl-ph-done .cl-map-n { border-color: ${K.ok}; color: ${K.ok}; background: ${K.okSoft}; }
        .cl-map-n, .cl-n, .cl-tl-n, .cl-src-n { background: ${K.glassStrong}; }
        .cl-meter i, .cl-contact-avatar, .cl-stamp-fill { background: ${K.grad}; }
        .cl-map-locked { color: ${K.faint}; }
        .cl-phases b { display: block; color: inherit; font-weight: 600; }
        .cl-phases small { display: block; font-size: 12px; color: ${K.faint}; }
        .cl-pct { margin-top: 18px; font-family: ${K.mono}; font-size: 12px; color: ${K.accentInk}; }

        @media (max-width: 1180px) {
          .cl-body { grid-template-columns: minmax(0, 1fr) 280px; }
          .cl-rail { display: none; }
        }
        @media (max-width: 900px) {
          .cl-body { grid-template-columns: minmax(0, 1fr); }
          /* align-self: stretch undoes the column's align-self: start, which otherwise shrinks the fixed drawer to its content. */
          .cl-dock { display: none; position: fixed; inset: 52px 0 0 0; z-index: 4; height: auto; align-self: stretch; background: ${K.ground}; border-left: none; }
          .cl-dock.open { display: block; }
          html:has(.cl-dock.open) { overflow: hidden; }
          .cl-btn.cl-desk-btn { display: inline-flex; }
          .cl-learner, .cl-where { display: none; }
          .cl-stage { padding: 16px 16px 48px; }
          .cl-card { padding: 22px 18px 20px; }
          .cl-h1 { font-size: 23px; }
          .cl-tiles, .cl-choices, .cl-cards, .cl-tls.two, .cl-ba.two { grid-template-columns: 1fr; }
          .cl-three { grid-template-columns: 1fr; }
          .cl-ib-list { padding: 8px; }
          .cl-ib-msg { padding: 11px 12px; }
          .cl-ph-grid { grid-template-columns: minmax(0, 1fr); grid-template-areas: "ctx" "phone" "fb"; grid-template-rows: auto; }
          .cl-ph-screen { min-height: 0; }
          .cl-ph-log li { grid-template-columns: 44px minmax(0, 1fr); }
          .cl-ph-log-c { grid-column: 2; justify-content: flex-start; }
          .cl-sc-grid { grid-template-columns: minmax(0, 1fr); grid-template-areas: "pic" "panel" "out"; }
          .cl-sc-out { flex-direction: column; gap: 10px; }
          .cl-sc-spot { width: 32px; height: 32px; }
          .cl-ob-title { grid-template-columns: minmax(0, 1fr); gap: 2px; }
          .cl-ob-part { grid-template-columns: minmax(0, 1fr); gap: 4px; padding: 10px 12px; }
          .cl-ob-part > .cl-ob-k { padding-top: 0; }
          .cl-ob-acts { justify-content: flex-start; }
          .cl-ob-look, .cl-ob-fix { padding: 7px 12px; }
          .cl-ob-foot { flex-wrap: wrap; }
          .cl-ob-ask { flex-basis: 100%; }
          .cl-ob-send { margin-left: auto; }
          .cl-ob-log li { grid-template-columns: minmax(0, 1fr); }
          .cl-ob-log .cl-ph-log-c { grid-column: 1; }
          .cl-pay-run { grid-template-columns: repeat(2, minmax(0, 1fr)); }
          .cl-pay-run > div:nth-child(3) { border-left: none; }
          .cl-pay-run > div:nth-child(n + 3) { border-top: 1px solid ${K.edgeSoft}; }
          .cl-pay-queue { grid-template-columns: repeat(2, minmax(0, 1fr)); }
          .cl-pay-q-foot { flex-direction: column; align-items: flex-start; gap: 2px; }
          .cl-pay-meta > div { grid-template-columns: minmax(0, 1fr); gap: 2px; }
          .cl-pay-meta dd b { display: block; margin-right: 0; }
          .cl-pay-decide { gap: 6px; }
          .cl-pay-act { padding: 8px 4px 7px; }
          .cl-pay-act b { font-size: 13.5px; }
          .cl-pay-act small { font-size: 10.5px; }
          .cl-pay-log li { grid-template-columns: minmax(0, 1fr); }
          .cl-pay-log .cl-ph-log-c { grid-column: 1; justify-content: flex-start; }
          .cl-call-grid { grid-template-columns: minmax(0, 1fr); gap: 12px; }
          .cl-call-win { position: static; }
          .cl-call-art { aspect-ratio: 320 / 150; }
          .cl-calls-log li { grid-template-columns: minmax(0, 1fr); }
          .cl-calls-log .cl-ph-log-c { grid-column: 1; justify-content: flex-start; }
          .cl-rp-inc { grid-template-columns: minmax(0, 1fr); gap: 10px; }
          .cl-rp-grid { grid-template-columns: minmax(0, 1fr); }
          .cl-rp-opts { grid-template-columns: minmax(0, 1fr); }
          .cl-rp-why li { grid-template-columns: minmax(0, 1fr); }
          .cl-rp-draft { position: static; }
          .cl-rp-sent { grid-template-columns: minmax(0, 1fr); }
          .cl-rp-log li { grid-template-columns: minmax(0, 1fr); }
          .cl-rp-log .cl-ph-log-c { grid-column: 1; justify-content: flex-start; }
          .cl-outro-list { grid-template-columns: minmax(0, 1fr); }
          .cl-row { grid-template-columns: 22px 1fr; }
          .cl-row .cl-v { grid-column: 2; }
          .cl-row.show { grid-template-columns: 1fr auto; }
          .cl-row.show .cl-v { grid-column: 1; }
          .sim-copilot:not(.sim-compact), .sim-chatgpt:not(.sim-compact), .sim-gemini:not(.sim-compact), .sim-claude:not(.sim-compact) { grid-template-columns: minmax(0, 1fr) !important; }
          .sim-copilot:not(.sim-compact) .sim-copilot-rail, .sim-chatgpt:not(.sim-compact) .sim-chatgpt-rail, .sim-gemini:not(.sim-compact) .sim-gemini-rail, .sim-claude:not(.sim-compact) .sim-claude-rail { display: none !important; }
        }
        @media (max-width: 480px) {
          .cl-chip { display: none; }
          .cl-top { padding: 8px 12px; gap: 8px; }
          .cl-word { font-size: 10px; letter-spacing: 0.16em; }
          .cl-firm { font-size: 12.5px; max-width: 96px; }
          .cl-exit { padding: 5px 8px; font-size: 12.5px; }
          .cl-top-right { gap: 6px; }
          /* "Close desk" is wider than "Desk": make room by dropping the firm's name while the drawer is open, so Course is never clipped. */
          .cl-top:has(.cl-desk-btn[aria-expanded="true"]) .cl-firm, .cl-top:has(.cl-desk-btn[aria-expanded="true"]) .cl-top-left .cl-sep { display: none; }
        }
        @media (prefers-reduced-motion: reduce) {
          .cl-stage, .cl-rv, .cl-grader, .cl-card-detail, .cl-tl.after, .cl-peek-real, .cl-ph-ctx, .cl-ph-fb, .cl-ph-note, .cl-sc-spot, .cl-sc-out, .cl-ob-meant, .cl-ob-draft, .cl-ob-found, .cl-ob-fb, .cl-pay-doc, .cl-pay-found, .cl-pay-out, .cl-call-ctx, .cl-call-line, .cl-call-fb, .cl-call-opts, .cl-call-end, .cl-call-art .cl-call-ring, .cl-rp-inc, .cl-rp-step, .cl-rp-fb, .cl-rp-why, .cl-rp-sent { animation: none; }
          .cl-bar i, .cl-meter i, .cl-knob { transition: none; }
        }
      `}</style>
    </div>
  );
}
