import { prisma } from "@/app/lib/prisma";
import { emailEquals } from "@/app/lib/emailIdentity";
import { closedReason } from "@/app/lib/schoolClosed";
import { findStaffLink } from "@/app/lib/staffLink";

/**
 * An invitation somebody opened but never finished (UAT 2026-12-10).
 *
 * A new teacher opens their school's invitation, makes an account, signs in,
 * and is meant to land back on the invitation to press the one button that
 * joins them. If that last hop is lost (they signed in from the school door
 * instead, on another tab, a day later) they are signed in with no school,
 * and the page they reach said only "This is for schools with a licence":
 * true, and no help at all to somebody whose school HAS one and has invited
 * them.
 *
 * So that page asks here first. Two ways to know there is an invitation:
 *
 *   1. By address. A per-email invite names the address it was sent to, so a
 *      signed-in account at that address has one waiting, whatever route
 *      they took.
 *   2. By the browser. A school's staff link names nobody, so the join page
 *      leaves the token it was opened with in a cookie (INVITE_COOKIE), and
 *      that is read back here.
 *
 * This only ever returns a link to the invitation page. Whether the account
 * may actually join is still decided there and in the join itself, by the
 * same rules as before, so nothing here can let anybody in.
 */
export const INVITE_COOKIE = "ax_school_invite";

export interface PendingInvite {
  token: string;
  orgName: string;
}

const ORG = { select: { name: true, revokedAt: true, trialExpiresAt: true } } as const;

export async function findPendingSchoolInvite(
  email: string | null | undefined,
  rememberedToken: string | null | undefined,
): Promise<PendingInvite | null> {
  if (email) {
    const byAddress = await prisma.teacherInvite.findFirst({
      where: { email: emailEquals(email), claimedAt: null },
      orderBy: { invitedAt: "desc" },
      select: { inviteToken: true, org: ORG },
    });
    if (byAddress && closedReason(byAddress.org) === null) {
      return { token: byAddress.inviteToken, orgName: byAddress.org.name };
    }
  }

  const token = (rememberedToken ?? "").trim();
  /* A cookie is whatever the browser says it is: bounded before it goes
     anywhere near a query. */
  if (!token || token.length > 200) return null;

  if (token.startsWith("staff-")) {
    const link = await findStaffLink(token);
    return link && !link.closed ? { token, orgName: link.orgName } : null;
  }
  const invite = await prisma.teacherInvite.findUnique({
    where: { inviteToken: token },
    select: { claimedAt: true, org: ORG },
  });
  if (!invite || invite.claimedAt || closedReason(invite.org) !== null) return null;
  return { token, orgName: invite.org.name };
}
