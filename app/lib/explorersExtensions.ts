import { prisma } from "@/app/lib/prisma";
import { extensionForCase } from "@/app/explorers/extensions";

/* Cyber Explorers Extensions on the server: which extensions a learner
 * finished.
 *
 * No table of their own. A finished extension is a CourseUnitCompletion row
 * under its OWN course key, "explorers-ext" (unit = the case number), keyed
 * on the account and the learner exactly as a closed case is (learner = the
 * active child profile, or "" for the account holder). Every reader of the
 * case rows asks for course "explorers" by name (the case board, the
 * certificate, courseFinish.ts / courseCompletion.ts) and the class report
 * reads Progress rows, so an extension can never count as a closed case,
 * add XP, move a rank or clearance, or bring the certificate closer. No
 * migration: `course` is a free string. Server only. */

export const EXPLORERS_EXT_COURSE = "explorers-ext";

/** Record that this learner finished this case's extension. Idempotent: the
 *  first finish date stays. Throws on a database failure, so the caller can
 *  say "not saved" and the client can try again. */
export async function recordExplorersExtensionDone(userId: string, caseNo: number, learner: string): Promise<void> {
  if (!userId || !extensionForCase(caseNo)) throw new Error("bad extension");
  await prisma.courseUnitCompletion.upsert({
    where: { userId_course_learner_unit: { userId, course: EXPLORERS_EXT_COURSE, learner, unit: caseNo } },
    update: {},
    create: { userId, course: EXPLORERS_EXT_COURSE, learner, unit: caseNo },
  });
}

/** The cases whose extension this learner has finished, lowest first. */
export async function explorersExtensionsDone(userId: string, learner: string): Promise<number[]> {
  if (!userId) return [];
  const rows = await prisma.courseUnitCompletion.findMany({
    where: { userId, course: EXPLORERS_EXT_COURSE, learner },
    select: { unit: true },
  });
  return [...new Set(rows.map((r) => r.unit))].sort((a, b) => a - b);
}

/** For a staff view: the extensions each pupil finished, by child profile id.
 *  The caller has already scoped the pupils to its own organisation; this
 *  only reads rows written by those pupils' own accounts for those profiles. */
export async function explorersExtensionsByPupil(pupils: readonly { childProfileId: string; userId: string }[]): Promise<Map<string, number[]>> {
  const out = new Map<string, number[]>();
  if (pupils.length === 0) return out;
  const rows = await prisma.courseUnitCompletion.findMany({
    where: { course: EXPLORERS_EXT_COURSE, userId: { in: pupils.map((p) => p.userId) }, learner: { in: pupils.map((p) => p.childProfileId) } },
    select: { userId: true, learner: true, unit: true },
    orderBy: { unit: "asc" },
  });
  const owner = new Map(pupils.map((p) => [p.childProfileId, p.userId] as const));
  for (const r of rows) {
    // A row counts only where the account and the profile belong together.
    if (owner.get(r.learner) !== r.userId) continue;
    const list = out.get(r.learner) ?? [];
    if (!list.includes(r.unit)) list.push(r.unit);
    out.set(r.learner, list);
  }
  return out;
}
