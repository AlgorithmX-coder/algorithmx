/* A remembered practice computer carries a stamp of the content it was
 * built from, so a change to that content reaches learners who already
 * have a computer saved: when the stamp no longer matches, the saved
 * computer is put away and the learner starts on a fresh one built from
 * the new content. Progress (lessons and steps done, places) lives under
 * other keys and is never touched here.
 *
 * The stamp has two parts:
 *   base    the computer before any lesson adds to it: the seeded files,
 *           mailbox, Teams, websites and Copilot (win11/office.ts).
 *   scopes  one hash per module (or the final task) whose step content was
 *           added to this computer: every step's `needs`, the files,
 *           emails, chats and the rest it lays out.
 *
 * A computer saved with no stamp (before stamps) counts as out of date
 * once. Pure, and safe to import anywhere: no React, no storage. */

/** A number this large is a moment in time (ms since 1970), not content:
 *  seeds date their emails and files from the clock when the page loads,
 *  so a stamp that kept them would change on every visit. */
const TIME_FLOOR = 1e11;

const MONTHS = "January|February|March|April|May|June|July|August|September|October|November|December";
/* Seeds also write the day into their words ("closed on Thursday 24
 * December", a booking for "2026-12-24"), worked out from today, so those
 * are left out of the stamp too. A change to the words around them still
 * counts; a change only to which day they name does not. */
const DATE_WORDS: [RegExp, string][] = [
  [/\d{4}-\d{2}-\d{2}(?:T[\d:.]+Z?)?/g, "~d"],
  [/\b\d{11,}\b/g, "~t"],
  [/\b(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day\b/g, "~w"],
  [new RegExp(`\\b\\d{1,2}(?:st|nd|rd|th)? (?:${MONTHS})\\b`, "g"), "~d"],
  [new RegExp(`\\b(?:${MONTHS}) \\d{1,2}(?:st|nd|rd|th)?\\b`, "g"), "~d"],
  [new RegExp(`\\b(?:${MONTHS})\\b`, "g"), "~m"],
  [/\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/g, "~d"],
  [/\b20\d{2}\b/g, "~y"],
];
const dateless = (s: string) => DATE_WORDS.reduce((t, [re, to]) => t.replace(re, to), s);

/** JSON with its keys in order and its moments in time left out, so the
 *  same content always gives the same text. Functions and undefined are
 *  dropped, as JSON.stringify drops them. */
export function stableText(value: unknown): string {
  const seen = new Set<object>();
  const walk = (v: unknown): string | undefined => {
    if (v === null) return "null";
    switch (typeof v) {
      case "string":
        return JSON.stringify(dateless(v));
      case "boolean":
        return v ? "true" : "false";
      case "number":
        if (!Number.isFinite(v)) return "null";
        return Math.abs(v) >= TIME_FLOOR ? '"~t"' : String(v);
      case "bigint":
        return JSON.stringify(String(v));
      case "undefined":
      case "function":
      case "symbol":
        return undefined;
    }
    const o = v as object;
    if (o instanceof Date) return '"~t"';
    if (seen.has(o)) return '"~cycle"';
    seen.add(o);
    let out: string;
    if (Array.isArray(o)) {
      out = `[${o.map((x) => walk(x) ?? "null").join(",")}]`;
    } else if (o instanceof Map) {
      out = walk(Object.fromEntries([...o.entries()].map(([k, x]) => [String(k), x]))) ?? "{}";
    } else if (o instanceof Set) {
      out = walk([...o]) ?? "[]";
    } else {
      const rec = o as Record<string, unknown>;
      const parts: string[] = [];
      const keys = Object.keys(rec).map((k) => [dateless(k), k] as const);
      keys.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
      for (const [name, k] of keys) {
        const x = walk(rec[k]);
        if (x !== undefined) parts.push(`${JSON.stringify(name)}:${x}`);
      }
      out = `{${parts.join(",")}}`;
    }
    seen.delete(o);
    return out;
  };
  return walk(value) ?? "null";
}

/** A short hash of a string (cyrb53: 53 bits, quick, the same in every browser). */
export function hashText(text: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

/** The stamp of any content: the same content gives the same stamp, on any day. */
export const stampOf = (value: unknown): string => hashText(stableText(value));

/** The stamp of a module's step content: every step's needs, in order.
 *  Steps that bring no seed count as nothing, so they change nothing. */
export function stepsStamp(lessons: readonly { doIt: { steps: readonly { kind: string; seed?: { needs?: unknown } }[] } }[]): string {
  return stampOf(lessons.map((l) => l.doIt.steps.map((s) => (s.kind === "sim" ? (s.seed?.needs ?? null) : null))));
}

/** The content a Win11 is asked to remember a computer against: `at` is
 *  the module (or "final") this simulator belongs to, `scopes` the current
 *  stamp of every module the computer may hold content from. */
export interface OfficeContent {
  at: string;
  scopes: Readonly<Record<string, string>>;
}

/** What a saved computer carries: see the top of this file. */
export interface OfficeStamp {
  base: string;
  scopes: Record<string, string>;
}

/** The stamp inside a saved computer, or null when it has none (saved
 *  before stamps) or it is not one of ours. */
export function readStamp(saved: unknown): OfficeStamp | null {
  const s = (saved as { stamp?: unknown } | null)?.stamp as { base?: unknown; scopes?: unknown } | undefined;
  if (!s || typeof s !== "object" || typeof s.base !== "string" || !s.scopes || typeof s.scopes !== "object" || Array.isArray(s.scopes)) return null;
  const scopes: Record<string, string> = {};
  for (const [k, v] of Object.entries(s.scopes as Record<string, unknown>)) if (typeof v === "string") scopes[k] = v;
  return { base: s.base, scopes };
}

/** Bring a saved computer back, or start a fresh one? Fresh when it has
 *  no stamp, when the seeded computer underneath has changed, or when any
 *  module whose content it holds has changed since. A module it holds
 *  nothing from yet (the learner's first time in it) is no reason. */
export function officeVerdict(saved: unknown, base: string, content?: OfficeContent): "restore" | "fresh" {
  const st = readStamp(saved);
  if (!st || st.base !== base) return "fresh";
  if (content) {
    for (const [id, hash] of Object.entries(st.scopes)) {
      const now = content.scopes[id];
      if (now !== undefined && now !== hash) return "fresh";
    }
  }
  return "restore";
}

/** The stamp to save with the computer from now on: what it had (nothing
 *  for a fresh one), with this module's content added. */
export function nextStamp(prev: OfficeStamp | null, base: string, content?: OfficeContent): OfficeStamp {
  const scopes = { ...(prev && prev.base === base ? prev.scopes : {}) };
  if (content && content.scopes[content.at] !== undefined) scopes[content.at] = content.scopes[content.at];
  return { base, scopes };
}

/** The saved computer to bring back from `storage`, with the stamp to save
 *  it under from now on, or null to start fresh. One out of date is taken
 *  out of storage there and then, so nothing can bring it back; nothing
 *  else in storage (progress, places, the final's best result) is touched.
 *  Throws only what the storage itself throws. */
export function takeSaved<T extends object>(storage: Pick<Storage, "getItem" | "removeItem">, key: string, base: string, content?: OfficeContent): { data: T & { v: 1 }; stamp: OfficeStamp } | null {
  const raw = storage.getItem(key);
  if (!raw) return null;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!data || typeof data !== "object" || (data as { v?: unknown }).v !== 1) return null;
  if (officeVerdict(data, base, content) === "fresh") {
    storage.removeItem(key);
    return null;
  }
  return { data: data as T & { v: 1 }, stamp: nextStamp(readStamp(data), base, content) };
}
