import type { Prisma } from "@prisma/client";
import { prisma } from "@/app/lib/prisma";
import { staffEmails } from "@/app/lib/aiClearedStaff";
import { normaliseEmail } from "@/app/lib/emailIdentity";
import { INDIVIDUAL_LEARNERS_ORG_SLUG } from "@/app/lib/cyberSecured";
import { deletePaidNotice, deleteRefusal, sweepAction, type DeleteFacts, type PaidNotice, type SweepAction, type SweepFacts } from "@/app/lib/individualDeleteRule";

/* Delete an individual's account from the staff console
 * (/admin/individuals/[id], POST /api/admin/individuals/delete). Who may
 * be deleted is decided in individualDeleteRule.ts; this file gathers the
 * facts and removes the rows. Never import from a client component.
 *
 * Why not eraseLearner (aiClearedOps.ts): that is the firm erase tool and
 * refuses exactly the people this is for, anyone with child profiles or
 * access of their own.
 *
 * What goes, in one transaction, each table deleted explicitly rather than
 * left to the schema's cascades so the delete does not quietly depend on
 * them: the AI-model call log (no relation to User), AI Fluent notes, the
 * workplace-course enrolments under the house record with their module
 * progress, sandbox attempts, playbook entries and certificates, every
 * entitlement, each child profile with its week progress, Ops findings and
 * Ops resume points, the problem reports they or their children sent, Pro
 * progress and saved topics, Desk Ready progress and office, resume points,
 * learning days, unit completions, course certificates, sign-in sessions,
 * linked sign-in accounts, password-reset tokens, preferences, share links,
 * then, by address, email sign-in tokens, pending sign-up codes and waitlist
 * entries, and last the account itself.
 *
 * What stays: the record of each card payment (ConsumerPurchase), kept for
 * six years under the retention policy. It is detached from the account
 * first and keeps the buyer's address, the amount, the Stripe ids and the
 * dates. A paying customer is only deleted when the caller passes
 * confirmPaid (owner, 2026-12-30). Nothing is refunded here.
 *
 * Nothing that belongs to an organisation is touched: the refusals mean the
 * person holds no seat, membership, class or place, and an unclaimed invite
 * sent to their address stays the inviting organisation's. RateLimit rows
 * hold only hashes and expire within two days. */

type Db = Prisma.TransactionClient;

export type DeleteResult =
  | { ok: true; email: string; courses: string[]; paid: boolean; deleted: Record<string, number>; consumerPurchaseKept: number }
  | { ok: false; status: 404 | 409; message: string };

async function gather(db: Db, userId: string, actorId: string) {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      role: true,
      entitlements: { select: { source: true, product: { select: { name: true, slug: true } } } },
      children: { select: { id: true, classId: true, class: { select: { org: { select: { name: true } } } } } },
      classesTaught: { select: { org: { select: { name: true } } } },
      orgMemberships: { select: { org: { select: { name: true, school: { select: { orgId: true } } } } } },
      seats: { select: { org: { select: { name: true } } } },
      enrolments: { select: { id: true, org: { select: { name: true, slug: true } } } },
      consumerPurchases: { select: { slug: true, refundedAt: true } },
      _count: { select: { teacherInvites: true } },
    },
  });
  if (!user) return null;
  const facts: DeleteFacts = {
    isSelf: user.id === actorId,
    isStaff: user.role === "staff" || staffEmails().has(normaliseEmail(user.email)),
    role: user.role,
    pupilAt: user.children.filter((c) => c.classId).map((c) => c.class?.org.name ?? ""),
    teachesAt: user.classesTaught.map((c) => c.org.name),
    teacherInvites: user._count.teacherInvites,
    memberships: user.orgMemberships.map((m) => ({ orgName: m.org.name, school: !!m.org.school })),
    seatsAt: user.seats.map((s) => s.org.name),
    firmEnrolmentsAt: user.enrolments.filter((e) => e.org.slug !== INDIVIDUAL_LEARNERS_ORG_SLUG).map((e) => e.org.name),
    sources: user.entitlements.map((e) => e.source),
    purchases: user.consumerPurchases.map((p) => ({ refunded: !!p.refundedAt })),
  };
  return { user, facts };
}

/** What "Remove all free access" would do to this person, decided from
 *  the same facts the single delete uses. Null when there is no account. */
export async function sweepActionFor(db: Db, userId: string, actorId: string): Promise<{ email: string; action: SweepAction } | null> {
  const found = await gather(db, userId, actorId);
  if (!found) return null;
  const { user, facts } = found;
  const sweep: SweepFacts = {
    ...facts,
    courses: user.entitlements.map((e) => ({ slug: e.product.slug, name: e.product.name, source: e.source })),
    paidSlugs: user.consumerPurchases.filter((p) => !p.refundedAt).map((p) => p.slug),
  };
  return { email: user.email, action: sweepAction(sweep) };
}

/** Why this account cannot be deleted, or null when it can, and whether the
 *  person has paid. For the page, so both show before anyone types; the
 *  delete checks again. */
export async function individualDeleteStatus(userId: string, actorId: string): Promise<{ refusal: string | null; notice: PaidNotice }> {
  const found = await gather(prisma, userId, actorId);
  if (!found) return { refusal: "That account does not exist.", notice: { paid: false, unrefunded: false } };
  return { refusal: deleteRefusal(found.facts), notice: deletePaidNotice(found.facts) };
}

/* freeOnly is for "Remove all free access": the account goes only if it
 * has never paid by card, checked inside the same transaction as the
 * delete. A PURCHASE row with no card payment came from the old
 * zero-payment click-through, so it needs no confirmPaid there. */
export async function deleteIndividual(userId: string, actorId: string, { confirmPaid = false, freeOnly = false }: { confirmPaid?: boolean; freeOnly?: boolean } = {}): Promise<DeleteResult> {
  /* The check and the delete share one transaction, so nothing bought or
     joined in between is deleted on the strength of an older check. */
  return prisma.$transaction(
    async (tx): Promise<DeleteResult> => {
      const found = await gather(tx, userId, actorId);
      if (!found) return { ok: false, status: 404, message: "That account does not exist." };
      const refusal = deleteRefusal(found.facts);
      if (refusal) return { ok: false, status: 409, message: refusal };
      const { paid } = deletePaidNotice(found.facts);
      if (freeOnly && found.user.consumerPurchases.length > 0) return { ok: false, status: 409, message: "This person has paid by card, so the account was kept." };
      if (paid && confirmPaid !== true && !freeOnly) return { ok: false, status: 409, message: "This person has paid. Confirm you want to delete a paying customer." };

      const { user } = found;
      const email = normaliseEmail(user.email);
      const enrolmentId = { in: user.enrolments.map((e) => e.id) };
      const childProfileId = { in: user.children.map((c) => c.id) };
      const d: Record<string, number> = {};
      const n = async (k: string, p: Promise<{ count: number }>) => void (d[k] = (await p).count);

      await n("modelCall", tx.modelCall.deleteMany({ where: { userId } }));
      await n("fluentNote", tx.fluentNote.deleteMany({ where: { userId } }));
      await n("playbookEntry", tx.playbookEntry.deleteMany({ where: { enrolmentId } }));
      await n("sandboxAttempt", tx.sandboxAttempt.deleteMany({ where: { enrolmentId } }));
      await n("moduleProgress", tx.moduleProgress.deleteMany({ where: { enrolmentId } }));
      await n("certificate", tx.certificate.deleteMany({ where: { enrolmentId } }));
      await n("enrolment", tx.enrolment.deleteMany({ where: { userId } }));
      await n("entitlement", tx.entitlement.deleteMany({ where: { userId } }));
      await n("problemReport", tx.problemReport.deleteMany({ where: { OR: [{ userId }, { childProfileId }] } }));
      await n("progress", tx.progress.deleteMany({ where: { childProfileId } }));
      await n("opsFinding", tx.opsFinding.deleteMany({ where: { childProfileId } }));
      await n("opsResume", tx.opsResume.deleteMany({ where: { childProfileId } }));
      await n("childProfile", tx.childProfile.deleteMany({ where: { userId } }));
      await n("proProgress", tx.proProgress.deleteMany({ where: { userId } }));
      await n("proSavedTopic", tx.proSavedTopic.deleteMany({ where: { userId } }));
      await n("deskProgress", tx.deskProgress.deleteMany({ where: { userId } }));
      await n("deskOffice", tx.deskOffice.deleteMany({ where: { userId } }));
      await n("resumePoint", tx.resumePoint.deleteMany({ where: { userId } }));
      await n("learningDay", tx.learningDay.deleteMany({ where: { userId } }));
      await n("courseUnitCompletion", tx.courseUnitCompletion.deleteMany({ where: { userId } }));
      await n("courseCertificate", tx.courseCertificate.deleteMany({ where: { userId } }));
      await n("session", tx.session.deleteMany({ where: { userId } }));
      await n("account", tx.account.deleteMany({ where: { userId } }));
      await n("passwordResetToken", tx.passwordResetToken.deleteMany({ where: { userId } }));
      await n("userPreference", tx.userPreference.deleteMany({ where: { userId } }));
      await n("packShareLink", tx.packShareLink.deleteMany({ where: { createdById: userId } }));
      await n("verificationToken", tx.verificationToken.deleteMany({ where: { identifier: email } }));
      await n("pendingSignup", tx.pendingSignup.deleteMany({ where: { email } }));
      await n("waitlistEntry", tx.waitlistEntry.deleteMany({ where: { email } }));
      const kept = await tx.consumerPurchase.updateMany({ where: { userId }, data: { userId: null } });
      await tx.user.delete({ where: { id: userId } });
      d.user = 1;

      return { ok: true, email: user.email, courses: user.entitlements.map((e) => e.product.name), paid, deleted: d, consumerPurchaseKept: kept.count };
    },
    { timeout: 30_000 },
  );
}
