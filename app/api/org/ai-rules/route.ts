import { NextRequest } from "next/server";
import { auth } from "@/app/lib/auth";
import { getAdminContext, orgRefOf } from "@/app/lib/aiClearedAdmin";
import { parseAiRules } from "@/app/lib/firmAiRules";
import { saveFirmAiRules } from "@/app/lib/firmAiRulesStore";

/* PUT /api/org/ai-rules: who the firm's people should ask about AI, shown
 * in the rules panel of every module they take (owner, 2026-12-10). Tool
 * lists are refused (owner, 2026-12-15). Only an
 * ADMIN or MANAGER of the firm may save it. The firm is the caller's
 * own, worked out from their session (staff name it with ?org= from the
 * ops console); whatever the body says about an organisation is ignored. */
export async function PUT(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return Response.json({ error: "Sign in first." }, { status: 401 });
  const ctx = await getAdminContext(session.user.id, orgRefOf(req));
  if (!ctx || (ctx.role !== "ADMIN" && ctx.role !== "MANAGER")) return Response.json({ error: "Only your team's admin can change these." }, { status: 403 });
  const parsed = parseAiRules(await req.json().catch(() => null));
  if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });
  await saveFirmAiRules(ctx.orgId, parsed.value, session.user.id);
  return Response.json({ ok: true, rules: parsed.value });
}
