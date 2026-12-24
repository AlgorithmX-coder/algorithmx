/* Content stamps: when each lesson last changed, so a learner whose saved
 * place is older than the lesson's last change starts that lesson again
 * from its first screen instead of landing part way into screens that
 * have since moved. Ticks, scores, stars, XP and certificates are never
 * touched by this; only the saved place inside one lesson is.
 *
 * One JSON file per course (app/lib/contentStamps/<file>.json) maps a
 * lesson key (the same unit the course's save uses, e.g. "m3", "12",
 * "case06") to { hash, changedAt }. `hash` is a fingerprint of that
 * lesson's content as the code defines it; `changedAt` is when the hash
 * last moved. `npm run content:stamps` recomputes every hash and moves
 * changedAt to now for any lesson whose hash differs; a unit test fails
 * when a stored hash is out of date, so a content edit cannot ship
 * without its stamp.
 *
 * WORKFLOW. changedAt is when the script ran, not when the change went
 * live: a learner who saves a place in the lesson between the two keeps
 * that (old-content) place. So run `npm run content:stamps` again as the
 * LAST commit before merging any content PR (after `git fetch`). The
 * script compares against origin/main: every lesson whose content differs
 * from main gets changedAt = now on each run, so that last run moves the
 * time up to the merge; lessons the PR did not touch keep main's stamp.
 *
 * Anything that bulk-writes the saved-place rows (ModuleProgress,
 * Progress, ResumePoint, OpsResume) moves their updatedAt and silently
 * cancels a restart still due for those rows.
 *
 * Pure: no Node, no React, no database. Safe on the server and the client. */

export type ContentStamp = { hash: string; changedAt: string };
export type StampFile = Record<string, ContentStamp>;

/* The changedAt every lesson got when stamps were introduced: a date in
 * the past, so nobody restarts on the deploy that brings stamps in. */
export const FIRST_STAMP_AT = "2026-12-01T00:00:00.000Z";

/* A saved-at value as milliseconds, or null when there is none to trust. */
export function toMs(t: Date | number | string | null | undefined): number | null {
  if (t === null || t === undefined) return null;
  const ms = t instanceof Date ? t.getTime() : typeof t === "number" ? t : Date.parse(t);
  return Number.isFinite(ms) && ms > 0 ? ms : null;
}

/* The restart rule. True when the lesson changed after the place was
 * saved: the learner starts the lesson again from the top. A lesson with
 * no stamp, or a save with no time (an older browser copy), keeps the
 * saved place, exactly as before. */
export function changedSince(stamp: ContentStamp | undefined | null, savedAt: Date | number | string | null | undefined): boolean {
  if (!stamp) return false;
  const saved = toMs(savedAt);
  const changed = toMs(stamp.changedAt);
  if (saved === null || changed === null) return false;
  return saved < changed;
}

/* JSON with object keys sorted and undefined left out, the same text for
 * the same content on any machine and any Node version. Content is plain
 * data; a function, symbol, React node or class instance is refused, so
 * nobody hashes something whose text the build can change under them. */
export function stableStringify(v: unknown, path = "$"): string {
  if (v === null) return "null";
  const t = typeof v;
  if (t === "string" || t === "boolean") return JSON.stringify(v);
  if (t === "number") return Number.isFinite(v) ? JSON.stringify(v) : "null";
  if (t === "undefined") return "null";
  if (Array.isArray(v)) return `[${v.map((x, i) => stableStringify(x, `${path}[${i}]`)).join(",")}]`;
  if (t === "object") {
    const proto = Object.getPrototypeOf(v);
    if ((proto !== Object.prototype && proto !== null) || "$$typeof" in (v as object)) {
      throw new Error(`stableStringify: ${path} is not plain data (hash the source text instead)`);
    }
    const o = v as Record<string, unknown>;
    const keys = Object.keys(o).filter((k) => o[k] !== undefined).sort();
    return `{${keys.map((k) => `${JSON.stringify(k)}:${stableStringify(o[k], `${path}.${k}`)}`).join(",")}}`;
  }
  throw new Error(`stableStringify: ${path} is a ${t}, not plain data (hash the source text instead)`);
}

/* The stamps file brought up to date with freshly computed hashes.
 *
 * `base` is the stamps file as it is on main (or, when main has none,
 * the file on this branch). A lesson whose hash matches base keeps base's
 * stamp; one whose hash differs from base, or that base does not have,
 * gets changedAt = `at`, on every run, so the last run before merging
 * sets the time. One that no longer exists is dropped. Keys follow the
 * order of `hashes`, so the file reads in lesson order.
 *
 * keepTimes: the hashes moved but nothing a learner sees did (a refactor,
 * a comment in a code-defined lesson): take the new hashes and keep each
 * changed lesson's changedAt (this branch's, else base's), so nobody
 * restarts. `current` is this branch's file (defaults to base). */
export function updateStamps(
  base: StampFile,
  hashes: Record<string, string>,
  at: string,
  keepTimes = false,
  current: StampFile = base,
): { next: StampFile; changed: string[]; added: string[]; removed: string[] } {
  const next: StampFile = {};
  const changed: string[] = [];
  const added: string[] = [];
  for (const [unit, hash] of Object.entries(hashes)) {
    const was = base[unit];
    if (was && was.hash === hash) {
      next[unit] = { hash: was.hash, changedAt: was.changedAt };
      continue;
    }
    (was ? changed : added).push(unit);
    const kept = current[unit]?.changedAt ?? was?.changedAt;
    next[unit] = { hash, changedAt: keepTimes && kept ? kept : at };
  }
  const removed = [...new Set([...Object.keys(base), ...Object.keys(current)])].filter((u) => !(u in hashes));
  return { next, changed, added, removed };
}

/* The lessons whose stored stamp does not match the content: missing,
 * a different hash, or a stamp for a lesson that no longer exists. */
export function outOfDate(stored: StampFile, hashes: Record<string, string>): string[] {
  const bad = Object.entries(hashes)
    .filter(([unit, hash]) => stored[unit]?.hash !== hash || toMs(stored[unit]?.changedAt) === null)
    .map(([unit]) => unit);
  return [...bad, ...Object.keys(stored).filter((u) => !(u in hashes))];
}

/* One stamps file and how to compute its hashes. Each file in
 * app/lib/contentStamps/sources exports STAMP_SOURCES, a list of these;
 * the script and the stamps tests find them there. */
export type StampSource = { file: string; hashes: () => Record<string, string> };
