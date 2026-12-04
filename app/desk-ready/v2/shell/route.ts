/* The course home's route: six Parts and the final task as seven stops on
 * one line. Which stop is open first, what each stop shows (finished, where
 * you are, not started), how far the line is coloured, the progress ring's
 * arc and which app the laptop picture shows. Pure, so it is unit-tested;
 * V2Home only draws what these return. */

import type { NextUp, Status } from "./home";

export type StopState = "done" | "now" | "new";

/** A Part's stop: finished when every module in it is; "now" when the
 *  learner has started anything in it, or Carry on points into it. */
export function partStop(statuses: readonly Status[], here: boolean): StopState {
  if (statuses.length > 0 && statuses.every((s) => s === "done")) return "done";
  if (here || statuses.some((s) => s !== "new")) return "now";
  return "new";
}

/** The final task's stop. */
export function finalStop(passed: boolean, here: boolean): StopState {
  if (passed) return "done";
  return here ? "now" : "new";
}

/** The stop open when the home loads: the Part holding the Carry on module;
 *  the final task when only that is left, or when everything is done. Not
 *  saved: it follows Carry on on every visit. */
export function firstStop(next: NextUp, partOf: (id: string) => number, finalIndex: number): number {
  if (next === null || next.kind === "final") return finalIndex;
  const p = partOf(next.id);
  return p >= 0 ? p : 0;
}

/** The furthest stop the learner has reached (started, finished or Carry on
 *  points at it), or -1 with nothing reached at all. */
export function railReach(states: readonly StopState[]): number {
  for (let i = states.length - 1; i >= 0; i--) if (states[i] !== "new") return i;
  return -1;
}

/** The line joining the stops: each Part's colour up to the furthest stop
 *  reached, then the plain line. One colour stop per stop, spread evenly. */
export function railGradient(colours: readonly string[], reach: number, rest: string): string {
  const n = colours.length;
  if (reach <= 0 || n < 2) return rest;
  const at = (k: number) => `${+((k / (n - 1)) * 100).toFixed(2)}%`;
  const end = Math.min(reach, n - 1);
  const parts = colours.slice(0, end + 1).map((c, k) => `${c} ${at(k)}`);
  if (end < n - 1) parts.push(`${rest} ${at(end)}`, `${rest} 100%`);
  return `linear-gradient(90deg, ${parts.join(", ")})`;
}

/** The progress ring's arc as an SVG dash: the coloured length and the whole
 *  circle. Null with nothing finished, so no dot of colour shows at 0. */
export function ringArc(done: number, total: number, r: number): { dash: number; circ: number } | null {
  const circ = 2 * Math.PI * r;
  if (total <= 0 || done <= 0) return null;
  const f = Math.min(1, done / total);
  return { dash: +(circ * f).toFixed(2), circ: +circ.toFixed(2) };
}

/** "Lesson 3 of 5: Mute, camera and sharing your screen. Do it" to
 *  "Lesson 3 of 5", for the small line on a module card. */
export function shortLabel(label: string): string {
  const i = label.indexOf(":");
  return i > 0 ? label.slice(0, i) : label.replace(/\.$/, "");
}

/** Which app the laptop picture shows: the one the Carry on module is
 *  about. */
export type Screen = "desktop" | "mail" | "teams" | "excel" | "word" | "files" | "office";

export function screenFor(part: number, moduleId: string | null): Screen {
  if (moduleId === null) return "office";
  switch (part) {
    case 0:
      return "desktop";
    case 1:
      return moduleId === "m3" ? "teams" : "mail";
    case 2:
      return "excel";
    case 3:
      return moduleId === "m9" ? "files" : "word";
    default:
      return "office";
  }
}
