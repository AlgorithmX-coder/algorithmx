import type { ReactNode } from "react";
import type { CheckResult, SimSeed, StepCtx } from "./sim";
import type { SendPreview } from "../win11/types";

/* The content contract for a Desk Ready v2 module (docs/desk-ready/v2-module-spec.md).
 * A module is data; the shell (Shell.tsx) is the structure, written once for
 * all 14 modules. The beats, in order:
 *   Welcome -> Your job today -> per lesson (Learn -> Do it -> Quick check) -> Wrap up
 * A ModuleDefV2 holds functions (step checks) and figures, so it is imported
 * by a client component, never passed across the server/client boundary. */

export type ToolGlyph = "windows" | "folder" | "notepad" | "keyboard" | "mouse" | "browser" | "mail" | "sheet" | "doc" | "chat";

export interface GlossaryEntry {
  term: string;
  definition: string;
  example: string;
}

/** A short "do this, not this" example inside a Learn block. */
export interface Example {
  text: string;
  note?: string;
}

/** One collapsible block of a Learn beat. The first block of every lesson
 *  is the whole picture (owner rule). Body paragraphs get glossary popovers. */
export interface LearnBlock {
  h: string;
  body: string[];
  figure?: ReactNode;
  good?: Example[];
  bad?: Example[];
  tip?: string;
}

/* ── Do it ─────────────────────────────────────────────────────────── */

/** One rung of "Do it for me": the simulator performs `action` with `arg`. */
export interface PerformStep {
  action: string;
  arg?: unknown;
}

interface StepBase {
  id: string;
  /** The "What to do" line: plain words, says what to click, where, and what to press. */
  say: string;
  /** Two hints, gentle then plainer. */
  hints: [string, string];
  /** What "Do it for me" says it did, in the past tense. */
  didIt: string;
  /** The line under "Done" once the step passes. */
  done: string;
}

/** A step done inside the Windows 11 simulator. */
export interface SimStep extends StepBase {
  kind: "sim";
  /** A fresh simulator for this step. Without it the step carries on from
   *  the one before (open a window, then maximise it). */
  seed?: SimSeed;
  /** The simulator target that pulses for "Show me where". */
  showMe: string;
  /** What "Do it for me" asks the simulator to perform, in order. */
  perform: PerformStep[];
  /** "auto": passes the moment the check passes. "button": the learner
   *  presses "Check my answer" first (typing tasks, where a half-typed box
   *  is not yet a mistake). */
  commit: "auto" | "button";
  check: (ctx: StepCtx) => CheckResult;
  /** Asked when Send is pressed in Outlook: a reason keeps the email back
   *  with the draft still open, so the learner can put it right without
   *  starting again; null lets it go. */
  holdSend?: (ctx: StepCtx, draft: SendPreview) => string | null;
  /** A note shown beside the simulator for keys the browser may steal. */
  keyNote?: string;
  /** Paperwork on the desk beside the computer (a delivery note), shown in
   *  the help rail and larger on request. Several show as tabs. */
  paper?: PaperDoc[];
}

/** One piece of paper on the learner's desk. */
export interface PaperDoc {
  /** The tab's label: "DN-40971". */
  label: string;
  /** What it is, for screen readers and the larger view: "Delivery note DN-40971". */
  title: string;
  body: ReactNode;
}

/** A step done in the frame itself, no simulator: put these in order. */
export interface OrderStep extends StepBase {
  kind: "order";
  /** The items in the RIGHT order; the shell shuffles them on mount. */
  items: string[];
  check: (order: string[]) => CheckResult;
}

/** A step done in the frame itself, no simulator: choose the better
 *  answer (or, with `several`, tick every one that applies). */
export interface PickStep extends StepBase {
  kind: "pick";
  /** What the choice is about (a rough note, an advert), shown above the options. */
  show?: ReactNode;
  /** Tick every option that applies, rather than one. */
  several?: boolean;
  options: { text: string; correct?: boolean; why: string }[];
  /** The options picked, by text. */
  check: (picked: string[]) => CheckResult;
}

export type DoStep = SimStep | OrderStep | PickStep;

export interface DoIt {
  /** The format name shown as an eyebrow: "On the desktop", "Type it exactly"... */
  format: string;
  intro: string;
  steps: DoStep[];
}

/* ── Quick check ───────────────────────────────────────────────────── */

export type QuickQuestion =
  | { kind: "choice"; q: string; options: { text: string; correct?: boolean; why: string }[] }
  /** "Which button?" on a picture: the options are spots on the picture. */
  | { kind: "spot"; q: string; picture: (props: { pick: (id: string) => void; marks: Record<string, "right" | "wrong"> }) => ReactNode; spots: { id: string; label: string; correct?: boolean; why: string }[] }
  /** Put in order: `items` in the right order; shuffled on mount. `free`:
   *  groups of places (0-based) whose items may come in any order among themselves.
   *  `also`: other whole orders that count as right too. */
  | { kind: "order"; q: string; items: string[]; why: string; free?: number[][]; also?: string[][] };

export interface Lesson {
  id: string;
  title: string;
  /** Short name for the progress bar. */
  short: string;
  minutes: number;
  learn: LearnBlock[];
  doIt: DoIt;
  check: QuickQuestion[];
}

/* ── Welcome, brief, wrap up, cheat sheet ──────────────────────────── */

export interface Welcome {
  tag: string;
  /** What the idling practice screen in the hero has open ("outlook"),
   *  and the line under it. Left out: the bare desktop. */
  hero?: { open: string[]; caption: string };
  /** `key`: the key or action the example starts with, drawn as a key-cap. */
  primer: { term: string; what: string; key?: string; example: string; returns: string };
  outcomes: string[];
  tools: { name: string; color: string; glyph: ToolGlyph; blurb: string; here?: boolean }[];
  why: string;
  /** One short line under the why paragraph. */
  whyPunch: string;
  /** A real, sourced fact shown as a paper clipping. */
  clipping: { kicker: string; fact: string; detail: string; source: string };
  /** One big number, real and sourced. */
  now: { stat: string; label: string; body: string; source: string };
  jobs: string[];
}

export interface Brief {
  company: string;
  address: string;
  you: string;
  manager: { name: string; role: string };
  today: string;
  note: string;
  where: string;
  using: string;
}

export interface CheatEntry {
  /** The key or action, shown as key-caps: "Ctrl + C", or a plain action. */
  code: string;
  what: string;
  example?: string;
}

export interface CheatSheet {
  title: string;
  blurb: string;
  /** The sample picture the entries point at (for M0, the keyboard). */
  sample?: { title: string; caption: string; picture: ReactNode };
  groups: { heading: string; entries: CheatEntry[] }[];
}

export interface ModuleDefV2 {
  id: string;
  number: number;
  part: number;
  partLabel: string;
  title: string;
  welcome: Welcome;
  brief: Brief;
  glossary: GlossaryEntry[];
  lessons: Lesson[];
  cheatsheet: CheatSheet;
  takeaway: string;
  outcomes: string[];
  next: { id: string; title: string; blurb: string } | null;
}
