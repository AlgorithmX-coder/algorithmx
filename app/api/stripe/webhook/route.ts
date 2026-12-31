import { NextRequest } from "next/server";
import type Stripe from "stripe";
import { fulfilCheckoutSession } from "@/app/lib/aiClearedCheckout";
import { fulfilPlacesSession } from "@/app/lib/learnerPlaces";
import { CONSUMER_PRODUCT, fulfilConsumerSession } from "@/app/lib/consumerCheckout";
import { consumerChargeRefunded } from "@/app/lib/consumerRefund";
import { stripe } from "@/app/lib/stripe";
import { opsAlert } from "@/app/lib/opsAlert";
import { invoicePaidInStripe, invoiceVoidedInStripe } from "@/app/lib/enquiryInvoices";

/* POST /api/stripe/webhook: Stripe tells us a checkout completed. The
 * signature is checked against STRIPE_WEBHOOK_SECRET on the raw body;
 * anything unsigned is refused. Fulfilment is idempotent, so a repeated
 * delivery creates nothing twice. Always answers 200 once verified so
 * Stripe stops retrying; failures are logged for the ops console's
 * Vercel logs.
 *
 * It also hears about invoices sent from /admin/enquiries: invoice.paid
 * ticks one Paid, invoice.voided marks one Cancelled. Both events must be
 * switched on for this endpoint in the Stripe dashboard; the enquiry page
 * also asks Stripe when it opens, so a missed event only delays the tick.
 *
 * And charge.refunded: a course refunded in the Stripe dashboard closes,
 * the same as one refunded from /admin/individuals. */

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const sig = req.headers.get("stripe-signature");
  if (!secret || !sig) return Response.json({ error: "Webhook is not configured." }, { status: 503 });

  const raw = await req.text();
  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(raw, sig, secret);
  } catch (err) {
    console.error("[stripe/webhook] bad signature", err instanceof Error ? err.message : err);
    return Response.json({ error: "Bad signature." }, { status: 400 });
  }

  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const proto = req.headers.get("x-forwarded-proto") ?? "https";
    const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "www.algorithmx.co.uk";
    const session = event.data.object as Stripe.Checkout.Session;
    try {
      /* Which lane paid. A firm buys seats on a corporate course; an
         educational organisation buys pupil places; one person buys one
         course for themselves. All arrive on this one endpoint because
         Stripe sends every event to one place, so the metadata written at
         checkout is what tells them apart. */
      const lane = session.metadata?.product;
      const result =
        lane === CONSUMER_PRODUCT
          ? await fulfilConsumerSession(session)
          : lane === "learner-places"
            ? await fulfilPlacesSession(session, `${proto}://${host}`)
            : await fulfilCheckoutSession(session, `${proto}://${host}`);
      console.log("[stripe/webhook]", event.type, JSON.stringify(result));
      /* A paid session that set nothing up is a customer waiting for an
       * email that is not coming. */
      if ("skipped" in result && session.payment_status === "paid") {
        await opsAlert({ what: "A paid Stripe session was not fulfilled", detail: { reason: result.skipped, sessionId: session.id, email: session.customer_details?.email ?? session.customer_email ?? "", firm: session.metadata?.firmName ?? "", org: session.metadata?.orgName ?? "", course: session.metadata?.course ?? "", seats: session.metadata?.seats ?? "", places: session.metadata?.places ?? "", slug: session.metadata?.slug ?? "", userId: session.metadata?.userId ?? "" } });
      }
    } catch (err) {
      console.error("[stripe/webhook] fulfilment failed", err instanceof Error ? err.message : err);
      await opsAlert({ what: "Stripe fulfilment threw; Stripe will retry", detail: { eventType: event.type, sessionId: session.id, email: session.customer_details?.email ?? "", firm: session.metadata?.firmName ?? "" }, error: err });
      return Response.json({ error: "Fulfilment failed; will retry." }, { status: 500 });
    }
  }
  if (event.type === "invoice.paid" || event.type === "invoice.voided") {
    const inv = event.data.object as Stripe.Invoice;
    try {
      const result = event.type === "invoice.paid" ? await invoicePaidInStripe(inv) : await invoiceVoidedInStripe(inv);
      console.log("[stripe/webhook]", event.type, inv.id, JSON.stringify(result));
    } catch (err) {
      console.error("[stripe/webhook] invoice update failed", err instanceof Error ? err.message : err);
      await opsAlert({ what: "An invoice payment was not recorded; Stripe will retry", detail: { eventType: event.type, invoiceId: inv.id ?? "", number: inv.number ?? "" }, error: err });
      return Response.json({ error: "Invoice update failed; will retry." }, { status: 500 });
    }
  }
  if (event.type === "charge.refunded") {
    const charge = event.data.object as Stripe.Charge;
    try {
      const result = await consumerChargeRefunded(charge);
      if (result) console.log("[stripe/webhook]", event.type, charge.id, JSON.stringify(result));
    } catch (err) {
      console.error("[stripe/webhook] refund was not recorded", err instanceof Error ? err.message : err);
      await opsAlert({ what: "A refunded course was not closed; Stripe will retry", detail: { eventType: event.type, chargeId: charge.id }, error: err });
      return Response.json({ error: "Refund update failed; will retry." }, { status: 500 });
    }
  }
  return Response.json({ received: true });
}
