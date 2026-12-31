import { NextRequest } from "next/server";
import { z } from "zod";
import { auth } from "@/app/lib/auth";
import { holdsCourse } from "@/app/lib/courseHolder";
import { DESK_ITEM, getDeskDone, getDeskPlaces, markDeskDone, resetDeskDone, saveDeskPlaces } from "@/app/lib/deskProgress";
import { DESK_UNIT, MAX_BEAT } from "@/app/desk-ready/learn/deskSync";

/* Desk Ready progress on the learner's account. The client keeps a copy in
 * the browser so a lesson never waits on the network, and merges the two
 * (app/desk-ready/learn/progress.ts).
 *
 *   GET  -> { done, positions, last, signedIn }  finished lesson, module and
 *           job ids (plus the "reset:<time>" marker if the learner has started
 *           again), the place in each rebuilt module, and the module last in.
 *           Signed out: empty, so the client simply uses its own copy. If the
 *           places cannot be read, `positions` is left out and the client
 *           keeps its own.
 *   POST { ids?, positions?, last? }  save any of the three (idempotent and
 *           merged, see deskProgress.ts). Reset markers are refused: only the
 *           server writes those. 503 when the database could not take it, so
 *           the client tries again.
 *   DELETE -> { ok, reset }  "Start the whole course again": forget every
 *           finished id and every place, and leave one new reset marker, in
 *           one transaction.
 *
 * POST and DELETE are for an account that holds Desk Ready (403 without it,
 * which the client does not repeat); reading your own record needs only a
 * sign-in. The user is always resolved from the session, never from the body. */

export const runtime = "nodejs";

const Beat = z.number().int().min(0).max(MAX_BEAT);
const At = z.number().finite().min(0);
const Post = z
  .object({
    ids: z.array(z.string().regex(DESK_ITEM)).min(1).max(120).optional(),
    positions: z
      .array(z.object({ mod: z.string().regex(DESK_UNIT), beat: Beat, reached: Beat, at: At }))
      .min(1)
      .max(40)
      .optional(),
    last: z.object({ id: z.string().regex(DESK_UNIT), at: At }).optional(),
  })
  .refine((b) => b.ids || b.positions || b.last);

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return Response.json({ done: [], positions: {}, last: null, signedIn: false });
  const [done, places] = await Promise.all([getDeskDone(session.user.id), getDeskPlaces(session.user.id)]);
  return Response.json({ done, ...(places ?? {}), signedIn: true });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return Response.json({ ok: false }, { status: 401 });
  if (!(await holdsCourse(session.user.id, "desk-ready"))) return Response.json({ ok: false }, { status: 403 });
  const parsed = Post.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ ok: false }, { status: 400 });
  const { ids, positions, last } = parsed.data;
  const userId = session.user.id;
  const [doneOk, placesOk] = await Promise.all([
    ids ? markDeskDone(userId, ids) : true,
    positions || last ? saveDeskPlaces(userId, positions ?? [], last ?? null) : true,
  ]);
  const ok = doneOk && placesOk;
  return Response.json({ ok }, { status: ok ? 200 : 503 });
}

export async function DELETE() {
  const session = await auth();
  if (!session?.user?.id) return Response.json({ ok: false }, { status: 401 });
  if (!(await holdsCourse(session.user.id, "desk-ready"))) return Response.json({ ok: false }, { status: 403 });
  const reset = await resetDeskDone(session.user.id);
  if (!reset) return Response.json({ ok: false }, { status: 503 });
  return Response.json({ ok: true, reset });
}
