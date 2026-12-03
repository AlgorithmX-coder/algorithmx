/**
 * The one place a ResumePoint is written, shared by the server actions
 * (resumePoint.actions.ts) and the last-moment save route
 * (app/api/resume-point/route.ts) the browser fires as a tab closes.
 *
 * Two writes for the same unit can arrive out of order (a normal save still in
 * flight while the closing-tab save lands). Each carries the moment the
 * learner made it (`at`, ms since 1970, from their own browser), and a write
 * older than the one already stored is ignored, so the newest place always wins.
 */

import { randomUUID } from "node:crypto";
import { prisma } from "@/app/lib/prisma";
import { cleanLabel, encodeState, isResumeCourse, isResumeUnit } from "@/app/lib/resumePoint";

export async function writeResumePoint(
  userId: string,
  course: unknown,
  unit: unknown,
  state: unknown,
  label: unknown,
  at: unknown,
): Promise<boolean> {
  if (!isResumeCourse(course) || !isResumeUnit(unit)) return false;
  const json = encodeState(state);
  if (json === null) return false;
  const when = typeof at === "number" && Number.isFinite(at) && at > 0 ? Math.floor(at) : Date.now();
  const value = JSON.stringify({ __rp: 1, at: when, s: JSON.parse(json) });
  const lab = cleanLabel(label);
  // ONE statement, so the "is mine newer?" check and the write can never be
  // split by another save: ON CONFLICT locks the existing row, and the WHERE
  // skips the update when the stored place is newer. A read-then-write inside
  // a transaction is NOT enough (two saves can both read the old row, and the
  // one that commits last wins even if it is older). A row from before the
  // {__rp, at} wrapper counts as at 0, as in unwrapState.
  const n = await prisma.$executeRaw`
    INSERT INTO "ResumePoint" ("id", "userId", "course", "unit", "state", "label", "updatedAt")
    VALUES (${randomUUID()}, ${userId}, ${course}, ${unit}, ${value}::jsonb, ${lab}, NOW())
    ON CONFLICT ("userId", "course", "unit") DO UPDATE
      SET "state" = EXCLUDED."state", "label" = EXCLUDED."label", "updatedAt" = NOW()
      WHERE (CASE WHEN "ResumePoint"."state"->>'__rp' = '1' AND jsonb_typeof("ResumePoint"."state"->'at') = 'number'
                  THEN ("ResumePoint"."state"->>'at')::numeric ELSE 0 END) <= ${when}
  `;
  return n > 0;
}
