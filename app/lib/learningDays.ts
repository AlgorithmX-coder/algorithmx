import { prisma } from "@/app/lib/prisma";
import { learnerOn } from "@/app/lib/courseCompletion";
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

/** A move to a new place inside a Cyber Explorers case or a Cyber Ops module
 *  (a ResumePoint save, made on every new screen or beat) counts as learning
 *  on that course, for the learner on the account now (learnerOn: the active
 *  child profile, a school pupil's own, or "" for the account holder). A place
 *  carried over from an older save (legacy) is not learning done now, and
 *  the other courses count elsewhere (Pro on a finished topic) or not at all. */
export async function recordResumeStep(userId: string, course: unknown, legacy?: unknown): Promise<boolean> {
  if (legacy === true || (course !== "explorers" && course !== "ops")) return false;
  let learner: string;
  try {
    learner = await learnerOn(userId);
  } catch (e) {
    console.error("[learningDays] learner read failed", course, e);
    return false;
  }
  return recordLearningDay(userId, course, learner);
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
