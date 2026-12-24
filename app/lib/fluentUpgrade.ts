import type { Prisma } from "@prisma/client";
import { prisma } from "@/app/lib/prisma";
import { FLUENT_LIBRARY_FOR_NEW_ENROLMENTS } from "@/app/ai-fluent/library/switch";
const AI_FLUENT_SLUG = "ai-fluent";

/* An AI Fluent enrolment made on edition 1 (the nine modules) that the
 * learner never began moves to edition 2 (the module library) the first
 * time they open AI Fluent, once the library is on for new enrolments.
 * A learner who has begun, in any way, stays on the nine modules and keeps
 * everything.
 *
 * "Never began" means none of: module progress, a sandbox attempt, a
 * certificate, a completion or final score, a playbook entry, a note, or a
 * saved resume point on AI Fluent. The move is one guarded UPDATE on the
 * server: the database checks every one of these in the same statement,
 * so it cannot touch a row with any progress, and a row already moved
 * (edition 2) is never matched again. No script, no bulk change: one
 * learner's own row, when they open the course.
 *
 * Since 2026-12-24 no edition 1 rows remain: the unfinished moved to
 * edition 2 and the finished or certified to edition 3 (the library, with
 * the earlier course's certificate) by data migration (switch.ts). This
 * stays as the guard for any edition 1 row that might still appear; it
 * only ever matches edition 1, so it never touches 2 or 3. */

export type FluentStartState = {
  edition: number | null | undefined;
  completedAt: Date | null;
  finalScore: number | null;
  modules: number;
  attempts: number;
  certificate: boolean;
  playbook: number;
  notes: number;
  resumePoints: number;
};

/* The same rule as the guard below, for a page that only shows (the Cyber
 * Secured home): whether this row would move on the learner's next visit. */
export function untouchedEditionOne(s: FluentStartState, on: boolean = FLUENT_LIBRARY_FOR_NEW_ENROLMENTS): boolean {
  if (!on) return false;
  if ((s.edition ?? 1) !== 1) return false;
  return !s.completedAt && s.finalScore == null && s.modules === 0 && s.attempts === 0 && !s.certificate && s.playbook === 0 && s.notes === 0 && s.resumePoints === 0;
}

/* The guard: this row, still edition 1, on AI Fluent, with nothing begun. */
export function upgradeGuard(enrolmentId: string): Prisma.EnrolmentWhereInput {
  return {
    id: enrolmentId,
    edition: 1,
    product: { slug: AI_FLUENT_SLUG },
    completedAt: null,
    finalScore: null,
    modules: { none: {} },
    attempts: { none: {} },
    certificate: { is: null },
    playbook: { none: {} },
    notes: { none: {} },
    user: { resumePoints: { none: { course: AI_FLUENT_SLUG } } },
  };
}

/* Move the learner's row to edition 2 if it qualifies. True when it moved
 * just now. `loaded`: what the page already read, to skip the query for a
 * learner plainly under way (the database guard still decides). */
export async function upgradeUntouchedFluent(enrolmentId: string, loaded?: { completedAt?: Date | null; modules?: readonly unknown[] }, on: boolean = FLUENT_LIBRARY_FOR_NEW_ENROLMENTS): Promise<boolean> {
  if (!on) return false;
  if (loaded && (loaded.completedAt || (loaded.modules?.length ?? 0) > 0)) return false;
  const r = await prisma.enrolment.updateMany({ where: upgradeGuard(enrolmentId), data: { edition: 2 } });
  return r.count === 1;
}
