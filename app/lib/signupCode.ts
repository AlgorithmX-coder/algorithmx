/**
 * Confirming an email address on sign-up (owner, 2026-12-14): the numbers
 * and words /api/signup/* and the sign-up pages agree on.
 *
 * Client-safe: no Prisma, no server imports.
 */

export const CODE_LENGTH = 6;
/** How long an emailed code works. */
export const CODE_MINUTES = 15;
/** Wrong codes allowed before a new one has to be sent. */
export const MAX_ATTEMPTS = 5;
/** Codes emailed for one sign-up, the first one included. */
export const MAX_SENDS = 5;
/** How long the page waits before offering another code. */
export const RESEND_WAIT_SEC = 30;

export type CodeRefusal = "wrong" | "spent" | "expired" | "gone";

export const CODE_ERRORS = {
  badEmail: "That email doesn't look right.",
  wrong: "That code isn't right. Check the email and try again.",
  spent: "Too many wrong codes. Send a new one to carry on.",
  expired: "That code has run out. Send a new one to carry on.",
  /* The whole attempt is over a day old, or was already used. */
  gone: "That sign-up has run out. Fill in your details again and we'll send a fresh code.",
  notSent: "We couldn't send the email just now. Try again in a minute.",
  maxSends: "We've already sent several codes. Check your junk folder, or email support@algorithmx.co.uk and we'll help.",
} as const;

/** What was typed or pasted, as the code it stands for: digits only. */
export function cleanCode(raw: unknown): string {
  return typeof raw === "string" ? raw.replace(/\D/g, "").slice(0, CODE_LENGTH) : "";
}
