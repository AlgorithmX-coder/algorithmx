/**
 * /purchase/[slug]: where one person buys one course for themselves.
 *
 *   1. buy (checkout open, or staff while it is shut). An order summary at
 *      the catalogue price and the 14-day cancellation tick.
 *      The button creates a Stripe Checkout Session (./actions.ts); nothing
 *      is granted here. The Stripe webhook writes the PURCHASE entitlement
 *      once the payment clears (app/lib/consumerCheckout.ts).
 *
 *   2. opens soon (checkout shut, everyone but staff). Calm, and grants
 *      nothing. CONSUMER_CHECKOUT_OPEN in app/lib/launchSwitch.ts.
 *
 *   3. success (?status=success). Shown only to someone who now holds the
 *      course. A buyer back from Stripe before the webhook has landed sees
 *      a short "setting up" view that refreshes itself, never a promise.
 *
 * Requires sign-in: a signed-out visitor goes to the course's own sign-up
 * with a callback here. Someone who already holds the course is sent
 * straight into it.
 */

import { CATALOGUE } from "@/app/lib/courseIntent";
import { auth } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";
import { hasEntitlement } from "@/app/lib/entitlements";
import { FIRM_BUY_PATH, isFirmProduct } from "@/app/lib/cyberSecured";
import { consumerCourse, formatPence, purchasePath, type ConsumerCourse } from "@/app/lib/consumerCatalogue";
import { consumerPurchaseRecorded, fulfilIfWebhookIsLate } from "@/app/lib/consumerCheckout";
import { CONSUMER_CHECKOUT_OPEN } from "@/app/lib/launchSwitch";
import { neverAskedToPay } from "@/app/lib/courseAccess";
import { isStaffUser } from "@/app/lib/aiClearedStaff";
import { redirect } from "next/navigation";
import Link from "next/link";
import BuyFrame from "./BuyFrame";
import { buyTheme } from "./buyTheme";
import BuyForm from "./BuyForm";
import AwaitPayment from "./AwaitPayment";
import PaidScene from "./PaidScene";
import { startCheckoutAction, staffRetestAction } from "./actions";
import PlausibleGoal from "@/app/components/PlausibleGoal";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ status?: string; error?: string; session_id?: string; retest?: string }>;
}

type ProductView = { slug: string; name: string; emoji: string; duration: string };

export default async function PurchasePage({ params, searchParams }: PageProps) {
  const { slug: rawSlug } = await params;
  const { status, error, session_id: sessionId, retest } = await searchParams;
  const slug = decodeURIComponent(rawSlug);

  /* Only the owner's price list is for sale here. The firm licence itself
   * (Cyber Secured) is sold to firms on /corporate. Checked before sign-in,
   * since nobody needs an account to be told that. */
  const course = consumerCourse(slug);
  if (!course) {
    if (isFirmProduct(slug)) redirect(FIRM_BUY_PATH);
    redirect(CATALOGUE);
  }
  const here = purchasePath(course.slug);

  /* ──────────────────── auth ──────────────────── */
  const session = await auth();
  if (!session?.user?.id) {
    redirect(`${course.signUp}?callbackUrl=${encodeURIComponent(here)}`);
  }
  const userId = session.user.id;

  /* ──────────────────── product ──────────────────── */
  const product = await prisma.product.findUnique({
    where: { slug: course.slug },
    select: { slug: true, name: true, emoji: true, duration: true },
  });
  if (!product) redirect(CATALOGUE);

  /* ──────────────────── state routing ──────────────────── */
  const owned = await hasEntitlement(userId, course.slug);

  if (status === "success") {
    if (owned) return <SuccessView course={course} product={product} email={session.user.email ?? ""} />;
    /* Back from Stripe, webhook not landed yet: wait for it. Anything else
       (a typed URL, a cancelled payment) goes back to the buy page. */
    if (sessionId && !(await consumerPurchaseRecorded(sessionId, userId))) {
      /* The page asks again every few seconds; once the payment is old
         enough for the webhook to be late, this asks Stripe itself. */
      if ((await fulfilIfWebhookIsLate(sessionId, userId)) && (await hasEntitlement(userId, course.slug))) return <SuccessView course={course} product={product} email={session.user.email ?? ""} />;
      return <Processing course={course} />;
    }
    redirect(here);
  }

  /* Staff trying the checkout on an account that already holds the course:
     offer to take their own tester access off first. Staff only. */
  if (owned && retest === "1" && (await isStaffUser(userId))) return <StaffRetest course={course} />;

  // Already theirs: nothing to sell, straight inside the course.
  if (owned) redirect(course.home);

  const staff = await isStaffUser(userId);
  /* A school pupil, or someone whose company seat covers this course, is
     never shown a price. Staff still are, to test the checkout. */
  const instead = staff ? null : await neverAskedToPay(userId, course.slug, course.workplace);
  if (instead) redirect(instead);

  if (!CONSUMER_CHECKOUT_OPEN && !staff) return <OpensSoon course={course} product={product} />;

  return (
    <BuyView
      course={course}
      product={product}
      email={session.user.email ?? ""}
      error={error === "consent" || error === "unavailable" ? error : null}
      preview={!CONSUMER_CHECKOUT_OPEN}
    />
  );
}

/* ─────────────────────────────────────────────────────────────────────
   STATE 1: buy
   In the course's own frame (buyTheme.ts): what the payment buys on the
   left, the order and the payment on the right.
   ──────────────────────────────────────────────────────────────────── */

const ERRORS: Record<"consent" | "unavailable", string> = {
  consent: "Tick the box to start your course straight away, then press pay.",
  unavailable: "Checkout did not open just then. Please try again in a moment.",
};

const TICK = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12.5l4.2 4L19 7" />
  </svg>
);

/* The seal over the paid screen: a ring that draws itself round a tick. */
const SEAL = (
  <div className="bx-seal-won" aria-hidden="true">
    <i className="bx-seal-pulse" />
    <i className="bx-seal-pulse late" />
    <svg viewBox="0 0 120 120" fill="none">
      <circle className="orbit" cx="60" cy="60" r="56" strokeWidth="1" strokeDasharray="1.5 9" strokeLinecap="round" />
      <circle className="track" cx="60" cy="60" r="45" strokeWidth="1.5" />
      <circle className="ring" cx="60" cy="60" r="45" strokeWidth="2.5" strokeLinecap="round" pathLength="100" transform="rotate(-90 60 60)" />
      <circle className="core" cx="60" cy="60" r="35" />
      <path className="tick" d="M44 61.5l11 10.5 21-23" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" pathLength="100" />
      <path className="notch" d="M60 1v7M60 112v7M1 60h7M112 60h7" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  </div>
);

const ARROW = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

const SHIELD = (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 2l8 3v6c0 5-3.5 8-8 11-4.5-3-8-6-8-11V5l8-3z M9 12l2 2 4-4" />
  </svg>
);

/* The left column on the Night Console: who it is for, what is in it, and
   the accreditation its certificate carries. */
function Summary({ course }: { course: ConsumerCourse }) {
  const theme = buyTheme(course.slug);
  return (
    <>
      <p className="bx-who">{theme.who}</p>
      <ul className="bx-points">
        {theme.points.map((p) => (
          <li key={p}>
            {TICK}
            <span>{p}</span>
          </li>
        ))}
      </ul>
      <div className="bx-seal">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={theme.seal.src} width={60} height={60} alt="" />
        <p>
          <b>{theme.seal.label}</b>
          <span>certificate</span>
        </p>
      </div>
    </>
  );
}

function BuyView({
  course,
  email,
  error,
  preview,
}: {
  course: ConsumerCourse;
  product: ProductView;
  email: string;
  error: "consent" | "unavailable" | null;
  preview: boolean;
}) {
  const price = formatPence(course.pence);
  const theme = buyTheme(course.slug);
  return (
    <BuyFrame skin={theme.skin} course={theme.key} title={theme.title} sub={course.line} summary={<Summary course={course} />}>
      <article data-purchase-state="buy" className="bx-order">
        <p className="bx-eyebrow">Your order</p>
        <div className="bx-row">
          <span>{course.name}</span>
          <span>{ageLabel(course.ages)}</span>
        </div>
        <div className="bx-total">
          <span>
            <b>Total today</b>
            One payment, lifetime access
          </span>
          <strong data-price-pence={course.pence}>{price}</strong>
        </div>

        {error && (
          <p role="alert" className="bx-alert">
            {ERRORS[error]}
          </p>
        )}

        <BuyForm action={startCheckoutAction.bind(null, course.slug)} price={price} course={course.slug} skin={theme.skin} />

        <p className="bx-small">
          {SHIELD}
          <span>Payment is handled securely by Stripe. Your receipt goes to {email || "the address on your account"}.</span>
        </p>

        {preview && (
          <p data-staff-preview className="bx-small bx-warn">
            Staff preview: checkout is open to staff only until launch.
          </p>
        )}
      </article>
    </BuyFrame>
  );
}

/* ─────────────────────────────────────────────────────────────────────
   STATE 2: buying opens soon
   Nothing is sold or granted here. A signed-in visitor who does not own
   the course is told, calmly, that buying is not open yet.
   ──────────────────────────────────────────────────────────────────── */

function OpensSoon({ course }: { course: ConsumerCourse; product: ProductView }) {
  const price = formatPence(course.pence);
  const theme = buyTheme(course.slug);
  return (
    <BuyFrame
      skin={theme.skin}
      course={theme.key}
      title="Buying opens soon"
      sub={course.line}
      summary={<Summary course={course} />}
      foot={
        <Link href={CATALOGUE} className="bx-link">
          See all courses
        </Link>
      }
    >
      <article data-purchase-state="opens-soon" className="bx-order">
        <p role="status" className="bx-panel">
          We are getting checkout ready. Soon you will be able to buy {course.name} here, once, for {price}. Nothing has been
          charged and nothing on your account has changed.
        </p>
        <Link href={course.landing} className={buttonClass(theme.skin)}>
          Back to {course.name}
        </Link>
      </article>
    </BuyFrame>
  );
}

/* ─────────────────────────────────────────────────────────────────────
   STAFF ONLY: try the checkout on your own account
   ──────────────────────────────────────────────────────────────────── */

function StaffRetest({ course }: { course: ConsumerCourse }) {
  const theme = buyTheme(course.slug);
  return (
    <BuyFrame
      skin={theme.skin}
      course={theme.key}
      title={`Test buying ${course.name}`}
      sub="Staff only. Your account already holds this course. Press the button to take your own tester access off, then you will see the buy page as a new customer does. A course you have paid for is never removed."
    >
      <section data-purchase-state="staff-retest" className="bx-order">
        <form action={staffRetestAction.bind(null, course.slug)}>
          <button type="submit" className={buttonClass(theme.skin)}>
            Remove my tester access
          </button>
        </form>
      </section>
    </BuyFrame>
  );
}

/* ─────────────────────────────────────────────────────────────────────
   STATE 3: paid, waiting for Stripe's confirmation to land
   ──────────────────────────────────────────────────────────────────── */

function Processing({ course }: { course: ConsumerCourse }) {
  const theme = buyTheme(course.slug);
  return (
    <BuyFrame
      skin={theme.skin}
      course={theme.key}
      title={`Setting up ${course.name}`}
      sub="Thank you. Your payment is going through and your course opens here in a few seconds. There is no need to pay again."
    >
      <section data-purchase-state="processing" role="status" aria-live="polite" className="bx-order">
        <div className="bx-wait" aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
        <AwaitPayment />
      </section>
    </BuyFrame>
  );
}

/* ─────────────────────────────────────────────────────────────────────
   STATE 4: success (the entitlement is already written)
   ──────────────────────────────────────────────────────────────────── */

function SuccessView({ course, email }: { course: ConsumerCourse; product: ProductView; email: string }) {
  const theme = buyTheme(course.slug);
  return (
    <>
      <PlausibleGoal name="Purchase" props={{ course: course.slug }} revenuePence={course.pence} once={`purchase:${course.slug}`} />
      <BuyFrame
        skin={theme.skin}
        course={theme.key}
        title={`${course.name} is yours`}
        sub="Lifetime access starts now. Your receipt is on its way to your inbox."
      >
        <PaidScene course={theme.key} seal={SEAL} />
        <section data-purchase-state="success" role="status" aria-live="polite" className="bx-order bx-won">
          <p className="bx-done">
            {TICK}
            <span>Payment received</span>
          </p>
          <dl className="bx-pass">
            <i className="bx-pass-c tl" aria-hidden="true" />
            <i className="bx-pass-c tr" aria-hidden="true" />
            <i className="bx-pass-c bl" aria-hidden="true" />
            <i className="bx-pass-c br" aria-hidden="true" />
            <div>
              <dt>Course</dt>
              <dd>{course.name}</dd>
            </div>
            <div>
              <dt>Access</dt>
              <dd>Lifetime</dd>
            </div>
            <div>
              <dt>Certificate</dt>
              <dd>{theme.seal.label}</dd>
            </div>
            <div>
              <dt>Receipt sent to</dt>
              <dd className="bx-pass-mail">{email || "your inbox"}</dd>
            </div>
          </dl>
          <Link href={course.home} className={`${buttonClass(theme.skin)} bx-go`}>
            <span>Start {course.name}</span>
            {ARROW}
          </Link>
        </section>
      </BuyFrame>
    </>
  );
}

/* ─────────────────────────────────────────────────────────────────────
   Helpers
   ──────────────────────────────────────────────────────────────────── */

/* The course frame's own main button. */
function buttonClass(skin: "night" | "door") {
  return skin === "door" ? "r8-btn wide bx-linkbtn" : "na1-btn bx-linkbtn";
}

/* "Ages 6 to 9", "Ages 18+", but "Adults" on its own. */
function ageLabel(range: string) {
  return /^\d/.test(range) ? `Ages ${range}` : range;
}
