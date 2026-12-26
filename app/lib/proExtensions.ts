import { prisma } from "@/app/lib/prisma";
import { PRO_EXT_COURSE, extensionFor } from "@/app/pro/extensions";

/* Server-side record of the Cyber Pro module Extensions a learner has
 * finished. One CourseUnitCompletion row per finished extension, under its
 * own course key ("pro-ext"), unit = the module number, learner "" (Cyber Pro
 * is learnt on the adult's own account).
 *
 * Deliberately NOT ProProgress: the course home's readiness is the number of
 * finished topics out of 106, and the certificate needs every topic id. An
 * extension written there would move both. Every other reader of
 * CourseUnitCompletion filters on its own course ("explorers", "ops"), so
 * these rows are invisible to them. No migration: `course` is a free string.
 * Nothing here throws, so the course itself never breaks. */

/** Record that this user finished the extension for this module. Idempotent:
 *  the first finish date stays. False when the module has no extension or the
 *  row could not be written. */
export async function recordExtensionDone(userId: string, moduleN: number): Promise<boolean> {
  if (!userId || !Number.isInteger(moduleN) || !extensionFor(moduleN)) return false;
  try {
    await prisma.courseUnitCompletion.upsert({
      where: { userId_course_learner_unit: { userId, course: PRO_EXT_COURSE, learner: "", unit: moduleN } },
      update: {},
      create: { userId, course: PRO_EXT_COURSE, learner: "", unit: moduleN },
    });
    return true;
  } catch (err) {
    console.error("[proExtensions] could not record", moduleN, err instanceof Error ? err.message : err);
    return false;
  }
}

/** The module numbers whose extension this user has finished, lowest first,
 *  or null when they could not be read (not the same as none). */
export async function readExtensionsDone(userId: string): Promise<number[] | null> {
  if (!userId) return [];
  try {
    const rows = await prisma.courseUnitCompletion.findMany({
      where: { userId, course: PRO_EXT_COURSE },
      select: { unit: true },
    });
    return [...new Set(rows.map((r) => r.unit))].sort((a, b) => a - b);
  } catch (err) {
    console.error("[proExtensions] read failed", err instanceof Error ? err.message : err);
    return null;
  }
}

/** For a staff progress view: each user's finished extensions, lowest module
 *  first. The caller has already scoped `userIds` to its own organisation. */
export async function extensionsDoneByUser(userIds: readonly string[]): Promise<Map<string, number[]>> {
  const out = new Map<string, number[]>();
  if (userIds.length === 0) return out;
  const rows = await prisma.courseUnitCompletion.findMany({
    where: { userId: { in: [...userIds] }, course: PRO_EXT_COURSE },
    select: { userId: true, unit: true },
  });
  for (const r of rows) {
    const got = out.get(r.userId) ?? [];
    if (!got.includes(r.unit)) got.push(r.unit);
    out.set(r.userId, got);
  }
  for (const list of out.values()) list.sort((a, b) => a - b);
  return out;
}
