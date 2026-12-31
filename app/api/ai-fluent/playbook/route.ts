import { NextRequest } from "next/server";
import { z } from "zod";
import { auth } from "@/app/lib/auth";
import { holdsCourse, NOT_YOUR_COURSE } from "@/app/lib/courseHolder";
import { prisma } from "@/app/lib/prisma";
import { getEnrolment, TOOL_TO_DB } from "@/app/lib/aiCleared";
import { moduleAllowed } from "@/app/lib/fluentLibrary";
import { manifestFor } from "@/app/lib/courseModules";
import { practisesOf, type ModuleManifest } from "@/app/ai-cleared/engine/types";
import { ownWorkSaveLine, unbracketedRealData } from "@/app/ai-cleared/engine/rules";

/* A module where the learner types their own work writes a placeholder in
 * [square brackets] in place of each real detail, here as in the send
 * (LoopPractise.bracketCheck). */
function ownWork(manifest: ModuleManifest | null | undefined): boolean {
  return !!manifest && Object.values(manifest.tracks).some((b) => !!b && practisesOf(b).some((p) => p.kind === "loop" && !!p.bracketCheck));
}

/* POST   /api/ai-fluent/playbook  { module, workflow, tool, prompt, whenToUse?, check? }
 * DELETE /api/ai-fluent/playbook  { id }
 * The one place the platform stores text a learner wrote: their own
 * prompt from a practice, on their Fluent enrolment. Nothing from the
 * tool's reply is ever accepted here. Saving is for someone who holds AI
 * Fluent; removing your own entry is always allowed. */

const Save = z.object({
  /* Any whole number here; whether this learner's edition has it is checked below. */
  module: z.number().int().min(1).max(999),
  workflow: z.string().min(1).max(40),
  tool: z.enum(["copilot", "chatgpt", "gemini", "claude"]),
  prompt: z.string().min(1).max(4000),
  whenToUse: z.string().max(300).optional().nullable(),
  check: z.string().max(300).optional().nullable(),
});
const Remove = z.object({ id: z.string().min(1) });

const MAX_ENTRIES = 60;

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return Response.json({ error: "Sign in first." }, { status: 401 });
  if (!(await holdsCourse(session.user.id, "ai-fluent"))) return Response.json({ error: NOT_YOUR_COURSE }, { status: 403 });
  const parsed = Save.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Bad request." }, { status: 400 });
  const enrolment = await getEnrolment(session.user.id, "ai-fluent");
  if (!enrolment) return Response.json({ error: "No enrolment." }, { status: 403 });
  if (!moduleAllowed("ai-fluent", enrolment.edition, parsed.data.module)) return Response.json({ error: "No such module." }, { status: 404 });
  const count = await prisma.playbookEntry.count({ where: { enrolmentId: enrolment.id } });
  if (count >= MAX_ENTRIES) return Response.json({ error: "Your playbook is full. Remove an entry to save another." }, { status: 409 });
  const b = parsed.data;
  const real = ownWork(manifestFor("ai-fluent", b.module)) ? [b.prompt, b.whenToUse ?? "", b.check ?? ""].map((t) => unbracketedRealData(t)).find(Boolean) : null;
  if (real) return Response.json({ error: ownWorkSaveLine(real) }, { status: 422 });
  const row = await prisma.playbookEntry.create({
    data: { enrolmentId: enrolment.id, module: b.module, workflow: b.workflow.trim(), tool: TOOL_TO_DB[b.tool], prompt: b.prompt.trim(), whenToUse: b.whenToUse?.trim() || null, check: b.check?.trim() || null },
  });
  return Response.json({ ok: true, id: row.id });
}

export async function DELETE(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return Response.json({ error: "Sign in first." }, { status: 401 });
  const parsed = Remove.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Bad request." }, { status: 400 });
  const enrolment = await getEnrolment(session.user.id, "ai-fluent");
  if (!enrolment) return Response.json({ error: "No enrolment." }, { status: 403 });
  await prisma.playbookEntry.deleteMany({ where: { id: parsed.data.id, enrolmentId: enrolment.id } });
  return Response.json({ ok: true });
}
