import { NextRequest } from "next/server";
import { z } from "zod";
import { auth } from "@/app/lib/auth";
import { isStaffUser } from "@/app/lib/aiClearedStaff";
import { cancelInvoice, createAndSendInvoice } from "@/app/lib/enquiryInvoices";

/**
 * POST /api/admin/enquiries/invoices: invoices on one enquiry.
 *
 * action "send" makes the invoice in Stripe, which emails it to the
 * enquirer. action "cancel" voids an unpaid one. Staff only, like
 * everything else under /api/admin. The checks on the figures live in
 * enquiryInvoices.ts; this only makes sure the shapes are right.
 */
const Line = z.object({
  description: z.string().max(300),
  quantity: z.number(),
  unitPence: z.number(),
});

const Body = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("send"),
    id: z.string().min(1),
    billTo: z.string().max(300),
    email: z.string().max(300),
    address: z.object({ line1: z.string().max(200).optional(), city: z.string().max(100).optional(), postcode: z.string().max(20).optional() }).optional(),
    lines: z.array(Line).max(20),
    units: z.number(),
    payWithinDays: z.number(),
    poNumber: z.string().max(100).optional(),
    memo: z.string().max(1000).optional(),
  }),
  z.object({ action: z.literal("cancel"), invoiceId: z.string().min(1) }),
]);

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return Response.json({ error: "Sign in first." }, { status: 401 });
  if (!(await isStaffUser(session.user.id))) return Response.json({ error: "Staff only." }, { status: 403 });

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Something in the form is missing. Check it and try again." }, { status: 400 });
  const b = parsed.data;

  const result =
    b.action === "send"
      ? await createAndSendInvoice({
          enquiryId: b.id,
          billTo: b.billTo,
          email: b.email,
          address: b.address,
          lines: b.lines,
          units: b.units,
          payWithinDays: b.payWithinDays,
          poNumber: b.poNumber,
          memo: b.memo,
          staffId: session.user.id,
        })
      : await cancelInvoice({ invoiceId: b.invoiceId, staffId: session.user.id });
  if (!result.ok) return Response.json({ error: result.error }, { status: result.status });
  return Response.json({ ok: true, invoice: result.invoice });
}
