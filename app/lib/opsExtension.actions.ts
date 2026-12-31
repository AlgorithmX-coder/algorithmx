"use server";

/* Cyber Ops Extensions: the server action behind "Finish the job".
 *
 * Records the finished extension on the signed-in account (opsExtensions.ts:
 * its own course key, never a module finish, so no reputation, rank or
 * certificate moves) and counts the week for the weekly streak, which is
 * learning done, not a reward. The learner is read from the session; nothing
 * identifying is taken from the client. Only an account holding Cyber Ops can
 * record one. */

import { auth } from "@/app/lib/auth";
import { holdsCourse } from "@/app/lib/courseHolder";
import { resolveActiveChildProfileId } from "@/app/lib/progressService";
import { recordLearningDay } from "@/app/lib/learningDays";
import { recordExtensionDone } from "@/app/lib/opsExtensions";
import { extensionFor } from "@/app/operators/range/extensions";

export type FinishExtensionResult = { ok: true } | { ok: false; reason: "unauthenticated" | "invalid" | "forbidden" | "error" };

export async function finishOpsExtension(moduleNo: number): Promise<FinishExtensionResult> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { ok: false, reason: "unauthenticated" };
  if (!Number.isInteger(moduleNo) || !extensionFor(moduleNo)) return { ok: false, reason: "invalid" };
  try {
    if (!(await holdsCourse(userId, "cyberstart"))) return { ok: false, reason: "forbidden" };
    const learner = (await resolveActiveChildProfileId(userId)) ?? "";
    await recordExtensionDone(userId, moduleNo, learner);
    await recordLearningDay(userId, "ops", learner);
    return { ok: true };
  } catch (e) {
    console.error("[ops-ext] could not record", moduleNo, e instanceof Error ? e.message : e);
    return { ok: false, reason: "error" };
  }
}
