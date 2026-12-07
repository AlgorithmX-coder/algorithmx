import { NextRequest } from "next/server";
import { z } from "zod";
import { auth } from "@/app/lib/auth";
import { isStaffUser } from "@/app/lib/aiClearedStaff";
import { firstNameOf } from "@/app/lib/aiCleared";
import { setStages } from "@/app/lib/schoolOps";
import { parseStages } from "@/app/lib/schoolStages";

/* POST /api/admin/stages: change the stages of education a school teaches
 * (Primary, Secondary, College and university). Staff only.
 *
 * The stages decide which courses the school may put a NEW class on.
 * Existing classes are left exactly as they are: see setStages. At least
 * one stage is required, checked here as well as on the page. */

const Body = z.object({
  orgId: z.string().min(1),
  stages: z.array(z.string()).max(3),
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return Response.json({ error: "Sign in first." }, { status: 401 });
  if (!(await isStaffUser(session.user.id))) return Response.json({ error: "Staff only." }, { status: 403 });

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Bad request." }, { status: 400 });
  const stages = parseStages(parsed.data.stages);
  if (!stages) {
    return Response.json({ error: "Tick at least one stage: Primary, Secondary, or College and university." }, { status: 400 });
  }

  const result = await setStages({
    orgId: parsed.data.orgId,
    stages,
    actor: { name: firstNameOf(session.user.name, session.user.email), email: session.user.email ?? null },
  });
  if (!result.ok) {
    return result.error === "not_found"
      ? Response.json({ error: "That school does not exist." }, { status: 404 })
      : Response.json({ error: "Tick at least one stage." }, { status: 400 });
  }
  return Response.json({ ok: true, stages: result.stages, previous: result.previous });
}
