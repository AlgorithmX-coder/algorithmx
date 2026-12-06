import { NextRequest } from "next/server";
import { z } from "zod";
import { auth } from "@/app/lib/auth";
import { DESK_ITEM, getDeskDone, markDeskDone, resetDeskDone } from "@/app/lib/deskProgress";

/* Desk Ready progress, additive over the client's localStorage.
 *
 *   GET  -> { done: string[], signedIn }  finished lesson and job ids (empty
 *           when not signed in, so the client simply uses local progress),
 *           plus the "reset:<time>" marker if the learner has started again.
 *   POST { ids }                mark lessons or jobs finished (idempotent).
 *           Reset markers are refused: only the server writes those.
 *   DELETE -> { ok, reset }     "Start the whole course again": forget every
 *           finished id and leave one new reset marker, in one transaction.
 *
 * The user is always resolved from the session, never from the body. Both
 * are best-effort: a failure only means no cross-device sync. */

export const runtime = "nodejs";

const Post = z.object({ ids: z.array(z.string().regex(DESK_ITEM)).min(1).max(120) });

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return Response.json({ done: [], signedIn: false });
  return Response.json({ done: await getDeskDone(session.user.id), signedIn: true });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return Response.json({ ok: false }, { status: 401 });
  const parsed = Post.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ ok: false }, { status: 400 });
  return Response.json({ ok: await markDeskDone(session.user.id, parsed.data.ids) });
}

export async function DELETE() {
  const session = await auth();
  if (!session?.user?.id) return Response.json({ ok: false }, { status: 401 });
  const reset = await resetDeskDone(session.user.id);
  if (!reset) return Response.json({ ok: false }, { status: 503 });
  return Response.json({ ok: true, reset });
}
