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

export type EnquiryStage = "new" | "talking" | "invoiced";

export const STAGE_LABEL: Record<string, string> = {
  new: "New",
  talking: "In conversation",
  invoiced: "Invoiced",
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
    .map((p) => `<p style="margin:0 0 14px">${esc(p).replace(/\n/g, "<br>")}</p>`)
    .join("");
}

/** The reply as the enquirer sees it: what staff wrote, then their own
    enquiry quoted underneath so they know what this is about. */
export function replyEmail(args: { body: string; theirMessage: string; sentOn: Date }) {
  const day = args.sentOn.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  const quoted = args.theirMessage.trim();
  const html = `<!doctype html><html><body style="margin:0;padding:24px;background:#f4f5f7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#14161d;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e3e6eb;border-radius:14px;padding:28px;font-size:15px;line-height:1.6;">
    ${bodyHtml(args.body)}
    <p style="margin:18px 0 0;font-size:13px;color:#5b6572;">Reply to this email and it comes straight to us.</p>
    ${quoted ? `<div style="margin-top:22px;padding:12px 16px;border-left:3px solid #d5dae1;color:#5b6572;font-size:13.5px;"><div style="font-weight:600;margin-bottom:4px;">Your enquiry, ${esc(day)}</div>${esc(quoted).replace(/\n/g, "<br>")}</div>` : ""}
  </div></body></html>`;
  const text = `${args.body.trim()}\n\nReply to this email and it comes straight to us.${quoted ? `\n\n> Your enquiry, ${day}:\n> ${quoted.replace(/\n/g, "\n> ")}` : ""}\n`;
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
