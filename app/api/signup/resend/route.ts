import { NextResponse } from "next/server";
import { RULES, clientIp, hit, rateKey, tooManyResponse } from "@/app/lib/rateLimit";
import { pendingEmail, resendCode } from "@/app/lib/pendingSignup";
import { CODE_ERRORS } from "@/app/lib/signupCode";

/* POST /api/signup/resend  { id }
 * Emails a fresh code for a sign-up already under way. It only ever goes to
 * the address the sign-up started with, and the last code stops working. */

export const runtime = "nodejs";

export async function POST(request: Request) {
  const byIp = await hit(rateKey("signup-resend-ip", clientIp(request)), RULES.signupResendIp);
  if (!byIp.ok) return tooManyResponse(byIp);

  const body = (await request.json().catch(() => null)) as { id?: unknown } | null;
  const id = typeof body?.id === "string" ? body.id : "";

  try {
    const email = id ? await pendingEmail(id) : null;
    if (!email) return NextResponse.json({ error: CODE_ERRORS.gone, reason: "gone" }, { status: 410 });

    const byEmail = await hit(rateKey("signup-code-email", email), RULES.signupCodeEmail);
    if (!byEmail.ok) return tooManyResponse(byEmail, CODE_ERRORS.maxSends);

    const r = await resendCode(id);
    if (r === "sent") return NextResponse.json({ ok: true });
    if (r === "gone") return NextResponse.json({ error: CODE_ERRORS.gone, reason: "gone" }, { status: 410 });
    if (r === "max") return NextResponse.json({ error: CODE_ERRORS.maxSends }, { status: 429 });
    return NextResponse.json({ error: CODE_ERRORS.notSent }, { status: 502 });
  } catch (error) {
    console.error("Signup resend error:", error);
    return NextResponse.json({ error: CODE_ERRORS.notSent }, { status: 500 });
  }
}
