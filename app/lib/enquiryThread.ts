import { prisma } from "@/app/lib/prisma";
import { sendEmail } from "@/app/lib/resend";
import { enquiryKind, phaseLabel, roleLabel, sizeLabel, type EnquiryKind } from "@/app/lib/schoolEnquiries";
import { toInvoiceRow, type InvoiceRow } from "@/app/lib/enquiryInvoices";

/**
 * The conversation with one enquirer (owner, 2026-12-28: "respond to them on
 * the admin portal").
 *
 * Staff write a reply in /admin/enquiries/<id>. It goes out through Resend
 * from the site's normal sender, with Reply-To set to the team inbox the
 * enquiry email went to, so when the enquirer answers, the answer lands in
 * that inbox like any other email. Staff can paste that answer back in here
 * so the whole conversation reads in one place. Every message is stored.
 *
 * Server only.
 */

export type EnquiryStage = "new" | "talking" | "invoiced" | "paid" | "onboarded";

export const STAGE_LABEL: Record<string, string> = {
  new: "New",
  talking: "In conversation",
  invoiced: "Invoiced",
  paid: "Paid",
  onboarded: "Set up",
};
export function stageLabel(stage: string | null | undefined): string {
  return (stage && STAGE_LABEL[stage]) || STAGE_LABEL.new;
}

/** The inbox an enquirer's reply should reach: the one their enquiry was
    emailed to, so the conversation stays in one mailbox. */
export function teamInbox(kind: EnquiryKind): string {
  const schools = process.env.SCHOOLS_ENQUIRY_TO ?? "admissions@algorithmx.co.uk";
  return kind === "company" ? (process.env.CORPORATE_ENQUIRY_TO ?? schools) : schools;
}

export const BODY_MAX = 10000;
export const SUBJECT_MAX = 200;

export function defaultSubject(org: string): string {
  return `Your enquiry to AlgorithmX: ${org}`;
}

export interface ThreadMessage {
  id: string;
  /** "note" is something that happened (an invoice cancelled), not an email. */
  direction: "out" | "in" | "note";
  subject: string;
  body: string;
  createdAt: Date;
}

export interface EnquiryDetail {
  id: string;
  kind: EnquiryKind;
  name: string;
  email: string;
  phone: string;
  org: string;
  role: string;
  phase: string;
  size: string;
  message: string;
  emailed: boolean;
  stage: string;
  handledAt: Date | null;
  createdAt: Date;
  messages: ThreadMessage[];
  invoices: InvoiceRow[];
}

export async function getEnquiry(id: string): Promise<EnquiryDetail | null> {
  const r = await prisma.schoolEnquiry.findUnique({
    where: { id },
    include: { messages: { orderBy: { createdAt: "asc" } }, invoices: { orderBy: { createdAt: "desc" } } },
  });
  if (!r) return null;
  const kind = enquiryKind(r.kind);
  return {
    id: r.id,
    kind,
    name: r.name,
    email: r.email,
    phone: r.phone ?? "",
    org: r.school,
    role: roleLabel(r.role, kind),
    phase: kind === "company" ? "" : phaseLabel(r.phase),
    size: sizeLabel(r.size, kind),
    message: r.message ?? "",
    emailed: r.emailed,
    stage: r.stage,
    handledAt: r.handledAt,
    createdAt: r.createdAt,
    messages: r.messages.map((m) => ({
      id: m.id,
      direction: m.direction === "in" ? "in" : m.direction === "note" ? "note" : "out",
      subject: m.subject ?? "",
      body: m.body,
      createdAt: m.createdAt,
    })),
    invoices: r.invoices.map(toInvoiceRow),
  };
}

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c);
}

/** Paragraphs from the text staff typed: a blank line starts a new one, a
    single line break stays a line break. Escaped, so nothing typed can
    become markup in the enquirer's mailbox. */
export function bodyHtml(body: string): string {
  return body
    .trim()
    .split(/\n\s*\n/)
    .map((p) => `<p style="margin:0 0 16px">${esc(p).replace(/\n/g, "<br>")}</p>`)
    .join("");
}

const SITE = "https://algorithmx.io";
/* Mail clients load the logo from the live site, whichever host sent the
   email. The lockup sits on the page colour already, so a client that drops
   transparency still shows it cleanly. 276 x 60, drawn at half size. */
export const REPLY_LOGO = `${SITE}/email/algorithmx-dark.png`;
export const REPLY_HINT = "Just reply to this email. It comes straight to us.";

const SANS = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const MONO = "'SFMono-Regular',Consolas,'Courier New',monospace";

/** The reply as the enquirer sees it: what staff wrote, then their own
    enquiry quoted underneath so they know what this is about. Dark, like
    the site's console screens: tables and inline styles only, with bgcolor
    as well as CSS backgrounds so Outlook keeps the colours. */
export function replyEmail(args: { body: string; theirMessage: string; sentOn: Date }) {
  const day = args.sentOn.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  const quoted = args.theirMessage.trim();
  const quoteBlock = quoted
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:28px;"><tr>
   <td bgcolor="#080c15" style="background:#080c15;border:1px solid #182236;border-left:3px solid #6a5cff;border-radius:10px;padding:14px 18px;">
    <div style="font-family:${MONO};font-size:11px;line-height:1.5;letter-spacing:2px;color:#8d9bff;margin-bottom:6px;">YOUR ENQUIRY &middot; ${esc(day.toUpperCase())}</div>
    <div style="font-family:${SANS};font-size:14px;line-height:1.55;color:#a9b6cf;word-break:break-word;overflow-wrap:anywhere;">${esc(quoted).replace(/\n/g, "<br>")}</div>
   </td></tr></table>`
    : "";
  const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark"></head>
<body bgcolor="#05070d" style="margin:0;padding:0;background:#05070d;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#05070d" style="background:#05070d;"><tr><td align="center" style="padding:28px 12px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;font-family:${SANS};">
 <tr><td align="left" style="padding:0 6px 18px;"><img src="${REPLY_LOGO}" width="138" height="30" alt="AlgorithmX" style="display:block;width:138px;height:30px;border:0;color:#eef3ff;font:700 15px/30px ${MONO};letter-spacing:3px;"></td></tr>
 <tr><td bgcolor="#00e5ff" style="height:3px;line-height:3px;font-size:0;border-radius:3px 3px 0 0;background:#00e5ff;background-image:linear-gradient(90deg,#00e5ff,#6a5cff 55%,#ff3df0);">&nbsp;</td></tr>
 <tr><td bgcolor="#0c111c" style="background:#0c111c;border:1px solid #1c2740;border-top:0;border-radius:0 0 18px 18px;padding:32px 26px 28px;">
  <div style="font-family:${SANS};font-size:17px;line-height:1.65;color:#eef3ff;word-break:break-word;overflow-wrap:anywhere;">${bodyHtml(args.body)}</div>
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-top:10px;"><tr>
   <td bgcolor="#07222b" style="border:1px solid #1f6f80;background:#07222b;border-radius:999px;padding:9px 16px;font-family:${SANS};font-size:13px;line-height:1.45;color:#9defff;"><span style="display:inline-block;width:7px;height:7px;border-radius:50%;background:#00e5ff;margin-right:8px;vertical-align:middle;"></span>${REPLY_HINT}</td>
  </tr></table>
  ${quoteBlock}
 </td></tr>
 <tr><td align="center" style="padding:20px 10px 0;font-family:${SANS};font-size:12px;line-height:1.6;color:#62708c;">AlgorithmX &middot; Cyber security and AI training for schools and companies<br><a href="${SITE}" style="color:#7fdcec;text-decoration:none;">algorithmx.io</a></td></tr>
</table>
</td></tr></table>
</body>
</html>`;
  const text = `${args.body.trim()}\n\n${REPLY_HINT}${quoted ? `\n\n> Your enquiry, ${day}:\n> ${quoted.replace(/\n/g, "\n> ")}` : ""}\n`;
  return { html, text };
}

export type ThreadResult = { ok: true; message: ThreadMessage } | { ok: false; error: string; status: number };

function checkBody(body: string): string | null {
  const t = body.trim();
  if (!t) return "Write something first.";
  if (t.length > BODY_MAX) return `Keep it under ${BODY_MAX.toLocaleString("en-GB")} characters.`;
  return null;
}

/**
 * Email a reply to the enquirer and keep it on the thread. The message is
 * stored only once Resend has accepted it, so the thread never shows an
 * email that did not go. Moves a new enquiry on to "In conversation".
 */
export async function sendEnquiryReply(args: { id: string; subject: string; body: string; staffId: string }): Promise<ThreadResult> {
  const bad = checkBody(args.body);
  if (bad) return { ok: false, error: bad, status: 400 };
  const enquiry = await prisma.schoolEnquiry.findUnique({ where: { id: args.id } });
  if (!enquiry) return { ok: false, error: "That enquiry does not exist.", status: 404 };

  const kind = enquiryKind(enquiry.kind);
  const subject = (args.subject.trim() || defaultSubject(enquiry.school)).slice(0, SUBJECT_MAX);
  const { html, text } = replyEmail({ body: args.body, theirMessage: enquiry.message ?? "", sentOn: enquiry.createdAt });

  let emailId: string | null;
  try {
    ({ id: emailId } = await sendEmail({ to: enquiry.email, subject, html, text, replyTo: teamInbox(kind) }));
  } catch (err) {
    console.error("[enquiry-reply] send failed", err);
    return { ok: false, error: "The email did not send. Nothing was saved, so try again in a moment.", status: 502 };
  }

  const saved = await prisma.$transaction(async (tx) => {
    const m = await tx.enquiryMessage.create({
      data: { enquiryId: enquiry.id, direction: "out", subject, body: args.body.trim(), staffId: args.staffId, emailId },
    });
    if (enquiry.stage === "new") await tx.schoolEnquiry.update({ where: { id: enquiry.id }, data: { stage: "talking" } });
    return m;
  });
  return { ok: true, message: { id: saved.id, direction: "out", subject, body: saved.body, createdAt: saved.createdAt } };
}

/** Put the enquirer's emailed answer on the thread. Nothing is sent. */
export async function addTheirReply(args: { id: string; body: string; staffId: string }): Promise<ThreadResult> {
  const bad = checkBody(args.body);
  if (bad) return { ok: false, error: bad, status: 400 };
  const enquiry = await prisma.schoolEnquiry.findUnique({ where: { id: args.id }, select: { id: true } });
  if (!enquiry) return { ok: false, error: "That enquiry does not exist.", status: 404 };
  const m = await prisma.enquiryMessage.create({
    data: { enquiryId: enquiry.id, direction: "in", body: args.body.trim(), staffId: args.staffId },
  });
  return { ok: true, message: { id: m.id, direction: "in", subject: "", body: m.body, createdAt: m.createdAt } };
}
