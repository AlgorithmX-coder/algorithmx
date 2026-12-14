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
export const FREE_ON_SIGNUP: ReadonlySet<string> = new Set([
  "cyber-heroes",
  "cyberexplorers",
  "cyberstart",
  "cyberstart-pro",
  "desk-ready",
]);
