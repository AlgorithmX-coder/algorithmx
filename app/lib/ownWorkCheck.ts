import { ownWorkInsideLine, ownWorkStopLine, unbracketedRealData } from "@/app/ai-cleared/engine/rules";
import { ownWorkLine } from "@/app/ai-cleared/engine/practiceData";
import { practisesOf, resolveTrack, type LoopPractise, type TrackBlock, type Track } from "@/app/ai-cleared/engine/types";
import { manifestFor } from "@/app/lib/courseModules";
import { practiceDataCheck, practiceStopLine } from "@/app/lib/practiceDataCheck";

/* AI Fluent practice on the learner's own work (LoopPractise.bracketCheck,
 * the library's last module): real details belong in [square brackets].
 * The practice is found from the server's own manifest, never from the
 * request. A practice without bracketCheck is not affected. */

type SendArgs = { module: number; track: Track; practise?: number; texts: string[] };

function ownWorkPractice(args: SendArgs): { practice: LoopPractise; block: TrackBlock } | null {
  const manifest = manifestFor("ai-fluent", args.module);
  if (!manifest) return null;
  const { block } = resolveTrack(manifest, args.track);
  const practice = practisesOf(block)[args.practise ?? 0];
  return practice?.kind === "loop" && practice.bracketCheck ? { practice, block } : null;
}

/** On an own-work practice, what the first real detail outside [square
 *  brackets] looks like ("a phone number"); else null. */
export function ownWorkCheck(args: SendArgs): string | null {
  if (!ownWorkPractice(args)) return null;
  for (const text of args.texts) {
    const what = unbracketedRealData(text);
    if (what) return what;
  }
  return null;
}

/** The line a send in an AI Fluent practice is stopped with (422), or null
 *  to let it through. Both AI Fluent routes run it on every turn the
 *  learner typed, before any model call. On the learner's own work, the
 *  browser's own rule and wording (ownWorkLine): brackets first, then
 *  anything real-looking even inside them. Any other practice: the
 *  practice data check. */
export function fluentSendStop(args: SendArgs): string | null {
  const own = ownWorkPractice(args);
  if (own) return ownWorkLine(own.practice, own.block.dataPack, args.texts);
  const real = practiceDataCheck({ course: "ai-fluent", ...args });
  return real ? practiceStopLine(real) : null;
}

export { ownWorkInsideLine, ownWorkStopLine };
