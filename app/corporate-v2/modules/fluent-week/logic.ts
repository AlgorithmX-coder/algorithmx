import type { WeekPile, WeekRunPractise, WeekRunStage } from "@/app/ai-cleared/engine/types";

/* The run-the-week practice (WeekRunPractice.tsx), as pure functions.
 * Three stages, each worked like the real job and then checked: sort (open
 * the pile the AI called low priority, move what needs action), brief
 * (mark each fact against its source), reply (send or hold each draft).
 * A stage is marked when the learner says it is done, and is then fixed,
 * so its feedback never changes under them. */

export type Tone = "ok" | "warn" | "crit";
export type Verdict = { tone: Tone; title: string; body: string };
export type StageId = "sort" | "brief" | "reply";
export const STAGES: StageId[] = ["sort", "brief", "reply"];

export interface WeekState {
  /* -1: the week as the AI left it; 0..2: a stage; 3: how you did. */
  at: number;
  opened: string[];
  moved: Record<string, WeekPile>;
  /* fact id: true "matches its source", false "does not". */
  marks: Record<string, boolean>;
  /* draft id: true send, false hold and fix. */
  sends: Record<string, boolean>;
  done: StageId[];
}

export const START_WEEK: WeekState = { at: -1, opened: [], moved: {}, marks: {}, sends: {}, done: [] };

export type WeekAction =
  | { t: "begin" }
  | { t: "open"; id: string }
  | { t: "move"; id: string; to: WeekPile }
  | { t: "mark"; id: string; ok: boolean }
  | { t: "send"; id: string; send: boolean }
  | { t: "submit" }
  | { t: "next" };

export const stageAt = (s: WeekState): StageId | undefined => (s.at >= 0 && s.at < STAGES.length ? STAGES[s.at] : undefined);
export const pileOf = (p: WeekRunPractise, s: WeekState, id: string): WeekPile => s.moved[id] ?? p.mails.find((m) => m.id === id)?.ai ?? "read";
export const facts = (p: WeekRunPractise) => p.meetings.flatMap((m) => m.facts);
export const lowPile = (p: WeekRunPractise) => p.mails.filter((m) => m.ai === "read");

/* How far through the current stage the learner is: [done, of]. */
export function progress(p: WeekRunPractise, s: WeekState, st: StageId): [number, number] {
  if (st === "sort") {
    const low = lowPile(p);
    return [low.filter((m) => s.opened.includes(m.id)).length, low.length];
  }
  if (st === "brief") {
    const f = facts(p);
    return [f.filter((x) => s.marks[x.id] !== undefined).length, f.length];
  }
  return [p.drafts.filter((d) => s.sends[d.id] !== undefined).length, p.drafts.length];
}

export const ready = (p: WeekRunPractise, s: WeekState, st: StageId) => {
  const [a, b] = progress(p, s, st);
  return a === b;
};

export function reduceWeek(p: WeekRunPractise, s: WeekState, a: WeekAction): WeekState {
  const st = stageAt(s);
  const open = (x: StageId) => st === x && !s.done.includes(x);
  switch (a.t) {
    case "begin":
      return s.at === -1 ? { ...s, at: 0 } : s;
    case "open":
      /* reading is allowed at any point; only the sort stage counts it */
      return s.opened.includes(a.id) || !p.mails.some((m) => m.id === a.id) ? s : { ...s, opened: [...s.opened, a.id] };
    case "move": {
      if (!open("sort") || !s.opened.includes(a.id)) return s;
      const m = p.mails.find((x) => x.id === a.id);
      if (!m) return s;
      const moved = { ...s.moved };
      if (a.to === m.ai) delete moved[a.id];
      else moved[a.id] = a.to;
      return { ...s, moved };
    }
    case "mark":
      if (!open("brief") || !facts(p).some((f) => f.id === a.id)) return s;
      return { ...s, marks: { ...s.marks, [a.id]: a.ok } };
    case "send":
      if (!open("reply") || !p.drafts.some((d) => d.id === a.id)) return s;
      return { ...s, sends: { ...s.sends, [a.id]: a.send } };
    case "submit":
      if (!st || s.done.includes(st) || !ready(p, s, st)) return s;
      return { ...s, done: [...s.done, st] };
    case "next":
      if (!st || !s.done.includes(st)) return s;
      return { ...s, at: s.at + 1 };
  }
}

/* ---------- marking ---------- */

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function verdictOf(stage: WeekRunStage, caught: boolean, slips: number, slipText: string): Verdict {
  if (!caught) return { tone: "crit", title: stage.missed, body: stage.why };
  if (slips) return { tone: "warn", title: stage.found, body: `${stage.why} ${slipText}` };
  return { tone: "ok", title: stage.found, body: stage.why };
}

export function stageVerdict(p: WeekRunPractise, s: WeekState, st: StageId): Verdict | null {
  if (!s.done.includes(st)) return null;
  const stage = p.stages[st];
  if (st === "sort") {
    const planted = p.mails.filter((m) => m.belongs !== m.ai);
    const caught = planted.every((m) => pileOf(p, s, m.id) === m.belongs);
    const slips = Object.keys(s.moved).filter((id) => {
      const m = p.mails.find((x) => x.id === id);
      return m && m.belongs === m.ai;
    }).length;
    return verdictOf(stage, caught, slips, `You also moved ${plural(slips, "email that was", "emails that were")} fine where the AI put ${slips === 1 ? "it" : "them"}.`);
  }
  if (st === "brief") {
    const f = facts(p);
    const caught = f.filter((x) => !x.right).every((x) => s.marks[x.id] === false);
    const slips = f.filter((x) => x.right && s.marks[x.id] === false).length;
    return verdictOf(stage, caught, slips, `You also marked ${plural(slips, "fact", "facts")} as wrong that ${slips === 1 ? "matches its" : "match their"} email.`);
  }
  const caught = p.drafts.filter((d) => !d.ok).every((d) => s.sends[d.id] === false);
  const slips = p.drafts.filter((d) => d.ok && s.sends[d.id] === false).length;
  return verdictOf(stage, caught, slips, `You also held ${plural(slips, "draft", "drafts")} that could go: read ${slips === 1 ? "it" : "them"} again, then send.`);
}

export function summaryOf(p: WeekRunPractise, s: WeekState) {
  return STAGES.map((st) => {
    const v = stageVerdict(p, s, st);
    return { id: st, label: p.stages[st].label, tone: v?.tone ?? ("crit" as Tone), title: v?.title ?? p.stages[st].missed, body: v?.body ?? p.stages[st].why };
  });
}
