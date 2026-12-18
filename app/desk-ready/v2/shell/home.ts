/* The course home's sums: how far through each module the learner is, and
 * where "Carry on" sends them. The same idea as v1's course/resume.ts:
 * carry on in the module they were last in, or once that is finished, in
 * the next unfinished module after it; with nothing started, the first.
 *
 * The home lists the whole course. Rebuilt modules keep their progress in
 * the v2 store (beat and furthest beat reached, merged with the learner's
 * account by learn/progress.ts before the home reads it); the ones still on their
 * first version keep theirs in v1's list of finished lessons ("m9t2").
 * "Carry on" finishes the rebuilt modules first, then the first-version
 * ones, then the final task. Pure, so it is unit-tested. */

import { beatName, buildBeats, resumeBeat } from "./beats";
import { resumeAt } from "../../course/resume";
import type { DeskModule } from "../../syllabus";

export interface HomeModule {
  id: string;
  lessons: { title: string }[];
}

export interface Saved {
  beat: number | null;
  reached: number | null;
}

export type Status = "new" | "started" | "done";

export interface Where {
  status: Status;
  /** 0 to 100. */
  pct: number;
  /** The beat "Carry on" opens. */
  beat: number;
  /** "Lesson 3 of 5: Reply, Reply all and Forward. Do it". */
  label: string;
}

export function whereIn(m: HomeModule, s: Saved): Where {
  const beats = buildBeats(m.lessons.length);
  const last = beats.length - 1;
  const reached = Math.max(0, Math.min(last, s.reached ?? 0));
  const status: Status = s.reached === null && s.beat === null ? "new" : reached >= last ? "done" : "started";
  const beat = status === "done" ? 0 : resumeBeat(s.beat, s.reached, beats.length);
  const b = beats[beat];
  const label =
    status === "new"
      ? "Not started yet"
      : status === "done"
        ? "Finished"
        : b.kind === "learn" || b.kind === "do" || b.kind === "check"
          ? `Lesson ${b.lesson + 1} of ${m.lessons.length}: ${m.lessons[b.lesson].title}. ${beatName(b)}`
          : beatName(b);
  return { status, pct: status === "done" ? 100 : Math.round((reached / last) * 100), beat, label };
}

/** A rebuilt module finished anywhere counts as finished here: when the
 *  learner's finished list has its "m5done" (from this browser or the
 *  account, deskCourse.ts), every beat counts as reached. The beat to
 *  reopen is kept as it was. */
export function withDone(s: Saved, finished: boolean, beatCount: number): Saved {
  if (!finished || beatCount < 1) return s;
  return { beat: s.beat, reached: Math.max(s.reached ?? 0, beatCount - 1) };
}

/**
 * Modules open in course order (UAT 18 Dec): Module 0 is always open, and
 * any other once the module before it is finished. A module the learner
 * has already started or finished stays open whatever came before it, so
 * nobody who went out of order loses anything. The final task is not a
 * module: it is always open. Gives the module to finish first, or null
 * when this one is open.
 */
export function lockedBy(order: readonly string[], id: string, status: (id: string) => Status): string | null {
  const i = order.indexOf(id);
  if (i <= 0) return null;
  if (status(id) !== "new") return null;
  const before = order[i - 1];
  return status(before) === "done" ? null : before;
}

/** A module's status from what this browser has saved for it (beat and
 *  furthest beat reached) and whether the learner's finished list has it:
 *  the same sum the module page makes before it decides whether it is open. */
export function statusOf(lessonCount: number, s: Saved, finished: boolean): Status {
  const m: HomeModule = { id: "", lessons: Array.from({ length: lessonCount }, () => ({ title: "" })) };
  return whereIn(m, withDone(s, finished, buildBeats(lessonCount).length)).status;
}

/** Where a link from the final task's scorecard into a module can go. */
export type ModuleLink = { open: true } | { open: false; after: string; goTo: string };

/**
 * The final task is always open, but modules open in order (lockedBy), so a
 * scorecard link can point into a module that is still locked (UAT 18 Dec).
 * Then the scorecard does not link there (it would only show "Finish Module
 * N first"): it says which module opens it (after) and links to the module
 * to carry on with (goTo), the nearest earlier one that is open and not
 * finished, as the locked screen does.
 */
export function moduleLink(order: readonly string[], id: string, status: (id: string) => Status): ModuleLink {
  const after = lockedBy(order, id, status);
  if (!after) return { open: true };
  const earlier = order.slice(0, order.indexOf(id));
  const goTo = [...earlier].reverse().find((m) => status(m) !== "done" && !lockedBy(order, m, status)) ?? earlier[0];
  return { open: false, after, goTo };
}

/** The module "Carry on" opens, or null when every one is finished. It
 *  never opens a module that is still locked (lockedBy). */
export function carryOn(mods: HomeModule[], saved: Record<string, Saved>, last: string | null): string | null {
  const st = (m: HomeModule) => whereIn(m, saved[m.id] ?? { beat: null, reached: null }).status;
  const open = mods.filter((m) => st(m) !== "done");
  if (!open.length) return null;
  const order = mods.map((m) => m.id);
  const byId = (id: string) => st(mods.find((m) => m.id === id)!);
  const at = last ? mods.findIndex((m) => m.id === last) : -1;
  if (at >= 0) {
    const next = mods.slice(at).find((m) => st(m) !== "done" && !lockedBy(order, m.id, byId));
    if (next) return next.id;
  }
  return open[0].id;
}

/* ── modules still on their first version ─────────────────────────── */

/** v1 marks the final task passed with this id (office/jobs/monday/data.ts
 *  MORNING_ID; not imported, as the office jobs must stay out of pages). */
export const FINAL_DONE = "finalj1";

/** How many of a first-version module's lessons are finished ("m9t2").
 *  "m1t" cannot match "m10t1". Same sum as v1's progress.ts doneIn. */
export function lessonsDone(m: Pick<DeskModule, "id" | "topics">, done: readonly string[]): number {
  return m.topics.filter((_, i) => done.includes(`${m.id}t${i + 1}`)).length;
}

/** Where a learner is in a module still on its first version. It opens at
 *  its own next lesson, so there is no beat to remember. */
export function whereInFirst(m: Pick<DeskModule, "id" | "topics">, done: readonly string[]): Where {
  const total = m.topics.length;
  const n = lessonsDone(m, done);
  if (n === 0) return { status: "new", pct: 0, beat: 0, label: "Not started yet" };
  if (n >= total) return { status: "done", pct: 100, beat: 0, label: "Finished" };
  const next = m.topics.findIndex((_, i) => !done.includes(`${m.id}t${i + 1}`));
  return { status: "started", pct: Math.round((n / total) * 100), beat: 0, label: `Lesson ${next + 1} of ${total}: ${m.topics[next]}` };
}

/** Where "Carry on" goes, across the whole course. */
export type NextUp = { kind: "rebuilt"; id: string } | { kind: "first"; id: string; lesson: number } | { kind: "final" } | null;

export function nextUp(rebuilt: HomeModule[], saved: Record<string, Saved>, last: string | null, first: readonly DeskModule[], done: readonly string[]): NextUp {
  const r = carryOn(rebuilt, saved, last);
  if (r) return { kind: "rebuilt", id: r };
  const f = resumeAt(first, done);
  if (f) return { kind: "first", id: f.module.id, lesson: f.lesson };
  if (!done.includes(FINAL_DONE)) return { kind: "final" };
  return null;
}

/** How many modules are finished, of the whole course. */
export function finishedCount(rebuilt: HomeModule[], saved: Record<string, Saved>, first: readonly DeskModule[], done: readonly string[]): number {
  const a = rebuilt.filter((m) => whereIn(m, saved[m.id] ?? { beat: null, reached: null }).status === "done").length;
  const b = first.filter((m) => lessonsDone(m, done) >= m.topics.length).length;
  return a + b;
}
