import crypto from "node:crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "@/app/lib/prisma";
import { sendEmail, signupCodeTemplate } from "@/app/lib/resend";
import { emailTaken, findUserByEmail } from "@/app/lib/emailIdentity";
import { CODE_LENGTH, CODE_MINUTES, MAX_ATTEMPTS, MAX_SENDS, cleanCode, type CodeRefusal } from "@/app/lib/signupCode";

/* Signing up in two steps (owner, 2026-12-14): the details are held here
 * while a 6-digit code goes to the address, and the account is created only
 * once the code comes back. An address nobody can read never becomes a User.
 *
 * A code belongs to one attempt, not to an address. The attempt's id is
 * random and goes only to the browser that filled in the form, so if two
 * people sign up with the same address, the mailbox's owner typing the code
 * from their own attempt can only ever create the account with their own
 * password.
 *
 * AN ADDRESS THAT ALREADY HAS AN ACCOUNT (owner, 2026-12-16: "I don't want
 * to say, oh, an account already exists"). Signing up for another course
 * with a different password starts an attempt here too, and the right code
 * adds the course to that one account and makes the password just typed its
 * password: the same thing a password reset does, proved the same way, by
 * the mailbox. Every other session for the account ends, as on a reset.
 *
 * Never import from a client component. */

/** Unfinished sign-ups are deleted once they are this old. */
export const PENDING_HOURS = 24;

function secret(): string {
  const s = process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET;
  if (!s) throw new Error("AUTH_SECRET is not configured");
  return s;
}

/* Keyed, because a million possible codes behind a plain hash could be
 * worked back from the table alone. */
export function hashCode(id: string, code: string): string {
  return crypto.createHmac("sha256", secret()).update(`signup-code:${id}:${code}`).digest("hex");
}

const newCode = () => crypto.randomInt(0, 10 ** CODE_LENGTH).toString().padStart(CODE_LENGTH, "0");
const expiry = () => new Date(Date.now() + CODE_MINUTES * 60 * 1000);

async function mailCode(to: string, code: string): Promise<void> {
  /* An account holder is told what the code will do to their password. */
  const tpl = signupCodeTemplate({ code, expiryMinutes: CODE_MINUTES, existing: await emailTaken(to) });
  await sendEmail({ to, subject: tpl.subject, html: tpl.html, text: tpl.text });
}

/** Delete sign-ups nobody finished. Runs as new ones start, and daily. */
export async function purgePendingSignups(now = Date.now()): Promise<number> {
  const before = new Date(now - PENDING_HOURS * 60 * 60 * 1000);
  return (await prisma.pendingSignup.deleteMany({ where: { createdAt: { lt: before } } })).count;
}

/** Hold the details and email the first code. Null when the email could not go. */
export async function startSignup(d: { name: string; preferredName: string | null; email: string; hashedPassword: string; course: string | null }): Promise<string | null> {
  await purgePendingSignups().catch((err: unknown) => console.error("[signup] purge failed", err));
  const id = crypto.randomBytes(24).toString("base64url");
  const code = newCode();
  await prisma.pendingSignup.create({ data: { id, ...d, codeHash: hashCode(id, code), expiresAt: expiry() } });
  try {
    await mailCode(d.email, code);
    return id;
  } catch (err) {
    console.error("[signup] code email failed", err);
    await prisma.pendingSignup.deleteMany({ where: { id } });
    return null;
  }
}

export async function pendingEmail(id: string): Promise<string | null> {
  return (await prisma.pendingSignup.findUnique({ where: { id }, select: { email: true } }))?.email ?? null;
}

/** Replace the code with a fresh one and email it. The old one stops working. */
export async function resendCode(id: string): Promise<"sent" | "gone" | "max" | "not-sent"> {
  const code = newCode();
  const won = await prisma.pendingSignup.updateMany({
    where: { id, sends: { lt: MAX_SENDS } },
    data: { codeHash: hashCode(id, code), attempts: 0, sends: { increment: 1 }, expiresAt: expiry() },
  });
  const email = await pendingEmail(id);
  if (!email) return "gone";
  if (!won.count) return "max";
  try {
    await mailCode(email, code);
    return "sent";
  } catch (err) {
    console.error("[signup] code email failed", err);
    return "not-sent";
  }
}

export type FinishResult =
  /** existing: the course joined an account the address already had. */
  | { ok: true; userId: string; course: string | null; existing: boolean }
  | { ok: false; why: CodeRefusal; left: number }
  | { ok: false; why: "exists" };

/** Check a code and, when it is right, create the account. */
export async function finishSignup(id: string, rawCode: unknown): Promise<FinishResult> {
  /* The try is counted before the code is looked at, in one conditional
     write, so any number of requests at once still get MAX_ATTEMPTS. */
  const counted = await prisma.pendingSignup.updateMany({
    where: { id, attempts: { lt: MAX_ATTEMPTS }, expiresAt: { gt: new Date() } },
    data: { attempts: { increment: 1 } },
  });
  const row = await prisma.pendingSignup.findUnique({ where: { id } });
  if (!row) return { ok: false, why: "gone", left: 0 };
  if (!counted.count) return { ok: false, why: row.attempts >= MAX_ATTEMPTS ? "spent" : "expired", left: 0 };

  const given = Buffer.from(hashCode(id, cleanCode(rawCode)), "hex");
  if (!crypto.timingSafeEqual(given, Buffer.from(row.codeHash, "hex"))) {
    const left = Math.max(0, MAX_ATTEMPTS - row.attempts);
    return { ok: false, why: left ? "wrong" : "spent", left };
  }

  const holder = await findUserByEmail(row.email);
  if (holder) {
    /* A pupil's address is made up and reaches nobody, but a pupil account
       is never touched from here whatever it says. */
    if (holder.role === "pupil") return { ok: false, why: "exists" };
    const done = await prisma.$transaction(async (tx) => {
      const used = await tx.pendingSignup.deleteMany({ where: { id } });
      if (!used.count) return null;
      await tx.pendingSignup.deleteMany({ where: { email: row.email } });
      return tx.user.update({
        where: { id: holder.id },
        data: { hashedPassword: row.hashedPassword, passwordChangedAt: new Date(), emailVerified: holder.emailVerified ?? new Date() },
      });
    });
    if (!done) return { ok: false, why: "gone", left: 0 };
    return { ok: true, userId: holder.id, course: row.course, existing: true };
  }
  try {
    const user = await prisma.$transaction(async (tx) => {
      const used = await tx.pendingSignup.deleteMany({ where: { id } });
      if (!used.count) return null;
      /* Any other attempt on this address is finished with too. */
      await tx.pendingSignup.deleteMany({ where: { email: row.email } });
      return tx.user.create({
        data: { name: row.name, preferredName: row.preferredName, email: row.email, hashedPassword: row.hashedPassword, emailVerified: new Date() },
      });
    });
    if (!user) return { ok: false, why: "gone", left: 0 };
    return { ok: true, userId: user.id, course: row.course, existing: false };
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") return { ok: false, why: "exists" };
    throw err;
  }
}
