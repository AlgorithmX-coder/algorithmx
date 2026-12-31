import { NextRequest } from "next/server";
import { z } from "zod";
import { auth } from "@/app/lib/auth";
import { isStaffUser } from "@/app/lib/aiClearedStaff";
import { runFreeAccessSweep } from "@/app/lib/freeAccessSweep";
import { opsAlert } from "@/app/lib/opsAlert";
import { firstNameOf } from "@/app/lib/aiCleared";

/* POST /api/admin/individuals/remove-free: "Remove all free access" from
 * /admin/individuals/free-access. Staff only. The body carries the people
 * the staff member saw on the page and the typed confirmation; who is
 * removed is decided again on the server (freeAccessSweep.ts), and nothing
 * happens if that list no longer matches. */

/* A few hundred accounts, each deleted in its own transaction. */
export const maxDuration = 300;

const CONFIRM = "DELETE";
const Body = z.object({ ids: z.array(z.string().min(1)).max(5000), confirm: z.literal(CONFIRM) });

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return Response.json({ error: "Sign in first." }, { status: 401 });
  if (!(await isStaffUser(session.user.id))) return Response.json({ error: "Staff only." }, { status: 403 });

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: `Type ${CONFIRM} to confirm.` }, { status: 400 });

  const res = await runFreeAccessSweep(session.user.id, parsed.data.ids);
  if (!res.ok) return Response.json({ error: res.message }, { status: res.status });

  /* The audit trail: who went, whose courses were taken, who did it. */
  await opsAlert({
    what: "Free access removed",
    detail: {
      by: session.user.email ?? firstNameOf(session.user.name, session.user.email),
      accountsDeleted: res.deleted,
      coursesRemoved: res.coursesRemoved,
      failed: res.failed,
    },
  });
  return Response.json({ ok: true, deleted: res.deleted.length, coursesRemoved: res.coursesRemoved.length, failed: res.failed });
}
