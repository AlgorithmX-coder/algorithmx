import { NextResponse } from "next/server";
import { RULES, clientIp, hit, peek, rateKey, tooManyResponse } from "@/app/lib/rateLimit";
import { grantEntitlement } from "@/app/lib/entitlements";
import { TESTER_FREE_ACCESS } from "@/app/lib/launchSwitch";
import { ACCOUNT_EXISTS_CODE } from "@/app/lib/existingAccount";
import { finishSignup } from "@/app/lib/pendingSignup";
import { CODE_ERRORS } from "@/app/lib/signupCode";
import { FREE_ON_SIGNUP } from "../freeOnSignup";

/* POST /api/signup/verify  { id, code }
 * The second half of signing up: `id` is what /api/signup answered with,
 * `code` the six digits emailed to the address. Right, and the account is
 * created, already confirmed; until then there is no account. */

export const runtime = "nodejs";

export async function POST(request: Request) {
  /* Each code allows five tries; this stops one machine working through
     many sign-ups. Only wrong codes count. */
  const failKey = rateKey("signup-code-fail-ip", clientIp(request));
  const allowed = await peek(failKey, RULES.signupCodeFailIp);
  if (!allowed.ok) return tooManyResponse(allowed);

  const body = (await request.json().catch(() => null)) as { id?: unknown; code?: unknown } | null;
  if (typeof body?.id !== "string" || !body.id) {
    return NextResponse.json({ error: CODE_ERRORS.gone, reason: "gone" }, { status: 410 });
  }

  try {
    const r = await finishSignup(body.id, body.code);
    if (!r.ok) {
      if (r.why === "exists") {
        return NextResponse.json({ error: "account-exists", code: ACCOUNT_EXISTS_CODE }, { status: 409 });
      }
      if (r.why === "wrong" || r.why === "spent") await hit(failKey, RULES.signupCodeFailIp);
      const tail = r.why === "wrong" && r.left <= 2 ? ` ${r.left} ${r.left === 1 ? "try" : "tries"} left.` : "";
      return NextResponse.json({ error: CODE_ERRORS[r.why] + tail, reason: r.why }, { status: r.why === "gone" ? 410 : 400 });
    }

    /* Free course access on signup (see freeOnSignup.ts). Best-effort: the
     * account is already created, so a failed grant must not fail the
     * signup. `grantEntitlement` itself verifies the Product exists, so an
     * unknown slug can't mint a bogus row. */
    if (TESTER_FREE_ACCESS && r.course && FREE_ON_SIGNUP.has(r.course)) {
      try {
        await grantEntitlement(r.userId, r.course, "MANUAL");
      } catch (grantError) {
        console.error("Signup free-grant failed:", r.course, grantError);
      }
    }
    return NextResponse.json({ message: r.existing ? "Course added" : "Account created", userId: r.userId }, { status: 201 });
  } catch (error) {
    console.error("Signup verify error:", error);
    return NextResponse.json({ error: "Something went wrong creating your account. Please try again." }, { status: 500 });
  }
}
