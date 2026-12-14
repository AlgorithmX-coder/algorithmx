import { NextResponse } from "next/server";
import { RULES, clientIp, hit, loginAllowed, loginFailed, rateKey, tooManyResponse } from "@/app/lib/rateLimit";
import bcrypt from "bcryptjs";
import { emailTaken, findUserByEmail, normaliseEmail } from "@/app/lib/emailIdentity";
import { ACCOUNT_EXISTS_CODE } from "@/app/lib/existingAccount";
import { startSignup } from "@/app/lib/pendingSignup";
import { CODE_ERRORS } from "@/app/lib/signupCode";
import { passwordProblem } from "@/app/lib/passwordPolicy";
import { cleanPreferredName, preferredNameProblem } from "@/app/lib/learnerName";

/* POST /api/signup  { name, email, password, course?, preferredName? }
 * The first half of signing up. A new address gets a 6-digit code by email
 * and the answer is `202 { verify: true, id }`; no account exists until
 * that code comes back to /api/signup/verify with the id (owner,
 * 2026-12-14: prove the address is theirs before it becomes an account). */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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

    /* A code is about to be emailed here, so it has to be an address. */
    if (!EMAIL_RE.test(email)) {
      return NextResponse.json({ error: CODE_ERRORS.badEmail }, { status: 400 });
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

    /* Per address, so nobody can fill a stranger's inbox with codes. */
    const byEmail = await hit(rateKey("signup-code-email", email), RULES.signupCodeEmail);
    if (!byEmail.ok) return tooManyResponse(byEmail, CODE_ERRORS.maxSends);

    const id = await startSignup({
      name: String(name).slice(0, 200),
      preferredName,
      email,
      hashedPassword: await bcrypt.hash(password, 12),
      course: typeof course === "string" ? course.slice(0, 60) : null,
    });
    if (!id) return NextResponse.json({ error: CODE_ERRORS.notSent }, { status: 502 });

    return NextResponse.json({ verify: true, id }, { status: 202 });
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