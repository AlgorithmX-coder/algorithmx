import { prisma } from "@/app/lib/prisma";
import { resolveActiveChildProfileId } from "@/app/lib/progressService";
import { UNIT_COURSES, unitCourseFinishedOn, type UnitCourse, type UnitDone } from "@/app/lib/unitCourses";
import { deskFinishedOn } from "@/app/desk-ready/deskCourse";

/* Server-recorded completion for the courses that run in the browser and
 * so had no reliable record on the account: Cyber Explorers, Cyber Ops
 * (CourseUnitCompletion) and Desk Ready (DeskProgress). The certificates
 * for those courses (courseCertificate.ts) are issued from what these
 * functions read, and from nothing the browser says at the time.
 *
 * THE LEARNER. Explorers and Ops are taken by school pupils (their own
 * account, with a child profile on a class), by a child on a family account
 * (the account's child profile, the newest if there are several, as
 * everywhere else: resolveActiveChildProfileId), and by someone on an
 * account with no child profile at all, who learns on it directly. Every
 * finished unit is written against the account AND that learner ("" for
 * the account holder), so two children on one account never add up to one
 * finished course. Server only. */

/** The learner on this account: its active child profile's id, or "" when
 *  the account holder learns on it directly. */
export async function learnerOn(userId: string): Promise<string> {
  return (await resolveActiveChildProfileId(userId)) ?? "";
}

/** Record that this learner finished this unit. Idempotent: the first
 *  finish date stays. Never throws; false when it could not be written. */
export async function recordUnitDone(userId: string, course: UnitCourse, unit: number, learner: string): Promise<boolean> {
  if (!userId || !Number.isInteger(unit) || unit < 1 || unit > UNIT_COURSES[course].units) return false;
  try {
    await prisma.courseUnitCompletion.upsert({
      where: { userId_course_learner_unit: { userId, course, learner, unit } },
      update: {},
      create: { userId, course, learner, unit },
    });
    return true;
  } catch (err) {
    console.error("[courseCompletion] could not record", course, unit, err instanceof Error ? err.message : err);
    return false;
  }
}

/** Every unit the account's learner has finished, as the server holds it:
 *  the CourseUnitCompletion rows, and for a child profile the completed
 *  Progress rows too (written before that table existed). */
export async function unitsDoneFor(userId: string, course: UnitCourse): Promise<{ learner: string; rows: UnitDone[] }> {
  const learner = await learnerOn(userId);
  const own = await prisma.courseUnitCompletion.findMany({
    where: { userId, course, learner },
    select: { unit: true, completedAt: true },
  });
  const legacy = learner
    ? await prisma.progress.findMany({
        where: { childProfileId: learner, product: { slug: UNIT_COURSES[course].product }, completedAt: { not: null } },
        select: { week: true, completedAt: true },
      })
    : [];
  const rows: UnitDone[] = [
    ...own,
    ...legacy.filter((r): r is { week: number; completedAt: Date } => r.completedAt !== null).map((r) => ({ unit: r.week, completedAt: r.completedAt })),
  ];
  return { learner, rows };
}

/** The day the account's learner finished the whole course, and which
 *  child profile that learner is (null for the account holder); null when
 *  the server does not hold every unit. */
export async function unitCourseFinished(userId: string, course: UnitCourse): Promise<{ completedAt: Date; childProfileId: string | null } | null> {
  if (!userId) return null;
  const { learner, rows } = await unitsDoneFor(userId, course);
  const completedAt = unitCourseFinishedOn(course, rows);
  return completedAt ? { completedAt, childProfileId: learner || null } : null;
}

/** The day this account finished the whole of Desk Ready (every module and
 *  the final task), or null. */
export async function deskCourseFinished(userId: string): Promise<Date | null> {
  if (!userId) return null;
  const rows = await prisma.deskProgress.findMany({ where: { userId }, select: { itemId: true, completedAt: true } });
  return deskFinishedOn(rows);
}
