import { NextRequest } from "next/server";
import { z } from "zod";
import { auth } from "@/app/lib/auth";
import { hasEntitlement } from "@/app/lib/entitlements";
import { readExtensionsDone, recordExtensionDone } from "@/app/lib/proExtensions";
import { recordLearningDay } from "@/app/lib/learningDays";
import { extensionFor } from "@/app/pro/extensions";

/* Cyber Pro module Extensions: which ones the learner has finished.
 *
 *   GET            -> { done: number[] }  module numbers (empty when signed
 *                     out). 500 when they could not be read.
 *   POST { module } -> { ok }  record that this module's extension is
 *                     finished. Idempotent, so the client can retry.
 *
 * Kept apart from /api/pro/progress on purpose: a finished extension never
 * counts towards readiness or the certificate (app/lib/proExtensions.ts).
 * The user is always resolved from the session, never from the body. */

export const runtime = "nodejs";

const Post = z.object({ module: z.number().int().min(1).max(40) });

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return Response.json({ done: [] });
  const done = await readExtensionsDone(session.user.id);
  if (done === null) return Response.json({ done: null }, { status: 500 });
  return Response.json({ done });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return Response.json({ ok: false }, { status: 401 });
  const parsed = Post.safeParse(await req.json().catch(() => null));
  if (!parsed.success || !extensionFor(parsed.data.module)) return Response.json({ ok: false }, { status: 400 });
  if (!(await hasEntitlement(session.user.id, "cyberstart-pro"))) return Response.json({ ok: false }, { status: 403 });
  const ok = await recordExtensionDone(session.user.id, parsed.data.module);
  // Finishing an extension is a real step, so this week counts for the weekly streak.
  if (ok) await recordLearningDay(session.user.id, "pro");
  return Response.json({ ok }, { status: ok ? 200 : 500 });
}
