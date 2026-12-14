/**
 * One account, every course (owner, 2026-12-09).
 *
 * Someone who already has an AlgorithmX account and signs up for another
 * course is never given a second account. /api/signup answers either
 * `200 { existing: true }` (right password: the sign-up page signs them in)
 * or `409 { code: ACCOUNT_EXISTS_CODE }` (the page offers sign in and a
 * password reset). This file is the shared, client-safe part: the code the
 * two sides agree on, and where an existing account goes next.
 *
 * Client-safe: no Prisma, no server imports.
 */

import { CONSUMER_CHECKOUT_OPEN } from "@/app/lib/launchSwitch";
import { consumerCourse, purchasePath } from "@/app/lib/consumerCatalogue";

/** The `code` /api/signup sends when the address already has an account. */
export const ACCOUNT_EXISTS_CODE = "ACCOUNT_EXISTS";

/**
 * Where an account goes once it is signed in from a sign-up page, whether it
 * already existed or was created there a moment ago:
 * a same-origin callbackUrl wins; else, once checkout is open, the buy page
 * for the course they were signing up for (which sends a holder straight
 * home); else that course's own home, where requireCourse opens it during
 * the tester period.
 */
export function existingAccountNext(
  callback: string | null,
  slug: string | null | undefined,
  home: string,
  checkoutOpen: boolean = CONSUMER_CHECKOUT_OPEN,
): string {
  if (callback) return callback;
  const course = consumerCourse(slug);
  if (checkoutOpen && course) return purchasePath(course.slug);
  return home;
}

/** The sign-in link the "already has an account" message offers. */
export function existingAccountSignIn(loginPath: string, next: string): string {
  return `${loginPath}?callbackUrl=${encodeURIComponent(next)}`;
}
