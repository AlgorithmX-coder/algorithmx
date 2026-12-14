/**
 * The one place a ResumePoint is written, shared by the server actions
 * (resumePoint.actions.ts) and the last-moment save route
 * (app/api/resume-point/route.ts) the browser fires as a tab closes.
 *
 * Which save wins is incomingWins in resumePoint.ts: saves from one open page
 * (`sid`) keep that page's own order (`at`), so a late in-flight save never
 * overwrites the closing-tab save made after it; a save from another page or
 * device wins on arrival, so the server's order decides between devices and
 * no device's clock can hold back a newer place.
 */

import { randomUUID } from "node:crypto";
import { prisma } from "@/app/lib/prisma";
import { cleanLabel, cleanSid, encodeState, isResumeCourse, isResumeUnit } from "@/app/lib/resumePoint";

/** True when stored (or superseded by a newer save already stored); false for
 *  a save that cannot be stored (bad course, unit or state). Throws when the
 *  database fails, so the caller can report it and the client retries. */
export async function writeResumePoint(
  userId: string,
  course: unknown,
  unit: unknown,
  state: unknown,
  label: unknown,
  at: unknown,
  sid?: unknown,
): Promise<boolean> {
  if (!isResumeCourse(course) || !isResumeUnit(unit)) return false;
  const json = encodeState(state);
  if (json === null) return false;
  const when = typeof at === "number" && Number.isFinite(at) && at > 0 ? Math.floor(at) : Date.now();
  const page = cleanSid(sid);
  const value = JSON.stringify({ __rp: 1, at: when, ...(page ? { sid: page } : {}), s: JSON.parse(json) });
  const lab = cleanLabel(label);
  // ONE statement, so the "does mine win?" check and the write can never be
  // split by another save: ON CONFLICT locks the existing row, and the WHERE
  // skips the update when the stored place wins (incomingWins, mirrored). A
  // read-then-write inside a transaction is NOT enough (two saves can both
  // read the old row, and the one that commits last wins even if it should
  // not). A row from before the {__rp, at} wrapper counts as at 0, and one
  // from before `sid` as from no page, as in storedStamp.
  await prisma.$executeRaw`
    INSERT INTO "ResumePoint" ("id", "userId", "course", "unit", "state", "label", "updatedAt")
    VALUES (${randomUUID()}, ${userId}, ${course}, ${unit}, ${value}::jsonb, ${lab}, NOW())
    ON CONFLICT ("userId", "course", "unit") DO UPDATE
      SET "state" = EXCLUDED."state", "label" = EXCLUDED."label", "updatedAt" = NOW()
      WHERE (${page}::text IS NOT NULL
             AND (CASE WHEN "ResumePoint"."state"->>'__rp' = '1' THEN "ResumePoint"."state"->>'sid' END) IS DISTINCT FROM ${page}::text)
         OR (CASE WHEN "ResumePoint"."state"->>'__rp' = '1' AND jsonb_typeof("ResumePoint"."state"->'at') = 'number'
                  THEN ("ResumePoint"."state"->>'at')::numeric ELSE 0 END) <= ${when}
  `;
  // Zero rows means a newer save was already stored: this one is not needed,
  // which is a success for the sender, not something to try again.
  return true;
}
