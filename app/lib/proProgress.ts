import { createHash } from "node:crypto";
import { prisma } from "@/app/lib/prisma";

/* Server-side progress for the Cyber Pro course: the topics each learner has
 * finished. The client (WeekPlayer, through topicDoneSync.ts) keeps every
 * finished topic in a small queue in the browser until this has confirmed it,
 * so a failure here is reported (null / false), never hidden: the client
 * then tries again. Nothing here throws, so the course itself never breaks. */

/** The topic ids this user has completed, across the whole Pro course, or
 *  null when they could not be read (not the same as none). */
export async function getDoneTopics(userId: string): Promise<string[] | null> {
  if (!userId) return [];
  try {
    const rows = await prisma.proProgress.findMany({
      where: { userId },
      select: { topicId: true },
    });
    return rows.map((r) => r.topicId);
  } catch (e) {
    console.error("[proProgress] read failed", e);
    return null;
  }
}

/** Mark one or more topics in a module complete for this user. Idempotent:
 *  sending the same topic again changes nothing, so the client can safely
 *  retry. False when the database could not be written. */
export async function markTopicsDone(
  userId: string,
  moduleId: string,
  topicIds: string[],
): Promise<boolean> {
  if (!userId || !moduleId || topicIds.length === 0) return false;
  try {
    await prisma.$transaction(
      [...new Set(topicIds)].map((topicId) =>
        prisma.proProgress.upsert({
          where: { userId_topicId: { userId, topicId } },
          // Deliberate no-op on an existing row: preserves the original
          // completedAt, so a replay never resets the timestamp.
          update: {},
          create: { userId, moduleId, topicId },
        }),
      ),
    );
    return true;
  } catch (e) {
    console.error("[proProgress] save failed", e);
    return false;
  }
}

/** Clear this user's progress for one module (its "start over"). */
export async function resetModuleProgress(
  userId: string,
  moduleId: string,
): Promise<boolean> {
  if (!userId || !moduleId) return false;
  try {
    await prisma.proProgress.deleteMany({ where: { userId, moduleId } });
    return true;
  } catch {
    return false;
  }
}

/** A stable, opaque tag for the signed-in account (not its id), so the
 *  browser's queue of finished topics on a shared computer is only ever sent
 *  for the account that finished them. */
export function proAccountTag(userId: string): string {
  return createHash("sha256").update(`pro:${userId}`).digest("hex").slice(0, 16);
}
