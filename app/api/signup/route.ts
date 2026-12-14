import { NextResponse } from "next/server";
import { RULES, clientIp, hit, loginAllowed, loginFailed, rateKey, tooManyResponse } from "@/app/lib/rateLimit";
import bcrypt from "bcryptjs";
import { prisma } from "@/app/lib/prisma";
import { grantEntitlement } from "@/app/lib/entitlements";
import { TESTER_FREE_ACCESS } from "@/app/lib/launchSwitch";
import { emailTaken, findUserByEmail, normaliseEmail } from "@/app/lib/emailIdentity";
import { ACCOUNT_EXISTS_CODE } from "@/app/lib/existingAccount";

import { passwordProblem } from "@/app/lib/passwordPolicy";
import { cleanPreferredName, preferredNameProblem } from "@/app/lib/learnerName";

/* Launch policy: a fresh account signing up through a course's own
 * themed auth page gets that course for free, there and then, so they
 * land straight in it instead of bouncing to the catalogue. Scoped to
 * the consumer courses whose checkout already grants free during launch.
 * Cyber Pro ("cyberstart-pro") is included here FOR UAT so testers get
 * the full course (Acts 2-4 are entitlement-gated from Module 6 on) the
 * moment they sign up, instead of having to run the free purchase stub.
 * Desk Ready ("desk-ready") is in for the same reason: its pilot learner
 * tests the moment they sign up.
 * ⚠️ Flip cyberstart-pro and desk-ready back OUT (and let the purchase
 * flow be the only grant) once the £99 Stripe buy is live. */
/* Governed by the one launch switch (app/lib/launchSwitch.ts): flip
 * TESTER_FREE_ACCESS to false at launch and no signup grants anything. */
const FREE_ON_SIGNUP: ReadonlySet<string> = new Set([
  "cyber-heroes",
  "cyberexplorers",
  "cyberstart",
  "cyberstart-pro",
  "desk-ready",
]);

export async function POST(request: Request) {
  /* New accounts per IP, generous enough for a staff room setting up
     together, tight enough that a script cannot mint thousands. */
  const limited = await hit(rateKey("signup-ip", clientIp(request)), RULES.signupIp);
  if (!limited.ok) return tooManyResponse(limited);

  try {
    const { name, email: rawEmail, password, course, preferredName: rawPreferred } = await request.json();
    /* Stored trimmed and lowercased, and refused if any account already
       holds the address in any case (app/lib/emailIdentity.ts says why). */
    const email = normaliseEmail(rawEmail);

    if (!name || !email || !password) {
      return NextResponse.json(
        { error: "All fields are required" },
        { status: 400 }
      );
    }

    /* Optional: the name the workplace courses greet them by. Markup is
       stripped and an empty value stores nothing (app/lib/learnerName.ts). */
    const preferredBad = preferredNameProblem(rawPreferred);
    if (preferredBad) {
      return NextResponse.json({ error: preferredBad }, { status: 400 });
    }
    const preferredName = cleanPreferredName(rawPreferred);

    /* One rule for every place a password is set (app/lib/passwordPolicy.ts). */
    const weak = passwordProblem(password);
    if (weak) {
      return NextResponse.json({ error: weak }, { status: 400 });
    }

    /* One account owns every course (owner, 2026-12-09): an address that
       already has an account never gets a second one. With the right
       password this is the account holder signing up for another course,
       so say so and let the page sign them in; the course itself opens
       where it always does (requireCourse, or the buy page), not here.
       With the wrong password, or none on file, the page offers sign in
       and reset.
       The password check makes this a sign-in, so it sits behind the same
       counters as the sign-in form (app/lib/auth.ts): refused while the
       address or the IP has too many recent failures, and every miss
       counts against both. */
    if (await emailTaken(email)) {
      const ip = clientIp(request);
      const allowed = await loginAllowed(email, ip);
      if (!allowed.ok) return tooManyResponse(allowed);

      const existing = await findUserByEmail(email);
      if (existing?.hashedPassword && (await bcrypt.compare(password, existing.hashedPassword))) {
        return NextResponse.json({ existing: true }, { status: 200 });
      }
      await loginFailed(email, ip);
      return NextResponse.json(
        { error: "account-exists", code: ACCOUNT_EXISTS_CODE },
        { status: 409 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: { name, email, hashedPassword, preferredName },
    });

    /* Free course access on signup (see FREE_ON_SIGNUP note above).
     * Best-effort: the account is already created, so a failed grant
     * must not fail the signup — we log it and let the user land in the
     * catalogue rather than erroring. `grantEntitlement` itself verifies
     * the Product exists, so an unknown slug can't mint a bogus row. */
    if (TESTER_FREE_ACCESS && typeof course === "string" && FREE_ON_SIGNUP.has(course)) {
      try {
        await grantEntitlement(user.id, course, "MANUAL");
      } catch (grantError) {
        console.error("Signup free-grant failed:", course, grantError);
      }
    }

    return NextResponse.json(
      { message: "Account created", userId: user.id },
      { status: 201 }
    );
  } catch (error) {
    /* Log the full error server-side for Sentry + Vercel logs, but
     * surface a clearer hint to the client so a broken DATABASE_URL
     * or unrun migration isn't masked behind a generic message. */
    console.error("Signup error:", error);
    const message =
      error instanceof Error ? error.message : String(error);
    const isDbError =
      /database|prisma|connect|relation .* does not exist|ECONN|ENOTFOUND/i.test(
        message,
      );
    return NextResponse.json(
      {
        error: isDbError
          ? "We couldn't reach the account database. This is a server-side issue. Please contact support@algorithmx.co.uk."
          : "Something went wrong creating your account. Please try again.",
        ...(process.env.NODE_ENV !== "production" ? { detail: message } : {}),
      },
      { status: 500 }
    );
  }
}