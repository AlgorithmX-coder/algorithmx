"use server";

/* Cyber Heroes week extensions: the server action behind the Power-Up finish.
 *
 * Records the finished extension on the signed-in account (heroesExtensions.ts:
 * its own course key, so no star, badge, sticker, unlock or progress number
 * moves) and counts the week for the weekly streak, which is learning done,
 * not a reward. The learner is read from the session; nothing identifying is
 * taken from the client. Only an account holding Cyber Heroes can record one. */

import { auth } from "@/app/lib/auth";
import { holdsCourse } from "@/app/lib/courseHolder";
import { resolveActiveChildProfileId } from "@/app/lib/progressService";
import { recordLearningDay } from "@/app/lib/learningDays";
import { recordHeroesExtensionDone } from "@/app/lib/heroesExtensions";
import { extensionFor } from "@/app/lesson/extensions";

export type FinishHeroesExtensionResult =
  | { ok: true }
  | { ok: false; reason: "unauthenticated" | "invalid" | "forbidden" | "error" };

export async function finishHeroesExtension(week: number): Promise<FinishHeroesExtensionResult> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { ok: false, reason: "unauthenticated" };
  if (!Number.isInteger(week) || !extensionFor(week)) return { ok: false, reason: "invalid" };
  try {
    if (!(await holdsCourse(userId, "cyber-heroes"))) return { ok: false, reason: "forbidden" };
    const learner = (await resolveActiveChildProfileId(userId)) ?? "";
    await recordHeroesExtensionDone(userId, week, learner);
    await recordLearningDay(userId, "heroes", learner);
    return { ok: true };
  } catch (e) {
    console.error("[heroes-ext] could not record", week, e instanceof Error ? e.message : e);
    return { ok: false, reason: "error" };
  }
}
