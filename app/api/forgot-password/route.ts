import { NextResponse } from "next/server";
import { RULES, clientIp, hit, rateKey, tooManyResponse } from "@/app/lib/rateLimit";
import crypto from "node:crypto";
import { prisma } from "@/app/lib/prisma";
import { sendEmail, passwordResetTemplate } from "@/app/lib/resend";
import { resetPathFor } from "@/app/lib/courseResetPath";
import { findUserByEmail, normaliseEmail } from "@/app/lib/emailIdentity";

/**
 * POST /api/forgot-password
 *
 * Body: { email: string, course?: string }
 *
 * `course` (optional, a catalog slug) only picks which page the emailed
 * link opens: that course's own reset page from a fixed allowlist, else the
 * generic /reset-password (app/lib/courseResetPath.ts).
 *
 * Generates a single-use password-reset token, stores its SHA-256 hash
 * in the DB (so a leaked DB can't reuse live tokens), and emails the
 * raw token in a reset link.
 *
 * Always returns 200 OK regardless of whether the email exists - this
 * prevents user-enumeration via the response code.  The user-facing UI
 * shows "if an account exists, a link is on its way" either way.
 *
 * Tokens expire after 60 minutes.
 */

export const runtime = "nodejs";

const EXPIRY_MINUTES = 60;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function sha256(input: string): string {
  return crypto.createHash("sha256").update(input).digest("hex");
}

export async function POST(req: Request) {
  /* Without these, anyone could flood a stranger's inbox with reset emails
     by pressing the button in a loop. Per IP first, then per address. */
  const byIp = await hit(rateKey("forgot-ip", clientIp(req)), RULES.forgotIp);
  if (!byIp.ok) return tooManyResponse(byIp);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: true });
  }

  const { email: rawEmail, course } = (body ?? {}) as { email?: string; course?: unknown };
  const email = normaliseEmail(rawEmail);
  if (!email || !EMAIL_RE.test(email)) {
    // Same generic 200 - don't leak whether validation failed vs the
    // user not existing.
    return NextResponse.json({ ok: true });
  }

  /* Counted whether or not an account exists, so the answer is the same
     either way and says nothing about who has one. */
  const byEmail = await hit(rateKey("forgot-email", email), RULES.forgotEmail);
  if (!byEmail.ok) return tooManyResponse(byEmail);

  // Look up user - silent if not found.
  const user = await findUserByEmail(email);

  if (!user) {
    // No-op response - same shape so attackers can't enumerate.
    return NextResponse.json({ ok: true });
  }

  // Generate a 32-byte token, encode to URL-safe base64 (43 chars).
  // The DB stores only the SHA-256 hash; the raw token only ever
  // travels in the email link.
  const rawToken = crypto.randomBytes(32).toString("base64url");
  const tokenHash = sha256(rawToken);
  const expiresAt = new Date(Date.now() + EXPIRY_MINUTES * 60 * 1000);

  await prisma.passwordResetToken.create({
    data: { tokenHash, userId: user.id, expiresAt },
  });

  // Build absolute URL.  NEXTAUTH_URL is set on Vercel; in dev we
  // fall back to the request's origin header.
  const origin =
    process.env.NEXTAUTH_URL ??
    req.headers.get("origin") ??
    "http://localhost:3000";
  const resetUrl = `${origin}${resetPathFor(course)}?token=${rawToken}`;

  const tpl = passwordResetTemplate({
    resetUrl,
    expiryMinutes: EXPIRY_MINUTES,
    school: course === "cyber-school",
  });

  try {
    await sendEmail({
      to: user.email,
      subject: tpl.subject,
      html: tpl.html,
      text: tpl.text,
    });
  } catch (err) {
    // Send failure is logged inside `sendEmail`; we still return ok=true
    // so we don't leak any signal to the caller.
    // eslint-disable-next-line no-console
    console.error("[forgot-password] email send failed", err);
  }

  return NextResponse.json({ ok: true });
}
