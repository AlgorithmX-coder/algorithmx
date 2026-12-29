import { prisma } from "@/app/lib/prisma";
import { schoolMail } from "./schoolMail";
import { sendEmail } from "@/app/lib/resend";
import { opsAlert } from "@/app/lib/opsAlert";
import { newInviteToken } from "@/app/lib/aiClearedAdmin";
import { lockPlaces } from "@/app/lib/schoolPlaces";
import { normaliseEmail } from "@/app/lib/emailIdentity";
import { inviteRefusal, roleAfterInvite, type InviteRefusal } from "@/app/lib/inviteRule";
import { closedReason } from "@/app/lib/schoolClosed";
import type { LearnerOrgKind } from "@prisma/client";
import { defaultStagesFor, parseStages, type SchoolStage } from "@/app/lib/schoolStages";

/* The AlgorithmX side of schools and the other learning groups that teach
 * children: each at a glance, creating one by hand with its first teacher
 * invite, and claiming that invite. The schools analog of aiClearedOps.ts.
 * Never import from a client component.
 *
 * A school and a youth club, home-ed co-op or online school are the same
 * thing here, told apart by SchoolProfile.kind. Since 2026-12-04 they are
 * one package and one staff tab; `kind` stays so a group's own screens can
 * say "leader" and "young people", and so staff can filter by it. */

export interface SchoolRow {
  id: string;
  slug: string;
  name: string;
  /** School, or another learning group (youth club, home-ed co-op...). */
  kind: LearnerOrgKind;
  sector: string | null;
  contactName: string | null;
  seatsPurchased: number;
  pupilsUsed: number;
  classes: number;
  lastActivity: string | null;
  createdAt: string;
  trialExpiresAt: string | null;
  revokedAt: string | null;
  paidVia: "stripe" | "manual";
  /** Set by staff when a manual deal’s money arrived. See paidState.ts. */
  paidAt: string | null;
  stripeCustomerId: string | null;
}

/**
 * Every school and every other learning group, or only one kind of them.
 *
 * Both are the same thing underneath and this is the same query: they teach
 * children on the same courses, through the same classes, pupils and places
 * ledger. Left out, `kind` lists both, which is what the one Schools tab
 * shows; each row carries its kind so the tab can mark and filter it.
 */
export async function listLearnerOrgs(kind?: LearnerOrgKind): Promise<SchoolRow[]> {
  const orgs = await prisma.organisation.findMany({
    where: kind ? { school: { kind } } : { school: { isNot: null } },
    orderBy: { createdAt: "desc" },
    include: {
      school: { select: { kind: true } },
      classes: {
        where: { archivedAt: null },
        select: { id: true, pupils: { select: { id: true, progress: { select: { updatedAt: true } } } } },
      },
    },
  });
  return orgs.map((o) => {
    const pupils = o.classes.flatMap((c) => c.pupils);
    const stamps = pupils.flatMap((p) => p.progress.map((r) => r.updatedAt));
    const last = stamps.length ? new Date(Math.max(...stamps.map((d) => d.getTime()))) : null;
    return {
      id: o.id,
      slug: o.slug,
      name: o.name,
      kind: o.school?.kind ?? "SCHOOL",
      sector: o.sector,
      contactName: o.contactName,
      seatsPurchased: o.seatsPurchased,
      pupilsUsed: pupils.length,
      classes: o.classes.length,
      lastActivity: last ? last.toISOString() : null,
      createdAt: o.createdAt.toISOString(),
      trialExpiresAt: o.trialExpiresAt ? o.trialExpiresAt.toISOString() : null,
      revokedAt: o.revokedAt ? o.revokedAt.toISOString() : null,
      paidVia: o.stripeCustomerId ? "stripe" : "manual",
      paidAt: o.paidAt ? o.paidAt.toISOString() : null,
      stripeCustomerId: o.stripeCustomerId,
    };
  });
}

export function platformLearnerOrgTotals(rows: SchoolRow[]) {
  return {
    schools: rows.length,
    seatsLicensed: rows.reduce((a, r) => a + r.seatsPurchased, 0),
    pupilsUsed: rows.reduce((a, r) => a + r.pupilsUsed, 0),
    classes: rows.reduce((a, r) => a + r.classes, 0),
  };
}

function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/&/g, " and ")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "school"
  );
}

/* Create a school by hand (a licence deal, or a test school) and its first
 * teacher invite. No Class is created yet - Class.teacherId is a real
 * User, and none exists until the invite is claimed. */
export async function createSchool(args: {
  name: string;
  /** School or other organisation. Decides nothing but the staff tab it
   *  appears under and the words used about it. */
  kind?: LearnerOrgKind;
  /** The stages of education it teaches, which decide the courses it may
   *  put a class on (see schoolStages.ts). Staff choose them; where nobody
   *  does (a card purchase) the kind's usual stages are used, so a school
   *  is never created with none. */
  stages?: readonly SchoolStage[] | null;
  sector?: string | null;
  country?: string | null;
  city?: string | null;
  contactName?: string | null;
  contactRole?: string | null;
  contactPhone?: string | null;
  safeguardingContact?: string | null;
  seatsPurchased: number;
  /** Set when this school is being started on a trial, so the invite email
   *  leads with the trial instead of announcing places nobody bought. */
  trialDays?: number | null;
  teacherEmail: string;
  origin: string;
}) {
  const base = slugify(args.name);
  let slug = base;
  for (let i = 2; await prisma.organisation.findUnique({ where: { slug }, select: { id: true } }); i++) slug = `${base}-${i}`;
  const org = await prisma.organisation.create({
    data: {
      name: args.name.trim(),
      slug,
      sector: args.sector?.trim() || null,
      country: args.country?.trim() || null,
      city: args.city?.trim() || null,
      contactName: args.contactName?.trim() || null,
      contactRole: args.contactRole?.trim() || null,
      contactPhone: args.contactPhone?.trim() || null,
      plan: "TEAM",
      seatsPurchased: args.seatsPurchased,
    },
  });
  /* No helpline number is collected here. The course shows children no
     phone line, number or named service (owner rule, 2026-11-17); their team
     is the trusted grown-ups they name themselves. contactPhone above is the
     school contact's own number, for staff, and never reaches a child. */
  await prisma.schoolProfile.create({
    data: {
      orgId: org.id,
      kind: args.kind ?? "SCHOOL",
      stages: parseStages(args.stages ? [...args.stages] : null) ?? defaultStagesFor(args.kind ?? "SCHOOL"),
      safeguardingContact: args.safeguardingContact?.trim() || null,
    },
  });
  const token = newInviteToken(slug.slice(0, 6));
  await prisma.teacherInvite.create({ data: { orgId: org.id, email: normaliseEmail(args.teacherEmail), inviteToken: token, role: "ADMIN" } });
  let emailed = true;
  try {
    await sendTeacherInvite({ to: args.teacherEmail, token, schoolName: org.name, kind: args.kind ?? "SCHOOL", seats: args.seatsPurchased, trialDays: args.trialDays ?? null, origin: args.origin });
  } catch (err) {
    emailed = false;
    console.error("[admin/schools] teacher invite email failed", err instanceof Error ? err.message : err);
    await opsAlert({ what: "A teacher invite email did not send", detail: { school: org.name, slug, teacherEmail: args.teacherEmail, link: `${args.origin}/schools/join/${token}` }, error: err });
  }
  return { org, token, link: `${args.origin}/schools/join/${token}`, emailed };
}

/* Change what a school has bought, after it was created.
 *
 * There was no way to do this at all: seatsPurchased was set once, by
 * whoever created the school, and never again. That made the ordinary
 * second conversation impossible - a trial becoming a licence, or a school
 * buying another twenty-five places in January - and the only way through
 * was editing the database by hand.
 *
 * It will not go below the places already spent. The ledger is what
 * `available` is counted against, so a school licensed for fewer places
 * than it has spent is a school quietly teaching children nobody paid for,
 * and that is not a state staff should be able to create by typing a
 * smaller number. Staff who really mean it take the pupils out first, or
 * close the school's access.
 *
 * A licence changing is worth a trail, so it alerts like a trial grant. */
export type SetPlacesFailure = "not_found" | "below_spent";

export interface SetPlacesOk {
  ok: true;
  /** What it is now. */
  places: number;
  /** Ledger rows, which is the floor this refused to go under. */
  spent: number;
  /** What it was, so the screen can say what changed. */
  previous: number;
}

export async function setPlaces(args: {
  orgId: string;
  places: number;
  actor: { name: string; email: string | null };
}): Promise<SetPlacesOk | { ok: false; error: SetPlacesFailure; spent?: number }> {
  const org = await prisma.organisation.findUnique({
    where: { id: args.orgId },
    select: { id: true, name: true, slug: true, seatsPurchased: true },
  });
  if (!org) return { ok: false, error: "not_found" };

  /* Under the places lock, so a licence cannot be cut below what a teacher is
     spending at this moment. */
  const spent = await prisma.$transaction(async (tx) => {
    const places = await lockPlaces(tx, org.id);
    const used = places?.used ?? 0;
    if (args.places >= used && args.places !== org.seatsPurchased) {
      await tx.organisation.update({ where: { id: org.id }, data: { seatsPurchased: args.places } });
    }
    return used;
  });
  if (args.places < spent) return { ok: false, error: "below_spent", spent };

  /* Saying the same number again is a success that changes nothing, and in
     particular does not raise an alert: staff re-saving a form they did not
     edit should not look like a licence change in the ops mailbox. */
  if (args.places === org.seatsPurchased) {
    return { ok: true, places: args.places, spent, previous: org.seatsPurchased };
  }

  await opsAlert({
    what: "Places changed",
    detail: {
      org: org.name,
      slug: org.slug,
      from: org.seatsPurchased,
      to: args.places,
      spent,
      changedBy: args.actor.email ?? args.actor.name,
    },
  });
  return { ok: true, places: args.places, spent, previous: org.seatsPurchased };
}

/* Change the stages of education a school teaches, from its own page.
 *
 * The stages decide which courses a NEW class can go on, and nothing else.
 * Narrowing them does not touch a class that already exists: its pupils
 * keep their places and their course, a teacher can still move a pupil in
 * or out of it, and it is only that course's card in the new-class picker
 * that goes. Widening them simply adds cards.
 *
 * At least one stage, always: the caller has already cleaned the list with
 * parseStages, which refuses an empty one. Like a change of places, it is
 * a change to what a school bought, so it leaves a trail. */
export async function setStages(args: {
  orgId: string;
  stages: readonly SchoolStage[];
  actor: { name: string; email: string | null };
}): Promise<{ ok: true; stages: SchoolStage[]; previous: SchoolStage[] } | { ok: false; error: "not_found" | "bad_stages" }> {
  const stages = parseStages([...args.stages]);
  if (!stages) return { ok: false, error: "bad_stages" };
  const org = await prisma.organisation.findUnique({
    where: { id: args.orgId },
    select: { name: true, slug: true, school: { select: { id: true, stages: true } } },
  });
  if (!org?.school) return { ok: false, error: "not_found" };
  const previous = parseStages(org.school.stages) ?? [];
  if (previous.join() === stages.join()) return { ok: true, stages, previous };

  await prisma.schoolProfile.update({ where: { id: org.school.id }, data: { stages } });
  await opsAlert({
    what: "Stages of education changed",
    detail: {
      org: org.name,
      slug: org.slug,
      from: previous.join(", ") || "none",
      to: stages.join(", "),
      changedBy: args.actor.email ?? args.actor.name,
    },
  });
  return { ok: true, stages, previous };
}

export type ClaimInviteFailure = "not_found" | InviteRefusal;

/* Claim a teacher invite: wires the person into the school as an
 * OrgMember, and, if nobody has claimed anything at this school yet,
 * gives them a first class to start from. */
export async function claimTeacherInvite(
  token: string,
  userId: string,
): Promise<{ ok: true; orgId: string; orgName: string } | { ok: false; error: ClaimInviteFailure }> {
  const invite = await prisma.teacherInvite.findUnique({
    where: { inviteToken: token },
    include: { org: { select: { id: true, name: true, revokedAt: true, trialExpiresAt: true } } },
  });
  if (!invite) return { ok: false, error: "not_found" };
  const [user, member] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { email: true, role: true } }),
    prisma.orgMember.findUnique({ where: { orgId_userId: { orgId: invite.orgId, userId } }, select: { role: true } }),
  ]);
  const refused = inviteRefusal({
    userId,
    userEmail: user?.email,
    userRole: user?.role ?? "learner",
    inviteEmail: invite.email,
    inviteUserId: invite.userId,
    schoolClosed: closedReason(invite.org) !== null,
  });
  if (refused) return { ok: false, error: refused };

  if (!invite.claimedAt) {
    await prisma.$transaction([
      prisma.teacherInvite.update({ where: { id: invite.id }, data: { claimedAt: new Date(), userId } }),
      prisma.orgMember.upsert({
        where: { orgId_userId: { orgId: invite.orgId, userId } },
        update: { role: roleAfterInvite(member?.role ?? null, invite.role) },
        create: { orgId: invite.orgId, userId, role: invite.role },
      }),
    ]);
  }

  /* No starter class. One used to be made here, always on Cyber Heroes,
     before anybody had chosen a course (owner, 2026-12-04: "not all of them
     are going to be assigned to Cyber Heroes"). The teacher lands on an
     empty classes page whose make-a-class panel asks which course. */
  return { ok: true, orgId: invite.orgId, orgName: invite.org.name };
}

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);
}

/** Where a school writes in. Never a person: staff change, an address does
 *  not, and a teacher should not be replying to whoever happened to set
 *  their school up. */
export const SCHOOLS_EMAIL = "admissions@algorithmx.co.uk";

/**
 * The first teacher's invite.
 *
 * Says nothing about which course. A school picks a course per class, and
 * naming one in the welcome email is both wrong for a school that bought
 * something else and the reason the whole product used to read as a single
 * course. The same email has to work for a primary school running Cyber
 * Heroes and a secondary running Cyber Explorers.
 *
 * On a trial it leads with the trial rather than with a number of places.
 * It used to announce however many places were posted, which on a trial was
 * a hardcoded 30 that nobody had agreed to buy.
 *
 * `colleague` switches it to the other kind of invite: one teacher adding
 * another from the head's own screen. That reader does not need to be told
 * what their school bought, and should not be. Announcing a licence to
 * somebody down the corridor reads as a letter from a supplier.
 */
export async function sendTeacherInvite(args: { to: string; token: string; schoolName: string; kind?: LearnerOrgKind; seats: number; trialDays?: number | null; origin: string; colleague?: boolean }) {
  const link = `${args.origin}/schools/join/${args.token}`;
  const school = esc(args.schoolName);
  const isOrg = args.kind === "ORGANISATION";
  const onTrial = Boolean(args.trialDays && args.trialDays > 0);

  if (args.colleague) {
    const group = isOrg ? "group" : "class";
    const groups = isOrg ? "groups" : "classes";
    const people = isOrg ? "young people" : "children";
    const head = isOrg ? "whoever runs AlgorithmX for" : "whoever holds the licence at";
    const cHeadline = `You have been added to AlgorithmX at ${school}.`;
    const cSub = `Set up your account from the link below and you land on your own ${groups}, ready to make one and add your ${people}. Each one gets a login card with the ${group} code on it, so nobody has to remember an email address.`;
    const cHtml = schoolMail({
      eyebrow: isOrg ? "For organisations" : "For schools",
      headline: cHeadline,
      body: [cSub],
      button: "Set up my account",
      link,
      after: `This invite was sent by ${head} ${school}. Anything we can help with, write to <a href="mailto:${SCHOOLS_EMAIL}" style="color:#0a7085">${SCHOOLS_EMAIL}</a>.`,
    });
    const cText = `You have been added to AlgorithmX at ${args.schoolName}.\n\nSet up your account: ${link}\n\nYou land on your own ${groups}, ready to make one and add your ${people}.\n\nAnything we can help with, write to ${SCHOOLS_EMAIL}.\n`;
    return sendEmail({ to: args.to, subject: `You have been added to AlgorithmX at ${args.schoolName}`, html: cHtml, text: cText, replyTo: SCHOOLS_EMAIL });
  }

  /* ONE HEADLINE, for every school, every organisation and every course.
     It used to lead with either a course name or a number of places, and
     both are wrong to lead with: a course name is wrong for a school that
     bought something else, and a number of places on a trial was a figure
     nobody had agreed to buy. What the reader wants to know first is that
     the thing they signed for exists and is theirs. The standing goes in
     the line underneath, where a wrong guess cannot be the first words. */
  const headline = `${school} is ready for AlgorithmX.`;
  const standing = onTrial
    ? `You are on a ${args.trialDays}-day trial, so everything is open and nothing is charged.`
    : `Your licence covers ${args.seats} pupil place${args.seats === 1 ? "" : "s"}.`;
  const sub = `You are the lead for ${school}. ${standing} This email has everything you need to get started: what you do first, how your colleagues join, and how the ${isOrg ? "young people" : "children"} sign in.`;

  /* Owner 2026-12-29: "a clear breakdown of how it all works: what the admin
     does, what link he uses, how all other parties log on. Everything they
     need to know." A short guide after the button, every address in full,
     in the order the lead will need it. Words follow the customer's own
     vocabulary: a club has groups and young people, a school classes and
     children. */
  const group = isOrg ? "group" : "class";
  const groups = isOrg ? "groups" : "classes";
  const people = isOrg ? "young people" : "children";
  const staff = isOrg ? "leaders" : "teachers";
  const u = (path: string) => `${args.origin}${path}`;
  const a = (href: string) => `<a href="${href}" style="color:#075464;font-weight:600;word-break:break-all">${href}</a>`;
  const guide = [
    {
      title: "1. You, the lead: your first ten minutes",
      rows: [
        `Press <b>Set up my account</b> above and create your account with this email address and a password of your choice.`,
        `You land on your ${groups} page. Make your first ${group} and choose which course it takes.`,
        `Add the ${people}'s first names. ${onTrial ? "" : `Each one uses one of your ${args.seats} places. `}No email addresses are needed for them.`,
        `Open <b>Login cards</b> on the ${group} page and print them: one card for each ${isOrg ? "young person" : "child"}.`,
      ],
    },
    {
      title: `2. How your ${staff} join`,
      rows: [
        `Go to your overview page, ${a(u("/schools/overview"))}, and find <b>Your staff link</b> under "Who has access".`,
        `Send that link to each colleague. They open it, create their own account and make their own ${groups}.`,
        `You can hand a ${group} to a colleague from its page once they have joined, and remove anyone from the overview page.`,
      ],
    },
    {
      title: `3. How the ${people} sign in`,
      rows: [
        `Each login card has their name, the address of their ${group}, and the ${group} code.`,
        `They go to the address on the card, <b>tap their name</b>, then <b>tap their three pictures</b>. No email and no password.`,
        `Their pictures are their secret. If someone forgets theirs, press <b>Reset pictures</b> next to their name on the ${group} page.`,
      ],
    },
    {
      title: "4. Signing in again",
      rows: [
        `You and your ${staff}: ${a(u("/schools/login"))} with your email and password.`,
        `Forgotten password: ${a(u("/schools/forgot-password"))}`,
      ],
    },
    {
      title: "5. What else is there",
      rows: [
        `Each ${group} page has a <b>Report</b> showing how far every ${isOrg ? "young person" : "child"} has got.`,
        `Your overview page shows the places you have used and who has access.`,
        `Need more places, or stuck on anything? Reply to this email, or write to <a href="mailto:${SCHOOLS_EMAIL}" style="color:#0a7085">${SCHOOLS_EMAIL}</a>.`,
      ],
    },
  ];
  const html = schoolMail({
    eyebrow: isOrg ? "For organisations" : "For schools",
    headline,
    body: [sub],
    button: "Set up my account",
    link,
    guide,
    after: `Any questions, write to <a href="mailto:${SCHOOLS_EMAIL}" style="color:#0a7085">${SCHOOLS_EMAIL}</a>.`,
  });
  const plain = (html: string) => html.replace(/<a [^>]*>([^<]*)<\/a>/g, "$1").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&");
  const text = `${args.schoolName} is ready for AlgorithmX.\n\n${onTrial ? `You are on a ${args.trialDays}-day trial, so everything is open and nothing is charged.` : `Your licence covers ${args.seats} pupil place(s).`}\n\nSet up your account: ${link}\n\n${guide.map((g) => `${g.title.toUpperCase()}\n${g.rows.map((r) => `- ${plain(r)}`).join("\n")}`).join("\n\n")}\n`;
  return sendEmail({ to: args.to, subject: `Your AlgorithmX account for ${args.schoolName}`, html, text, replyTo: SCHOOLS_EMAIL });
}

/**
 * More places have landed on an account that already exists.
 *
 * Deliberately NOT an invite. The reader already has an account, and sending
 * somebody a "set up your account" link for the account they are already
 * signed into is how a repeat customer starts to wonder whether we know who
 * they are. So this says what changed, says the new total, and points at
 * their own overview rather than at a join link.
 */
export async function sendPlacesAdded(args: {
  to: string;
  orgName: string;
  added: number;
  total: number;
  origin: string;
}) {
  const link = `${args.origin}/schools/overview`;
  const org = esc(args.orgName);
  const added = `${args.added} more place${args.added === 1 ? "" : "s"}`;
  const headline = `${added} for ${org}.`;
  const sub = `Your payment has cleared and the places are on your account already. ${org} now holds ${args.total} place${args.total === 1 ? "" : "s"} in total. Nothing else needs doing: you can spend them on any of our courses, a class at a time.`;
  const html = `
    <div style="font-family:Inter,Segoe UI,Helvetica,Arial,sans-serif;color:#14161d;max-width:560px;margin:0 auto;padding:24px">
      <p style="font-family:ui-monospace,Consolas,monospace;font-size:11px;letter-spacing:.2em;color:#0a7085;margin:0 0 16px">ALGORITHMX &middot; FOR ORGANISATIONS</p>
      <h1 style="font-size:22px;margin:0 0 12px">${headline}</h1>
      <p style="font-size:15px;line-height:1.55;margin:0 0 12px">${sub}</p>
      <p style="margin:18px 0 10px"><a href="${link}" style="display:inline-block;background:#0a7085;color:#fff;text-decoration:none;padding:11px 18px;border-radius:8px;font-weight:600">See your places</a></p>
      <p style="font-size:13.5px;color:#5b6572;line-height:1.5;margin:0">Or copy this link: <a href="${link}" style="color:#0a7085">${link}</a></p>
      <p style="font-size:13.5px;color:#5b6572;line-height:1.5;margin:14px 0 0">Your VAT invoice comes from Stripe separately. Anything else, write to <a href="mailto:${SCHOOLS_EMAIL}" style="color:#0a7085">${SCHOOLS_EMAIL}</a>.</p>
    </div>`;
  const text = `${added} for ${args.orgName}.\n\nYour payment has cleared and the places are on your account already. ${args.orgName} now holds ${args.total} place(s) in total.\n\nSee your places: ${link}\n\nYour VAT invoice comes from Stripe separately. Anything else, write to ${SCHOOLS_EMAIL}.\n`;
  return sendEmail({ to: args.to, subject: `${added} for ${args.orgName}`, html, text, replyTo: SCHOOLS_EMAIL });
}
