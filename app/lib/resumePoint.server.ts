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

import type { Prisma } from "@prisma/client";
import { prisma } from "@/app/lib/prisma";
import { cleanLabel, encodeState, isResumeCourse, isResumeUnit, unwrapState } from "@/app/lib/resumePoint";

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
  const value = { __rp: 1, at: when, s: JSON.parse(json) } as Prisma.InputJsonValue;
  const lab = cleanLabel(label);
  const key = { userId_course_unit: { userId, course, unit } };
  return prisma.$transaction(async (tx) => {
    const cur = await tx.resumePoint.findUnique({ where: key, select: { state: true } });
    if (cur && unwrapState(cur.state).at > when) return false; // a newer place is already saved
    await tx.resumePoint.upsert({
      where: key,
      create: { userId, course, unit, state: value, label: lab },
      update: { state: value, label: lab },
    });
    return true;
  });
}
