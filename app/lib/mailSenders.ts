/**
 * The addresses our emails come from, and the inboxes people write to.
 *
 * Two different things, kept apart:
 *  - a SENDER is the From line. It sits on SENDING_DOMAIN, the domain
 *    verified in Resend, which is also where every link in our emails goes.
 *  - a MAILBOX is an inbox somebody reads. It is what we print in copy, the
 *    Reply-To on what we send, and where staff notifications go.
 *
 * Kept in a file of its own with no imports, so code that mocks the mail
 * sender in tests still reads the real addresses.
 *
 * admissions@ is the inbox a new customer deals with: school emails
 * (schoolMail.ts) and the company onboarding email (aiClearedAdmin.ts)
 * come from it, owner 2026-12-30. Everything else stays on the default
 * sender in resend.ts (support@).
 */

/** The domain our emails are sent from. Must be verified in Resend. */
export const SENDING_DOMAIN = "algorithmx.io";

/* Mailboxes: read by a person. */
export const SUPPORT_EMAIL = "support@algorithmx.co.uk";
export const ADMISSIONS_EMAIL = "admissions@algorithmx.co.uk";

/* Senders: the From line only. */
export const SUPPORT_FROM = `AlgorithmX <support@${SENDING_DOMAIN}>`;
export const ADMISSIONS_FROM = `AlgorithmX <admissions@${SENDING_DOMAIN}>`;

/** The inbox a reply should reach, for an email sent from `from`: admissions@
 *  for the admissions sender, support@ for every other one. */
export function mailboxFor(from: string): string {
  return /(^|<|\s)admissions@/i.test(from) ? ADMISSIONS_EMAIL : SUPPORT_EMAIL;
}
