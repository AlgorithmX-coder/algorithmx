import type { CourseSlug } from "@/app/ai-cleared/engine/courses";
import { resumeUnit } from "@/app/corporate-v2/player/resume";
import { changedSince, type StampFile } from "@/app/lib/contentStamps/stamps";
import clearedStamps from "@/app/lib/contentStamps/ai-cleared.json";
import fluentStamps from "@/app/lib/contentStamps/ai-fluent.json";
import awarenessStamps from "@/app/lib/contentStamps/cyber-awareness.json";

/* The workplace courses' content stamps (app/lib/contentStamps): when each
 * module's manifest last changed. Read by the live module page only. */
const STAMPS: Record<CourseSlug, StampFile> = {
  "ai-cleared": clearedStamps as StampFile,
  "ai-fluent": fluentStamps as StampFile,
  "cyber-awareness": awarenessStamps as StampFile,
};

/* True when the module changed after the learner's place in it was last
 * saved (their ModuleProgress row's updatedAt, written on every screen):
 * they start the module again from its first screen. The row itself, its
 * completion, best scores and verdicts, is left exactly as it is; the
 * first screen they see saves a fresh place over the old one.
 * Any bulk write to ModuleProgress (a backfill, a migration touching every
 * row) bumps updatedAt and silently cancels a restart still due for those rows. */
export function moduleChangedSince(course: CourseSlug, n: number, savedAt: Date | null | undefined): boolean {
  return changedSince(STAMPS[course]?.[resumeUnit(n)], savedAt);
}
