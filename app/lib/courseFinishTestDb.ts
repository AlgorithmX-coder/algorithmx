/**
 * Test helper: an in-memory stand-in for prisma.courseUnitCompletion, enough
 * for the calls courseFinish.ts makes. Used by the Explorers and Ops save
 * tests.
 */

type Row = { userId: string; course: string; learner: string; unit: number; xp: number; detail: unknown; completedAt: Date };
type KeyFields = { userId: string; course: string; learner: string; unit: number };
type Key = { userId_course_learner_unit: KeyFields };

export function memoryCourseFinish() {
  const rows: Row[] = [];
  const find = (k: KeyFields) =>
    rows.find((r) => r.userId === k.userId && r.course === k.course && r.learner === k.learner && r.unit === k.unit);
  return {
    rows,
    findUnique: async ({ where }: { where: Key }) => find(where.userId_course_learner_unit) ?? null,
    upsert: async ({ where, create, update }: { where: Key; create: Omit<Row, "completedAt" | "detail"> & { detail?: unknown }; update: Partial<Row> }) => {
      const hit = find(where.userId_course_learner_unit);
      if (hit) Object.assign(hit, update);
      else rows.push({ detail: null, ...create, completedAt: new Date(Date.UTC(2026, 11, 5, 10, rows.length)) });
      return find(where.userId_course_learner_unit);
    },
    findMany: async ({ where }: { where: { userId: string; course: string; learner: string } }) =>
      rows
        .filter((r) => r.userId === where.userId && r.course === where.course && r.learner === where.learner)
        .sort((a, b) => a.unit - b.unit),
  };
}
