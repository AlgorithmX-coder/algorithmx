/* The final task's record in this browser: the run in progress (so a reload
 * carries on where it was), the events it is judged on, and the best
 * attempt so far (a retake never lowers it). Pure helpers first, so they are
 * unit-tested; the storage wrappers never throw. */

import type { SimEvent } from "../shell/sim";
import { JOBS, PASS_MARK, finalSeed } from "./finalData";
import type { JobMark } from "./finalChecks";
import { stampOf, type OfficeContent } from "../win11/officeStamp";

/** The practice computer for the final, kept apart from the course's own
 *  (the simulator stores it under desk2:final). */
export const FINAL_PC = "final";
export const FKEY = {
  pc: `desk2:${FINAL_PC}`,
  run: "desk2:final:run",
  events: "desk2:final:events",
  best: "desk2:final:best",
} as const;

/** What the final's practice computer is checked against: the morning's
 *  own content (its files, emails, chats and websites). When it has
 *  changed since a morning in progress was saved, "Carry on" starts a
 *  fresh morning instead, the best result kept (win11/officeStamp.ts). */
let office: OfficeContent | null = null;
export const finalOffice = (): OfficeContent => (office ??= { at: FINAL_PC, scopes: { [FINAL_PC]: stampOf(finalSeed(true).needs) } });

export type Phase = "brief" | "work" | "score";

export interface Run {
  phase: Phase;
  /** Which try this is, from 1. */
  attempt: number;
  /** The practice clock when last seen (ms), so a reload keeps the time. */
  simNow?: number;
  /** Jobs whose hint was opened. */
  hints: string[];
  /** Jobs the learner ticked off for themselves (no effect on the mark). */
  ticks: string[];
  /** This attempt's marks, once Finish was pressed. */
  marks?: JobMark[];
  finishedAt?: number;
}

export interface Attempt {
  at: number;
  attempt: number;
  right: number;
  passed: boolean;
  hints: number;
  marks: JobMark[];
}

export const newRun = (attempt = 1): Run => ({ phase: "brief", attempt, hints: [], ticks: [] });

export function attemptOf(marks: JobMark[], run: Run, at: number): Attempt {
  const right = marks.filter((m) => m.status === "right").length;
  return { at, attempt: run.attempt, right, passed: right >= PASS_MARK, hints: run.hints.length, marks };
}

/** True when `a` is a better result than `b`: a pass beats a fail, then more
 *  jobs right, then fewer hints; a tie keeps the earlier one. */
export function better(a: Attempt, b: Attempt | null): boolean {
  if (!b) return true;
  if (a.passed !== b.passed) return a.passed;
  if (a.right !== b.right) return a.right > b.right;
  return a.hints < b.hints;
}

export const keepBest = (prev: Attempt | null, next: Attempt): Attempt => (better(next, prev) ? next : prev!);

/** Events that only say where the pointer went or what was typed key by
 *  key: no check reads them, and they would fill the store. */
const NOISY = new Set(["typed", "cellSelected", "windowMoved", "windowResized", "linkHovered", "selected", "clicked", "keyPressed", "dragged", "infoShown", "navigated", "explorerSorted", "zoomed", "meetingHeard", "callHeard", "reminderShown"]);
export const MAX_EVENTS = 4000;

export function keepEvent(e: SimEvent): boolean {
  return !NOISY.has(String((e as { type?: unknown }).type));
}

/** Add an event to the kept list, oldest dropped past the cap. */
export function addEvent(list: SimEvent[], e: SimEvent, max = MAX_EVENTS): SimEvent[] {
  if (!keepEvent(e)) return list;
  const next = [...list, e];
  return next.length > max ? next.slice(next.length - max) : next;
}

/** "10:07" from a practice-clock time, to start a reloaded morning there. */
export function clockOf(t: number | undefined): string | undefined {
  if (!t || !Number.isFinite(t)) return undefined;
  const d = new Date(t);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

/** A saved run, or null when it is missing or not one of ours. */
export function readRun(raw: string | null): Run | null {
  if (!raw) return null;
  try {
    const r = JSON.parse(raw) as Run;
    if (!r || !["brief", "work", "score"].includes(r.phase) || !Array.isArray(r.hints) || !Array.isArray(r.ticks)) return null;
    const ids = new Set(JOBS.map((j) => j.id));
    return { ...r, attempt: Number(r.attempt) || 1, hints: r.hints.filter((h) => ids.has(h)), ticks: r.ticks.filter((h) => ids.has(h)) };
  } catch {
    return null;
  }
}

export function readAttempt(raw: string | null): Attempt | null {
  if (!raw) return null;
  try {
    const a = JSON.parse(raw) as Attempt;
    return a && Array.isArray(a.marks) && typeof a.right === "number" ? a : null;
  } catch {
    return null;
  }
}

/* ── storage (never throws) ───────────────────────────────────────── */

const get = (k: string): string | null => {
  try {
    return window.localStorage.getItem(k);
  } catch {
    return null;
  }
};
const put = (k: string, v: string) => {
  try {
    window.localStorage.setItem(k, v);
  } catch {
    /* storage blocked or full: the run carries on, unremembered */
  }
};
const drop = (k: string) => {
  try {
    window.localStorage.removeItem(k);
  } catch {
    /* storage blocked */
  }
};

export const loadRun = () => readRun(get(FKEY.run));
export const saveRun = (r: Run) => put(FKEY.run, JSON.stringify(r));
export const loadBest = () => readAttempt(get(FKEY.best));
export const saveBest = (a: Attempt) => put(FKEY.best, JSON.stringify(a));
export function loadEvents(): SimEvent[] {
  try {
    const v = JSON.parse(get(FKEY.events) ?? "[]");
    return Array.isArray(v) ? (v as SimEvent[]) : [];
  } catch {
    return [];
  }
}
export const saveEvents = (list: SimEvent[]) => put(FKEY.events, JSON.stringify(list));

/** A clean morning for a retake: the practice computer and the events go;
 *  the best attempt stays. */
export function clearMorning(): void {
  drop(FKEY.pc);
  drop(FKEY.events);
}
