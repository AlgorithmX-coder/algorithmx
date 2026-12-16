import { NextRequest } from "next/server";
import { z } from "zod";
import { auth } from "@/app/lib/auth";
import { ALLOWANCE_MESSAGE, modelAllowance, recordModelCall } from "@/app/lib/modelAllowance";
import { TRACKS } from "@/app/ai-cleared/engine/types";
import { gradeFluent } from "@/app/lib/aiFluentGrader";
import { practiceDataCheck, practiceStopLine } from "@/app/lib/practiceDataCheck";

/* POST /api/ai-fluent/grade
 * The rubric grader. The grading lives in app/lib/aiFluentGrader so the
 * eval runs the same code. Nothing is stored: this route never touches
 * the database.
 *
 * Every turn the learner typed runs the practice data check first
 * (app/lib/practiceDataCheck). The tool's replies are not the learner's
 * words, so they are not checked. A hit is a 422 before any grading, model
 * call or allowance. */

export const runtime = "nodejs";

const Body = z.object({
  module: z.number().int().min(1).max(9),
  track: z.enum(TRACKS),
  tool: z.enum(["copilot", "chatgpt", "gemini", "claude"]),
  /* Which account the practice runs in: the company's (default) or a personal one. */
  account: z.enum(["work", "personal"]).optional(),
  practise: z.number().int().min(0).max(4).optional(),
  turns: z.array(z.string().max(4000)).min(1).max(6),
  replies: z.array(z.string().max(6000)).max(6).optional(),
  firmName: z.string().max(120).optional(),
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return Response.json({ error: "Sign in first." }, { status: 401 });
  if ((await modelAllowance(session.user.id)).over) return Response.json({ error: ALLOWANCE_MESSAGE }, { status: 429 });

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Bad request." }, { status: 400 });

  const { module, track, practise, turns } = parsed.data;
  const real = practiceDataCheck({ course: "ai-fluent", module, track, practise, texts: turns });
  if (real) return Response.json({ error: practiceStopLine(real), halted: true }, { status: 422 });

  /* Counted only when the model was really asked: a stopped send, a
     rules-only grade or a missing key spends nothing. */
  let asked = false;
  const out = await gradeFluent(parsed.data, { onModelCall: () => (asked = true) });
  if ("error" in out) return Response.json({ error: out.error }, { status: out.status });
  if (asked) await recordModelCall(session.user.id, "AI_FLUENT", "grade");
  return Response.json(out);
}
