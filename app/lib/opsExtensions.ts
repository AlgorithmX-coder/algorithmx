import { prisma } from "@/app/lib/prisma";
import { learnerOn } from "@/app/lib/courseCompletion";
import { extensionFor } from "@/app/operators/range/extensions";

/* Cyber Ops Extensions on the server: which extensions a learner finished.
 *
 * No table of their own. A finished extension is a CourseUnitCompletion row
 * under its OWN course key, "ops-ext" (unit = the module number), keyed on
 * the account and the learner exactly as a finished module is (learner = the
 * active child profile, or "" for the account holder). Every reader of the
 * module rows asks for course "ops" by name (the certificate, the portfolio,
 * reputation and rank, courseFinish.ts / courseCompletion.ts), so an
 * extension can never count as a module, add reputation, move a rank or
 * bring a certificate closer. Server only. */

export const OPS_EXT_COURSE = "ops-ext";

/** Record that this learner finished this module's extension. Idempotent:
 *  the first finish date stays. Throws on a database failure, so the caller
 *  can say "not saved" and the client can try again. */
export async function recordExtensionDone(userId: string, moduleNo: number, learner: string): Promise<void> {
  if (!userId || !extensionFor(moduleNo)) throw new Error("bad extension");
  await prisma.courseUnitCompletion.upsert({
    where: { userId_course_learner_unit: { userId, course: OPS_EXT_COURSE, learner, unit: moduleNo } },
    update: {},
    create: { userId, course: OPS_EXT_COURSE, learner, unit: moduleNo },
  });
}

/** The modules whose extension this account's learner has finished. */
export async function extensionsDoneFor(userId: string): Promise<Set<number>> {
  if (!userId) return new Set();
  const learner = await learnerOn(userId);
  const rows = await prisma.courseUnitCompletion.findMany({
    where: { userId, course: OPS_EXT_COURSE, learner },
    select: { unit: true },
  });
  return new Set(rows.map((r) => r.unit));
}

/** For a staff view: the extensions each pupil finished, by child profile id.
 *  The caller has already scoped the pupils to its own organisation; this
 *  only reads rows written by those pupils' own accounts for those profiles. */
export async function extensionsDoneByPupil(pupils: readonly { childProfileId: string; userId: string }[]): Promise<Map<string, { unit: number; completedAt: Date }[]>> {
  const out = new Map<string, { unit: number; completedAt: Date }[]>();
  if (pupils.length === 0) return out;
  const rows = await prisma.courseUnitCompletion.findMany({
    where: { course: OPS_EXT_COURSE, userId: { in: pupils.map((p) => p.userId) }, learner: { in: pupils.map((p) => p.childProfileId) } },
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
