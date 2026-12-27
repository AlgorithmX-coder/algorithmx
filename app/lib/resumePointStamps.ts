import type { ResumeCourse } from "@/app/lib/resumePoint";
import { changedSince, type StampFile } from "@/app/lib/contentStamps/stamps";
import explorersStamps from "@/app/lib/contentStamps/cyber-explorers.json";
import opsStamps from "@/app/lib/contentStamps/cyber-ops.json";
import proStamps from "@/app/lib/contentStamps/cyber-pro.json";
import clearedStamps from "@/app/lib/contentStamps/ai-cleared.json";
import fluentStamps from "@/app/lib/contentStamps/ai-fluent.json";
import awarenessStamps from "@/app/lib/contentStamps/cyber-awareness.json";

/* Content stamps (app/lib/contentStamps) for every course that saves its
 * place through ResumePoint, keyed by the same unit as the save. Server
 * only: getResumePoint, listResumePoints and the Ops portfolio read it.
 *
 * A ResumePoint row is written on every move, so its updatedAt is when the
 * place was saved. When the unit's content changed after that, the place
 * may point at a screen that has moved: the save is treated as none, and
 * the learner starts the unit from the top. Finished topics, cases and
 * modules are kept elsewhere (Progress, ProProgress, the desk list) and
 * are never touched by this.
 *
 * Any bulk write to the saved-place rows (ResumePoint, OpsResume, the desk2
 * places) moves their saved time and silently cancels a restart still due. */

const STAMPS: Record<ResumeCourse, StampFile> = {
  explorers: explorersStamps as StampFile,
  ops: opsStamps as StampFile,
  pro: proStamps as StampFile,
  "ai-cleared": clearedStamps as StampFile,
  "ai-fluent": fluentStamps as StampFile,
  "cyber-awareness": awarenessStamps as StampFile,
  /* The Heroes week extensions carry their own content fingerprint inside the
   * saved state (app/lesson/[week]/extension/ExtensionPlayer.tsx) and start
   * again from the top when it no longer matches, so they need no stamp file. */
  "heroes-ext": {} as StampFile,
};

export function resumePlaceChangedSince(course: ResumeCourse, unit: string, savedAt: Date | null | undefined): boolean {
  return changedSince(STAMPS[course]?.[unit], savedAt);
}
