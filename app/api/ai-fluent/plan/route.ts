import { NextRequest } from "next/server";
import { z } from "zod";
import { auth } from "@/app/lib/auth";
import { holdsCourse, NOT_YOUR_COURSE } from "@/app/lib/courseHolder";
import { prisma } from "@/app/lib/prisma";
import { AI_FLUENT_SLUG } from "@/app/lib/aiCleared";
import { isTool } from "@/app/corporate-v2/player/toolChoice";
import { cleanPicks, editionOf } from "@/app/ai-fluent/library/editions";
import { libraryFor, MAX_CHOSEN, MIN_CHOSEN_PASSED } from "@/app/ai-fluent/library/catalogue";
import { isPlanKey } from "@/app/ai-fluent/library/plans";
import { libraryPreview } from "@/app/lib/fluentLibrary";

/* POST /api/ai-fluent/plan { tool, toolPlan, picks }
 * Saves the AI Fluent picker's answers on the signed-in learner's own
 * edition 2 enrolment: their tool, which version of it, and the skills and
 * jobs they ticked. No job and nothing about how they work is collected
 * (BUILD-SPEC section 9). The enrolment comes from the session, never the
 * body. The server keeps only picks it offers (available skills and jobs),
 * needs at least four of them (all of them while fewer are open) and at
 * most ten (MAX_CHOSEN), and never touches saved progress: unticking a
 * module takes it off the course home but leaves everything done in it
 * where it was, ready for when it is ticked again. */

export const runtime = "nodejs";

const Body = z.object({
  tool: z.string(),
  toolPlan: z.string().max(40),
  picks: z.array(z.number().int()).max(100),
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return Response.json({ ok: false, error: "Sign in first." }, { status: 401 });
  if (!(await holdsCourse(session.user.id, AI_FLUENT_SLUG))) return Response.json({ ok: false, error: NOT_YOUR_COURSE }, { status: 403 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ ok: false, error: "Bad request." }, { status: 400 });
  const b = parsed.data;
  if (!isTool(b.tool) || !isPlanKey(b.tool, b.toolPlan)) return Response.json({ ok: false, error: "Bad request." }, { status: 400 });

  const enrolment = await prisma.enrolment.findFirst({ where: { userId: session.user.id, product: { slug: AI_FLUENT_SLUG } }, select: { id: true, edition: true } });
  if (!enrolment) return Response.json({ ok: false, error: "No AI Fluent enrolment." }, { status: 404 });
  /* Edition 1 has no picker: its nine modules are fixed. */
  if (editionOf(enrolment.edition) !== 2) return Response.json({ ok: false, error: "Not on this course." }, { status: 409 });

  const preview = libraryPreview();
  const picks = cleanPicks(b.picks, preview);
  const open = libraryFor(preview).filter((m) => m.available && (m.group === "skill" || m.group === "job")).length;
  if (picks.length < Math.min(MIN_CHOSEN_PASSED, open) || picks.length === 0) return Response.json({ ok: false, error: "Choose at least four." }, { status: 400 });
  if (picks.length > MAX_CHOSEN) return Response.json({ ok: false, error: `You can have up to ${MAX_CHOSEN} at a time. Untick ${picks.length - MAX_CHOSEN} to save.` }, { status: 400 });
  await prisma.enrolment.update({
    where: { id: enrolment.id },
    data: { tool: b.tool, toolPlan: b.toolPlan, picks },
  });
  return Response.json({ ok: true, picks });
}
