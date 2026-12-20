import type { CheckRunChoice, CheckRunDoc, CheckRunPractise, CheckRunStep } from "@/app/ai-cleared/engine/types";

/* The check-it practice (CheckRunPractice.tsx), as pure functions. The AI
 * has already answered, and the answer looks finished. The learner runs
 * one check at a time: find something in a file (a pick), or choose what
 * to do or say (a choice). Each check shows its own feedback, and the next
 * check does not appear until the learner presses Continue, so feedback
 * for one check is never on screen beside another. */

export type Tone = "ok" | "warn" | "crit";
export type Verdict = { tone: Tone; title: string; body: string };

export const PICK_TRIES = 3;

export interface CheckState {
  /* -1: the answer as it came back; 0..n-1: a check; n: how you did. */
  at: number;
  picks: Record<string, string[]>;
  chose: Record<string, number>;
}

export const START_CHECK: CheckState = { at: -1, picks: {}, chose: {} };

export type CheckAction = { t: "begin" } | { t: "pick"; key: string } | { t: "choose"; i: number } | { t: "next" };

export const triesOf = (st: CheckRunStep) => st.pick?.tries ?? PICK_TRIES;

export function pickState(st: CheckRunStep, picks: string[]) {
  if (!st.pick) return { right: false, done: true };
  const right = picks.some((k) => st.pick!.right.includes(k));
  return { right, done: right || picks.length >= triesOf(st) };
}

export function stepDone(st: CheckRunStep, s: CheckState): boolean {
  if (st.pick) return pickState(st, s.picks[st.id] ?? []).done;
  if (st.choose) return s.chose[st.id] !== undefined;
  return true;
}

export const current = (p: CheckRunPractise, s: CheckState): CheckRunStep | undefined => (s.at >= 0 ? p.steps[s.at] : undefined);

export function reduceCheck(p: CheckRunPractise, s: CheckState, a: CheckAction): CheckState {
  const st = current(p, s);
  switch (a.t) {
    case "begin":
      return s.at === -1 ? { ...s, at: 0 } : s;
    case "pick": {
      if (!st?.pick) return s;
      const picks = s.picks[st.id] ?? [];
      if (pickState(st, picks).done || picks.includes(a.key)) return s;
      return { ...s, picks: { ...s.picks, [st.id]: [...picks, a.key] } };
    }
    case "choose":
      if (!st?.choose || s.chose[st.id] !== undefined || !st.choose.options[a.i]) return s;
      return { ...s, chose: { ...s.chose, [st.id]: a.i } };
    case "next":
      if (!st || !stepDone(st, s)) return s;
      return { ...s, at: Math.min(s.at + 1, p.steps.length) };
  }
}

/* ---------- feedback ---------- */

export function choiceVerdict(choices: CheckRunChoice[], pick: number): Verdict {
  const c = choices[pick];
  const right = choices.find((x) => x.right);
  if (c.right) return { tone: "ok", title: "Right.", body: c.why };
  return { tone: "warn", title: "Not quite.", body: `${c.why} Better: “${right?.text ?? ""}”` };
}

/* The feedback for a check: for a pick, after every try (a wrong try says
 * so and gives the hint); for a choice, once chosen. Null before any. */
export function stepVerdict(st: CheckRunStep, s: CheckState): Verdict | null {
  if (st.pick) {
    const picks = s.picks[st.id] ?? [];
    if (!picks.length) return null;
    const ps = pickState(st, picks);
    if (ps.right) return { tone: picks.length === 1 ? "ok" : "warn", title: st.found ?? "Found it.", body: st.why ?? "" };
    if (ps.done) return { tone: "crit", title: st.missed ?? "It is marked in the file.", body: st.why ?? "" };
    const last = picks[picks.length - 1];
    return { tone: "warn", title: st.pick.wrong?.[last] ?? "Not that one.", body: st.pick.hint };
  }
  if (st.choose) {
    const i = s.chose[st.id];
    return i === undefined ? null : choiceVerdict(st.choose.options, i);
  }
  return null;
}

export type CheckSummary = { id: string; label: string; tone: Tone; title: string; body: string };

/* The summary: every check, right or missed, and why. */
export function summaryOf(p: CheckRunPractise, s: CheckState): CheckSummary[] {
  return p.steps.flatMap((st) => {
    const v = stepDone(st, s) ? stepVerdict(st, s) : null;
    return v ? [{ id: st.id, label: st.label, ...v }] : [];
  });
}

/* ---------- the phone ---------- */

/* The phone's status bar time: the practice's own, or the default. */
/* The line above every check practice's brief. It says what the screen is
 * for, and claims nothing about the answer. */
export const BRIEF_EYEBROW = "Practise · Before you start";

export const PHONE_CLOCK = "17:42";
export const phoneClock = (p: Pick<CheckRunPractise, "clock">) => (p.clock && /^([01]\d|2[0-3]):[0-5]\d$/.test(p.clock) ? p.clock : PHONE_CLOCK);

/* Where the phone's thread scrolls to so the newest follow-up sits at the
 * top of the panel, a little below its edge: from the panel's own scroll
 * position and the two boxes' tops on screen. Never below zero. */
export const followScrollTop = (panelTop: number, panelScroll: number, followTop: number, pad = 8) => Math.max(0, panelScroll + followTop - panelTop - pad);

/* Smooth, unless the learner has asked for less motion. */
export const scrollBehaviorFor = (reducedMotion: boolean): ScrollBehavior => (reducedMotion ? "auto" : "smooth");

/* ---------- the files ---------- */

/* Every pickable thing in a file has a key: its own, or its place. */
export const lineKey = (part: "l" | "r" | "t", i: number, key?: string) => key ?? `${part}${i}`;

export function keysOf(d: CheckRunDoc): string[] {
  return [
    ...(d.lines ?? []).map((l, i) => lineKey("l", i, l.key)),
    ...(d.table?.rows ?? []).map((r, i) => lineKey("r", i, r.key)),
    ...(d.tail ?? []).map((l, i) => lineKey("t", i, l.key)),
    ...(d.chips?.items ?? []).map((c) => c.key),
    ...(d.photo?.lines ?? []).map((l) => l.key),
  ];
}

/* The follow-ups sent so far: a step with `follow` adds its message and
 * the reply to the answer once the step is done. */
export function followsOf(p: CheckRunPractise, s: CheckState) {
  return p.steps.filter((st) => st.follow && stepDone(st, s) && p.steps.indexOf(st) <= s.at).map((st) => ({ id: st.id, ...st.follow! }));
}

/* A pick is never a giveaway: every line of the file it is in can be
 * picked, not only the right one. */
export function pickTargets(p: CheckRunPractise, st: CheckRunStep): string[] {
  const d = st.pick ? p.docs.find((x) => x.id === st.pick!.doc) : undefined;
  return d ? keysOf(d) : [];
}
