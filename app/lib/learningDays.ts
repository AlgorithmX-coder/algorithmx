import { prisma } from "@/app/lib/prisma";
import { dateToDayKey, dayKeyToDate, ukDayKey, weeklyStreak, type WeeklyStreak } from "@/app/lib/weeklyStreak";

/* The days each learner did some learning, for the weekly streak. Server only.
 *
 * One LearningDay row per learner per course per UK day, written where a
 * course already saves a finished step. `learner` is the child profile the
 * step was done by, or "" when the account holder learns on the account
 * directly: the same key CourseUnitCompletion uses, so two children on one
 * account never share a streak.
 *
 * Nothing here throws: a streak is a nicety and must never stop a save or a
 * page. A failed write is logged and the day is simply not counted. */

export const STREAK_COURSES = ["heroes", "explorers", "ops", "pro"] as const;
export type StreakCourse = (typeof STREAK_COURSES)[number];

/** Count today (in the UK) as a learning day for this learner. Idempotent. */
export async function recordLearningDay(userId: string, course: StreakCourse, learner = "", at: Date = new Date()): Promise<boolean> {
  if (!userId || !STREAK_COURSES.includes(course)) return false;
  try {
    await prisma.learningDay.createMany({
      data: [{ userId, course, learner, day: dayKeyToDate(ukDayKey(at)) }],
      skipDuplicates: true,
    });
    return true;
  } catch (e) {
    console.error("[learningDays] record failed", course, e);
    return false;
  }
}

/** This learner's weekly streak on one course, or null when it could not be
 *  read (the page then shows no streak rather than a wrong one). */
export async function readWeeklyStreak(userId: string, course: StreakCourse, learner = "", now: Date = new Date()): Promise<WeeklyStreak | null> {
  try {
    const rows = await prisma.learningDay.findMany({
      where: { userId, course, learner },
      select: { day: true },
    });
    return weeklyStreak(rows.map((r) => dateToDayKey(r.day)), now);
  } catch (e) {
    console.error("[learningDays] read failed", course, e);
    return null;
  }
}
