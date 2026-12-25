import { prisma } from "@/app/lib/prisma";
import { cleanSavedList, decideSave, SAVED_TOPIC_CAP } from "@/app/pro/learn/savedTopics";

/* The Cyber Pro topics a learner saved to come back to. Server only.
 *
 * One ProSavedTopic row per account per topic, newest first. The rules (which
 * ids are real topics, the cap) live in app/pro/learn/savedTopics.ts so the
 * browser applies the same ones. Nothing here throws: a read that fails gives
 * null (the page then shows no saved list rather than a wrong one), and a
 * write that fails says so, so the browser can put the star back. */

/** The account's saved topic ids, newest first, or null when they could not be read. */
export async function readSavedTopics(userId: string): Promise<string[] | null> {
  if (!userId) return null;
  try {
    const rows = await prisma.proSavedTopic.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: { topicId: true },
      take: SAVED_TOPIC_CAP * 2,
    });
    return cleanSavedList(rows.map((r) => r.topicId));
  } catch (e) {
    console.error("[proSavedTopics] read failed", e instanceof Error ? e.message : e);
    return null;
  }
}

export type SetSavedResult =
  | { ok: true; saved: string[] }
  | { ok: false; reason: "invalid" | "full" | "error" };

/** Save or remove one topic for this account. Idempotent. */
export async function setTopicSaved(userId: string, topicId: unknown, save: boolean): Promise<SetSavedResult> {
  if (!userId) return { ok: false, reason: "error" };
  try {
    return await prisma.$transaction(async (tx) => {
      const rows = await tx.proSavedTopic.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, select: { topicId: true } });
      const current = cleanSavedList(rows.map((r) => r.topicId));
      const d = decideSave(current, topicId, save);
      if (!d.ok) return d;
      if (d.changed && save) {
        await tx.proSavedTopic.createMany({ data: [{ userId, topicId: topicId as string }], skipDuplicates: true });
      } else if (d.changed) {
        await tx.proSavedTopic.deleteMany({ where: { userId, topicId: topicId as string } });
      }
      return { ok: true as const, saved: d.next };
    });
  } catch (e) {
    console.error("[proSavedTopics] write failed", e instanceof Error ? e.message : e);
    return { ok: false, reason: "error" };
  }
}
