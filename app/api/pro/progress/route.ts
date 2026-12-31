import { NextRequest } from "next/server";
import { z } from "zod";
import { auth } from "@/app/lib/auth";
import { holdsCourse } from "@/app/lib/courseHolder";
import { getDoneTopics, markTopicsDone, proAccountTag, resetModuleProgress } from "@/app/lib/proProgress";
import { recordLearningDay } from "@/app/lib/learningDays";

/* Cyber Pro course progress: the topics each learner has finished, on their
 * account (the module they are part-way through is in ResumePoint).
 *
 *   GET    -> { done: string[], account }  the user's completed topic ids
 *             (empty when not signed in, so the client simply uses local
 *             progress). 500 when they could not be read: not the same as none.
 *   POST   { moduleId, topicIds } -> { ok, account }  mark topics complete.
 *             Idempotent: a repeat changes nothing, so the client retries
 *             freely. 500 when it could not be saved, so the client tries again.
 *   DELETE { moduleId }           clear a module's progress ("start over").
 *
 * Saving and clearing are for an account that holds Cyber Pro (403 without it,
 * which the client does not repeat); reading your own record needs only a
 * sign-in.
 *
 * `account` is an opaque tag for the signed-in account (proAccountTag), so the
 * browser's queue of finished topics is only sent for the account that
 * finished them. The user is always resolved from the session, never from the
 * body. */

export const runtime = "nodejs";

const Post = z.object({
  moduleId: z.string().min(1).max(64),
  topicIds: z.array(z.string().min(1).max(64)).min(1).max(50),
  /** Topics finished long ago in this browser, being copied up
   *  (learn/legacyDone.ts): not learning done today. */
  legacy: z.boolean().optional(),
});

const Del = z.object({ moduleId: z.string().min(1).max(64) });

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return Response.json({ done: [], account: null });
  const account = proAccountTag(session.user.id);
  const done = await getDoneTopics(session.user.id);
  if (done === null) return Response.json({ done: null, account }, { status: 500 });
  return Response.json({ done, account });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return Response.json({ ok: false }, { status: 401 });
  const account = proAccountTag(session.user.id);
  if (!(await holdsCourse(session.user.id, "cyberstart-pro"))) return Response.json({ ok: false, account }, { status: 403 });
  const parsed = Post.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ ok: false, account }, { status: 400 });
  const ok = await markTopicsDone(session.user.id, parsed.data.moduleId, parsed.data.topicIds);
  // A finished topic is a real step, so today counts for the weekly streak.
  if (ok && !parsed.data.legacy) await recordLearningDay(session.user.id, "pro");
  return Response.json({ ok, account }, { status: ok ? 200 : 500 });
}

export async function DELETE(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return Response.json({ ok: false }, { status: 401 });
  if (!(await holdsCourse(session.user.id, "cyberstart-pro"))) return Response.json({ ok: false }, { status: 403 });
  const parsed = Del.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ ok: false }, { status: 400 });
  const ok = await resetModuleProgress(session.user.id, parsed.data.moduleId);
  return Response.json({ ok });
}
