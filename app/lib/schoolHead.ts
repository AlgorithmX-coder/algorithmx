import type { LearnerOrgKind } from "@prisma/client";
import { cookies } from "next/headers";
import { prisma } from "@/app/lib/prisma";
import { courseName } from "@/app/lib/schoolPlaces";
import { pickSchool, SCHOOL_CHOICE_COOKIE, type SchoolChoice } from "@/app/lib/schoolChoice";
import { trialStatus } from "@/app/lib/orgTrial";
import { newInviteToken } from "@/app/lib/aiClearedAdmin";
import { emailEquals, normaliseEmail } from "@/app/lib/emailIdentity";
import { SCHOOLS_EMAIL, sendTeacherInvite } from "@/app/lib/schoolOps";

/**
 * The head's side of the school platform.
 *
 * WHO THIS IS FOR. Two different people were being served one screen. A
 * teacher wants their own class: who is stuck, what the code is, add a
 * child. Whoever signed the licence wants none of that. They want to know
 * how many places they bought, how many are gone, who on their staff has
 * access, and whether the thing is being used - and if it is not, they
 * want to see that in one glance, in week three, not in July.
 *
 * `/schools/classes` is the teacher's screen. This is the other one.
 *
 * THE OWNERSHIP RULE, SAME AS `classProgress.ts`. Every query here filters
 * on the org in the query itself, with the orgId taken from the signed-in
 * user's own ADMIN membership, never from a request. A class id or a pupil
 * id from another school reaches nothing, because nothing here accepts one.
 *
 * READ ONLY, with one exception: inviting a member of staff. A head cannot
 * change a child's progress from here, cannot see more about a child than
 * their teacher can, and cannot buy places (that is a conversation, not a
 * button - see `needMorePlaces` on the page).
 */

export interface HeadContext {
  orgId: string;
  orgName: string;
  kind: LearnerOrgKind;
  /** Its stages of education, which decide the courses it may run. */
  stages: string[];
  seatsPurchased: number;
  trialExpiresAt: Date | null;
  revokedAt: Date | null;
  /** Every school they head, newest first, so a screen can offer the switch. */
  schools: SchoolChoice[];
}

/**
 * The school this person is the head of, or null.
 *
 * ADMIN only. A teacher is a MANAGER and gets null here, which is what
 * sends them back to their own classes rather than into this screen. The
 * first person we set up at a school is created ADMIN by `createSchool`,
 * so the head of computing who signed the licence lands here and the
 * staff they invite afterwards do not.
 */
export async function getHeadContext(userId: string): Promise<HeadContext | null> {
  if (!userId) return null;
  /* The same choice as getSchoolContext, deliberately. This was its own
     `findFirst` with no `orderBy`, so somebody who heads two schools could
     be shown one school on /schools/overview and the other on
     /schools/classes, which is worse than either screen being wrong alone.
     One picker, one cookie, one answer. */
  const members = await prisma.orgMember.findMany({
    where: { userId, role: "ADMIN", org: { school: { isNot: null } } },
    orderBy: { createdAt: "desc" },
    select: {
      org: {
        select: {
          id: true,
          name: true,
          seatsPurchased: true,
          trialExpiresAt: true,
          revokedAt: true,
          school: { select: { kind: true, stages: true } },
        },
      },
    },
  });
  if (members.length === 0) return null;

  const schools: SchoolChoice[] = members.map((m) => ({
    orgId: m.org.id,
    name: m.org.name,
    live: m.org.revokedAt === null && trialStatus(m.org.trialExpiresAt) !== "expired",
  }));
  const preferred = (await cookies()).get(SCHOOL_CHOICE_COOKIE)?.value ?? null;
  const chosen = pickSchool(schools, preferred);
  const org = members.find((m) => m.org.id === chosen?.orgId)!.org;
  if (!org.school) return null;

  return {
    orgId: org.id,
    orgName: org.name,
    kind: org.school.kind,
    stages: org.school.stages,
    seatsPurchased: org.seatsPurchased,
    trialExpiresAt: org.trialExpiresAt,
    revokedAt: org.revokedAt,
    schools,
  };
}

export interface ClassRollUp {
  id: string;
  name: string;
  yearGroup: number | null;
  code: string;
  courseName: string;
  courseSlug: string;
  weeksCount: number;
  teacherName: string;
  pupils: number;
  /** Pupils who have opened at least one week. */
  started: number;
  /** Pupils who have finished every week of the course. */
  finished: number;
  /** Weeks completed across the class, over weeks available to it. */
  weeksDone: number;
  weeksPossible: number;
  /** The most recent time any pupil in this class touched a lesson. */
  lastSeen: Date | null;
}

/**
 * Every live class in the school, rolled up.
 *
 * Two queries whatever the size of the school, not one per class: the
 * classes with their pupils' ids, then every progress row belonging to a
 * pupil in this org in one go. A primary with thirty classes would
 * otherwise open sixty connections to draw one page.
 *
 * A progress row only counts towards a class if it is against the course
 * that class runs. A child moved up from a Cyber Heroes class into a Cyber
 * Explorers one keeps both sets of rows, and the year 8 class must not be
 * credited with the twenty weeks they did in year 4.
 */
export async function listClassRollUps(orgId: string): Promise<ClassRollUp[]> {
  const classes = await prisma.class.findMany({
    where: { orgId, archivedAt: null },
    orderBy: [{ yearGroup: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      yearGroup: true,
      code: true,
      teacher: { select: { name: true, email: true } },
      product: { select: { id: true, slug: true, name: true, weeksCount: true } },
      pupils: { select: { id: true } },
    },
  });
  if (classes.length === 0) return [];

  const pupilIds = classes.flatMap((k) => k.pupils.map((p) => p.id));
  const rows = pupilIds.length
    ? await prisma.progress.findMany({
        /* scoped through the relation as well as the id list, so even a
           stale id cannot reach another school's rows */
        where: { childProfileId: { in: pupilIds }, childProfile: { class: { orgId } } },
        select: { childProfileId: true, productId: true, completedAt: true, updatedAt: true },
      })
    : [];

  /* childProfileId -> productId -> { done, touched, last } */
  const byChild = new Map<string, Map<string, { done: number; touched: number; last: Date }>>();
  for (const r of rows) {
    const mine = byChild.get(r.childProfileId) ?? new Map();
    const cell = mine.get(r.productId) ?? { done: 0, touched: 0, last: r.updatedAt };
    cell.touched += 1;
    if (r.completedAt) cell.done += 1;
    if (r.updatedAt > cell.last) cell.last = r.updatedAt;
    mine.set(r.productId, cell);
    byChild.set(r.childProfileId, mine);
  }

  return classes.map((k) => {
    const weeksCount = k.product.weeksCount || 20;
    let started = 0;
    let finished = 0;
    let weeksDone = 0;
    let lastSeen: Date | null = null;

    for (const p of k.pupils) {
      const cell = byChild.get(p.id)?.get(k.product.id);
      if (!cell) continue;
      if (cell.touched > 0) started += 1;
      weeksDone += cell.done;
      if (cell.done >= weeksCount) finished += 1;
      if (!lastSeen || cell.last > lastSeen) lastSeen = cell.last;
    }

    return {
      id: k.id,
      name: k.name,
      yearGroup: k.yearGroup,
      code: k.code,
      courseName: courseName(k.product.slug, k.product.name),
      courseSlug: k.product.slug,
      weeksCount,
      /* A teacher who has not set a display name is shown by the email they
         were invited on, because a blank column in a staff list reads as a
         bug rather than as a missing preference. */
      teacherName: k.teacher.name?.trim() || k.teacher.email || "Unnamed",
      pupils: k.pupils.length,
      started,
      finished,
      weeksDone,
      weeksPossible: k.pupils.length * weeksCount,
      lastSeen,
    };
  });
}

export interface StaffRow {
  userId: string;
  name: string;
  email: string | null;
  /** True for whoever holds the licence. There can be more than one. */
  isHead: boolean;
  classes: number;
  pupils: number;
  joinedAt: Date;
}

/**
 * The adults with access, and what each of them is running.
 *
 * This is the list a head checks when somebody leaves, so it carries the
 * only two facts that matter for that decision: how many classes would be
 * left without an owner, and how many children are in them.
 */
export async function listStaff(orgId: string): Promise<StaffRow[]> {
  const [members, classes] = await Promise.all([
    prisma.orgMember.findMany({
      where: { orgId, role: { in: ["ADMIN", "MANAGER"] } },
      orderBy: { createdAt: "asc" },
      select: {
        role: true,
        createdAt: true,
        user: { select: { id: true, name: true, email: true } },
      },
    }),
    prisma.class.findMany({
      where: { orgId, archivedAt: null },
      select: { teacherId: true, _count: { select: { pupils: true } } },
    }),
  ]);

  const load = new Map<string, { classes: number; pupils: number }>();
  for (const k of classes) {
    const cell = load.get(k.teacherId) ?? { classes: 0, pupils: 0 };
    cell.classes += 1;
    cell.pupils += k._count.pupils;
    load.set(k.teacherId, cell);
  }

  return members.map((m) => ({
    userId: m.user.id,
    name: m.user.name?.trim() || m.user.email || "Unnamed",
    email: m.user.email,
    isHead: m.role === "ADMIN",
    classes: load.get(m.user.id)?.classes ?? 0,
    pupils: load.get(m.user.id)?.pupils ?? 0,
    joinedAt: m.createdAt,
  }));
}

/** Invites sent and not yet claimed, oldest first. */
export async function listPendingInvites(orgId: string) {
  return prisma.teacherInvite.findMany({
    where: { orgId, claimedAt: null },
    orderBy: { invitedAt: "asc" },
    select: { id: true, email: true, invitedAt: true, role: true },
  });
}

export type InviteFailure = "bad_email" | "already_staff" | "already_invited" | "not_sent";

/**
 * Invite a member of staff.
 *
 * The one write on this screen, and the reason the screen had to exist: a
 * school's first teacher account was created by us at the point of sale and
 * there was no way to make a second one. Every school with more than one
 * teacher was a support email.
 *
 * MANAGER, not ADMIN. Somebody invited here gets their own classes and
 * their own pupils' progress, and does not get this screen: places, staff
 * and the licence stay with whoever signed for them.
 */
export async function inviteStaff(args: {
  orgId: string;
  orgName: string;
  kind: LearnerOrgKind;
  email: string;
  origin: string;
}): Promise<{ ok: true; link: string; emailed: boolean } | { ok: false; error: InviteFailure }> {
  const email = normaliseEmail(args.email);
  /* Deliberately loose. The strictest thing worth asking of an address is
     that a human typed something that could be one; anything tighter
     rejects a real school address eventually, and the invite only works if
     the address receives it anyway. */
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 160) {
    return { ok: false, error: "bad_email" };
  }

  const already = await prisma.orgMember.findFirst({
    where: { orgId: args.orgId, user: { email: emailEquals(email) }, role: { in: ["ADMIN", "MANAGER"] } },
    select: { id: true },
  });
  if (already) return { ok: false, error: "already_staff" };

  const open = await prisma.teacherInvite.findFirst({
    where: { orgId: args.orgId, email, claimedAt: null },
    select: { id: true },
  });
  if (open) return { ok: false, error: "already_invited" };

  /* A claimed invite for this address can be replaced: it means the person
     joined and then lost the account, which is a real support case. The
     unique constraint is (orgId, email), so the row is updated rather than
     added. */
  const token = newInviteToken(args.orgId.slice(0, 6));
  await prisma.teacherInvite.upsert({
    where: { orgId_email: { orgId: args.orgId, email } },
    create: { orgId: args.orgId, email, inviteToken: token, role: "MANAGER" },
    update: { inviteToken: token, role: "MANAGER", invitedAt: new Date(), claimedAt: null, userId: null },
  });

  const link = `${args.origin}/schools/join/${token}`;
  let emailed = true;
  try {
    /* The same sender as the head's own invite, so the branding and the
       reply-to address live in one place, but `colleague` switches the
       words: the head's invite announces a licence and its standing, and
       a teacher added by their own head does not need to be told what the
       school bought. It reads as a letter from a supplier rather than
       from the person down the corridor. */
    await sendTeacherInvite({
      to: email,
      token,
      schoolName: args.orgName,
      kind: args.kind,
      seats: 0,
      trialDays: null,
      origin: args.origin,
      colleague: true,
    });
  } catch (err) {
    /* The invite row exists either way, and the link is handed back to the
       head on screen, so a mail failure costs them a copy and paste rather
       than the whole operation. */
    emailed = false;
    console.error("[schools/overview] staff invite email failed", err instanceof Error ? err.message : err);
  }
  return { ok: true, link, emailed };
}

export interface PlacesByClass {
  classId: string;
  name: string;
  teacherId: string;
  teacherName: string;
  archived: boolean;
  /** Places held by the pupils in this class now, on any course. */
  places: number;
  pupils: number;
}

export interface PlacesByTeacher {
  userId: string;
  name: string;
  /** Live classes they own. */
  classes: number;
  /** Places held by pupils in every class they own, live or archived. */
  places: number;
}

export interface PlacesSplit {
  byClass: PlacesByClass[];
  byTeacher: PlacesByTeacher[];
  /** Spent places that no class can be credited with: the pupil has left. */
  unattributed: number;
}

/**
 * Where the shared pool went, by class and by the teacher who owns it.
 *
 * Owner, 2026-11-26: every teacher draws from ONE pool. Nothing is set aside
 * for a class or a teacher, and classes are the only split there is, so the
 * lead needs to see who has been using it. This is reporting, not an
 * allocation: nothing here limits anybody.
 *
 * A place is credited to the class its pupil sits in today, because that is
 * the only place the pupil is. A pupil who moved up a course carries both
 * their places into the new class, which is right: both are spent on them.
 * Places spent on pupils who have since left have no class, and are counted
 * once, apart, so the columns still add up to what was spent.
 */
export async function placesSplit(orgId: string): Promise<PlacesSplit> {
  const [ledger, classes, members] = await Promise.all([
    prisma.placeRedemption.findMany({
      where: { orgId, creditedBackAt: null },
      select: { child: { select: { classId: true } } },
    }),
    prisma.class.findMany({
      where: { orgId },
      orderBy: [{ archivedAt: { sort: "asc", nulls: "first" } }, { yearGroup: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        archivedAt: true,
        teacher: { select: { id: true, name: true, email: true } },
        _count: { select: { pupils: true } },
      },
    }),
    prisma.orgMember.findMany({
      where: { orgId, role: { in: ["ADMIN", "MANAGER"] } },
      orderBy: { createdAt: "asc" },
      select: { user: { select: { id: true, name: true, email: true } } },
    }),
  ]);

  const perClass = new Map<string, number>();
  let unattributed = 0;
  for (const row of ledger) {
    const classId = row.child?.classId;
    if (!classId) {
      unattributed += 1;
      continue;
    }
    perClass.set(classId, (perClass.get(classId) ?? 0) + 1);
  }

  const nameOf = (u: { name: string | null; email: string | null }) => u.name?.trim() || u.email || "Unnamed";

  const byClass: PlacesByClass[] = classes.map((k) => ({
    classId: k.id,
    name: k.name,
    teacherId: k.teacher.id,
    teacherName: nameOf(k.teacher),
    archived: k.archivedAt !== null,
    places: perClass.get(k.id) ?? 0,
    pupils: k._count.pupils,
  }));
  /* A pupil whose class was deleted outright has nowhere to be counted. */
  const known = new Set(classes.map((k) => k.id));
  for (const [classId, n] of perClass) if (!known.has(classId)) unattributed += n;

  /* Every member of staff gets a row, including the ones who have spent
     nothing, then anybody who owns a class without being staff any more
     (a teacher who left), so no class's places drop out of the total. */
  const teachers = new Map<string, PlacesByTeacher>();
  for (const m of members) teachers.set(m.user.id, { userId: m.user.id, name: nameOf(m.user), classes: 0, places: 0 });
  for (const k of byClass) {
    const t = teachers.get(k.teacherId) ?? { userId: k.teacherId, name: k.teacherName, classes: 0, places: 0 };
    if (!k.archived) t.classes += 1;
    t.places += k.places;
    teachers.set(k.teacherId, t);
  }

  return {
    byClass: byClass.filter((k) => !k.archived || k.places > 0),
    byTeacher: [...teachers.values()].sort((a, b) => b.places - a.places || a.name.localeCompare(b.name)),
    unattributed,
  };
}

/**
 * Whoever holds the licence: the earliest ADMIN at the school, or, before
 * they have claimed their invite, the address the ADMIN invite went to. The
 * person a teacher is pointed at when the places run out.
 */
export async function licenceHolder(orgId: string): Promise<{ name: string | null; email: string | null } | null> {
  const m = await prisma.orgMember.findFirst({
    where: { orgId, role: "ADMIN" },
    orderBy: { createdAt: "asc" },
    select: { user: { select: { name: true, email: true } } },
  });
  if (m) return { name: m.user.name?.trim() || null, email: m.user.email };
  const invite = await prisma.teacherInvite.findFirst({
    where: { orgId, role: "ADMIN" },
    orderBy: { invitedAt: "asc" },
    select: { email: true },
  });
  return invite ? { name: null, email: invite.email } : null;
}

/**
 * Who a member of staff should ask when the places run out, in one line.
 *
 * Owner, 2026-11-26: a teacher who hits an empty pool is pointed at the lead,
 * not at us. Buying places is the lead's conversation with us; a teacher
 * writing to us directly only adds a step. The lead themselves is pointed at
 * us, since there is nobody above them to ask.
 */
export async function whoAddsPlaces(
  orgId: string,
  userId: string,
  noun = "school",
): Promise<{ isHead: boolean; holder: string | null; ask: string }> {
  const [mine, holder] = await Promise.all([
    prisma.orgMember.findUnique({ where: { orgId_userId: { orgId, userId } }, select: { role: true } }),
    licenceHolder(orgId),
  ]);
  const label = holder ? (holder.name && holder.email ? `${holder.name} (${holder.email})` : holder.name ?? holder.email) : null;
  const isHead = mine?.role === "ADMIN";
  const ask = isHead
    ? `Email ${SCHOOLS_EMAIL} to add places.`
    : label
      ? `Ask ${label}, who holds the licence, for more places.`
      : `Ask whoever holds your ${noun}'s licence for more places.`;
  return { isHead, holder: label, ask };
}
