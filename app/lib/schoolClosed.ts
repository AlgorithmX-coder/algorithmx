import { trialStatus } from "@/app/lib/trialStatus";

/**
 * Is a school open?
 *
 * Two things close one: staff revoke its access, or its trial runs out. Only
 * two screens used to ask. A class opened by its own address, every action
 * behind it and the teacher packs did not, and children could go on signing
 * in and playing after a trial had ended (found 2026-11-29). So the question
 * is asked in one place now, as a value for a screen and as a filter for a
 * query.
 *
 * No Prisma import, so it can be tested on its own.
 */
export type ClosedReason = "revoked" | "trial_ended";

export interface ClosableOrg {
  revokedAt: Date | null;
  trialExpiresAt: Date | null;
}

export function closedReason(org: ClosableOrg): ClosedReason | null {
  if (org.revokedAt) return "revoked";
  return trialStatus(org.trialExpiresAt) === "expired" ? "trial_ended" : null;
}

/** An Organisation filter: open right now. */
export function openOrg(now = new Date()) {
  return { revokedAt: null, OR: [{ trialExpiresAt: null }, { trialExpiresAt: { gt: now } }] };
}

/** An Organisation filter: closed right now, for either reason. */
export function closedOrg(now = new Date()) {
  return { OR: [{ revokedAt: { not: null } }, { trialExpiresAt: { lte: now } }] };
}
