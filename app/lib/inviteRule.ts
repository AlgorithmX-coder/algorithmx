import type { OrgRole } from "@prisma/client";

/**
 * May this account use this teacher invite?
 *
 * An invite used to let in whoever held the link: any signed-in account,
 * a child's included, became staff and could read the class (found
 * 2026-11-29). It is a personal invite, so it is for the address it was sent
 * to. The school's one staff link is the thing to forward to colleagues.
 *
 * Pure, so every refusal is tested without a database.
 */
export type InviteRefusal = "claimed_by_other" | "pupil" | "wrong_account" | "closed";

export function inviteRefusal(args: {
  userId: string;
  userEmail: string | null | undefined;
  userRole: string;
  inviteEmail: string;
  inviteUserId: string | null;
  schoolClosed: boolean;
}): InviteRefusal | null {
  if (args.userRole === "pupil") return "pupil";
  if (args.inviteUserId && args.inviteUserId !== args.userId) return "claimed_by_other";
  const same = (args.userEmail ?? "").trim().toLowerCase() === args.inviteEmail.trim().toLowerCase();
  /* Already theirs: they joined before this rule, possibly on another
     address, and opening the link again must not lock them out. */
  if (!same && args.inviteUserId !== args.userId) return "wrong_account";
  if (args.schoolClosed) return "closed";
  return null;
}

/** Joining never takes a role away: a head who uses a teacher's invite stays head. */
export function roleAfterInvite(current: OrgRole | null, invited: OrgRole): OrgRole {
  return current === "ADMIN" ? "ADMIN" : invited;
}
