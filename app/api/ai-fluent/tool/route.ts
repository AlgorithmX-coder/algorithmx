import { NextRequest } from "next/server";
import { auth } from "@/app/lib/auth";
import { holdsCourse, NOT_YOUR_COURSE } from "@/app/lib/courseHolder";
import { prisma } from "@/app/lib/prisma";
import { AI_FLUENT_SLUG } from "@/app/lib/aiCleared";
import { isTool } from "@/app/corporate-v2/player/toolChoice";

/* POST /api/ai-fluent/tool { tool }
 * Saves which AI tool the signed-in learner practises on, on their own AI
 * Fluent enrolment: copilot, chatgpt, claude or gemini. The picker at
 * /ai-fluent/tool calls it on the first visit and on every change. The
 * enrolment is always found from the session, never from the body, so
 * nobody can set another learner's tool. AI Fluent only. */

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return Response.json({ ok: false, error: "Sign in first." }, { status: 401 });
  if (!(await holdsCourse(session.user.id, AI_FLUENT_SLUG))) return Response.json({ ok: false, error: NOT_YOUR_COURSE }, { status: 403 });
  const body = (await req.json().catch(() => null)) as { tool?: unknown } | null;
  const tool = body?.tool;
  if (!isTool(tool)) return Response.json({ ok: false, error: "Bad request." }, { status: 400 });

  const { count } = await prisma.enrolment.updateMany({
    where: { userId: session.user.id, product: { slug: AI_FLUENT_SLUG } },
    data: { tool },
  });
  if (count === 0) return Response.json({ ok: false, error: "No AI Fluent enrolment." }, { status: 404 });
  return Response.json({ ok: true, tool });
}
