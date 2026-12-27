/**
 * Shared rules for the ResumePoint save (see resumePoint.actions.ts and
 * useResumePoint.ts). Kept out of the "use server" file so tests and the
 * client hook can import them.
 */

/** The courses that save through ResumePoint. Cyber Heroes has its own save.
 *  The three workplace courses (v2 player) keep their exact screen and the
 *  Prove attempt in progress here, one row per module ("m<n>").
 *  "heroes-ext" is ONLY the optional Cyber Heroes week extensions (unit
 *  "ext-<week>"); the Heroes weeks themselves keep their own save. */
export const RESUME_COURSES = ["explorers", "ops", "pro", "ai-cleared", "ai-fluent", "cyber-awareness", "heroes-ext"] as const;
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

/** A stored snapshot is { __rp: 1, at, sid?, s }: the course snapshot, when
 *  the learner made it (their browser's clock) and which open page sent it.
 *  Rows written before `at` existed read as at = 0. */
type Stored = { __rp: 1; at: number; sid?: string; s: unknown };

export function unwrapState(json: unknown): { state: unknown; at: number } {
  if (json && typeof json === "object" && (json as Stored).__rp === 1) {
    const st = json as Stored;
    return { state: st.s, at: typeof st.at === "number" ? st.at : 0 };
  }
  return { state: json, at: 0 };
}

/** A page's save id: random, made once per page load (useResumePoint). */
const SID_RE = /^[A-Za-z0-9_-]{8,40}$/;
export function cleanSid(sid: unknown): string | null {
  return typeof sid === "string" && SID_RE.test(sid) ? sid : null;
}

/** When and from which page a stored row was saved. */
export function storedStamp(json: unknown): { at: number; sid: string | null } {
  if (json && typeof json === "object" && (json as Stored).__rp === 1) {
    const st = json as Stored;
    return { at: typeof st.at === "number" ? st.at : 0, sid: cleanSid(st.sid) };
  }
  return { at: 0, sid: null };
}

/**
 * Whether a save that has just reached the server replaces the stored one.
 * The rule writeResumePoint applies in SQL, kept here so it can be tested.
 *
 * Saves from the same open page are put in order by that page's own
 * sequence (`at`, strictly increasing), because two of them can arrive out of
 * order: a normal save still on its way while the closing-tab save lands.
 * A save from a different page (another tab, another device) wins on
 * arrival: the server's own order decides, so a device whose clock runs
 * fast or slow can never hold back the place a learner reached later on
 * another one. A save that names no page (an older client) falls back to
 * comparing `at`, as before.
 */
export function incomingWins(stored: { at: number; sid: string | null } | null, incoming: { at: number; sid: string | null }): boolean {
  if (!stored) return true;
  if (incoming.sid !== null && stored.sid !== incoming.sid) return true;
  return stored.at <= incoming.at;
}

