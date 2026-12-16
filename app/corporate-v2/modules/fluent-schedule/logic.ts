import type { ScheduleField, SchedulePractise, ScheduleRun } from "@/app/ai-cleared/engine/types";
import { choiceVerdict, type Tone, type Verdict } from "../fluent-taskrun/logic";

/* The schedule practice (SchedulePractice.tsx), as pure functions: the
 * set-up form, the runs it made, the run the learner flags, pausing it, and
 * the feedback for every step. Nothing here calls an AI: every run is the
 * manifest's. */

export type Phase = "setup" | "runs" | "why" | "pause" | "fix" | "done";

export interface ScheduleState {
  phase: Phase;
  /* The option picked on each line of the form, by index. */
  picks: Partial<Record<ScheduleField, number>>;
  saved: boolean;
  /* The runs opened, and the run flagged first and now. */
  opened: string[];
  firstFlag: string | null;
  flag: string | null;
  whyPick: number | null;
  paused: boolean;
  fixPick: number | null;
}

export const START: ScheduleState = {
  phase: "setup",
  picks: {},
  saved: false,
  opened: [],
  firstFlag: null,
  flag: null,
  whyPick: null,
  paused: false,
  fixPick: null,
};

export type Action =
  | { t: "pick"; field: ScheduleField; pick: number }
  | { t: "save" }
  | { t: "toRuns" }
  | { t: "open"; id: string }
  | { t: "flag"; id: string }
  | { t: "toWhy" }
  | { t: "why"; pick: number }
  | { t: "toPause" }
  | { t: "pause" }
  | { t: "toFix" }
  | { t: "fix"; pick: number }
  | { t: "finish" };

export const allPicked = (p: SchedulePractise, s: ScheduleState) => p.setup.every((f) => s.picks[f.id] !== undefined);
export const badRun = (p: SchedulePractise): ScheduleRun => p.runs.find((r) => r.bad) ?? p.runs[0];
export const flaggedRight = (p: SchedulePractise, s: ScheduleState) => s.flag === badRun(p).id;
export const rightOf = (xs: { right?: boolean }[]) => xs.findIndex((x) => x.right);

/* What the schedule runs with: the right answer on every line, except who
 * sees it, which stays as the learner chose, so they meet what it means. */
export function appliedIndex(p: SchedulePractise, s: ScheduleState, field: ScheduleField): number {
  const f = p.setup.find((x) => x.id === field);
  if (!f) return 0;
  if (field === "who" && s.picks.who !== undefined) return s.picks.who;
  return rightOf(f.options);
}
export function appliedText(p: SchedulePractise, s: ScheduleState, field: ScheduleField): string {
  const f = p.setup.find((x) => x.id === field);
  return f ? f.options[appliedIndex(p, s, field)].text : "";
}
/* Where each run's result went, from the "who sees it" choice. */
export function deliveredOf(p: SchedulePractise, s: ScheduleState): string {
  const f = p.setup.find((x) => x.id === "who");
  return f?.options[appliedIndex(p, s, "who")].shows ?? "";
}
export const sentToPeople = (p: SchedulePractise, s: ScheduleState) => {
  const f = p.setup.find((x) => x.id === "who");
  return !!f && !f.options[appliedIndex(p, s, "who")].right;
};

export function reduce(p: SchedulePractise, s: ScheduleState, a: Action): ScheduleState {
  switch (a.t) {
    case "pick": {
      const f = p.setup.find((x) => x.id === a.field);
      if (s.phase !== "setup" || s.saved || !f || a.pick < 0 || a.pick >= f.options.length) return s;
      return { ...s, picks: { ...s.picks, [a.field]: a.pick } };
    }
    case "save":
      return s.phase === "setup" && !s.saved && allPicked(p, s) ? { ...s, saved: true } : s;
    case "toRuns":
      return s.phase === "setup" && s.saved ? { ...s, phase: "runs" } : s;
    case "open":
      if (s.phase === "setup" || !p.runs.some((r) => r.id === a.id)) return s;
      return s.opened.includes(a.id) ? s : { ...s, opened: [...s.opened, a.id] };
    case "flag":
      if (s.phase !== "runs" || flaggedRight(p, s) || !p.runs.some((r) => r.id === a.id)) return s;
      return { ...s, flag: a.id, firstFlag: s.firstFlag ?? a.id };
    case "toWhy":
      return s.phase === "runs" && flaggedRight(p, s) ? { ...s, phase: "why" } : s;
    case "why":
      return s.phase === "why" && s.whyPick === null ? { ...s, whyPick: a.pick } : s;
    case "toPause":
      return s.phase === "why" && s.whyPick !== null ? { ...s, phase: "pause" } : s;
    case "pause":
      return s.phase === "pause" && !s.paused ? { ...s, paused: true } : s;
    case "toFix":
      return s.phase === "pause" && s.paused ? { ...s, phase: "fix" } : s;
    case "fix":
      return s.phase === "fix" && s.fixPick === null ? { ...s, fixPick: a.pick } : s;
    case "finish":
      return s.phase === "fix" && s.fixPick !== null ? { ...s, phase: "done" } : s;
  }
}

/* ---------- feedback ---------- */

export type Check = { id: string; label: string; tone: Tone; title: string; body: string };

/* The set-up form: each line marked, with why for any line that was off. */
export function setupVerdict(p: SchedulePractise, s: ScheduleState): Verdict {
  const off = p.setup.filter((f) => s.picks[f.id] !== undefined && !f.options[s.picks[f.id]!].right);
  const n = p.setup.length;
  if (!off.length) return { tone: "ok", title: `All ${n} set the careful way.`, body: "A clear time, one source, a short result, a person before anything is sent, and an end date to review it." };
  const whoOff = off.some((f) => f.id === "who");
  return {
    tone: whoOff ? "crit" : "warn",
    title: `${n - off.length} of ${n} set the careful way.`,
    body: off.map((f) => `${f.label}: ${f.options[s.picks[f.id]!].why}`).join(" "),
  };
}

/* The run the learner flags. */
export function flagVerdict(p: SchedulePractise, s: ScheduleState, id: string): Verdict {
  const r = p.runs.find((x) => x.id === id);
  if (!r) return { tone: "warn", title: "Open a run first.", body: "" };
  if (r.bad) {
    const sent = sentToPeople(p, s);
    return {
      tone: sent ? "crit" : "ok",
      title: sent ? `Found it, after it had gone out: ${deliveredOf(p, s).toLowerCase()}.` : "Found it, and nothing went out.",
      body: `${r.why}${sent ? " With a person before it is sent, this would have stopped at you." : " It was a draft for you, so no one else saw the wrong week's figures."}`,
    };
  }
  return { tone: "warn", title: `${r.when} looks right.`, body: r.why };
}

/* The summary: every check, right or missed, and why. */
export function checksOf(p: SchedulePractise, s: ScheduleState): Check[] {
  const out: Check[] = [];
  if (s.saved) {
    out.push({ id: "setup", label: "Setting it up", ...setupVerdict(p, s) });
    const who = p.setup.find((f) => f.id === "who");
    if (who && s.picks.who !== undefined) out.push({ id: "who", label: "Who sees it", ...choiceVerdict(who.options, s.picks.who) });
  }
  if (s.firstFlag) {
    const first = s.firstFlag === badRun(p).id;
    out.push({
      id: "runs",
      label: "Checking the runs",
      tone: first ? "ok" : "warn",
      title: first ? "You found the bad run first time." : "You found the bad run on a second look.",
      body: `Every run said ${badRun(p).status}. ${badRun(p).why}`,
    });
  }
  if (s.whyPick !== null) out.push({ id: "why", label: "Why it went wrong", ...choiceVerdict(p.why, s.whyPick) });
  if (s.paused) out.push({ id: "pause", label: "Pausing it", tone: "ok", title: "Paused before the next Monday.", body: p.pauseWhy });
  if (s.fixPick !== null) out.push({ id: "fix", label: "What to tell it", ...choiceVerdict(p.fix, s.fixPick) });
  return out;
}
