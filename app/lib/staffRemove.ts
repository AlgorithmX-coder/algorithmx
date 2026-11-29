import { prisma } from "@/app/lib/prisma";
import { newStaffLinkToken } from "@/app/lib/staffLinkRule";
import { emailEquals } from "@/app/lib/emailIdentity";

export type RemoveStaffFailure = "not_staff" | "self" | "holds_licence";

/**
 * Take a member of staff off a school.
 *
 * There was no way to, so a teacher who left kept the names of every child in
 * their classes. Three things happen together or not at all:
 *
 *  - their classes, live and archived, go to the head who did it, so no class
 *    is left with nobody who can open it
 *  - their membership goes, and with it all access, on their next page
 *  - the school's staff link and any invite of theirs is replaced, because
 *    they have both and could otherwise walk straight back in
 *
 * Their own account is untouched. Whoever holds the licence cannot be removed
 * from here: that is a conversation with us.
 */
export async function removeStaff(args: {
  orgId: string;
  headId: string;
  userId: string;
}): Promise<{ ok: true; classes: number } | { ok: false; error: RemoveStaffFailure }> {
  if (args.userId === args.headId) return { ok: false, error: "self" };
  return prisma.$transaction(async (tx) => {
    const member = await tx.orgMember.findUnique({
      where: { orgId_userId: { orgId: args.orgId, userId: args.userId } },
      select: { role: true, user: { select: { email: true } } },
    });
    if (!member || member.role === "LEARNER") return { ok: false as const, error: "not_staff" as const };
    if (member.role === "ADMIN") return { ok: false as const, error: "holds_licence" as const };

    const classes = await tx.class.updateMany({
      where: { orgId: args.orgId, teacherId: args.userId },
      data: { teacherId: args.headId },
    });
    await tx.orgMember.delete({ where: { orgId_userId: { orgId: args.orgId, userId: args.userId } } });
    await tx.teacherInvite.deleteMany({
      where: { orgId: args.orgId, OR: [{ userId: args.userId }, { email: emailEquals(member.user.email) }] },
    });
    await tx.schoolProfile.updateMany({
      where: { orgId: args.orgId, staffLinkToken: { not: null } },
      data: { staffLinkToken: newStaffLinkToken(), staffLinkMadeAt: new Date() },
    });
    return { ok: true as const, classes: classes.count };
  });
}
