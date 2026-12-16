import { realDataStopLine } from "@/app/ai-cleared/engine/rules";
import { practisesOf, resolveTrack, type Track } from "@/app/ai-cleared/engine/types";
import { practiceDataHit } from "@/app/ai-cleared/engine/practiceData";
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
 * logged nor sent back. The rule itself is practiceDataHit
 * (app/ai-cleared/engine/practiceData.ts), shared with the browser. */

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
  const practice = block ? practisesOf(block)[args.practise ?? 0] : undefined;
  return practiceDataHit(practice, block?.dataPack, args.texts);
}

/** The line the learner sees on a 422, naming only the kind of thing. */
export const practiceStopLine = realDataStopLine;
