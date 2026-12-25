import { NextRequest } from "next/server";
import { z } from "zod";
import { auth } from "@/app/lib/auth";
import { hasEntitlement } from "@/app/lib/entitlements";
import { readSavedTopics, setTopicSaved } from "@/app/lib/proSavedTopics";
import { SAVE_FAILED_MESSAGE, SAVE_FULL_MESSAGE } from "@/app/pro/learn/savedTopics";

/* Cyber Pro saved topics: the topics a learner keeps to come back to, on
 * their account so they follow them to any device.
 *
 *   GET                       -> { saved: string[] }  newest first.
 *                                500 { saved: null } when they could not be read.
 *   POST { topicId, saved }   -> { ok, saved }  save (true) or remove (false).
 *                                Idempotent. 400 for an id that is not a
 *                                Cyber Pro topic, 409 when the account already
 *                                keeps the most it can, 500 when it did not save.
 *
 * Signed in and holding Cyber Pro, both checked here; the user always comes
 * from the session, never from the body. */

export const runtime = "nodejs";

const Post = z.object({
  topicId: z.string().min(1).max(16),
  saved: z.boolean(),
});

async function proUser(): Promise<{ userId: string } | Response> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return Response.json({ ok: false, error: "Sign in to save topics." }, { status: 401 });
  if (!(await hasEntitlement(userId, "cyberstart-pro").catch(() => false))) {
    return Response.json({ ok: false, error: "Cyber Pro is not on your account." }, { status: 403 });
  }
  return { userId };
}

export async function GET() {
  const who = await proUser();
  if (who instanceof Response) return who;
  const saved = await readSavedTopics(who.userId);
  if (saved === null) return Response.json({ saved: null }, { status: 500, headers: { "Cache-Control": "no-store" } });
  return Response.json({ saved }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: NextRequest) {
  const who = await proUser();
  if (who instanceof Response) return who;
  const parsed = Post.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ ok: false, error: "Bad request." }, { status: 400 });
  const r = await setTopicSaved(who.userId, parsed.data.topicId, parsed.data.saved);
  if (r.ok) return Response.json({ ok: true, saved: r.saved });
  if (r.reason === "invalid") return Response.json({ ok: false, error: "Bad request." }, { status: 400 });
  if (r.reason === "full") return Response.json({ ok: false, error: SAVE_FULL_MESSAGE }, { status: 409 });
  return Response.json({ ok: false, error: SAVE_FAILED_MESSAGE }, { status: 500 });
}
