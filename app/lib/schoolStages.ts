/**
 * Stages of education: which courses a school may put a class on.
 *
 * OWNER RULING, 2026-12-07. When staff give a school its licence they mark
 * the stages it teaches. A school can have one, two or all three (a
 * secondary with a sixth form, an all-through school, a college with a
 * university centre). The stages, and nothing else, decide where its places
 * can go:
 *
 *   PRIMARY    Cyber Heroes
 *   SECONDARY  Cyber Explorers and Cyber Ops
 *   COLLEGE    Cyber Ops and Cyber Pro
 *
 * Cyber Pro is only ever offered through COLLEGE. This replaces the earlier
 * rule that tied Pro to the kind of organisation (school or other learning
 * group); `kind` now decides only the words used, never the courses.
 *
 * Pure on purpose: plain strings in, plain strings out, no database and no
 * generated client, so the rule can be tested on its own and read by a
 * client component.
 */

/** The three stages, youngest first. Mirrors the SchoolStage enum in the
 *  Prisma schema; the values must stay identical. */
export const SCHOOL_STAGES = ["PRIMARY", "SECONDARY", "COLLEGE"] as const;

export type SchoolStage = (typeof SCHOOL_STAGES)[number];

/**
 * Every course a learner organisation can ever run, youngest first. Also the
 * order the picker shows them in, whatever order the stages came in.
 *
 * A fixed list rather than "every ACTIVE Product": the catalogue also holds
 * the corporate courses, and a school picking AI Cleared for a class of nine
 * year olds is not a thing we want to be possible.
 */
export const LEARNER_COURSE_SLUGS = [
  "cyber-heroes",
  "cyberexplorers",
  "cyberstart",
  "cyberstart-pro",
] as const;

/** Which courses each stage opens. */
export const STAGE_COURSES: Record<SchoolStage, readonly string[]> = {
  PRIMARY: ["cyber-heroes"],
  SECONDARY: ["cyberexplorers", "cyberstart"],
  COLLEGE: ["cyberstart", "cyberstart-pro"],
};

/** What staff see beside each box. */
export const STAGE_LABEL: Record<SchoolStage, string> = {
  PRIMARY: "Primary",
  SECONDARY: "Secondary",
  COLLEGE: "College and university",
};

/** The one-line hint under each box: the courses it opens. */
export const STAGE_HINT: Record<SchoolStage, string> = {
  PRIMARY: "Cyber Heroes",
  SECONDARY: "Cyber Explorers and Cyber Ops",
  COLLEGE: "Cyber Ops and Cyber Pro",
};

export function isSchoolStage(v: unknown): v is SchoolStage {
  return typeof v === "string" && (SCHOOL_STAGES as readonly string[]).includes(v);
}

/**
 * The courses a school with these stages may put a class on.
 *
 * The union of each stage's courses, in the fixed order of
 * LEARNER_COURSE_SLUGS, each once: SECONDARY and COLLEGE both open Cyber
 * Ops, and it is listed once. An unknown stage opens nothing. An empty list
 * opens nothing: every school is created with at least one stage and the
 * migration that added stages gave every existing school its own, so empty
 * only ever means "nothing chosen" and the safe reading of that is no
 * courses, not all of them.
 */
export function courseSlugsFor(stages: readonly string[]): string[] {
  const open = new Set<string>();
  for (const s of stages) {
    if (isSchoolStage(s)) for (const slug of STAGE_COURSES[s]) open.add(slug);
  }
  return LEARNER_COURSE_SLUGS.filter((slug) => open.has(slug));
}

/**
 * Stages from a form or a request body, cleaned up: known values only, each
 * once, youngest first.
 *
 * Returns null when the input is not a list, holds anything that is not a
 * stage, or is empty. At least one stage is required, because a school with
 * none could not put a class on any course at all.
 */
export function parseStages(raw: unknown): SchoolStage[] | null {
  if (!Array.isArray(raw)) return null;
  if (!raw.every(isSchoolStage)) return null;
  const picked = SCHOOL_STAGES.filter((s) => raw.includes(s));
  return picked.length > 0 ? picked : null;
}

/** Tick or untick one stage, keeping the list youngest first and each once. */
export function toggleStage(stages: readonly SchoolStage[], stage: SchoolStage): SchoolStage[] {
  const on = stages.includes(stage);
  return SCHOOL_STAGES.filter((s) => (s === stage ? !on : stages.includes(s)));
}

/**
 * The stages that keep what each kind could run before stages existed. Used
 * where nobody chooses, which is a group buying places by card on
 * /organisations/buy: that page sells all four courses. It is also the
 * mapping the migration backfilled existing schools with.
 */
export function defaultStagesFor(kind: "SCHOOL" | "ORGANISATION"): SchoolStage[] {
  return kind === "ORGANISATION" ? ["PRIMARY", "SECONDARY", "COLLEGE"] : ["PRIMARY", "SECONDARY"];
}

/** "Primary, Secondary", for a readout. "None set" when there are none. */
export function stagesLabel(stages: readonly string[]): string {
  const known = SCHOOL_STAGES.filter((s) => stages.includes(s));
  return known.length ? known.map((s) => STAGE_LABEL[s]).join(", ") : "None set";
}
