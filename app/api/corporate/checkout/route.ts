import { NextRequest } from "next/server";
import { z } from "zod";
import { createCorporateCheckout } from "@/app/lib/aiClearedCheckout";
import { ORG_CARD_CHECKOUT_OPEN } from "@/app/lib/launchSwitch";

/* POST /api/corporate/checkout: start a Stripe Checkout for Cyber Secured
 * seats. No sign-in needed: the buyer is the firm's admin-to-be, and the
 * firm is created by the webhook after payment, not here. The seat range
 * and the price are checked in createCorporateCheckout. The buyer gives
 * the seat count, the firm name and the admin email, nothing else about
 * the firm (owner, 2026-12-09). A stale tab still posting the old course,
 * sector, contact or tool fields is fine: unknown keys are dropped. */

const Body = z.object({
  seats: z.number().int(),
  firmName: z.string().min(2).max(120),
  adminEmail: z.string().email().max(200),
  website: z.string().max(0).optional(),
});

export async function POST(req: NextRequest) {
  /* Card buying is off (launchSwitch.ts, owner 2026-12-28). Refused here
     too, so an old tab or a hand-made request cannot start a payment. */
  if (!ORG_CARD_CHECKOUT_OPEN) {
    return Response.json({ error: "We set companies up after a short conversation. Please use the enquiry form on the companies page and we will send you an invoice." }, { status: 403 });
  }
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Check the fields: firm name, a whole number of seats and the admin's email are required." }, { status: 400 });
  const proto = req.headers.get("x-forwarded-proto") ?? "https";
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "www.algorithmx.co.uk";
  const result = await createCorporateCheckout({ ...parsed.data, origin: `${proto}://${host}` });
  if ("error" in result) return Response.json({ error: result.error }, { status: result.status });
  return Response.json({ url: result.url });
}
