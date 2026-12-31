/**
 * Refunding one person's course. The money goes back through Stripe and the
 * course it paid for closes with it.
 *
 * Two ways in, one result: staff press Refund on /admin/individuals/<id>,
 * or somebody refunds the payment in the Stripe dashboard and the webhook
 * hears charge.refunded. Both are safe to repeat and to overlap.
 *
 * Only a FULL refund closes a course. Money given back in part (a goodwill
 * gesture made in the Stripe dashboard) leaves it open.
 *
 * Server only.
 */
import type Stripe from "stripe";
import { prisma } from "@/app/lib/prisma";
import { getPurchaseAmount, refundPurchase } from "@/app/lib/refund";

type Bought = { id: string; userId: string | null; slug: string; refundedAt: Date | null };

/**
 * Mark a purchase refunded and take away the access it paid for. Progress
 * and any certificate stay on the account. A course also held another way
 * stays open: only a PURCHASE is removed, and not while a second payment
 * for the same course stands (someone who paid twice and got one back).
 */
export async function closeRefundedPurchase(p: Bought): Promise<{ closed: boolean }> {
  return prisma.$transaction(async (tx) => {
    if (!p.refundedAt) await tx.consumerPurchase.update({ where: { id: p.id }, data: { refundedAt: new Date() } });
    /* The account was deleted; only the payment record is left. */
    if (!p.userId) return { closed: false };
    const another = await tx.consumerPurchase.count({ where: { userId: p.userId, slug: p.slug, refundedAt: null, id: { not: p.id } } });
    if (another > 0) return { closed: false };
    const gone = await tx.entitlement.deleteMany({ where: { userId: p.userId, source: "PURCHASE", product: { slug: p.slug } } });
    return { closed: gone.count > 0 };
  });
}

export type RefundOutcome = { ok: true; closed: boolean } | { ok: false; status: 400 | 404 | 409; error: string };

/** Staff refund: all of it, then the course closes. */
export async function refundConsumerPurchase(purchaseId: string): Promise<RefundOutcome> {
  const p = await prisma.consumerPurchase.findUnique({
    where: { id: purchaseId },
    select: { id: true, userId: true, slug: true, refundedAt: true, amountPence: true, stripeSessionId: true },
  });
  if (!p) return { ok: false, status: 404, error: "That payment does not exist." };
  if (p.refundedAt) return { ok: false, status: 409, error: "That payment has already been refunded." };

  /* What is left to give back, so a payment already refunded in the Stripe
     dashboard (in full or in part) still closes the course here. */
  let left = p.amountPence;
  try {
    const amount = await getPurchaseAmount(p.stripeSessionId);
    if (amount) left = amount.amountPence - amount.refundedPence;
  } catch (err) {
    return { ok: false, status: 400, error: err instanceof Error ? err.message : "Stripe could not find that payment." };
  }
  if (left > 0) {
    const r = await refundPurchase({ stripeCheckoutSessionId: p.stripeSessionId, amountPence: left });
    if (!r.ok) return { ok: false, status: 400, error: r.error };
  }
  return { ok: true, ...(await closeRefundedPurchase(p)) };
}

/** The webhook's charge.refunded. Null when it is not one of these payments. */
export async function consumerChargeRefunded(charge: Stripe.Charge): Promise<{ slug: string; closed: boolean } | { partial: true } | null> {
  const paymentIntentId = typeof charge.payment_intent === "string" ? charge.payment_intent : charge.payment_intent?.id;
  if (!paymentIntentId) return null;
  const p = await prisma.consumerPurchase.findUnique({ where: { paymentIntentId }, select: { id: true, userId: true, slug: true, refundedAt: true } });
  if (!p) return null;
  /* `refunded` is true only once the whole charge has gone back. */
  if (!charge.refunded) return { partial: true };
  return { slug: p.slug, ...(await closeRefundedPurchase(p)) };
}
