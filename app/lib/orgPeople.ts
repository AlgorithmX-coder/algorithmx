import { prisma } from "@/app/lib/prisma";
import { peopleRows, type OrgPerson } from "@/app/lib/orgPeopleRule";

/**
 * The adults at one school or organisation, for the staff console.
 *
 * Owner, 2026-11-30: "I need to see the details of the person I have set up.
 * Email etc." The address was shown once, in the box that appears after
 * creating a school, and nowhere after that.
 *
 * Adults only. No pupil is read here, so nothing on this path can show a
 * child's name. Carries live invite tokens: every caller checks for staff
 * first. Never import from a client component.
 */
export async function listOrgPeople(orgId: string): Promise<OrgPerson[]> {
  const [members, invites, org] = await Promise.all([
    prisma.orgMember.findMany({
      where: { orgId, role: { in: ["ADMIN", "MANAGER"] } },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        role: true,
        createdAt: true,
        user: { select: { name: true, email: true, lastSignInAt: true } },
      },
    }),
    prisma.teacherInvite.findMany({
      where: { orgId, claimedAt: null },
      orderBy: { invitedAt: "asc" },
      select: { id: true, role: true, email: true, invitedAt: true, inviteToken: true },
    }),
    prisma.organisation.findUnique({ where: { id: orgId }, select: { contactName: true } }),
  ]);
  return peopleRows(members, invites, org?.contactName);
}
