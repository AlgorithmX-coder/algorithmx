import { realDataMatches } from "@/app/ai-cleared/engine/rules";
import { practisesOf, resolveTrack, type DataPack, type Track } from "@/app/ai-cleared/engine/types";
import type { CourseSlug } from "@/app/ai-cleared/engine/courses";
import { manifestFor } from "@/app/lib/courseModules";

/* The practice data check, run on the server on every send before any
 * model call, with the same patterns the browser uses (realDataCheck in
 * app/ai-cleared/engine/rules.ts).
 *
 * What is checked: only text the learner typed. In a reply that is the new
 * prompt and every earlier "user" turn in the history; in a grade it is
 * every turn. The tool's replies (history "assistant" items, `replies`) are
 * never checked: the learner did not write them, and a made-up number in a
 * reply would otherwise stop an honest learner on their next send.
 *
 * What is allowed: identifiers the practice itself supplies, decided from
 * the server's own manifest and never from anything the client sends:
 * anything the practice's data pack covers, the pack's facts, and any
 * identifier that appears in the practice (its material, starter, example
 * prompts and hints). A module with no data pack is still checked.
 *
 * On a hit the caller answers 422 with practiceStopLine() and nothing else:
 * no model call, no allowance spent, and the learner's text is neither
 * logged nor sent back. */

const NO_PACK: DataPack = { facts: "", entities: [] };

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
 *  ("an email address"), or null when every text is clear. */
export function practiceDataCheck(args: {
  course: CourseSlug;
  module: number;
  track: Track;
  practise?: number;
  /* Only text the learner typed. */
  texts: string[];
}): string | null {
  const manifest = manifestFor(args.course, args.module);
  const block = manifest ? resolveTrack(manifest, args.track).block : undefined;
  const pack = block?.dataPack ?? NO_PACK;
  const practice = block ? practisesOf(block)[args.practise ?? 0] : undefined;
  const allowed = suppliedIdentifiers(practice, pack);
  for (const text of args.texts) {
    for (const m of realDataMatches(text, pack)) {
      if (!allowed.has(normalise(m.text))) return m.what;
    }
  }
  return null;
}

/** The line the learner sees on a 422, naming only the kind of thing. */
export function practiceStopLine(what: string): string {
  const noun = what.replace(/^(a|an) /, "");
  return `That looks like a real ${noun}. Swap it for a made-up one and send it again.`;
}
