import type { ModuleSummary } from "@/app/ai-cleared/manifests";

/* The AI Fluent course home, design A "The Route" (owner pick 2026-12-09):
 * everything the page shows, worked out from the learner's saved progress
 * and the manifests' minutes. Plain functions, so the page and the tests
 * share them. Nothing here is hard-coded per learner. */

/* The three stages the nine modules sit in. One place to change it. */
/* A stage on the route. `range` replaces "Modules 1 to 3" when given. */
export type StageDef = { title: string; modules: readonly number[]; range?: string };

export const FLUENT_STAGES: readonly StageDef[] = [
  { title: "The foundations", modules: [1, 2, 3] },
  { title: "Everyday workflows", modules: [4, 5, 6, 7, 8] },
  { title: "Your real task", modules: [9] },
];

export type SavedPhase = "LEARN" | "PRACTISE" | "PROVE" | "DONE";
/* screen: the saved screen. The player saves a Learn row at screen 0 the
 * moment a module opens, so that row alone is not progress. */
export type SavedModule = { module: number; phase: SavedPhase; screen: number; completedAt: Date | null };

/* Begun means real progress: a finished module, a phase past Learn, or a
 * Learn screen past the first. A module only opened is not begun. */
export function isBegun(p: SavedModule | undefined): boolean {
  if (!p) return false;
  if (p.completedAt) return true;
  return p.phase !== "LEARN" || p.screen > 0;
}

export type StepState = "done" | "now" | "todo";
export type RowState = "done" | "next" | "open" | "locked";

export type HomeRow = ModuleSummary & {
  done: boolean;
  /* "in Learn", "in Practise", "in Prove" for a module begun and not finished */
  phaseLabel?: string;
  state: RowState;
  /* What the row's button says: Done, Resume, Start, Open or Locked. */
  go: string;
};

export type HomeStage = { title: string; range: string; minutes: number; rows: HomeRow[] };

export type HomeModel = {
  rows: HomeRow[];
  stages: HomeStage[];
  doneCount: number;
  total: number;
  pct: number;
  doneMinutes: number;
  leftMinutes: number;
  /* new: nothing begun; progress: something begun; complete: the course is done */
  mood: "new" | "progress" | "complete";
  /* The module the pick-up card shows, or null when nothing is open to do. */
  resume: (HomeRow & { begun: boolean; steps: [StepState, StepState, StepState] }) | null;
};

/* DONE on a module not complete is a Prove that did not pass: the learner is
 * still in Prove, and the module reopens on its result with Try again. */
const PHASE_LABEL: Partial<Record<SavedPhase, string>> = { LEARN: "in Learn", PRACTISE: "in Practise", PROVE: "in Prove", DONE: "in Prove" };

/* Learn, Practise, Prove from the module's saved phase. Not begun: all to do. */
export function stepsFor(phase: SavedPhase | undefined): [StepState, StepState, StepState] {
  if (phase === "PRACTISE") return ["done", "now", "todo"];
  if (phase === "PROVE") return ["done", "done", "now"];
  if (phase === "DONE") return ["done", "done", "done"];
  if (phase === "LEARN") return ["now", "todo", "todo"];
  return ["todo", "todo", "todo"];
}

/* The pick-up card only shows a module that is not complete, so DONE there
 * is a Prove that did not pass: Prove is still the step to do. */
export const openPhase = (phase: SavedPhase | undefined): SavedPhase | undefined => (phase === "DONE" ? "PROVE" : phase);

/* "18 min", "1 hr", "2 hr 25 min" */
export function duration(min: number): string {
  const m = Math.max(0, Math.round(min));
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r ? `${h} hr ${r} min` : `${h} hr`;
}

/* "Modules 1 to 3", "Module 9" */
export function rangeOf(ns: readonly number[]): string {
  if (ns.length === 1) return `Module ${ns[0]}`;
  return `Modules ${ns[0]} to ${ns[ns.length - 1]}`;
}

/* `stages` defaults to edition 1's three; the module library (edition 2)
 * passes its own (libraryStages). */
export function fluentHome(list: ModuleSummary[], saved: SavedModule[], complete: boolean, stageDefs: readonly StageDef[] = FLUENT_STAGES): HomeModel {
  const progress = new Map(saved.map((m) => [m.module, m]));
  const begun = (n: number) => isBegun(progress.get(n));
  /* The rule today's course home uses: the first open module begun and not
   * finished, else the first open module not finished. */
  const base = list.map((m) => {
    const p = progress.get(m.n);
    const done = !!p?.completedAt;
    const phaseLabel = p && !done && begun(m.n) ? PHASE_LABEL[p.phase] : undefined;
    return { ...m, done, phaseLabel };
  });
  const resumeBase = base.find((m) => m.available && !m.done && begun(m.n)) ?? base.find((m) => m.available && !m.done) ?? null;
  const resumeN = resumeBase?.n ?? null;

  const rows: HomeRow[] = base.map((m) => {
    const state: RowState = m.done ? "done" : m.available ? (m.n === resumeN ? "next" : "open") : "locked";
    const go = state === "done" ? "Done" : state === "next" ? (m.phaseLabel ? "Resume" : "Start") : state === "open" ? "Open" : "Locked";
    return { ...m, state, go };
  });

  const byN = new Map(rows.map((r) => [r.n, r]));
  const stages: HomeStage[] = stageDefs.map((s) => {
    const stageRows = s.modules.map((n) => byN.get(n)).filter((r): r is HomeRow => !!r);
    return { title: s.title, range: s.range ?? rangeOf(s.modules), minutes: stageRows.reduce((a, r) => a + r.minutes, 0), rows: stageRows };
  });

  const doneCount = rows.filter((r) => r.done).length;
  const doneMinutes = rows.filter((r) => r.done).reduce((a, r) => a + r.minutes, 0);
  const leftMinutes = rows.filter((r) => !r.done).reduce((a, r) => a + r.minutes, 0);
  const resumeRow = resumeN != null ? byN.get(resumeN) ?? null : null;
  const resume = resumeRow
    ? { ...resumeRow, begun: begun(resumeRow.n), steps: stepsFor(begun(resumeRow.n) ? openPhase(progress.get(resumeRow.n)?.phase) : undefined) }
    : null;

  return {
    rows,
    stages,
    doneCount,
    total: rows.length,
    pct: rows.length ? Math.round((doneCount / rows.length) * 100) : 0,
    doneMinutes,
    leftMinutes,
    mood: complete ? "complete" : saved.some(isBegun) ? "progress" : "new",
    resume: complete ? null : resume,
  };
}

/* The library home's line once the course is complete (the core, four of
 * their modules and the finish passed): it says so, then what is left of
 * what they picked, if anything. While they are working the home keeps
 * their own count ("7 of 12 done"); edition 1 never uses this. */
export function completeLine(model: Pick<HomeModel, "doneCount" | "total" | "leftMinutes">): string {
  const left = model.total - model.doneCount;
  if (left <= 0) return "Course complete.";
  return `Course complete. ${left} more module${left === 1 ? "" : "s"} you picked, about ${duration(model.leftMinutes)}.`;
}

/* Each library row's number on the home: its place on the route, in the
 * order the route shows the rows. */
export function routePlaces(stages: readonly HomeStage[]): Map<number, number> {
  return new Map(stages.flatMap((st) => st.rows).map((row, i) => [row.n, i + 1]));
}

/* The pick-up card's line under the module title. */
export function resumeLine(minutes: number, steps: [StepState, StepState, StepState], begun: boolean): string {
  const lead = `${minutes} minutes.`;
  if (!begun) return `${lead} Learn, then Practise, then Prove.`;
  if (steps[2] === "now") return `${lead} You have finished Learn and Practise and are part way through Prove.`;
  if (steps[1] === "now") return `${lead} You have finished Learn and are part way through Practise.`;
  return `${lead} You are part way through Learn.`;
}

/* The module library's route (AI Fluent edition 2): the core, the modules
 * the learner chose (and any they began without ticking), then the finish,
 * each in the list's own order (courseList: the picker's order of kinds of
 * work), never sorted again here, so a row's place on the home is its
 * "Module n" everywhere else.
 * Library numbers (101, 320) mean nothing to a learner, so each stage
 * counts its modules instead of naming a range. */
export function libraryStages(list: ModuleSummary[], coreNs: readonly number[], finishN: number): StageDef[] {
  const core = list.filter((m) => coreNs.includes(m.n)).map((m) => m.n);
  const mine = list.filter((m) => !coreNs.includes(m.n) && m.n !== finishN).map((m) => m.n);
  const count = (k: number) => `${k} module${k === 1 ? "" : "s"}`;
  return [
    { title: "The core", modules: core, range: count(core.length) },
    { title: "Your modules", modules: mine, range: count(mine.length) },
    { title: "Your own job", modules: list.some((m) => m.n === finishN) ? [finishN] : [], range: "The finish" },
  ].filter((s) => s.modules.length > 0);
}
