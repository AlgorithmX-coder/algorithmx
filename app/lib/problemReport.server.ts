import { prisma } from "@/app/lib/prisma";
import { sendEmail } from "@/app/lib/resend";
import { OPS_ALERT_TO } from "@/app/lib/opsAlert";
import { RULES, hitAll, rateKey, type Verdict } from "@/app/lib/rateLimit";
import {
  REPORT_COURSE_NAME,
  REPORT_KIND_LABEL,
  deviceSummary,
  reportSubject,
  shortBuild,
  type CleanReport,
  type ReportCourse,
  type ReportKind,
  type ReportStatus,
} from "@/app/lib/problemReport";

/* "Report a problem", server side: save the row, then tell support.
 *
 * The row is the record and is always written first. The email is a
 * nudge and is best-effort: a send that fails never fails the report, and
 * two rules keep a bad afternoon from filling the inbox (one email per
 * account per 10 minutes, and none for a screen that already had one in
 * the last hour). Every report is on /admin/problems either way.
 *
 * Never import from a client component. */

const MIN = 60_000;
export const EMAIL_ACCOUNT_GAP_MS = 10 * MIN;
export const EMAIL_SCREEN_GAP_MS = 60 * MIN;
/** Where the console link in the email points. */
const CONSOLE = "https://algorithmx.io/admin/problems";

/** Count one report against the account's hourly and daily allowance. */
export function reportAllowed(userId: string, nowMs = Date.now()): Promise<Verdict> {
  return hitAll(
    [
      [rateKey("problem-report-hour", userId), RULES.problemReportHour],
      [rateKey("problem-report-day", userId), RULES.problemReportDay],
    ],
    nowMs,
  );
}

/** Whether this report earns an email, given how many went out recently. */
export function emailDecision(recent: { mineLast10Min: number; sameScreenLastHour: number }): boolean {
  return recent.mineLast10Min === 0 && recent.sameScreenLastHour === 0;
}

export interface SaveInput {
  userId: string;
  childProfileId: string | null;
  report: CleanReport;
  userAgent: string | null;
  buildId: string | null;
}

export async function saveReport(input: SaveInput): Promise<{ id: string }> {
  const r = input.report;
  const row = await prisma.problemReport.create({
    data: {
      userId: input.userId,
      childProfileId: input.childProfileId,
      course: r.course,
      place: r.place,
      path: r.path,
      kind: r.kind,
      note: r.note,
      userAgent: input.userAgent,
      viewportW: r.viewportW,
      viewportH: r.viewportH,
      pixelRatio: r.pixelRatio,
      language: r.language,
      online: r.online,
      buildId: input.buildId,
    },
    select: { id: true },
  });
  return row;
}

/* ---- who sent it, in words ---- */

export interface Reporter {
  user: { id: string; name: string | null; email: string; role: string } | null;
  child: {
    id: string;
    name: string;
    familyName: string | null;
    class: { id: string; name: string; org: { name: string; slug: string } } | null;
  } | null;
}

/** "Sam R, pupil in 4B at Oak Primary", "Jane Smith (jane@example.test)". */
export function reporterLine(r: Reporter): string {
  if (r.child?.class) {
    const initial = r.child.familyName?.trim() ? ` ${r.child.familyName.trim().charAt(0)}` : "";
    return `${r.child.name}${initial}, pupil in ${r.child.class.name} at ${r.child.class.org.name}`;
  }
  if (!r.user) return "Account deleted";
  const holder = r.user.name ? `${r.user.name} (${r.user.email})` : r.user.email;
  if (r.child) return `${r.child.name}, a child on ${holder}`;
  return holder;
}

/* ---- the email ---- */

export interface AlertFacts {
  id: string;
  course: ReportCourse;
  place: string;
  path: string;
  kind: ReportKind;
  note: string | null;
  who: string;
  userAgent: string | null;
  viewportW: number | null;
  viewportH: number | null;
  pixelRatio: number | null;
  online: boolean | null;
  language: string | null;
  buildId: string | null;
}

export function alertEmail(f: AlertFacts): { subject: string; text: string; html: string } {
  const lines: [string, string][] = [
    ["Course", REPORT_COURSE_NAME[f.course]],
    ["Screen", f.place],
    ["What went wrong", REPORT_KIND_LABEL[f.kind]],
    ...(f.note ? ([["Their words", f.note]] as [string, string][]) : []),
    ["Who", f.who],
    ["Device", deviceSummary({ userAgent: f.userAgent, viewportW: f.viewportW, online: f.online })],
    ["Screen size", f.viewportW && f.viewportH ? `${f.viewportW} x ${f.viewportH}${f.pixelRatio ? `, pixel ratio ${f.pixelRatio}` : ""}` : "-"],
    ["Language", f.language ?? "-"],
    ["Page", f.path],
    ["Build", shortBuild(f.buildId)],
  ];
  const link = `${CONSOLE}?id=${encodeURIComponent(f.id)}`;
  const text = `${lines.map(([k, v]) => `${k}: ${v}`).join("\n")}\n\nOpen it on the console: ${link}\n\nSent by the site; reply to nobody.`;
  const rows = lines
    .map(([k, v]) => `<tr><td style="padding:4px 14px 4px 0;color:#5b6475;vertical-align:top;white-space:nowrap">${esc(k)}</td><td style="padding:4px 0;white-space:pre-wrap">${esc(v)}</td></tr>`)
    .join("");
  const html = `<div style="font-family:Inter,'Segoe UI',Helvetica,Arial,sans-serif;font-size:14px;line-height:1.5;color:#14161d;max-width:640px;margin:0 auto;padding:24px"><p style="font-size:16px;font-weight:600;margin:0 0 12px">A learner reported a problem</p><table style="border-collapse:collapse">${rows}</table><p style="margin:18px 0 0"><a href="${esc(link)}" style="color:#0c6a84">Open it on the console</a></p></div>`;
  return { subject: reportSubject(f.course, f.place), text, html };
}

/**
 * Email support about a saved report, unless the flood rules hold it back.
 * Never throws. Stamps emailedAt only once the email has gone, so the
 * rules count emails that were really sent.
 */
export async function alertSupport(f: AlertFacts & { userId: string | null }, now = new Date()): Promise<"sent" | "held" | "failed"> {
  try {
    const [mine, same] = await Promise.all([
      f.userId
        ? prisma.problemReport.count({ where: { userId: f.userId, emailedAt: { gte: new Date(now.getTime() - EMAIL_ACCOUNT_GAP_MS) } } })
        : Promise.resolve(0),
      prisma.problemReport.count({ where: { course: f.course, place: f.place, emailedAt: { gte: new Date(now.getTime() - EMAIL_SCREEN_GAP_MS) } } }),
    ]);
    if (!emailDecision({ mineLast10Min: mine, sameScreenLastHour: same })) return "held";
    const mail = alertEmail(f);
    await sendEmail({ to: OPS_ALERT_TO, subject: mail.subject, html: mail.html, text: mail.text });
    await prisma.problemReport.update({ where: { id: f.id }, data: { emailedAt: now } });
    return "sent";
  } catch (err) {
    console.error("[problem-report] alert email failed", err instanceof Error ? err.message : err, "|", f.id);
    return "failed";
  }
}

/** Who sent a report, read back for the email. */
export async function readReporter(userId: string, childProfileId: string | null): Promise<Reporter> {
  const [user, child] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { id: true, name: true, email: true, role: true } }),
    childProfileId
      ? prisma.childProfile.findUnique({
          where: { id: childProfileId },
          select: { id: true, name: true, familyName: true, class: { select: { id: true, name: true, org: { select: { name: true, slug: true } } } } },
        })
      : Promise.resolve(null),
  ]);
  return { user, child };
}

/* ---- staff ---- */

export const RESOLVED: readonly ReportStatus[] = ["FIXED", "NOT_A_PROBLEM"];

/** The red number on the console's Problems tab. Zero if it cannot be read. */
export async function newReportCount(): Promise<number> {
  try {
    return await prisma.problemReport.count({ where: { status: "NEW" } });
  } catch (err) {
    console.error("[problem-report] count failed", err instanceof Error ? err.message : err);
    return 0;
  }
}

export async function updateReport(id: string, patch: { status?: ReportStatus; staffNote?: string | null }, now = new Date()): Promise<boolean> {
  const data: { status?: ReportStatus; resolvedAt?: Date | null; staffNote?: string | null } = {};
  if (patch.status) {
    data.status = patch.status;
    data.resolvedAt = RESOLVED.includes(patch.status) ? now : null;
  }
  if (patch.staffNote !== undefined) data.staffNote = patch.staffNote;
  const r = await prisma.problemReport.updateMany({ where: { id }, data });
  return r.count === 1;
}

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);
}
