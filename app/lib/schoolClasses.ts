import { randomInt } from "crypto";
import { cookies } from "next/headers";
import { prisma } from "@/app/lib/prisma";
import bcrypt from "bcryptjs";
import { isSchoolCourse, placesUsed } from "@/app/lib/schoolPlaces";
import { moveSpendsAPlace, placesNeededForWholeClass } from "@/app/lib/placeRule";
import { pickSchool, SCHOOL_CHOICE_COOKIE, type SchoolChoice } from "@/app/lib/schoolChoice";
import { trialStatus } from "@/app/lib/orgTrial";
import { closedReason } from "@/app/lib/schoolClosed";
import { classWhere, scopeFor, type ClassScope } from "@/app/lib/classScope";
import { tooLongPart, type SplitName } from "@/app/lib/pupilName";
import type { LearnerOrgKind } from "@prisma/client";

/**
 * Classes and pupils.
 *
 * A pupil is a `User` owning one `ChildProfile`, created by their teacher.
 * Nothing about that is new machinery: it means `/cyberhq`, `/dashboard`,
 * `/lesson` and every write through `progressService` work for a pupil
 * exactly as they already work for a child on a family account. A second
 * kind of identity would have meant a second code path through all of it,
 * forever.
 *
 * What we store about somebody else's child is deliberately almost nothing:
 * a name, a colour they pick, and which class they are in. The name is a
 * first name and, when the teacher gives one, a family name, so two children
 * called Tom can be told apart; the family name is shown to the teacher and
 * never to a child (see pupilName.ts). No date of birth, no email, no contact
 * details. The class carries a year group, which is all the age signal the
 * course needs.
 */

/* Unambiguous alphabet: no O/0, no I/1/l, no S/5. A seven year old types
   this off a card, and every pair we leave in is a support call. */
const ALPHABET = "ABCDEFGHJKMNPQRTUVWXYZ2346789";

/** `/schools/login` validates `^[A-Z0-9]{2,8}(-[A-Z0-9]{1,4})?$`, so the code
 *  is shaped to match the form that was written before any of this existed. */
function newCode(): string {
  const pick = (n: number) => Array.from({ length: n }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
  return `${pick(4)}-${pick(3)}`;
}

export type ClassFailure =
  | "not_a_school"
  | "seats_full"
  | "bad_name"
  | "bad_year"
  | "bad_course"
  | "class_not_found"
  | "bad_pupil_name"
  | "no_pupils";

export interface SchoolContext {
  orgId: string;
  /** The classes this person may open: see classScope.ts. */
  scope: ClassScope;
  /** Holds the licence, so sees every class and runs the staff list. */
  isHead: boolean;
  orgName: string;
  /* SCHOOL or ORGANISATION. Carried so the screens under this can say
     "groups" and "young people" to a youth project rather than
     "classes" and "pupils". See app/schools/words.ts. */
  kind: LearnerOrgKind;
  seatsPurchased: number;
  seatsUsed: number;
  /* Set only while this school is on a staff-granted trial; null for a
   * licensed school. See app/lib/orgTrial.ts::trialStatus(). */
  trialExpiresAt: Date | null;
  /* Set once staff close this school's access. See orgRevoke.ts. */
  revokedAt: Date | null;
  /**
   * Every school this person belongs to, newest membership first, so a
   * screen can offer the switch. One entry for almost everybody; the list
   * exists because the day it has two is the day the portal used to get it
   * wrong.
   */
  schools: SchoolChoice[];
}

/**
 * The school a teacher belongs to, with its seat count.
 *
 * Requires a `SchoolProfile`, which is what finally separates a school from a
 * law firm. `app/lib/schoolAccess.ts` could not make that distinction and
 * said so in a comment; this is the fix that comment promised.
 *
 * WHICH SCHOOL, when there is more than one. This used to be `findFirst`
 * with no `orderBy`, which means the database answered with whichever
 * membership row it happened to reach first. The owner onboarded a school,
 * opened the portal and was shown a trial-ended notice for a DIFFERENT
 * school from an earlier test. Nothing was wrong with the new one; the
 * portal was looking at the wrong one, and because that one was dead, every
 * screen behind it was blocked.
 *
 * Now: all of their schools, newest first, and `pickSchool` chooses. The
 * choice reads a cookie so a teacher at two schools can switch and stay
 * switched, and it is read HERE rather than passed in by each of the
 * fifteen callers, so no screen can disagree with another about which
 * school you are in.
 */
export async function getSchoolContext(userId: string): Promise<SchoolContext | null> {
  if (!userId) return null;
  const members = await prisma.orgMember.findMany({
    where: { userId, role: { in: ["ADMIN", "MANAGER"] }, org: { school: { isNot: null } } },
    /* Newest membership first: the school you joined last is the one you
       are most likely looking for, and it is also a stable order, which
       the old query did not have at all. */
    orderBy: { createdAt: "desc" },
    select: { role: true, org: { select: { id: true, name: true, seatsPurchased: true, trialExpiresAt: true, revokedAt: true, school: { select: { kind: true } } } } },
  });
  if (members.length === 0) return null;

  const schools: SchoolChoice[] = members.map((m) => ({
    orgId: m.org.id,
    name: m.org.name,
    live: m.org.revokedAt === null && trialStatus(m.org.trialExpiresAt) !== "expired",
  }));

  /* A preference, never an authorisation: pickSchool can only return one of
     the schools above, so a stale or forged cookie selects nothing. */
  const preferred = (await cookies()).get(SCHOOL_CHOICE_COOKIE)?.value ?? null;
  const chosen = pickSchool(schools, preferred);
  const member = members.find((m) => m.org.id === chosen?.orgId)!;
  const org = member.org;

  /* The ledger, not a head count of pupils in live classes. A place spent is
     spent: removing a pupil does not hand it back, and archiving a class at
     the end of a year does not hand back the whole class. See schoolPlaces. */
  const seatsUsed = await placesUsed(org.id);
  return {
    orgId: org.id,
    scope: scopeFor({ orgId: org.id, role: member.role, userId }),
    isHead: member.role === "ADMIN",
    orgName: org.name,
    /* The where clause above requires a SchoolProfile, so this is never
       null; SCHOOL is the safe reading if that ever changes. */
    kind: org.school?.kind ?? "SCHOOL",
    seatsPurchased: org.seatsPurchased,
    seatsUsed,
    trialExpiresAt: org.trialExpiresAt,
    revokedAt: org.revokedAt,
    schools,
  };
}

/**
 * The same school, but only while it is open. For actions: a server action is
 * a public endpoint, so a closed school has to be refused here and not only
 * on the page that drew the button.
 */
export async function getOpenSchoolContext(userId: string): Promise<SchoolContext | null> {
  const school = await getSchoolContext(userId);
  return school && !closedReason(school) ? school : null;
}

/**
 * May this person see THAT class? Staff at its own school, and either its
 * teacher or the head. Not "at the school they are
 * currently looking at", which is a different question and the wrong one
 * for an authorisation check.
 *
 * Anything that asks "may this person see this pupil" has to ask about the
 * pupil's own school. Asking about the current one quietly refuses a
 * teacher who works at two schools and is looking at the other one.
 */
export async function maySeeClass(userId: string, klass: { orgId: string; teacherId: string }): Promise<boolean> {
  if (!userId || !klass.orgId) return false;
  const m = await prisma.orgMember.findFirst({
    where: { userId, orgId: klass.orgId, role: { in: ["ADMIN", "MANAGER"] }, org: { school: { isNot: null } } },
    select: { role: true },
  });
  if (!m) return false;
  return m.role === "ADMIN" || klass.teacherId === userId;
}

/** The live classes in a scope, with how many pupils are in each. */
export async function listClasses(scope: ClassScope) {
  return prisma.class.findMany({
    where: { ...classWhere(scope), archivedAt: null },
    orderBy: [{ yearGroup: "asc" }, { name: "asc" }],
    select: {
      id: true, name: true, yearGroup: true, code: true, createdAt: true,
      teacher: { select: { id: true, name: true, email: true } },
      product: { select: { slug: true, name: true } },
      _count: { select: { pupils: true } },
    },
  });
}

/**
 * Last year's classes, most recently archived first.
 *
 * Archived rather than deleted, so the progress of a child who has moved on
 * is still attached to something. Kept out of listClasses because a
 * teacher's own page is about this year, and listed separately so a class
 * archived by mistake can be reopened and last year's work still read.
 */
export async function listArchivedClasses(scope: ClassScope) {
  return prisma.class.findMany({
    where: { ...classWhere(scope), archivedAt: { not: null } },
    orderBy: [{ archivedAt: "desc" }, { name: "asc" }],
    select: {
      id: true, name: true, yearGroup: true, code: true, createdAt: true, archivedAt: true,
      teacher: { select: { id: true, name: true, email: true } },
      product: { select: { slug: true, name: true } },
      _count: { select: { pupils: true } },
    },
  });
}

/**
 * End a class's year.
 *
 * A bigger act than it looks, and the screen offering it has to say so: an
 * archived class is filtered out of BOTH pupil sign-in gates, lookupClass
 * and authorisePupil, so every child in it stops being able to sign in the
 * moment this runs. The class code stops working too.
 *
 * Nothing is deleted and no place comes back. That is the commercial rule
 * rather than an oversight: a place spent is spent, and before the ledger
 * existed archiving a class in July quietly refunded the whole class.
 *
 * Scoped by orgId inside the update, not checked before it, so a class id
 * from another school changes nothing and reports nothing.
 */
export async function archiveClass(args: { scope: ClassScope; classId: string }): Promise<boolean> {
  const done = await prisma.class.updateMany({
    where: { id: args.classId, ...classWhere(args.scope), archivedAt: null },
    data: { archivedAt: new Date() },
  });
  return done.count === 1;
}

/**
 * Put a class back, for the one archived by mistake.
 *
 * Restores everything exactly: the children sign in again with the pictures
 * they already chose, on the code that is already on their cards, because
 * none of it was ever deleted.
 */
export async function unarchiveClass(args: { scope: ClassScope; classId: string }): Promise<boolean> {
  const done = await prisma.class.updateMany({
    where: { id: args.classId, ...classWhere(args.scope), archivedAt: { not: null } },
    data: { archivedAt: null },
  });
  return done.count === 1;
}

export async function createClass(args: {
  orgId: string;
  teacherId: string;
  name: string;
  yearGroup?: number | null;
  /** Which of the school courses this class runs. Every pupil added to it is
   *  entitled to this course, so it cannot be left unset. */
  productId: string;
  /** SCHOOL or ORGANISATION, which decides whether Cyber Pro is allowed.
   *  Defaults to the stricter list when a caller does not say. */
  kind?: LearnerOrgKind;
}): Promise<{ ok: true; id: string; code: string } | { ok: false; error: ClassFailure }> {
  const name = args.name.trim();
  if (!name || name.length > 40) return { ok: false, error: "bad_name" };
  const year = args.yearGroup ?? null;
  if (year !== null && (!Number.isInteger(year) || year < 1 || year > 13)) {
    return { ok: false, error: "bad_year" };
  }
  /* Checked here rather than trusted from the form: this is a server action's
     input, so the picker that offered the school courses is not a guarantee
     that one of them came back. */
  if (!(await isSchoolCourse(args.productId, args.kind ?? "SCHOOL"))) {
    return { ok: false, error: "bad_course" };
  }

  /* A unique code on the first try almost always; the loop is for the day it
     is not, because a collision would otherwise surface as a raw constraint
     error in a teacher's face. */
  for (let attempt = 0; attempt < 8; attempt++) {
    const code = newCode();
    const taken = await prisma.class.findUnique({ where: { code }, select: { id: true } });
    if (taken) continue;
    const created = await prisma.class.create({
      data: {
        orgId: args.orgId, teacherId: args.teacherId, name, yearGroup: year, code,
        productId: args.productId,
      },
      select: { id: true, code: true },
    });
    return { ok: true, id: created.id, code: created.code };
  }
  throw new Error("could not find a free class code in 8 attempts");
}

/**
 * Give a class to another member of staff.
 *
 * Classes belong to whoever made them, and there was no way to change that:
 * a head who set a school up owned every class, and a teacher who left kept
 * theirs. Scoped, so a teacher can hand over their own and a head any.
 */
export async function handOverClass(args: {
  scope: ClassScope;
  classId: string;
  toUserId: string;
}): Promise<{ ok: true } | { ok: false; error: "class_not_found" | "not_staff" }> {
  const to = await prisma.orgMember.findFirst({
    where: { orgId: args.scope.orgId, userId: args.toUserId, role: { in: ["ADMIN", "MANAGER"] } },
    select: { id: true },
  });
  if (!to) return { ok: false, error: "not_staff" };
  const done = await prisma.class.updateMany({
    where: { id: args.classId, ...classWhere(args.scope) },
    data: { teacherId: args.toUserId },
  });
  return done.count === 1 ? { ok: true } : { ok: false, error: "class_not_found" };
}

/** The colours a child can pick, matching the family onboarding. */
const COLOURS = ["cyan", "violet", "lime", "amber", "rose", "teal"] as const;

/**
 * The database refused while pupils were being created.
 *
 * It carries how many children were made before it failed, because each one
 * is its own transaction and the earlier ones are real. A teacher who is
 * told "nothing happened" when four of six landed will add those four again,
 * and a school pays for the duplicates out of its own licence.
 */
export class AddPupilsFailed extends Error {
  /** Children created, and kept, before the failure. */
  readonly added: number;
  /** How many names were asked for in total. */
  readonly asked: number;
  constructor(added: number, asked: number, cause: unknown) {
    super(`adding pupils failed after ${added} of ${asked}`, { cause });
    this.name = "AddPupilsFailed";
    this.added = added;
    this.asked = asked;
  }
}

/**
 * Add pupils to a class, by name: a first name, and a family name when the
 * teacher gives one (split by splitPupilList in pupilName.ts).
 *
 * Each one gets an account they own. The address is synthetic and on a
 * reserved domain that can never receive mail, so a child's record can never
 * be emailed by accident, and it carries no name and no school: a leaked
 * address says nothing about the child it belongs to.
 *
 * The picture password is set later, by the child, on first sign-in. Until
 * then `hashedPassword` is null, and the credentials provider already refuses
 * a user without one, so a pupil account that has never been set up cannot be
 * signed into at all. No sentinel value of our own, which would only be one
 * more thing that has to stay in step with the provider.
 */
export async function addPupils(args: {
  scope: ClassScope;
  classId: string;
  pupils: readonly SplitName[];
}): Promise<
  | { ok: true; added: number }
  | { ok: false; error: ClassFailure; detail?: string; part?: "first" | "family" }
> {
  const klass = await prisma.class.findFirst({
    where: { id: args.classId, ...classWhere(args.scope), archivedAt: null },
    select: { id: true, productId: true },
  });
  if (!klass) return { ok: false, error: "class_not_found" };

  const names = args.pupils
    .map((p) => ({ name: p.name.trim(), familyName: p.familyName?.trim() || null }))
    .filter((p) => p.name);
  if (!names.length) return { ok: false, error: "no_pupils" };
  const tooLong = tooLongPart(names);
  if (tooLong) return { ok: false, error: "bad_pupil_name", detail: tooLong.text, part: tooLong.part };

  /* The place cap, enforced. `seatsPurchased` has existed since AI Cleared and
     has never been checked anywhere: a firm can invite more people than it
     bought. A school should not be able to. */
  const org = await prisma.organisation.findUnique({
    where: { id: args.scope.orgId },
    select: { seatsPurchased: true },
  });
  if (!org) return { ok: false, error: "not_a_school" };
  const used = await placesUsed(args.scope.orgId);
  if (used + names.length > org.seatsPurchased) {
    return { ok: false, error: "seats_full", detail: String(org.seatsPurchased - used) };
  }

  let added = 0;
  for (const { name: firstName, familyName } of names) {
    /* randomInt refuses a max above 2^48 - 1 (ERR_OUT_OF_RANGE), and at
       exactly 2 ** 48 every add threw before a single pupil was made. */
    const tag = randomInt(2 ** 48 - 1).toString(36) + Date.now().toString(36);
    try {
      await prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            name: firstName,
            email: `pupil.${tag}@pupils.algorithmx.invalid`,
            role: "pupil",
          },
          select: { id: true },
        });
        const child = await tx.childProfile.create({
          data: {
            userId: user.id,
            name: firstName,
            familyName,
            favouriteColour: COLOURS[randomInt(COLOURS.length)],
            classId: args.classId,
          },
          select: { id: true },
        });

        /* The place, spent, ON THIS CLASS'S COURSE. Kept for good: see
           schoolPlaces. The course is recorded because a place is good for
           one course only, so the ledger has to know which, or moving this
           child up next September could not be told apart from moving them
           between two classes of the course they are already on. */
        await tx.placeRedemption.create({
          data: { orgId: args.scope.orgId, childProfileId: child.id, productId: klass.productId },
        });

        /* The course, granted. Without this a pupil signs in, lands on their
           HQ and is bounced off the first lesson they tap, because
           `/lesson/[week]` checks for an entitlement that nothing was creating.
           Written with `tx` rather than through `grantEntitlement` so the
           account, the place and the access are one atomic unit: a pupil who
           exists without a place would be free, and a pupil who exists without
           this cannot play. */
        await tx.entitlement.create({
          data: { userId: user.id, productId: klass.productId, source: "BUNDLE" },
        });
      });
    } catch (cause) {
      /* The database refused. Each child is its own transaction, so the ones
         already created are real and keep their places; only this one and the
         names after it did not happen. Throwing on through would have taken
         the teacher to the crash screen with the whole class page gone, which
         is what happened to the owner on 2026-11-27: pressing Add pupils threw
         them out of the portal with nothing said and nothing saved. The caller
         turns this into a sentence and reports the cause. */
      throw new AddPupilsFailed(added, names.length, cause);
    }
    added++;
  }
  return { ok: true, added };
}

/** Everyone in a class, for the login card sheet and the teacher's list. */
export async function listPupils(orgId: string, classId: string) {
  return prisma.childProfile.findMany({
    where: { classId, class: { orgId } },
    orderBy: { name: "asc" },
    select: {
      id: true, name: true, familyName: true, favouriteColour: true, createdAt: true,
      user: { select: { id: true, hashedPassword: true } },
    },
  });
}

/**
 * Move a pupil into another class.
 *
 * WITHOUT THIS, THE PLACES MODEL CANNOT WORK. A place belongs to the CHILD,
 * so there has to be a way to move one. Before it existed the only route was
 * Remove and re-add: that deletes the account and the progress, and the place
 * stays spent. A school moving fifty children up a year would have burned
 * fifty places and thrown away a year of work.
 *
 * Nothing is deleted. The profile keeps its id, so its places, its Progress
 * rows and its picture password all stay exactly where they are.
 *
 * WHAT IT COSTS (owner, 2026-11-09, which settles the October/November
 * disagreement that used to be flagged here):
 *
 *  - SAME COURSE, another class: free. The place follows the child, so
 *    shuffling a year group between 4A and 4B costs nothing.
 *  - ANOTHER COURSE: a second place. A place is good for one course, so a
 *    child finishing Cyber Heroes and starting Cyber Explorers spends
 *    another one, and this call can be REFUSED when the licence is full.
 *    That makes it a purchase, so it is checked before the move rather than
 *    after: a half-done move leaving a child on a course the school has not
 *    paid for is worse than a move that did not happen.
 *
 * Moving to another course grants the new course and LEAVES THE OLD ONE in
 * place. A child who spent a year on Cyber Heroes keeps what they did;
 * taking it away to hand them Explorers would delete work they can still
 * see in their own hub. They have paid for both.
 *
 * Any class in the SAME school is a valid destination, including another
 * teacher's, because that is exactly what September looks like.
 */
export async function movePupil(args: {
  scope: ClassScope;
  childProfileId: string;
  toClassId: string;
}): Promise<
  | { ok: true; className: string; courseChanged: boolean; placeSpent: boolean }
  | { ok: false; error: ClassFailure; detail?: string }
> {
  /* Both ends scoped to this school IN THE QUERY, so neither a child nor a
     class from another school can be named by a hand-made request. */
  const [child, target] = await Promise.all([
    prisma.childProfile.findFirst({
      where: { id: args.childProfileId, class: classWhere(args.scope) },
      select: {
        id: true,
        userId: true,
        classId: true,
        class: { select: { productId: true } },
      },
    }),
    prisma.class.findFirst({
      where: { id: args.toClassId, orgId: args.scope.orgId, archivedAt: null },
      select: { id: true, name: true, productId: true },
    }),
  ]);
  if (!child || !target) return { ok: false, error: "class_not_found" };
  if (child.classId === target.id) {
    return { ok: true, className: target.name, courseChanged: false, placeSpent: false };
  }

  const courseChanged = child.class?.productId !== target.productId;

  /* Has this child ever held a place on the course they are moving to? Two
     reasons it might already exist: they were on that course before and have
     come back, or staff credited that place back by mistake. Either way the
     row is there and the unique index will not take a second one, so this
     decides between reviving it, creating one, and doing nothing. */
  const held = courseChanged
    ? await prisma.placeRedemption.findFirst({
        where: { childProfileId: child.id, productId: target.productId },
        select: { id: true, creditedBackAt: true },
      })
    : null;
  /* The rule itself lives in placeRule.ts, where a test can state all four
     cases in plain terms. It is a commercial rule, and the kind that gets
     quietly inverted by a later refactor with nobody noticing until a school
     is billed twice or given a year free. */
  const placeSpent = moveSpendsAPlace({
    fromProductId: child.class?.productId,
    toProductId: target.productId,
    heldForTarget: held,
  });

  if (placeSpent) {
    /* A SECOND COURSE IS A SECOND PLACE (owner, 2026-11-09), so this is a
       purchase and it can be refused. Checked before the move rather than
       after, because a half-done move that leaves a child on a course the
       school has not paid for is worse than a move that did not happen. */
    const org = await prisma.organisation.findUnique({
      where: { id: args.scope.orgId },
      select: { seatsPurchased: true },
    });
    if (!org) return { ok: false, error: "not_a_school" };
    const used = await placesUsed(args.scope.orgId);
    if (used + 1 > org.seatsPurchased) {
      return { ok: false, error: "seats_full", detail: String(Math.max(0, org.seatsPurchased - used)) };
    }
  }

  await prisma.$transaction(async (tx) => {
    await tx.childProfile.update({ where: { id: child.id }, data: { classId: target.id } });
    /* The new course, granted. Idempotent: a child moved back and forth
       between two courses already holds both, and the composite key makes
       the second grant a no-op rather than an error. */
    await tx.entitlement.upsert({
      where: { userId_productId: { userId: child.userId, productId: target.productId } },
      update: {},
      create: { userId: child.userId, productId: target.productId, source: "BUNDLE" },
    });

    if (placeSpent) {
      if (held) {
        /* Revive the credited-back row rather than insert beside it, which
           the one-per-child-per-course index would refuse anyway. Re-dated,
           because this is a new spend of it. */
        await tx.placeRedemption.update({
          where: { id: held.id },
          data: { creditedBackAt: null, creditedBy: null, redeemedAt: new Date() },
        });
      } else {
        await tx.placeRedemption.create({
          data: { orgId: args.scope.orgId, childProfileId: child.id, productId: target.productId },
        });
      }
    }
  });
  return { ok: true, className: target.name, courseChanged, placeSpent };
}

/**
 * Removing a pupil removes the account and, with it, the progress. A school
 * that removes a child is saying that child has left.
 *
 * THE PLACE IS NOT RETURNED. Deleting the user cascades to the profile, and
 * the profile's `PlaceRedemption` row survives it with a null child, because
 * that foreign key is ON DELETE SET NULL rather than CASCADE. That is the
 * commercial rule made structural: a place spent is spent. Staff can credit
 * one back for a genuine mistake (`creditPlaceBack`), which is the only way
 * a place returns to the pool.
 */
export async function removePupil(scope: ClassScope, childProfileId: string): Promise<boolean> {
  const child = await prisma.childProfile.findFirst({
    where: { id: childProfileId, class: classWhere(scope) },
    select: { userId: true },
  });
  if (!child) return false;
  await prisma.user.delete({ where: { id: child.userId } });
  return true;
}

/** Hash a picture sequence the same way a password is hashed, so a pupil can
 *  use the credentials provider that already exists. */
export async function hashPictureSequence(sequence: readonly string[]): Promise<string> {
  return bcrypt.hash(sequence.join("."), 10);
}

/**
 * Move a WHOLE class at once, and what it will cost before you press it.
 *
 * SEPTEMBER IS THE REASON. A year group finishing Cyber Heroes and starting
 * Cyber Explorers is one decision a school makes about thirty children, and
 * the only tool for it was a dropdown on every pupil row: thirty separate
 * moves, each of which can be refused when the licence runs out. A teacher
 * doing that discovers the price of the twenty-ninth child twenty-eight
 * moves in.
 *
 * So the cost is worked out for every possible destination FIRST, shown on
 * the screen, and the move itself is all or nothing.
 *
 * The rule is the same rule: `moveSpendsAPlace`, the one `movePupil` uses.
 * Same course, another class: free. Another course: one more place each,
 * minus any child who already holds one for it. There is deliberately no
 * bulk discount and no special case, because a second way of pricing a move
 * is how a commercial rule quietly drifts.
 */
export interface WholeClassOption {
  toClassId: string;
  toClassName: string;
  toCourseSlug: string;
  toCourseName: string;
  /** How many of this class's pupils would spend another place. */
  placesNeeded: number;
  /** False when the licence cannot cover it. */
  affordable: boolean;
}

export interface WholeClassPlan {
  fromClassName: string;
  pupils: number;
  placesLeft: number;
  options: WholeClassOption[];
}

/**
 * What moving this class anywhere would cost. One query for the children, one
 * for their places, one for the destinations, so a school with thirty classes
 * does not get thirty round trips.
 *
 * An ARCHIVED class is a valid source. That is the ordinary September case:
 * last year's class was ended in July and its children are moving up now.
 */
export async function planWholeClassMove(args: {
  scope: ClassScope;
  fromClassId: string;
}): Promise<WholeClassPlan | null> {
  const from = await prisma.class.findFirst({
    where: { id: args.fromClassId, ...classWhere(args.scope) },
    select: {
      id: true,
      name: true,
      productId: true,
      pupils: { select: { id: true } },
    },
  });
  if (!from) return null;

  const [org, used, targets] = await Promise.all([
    prisma.organisation.findUnique({
      where: { id: args.scope.orgId },
      select: { seatsPurchased: true },
    }),
    placesUsed(args.scope.orgId),
    prisma.class.findMany({
      where: { orgId: args.scope.orgId, archivedAt: null, id: { not: from.id } },
      orderBy: [{ yearGroup: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        productId: true,
        product: { select: { slug: true, name: true } },
      },
    }),
  ]);
  const placesLeft = Math.max(0, (org?.seatsPurchased ?? 0) - used);

  const ids = from.pupils.map((p) => p.id);
  /* Every place these children already hold, on any course, in one go. A
     child who came back to a course, or whose place was credited back by
     mistake, must not be charged for it twice. */
  const heldRows = ids.length
    ? await prisma.placeRedemption.findMany({
        where: { childProfileId: { in: ids } },
        select: { childProfileId: true, productId: true, creditedBackAt: true },
      })
    : [];
  const heldBy = new Map<string, { creditedBackAt: Date | null }>();
  for (const r of heldRows) {
    if (r.childProfileId && r.productId) {
      heldBy.set(`${r.childProfileId}:${r.productId}`, { creditedBackAt: r.creditedBackAt });
    }
  }

  const options: WholeClassOption[] = targets.map((t) => {
    /* The SAME function the move itself charges by, so the price quoted on
       the screen and the price taken cannot drift apart. */
    const placesNeeded = placesNeededForWholeClass({
      pupilIds: ids,
      fromProductId: from.productId,
      toProductId: t.productId,
      heldForTarget: (id) => heldBy.get(`${id}:${t.productId}`) ?? null,
    });
    return {
      toClassId: t.id,
      toClassName: t.name,
      toCourseSlug: t.product.slug,
      toCourseName: t.product.name,
      placesNeeded,
      affordable: placesNeeded <= placesLeft,
    };
  });

  return { fromClassName: from.name, pupils: ids.length, placesLeft, options };
}

/**
 * Do it. All or nothing: either every child lands on the new course with a
 * place behind them, or nothing moves at all.
 */
export async function moveWholeClass(args: {
  scope: ClassScope;
  fromClassId: string;
  toClassId: string;
}): Promise<
  /* toTeacherId, because a teacher can send a class to a colleague's and then
     cannot open the page they landed on. */
  | { ok: true; moved: number; placesSpent: number; toClassName: string; toTeacherId: string }
  | { ok: false; error: ClassFailure; detail?: string }
> {
  const [from, target] = await Promise.all([
    prisma.class.findFirst({
      where: { id: args.fromClassId, ...classWhere(args.scope) },
      select: {
        id: true,
        productId: true,
        pupils: { select: { id: true, userId: true } },
      },
    }),
    prisma.class.findFirst({
      /* The destination must still be running. Moving a year group INTO a
         class whose year has been ended would put thirty children somewhere
         they cannot sign in. */
      where: { id: args.toClassId, orgId: args.scope.orgId, archivedAt: null },
      select: { id: true, name: true, productId: true, teacherId: true },
    }),
  ]);
  if (!from || !target || from.id === target.id) return { ok: false, error: "class_not_found" };
  if (from.pupils.length === 0) return { ok: false, error: "no_pupils" };

  const ids = from.pupils.map((p) => p.id);
  const heldRows = await prisma.placeRedemption.findMany({
    where: { childProfileId: { in: ids }, productId: target.productId },
    select: { id: true, childProfileId: true, creditedBackAt: true },
  });
  const heldBy = new Map(heldRows.map((r) => [r.childProfileId as string, r]));

  /* Per child here, because this one has to know WHICH children spend a
     place: each of them needs a ledger row written or revived. The count is
     the same number `placesNeededForWholeClass` quotes on the screen, and
     placeRule.test.ts asserts that those two agree, because a screen that
     quotes one price while the move takes another is the worst bug this
     feature could have. */
  const spenders = from.pupils.filter((p) =>
    moveSpendsAPlace({
      fromProductId: from.productId,
      toProductId: target.productId,
      heldForTarget: heldBy.get(p.id) ?? null,
    }),
  );

  if (spenders.length > 0) {
    /* Checked once, for the whole class, BEFORE anything moves. That is the
       difference between this and thirty separate moves: a school cannot end
       up with nineteen children on a course it has paid for and eleven
       stranded on one it has not. */
    const org = await prisma.organisation.findUnique({
      where: { id: args.scope.orgId },
      select: { seatsPurchased: true },
    });
    if (!org) return { ok: false, error: "not_a_school" };
    const used = await placesUsed(args.scope.orgId);
    if (used + spenders.length > org.seatsPurchased) {
      return {
        ok: false,
        error: "seats_full",
        detail: String(Math.max(0, org.seatsPurchased - used)),
      };
    }
  }

  /* Rows to revive versus rows to write, decided out here so the transaction
     is a handful of set-based statements rather than one round trip per
     child. */
  const revive = spenders.map((p) => heldBy.get(p.id)?.id).filter((id): id is string => !!id);
  const create = spenders
    .filter((p) => !heldBy.get(p.id))
    .map((p) => ({ orgId: args.scope.orgId, childProfileId: p.id, productId: target.productId }));

  await prisma.$transaction(async (tx) => {
    await tx.childProfile.updateMany({
      where: { id: { in: ids }, class: { orgId: args.scope.orgId } },
      data: { classId: target.id },
    });

    /* The new course granted to each of them, the old one left alone: a
       child keeps what they already did. Idempotent through the composite
       key, so a child who already had it is a no-op rather than an error. */
    for (const p of from.pupils) {
      await tx.entitlement.upsert({
        where: { userId_productId: { userId: p.userId, productId: target.productId } },
        update: {},
        create: { userId: p.userId, productId: target.productId, source: "BUNDLE" },
      });
    }

    if (revive.length) {
      await tx.placeRedemption.updateMany({
        where: { id: { in: revive } },
        data: { creditedBackAt: null, creditedBy: null, redeemedAt: new Date() },
      });
    }
    if (create.length) {
      await tx.placeRedemption.createMany({ data: create });
    }
  });

  return {
    ok: true,
    moved: from.pupils.length,
    placesSpent: spenders.length,
    toClassName: target.name,
    toTeacherId: target.teacherId,
  };
}
