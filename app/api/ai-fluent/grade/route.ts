import { NextRequest } from "next/server";
import { z } from "zod";
import { auth } from "@/app/lib/auth";
import { ALLOWANCE_MESSAGE, modelAllowance, recordModelCall } from "@/app/lib/modelAllowance";
import { TRACKS } from "@/app/ai-cleared/engine/types";
import { gradeFluent } from "@/app/lib/aiFluentGrader";
import { fluentEdition } from "@/app/lib/aiCleared";
import { moduleAllowed } from "@/app/lib/fluentLibrary";
import { practiceDataCheck, practiceStopLine } from "@/app/lib/practiceDataCheck";
import { ownWorkCheck, ownWorkStopLine } from "@/app/lib/ownWorkCheck";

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
  /* Any whole number here; whether this learner's edition has it is checked below. */
  module: z.number().int().min(1).max(999),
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
  /* own work (the library's last module): real details in [square brackets] */
  const own = ownWorkCheck({ module, track, practise, texts: turns });
  if (own) return Response.json({ error: ownWorkStopLine(own), halted: true }, { status: 422 });

  /* Only a module in this learner's edition (edition 1 for someone not enrolled). */
  if (!moduleAllowed("ai-fluent", (await fluentEdition(session.user.id)).edition, module)) return Response.json({ error: "No such module." }, { status: 404 });

  /* Counted only when the model was really asked: a stopped send, a
     rules-only grade or a missing key spends nothing. */
  let asked = false;
  const out = await gradeFluent(parsed.data, { onModelCall: () => (asked = true) });
  if ("error" in out) return Response.json({ error: out.error }, { status: out.status });
  if (asked) await recordModelCall(session.user.id, "AI_FLUENT", "grade");
  return Response.json(out);
}
