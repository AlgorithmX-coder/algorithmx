import { Resend } from "resend";
import { mailboxFor, SUPPORT_FROM } from "./mailSenders";
import { schoolMail } from "./schoolMail";

/**
 * Server-side Resend SDK singleton.
 *
 * Lives outside `app/` route handlers so it's only ever instantiated
 * once per server process.  RESEND_API_KEY is required in any environment
 * that actually sends mail; in dev without the key set we fall back to
 * console-logging the message so the password-reset flow still works
 * end-to-end on localhost.
 */

const globalForResend = globalThis as unknown as { resend: Resend | undefined };

function getResend(): Resend | null {
  if (globalForResend.resend) return globalForResend.resend;
  const key = process.env.RESEND_API_KEY;
  if (!key) return null;
  const client = new Resend(key);
  if (process.env.NODE_ENV !== "production") {
    globalForResend.resend = client;
  }
  return client;
}

/* ─── Configuration ─────────────────────────────────────────────────── */

/** Verified sender - must match a domain you've added + verified in Resend. */
export const FROM_ADDRESS =
  process.env.RESEND_FROM ?? SUPPORT_FROM;

/* ─── Templated emails ──────────────────────────────────────────────── */

export interface SendOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
  /** Reply-to override. Defaults to the mailbox that goes with the sender
   *  (mailSenders.ts), because the sender itself is not an inbox. */
  replyTo?: string;
  /** Files to attach, such as an invoice PDF. */
  attachments?: { filename: string; content: Buffer }[];
  /** Sender override, for an email that should come from another address on
   *  the same verified domain (school emails come from admissions@). */
  from?: string;
}

/**
 * Send a transactional email via Resend.
 *
 * In dev without RESEND_API_KEY: logs to console and returns ok-without-id
 * so the calling flow continues. Production callers should treat a null
 * id as a genuine send (it isn't) only in dev - do not rely on it for
 * real receipts.
 */
export async function sendEmail(opts: SendOptions): Promise<{ id: string | null }> {
  const client = getResend();
  const from = opts.from ?? FROM_ADDRESS;
  const replyTo = opts.replyTo ?? mailboxFor(from);

  if (!client) {
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        "RESEND_API_KEY is not set - cannot send email in production",
      );
    }
    // Dev fallback so the rest of the flow can be exercised.
    // eslint-disable-next-line no-console
    console.log("\n[resend:dev-fallback] Email would have been sent:");
    // eslint-disable-next-line no-console
    console.log(`  To:      ${opts.to}`);
    // eslint-disable-next-line no-console
    console.log(`  From:    ${from}`);
    // eslint-disable-next-line no-console
    console.log(`  Reply:   ${replyTo}`);
    // eslint-disable-next-line no-console
    console.log(`  Subject: ${opts.subject}`);
    // eslint-disable-next-line no-console
    console.log(`  HTML:\n${opts.html}\n`);
    return { id: null };
  }

  const { data, error } = await client.emails.send({
    from,
    to: opts.to,
    subject: opts.subject,
    html: opts.html,
    text: opts.text,
    replyTo,
    ...(opts.attachments?.length ? { attachments: opts.attachments } : {}),
  });

  if (error) {
    // Don't leak the API error verbatim to callers - log + rethrow generic.
    // eslint-disable-next-line no-console
    console.error("[resend] send failed", error);
    throw new Error("Email send failed");
  }
  return { id: data?.id ?? null };
}

/* ─── Specific templates ─────────────────────────────────────────────── */

export function passwordResetTemplate(args: {
  resetUrl: string;
  expiryMinutes: number;
  /** Asked for from the school door: the school letterhead. */
  school?: boolean;
}): { subject: string; html: string; text: string } {
  const { resetUrl, expiryMinutes } = args;
  const subject = "Reset your AlgorithmX password";
  const text = [
    "Hi,",
    "",
    "You asked to reset your AlgorithmX password.",
    "",
    `Open this link within ${expiryMinutes} minutes to set a new password:`,
    resetUrl,
    "",
    "If you didn't request this, you can safely ignore this email - your password won't change.",
    "",
    "AlgorithmX",
  ].join("\n");

  if (args.school) {
    const html = schoolMail({
      eyebrow: "Password reset",
      headline: "Reset your password",
      body: [`You asked to reset your AlgorithmX password. Press the button to choose a new one. The link works for ${expiryMinutes} minutes.`],
      button: "Choose a new password",
      link: resetUrl,
      after: "Did not ask for this? Ignore this email and your password stays as it is.",
    });
    return { subject, html, text };
  }

  // Inline-styled HTML so it renders cleanly in every mail client.  No
  // images, no external CSS.  Cyber palette stays consistent with the
  // rest of the brand.
  const html = `
<!doctype html>
<html>
  <head>
    <meta name="viewport" content="width=device-width">
    <title>${subject}</title>
  </head>
  <body style="margin:0;padding:0;background:#04050d;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background:#04050d;padding:40px 20px;">
      <tr>
        <td align="center">
          <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:520px;background:#0f1530;border-radius:18px;overflow:hidden;border:1px solid rgba(125,240,255,0.32);">
            <tr>
              <td style="padding:32px 32px 8px 32px;">
                <div style="font-size:11px;letter-spacing:5px;text-transform:uppercase;color:#7df0ff;font-weight:800;font-family:ui-monospace,'JetBrains Mono',Menlo,monospace;margin-bottom:14px;">
                  &#9674; Password Reset &#9674;
                </div>
                <h1 style="margin:0 0 12px 0;font-size:24px;line-height:1.25;color:#e8edff;font-weight:900;letter-spacing:-0.5px;">
                  Reset your password
                </h1>
                <p style="margin:0 0 20px 0;font-size:15px;line-height:1.6;color:#c5cdf0;">
                  You asked to reset your AlgorithmX password. Click the button below to choose a new one. This link expires in <strong style="color:#7df0ff;">${expiryMinutes} minutes</strong>.
                </p>
                <p style="margin:0 0 28px 0;text-align:center;">
                  <a href="${resetUrl}" style="display:inline-block;background:linear-gradient(135deg,#00e5ff,#7c5cff);color:#080a16;font-weight:900;text-decoration:none;padding:14px 32px;border-radius:999px;font-size:15px;letter-spacing:1px;text-transform:uppercase;">
                    Reset Password
                  </a>
                </p>
                <p style="margin:0 0 12px 0;font-size:13px;line-height:1.55;color:rgba(197,205,240,0.78);">
                  Or copy this link into your browser:
                </p>
                <p style="margin:0 0 22px 0;font-size:12px;font-family:ui-monospace,'JetBrains Mono',Menlo,monospace;word-break:break-all;color:#7df0ff;background:rgba(0,229,255,0.06);padding:10px 14px;border-radius:10px;border:1px solid rgba(125,240,255,0.18);">
                  ${resetUrl}
                </p>
                <p style="margin:0;font-size:13px;line-height:1.6;color:rgba(197,205,240,0.65);">
                  Didn&rsquo;t request this? You can safely ignore this email. Your password won&rsquo;t change.
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:18px 32px;background:rgba(8,10,22,0.6);border-top:1px solid rgba(125,240,255,0.12);">
                <p style="margin:0;font-size:12px;color:rgba(197,205,240,0.55);">
                  AlgorithmX &middot; <a href="https://algorithmx.io" style="color:#7df0ff;text-decoration:none;">algorithmx.io</a>
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { subject, html, text };
}

/* The code that proves a new account's address (app/lib/pendingSignup.ts).
 * On the bright ground, like the rest of the front door. Nothing the person
 * typed is in it: anybody can type anybody's address into the form, so this
 * email must never carry words a stranger chose. */
export function signupCodeTemplate(args: { code: string; expiryMinutes: number; existing?: boolean }): { subject: string; html: string; text: string } {
  const { code, expiryMinutes, existing = false } = args;
  /* An address with an account already: the code adds the course to it and
     sets the password just typed, so the email says both, and says what to
     do if it was not them. */
  const lead = existing
    ? "Type this code into the sign-up page to add the course to your AlgorithmX account. The password you just chose will become your password."
    : "Type this code into the sign-up page to finish creating your AlgorithmX account.";
  const ignore = existing
    ? "Did not ask for this? Ignore this email. Nothing changes and your password stays the same."
    : "Did not sign up? Ignore this email and no account will be created.";
  const spaced = `${code.slice(0, 3)} ${code.slice(3)}`;
  const subject = `${code} is your AlgorithmX code`;
  const text = [
    "Confirm your email",
    "",
    `Your code is ${code}`,
    "",
    `${lead} It works for ${expiryMinutes} minutes.`,
    "",
    "We will never ask you for this code by phone or message. Do not share it with anyone.",
    "",
    ignore,
    "",
    "AlgorithmX",
  ].join("\n");

  const FONT = "Inter,'Segoe UI',Helvetica,Arial,sans-serif";
  const MONO = "'JetBrains Mono',ui-monospace,Consolas,Menlo,monospace";
  const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>${subject}</title></head>
<body style="margin:0;padding:0;background:#eef2f8">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#eef2f8"><tr><td align="center" style="padding:34px 16px 40px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px">
    <tr><td style="padding:0 4px 16px;font:700 15px/1.3 ${MONO};letter-spacing:2px;color:#14243a">ALGORITHMX</td></tr>
    <tr><td style="height:5px;line-height:5px;font-size:0;border-radius:20px 20px 0 0;background:#0a9cc0;background-image:linear-gradient(90deg,#0a9cc0 0%,#7c5cff 52%,#e01fb8 100%)">&nbsp;</td></tr>
    <tr><td style="background:#ffffff;border:1px solid #c9d2e0;border-top:0;border-radius:0 0 20px 20px;padding:34px 34px 28px">
      <h1 style="margin:0 0 12px;font:700 27px/1.15 'Space Grotesk',${FONT};letter-spacing:-.5px;color:#0b1020">Confirm your email</h1>
      <p style="margin:0 0 22px;font:400 16px/1.6 ${FONT};color:#2b3346">${lead}</p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 22px"><tr><td align="center" style="background:#effbfd;border:1px solid #bfe3ea;border-radius:14px;padding:22px 12px;font:700 38px/1 ${MONO};letter-spacing:6px;color:#075464">${spaced}</td></tr></table>
      <p style="margin:0 0 14px;font:400 15px/1.6 ${FONT};color:#2b3346">It works for <b>${expiryMinutes} minutes</b>. We will never ask you for it by phone or message, so do not share it with anyone.</p>
      <p style="margin:0;font:400 14px/1.6 ${FONT};color:#4f5a6c">${ignore}</p>
    </td></tr>
    <tr><td style="padding:18px 6px 0;font:400 12.5px/1.6 ${FONT};color:#5b6578">AlgorithmX &middot; <a href="https://algorithmx.io" style="color:#0a7085">algorithmx.io</a></td></tr>
  </table>
</td></tr></table>
</body>
</html>`;
  return { subject, html, text };
}
