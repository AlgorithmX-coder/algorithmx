import { NextRequest } from "next/server";
import { z } from "zod";
import { auth } from "@/app/lib/auth";
import { isStaffUser } from "@/app/lib/aiClearedStaff";
import { deleteIndividual } from "@/app/lib/individualDelete";
import { opsAlert } from "@/app/lib/opsAlert";
import { firstNameOf } from "@/app/lib/aiCleared";

/* POST /api/admin/individuals/delete: delete an individual's account and
 * everything in it. Deleting a paying customer needs confirmPaid: true. Staff only. The target is taken from the id alone,
 * and who may be deleted is checked again in deleteIndividual() rather than
 * trusted from the page, because this route is a public endpoint and the
 * button that calls it is not a gate. See individualDeleteRule.ts. */

const Body = z.object({ userId: z.string().min(1), confirmPaid: z.boolean().optional() });

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return Response.json({ error: "Sign in first." }, { status: 401 });
  if (!(await isStaffUser(session.user.id))) return Response.json({ error: "Staff only." }, { status: 403 });

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Bad request." }, { status: 400 });

  const res = await deleteIndividual(parsed.data.userId, session.user.id, { confirmPaid: parsed.data.confirmPaid });
  if (!res.ok) return Response.json({ error: res.message }, { status: res.status });

  /* The audit trail: who went, who did it, which courses they held
     and whether they had paid. Nothing else about the person is logged. */
  await opsAlert({
    what: "Account deleted",
    detail: { user: res.email, by: session.user.email ?? firstNameOf(session.user.name, session.user.email), courses: res.courses, paid: res.paid },
  });
  return Response.json({ ok: true });
}
