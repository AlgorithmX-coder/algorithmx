import { NextRequest } from "next/server";
import { z } from "zod";
import { auth } from "@/app/lib/auth";
import { isStaffUser } from "@/app/lib/aiClearedStaff";
import { cancelInvoice, createAndSendInvoice, markInvoicePaid, previewInvoicePdf } from "@/app/lib/enquiryInvoices";
import { onboardFromInvoice } from "@/app/lib/enquiryOnboard";
import { firstNameOf } from "@/app/lib/aiCleared";

/**
 * POST /api/admin/enquiries/invoices: invoices on one enquiry.
 *
 * action "preview" answers with the PDF as it will look, marked Preview,
 * without touching Stripe. action "send" makes the invoice in Stripe and
 * emails our PDF to the enquirer. action "cancel" voids an unpaid one.
 * action "paid" ticks one paid when the money came another way (bank
 * transfer straight to us, cash, cheque). action "onboard" sets up the
 * company a paid invoice is for, with its seats, and emails its lead. Staff only, like
 * everything else under /api/admin. The checks on the figures live in
 * enquiryInvoices.ts; this only makes sure the shapes are right.
 */
const Line = z.object({
  description: z.string().max(300),
  quantity: z.number(),
  unitPence: z.number(),
});

const Fields = {
    id: z.string().min(1),
    billTo: z.string().max(300),
    email: z.string().max(300),
    address: z.object({ line1: z.string().max(200).optional(), city: z.string().max(100).optional(), postcode: z.string().max(20).optional() }).optional(),
    lines: z.array(Line).max(20),
    units: z.number(),
    payWithinDays: z.number(),
    poNumber: z.string().max(100).optional(),
    memo: z.string().max(1000).optional(),
};

const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("send"), ...Fields }),
  z.object({ action: z.literal("preview"), ...Fields }),
  z.object({ action: z.literal("cancel"), invoiceId: z.string().min(1) }),
  z.object({ action: z.literal("paid"), invoiceId: z.string().min(1), way: z.string().max(40), receivedOn: z.string().max(10) }),
  z.object({ action: z.literal("onboard"), invoiceId: z.string().min(1), firmName: z.string().max(200), adminEmail: z.string().max(300) }),
]);

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return Response.json({ error: "Sign in first." }, { status: 401 });
  if (!(await isStaffUser(session.user.id))) return Response.json({ error: "Staff only." }, { status: 403 });

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Something in the form is missing. Check it and try again." }, { status: 400 });
  const b = parsed.data;

  if (b.action === "preview") {
    const p = await previewInvoicePdf({ enquiryId: b.id, billTo: b.billTo, email: b.email, address: b.address, lines: b.lines, units: b.units, payWithinDays: b.payWithinDays, poNumber: b.poNumber, memo: b.memo });
    if (!p.ok) return Response.json({ error: p.error }, { status: p.status });
    return new Response(p.pdf, { headers: { "Content-Type": "application/pdf", "Content-Disposition": 'inline; filename="AlgorithmX invoice preview.pdf"', "Cache-Control": "no-store" } });
  }

  if (b.action === "onboard") {
    const proto = req.headers.get("x-forwarded-proto") ?? "https";
    const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "www.algorithmx.co.uk";
    const r = await onboardFromInvoice({
      invoiceId: b.invoiceId,
      firmName: b.firmName,
      adminEmail: b.adminEmail,
      staffId: session.user.id,
      staffName: session.user.name?.trim() || firstNameOf(session.user.name, session.user.email),
      origin: `${proto}://${host}`,
    });
    if (!r.ok) return Response.json({ error: r.error }, { status: r.status });
    return Response.json(r);
  }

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
      : b.action === "paid"
        ? await markInvoicePaid({ invoiceId: b.invoiceId, way: b.way, receivedOn: b.receivedOn, staffId: session.user.id })
        : await cancelInvoice({ invoiceId: b.invoiceId, staffId: session.user.id });
  if (!result.ok) return Response.json({ error: result.error }, { status: result.status });
  return Response.json({ ok: true, invoice: result.invoice });
}
