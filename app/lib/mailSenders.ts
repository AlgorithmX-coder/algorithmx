/**
 * The addresses our emails come from, on the one verified sending domain.
 *
 * Kept in a file of its own with no imports, so code that mocks the mail
 * sender in tests still reads the real addresses.
 *
 * admissions@ is the inbox a new customer deals with: school emails
 * (schoolMail.ts) and the company onboarding email (aiClearedAdmin.ts)
 * come from it, owner 2026-12-30. Everything else stays on the default
 * sender in resend.ts (support@).
 */
export const ADMISSIONS_EMAIL = "admissions@algorithmx.co.uk";
export const ADMISSIONS_FROM = `AlgorithmX <${ADMISSIONS_EMAIL}>`;
