import { signIn } from "next-auth/react";

/**
 * Straight in after the emailed code (owner, 2026-12-14): sign the new
 * account in with the password typed on the form a moment ago, so nobody
 * types it twice. False when there is none to use (a phone can reload the
 * tab during the trip to the mail app, and the password is never stored) or
 * the sign-in did not take; the page then falls back to its sign-in form.
 */
export async function signInAfterSignup(email: string, password: string): Promise<boolean> {
  if (!password) return false;
  try {
    const res = await signIn("credentials", { email, password, redirect: false });
    return !!res && !res.error;
  } catch {
    return false;
  }
}
