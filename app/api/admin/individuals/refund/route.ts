import { NextRequest } from "next/server";
import { z } from "zod";
import { auth } from "@/app/lib/auth";
import { isStaffUser } from "@/app/lib/aiClearedStaff";
import { firstNameOf } from "@/app/lib/aiCleared";
import { refundConsumerPurchase } from "@/app/lib/consumerRefund";
import { opsAlert } from "@/app/lib/opsAlert";

/* POST /api/admin/individuals/refund { purchaseId }: give one person all of
 * their money back for one course, and close that course. Staff only. */

const Body = z.object({ purchaseId: z.string().min(1) });

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return Response.json({ error: "Sign in first." }, { status: 401 });
  if (!(await isStaffUser(session.user.id))) return Response.json({ error: "Staff only." }, { status: 403 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Bad request." }, { status: 400 });

  const by = session.user.email ?? firstNameOf(session.user.name, session.user.email);
  try {
    const r = await refundConsumerPurchase(parsed.data.purchaseId);
    if (!r.ok) return Response.json({ error: r.error }, { status: r.status });
    await opsAlert({ what: "Course refunded", detail: { purchaseId: parsed.data.purchaseId, courseClosed: r.closed, by } });
    return Response.json({ ok: true, closed: r.closed });
  } catch (err) {
    /* The money may have gone back without the course closing. */
    console.error("[admin/individuals/refund] failed", err instanceof Error ? err.message : err);
    await opsAlert({ what: "A course refund did not finish; check the payment and the person's access", detail: { purchaseId: parsed.data.purchaseId, by }, error: err });
    return Response.json({ error: "The refund did not finish. Check the payment in Stripe before trying again." }, { status: 500 });
  }
}
