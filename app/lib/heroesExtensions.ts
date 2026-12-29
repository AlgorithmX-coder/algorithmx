import { prisma } from "@/app/lib/prisma";
import { learnerOn } from "@/app/lib/courseCompletion";
import { extensionFor, extensionResumeUnit } from "@/app/lesson/extensions";

/* Cyber Heroes week extensions ("Power-Ups") on the server: which ones a
 * child finished.
 *
 * No table of their own, and no migration. A finished extension is a
 * CourseUnitCompletion row under its OWN course key, "heroes-ext" (unit = the
 * week number), keyed on the account and the learner (the active child
 * profile, or "" when there is none). Heroes stars, badges, stickers, unlocks
 * and the progress numbers all come from the Progress table and the local
 * progression store, and every CourseUnitCompletion reader asks for its own
 * course by name, so an extension can never count towards any of them. It
 * only ever says "Week N extension done". Server only. */

export const HEROES_EXT_COURSE = "heroes-ext";

/** Record that this learner finished this week's extension. Idempotent: the
 *  first finish date stays. Throws on a database failure, so the caller can
 *  say "not saved" and the client can try again. */
export async function recordHeroesExtensionDone(userId: string, week: number, learner: string): Promise<void> {
  if (!userId || !Number.isInteger(week) || !extensionFor(week)) throw new Error("bad extension");
  await prisma.courseUnitCompletion.upsert({
    where: { userId_course_learner_unit: { userId, course: HEROES_EXT_COURSE, learner, unit: week } },
    update: {},
    create: { userId, course: HEROES_EXT_COURSE, learner, unit: week },
  });
}

/** The weeks whose extension this account's active child has finished.
 *  `learnerId`: the child profile, when the caller has already resolved it. */
export async function heroesExtensionsDoneFor(userId: string, learnerId?: string): Promise<Set<number>> {
  if (!userId) return new Set();
  const learner = learnerId ?? (await learnerOn(userId));
  const rows = await prisma.courseUnitCompletion.findMany({
    where: { userId, course: HEROES_EXT_COURSE, learner },
    select: { unit: true },
  });
  return new Set(rows.map((r) => r.unit));
}

/** Whether the account's active child has finished this week (its Progress
 *  row is complete). An extension opens only after its week, for every
 *  account with Cyber Heroes, old and new alike. Read only. */
export async function heroesWeekFinished(userId: string, week: number): Promise<boolean> {
  if (!userId || !Number.isInteger(week)) return false;
  const learner = await learnerOn(userId);
  if (!learner) return false;
  const row = await prisma.progress.findFirst({
    where: { childProfileId: learner, week, completedAt: { not: null }, product: { slug: "cyber-heroes" } },
    select: { id: true },
  });
  return row !== null;
}

/** For a staff view: the extensions each pupil finished, by child profile id.
 *  The caller has already scoped the pupils to its own organisation; this
 *  only reads rows written by those pupils' own accounts for those profiles. */
export async function heroesExtensionsDoneByPupil(
  pupils: readonly { childProfileId: string; userId: string }[],
): Promise<Map<string, { unit: number; completedAt: Date }[]>> {
  const out = new Map<string, { unit: number; completedAt: Date }[]>();
  if (pupils.length === 0) return out;
  const rows = await prisma.courseUnitCompletion.findMany({
    where: {
      course: HEROES_EXT_COURSE,
      userId: { in: pupils.map((p) => p.userId) },
      learner: { in: pupils.map((p) => p.childProfileId) },
    },
    select: { userId: true, learner: true, unit: true, completedAt: true },
    orderBy: { unit: "asc" },
  });
  const owner = new Map(pupils.map((p) => [p.childProfileId, p.userId] as const));
  for (const r of rows) {
    // A row counts only where the account and the profile belong together.
    if (owner.get(r.learner) !== r.userId) continue;
    const list = out.get(r.learner) ?? [];
    list.push({ unit: r.unit, completedAt: r.completedAt });
    out.set(r.learner, list);
  }
  return out;
}

/** When this learner first finished this week's extension (null if never),
 *  and when the account's saved place in it was last written (null if none).
 *  Read only; the page uses the pair to tell a place left over from the
 *  finished play from a replay left part-way. */
export async function heroesExtensionFinishAndSave(userId: string, week: number): Promise<{ finishedAt: Date | null; savedAt: Date | null }> {
  if (!userId || !Number.isInteger(week)) return { finishedAt: null, savedAt: null };
  const learner = await learnerOn(userId);
  const [done, saved] = await Promise.all([
    prisma.courseUnitCompletion.findUnique({
      where: { userId_course_learner_unit: { userId, course: HEROES_EXT_COURSE, learner, unit: week } },
      select: { completedAt: true },
    }),
    prisma.resumePoint.findUnique({
      where: { userId_course_unit: { userId, course: HEROES_EXT_COURSE, unit: extensionResumeUnit(week) } },
      select: { updatedAt: true },
    }),
  ]);
  return { finishedAt: done?.completedAt ?? null, savedAt: saved?.updatedAt ?? null };
}
