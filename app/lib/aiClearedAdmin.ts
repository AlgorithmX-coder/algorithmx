import { randomBytes } from "crypto";
import { prisma } from "@/app/lib/prisma";
import { sendEmail } from "@/app/lib/resend";
import { ADMISSIONS_FROM } from "@/app/lib/mailSenders";
import { DB_TO_TRACK, FIRM_ORG, TRACK_TO_DB } from "@/app/lib/aiCleared";
import { moduleListFor } from "@/app/lib/courseModules";
import { modulesProgress } from "@/app/lib/courseProgress";
import type { CourseSlug } from "@/app/ai-cleared/engine/courses";
import { CYBER_SECURED_BRAND, CYBER_SECURED_NAME, SECURED_TRACKS, SECURED_TRACK_SLUGS, liveTrackNames, onePerPerson, type SecuredTrackSlug } from "@/app/lib/cyberSecured";
import { opsAlert } from "@/app/lib/opsAlert";
import { TRACK_LABEL, type Track } from "@/app/ai-cleared/engine/types";
import { isStaffUser } from "@/app/lib/aiClearedStaff";
import { normaliseEmail } from "@/app/lib/emailIdentity";
import type { FirmProfile, Organisation, OrgRole } from "@prisma/client";

/* Admin-side helpers for both corporate courses: who may administer a
 * firm, the register per course, invites, nudges and the firm profile.
 * Never import from a client component. */

export const FIRM_THRESHOLD = 0.8;

export interface AdminContext {
  orgId: string;
  role: OrgRole;
  org: Organisation & { profile: FirmProfile | null };
  user: { name: string | null; email: string };
  /* True when AlgorithmX staff are acting on a firm from the ops console. */
  staff: boolean;
}

/* The firm a user may administer. With `orgRef` (an id or slug), staff act
 * on that firm as its ADMIN; anyone else gets null. */
export async function getAdminContext(userId: string, orgRef?: string | null): Promise<AdminContext | null> {
  if (!userId) return null;
  if (orgRef) {
    if (!(await isStaffUser(userId))) return null;
    const [org, user] = await Promise.all([
      prisma.organisation.findFirst({ where: { OR: [{ id: orgRef }, { slug: orgRef }], ...FIRM_ORG }, include: { profile: true } }),
      prisma.user.findUnique({ where: { id: userId }, select: { name: true, email: true } }),
    ]);
    if (!org || !user) return null;
    return { orgId: org.id, role: "ADMIN", org, user, staff: true };
  }
  /* A FIRM of theirs, not an org of any kind. Without the filter this
     asked only "is this user an ADMIN or MANAGER of anything", and a head
     teacher is an ADMIN of their school, so /ai-cleared redirected them
     into this console and rendered their school as a firm: the seat
     register, the invite form and the approved-AI-tools profile. The
     ordering makes the answer stable for anyone who belongs to two. */
  const member = await prisma.orgMember.findFirst({
    where: { userId, role: { in: ["ADMIN", "MANAGER"] }, org: FIRM_ORG },
    orderBy: { createdAt: "asc" },
    include: { org: { include: { profile: true } }, user: { select: { name: true, email: true } } },
  });
  if (!member) return null;
  return { orgId: member.orgId, role: member.role, org: member.org, user: member.user, staff: false };
}

/* The firm an API call is about: the caller's own firm, or for staff the
 * one named by ?org= on the request. */
export function orgRefOf(req: { url: string }): string | null {
  return new URL(req.url).searchParams.get("org");
}

/* The course an API call or a page is about; AI Cleared unless said. */
export function courseOf(v: unknown): CourseSlug {
  return v === "ai-fluent" ? "ai-fluent" : "ai-cleared";
}

/* How far one person has got on one track. */
export interface TrackProgress {
  done: number;
  total: number;
  started: boolean;
  complete: boolean;
}

/* A track as the register shows it: the live Cyber Secured tracks that
 * have a Product row, with how many modules are open on each. */
export interface TeamTrack {
  slug: SecuredTrackSlug;
  name: string;
  base: string;
  total: number;
}

/* One person on the firm's register: their seat, and how far they have
 * got on every track. */
export interface PersonRow {
  seatId: string;
  email: string;
  name: string | null;
  team: string | null;
  role: OrgRole;
  desk: Track | null;
  claimed: boolean;
  progress: Partial<Record<SecuredTrackSlug, TrackProgress>>;
  /* How many of the shown tracks they have finished. */
  finished: number;
  lastActivity: string | null;
  inviteToken: string;
  invitedAt: string;
  /* When they took the seat, and when the lead removed them (the row stays,
   * marked, so the lead can see who had a seat and when it came back). */
  claimedAt: string | null;
  removedAt: string | null;
}

/* Every person holding a seat at the firm, once each (see onePerPerson).
 * A removed seat shows only for someone with no seat left at the firm, so
 * a person removed and then invited again appears once, as they are now. */
async function seatsByPerson(orgId: string) {
  const all = await prisma.seat.findMany({ where: { orgId }, include: { user: { select: { name: true } } } });
  const active = all.filter((s) => !s.removedAt);
  const held = new Set(active.flatMap((s) => [s.email, ...(s.userId ? [s.userId] : [])]));
  const gone = onePerPerson(all.filter((s) => s.removedAt && !held.has(s.email) && !(s.userId && held.has(s.userId))));
  return [...onePerPerson(active), ...gone];
}

/* The tracks a register shows: live, and with a Product row behind them. */
export async function teamTracks(): Promise<TeamTrack[]> {
  const live = SECURED_TRACKS.filter((t) => t.live);
  const have = new Set((await prisma.product.findMany({ where: { slug: { in: live.map((t) => t.slug) } }, select: { slug: true } })).map((p) => p.slug));
  return live.filter((t) => have.has(t.slug)).map((t) => ({ slug: t.slug, name: t.name, base: t.base, total: moduleListFor(t.slug).filter((m) => m.available).length }));
}

/* The firm's register: every person once, with their progress on every
 * track. One seat is one person on every course, so this is one table
 * rather than one per course. A person who claimed before a track existed
 * shows "not started" on it until the portal enrols them. */
export async function getTeam(orgId: string): Promise<{ tracks: TeamTrack[]; rows: PersonRow[] }> {
  const tracks = await teamTracks();
  const [seats, enrolments] = await Promise.all([
    seatsByPerson(orgId),
    prisma.enrolment.findMany({
      where: { orgId, product: { slug: { in: tracks.map((t) => t.slug) } } },
      orderBy: { startedAt: "asc" },
      select: { userId: true, track: true, edition: true, startedAt: true, completedAt: true, product: { select: { slug: true } }, modules: { select: { module: true, completedAt: true, updatedAt: true } } },
    }),
  ]);
  const byUser = new Map<string, typeof enrolments>();
  for (const e of enrolments) byUser.set(e.userId, [...(byUser.get(e.userId) ?? []), e]);
  const rows = seats.map((s): PersonRow => {
    const mine = s.userId ? byUser.get(s.userId) ?? [] : [];
    const progress: PersonRow["progress"] = {};
    for (const t of tracks) {
      const e = mine.find((x) => x.product.slug === t.slug);
      /* each enrolment by its own rule: AI Fluent edition 2 counts the core, the finish and four chosen (courseProgress.ts) */
      if (e) progress[t.slug] = { ...modulesProgress(t.slug, e.edition, e.modules), started: e.modules.length > 0, complete: !!e.completedAt };
    }
    const stamps = mine.flatMap((e) => [e.startedAt, ...e.modules.map((m) => m.updatedAt)]).map((d) => d.getTime());
    return {
      seatId: s.id,
      email: s.email,
      name: s.user?.name ?? null,
      team: s.team,
      role: s.role,
      desk: mine[0] ? DB_TO_TRACK[mine[0].track] : s.trackHint ? DB_TO_TRACK[s.trackHint] : null,
      claimed: !!s.claimedAt,
      progress,
      finished: tracks.filter((t) => progress[t.slug]?.complete).length,
      lastActivity: stamps.length ? new Date(Math.max(...stamps)).toISOString() : null,
      inviteToken: s.inviteToken,
      invitedAt: s.invitedAt.toISOString(),
      claimedAt: s.claimedAt ? s.claimedAt.toISOString() : null,
      removedAt: s.removedAt ? s.removedAt.toISOString() : null,
    };
  });
  return { tracks, rows };
}

/* What a person's cell says for one track, in the register and the CSV. */
export function progressWord(row: PersonRow, slug: SecuredTrackSlug): string {
  if (row.removedAt) return "Removed";
  if (!row.claimed) return "Invited";
  const p = row.progress[slug];
  if (p?.complete) return "Finished";
  if (!p || p.done === 0) return "Not started";
  return `${p.done} of ${p.total}`;
}

export function teamCsv(team: { tracks: TeamTrack[]; rows: PersonRow[] }, firmName: string): string {
  const esc = (v: string | number | null) => (v === null ? "" : `"${String(v).replace(/"/g, '""')}"`);
  const head = ["Firm", "Email", "Name", "Team", "Desk", "Seat", ...team.tracks.map((t) => t.name), "Last activity", "Invited"];
  const lines = team.rows.map((r) => [firmName, r.email, r.name, r.team, r.desk ? TRACK_LABEL[r.desk] : null, r.removedAt ? "removed" : r.claimed ? "claimed" : "invited", ...team.tracks.map((t) => progressWord(r, t.slug)), r.lastActivity?.slice(0, 10) ?? null, r.invitedAt.slice(0, 10)].map(esc).join(","));
  return [head.map(esc).join(","), ...lines].join("\r\n");
}

export function newInviteToken(prefix: string): string {
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789";
  const b = randomBytes(12);
  let s = "";
  for (let i = 0; i < 12; i++) s += alphabet[b[i] % alphabet.length];
  return `${prefix}-${s}`;
}
const token = newInviteToken;

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);
}

/**
 * What a firm may still invite: the Cyber Secured seats it bought, less
 * the people it has already invited.
 *
 * Counted in people, not seat rows, because one seat is one person on
 * every track; someone holding an old Cleared seat and an old Fluent seat
 * is one seat of the licence.
 *
 * Every person counts, whatever their role, including the admin invited
 * along with the firm. It has to be every role for two reasons: the
 * console lets an admin invite a MANAGER or a second ADMIN, and claiming a
 * seat of any role opens every track, so exempting a role would hand free
 * seats to anyone who picked it from the dropdown.
 *
 * Deliberately the same number the console prints as "N invited", so a
 * refusal agrees with what the admin is looking at.
 *
 * A person the lead removed no longer counts: removing someone gives the
 * seat back, which is the point of removing them.
 */
export async function seatsLeft(orgId: string): Promise<{ licensed: number; used: number; left: number }> {
  const [org, people] = await Promise.all([
    prisma.organisation.findUnique({ where: { id: orgId }, select: { seatsPurchased: true } }),
    prisma.seat.findMany({ where: { orgId, removedAt: null }, select: { email: true }, distinct: ["email"] }),
  ]);
  const licensed = org?.seatsPurchased ?? 0;
  const used = people.length;
  return { licensed, used, left: Math.max(0, licensed - used) };
}

export type InviteSeatsResult =
  | { ok: true; created: { email: string; token: string }[]; skipped: string[]; emailFailed: string[] }
  | { ok: false; error: "seats_full"; licensed: number; used: number; left: number; asked: number };

/* Create a Cyber Secured seat for each new address and email each an
 * invite link. An address that already holds a seat at the firm, of any
 * kind, is skipped, never duplicated. Emails go out under the admin's name
 * with reply-to set to them. Refused outright once the seats are taken. */
export async function inviteSeats(args: { orgId: string; orgSlug: string; firmName: string; emails: string[]; team?: string | null; track?: Track | null; role?: OrgRole; origin: string; adminName: string; adminEmail: string | null; staff?: boolean }): Promise<InviteSeatsResult> {
  const clean = Array.from(new Set(args.emails.map((e) => normaliseEmail(e)).filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e))));
  const existing = await prisma.seat.findMany({ where: { orgId: args.orgId, email: { in: clean } }, select: { id: true, email: true, course: true, removedAt: true } });
  /* A removed person's address is free to invite again: the invite brings
     their old seat row back rather than adding a second one. */
  const have = new Set(existing.filter((e) => !e.removedAt).map((e) => e.email));
  const removedSeat = new Map(existing.filter((e) => e.removedAt && e.course === "CYBER_SECURED").map((e) => [e.email, e.id]));
  const wanted = clean.filter((e) => !have.has(e));

  /* The licence, enforced. Until this check a firm that bought ten seats
     could invite five hundred and every one of them got the course: the
     purchased count was taken at checkout, shown on this very screen, and
     never compared against anything. The whole batch is refused rather
     than its first few, because quietly taking part of a pasted list
     leaves an admin with no way of knowing which addresses went out.
     AlgorithmX staff acting on a firm from the ops console are not
     capped: "add two seats and invoice us" should not wait on a form.
     The tidy way is the seat editor on the firm's ops page (setFirmSeats
     in aiClearedOps.ts), which records who changed the count and why.
     The leak this closes is the firm's own admin, who cannot reach that
     path (orgRef is refused to anyone who is not staff).

     Two admins inviting in the same second can still overshoot by a seat
     or two, the same bounded race the school side lives with; closing
     that needs a constraint in the database, not a second read here. */
  const standing = await seatsLeft(args.orgId);
  if (!args.staff && wanted.length > standing.left) {
    return { ok: false, error: "seats_full", licensed: standing.licensed, used: standing.used, left: standing.left, asked: wanted.length };
  }

  const created: { email: string; token: string }[] = [];
  const failed: string[] = [];
  for (const email of wanted) {
    const t = token(args.orgSlug.slice(0, 6));
    const data = { inviteToken: t, team: args.team ?? null, trackHint: args.track ? TRACK_TO_DB[args.track] : null, role: args.role ?? "LEARNER" };
    const back = removedSeat.get(email);
    if (back) {
      /* Unclaimed again, with a fresh link: the person opens it, picks a
         desk and has their courses and their old progress back. */
      await prisma.seat.update({ where: { id: back }, data: { ...data, removedAt: null, claimedAt: null, invitedAt: new Date() } });
    } else {
      await prisma.seat.create({ data: { orgId: args.orgId, email, course: "CYBER_SECURED", ...data } });
    }
    created.push({ email, token: t });
    try {
      await sendInvite({ to: email, token: t, firmName: args.firmName, origin: args.origin, adminName: args.adminName, adminEmail: args.adminEmail });
    } catch (err) {
      console.error("[ai-cleared/admin] invite email failed", email, err instanceof Error ? err.message : err);
      failed.push(email);
    }
  }
  if (failed.length) await opsAlert({ what: "Invite emails did not send", detail: { firm: args.firmName, failed, origin: args.origin, links: created.filter((c) => failed.includes(c.email)).map((c) => `${c.email}: ${args.origin}/ai-cleared/join/${c.token}`) } });
  return { ok: true, created, skipped: clean.filter((e) => have.has(e)), emailFailed: failed };
}

/* The tracks a seat opens, as list items for an email: the live ones only,
 * so nothing is promised before it is built. */
function trackItems(): { html: string; text: string } {
  const live = SECURED_TRACKS.filter((t) => t.live);
  return {
    html: `<ul style="font-size:15px;line-height:1.55;margin:0 0 12px;padding-left:20px">${live.map((t) => `<li><b>${esc(t.name)}</b>: ${esc(t.line)}</li>`).join("")}</ul>`,
    text: live.map((t) => `- ${t.name}: ${t.line}`).join("\n"),
  };
}

export async function sendInvite(args: { to: string; token: string; firmName: string; origin: string; adminName: string; adminEmail: string | null }) {
  const link = `${args.origin}/ai-cleared/join/${args.token}`;
  const items = trackItems();
  const lead = `${esc(args.adminName)} has given you a seat on ${CYBER_SECURED_NAME}. It opens every course below. Take them in any order, whenever suits, and stop and resume as you like.`;
  const html = `
    <div style="font-family:Inter,Segoe UI,Helvetica,Arial,sans-serif;color:#14161d;max-width:560px;margin:0 auto;padding:24px">
      <p style="font-family:ui-monospace,Consolas,monospace;font-size:11px;letter-spacing:.2em;color:#0a7085;margin:0 0 16px">${CYBER_SECURED_BRAND}</p>
      <h1 style="font-size:22px;margin:0 0 12px">${esc(args.firmName)} has reserved you a seat on ${CYBER_SECURED_NAME}.</h1>
      <p style="font-size:15px;line-height:1.55;margin:0 0 12px">${lead}</p>
      ${items.html}
      <p style="margin:18px 0 10px"><a href="${link}" style="display:inline-block;background:#0a7085;color:#fff;text-decoration:none;padding:11px 18px;border-radius:8px;font-weight:600">Claim my seat</a></p>
      <p style="font-size:13.5px;color:#5b6572;line-height:1.5;margin:0">Or copy this link: <a href="${link}" style="color:#0a7085">${link}</a></p>
      <p style="font-size:13.5px;color:#5b6572;line-height:1.5;margin:14px 0 0">Questions go to ${esc(args.adminName)}${args.adminEmail ? ` (${esc(args.adminEmail)})` : ""}.</p>
    </div>`;
  const text = `${args.firmName} has reserved you a seat on ${CYBER_SECURED_NAME}.\n\n${args.adminName} has given you a seat on ${CYBER_SECURED_NAME}. It opens every course below, in any order, whenever suits:\n${items.text}\n\nClaim your seat: ${link}\n`;
  return sendEmail({ to: args.to, subject: `${args.adminName} has given you a seat on ${CYBER_SECURED_NAME} at ${args.firmName}`, html, text, replyTo: args.adminEmail ?? undefined });
}

/* The welcome to a firm's first admin, after a purchase or a hand set-up.
 *
 * Owner 2026-12-29: "the email needs a clear breakdown of how it all
 * works: what the admin does, what link he uses, how all other parties log
 * on. Everything they need to know." So after the button it is a short
 * guide, in the order the admin will need it: set up your own account,
 * give your staff their seats, how staff sign in, keeping track, getting
 * help. Every address in it is written out in full. */
export async function sendAdminWelcome(args: { to: string; token: string; firmName: string; seats: number; origin: string; staffName: string; staffEmail: string | null; teamLink?: string | null }) {
  const link = `${args.origin}/ai-cleared/join/${args.token}`;
  const teamPage = `${args.origin}/cyber-secured/admin`;
  const courses = `${args.origin}/cyber-secured`;
  const signIn = `${args.origin}/cyber-secured/login`;
  const forgot = `${args.origin}/cyber-secured/forgot-password`;
  const seatLine = `${args.seats} ${CYBER_SECURED_NAME} ${args.seats === 1 ? "seat" : "seats"}`;
  const items = trackItems();
  const team = args.teamLink ?? null;
  const help = `${esc(args.staffName)}${args.staffEmail ? ` (${esc(args.staffEmail)})` : ""}`;
  const a = (href: string) => `<a href="${href}" style="color:#0a7085;word-break:break-all">${href}</a>`;
  const h2 = (t: string) => `<h2 style="font-size:17px;margin:26px 0 8px;color:#14161d">${t}</h2>`;
  const li = (html: string) => `<li style="margin:0 0 8px">${html}</li>`;
  const ol = (rows: string[]) => `<ol style="font-size:15px;line-height:1.55;margin:0 0 12px;padding-left:22px">${rows.map(li).join("")}</ol>`;
  const ul = (rows: string[]) => `<ul style="font-size:15px;line-height:1.55;margin:0 0 12px;padding-left:22px">${rows.map(li).join("")}</ul>`;

  const staffWays = team
    ? [
        `<b>Your team link (quickest).</b> Forward this one link to your staff by email or Teams. Each person opens it, creates their own account and is straight into the courses:<br>${a(team)}`,
        `<b>Or invite people by email.</b> On your team page, paste your staff email list, one address per line. Each person gets their own invite email.`,
      ]
    : [`<b>Invite people by email.</b> On your team page, paste your staff email list, one address per line. Each person gets their own invite email.`];

  const html = `
    <div style="font-family:Inter,Segoe UI,Helvetica,Arial,sans-serif;color:#14161d;max-width:600px;margin:0 auto;padding:24px">
      <p style="font-family:ui-monospace,Consolas,monospace;font-size:11px;letter-spacing:.2em;color:#0a7085;margin:0 0 16px">${CYBER_SECURED_BRAND}</p>
      <h1 style="font-size:22px;margin:0 0 12px">${seatLine} ${args.seats === 1 ? "is" : "are"} ready for ${esc(args.firmName)}.</h1>
      <p style="font-size:15px;line-height:1.55;margin:0 0 12px">You are the admin for ${esc(args.firmName)}. This email has everything you need to get your team started. One seat is one person, and every seat opens all of these courses:</p>
      ${items.html}
      <p style="margin:16px 0 10px"><a href="${link}" style="display:inline-block;background:#0a7085;color:#fff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:600">Set up my admin account</a></p>
      <p style="font-size:13.5px;color:#5b6572;line-height:1.5;margin:0">Or copy this link: ${a(link)}</p>

      ${h2("1. Set up your own account (you, the admin)")}
      ${ol([
        `Open the button above. Create your account with this email address and a password of your choice.`,
        `Your own seat is included, so you can take the courses too. Your courses page is ${a(courses)}.`,
        `Your team page is where you run everything: ${a(teamPage)}. You can always reach it from your courses page.`,
      ])}

      ${h2("2. Give your staff their seats")}
      ${ul(staffWays)}
      <p style="font-size:14px;line-height:1.55;margin:0 0 12px;color:#3d4452">One person only ever takes one seat. You have ${seatLine} in total, yours included.${team ? " On your team page you can tick a box so only people with your company email address can join, and make a new team link at any time if the old one ends up somewhere it should not." : ""}</p>

      ${h2("3. How your staff sign in")}
      ${ol([
        `<b>The first time:</b> from ${team ? "the team link or " : ""}their invite email. They create an account with their work email and a password.`,
        `<b>Every time after that:</b> ${a(signIn)} with the same email and password. They land on their courses and carry on where they left off.`,
        `<b>Forgotten password:</b> ${a(forgot)}`,
      ])}
      <p style="font-size:14px;line-height:1.55;margin:0 0 12px;color:#3d4452">Courses work in any browser on a computer, tablet or phone. Nothing to install. People can take them in any order and stop and resume whenever they like.</p>

      ${h2("4. Keeping track")}
      ${ul([
        `Your team page shows who has been invited, who has started and who has finished each course, and when they were last active.`,
        `Download the register as a CSV at any time, for your records or an auditor.`,
        `Everyone who finishes a course gets a certificate.`,
        `Name who your team should ask about AI, so staff know who to go to.`,
        `Make a colleague a manager and they can see the team page too.`,
      ])}

      ${h2("5. Help")}
      <p style="font-size:15px;line-height:1.55;margin:0 0 12px">Need more seats, or stuck on anything? Reply to this email, or write to ${help}.</p>
    </div>`;

  const text = [
    `${seatLine} ${args.seats === 1 ? "is" : "are"} ready for ${args.firmName}.`,
    `You are the admin for ${args.firmName}. One seat is one person, and every seat opens all of these courses:\n${items.text}`,
    `Set up my admin account: ${link}`,
    `1. SET UP YOUR OWN ACCOUNT (YOU, THE ADMIN)\n- Open the link above. Create your account with this email address and a password.\n- Your own seat is included. Your courses page: ${courses}\n- Your team page, where you run everything: ${teamPage}`,
    `2. GIVE YOUR STAFF THEIR SEATS\n${team ? `- Your team link (quickest). Forward it to your staff by email or Teams; each person opens it, creates an account and is straight in:\n  ${team}\n- Or invite people by email: on your team page, paste your staff email list, one per line.` : "- Invite people by email: on your team page, paste your staff email list, one per line. Each person gets their own invite."}\nOne person only ever takes one seat. You have ${seatLine} in total, yours included.`,
    `3. HOW YOUR STAFF SIGN IN\n- The first time: from ${team ? "the team link or " : ""}their invite email. They create an account with their work email and a password.\n- Every time after that: ${signIn}\n- Forgotten password: ${forgot}`,
    `4. KEEPING TRACK\n- Your team page shows who is invited, started and finished, and when they were last active.\n- Download the register as a CSV at any time.\n- Everyone who finishes a course gets a certificate.`,
    `5. HELP\nNeed more seats, or stuck? Reply to this email, or write to ${args.staffName}${args.staffEmail ? ` (${args.staffEmail})` : ""}.`,
  ].join("\n\n") + "\n";
  /* From admissions@, like the school welcome (owner, 2026-12-30). Replies
     still go to the staff member who set the company up. */
  return sendEmail({ to: args.to, subject: `${CYBER_SECURED_NAME} is ready for ${args.firmName}: ${seatLine}`, html, text, replyTo: args.staffEmail ?? undefined, from: ADMISSIONS_FROM });
}

function teamLinkBlock(teamLink: string): { html: string; text: string } {
  const say = "Forward this one link to your staff by email or Teams. Each person opens it, creates an account and is straight into the courses. One person only ever takes one seat, and your team page can make a new link at any time if this one ends up somewhere it should not.";
  return {
    html: `
      <div style="margin:22px 0 0;padding:16px 18px;border:1px solid #d9d2c4;border-radius:12px;background:#faf7f1">
        <p style="font-size:15px;line-height:1.55;margin:0 0 8px"><b>2. Your team link.</b> ${esc(say)}</p>
        <p style="font-family:ui-monospace,Consolas,monospace;font-size:13.5px;line-height:1.5;margin:0;word-break:break-all"><a href="${teamLink}" style="color:#0a7085">${teamLink}</a></p>
      </div>`,
    text: `2. Your team link. ${say}\n${teamLink}\n`,
  };
}

/* Seats bought by card by an admin who already runs a firm: no new firm,
 * no new invite, just the count going up and a note saying so. */
export async function sendSeatsAdded(args: { to: string; firmName: string; seats: number; total?: number; origin: string; staffName: string; staffEmail: string | null; teamLink?: string | null }) {
  const link = `${args.origin}/cyber-secured/admin`;
  const seatLine = `${args.seats} ${CYBER_SECURED_NAME} ${args.seats === 1 ? "seat" : "seats"}`;
  const totalLine = args.total ? `Your firm now has ${args.total} ${args.total === 1 ? "seat" : "seats"} in all. ` : "";
  const claim = args.teamLink
    ? `Anyone new can join through your team link, which still works as before: ${args.teamLink}`
    : "Each person you invite gets their own link, claims their seat on first sign-in, and has every course from then on.";
  const html = `
    <div style="font-family:Inter,Segoe UI,Helvetica,Arial,sans-serif;color:#14161d;max-width:560px;margin:0 auto;padding:24px">
      <p style="font-family:ui-monospace,Consolas,monospace;font-size:11px;letter-spacing:.2em;color:#0a7085;margin:0 0 16px">${CYBER_SECURED_BRAND}</p>
      <h1 style="font-size:22px;margin:0 0 12px">${seatLine} added to ${esc(args.firmName)}.</h1>
      <p style="font-size:15px;line-height:1.55;margin:0 0 12px">Thank you. ${totalLine}The seats are on your firm's account now and your team page shows them. ${esc(claim)}</p>
      <p style="margin:18px 0 10px"><a href="${link}" style="display:inline-block;background:#0a7085;color:#fff;text-decoration:none;padding:11px 18px;border-radius:8px;font-weight:600">Open my team page</a></p>
      <p style="font-size:13.5px;color:#5b6572;line-height:1.5;margin:0">Or copy this link: <a href="${link}" style="color:#0a7085">${link}</a></p>
      <p style="font-size:13.5px;color:#5b6572;line-height:1.5;margin:14px 0 0">Your VAT invoice comes separately from Stripe. Questions go to ${esc(args.staffName)}${args.staffEmail ? ` (${esc(args.staffEmail)})` : ""}.</p>
    </div>`;
  const text = `${seatLine} added to ${args.firmName}.\n\n${totalLine}The seats are on your firm's account now and your team page shows them. ${claim}\n\nYour team page: ${link}\n`;
  return sendEmail({ to: args.to, subject: `${seatLine} added to ${args.firmName}`, html, text, replyTo: args.staffEmail ?? undefined });
}

/* A reminder to everyone who has not claimed their seat or not finished
 * every course, under the admin's name. Admins, and people deleted at
 * their own request, are left alone. */
export async function nudge(args: { orgId: string; firmName: string; origin: string; adminName: string; adminEmail: string | null }) {
  const { tracks, rows } = await getTeam(args.orgId);
  const targets = rows.filter((r) => r.role !== "ADMIN" && !r.removedAt && !r.email.endsWith("@removed.invalid") && (!r.claimed || r.finished < tracks.length));
  let sent = 0;
  const failed: string[] = [];
  for (const r of targets) {
    const link = r.claimed ? `${args.origin}/cyber-secured` : `${args.origin}/ai-cleared/join/${r.inviteToken}`;
    const line = r.claimed
      ? `You have finished ${r.finished} of ${tracks.length} courses on ${CYBER_SECURED_NAME}. Pick up where you left off whenever suits.`
      : `Your seat on ${CYBER_SECURED_NAME} is still waiting. It opens ${liveTrackNames()}, and you can stop and resume whenever suits.`;
    const html = `
      <div style="font-family:Inter,Segoe UI,Helvetica,Arial,sans-serif;color:#14161d;max-width:560px;margin:0 auto;padding:24px">
        <p style="font-family:ui-monospace,Consolas,monospace;font-size:11px;letter-spacing:.2em;color:#0a7085;margin:0 0 16px">${CYBER_SECURED_BRAND}</p>
        <h1 style="font-size:22px;margin:0 0 12px">A reminder from ${esc(args.adminName)}</h1>
        <p style="font-size:15px;line-height:1.55;margin:0 0 12px">${line}</p>
        <p style="margin:18px 0 10px"><a href="${link}" style="display:inline-block;background:#0a7085;color:#fff;text-decoration:none;padding:11px 18px;border-radius:8px;font-weight:600">${r.claimed ? "Continue my courses" : "Claim my seat"}</a></p>
        <p style="font-size:13.5px;color:#5b6572;line-height:1.5;margin:14px 0 0">${esc(args.adminName)}, ${esc(args.firmName)}</p>
      </div>`;
    try {
      await sendEmail({ to: r.email, subject: `${args.adminName}: a reminder about ${CYBER_SECURED_NAME}`, html, text: `${line}\n\n${link}\n`, replyTo: args.adminEmail ?? undefined });
      sent++;
    } catch (err) {
      console.error("[ai-cleared/admin] nudge failed", r.email, err instanceof Error ? err.message : err);
      failed.push(r.email);
    }
  }
  return { sent, failed, eligible: targets.length };
}

export type RemovePersonResult = { ok: true; deleted: boolean } | { ok: false; status: number; error: string };

/**
 * The lead removes someone from the firm's seats.
 *
 * An invite nobody has opened is simply deleted, as it always was: there is
 * no record worth keeping. Someone who took their seat is marked removed
 * instead, so the register still shows who had one and when it came back:
 * - the seat stops counting against the licence (seatsLeft skips it),
 * - their personal invite link is replaced, so an old email cannot reclaim it,
 * - they leave the firm (their OrgMember row goes), so the portal stops
 *   enrolling them, and
 * - the courses close: the BUNDLE entitlements a seat grants are taken
 *   away, unless they still hold a seat at another firm.
 * Their enrolments and progress are kept. Inviting the address again
 * brings the seat back (inviteSeats), and they pick up where they were.
 *
 * Nobody removes themselves, a manager cannot remove an admin, and the
 * firm's last admin cannot be removed: someone has to be left to run it.
 */
export async function removePerson(args: { orgId: string; seatId: string; actor: { email: string; role: OrgRole; staff: boolean } }): Promise<RemovePersonResult> {
  const seat = await prisma.seat.findFirst({ where: { id: args.seatId, orgId: args.orgId } });
  if (!seat) return { ok: false, status: 404, error: "No such seat." };
  if (seat.removedAt) return { ok: true, deleted: false };
  if (!seat.claimedAt && !seat.userId) {
    await prisma.seat.delete({ where: { id: seat.id } });
    return { ok: true, deleted: true };
  }
  const user = seat.userId ? await prisma.user.findUnique({ where: { id: seat.userId }, select: { email: true } }) : null;
  const mine = [seat.email, user?.email].filter(Boolean).map((e) => normaliseEmail(e));
  if (!args.actor.staff && mine.includes(normaliseEmail(args.actor.email))) return { ok: false, status: 409, error: "You cannot remove your own seat. Ask admissions@algorithmx.co.uk if you are handing the firm over." };
  const member = seat.userId ? await prisma.orgMember.findUnique({ where: { orgId_userId: { orgId: args.orgId, userId: seat.userId } }, select: { role: true } }) : null;
  const isAdmin = seat.role === "ADMIN" || member?.role === "ADMIN";
  if (isAdmin && args.actor.role !== "ADMIN") return { ok: false, status: 403, error: "Only an admin can remove another admin." };
  if (isAdmin && seat.userId) {
    const others = await prisma.orgMember.count({ where: { orgId: args.orgId, role: "ADMIN", NOT: { userId: seat.userId } } });
    if (others === 0) return { ok: false, status: 409, error: "That person is the firm's only admin. Make someone else an admin first." };
  }

  const now = new Date();
  /* Every seat this person holds here: sent to their address, or claimed by their account. */
  const theirs = await prisma.seat.findMany({ where: { orgId: args.orgId, removedAt: null, OR: [{ id: seat.id }, { email: seat.email }, ...(seat.userId ? [{ userId: seat.userId }] : [])] }, select: { id: true } });
  await prisma.$transaction(async (tx) => {
    for (const s of theirs) await tx.seat.update({ where: { id: s.id }, data: { removedAt: now, inviteToken: newInviteToken("removed") } });
    if (seat.userId) {
      await tx.orgMember.deleteMany({ where: { orgId: args.orgId, userId: seat.userId } });
      const elsewhere = await tx.seat.count({ where: { userId: seat.userId, removedAt: null, claimedAt: { not: null }, NOT: { orgId: args.orgId } } });
      if (!elsewhere) await tx.entitlement.deleteMany({ where: { userId: seat.userId, source: "BUNDLE", product: { slug: { in: [...SECURED_TRACK_SLUGS] } } } });
    }
  });
  return { ok: true, deleted: false };
}

export interface ProfileInput {
  approvedTools: string[];
  askFirstTools: string[];
  bannedTools: string[];
  escalationContact: string;
  escalationRole: string;
  regulator: string;
  classPublic: string;
  classInternal: string;
  classConfidential: string;
  classRestricted: string;
}

export async function saveProfile(orgId: string, p: ProfileInput) {
  const data = {
    approvedTools: p.approvedTools,
    askFirstTools: p.askFirstTools,
    bannedTools: p.bannedTools,
    escalationContact: p.escalationContact.trim(),
    escalationRole: p.escalationRole.trim() || null,
    regulator: p.regulator.trim() || null,
    classPublic: p.classPublic.trim() || "PUBLIC",
    classInternal: p.classInternal.trim() || "INTERNAL",
    classConfidential: p.classConfidential.trim() || "CONFIDENTIAL",
    classRestricted: p.classRestricted.trim() || "RESTRICTED",
  };
  return prisma.firmProfile.upsert({ where: { orgId }, update: data, create: { orgId, ...data } });
}
