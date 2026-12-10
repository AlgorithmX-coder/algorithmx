/**
 * Shared rules for the ResumePoint save (see resumePoint.actions.ts and
 * useResumePoint.ts). Kept out of the "use server" file so tests and the
 * client hook can import them.
 */

/** The courses that save through ResumePoint. Cyber Heroes has its own save.
 *  The three workplace courses (v2 player) keep their exact screen and the
 *  Prove attempt in progress here, one row per module ("m<n>"). */
export const RESUME_COURSES = ["explorers", "ops", "pro", "ai-cleared", "ai-fluent", "cyber-awareness"] as const;
export type ResumeCourse = (typeof RESUME_COURSES)[number];

/** A unit is a case id, module number or lesson id: short and plain. */
const UNIT_RE = /^[A-Za-z0-9_.:-]{1,64}$/;

/** Largest snapshot we store, in characters of JSON. A screen position plus
 *  the learner's answers so far is a few KB; this only stops abuse. */
export const MAX_STATE_CHARS = 64_000;
export const MAX_LABEL_CHARS = 160;

export function isResumeCourse(c: unknown): c is ResumeCourse {
  return typeof c === "string" && (RESUME_COURSES as readonly string[]).includes(c);
}

export function isResumeUnit(u: unknown): u is string {
  return typeof u === "string" && UNIT_RE.test(u);
}

/** The snapshot as JSON text, or null when it cannot or should not be stored. */
export function encodeState(state: unknown): string | null {
  if (state === undefined) return null;
  let s: string;
  try {
    s = JSON.stringify(state);
  } catch {
    return null;
  }
  if (typeof s !== "string" || s.length > MAX_STATE_CHARS) return null;
  return s;
}

export function cleanLabel(label: unknown): string | null {
  if (typeof label !== "string") return null;
  const t = label.replace(/\s+/g, " ").trim();
  return t ? t.slice(0, MAX_LABEL_CHARS) : null;
}

/** The browser copy, used only when nobody is signed in. */
export const localResumeKey = (course: ResumeCourse, unit: string) => `resume:${course}:${unit}`;

/** A stored snapshot is { __rp: 1, at, s }: the course snapshot plus when the
 *  learner made it. Rows written before `at` existed read as at = 0. */
type Stored = { __rp: 1; at: number; s: unknown };

export function unwrapState(json: unknown): { state: unknown; at: number } {
  if (json && typeof json === "object" && (json as Stored).__rp === 1) {
    const st = json as Stored;
    return { state: st.s, at: typeof st.at === "number" ? st.at : 0 };
  }
  return { state: json, at: 0 };
}

