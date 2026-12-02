/* The v2 home's sums: how far through each module the learner is, and
 * where "Carry on" sends them. The same idea as v1's course/resume.ts:
 * carry on in the module they were last in, or once that is finished, in
 * the next unfinished module after it; with nothing started, the first.
 * Pure, so it is unit-tested. */

import { beatName, buildBeats, resumeBeat } from "./beats";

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

/** The module "Carry on" opens, or null when every one is finished. */
export function carryOn(mods: HomeModule[], saved: Record<string, Saved>, last: string | null): string | null {
  const st = (m: HomeModule) => whereIn(m, saved[m.id] ?? { beat: null, reached: null }).status;
  const open = mods.filter((m) => st(m) !== "done");
  if (!open.length) return null;
  const at = last ? mods.findIndex((m) => m.id === last) : -1;
  if (at >= 0) {
    const next = mods.slice(at).find((m) => st(m) !== "done");
    if (next) return next.id;
  }
  return open[0].id;
}
