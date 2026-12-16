import { ownWorkInsideLine, ownWorkStopLine, realDataMatches, unbracketedRealData } from "./rules";
import type { DataPack } from "./types";

/* The practice data check's rule, with no server parts, so the browser and
 * the server decide alike (the server's wrapper, which finds the practice
 * from its own manifest, is app/lib/practiceDataCheck.ts).
 *
 * Allowed: identifiers the practice itself supplies: anything the data
 * pack covers, the pack's facts, and any identifier that appears in the
 * practice (its material, starter, example prompts and hints). */

export const NO_PACK: DataPack = { facts: "", entities: [] };

const normalise = (s: string) => s.toLowerCase().replace(/[\s-]/g, "");

/** Every string inside a value, depth first. */
function strings(value: unknown, out: string[] = []): string[] {
  if (typeof value === "string") out.push(value);
  else if (Array.isArray(value)) for (const v of value) strings(v, out);
  else if (value && typeof value === "object") for (const v of Object.values(value)) strings(v, out);
  return out;
}

const supplied = new WeakMap<object, Set<string>>();

/** The identifiers a practice supplies, normalised. */
function suppliedIdentifiers(practice: object | undefined, pack: DataPack): Set<string> {
  const key = practice ?? pack;
  const cached = supplied.get(key);
  if (cached) return cached;
  const set = new Set<string>();
  for (const s of [pack.facts, ...strings(practice)]) {
    for (const m of realDataMatches(s, NO_PACK)) set.add(normalise(m.text));
  }
  supplied.set(key, set);
  return set;
}

/** What the first identifier the practice does not supply looks like
 *  ("an email address"), or null when every text is clear. Only text the
 *  learner typed goes in. */
export function practiceDataHit(practice: object | undefined, pack: DataPack | undefined, texts: readonly string[]): string | null {
  const p = pack ?? NO_PACK;
  const allowed = suppliedIdentifiers(practice, p);
  for (const text of texts) {
    for (const m of realDataMatches(text, p)) {
      if (!allowed.has(normalise(m.text))) return m.what;
    }
  }
  return null;
}

/** On the learner's own work (LoopPractise.bracketCheck): the line a send
 *  is stopped with, or null. A real detail outside [square brackets] first,
 *  then anything real-looking the practice does not supply, even inside
 *  brackets. The one rule and wording for the browser (useLoop) and the
 *  server (app/lib/ownWorkCheck.ts fluentSendStop). */
export function ownWorkLine(practice: object | undefined, pack: DataPack | undefined, texts: readonly string[]): string | null {
  for (const text of texts) {
    const outside = unbracketedRealData(text);
    if (outside) return ownWorkStopLine(outside);
  }
  const inside = practiceDataHit(practice, pack, texts);
  return inside ? ownWorkInsideLine(inside) : null;
}
