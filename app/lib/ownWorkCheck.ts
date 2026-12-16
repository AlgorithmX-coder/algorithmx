import { unbracketedRealData } from "@/app/ai-cleared/engine/rules";
import { practisesOf, resolveTrack, type Track } from "@/app/ai-cleared/engine/types";
import { manifestFor } from "@/app/lib/courseModules";

/* AI Fluent practice on the learner's own work (LoopPractise.bracketCheck,
 * the library's last module): real details belong in [square brackets].
 * Run on the server after the practice data check (practiceDataCheck.ts),
 * on every turn the learner typed, by both AI Fluent routes, before any
 * model call. The practice is found from the server's own manifest, never
 * from the request. A practice without bracketCheck is not affected. */

export function ownWorkCheck(args: { module: number; track: Track; practise?: number; texts: string[] }): string | null {
  const manifest = manifestFor("ai-fluent", args.module);
  if (!manifest) return null;
  const practice = practisesOf(resolveTrack(manifest, args.track).block)[args.practise ?? 0];
  if (practice?.kind !== "loop" || !practice.bracketCheck) return null;
  for (const text of args.texts) {
    const what = unbracketedRealData(text);
    if (what) return what;
  }
  return null;
}

/** The line the learner sees on a 422, naming only the kind of thing. */
export function ownWorkStopLine(what: string): string {
  return `That looks like ${what}. Put real details in square brackets, like [client email], and send it again.`;
}
