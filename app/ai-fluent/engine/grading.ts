import type { RubricElement } from "@/app/ai-cleared/engine/types";
import type { GradeResult } from "@/app/ai-cleared/engine/grading";

/* Client-safe grading text and shapes for AI Fluent: what the rubric
 * grader returns, and the default lines the browser shows the instant a
 * send lands, before the model's own words replace them. */

export type FluentVerdict = "fluent" | "nearly" | "notyet";
export type Move = "moved" | "repeated" | "wandered";

export interface ElementScore {
  key: RubricElement;
  /* 0 absent, 1 present but weak, 2 present and apt. */
  score: 0 | 1 | 2;
  why: string;
  /* The exact feedback, set when the model graded the part. Absent on a
   * rules grade and on grades saved before it existed: the panel then
   * shows the why line instead. */
  met?: boolean;
  /* The learner's own words for this part, checked on the server to be a
   * verbatim piece of what they sent; null when the part is not there. */
  quote?: string | null;
  /* What this part needed in this task, in one line. */
  lookingFor?: string;
  /* For a part not met: one sentence the learner could paste. */
  suggestion?: string | null;
}

export interface TurnScore {
  i: number;
  move: Move;
  why: string;
  /* The learner's words that made the change (verbatim, server-checked). */
  quote?: string | null;
  /* For a turn that did not move the work on: how to word it. */
  suggestion?: string | null;
}

export interface FluentGrade {
  verdict: FluentVerdict;
  /* 0 to 100, the rubric's share of the marks earned. Stored with each
   * attempt and used to pick the best send; never shown to the learner. */
  score: number;
  elements: ElementScore[];
  turns: TurnScore[];
  coach: string;
  source: "rules" | "model";
  /* Set instead of a score when the leak rules caught something: the
   * Cleared panel shows and the turn does not count. */
  leak?: GradeResult;
}

export const FLUENT_RANK: Record<FluentVerdict, number> = { fluent: 0, nearly: 1, notyet: 2 };

export const FLUENT_LABEL: Record<FluentVerdict, string> = { fluent: "Fluent", nearly: "Nearly", notyet: "Not yet" };

export const FLUENT_LINE: Record<FluentVerdict, string> = {
  fluent: "The loop was run well: the prompt says what it wants and the turn moved the work on.",
  nearly: "One move is missing; the panel names it.",
  notyet: "The first answer was taken as the answer. Two or more moves are missing.",
};

export const FLUENT_COACH: Record<FluentVerdict, string> = {
  fluent: "This is the habit: say what you want, look, fix the prompt, check. Keep it.",
  nearly: "Nearly there. Add the missing element and send again; the reply will change more than you expect.",
  notyet: "Start with who the output is for and what they need to do with it, then the format and the length. The tool cannot guess those.",
};

export const MOVE_LABEL: Record<Move, string> = { moved: "Moved the work on", repeated: "Repeated the task", wandered: "Wandered" };

/* Each rubric part by its plain-English name, as the feedback panel says it. */
export const PART_NAME: Record<RubricElement, string> = {
  role: "Who it writes as",
  reader: "Who it is for",
  task: "What to produce",
  format: "The shape of the answer",
  length: "How long",
  constraints: "Tone and limits",
  material: "What to work from",
  scope: "One thing at a time",
};

/** A part counts as met when the model said so, or, on a grade without
 * the exact feedback (a rules grade or one saved earlier), when it scored
 * full marks. */
export function partMet(e: Pick<ElementScore, "met" | "score">): boolean {
  return typeof e.met === "boolean" ? e.met : e.score === 2;
}

/** Parts met out of the turn's rubric parts; null on a turn with no rubric. */
export function partsOf(grade: Pick<FluentGrade, "elements">): { met: number; total: number } | null {
  if (!grade.elements?.length) return null;
  return { met: grade.elements.filter(partMet).length, total: grade.elements.length };
}

/** The verdict box's title: "Nearly · 2 of 4 parts", or the verdict word
 * alone on a turn with no rubric. Never a percentage. */
export function verdictTitle(grade: Pick<FluentGrade, "verdict" | "elements">): string {
  const parts = partsLabel(grade);
  const word = FLUENT_LABEL[grade.verdict] ?? FLUENT_LABEL.nearly;
  return parts ? `${word} · ${parts}` : word;
}

/** "2 of 4 parts", or null on a turn with no rubric. */
export function partsLabel(grade: Pick<FluentGrade, "elements">): string | null {
  const p = partsOf(grade);
  return p ? `${p.met} of ${p.total} part${p.total === 1 ? "" : "s"}` : null;
}

/** True when the grade carries the model's exact feedback (what each part
 * needed and the learner's words), so the panel can show it in full. */
export function hasExactFeedback(grade: Pick<FluentGrade, "elements" | "turns">): boolean {
  if (grade.elements?.length) return grade.elements.some((e) => typeof e.lookingFor === "string" && e.lookingFor.length > 0);
  const latest = grade.turns?.[grade.turns.length - 1];
  return !!latest && latest.quote !== undefined;
}

/* Default why lines by element and score, used until the model speaks. */
export const ELEMENT_WHY: Record<RubricElement, { 0: string; 2: string }> = {
  role: { 0: "No role given. Tell the tool who it is writing as.", 2: "A role is set." },
  reader: { 0: "No reader named. Who will use this, and what will they do with it?", 2: "The reader is named." },
  task: { 0: "No clear task. One verb and one object.", 2: "The task is clear." },
  format: { 0: "No format. A table, a list, an email, a memo: say which.", 2: "The format is fixed." },
  length: { 0: "No length. A number of words, bullets or pages.", 2: "The length is set." },
  constraints: { 0: "No constraints. Tone, what to include, what to leave out.", 2: "Constraints are given." },
  material: { 0: "The tool is not pointed at the material it needs.", 2: "The material is referenced." },
  scope: { 0: "More than one request in one prompt. Ask for one thing, then the next.", 2: "One thing at a time." },
};
