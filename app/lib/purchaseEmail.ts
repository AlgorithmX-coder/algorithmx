/**
 * The two emails that follow a course one person has bought for themselves:
 * the buyer's confirmation, and a short "new sale" note to the ops address.
 * Sent once, by fulfilConsumerSession, when the purchase is first recorded.
 *
 * The confirmation is also the buyer's own record of the tick-box on the buy
 * page: its exact words and when it was ticked. It says no more about
 * cancelling or refunds than that box does.
 *
 * Tables and inline styles only, with a fixed width and button padding for
 * Outlook. Links go to the live site, whichever host took the payment.
 */
import { WAIVER_TEXT } from "@/app/lib/cancelWaiver";
import { formatPence, type ConsumerCourse } from "@/app/lib/consumerCatalogue";
import { opsAlert, OPS_ALERT_TO } from "@/app/lib/opsAlert";
import { sendEmail } from "@/app/lib/resend";

const SITE = "https://algorithmx.io";
const SUPPORT_EMAIL = "support@algorithmx.co.uk";
const UK = "Europe/London";

export interface PurchaseFacts {
  course: ConsumerCourse;
  amountPence: number;
  paidAt: Date;
  /** When the buyer ticked the box; null when the checkout carried no time. */
  waiverConsentAt: Date | null;
}

export interface SaleFacts extends PurchaseFacts {
  buyerEmail: string;
  userId: string;
  stripeSessionId: string;
  /** False for a payment made on Stripe's test keys. */
  live: boolean;
}

type Mail = { subject: string; html: string; text: string };

/** "1 January 2027" */
function ukDay(d: Date): string {
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: UK });
}

/** "1 January 2027 at 09:30, UK time" */
function ukMoment(d: Date): string {
  return `${ukDay(d)} at ${d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: UK })}, UK time`;
}

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);
}

export function purchaseConfirmationEmail(p: PurchaseFacts): Mail {
  const { course } = p;
  const amount = formatPence(p.amountPence);
  const start = `${SITE}${course.home}`;
  const subject = `Thank you for buying ${course.name}`;
  const intro = `Your payment has gone through and ${course.name} is on your account, ready to start.`;
  const facts: [string, string][] = [
    ["Course", course.name],
    ["Amount paid", amount],
    ["Date paid", ukDay(p.paidAt)],
    ["Payment", "One-off payment"],
    ["Access", "Lifetime access"],
  ];
  const signIn = "Sign in with the account you used to buy it.";
  const receipt = "Your card receipt comes separately, from Stripe.";
  const consent = p.waiverConsentAt
    ? {
        title: "Your cancellation record",
        ticked: `Before you paid, you ticked this box on ${ukMoment(p.waiverConsentAt)}:`,
        meaning: "This means you asked for the course to start straight away, and you acknowledged that you lose your 14-day right to cancel once it starts.",
      }
    : null;

  const text = [
    `Thank you for buying ${course.name}`,
    "",
    intro,
    "",
    ...facts.map(([k, v]) => `${k}: ${v}`),
    "",
    `Start ${course.name}: ${start}`,
    signIn,
    "",
    receipt,
    ...(consent ? ["", consent.title, consent.ticked, `"${WAIVER_TEXT}"`, consent.meaning] : []),
    "",
    `Questions? Email ${SUPPORT_EMAIL} and we will help.`,
    "",
    "AlgorithmX",
    SITE,
  ].join("\n");

  const FONT = "Inter,'Segoe UI',Helvetica,Arial,sans-serif";
  const MONO = "'JetBrains Mono',ui-monospace,Consolas,Menlo,monospace";
  const para = (html: string, margin: string, size = 16, colour = "#2b3346") => `<p style="margin:${margin};font:400 ${size}px/1.6 ${FONT};color:${colour}">${html}</p>`;
  const rows = facts
    .map(([k, v], i) => {
      const line = i ? "border-top:1px solid #d6e9ee;" : "";
      return `<tr><td style="${line}padding:11px 12px 11px 18px;font:400 15px/1.4 ${FONT};color:#4f5a6c">${esc(k)}</td><td align="right" style="${line}padding:11px 18px 11px 12px;font:700 15px/1.4 ${FONT};color:#0b1020">${esc(v)}</td></tr>`;
    })
    .join("");
  const record = consent
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 22px"><tr><td style="background:#f6f8fc;border:1px solid #d3dbe7;border-radius:14px;padding:18px 18px 16px">
        <h2 style="margin:0 0 8px;font:700 16px/1.3 'Space Grotesk',${FONT};color:#0b1020">${consent.title}</h2>
        ${para(consent.ticked, "0 0 8px", 14.5)}
        ${para(`<b>&ldquo;${esc(WAIVER_TEXT)}&rdquo;</b>`, "0 0 8px", 14.5, "#0b1020")}
        ${para(consent.meaning, "0", 14.5)}
      </td></tr></table>`
    : "";

  const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:#eef2f8">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#eef2f8" style="background:#eef2f8"><tr><td align="center" style="padding:34px 16px 40px">
  <!--[if mso]><table role="presentation" width="560" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px">
    <tr><td style="padding:0 4px 16px;font:700 15px/1.3 ${MONO};letter-spacing:2px;color:#14243a">ALGORITHMX</td></tr>
    <tr><td bgcolor="#0a9cc0" style="height:5px;line-height:5px;font-size:0;border-radius:20px 20px 0 0;background:#0a9cc0;background-image:linear-gradient(90deg,#0a9cc0 0%,#7c5cff 52%,#e01fb8 100%)">&nbsp;</td></tr>
    <tr><td bgcolor="#ffffff" style="background:#ffffff;border:1px solid #c9d2e0;border-top:0;border-radius:0 0 20px 20px;padding:32px 28px 26px">
      <h1 style="margin:0 0 12px;font:700 27px/1.2 'Space Grotesk',${FONT};letter-spacing:-.5px;color:#0b1020">Thank you for buying ${esc(course.name)}</h1>
      ${para(esc(intro), "0 0 22px")}
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px;background:#effbfd;border:1px solid #bfe3ea;border-radius:14px;border-collapse:separate">${rows}</table>
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 12px"><tr><td align="center" bgcolor="#0a7085" style="border-radius:999px;background:#0a7085;mso-padding-alt:16px 30px"><a href="${start}" style="display:inline-block;padding:16px 30px;font:600 16px/1.2 ${FONT};color:#ffffff;text-decoration:none;border-radius:999px">Start ${esc(course.name)}</a></td></tr></table>
      ${para(signIn, "0 0 24px", 14, "#4f5a6c")}
      ${record}
      ${para(receipt, "0 0 6px", 14.5)}
      ${para(`Questions? Email <a href="mailto:${SUPPORT_EMAIL}" style="color:#0a7085">${SUPPORT_EMAIL}</a> and we will help.`, "0", 14.5)}
    </td></tr>
    <tr><td style="padding:18px 6px 0;font:400 12.5px/1.6 ${FONT};color:#5b6578">AlgorithmX at <a href="${SITE}" style="color:#0a7085">algorithmx.io</a></td></tr>
  </table>
  <!--[if mso]></td></tr></table><![endif]-->
</td></tr></table>
</body>
</html>`;
  return { subject, html, text };
}

export function newSaleEmail(s: SaleFacts): Mail {
  const what = `${s.live ? "New sale" : "Test sale"}: ${s.course.name}, ${formatPence(s.amountPence)}`;
  const lines: [string, string][] = [
    ["Course", s.course.name],
    ["Amount", formatPence(s.amountPence)],
    ["Paid", ukMoment(s.paidAt)],
    ["Buyer", s.buyerEmail || "no address given"],
    ["Stripe checkout", s.stripeSessionId],
  ];
  const link = `${SITE}/admin/individuals/${encodeURIComponent(s.userId)}`;
  const text = `${what}\n\n${lines.map(([k, v]) => `${k}: ${v}`).join("\n")}\n\nTheir account: ${link}`;
  const rows = lines.map(([k, v]) => `<tr><td style="padding:4px 14px 4px 0;color:#5b6475;vertical-align:top;white-space:nowrap">${esc(k)}</td><td style="padding:4px 0;word-break:break-word">${esc(v)}</td></tr>`).join("");
  const html = `<div style="font-family:Inter,'Segoe UI',Helvetica,Arial,sans-serif;font-size:14px;line-height:1.5;color:#14161d;max-width:640px;margin:0 auto;padding:24px"><p style="font-size:16px;font-weight:600;margin:0 0 12px">${esc(what)}</p><table style="border-collapse:collapse">${rows}</table><p style="margin:18px 0 0"><a href="${esc(link)}" style="color:#0c6a84">Open their account</a></p></div>`;
  return { subject: `[AlgorithmX] ${what}`, html, text };
}

/**
 * Send both. Never throws: the course is already the buyer's, so an email
 * that does not go is logged and support is told, and the purchase stands.
 */
export async function sendPurchaseEmails(s: SaleFacts): Promise<void> {
  await Promise.all([sendConfirmation(s), sendSaleNote(s)]);
}

async function sendConfirmation(s: SaleFacts): Promise<void> {
  try {
    if (!s.buyerEmail) throw new Error("no buyer address");
    const mail = purchaseConfirmationEmail(s);
    await sendEmail({ to: s.buyerEmail, subject: mail.subject, html: mail.html, text: mail.text, replyTo: SUPPORT_EMAIL });
  } catch (err) {
    console.error("[purchase-email] confirmation did not send", s.stripeSessionId, err instanceof Error ? err.message : err);
    await opsAlert({
      what: "A purchase confirmation email did not send",
      detail: { course: s.course.name, to: s.buyerEmail, userId: s.userId, stripeSessionId: s.stripeSessionId, next: "The course is on their account. Send them their confirmation by hand." },
      error: err,
    }).catch(() => undefined);
  }
}

async function sendSaleNote(s: SaleFacts): Promise<void> {
  try {
    const mail = newSaleEmail(s);
    await sendEmail({ to: OPS_ALERT_TO, subject: mail.subject, html: mail.html, text: mail.text });
  } catch (err) {
    /* The confirmation raises the alert; a note that cannot be sent is only logged. */
    console.error("[purchase-email] sale note did not send", s.stripeSessionId, err instanceof Error ? err.message : err);
  }
}
