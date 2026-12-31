/**
 * One person buying one course: the Stripe checkout and its fulfilment.
 *
 * Owner, 2026-11-26: a person pays once for one course and keeps it for
 * life. The price is the whole price, from consumerCatalogue.ts, with no VAT
 * on it until the business is registered (vatRegistered.ts).
 * Nothing here grants anything until Stripe says the money has arrived: the
 * buy page only creates a Checkout Session, and the webhook calls
 * fulfilConsumerSession, which writes the PURCHASE entitlement and the
 * ConsumerPurchase row that records it.
 *
 * Server only. Never import from a client component.
 */
import type Stripe from "stripe";
import { prisma } from "@/app/lib/prisma";
import { opsAlert } from "@/app/lib/opsAlert";
import { stripe, vatInclusiveTaxRateId, vatMode } from "@/app/lib/stripe";
import { sendPurchaseEmails } from "@/app/lib/purchaseEmail";
import { consumerCourse, purchasePath, type ConsumerCourse } from "@/app/lib/consumerCatalogue";
import { INDIVIDUAL_LEARNERS_ORG_NAME, INDIVIDUAL_LEARNERS_ORG_SLUG } from "@/app/lib/cyberSecured";
import { TESTER_FREE_ACCESS } from "@/app/lib/launchSwitch";
import { VAT_REGISTERED } from "@/app/lib/vatRegistered";
import { newEnrolmentEdition } from "@/app/lib/fluentLibrary";

/* The edition column only when it is not the default, so a course without
   editions writes exactly what it always wrote. */
const editionFor = (slug: string) => (newEnrolmentEdition(slug) === 2 ? { edition: 2 } : {});

/** The metadata tag the webhook routes on. */
export const CONSUMER_PRODUCT = "consumer-course";

/* Card checkout needs the key and the webhook secret, and nothing else. */
export function consumerCheckoutConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET);
}

export interface ConsumerCheckoutInput {
  slug: string;
  /** The account the course is FOR. It receives the entitlement. */
  userId: string;
  /** Where the receipt goes: the buyer, or the parent paying for a child. */
  email: string;
  /** When the buyer ticked the 14-day cancellation box. Required. */
  waiverConsentAt: Date;
  origin: string;
  /** Where Stripe sends them back to. Defaults to the course's buy page. */
  successPath?: string;
  cancelPath?: string;
  /** "parent" when a grown-up pays for a child's account. */
  paidBy?: "self" | "parent";
}

/** How one consumer checkout handles VAT. */
export interface ConsumerTax {
  taxRates?: string[];
  taxBehavior?: "inclusive";
  automaticTax: boolean;
}

/**
 * The Stripe tax fields for a consumer checkout. Not VAT registered: none
 * at all, whatever VAT_MODE is set to. Registered: the VAT already inside
 * the catalogue price, shown the way VAT_MODE says. The amount charged is
 * the catalogue price in every case. Exported for the unit test.
 */
export async function inclusiveTax(registered: boolean = VAT_REGISTERED): Promise<ConsumerTax> {
  if (!registered) return { automaticTax: false };
  const mode = vatMode();
  if (mode === "fixed") return { taxRates: [await vatInclusiveTaxRateId()], automaticTax: false };
  if (mode === "automatic") return { taxBehavior: "inclusive", automaticTax: true };
  return { automaticTax: false };
}

/** The Checkout Session parameters for one course. Pure, for the unit test. */
export function consumerSessionParams(
  course: ConsumerCourse,
  input: ConsumerCheckoutInput,
  tax: ConsumerTax,
): Stripe.Checkout.SessionCreateParams {
  const email = input.email.trim().toLowerCase();
  const metadata = {
    product: CONSUMER_PRODUCT,
    slug: course.slug,
    userId: input.userId,
    waiverConsentAt: input.waiverConsentAt.toISOString(),
    paidBy: input.paidBy ?? "self",
  };
  const success = input.successPath ?? `${purchasePath(course.slug)}?status=success`;
  const vatInside = Boolean(tax.taxRates?.length) || tax.automaticTax;
  const join = success.includes("?") ? "&" : "?";
  return {
    mode: "payment",
    line_items: [
      {
        quantity: 1,
        ...(tax.taxRates ? { tax_rates: tax.taxRates } : {}),
        price_data: {
          currency: "gbp",
          unit_amount: course.pence,
          ...(tax.taxBehavior ? { tax_behavior: tax.taxBehavior } : {}),
          product_data: {
            name: `${course.name}, lifetime access`,
            description: `${course.line} One payment${vatInside ? ", VAT included" : ""}.`,
          },
        },
      },
    ],
    customer_email: email,
    client_reference_id: input.userId,
    automatic_tax: { enabled: tax.automaticTax },
    /* The same tags on the payment itself, so a refund made later in the
       Stripe dashboard can be traced back to this purchase. */
    payment_intent_data: { receipt_email: email, metadata },
    metadata,
    success_url: `${input.origin}${success}${join}session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${input.origin}${input.cancelPath ?? purchasePath(course.slug)}`,
  };
}

export async function createConsumerCheckout(
  input: ConsumerCheckoutInput,
): Promise<{ url: string } | { error: string; status: number }> {
  if (!consumerCheckoutConfigured()) return { error: "Card payment is not switched on yet.", status: 503 };
  const course = consumerCourse(input.slug);
  if (!course) return { error: "That course is not for sale here.", status: 404 };
  if (!input.userId || !input.email) return { error: "Sign in first.", status: 401 };

  const session = await stripe().checkout.sessions.create(consumerSessionParams(course, input, await inclusiveTax()));
  if (!session.url) return { error: "Stripe did not return a checkout page. Try again in a moment.", status: 502 };
  return { url: session.url };
}

/**
 * Give a buyer the course they paid for. Idempotent: the entitlement grant
 * and the enrolment are both safe to repeat, and the purchase row is
 * written LAST, so a webhook that fails half way is retried in full rather
 * than finding a row and assuming the grant happened.
 *
 * The entitlement's source becomes PURCHASE even if a tester grant was
 * there first, so a refund (which removes PURCHASE access) treats it as
 * the paid access it now is.
 */
export async function grantPurchasedCourse(userId: string, course: ConsumerCourse): Promise<void> {
  const product = await prisma.product.findUnique({ where: { slug: course.slug }, select: { id: true } });
  if (!product) throw new Error(`grantPurchasedCourse: no Product with slug "${course.slug}"`);
  await prisma.entitlement.upsert({
    where: { userId_productId: { userId, productId: product.id } },
    create: { userId, productId: product.id, source: "PURCHASE" },
    update: { source: "PURCHASE" },
  });
  if (course.workplace) await enrolIndividual(userId, product.id, course.slug);
}

/** The house record individual buyers of the workplace courses sit under. */
async function individualLearnersOrgId(): Promise<string> {
  const org = await prisma.organisation.upsert({
    where: { slug: INDIVIDUAL_LEARNERS_ORG_SLUG },
    create: { name: INDIVIDUAL_LEARNERS_ORG_NAME, slug: INDIVIDUAL_LEARNERS_ORG_SLUG, contactName: "your manager" },
    update: {},
    select: { id: true },
  });
  return org.id;
}

/**
 * The AI Cleared, AI Fluent and Cyber Awareness pages open for someone with
 * the entitlement AND an Enrolment. A firm's people get theirs when they
 * claim a seat; an individual buyer gets one here, under the house record.
 * Someone already enrolled through their firm keeps that enrolment, desk
 * and progress untouched.
 */
async function enrolIndividual(userId: string, productId: string, slug: string): Promise<void> {
  const held = await prisma.enrolment.findUnique({ where: { userId_productId: { userId, productId } }, select: { id: true } });
  if (held) return;
  /* Their desk on any other workplace course, so a second purchase starts
     where the first one left them. */
  const other = await prisma.enrolment.findFirst({ where: { userId }, orderBy: { startedAt: "asc" }, select: { track: true } });
  const orgId = await individualLearnersOrgId();
  await prisma.enrolment.createMany({
    data: [{ userId, productId, orgId, track: other?.track ?? "GENERAL", ...editionFor(slug) }],
    skipDuplicates: true,
  });
}

/**
 * Someone who holds one of the three workplace courses in their own right
 * (bought, or given by staff) but has no enrolment to play it on, such as a
 * course staff granted by hand. Gives them the enrolment a buyer gets, so
 * what they hold opens instead of sending them round the buy page. Access
 * that came with an organisation (BUNDLE) is enrolled by the organisation's
 * own pages, never here. True when it enrolled them.
 */
export async function enrolHeldWorkplace(userId: string, slug: string): Promise<boolean> {
  const course = consumerCourse(slug);
  if (!userId || !course?.workplace) return false;
  const held = await prisma.entitlement.findFirst({
    where: { userId, product: { slug: course.slug }, source: { in: ["PURCHASE", "MANUAL"] } },
    select: { productId: true },
  });
  if (!held) return false;
  await enrolIndividual(userId, held.productId, course.slug);
  return true;
}

/**
 * Tester period (TESTER_FREE_ACCESS in app/lib/launchSwitch.ts): a signed-in
 * adult who opens AI Cleared, AI Fluent or Cyber Awareness without a seat
 * or a purchase is given it, as requireCourse gives the other courses: a
 * MANUAL entitlement and an enrolment under the house record. The course
 * home calls this only after its firm redirects, so people at a firm still
 * go to their portal. Never a school pupil. True when it granted; false
 * when the switch is off or the person is not eligible, and the caller then
 * shows the buy offer as before.
 */
export async function testerEnrolWorkplace(userId: string, slug: string): Promise<boolean> {
  if (!TESTER_FREE_ACCESS || !userId) return false;
  const course = consumerCourse(slug);
  if (!course?.workplace) return false;
  try {
    const pupil = await prisma.childProfile.findFirst({ where: { userId, classId: { not: null } }, select: { id: true } });
    if (pupil) return false;
    const product = await prisma.product.findUnique({ where: { slug: course.slug }, select: { id: true } });
    if (!product) return false;
    /* Access that came with an organisation (BUNDLE) is that
       organisation's to give or close: never topped up here. */
    const held = await prisma.entitlement.findUnique({ where: { userId_productId: { userId, productId: product.id } }, select: { source: true } });
    if (held?.source === "BUNDLE") return false;
    /* Someone at a firm gets their courses through the firm's portal. */
    const atFirm = await prisma.enrolment.findFirst({ where: { userId, org: { slug: { not: INDIVIDUAL_LEARNERS_ORG_SLUG } } }, select: { id: true } });
    if (atFirm) return false;
    /* A PURCHASE source already there is kept. */
    await prisma.entitlement.upsert({
      where: { userId_productId: { userId, productId: product.id } },
      create: { userId, productId: product.id, source: "MANUAL" },
      update: {},
    });
    await enrolIndividual(userId, product.id, course.slug);
    return true;
  } catch (err) {
    console.error("[testerEnrolWorkplace] grant failed", slug, err instanceof Error ? err.message : err);
    return false;
  }
}

export type ConsumerFulfilment =
  | { skipped: string }
  | { already: true; slug: string }
  | { granted: true; slug: string; userId: string };

/**
 * Called by the webhook once a "consumer-course" checkout has been paid.
 * The first time a purchase is recorded the buyer gets their confirmation
 * email and support a note of the sale (purchaseEmail.ts, which never
 * throws); a repeated delivery sends nothing.
 */
export async function fulfilConsumerSession(session: Stripe.Checkout.Session): Promise<ConsumerFulfilment> {
  const m = session.metadata ?? {};
  if (m.product !== CONSUMER_PRODUCT) return { skipped: "not a consumer course purchase" };
  if (session.payment_status !== "paid") return { skipped: `payment status ${session.payment_status}` };

  const course = consumerCourse(m.slug);
  if (!course) return { skipped: `unknown course "${m.slug ?? ""}"` };
  const userId = m.userId ?? "";
  if (!userId) return { skipped: "session carries no account" };

  const recorded = await prisma.consumerPurchase.findUnique({ where: { stripeSessionId: session.id }, select: { slug: true } });
  if (recorded) return { already: true, slug: recorded.slug };

  const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, email: true } });
  if (!user) return { skipped: "the account this was bought for no longer exists" };

  await grantPurchasedCourse(userId, course);

  const ticked = m.waiverConsentAt ? new Date(m.waiverConsentAt) : null;
  const waiverConsentAt = ticked && !Number.isNaN(ticked.getTime()) ? ticked : null;
  const amountPence = session.amount_total ?? course.pence;
  const buyerEmail = (session.customer_details?.email ?? session.customer_email ?? "").trim().toLowerCase();
  const paymentIntentId = typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id ?? null;
  try {
    await prisma.consumerPurchase.create({
      data: {
        userId,
        slug: course.slug,
        amountPence,
        currency: session.currency ?? "gbp",
        stripeSessionId: session.id,
        paymentIntentId,
        buyerEmail,
        waiverConsentAt,
      },
    });
  } catch (err) {
    /* Two deliveries of the same event racing each other: the other one
       wrote the row, and the grant above is idempotent. */
    if ((err as { code?: string } | null)?.code === "P2002") return { already: true, slug: course.slug };
    throw err;
  }
  await sendPurchaseEmails({ course, amountPence, paidAt: new Date(), waiverConsentAt, buyerEmail: buyerEmail || user.email, userId, stripeSessionId: session.id, live: session.livemode });
  return { granted: true, slug: course.slug, userId };
}

/* How long Stripe's own message gets before the page asks Stripe itself. */
const WEBHOOK_GRACE_SEC = 20;

/**
 * A buyer is back from Stripe and the webhook has still not told us. Ask
 * Stripe directly whether this checkout was paid, and if it was, give them
 * the course the same way the webhook does. The normal path stays the
 * webhook: this waits until the payment is WEBHOOK_GRACE_SEC old, and it
 * tells support, because a webhook that never arrives also leaves behind
 * every buyer who closed the page.
 *
 * Only for the account the checkout was made for, never for a payment that
 * has been refunded, and safe to repeat (fulfilConsumerSession). Never
 * throws: on any trouble the buyer keeps the waiting page.
 */
export async function fulfilIfWebhookIsLate(sessionId: string, userId: string, now: Date = new Date()): Promise<boolean> {
  if (!/^cs_[A-Za-z0-9_]+$/.test(sessionId) || !userId || !process.env.STRIPE_SECRET_KEY) return false;
  try {
    const session = await stripe().checkout.sessions.retrieve(sessionId, { expand: ["payment_intent.latest_charge"] }, { timeout: 5000, maxNetworkRetries: 0 });
    if (session.metadata?.product !== CONSUMER_PRODUCT || session.metadata?.userId !== userId || session.payment_status !== "paid") return false;
    const pi = session.payment_intent;
    const charge = pi && typeof pi !== "string" && pi.latest_charge && typeof pi.latest_charge !== "string" ? pi.latest_charge : null;
    if (!charge || charge.amount_refunded > 0 || now.getTime() / 1000 - charge.created < WEBHOOK_GRACE_SEC) return false;
    const result = await fulfilConsumerSession(session);
    if ("granted" in result) {
      await opsAlert({
        what: "A paid course was opened without Stripe's webhook",
        detail: { sessionId, slug: result.slug, userId, check: "Stripe dashboard, Webhooks: is the endpoint delivering checkout.session.completed?" },
      });
    }
    return "granted" in result || "already" in result;
  } catch (err) {
    console.error("[consumerCheckout] could not ask Stripe about a checkout", err instanceof Error ? err.message : err);
    return false;
  }
}

/** True when this checkout has been recorded for this account. */
export async function consumerPurchaseRecorded(sessionId: string, userId: string): Promise<boolean> {
  if (!sessionId || !userId) return false;
  const row = await prisma.consumerPurchase.findUnique({ where: { stripeSessionId: sessionId }, select: { userId: true } });
  return row?.userId === userId;
}
