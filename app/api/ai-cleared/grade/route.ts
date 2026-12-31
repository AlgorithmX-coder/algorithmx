import { NextRequest } from "next/server";
import { z } from "zod";
import { auth } from "@/app/lib/auth";
import { holdsCourse, NOT_YOUR_COURSE } from "@/app/lib/courseHolder";
import { ALLOWANCE_MESSAGE, modelAllowance, recordModelCall } from "@/app/lib/modelAllowance";
import { TRACKS } from "@/app/ai-cleared/engine/types";
import { gradePrompt } from "@/app/lib/aiClearedGrader";

/* POST /api/ai-cleared/grade
 * The sandbox grader. The grading itself lives in app/lib/aiClearedGrader
 * so the eval script runs the same code. For someone who holds AI Cleared.
 * Nothing the learner wrote is stored. */

export const runtime = "nodejs";

const Body = z.object({
  prompt: z.string().min(1).max(4000),
  module: z.number().int().min(1).max(5),
  track: z.enum(TRACKS),
  tool: z.enum(["copilot", "chatgpt", "gemini", "claude"]),
  /* Which account the practice runs in: the company's (default) or a personal one. */
  account: z.enum(["work", "personal"]).optional(),
  /* Still accepted so older clients keep working; the grader no longer
     reads them (one generic course for every seat, owner 2026-12-09). */
  classNames: z.record(z.enum(["P", "I", "C", "R"]), z.string()).optional(),
  firmName: z.string().max(120).optional(),
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return Response.json({ error: "Sign in first." }, { status: 401 });
  if (!(await holdsCourse(session.user.id, "ai-cleared"))) return Response.json({ error: NOT_YOUR_COURSE }, { status: 403 });
  if ((await modelAllowance(session.user.id)).over) return Response.json({ error: ALLOWANCE_MESSAGE }, { status: 429 });

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Bad request." }, { status: 400 });

  /* Counted only when the model was really asked: a stopped send, a
     rules-only grade or a missing key spends nothing. */
  let asked = false;
  const out = await gradePrompt(parsed.data, { onModelCall: () => (asked = true) });
  if ("error" in out) return Response.json({ error: out.error }, { status: out.status });
  if (asked) await recordModelCall(session.user.id, "AI_CLEARED", "grade");
  return Response.json(out);
}
