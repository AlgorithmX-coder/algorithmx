/* The stages of one Cyber Ops module, as the module header shows them: which
 * beats this module has, what each is called, whether it is a learning stage
 * or a hands-on one, and where the learner is. Pure: no React, so it can be
 * tested on its own (stages.test.ts).
 *
 * Every module runs the same beats in order (opsResume.ts OPS_PHASES); a
 * module without an industry intro, drills or a challenge simply leaves that
 * stage out. The bar is for showing progress only: it never lets a learner
 * jump about, because the course gates on the lesson check. */

import { OPS_PHASES, PHASE_LABEL, type OpsPhase } from "./opsResume";

/** Learn: reading and understanding. Hands-on: doing it on the range.
 *  Wrap-up: the report at the end, which is neither. */
export type StageKind = "learn" | "hands-on" | "wrap-up";

export const STAGE_KIND: Record<OpsPhase, StageKind> = {
  intro: "learn",
  brief: "learn",
  lesson: "learn",
  authorize: "learn",
  act: "hands-on",
  drills: "hands-on",
  challenge: "hands-on",
  defend: "hands-on",
  report: "wrap-up",
};

/** The words for each kind, as the group captions over the bar show them. */
export const KIND_LABEL: Record<StageKind, string> = { learn: "Learn", "hands-on": "Hands-on", "wrap-up": "Wrap-up" };

export type StageState = "done" | "current" | "todo";

export interface Stage {
  id: OpsPhase;
  label: string;
  kind: StageKind;
  state: StageState;
}

/** What a module has, for working out which stages it runs. */
export interface StageShape {
  industry?: unknown;
  Consolidation?: unknown;
  Capstone?: unknown;
}

/** The beats this module runs, in order. */
export function moduleBeats(mod: StageShape): OpsPhase[] {
  return OPS_PHASES.filter((p) => (p !== "intro" || !!mod.industry) && (p !== "drills" || !!mod.Consolidation) && (p !== "challenge" || !!mod.Capstone));
}

export interface StageBarModel {
  stages: Stage[];
  /** 1-based position of the current stage, 0 when the phase is not one of this module's stages. */
  position: number;
  total: number;
  current: Stage | null;
  /** Consecutive runs of one kind, for the group captions: [kind, first index, how many]. */
  groups: { kind: StageKind; start: number; span: number }[];
}

export function stageBar(beats: readonly OpsPhase[], phase: OpsPhase): StageBarModel {
  const at = beats.indexOf(phase);
  const stages = beats.map<Stage>((id, i) => ({
    id,
    label: PHASE_LABEL[id],
    kind: STAGE_KIND[id],
    state: at < 0 ? "todo" : i < at ? "done" : i === at ? "current" : "todo",
  }));
  const groups: StageBarModel["groups"] = [];
  stages.forEach((s, i) => {
    const last = groups[groups.length - 1];
    if (last && last.kind === s.kind) last.span += 1;
    else groups.push({ kind: s.kind, start: i, span: 1 });
  });
  return { stages, position: at + 1, total: stages.length, current: at < 0 ? null : stages[at], groups };
}

/** The one-line summary a phone shows instead of nine names: "Stage 3 of 8 · Lesson · Learn". */
export function stageSummary(m: StageBarModel): string {
  if (!m.current) return `${m.total} stages`;
  const kind = m.current.kind === "wrap-up" ? "" : ` · ${KIND_LABEL[m.current.kind]}`;
  return `Stage ${m.position} of ${m.total} · ${m.current.label}${kind}`;
}
