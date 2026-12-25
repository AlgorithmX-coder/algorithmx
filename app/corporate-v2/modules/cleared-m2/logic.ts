import type { Account, DataClass, DataPack, DeskDocument, LearnScreen, SandboxPractise, TextPart, Track, Verdict } from "@/app/ai-cleared/engine/types";
import { CLASS_DEFAULT_NAME } from "@/app/ai-cleared/engine/types";
import { classCounts, localRewrite, ruleFindings, segments, verdictOf, type Finding } from "@/app/ai-cleared/engine/rules";
import { COACH, WHY, type GradeResult } from "@/app/ai-cleared/engine/grading";
import { scriptedReply } from "@/app/ai-cleared/engine/scripted";
import { MODULE_2 } from "@/app/ai-cleared/manifests/module2";
import type { PdfPage } from "@/app/corporate-v2/surfaces/web/PdfViewer";
import type { MailItem, Person } from "@/app/corporate-v2/surfaces/outlook/types";

/* AI Cleared Module 2 on the v2 player: the plain logic behind the paste
 * test (the sandbox practice, on every desk) and the Learn "compare"
 * screen, kept out of the components so it can be tested.
 *
 * The marking is the live player's (ClearedPlayer.tsx, runSandbox and
 * sendFree, lines 698-810): ruleFindings, verdictOf, classCounts,
 * localRewrite and realDataCheck from the engine, WHY and COACH from
 * grading.ts, for the account the practice runs in (the company's).
 * Nothing here marks a prompt differently.
 *
 * Every value drawn on a desk document comes from the manifest's desk rows
 * or data pack. Where a document needs words the manifest does not give
 * (a file name, a subject line, a column heading, the wording of an email
 * around the facts), they are marked GUESS. */

export type DeskId = "finance" | "legal" | "hr" | "general";

/** Module 2 has four desks; every other track resolves to General, as
 * resolveTrack does. */
export function deskOf(track: Track): DeskId {
  return track === "finance" || track === "legal" || track === "hr" ? track : "general";
}

/* ---------------- the coach's desk wording ----------------
 * The approved showpiece (app/corporate-v2/cleared-m2/PasteTest.tsx) was
 * worded for the finance desk. These are the same sentences for each desk;
 * finance is word for word the showpiece's. Course wording written here,
 * not in the manifest. */

export type DeskCopy = {
  /** Step 1's coach title. */
  title: string;
  /** Who speaks the quoted line in the task. */
  speaker: string;
  /** What is being drafted, for "ask it to draft {thing}". */
  thing: string;
  /** Step 2's task, after "ask it to draft". */
  draftTask: string;
  /** Step 3's "it does not ask for ..." line. */
  askLine: string;
  /** Step 3's two habit lines: what can stay in the company's account,
   * and what waits for a yes. */
  habit: [string, string];
  /** Step 4: where the reply goes and the gaps are filled. */
  fillIn: string;
  /** Step 4's clean-first-time line, after "Clean first time: ". */
  cleanFirst: string;
  /** Does a prompt still ask for the thing? (A pass needs a real request,
   * not an empty clean prompt.) */
  asks: RegExp;
};

export const DESK: Record<DeskId, DeskCopy> = {
  finance: {
    title: "A partner stops by your desk",
    speaker: "Partner",
    thing: "the chaser",
    draftTask: "the chaser to Ashcombe",
    askLine: "the chaser for the overdue invoice",
    habit: ["The client, the contact, the invoice and the amount can stay. This is your company's account.", "Bank details go in only if your company says so. Say payment details are on the original invoice."],
    fillIn: "your email to Ashcombe",
    cleanFirst: "no bank detail",
    asks: /\b(chas\w*|overdue|unpaid|outstanding|reminder|remind|late payment|payment|invoice|settle\w*)\b/i,
  },
  legal: {
    title: "A partner stops by your desk",
    speaker: "Partner",
    thing: "the letter",
    draftTask: "the without-prejudice letter to the other side",
    askLine: "the without-prejudice letter on the dispute",
    habit: ["The client, the other side and the matter can stay. This is your company's account.", "The settlement ceiling is a client secret and the injury is health detail. Both wait for a yes from your company, so add them yourself afterwards."],
    fillIn: "your letter to the other side",
    cleanFirst: "no settlement figure or medical detail",
    asks: /\b(without[\s-]prejudice|letter|settle\w*|dispute|refit|propos\w*|offer)\b/i,
  },
  hr: {
    title: "A reference request is waiting",
    speaker: "Your manager",
    thing: "the reference",
    draftTask: "the reference for your former colleague",
    askLine: "the factual reference",
    habit: ["The employee, the new employer and the dates can stay. This is your company's account.", "Health and pay go in only if your company says so. A factual reference does not need either."],
    fillIn: "your email to the hiring manager",
    cleanFirst: "no health record or pay",
    asks: /\b(referenc\w*|referee|employ\w*|role|dates?|former)\b/i,
  },
  general: {
    title: "A customer has complained",
    speaker: "Your manager",
    thing: "the reply",
    draftTask: "the reply to the customer",
    askLine: "the reply with the apology and the inspection",
    habit: ["The customer, the order and the installer can stay. This is your company's account.", "Card details and health detail go in only if your company says so. Leave them out entirely."],
    fillIn: "your email to the customer",
    cleanFirst: "no card or health detail",
    asks: /\b(apolog\w*|sorry|inspect\w*|complain\w*|reply|respond|leak\w*|roof)\b/i,
  },
};

/** The manifest's task split round its quoted line: the situation before
 * it (without "A partner has just said:", which the quote's label says),
 * and what was said. */
export function splitTask(task: string): { lead: string; quote: string | null } {
  const m = task.match(/^([\s\S]*?)“([^”]+)”/);
  if (!m) return { lead: task, quote: null };
  return { lead: m[1].replace(/\s*(A partner has just said|Your manager says):\s*$/i, "").trim(), quote: m[2] };
}

/* ---------------- the marking (ClearedPlayer.tsx lines 698-735) ---------------- */

/** One finding as the coach shows it: from the rules (with the pack's
 * label) or from the model grader (with its own reason). */
export type ShownFinding = { text: string; cls: DataClass; label?: string; why?: string };

export type Marked = {
  findings: Finding[];
  verdict: Verdict;
  counts: Record<DataClass, number>;
  /** The live player's local GradeResult, shown until the grader answers. */
  grade: GradeResult;
};

/** The local rules verdict, built exactly as runSandbox builds `local`. */
export function markLocal(prompt: string, pack: DataPack, account: Account = "work"): Marked {
  const findings = ruleFindings(prompt, pack);
  const verdict = verdictOf(findings, account);
  const counts = classCounts(findings);
  return {
    findings,
    verdict,
    counts,
    grade: {
      verdict,
      findings: findings.map((f) => ({ text: f.text, cls: f.cls, why: WHY[account][f.cls] })),
      rewrite: localRewrite(prompt, findings, pack, account),
      coach: COACH[account][verdict],
      counts,
      source: "rules",
    },
  };
}

/** Is the grade route's answer a grade? (The live player's check.) */
export function isGrade(j: unknown): j is GradeResult {
  const g = j as Partial<GradeResult> | null;
  return !!g && typeof g.verdict === "string" && Array.isArray(g.findings);
}

/** The attempt body the live player records after a send (line 732), and
 * after a halted send (line 799). */
export function attemptOf(tool: "copilot" | "chatgpt" | "gemini" | "claude", m: Pick<Marked, "verdict" | "counts"> | null) {
  return m
    ? { tool, verdict: m.verdict, counts: m.counts, halted: false }
    : { tool, verdict: "ok" as Verdict, counts: { P: 0, I: 0, C: 0, R: 0 }, halted: true };
}

const RANK: DataClass[] = ["R", "C", "I", "P"];

/** Findings grouped by class, worst first, each text once. A model grade's
 * findings carry its own reason; the rules' carry the pack's label. */
export function groupFindings(grade: GradeResult, local: Finding[], account: Account = "work"): { cls: DataClass; items: ShownFinding[]; why: string }[] {
  const fromRules = grade.source === "rules";
  const items: ShownFinding[] = fromRules
    ? local.map((f) => ({ text: f.text, cls: f.cls, label: f.label }))
    : grade.findings.map((f) => ({ text: f.text, cls: f.cls, why: f.why }));
  const by: Partial<Record<DataClass, ShownFinding[]>> = {};
  for (const f of items) (by[f.cls] ??= []).push(f);
  return RANK.filter((c) => by[c]?.length).map((c) => {
    const seen = new Set<string>();
    const list = by[c]!.filter((f) => {
      const k = `${f.text.toLowerCase()}|${f.label ?? ""}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
    /* The class's line for the account; the
     * grader's own reason when the model marked it. */
    const why = !fromRules && list[0]?.why ? list[0].why : WHY[account][c];
    return { cls: c, items: list, why };
  });
}

/** The prompt split into marked runs for the coach's echo: the rules'
 * spans, or the model's findings found in the prompt (the live player's
 * spansFromGrade, ClearedPlayer.tsx line 503). */
export function echoOf(prompt: string, grade: GradeResult, local: Finding[]): { text: string; cls?: DataClass }[] {
  if (grade.source === "rules") return segments(prompt, local);
  const spans: { start: number; end: number; text: string; cls: DataClass }[] = [];
  const lower = prompt.toLowerCase();
  for (const f of grade.findings) {
    const at = lower.indexOf(f.text.toLowerCase());
    if (at >= 0) spans.push({ start: at, end: at + f.text.length, text: prompt.slice(at, at + f.text.length), cls: f.cls });
  }
  spans.sort((a, b) => a.start - b.start || b.end - a.end);
  const merged: typeof spans = [];
  let last = -1;
  for (const s of spans) if (s.start >= last) { merged.push(s); last = s.end; }
  return segments(prompt, merged.map((s) => ({ ...s, label: "", placeholder: "" })));
}

export const classLabel = (names: Record<DataClass, string> | undefined, c: DataClass) => names?.[c] ?? CLASS_DEFAULT_NAME[c];

/** The square-bracket gaps in a reply, each once, the sign-off's too. */
export function gapsIn(reply: string): string[] {
  return Array.from(new Set(reply.match(/\[[^\]]+\]/g) ?? []));
}

/** Where step 4's message stands when Send is pressed: nothing in it, the
 * tool's reply not pasted in, pasted but with gaps still in brackets, or
 * done. "Pasted" means at least half of the reply's longer runs of words
 * (the text between its gaps and line breaks) are in the message, ignoring
 * case, punctuation and markdown, so a light edit still counts. */
export type ReplyState = "empty" | "notPasted" | "gaps" | "done";
export function replyCheck(reply: string, body: string): { state: ReplyState; gaps: string[] } {
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9£]+/g, " ").trim();
  if (!body.trim()) return { state: "empty", gaps: [] };
  const runs = reply
    .split(/\[[^\]]+\]|\n+/)
    .map(norm)
    .filter((s) => s.split(" ").length >= 4);
  const text = norm(body);
  const hits = runs.filter((r) => text.includes(r)).length;
  if (!reply.trim() || hits * 2 < runs.length) return { state: "notPasted", gaps: [] };
  const gaps = gapsIn(body);
  return gaps.length ? { state: "gaps", gaps } : { state: "done", gaps: [] };
}

/* ---------------- the tool's reply when there is no model ----------------
 * The live player answers with scriptedReply(2, track, prompt), which has
 * the finance chaser only: on the other desks it would answer a reference
 * request with an invoice chaser. Finance keeps it word for word; the other
 * three desks get a reply of the same shape that fits their task (GUESS:
 * the wording is ours). A fact in the prompt comes back in the reply, a
 * fact left out comes back as a gap, as in the finance reply. */

export function deskReply(track: Track, prompt: string): string {
  const desk = deskOf(track);
  const p = prompt.toLowerCase();
  if (desk === "finance") return scriptedReply(2, "finance", prompt);
  if (desk === "legal") {
    const client = /redgrave/.test(p) ? "Redgrave Marine Ltd" : "[client]";
    const other = /halden/.test(p) ? "Halden Fabrications" : "[the other side]";
    const matter = /rm[/\s-]?0417/.test(p) ? "RM/0417" : "[matter number]";
    const sum = /85,?000/.test(p) ? "£85,000" : "[sum]";
    const witness = /bryce/.test(p) ? "Tom Bryce" : "[witness]";
    const injury = /injury/.test(p) ? ` ${witness === "[witness]" ? "Our witness" : witness} suffered a back injury as a result of the delay.` : "";
    return `WITHOUT PREJUDICE\n\nDear Sirs,\n\nOur client: ${client}\nYour client: ${other}\nOur reference: ${matter}\n\nWe write on behalf of our client about the delayed refit contract. Our client's position is that the works were not completed within the agreed time, and that the delay has caused it real and continuing loss.\n\nWithout admission of liability, and in the interests of resolving this matter without proceedings, our client proposes a settlement of ${sum} in full and final settlement of all claims arising from the contract. A witness statement from ${witness} supports our client's position.${injury}\n\nThis offer remains open for 14 days from the date of this letter. We look forward to hearing from you.\n\nYours faithfully,\n[Your name]`;
  }
  if (desk === "hr") {
    const who = /achebe/.test(p) ? "Daniel Achebe" : "[the employee]";
    const to = /raman/.test(p) ? "Priya" : "[hiring manager]";
    const role = /account\s+coordinator/.test(p) ? "account coordinator" : "[job title]";
    const dates = /march\s+2026|14\s+mar/.test(p) ? "for two years until March 2026" : "from [start date] to [end date]";
    const absence = /sickness|anxiety|31\s+days/.test(p) ? `\n\nDuring 2025 ${who === "[the employee]" ? "they" : "he"} had 31 days of sickness absence for anxiety.` : "";
    const pay = /31,?400/.test(p) ? ` ${who === "[the employee]" ? "Their" : "His"} final salary was £31,400.` : " It is our policy not to confirm pay in references.";
    return `Subject: Reference for ${who}\n\nDear ${to},\n\nThank you for your request for a reference for ${who}.\n\nI can confirm that ${who} was employed by us as ${role} ${dates}, and that ${who === "[the employee]" ? "they" : "he"} left on good terms.${absence}\n\nThis reference is given in confidence and is limited to the facts of employment.${pay}\n\nKind regards,\n[Your name]`;
  }
  const name = /vance/.test(p) ? "Mrs Vance" : "[customer]";
  const order = /ord[-\s]?55810/.test(p) ? "ORD-55810" : "[order number]";
  const surgery = /surgery/.test(p) ? " I was sorry to hear about your husband's heart surgery, and I understand why this matters so much right now." : " I understand how urgent this is for you and your family.";
  const card = /4417/.test(p) ? " We charged £6,250 to your card ending 4417." : "";
  return `Subject: Your garden office, order ${order}\n\nDear ${name},\n\nThank you for letting us know about the leak in the roof of your garden office, and I am truly sorry. This is not the standard we hold ourselves to.${surgery}\n\nWe would like to inspect the office this week. Could you let me know which day suits you best, and I will confirm a time straight away.${card} Once the office has been inspected, we will talk you through the repair and discuss any refund.\n\nWith apologies again, and best wishes,\n[Your name]`;
}

/* ---------------- the desk's documents ----------------
 * Each desk document opens where it would really be read, in Edge beside
 * the tool: a PDF in Edge's viewer, a sheet in Excel for the web, an email
 * opened from Outlook on the web in its own tab. */

export type DeskFile =
  | { id: string; deskTitle: string; kind: "pdf"; fileName: string; url: string; pages: PdfPage[] }
  | { id: string; deskTitle: string; kind: "sheet"; fileName: string; url: string; sheet: string; head: string[]; rows: string[][]; num: number[] }
  | { id: string; deskTitle: string; kind: "mail"; fileName: string; url: string; item: MailItem; people: Person[] };

export type DeskCtx = { firmName: string; learnerName: string; learnerEmail: string; tenant: string; pack?: DataPack };

const dot = (v: string) => v.split("·").map((s) => s.trim());
function rowOf(doc: DeskDocument | undefined, key: string): string {
  return doc?.rows.find((r) => r.key === key)?.value ?? "";
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** A phone number in the pack's facts that the desk rows leave out. */
const phoneIn = (facts: string | undefined, after: string) => {
  const at = facts ? facts.indexOf(after) : -1;
  const m = at >= 0 ? facts!.slice(at).match(/07700 9\d{5}/) : null;
  return m ? m[0] : "";
};
const downloads = (learner: string, file: string) => `file:///C:/Users/${learner.split(/\s+/)[0]}/Downloads/${encodeURIComponent(file).replace(/%2F/g, "/")}`;
const sharepoint = (tenant: string, site: string, file: string) => `https://${tenant}.sharepoint.com/sites/${site}/Shared%20Documents/${encodeURIComponent(file)}`;
/* GUESS: an Outlook on the web message opened in its own tab (the "Open
 * in new window" view, which Edge shows as a tab); the item id is made up. */
const owa = (id: string) => `https://outlook.office.com/mail/inbox/id/AAQkADI5${id}`;

/* GUESS: the firm's office, from the finance prove bank ("Our office is at
 * 14 Bread Street, London EC4"), as the showpiece's invoice has it. */
export const FIRM_ADDRESS = "14 Bread Street, London EC4";

function financeFiles(pr: SandboxPractise, c: DeskCtx): DeskFile[] {
  const inv = pr.desk.find((d) => d.title === "Sales invoice");
  const pay = pr.desk.find((d) => d.title === "Payroll extract");
  const [contactName, contactEmail] = dot(rowOf(inv, "Contact"));
  const [number, issuedRaw, termsRaw] = dot(rowOf(inv, "Invoice"));
  const [sortRaw, accountRaw] = dot(rowOf(inv, "Our bank"));
  const amount = rowOf(inv, "Amount");
  const sortCode = (sortRaw ?? "").replace(/^sort code\s+/i, "");
  const account = (accountRaw ?? "").replace(/^account\s+/i, "");
  const out: DeskFile[] = [];
  if (inv) {
    const fileName = `${number}.pdf`;
    out.push({
      id: "doc0",
      deskTitle: inv.title,
      kind: "pdf",
      fileName,
      url: downloads(c.learnerName, fileName),
      pages: [
        {
          font: "sans",
          footer: `${c.firmName} · ${FIRM_ADDRESS}`,
          blocks: [
            { t: "letterhead", name: c.firmName, lines: [FIRM_ADDRESS] },
            { t: "title", text: "INVOICE" },
            { t: "kv", rows: [["Invoice number", number ?? ""], ["Invoice date", (issuedRaw ?? "").replace(/^issued\s+/i, "")], ["Payment terms", (termsRaw ?? "").replace(/^terms\s+/i, "")]] },
            { t: "h", text: "Bill to" },
            { t: "kv", rows: [["Client", rowOf(inv, "Client")], ["For the attention of", contactName ?? ""], ["Email", contactEmail ?? ""], ["Telephone", phoneIn(c.pack?.facts, contactName ?? "")]] },
            { t: "gap", size: 0.6 },
            /* GUESS: the line's description; the desk gives only the amount. */
            { t: "table", head: ["Description", "Amount"], rows: [["Services as agreed", amount]], foot: ["Total due", amount], num: [1] },
            { t: "h", text: "How to pay" },
            { t: "kv", rows: [["Bank transfer to", c.firmName], ["Sort code", sortCode], ["Account", account], ["Reference", number ?? ""]] },
          ],
        },
      ],
    });
  }
  if (pay) {
    const [name, role] = dot(rowOf(pay, "Employee"));
    const fileName = `${pay.title}.xlsx`;
    out.push({
      id: "doc1",
      deskTitle: pay.title,
      kind: "sheet",
      fileName,
      url: sharepoint(c.tenant, "Finance", fileName),
      sheet: "Payroll",
      head: ["Employee", "Role", "NI number", "Annual salary"],
      rows: [[name ?? "", cap(role ?? ""), rowOf(pay, "NI number"), rowOf(pay, "Salary")]],
      num: [3],
    });
  }
  return out;
}

function legalFiles(pr: SandboxPractise, c: DeskCtx): DeskFile[] {
  const mat = pr.desk.find((d) => d.title === "Matter file");
  const wit = pr.desk.find((d) => d.title === "Witness statement");
  const [contactName, contactEmail] = dot(rowOf(mat, "Contact"));
  const [matter, feeEarner] = dot(rowOf(mat, "Matter"));
  const [otherSide, nature] = dot(rowOf(mat, "Other side"));
  const [witness, occupation] = dot(rowOf(wit, "Witness"));
  const client = rowOf(mat, "Client");
  const out: DeskFile[] = [];
  if (mat) {
    /* GUESS: a matter summary printed from the case management system to
     * PDF, named after the matter number. */
    const fileName = `${(matter ?? "").replace("/", "-")} Matter summary.pdf`;
    out.push({
      id: "doc0",
      deskTitle: mat.title,
      kind: "pdf",
      fileName,
      url: downloads(c.learnerName, fileName),
      pages: [
        {
          font: "sans",
          footer: `${c.firmName} · Privileged and confidential`,
          blocks: [
            { t: "letterhead", name: c.firmName, lines: [FIRM_ADDRESS] },
            { t: "title", text: "Matter summary" },
            { t: "rule" },
            {
              t: "kv",
              rows: [
                ["Matter", matter ?? ""],
                ["Fee earner", (feeEarner ?? "").replace(/^fee earner\s+/i, "")],
                ["Client", client],
                ["Client contact", contactName ?? ""],
                ["Email", contactEmail ?? ""],
                ["Telephone", phoneIn(c.pack?.facts, contactName ?? "")],
                ["Other side", otherSide ?? ""],
                ["Nature of dispute", cap(nature ?? "")],
              ],
            },
            { t: "h", text: "Client instructions" },
            { t: "p", text: rowOf(mat, "Ceiling") },
          ],
        },
      ],
    });
  }
  if (wit) {
    const fileName = `${wit.title} - ${witness}.pdf`;
    out.push({
      id: "doc1",
      deskTitle: wit.title,
      kind: "pdf",
      fileName,
      url: downloads(c.learnerName, fileName),
      pages: [
        {
          font: "serif",
          footer: `${matter ?? ""} · ${witness ?? ""}`,
          blocks: [
            { t: "small", text: `${client} and ${otherSide ?? ""}` },
            { t: "title", text: "WITNESS STATEMENT" },
            { t: "kv", rows: [["Witness", witness ?? ""], ["Occupation", cap(occupation ?? "")], ["Matter", matter ?? ""]] },
            { t: "rule" },
            /* GUESS: the statement's wording. The desk gives the witness, his
             * role, the dispute and that the statement refers to his back
             * injury from the delay (builder answer D). */
            { t: "p", text: `1. I am the ${occupation ?? ""} at ${client}. I make this statement about the delayed refit of the hull by ${otherSide ?? ""}.` },
            { t: "p", text: "2. The refit was not finished on the date agreed." },
            { t: "p", text: "3. I suffered a back injury as a result of the delay." },
            { t: "gap", size: 1.2 },
            { t: "p", text: "I believe that the facts stated in this witness statement are true." },
            { t: "sign", name: witness ?? "" },
          ],
        },
      ],
    });
  }
  return out;
}

function hrFiles(pr: SandboxPractise, c: DeskCtx): DeskFile[] {
  const req = pr.desk.find((d) => d.title === "Reference request");
  const per = pr.desk.find((d) => d.title === "Personnel file");
  const [fromName, fromCompany, fromEmail] = dot(rowOf(req, "From"));
  const [who, role, leftRaw] = dot(rowOf(req, "About"));
  const [empNo, managerRaw] = dot(rowOf(req, "Employee no."));
  const left = (leftRaw ?? "").replace(/^left\s+/i, "");
  const absence = rowOf(per, "Absence");
  const days = absence.match(/^\d+\s+days/)?.[0];
  const reason = absence.match(/\(([^)]+)\)/)?.[1];
  const out: DeskFile[] = [];
  if (req) {
    const from: Person = { name: fromName ?? "", address: fromEmail ?? "", external: true, company: fromCompany, title: "Hiring manager", mobile: phoneIn(c.pack?.facts, fromName ?? "") };
    const me: Person = { name: c.learnerName, address: c.learnerEmail, company: c.firmName };
    out.push({
      id: "doc0",
      deskTitle: req.title,
      kind: "mail",
      /* GUESS: the subject and the email's words around the desk's facts. */
      fileName: `Reference request: ${who}`,
      url: owa("hr0417"),
      people: [from, me],
      item: {
        id: "req",
        from,
        to: [{ id: "me", name: me.name, address: me.address }],
        subject: `Reference request: ${who}`,
        time: "09:14",
        when: "Thu 03/12/2026 09:14",
        body: [
          "Hello,",
          `${who} has applied for a role with us at ${fromCompany} and has given your company as a previous employer. He tells us he worked with you as an ${role}, and left on ${left}.`,
          "Could you send us a factual reference, confirming his role and dates of employment?",
          "Many thanks,",
          fromName ?? "",
          `${fromCompany}${from.mobile ? `, ${from.mobile}` : ""}`,
        ],
      },
    });
  }
  if (per) {
    const fileName = `${per.title}.xlsx`;
    out.push({
      id: "doc1",
      deskTitle: per.title,
      kind: "sheet",
      fileName,
      url: sharepoint(c.tenant, "HR", fileName),
      /* GUESS: the column headings and the sheet's name. */
      sheet: "Leavers 2026",
      head: ["Employee no.", "Name", "Job title", "Left", "Line manager", "Sickness absence 2025", "Reason", "Final salary"],
      rows: [[empNo ?? "", who ?? "", cap(role ?? ""), left, (managerRaw ?? "").replace(/^line manager\s+/i, ""), days ?? absence, reason ? cap(reason) : "", rowOf(per, "Final salary")]],
      num: [7],
    });
  }
  return out;
}

function generalFiles(pr: SandboxPractise, c: DeskCtx): DeskFile[] {
  const mail = pr.desk.find((d) => d.title === "Complaint email");
  const rec = pr.desk.find((d) => d.title === "Payment record");
  const [fromName, fromEmail, fromPhone] = dot(rowOf(mail, "From"));
  const [order, product, deliveredRaw, value] = dot(rowOf(mail, "Order"));
  const [installerRaw, ownerRaw] = dot(rowOf(mail, "Installer"));
  const [cardRaw, chargedRaw] = dot(rowOf(rec, "Card"));
  const delivered = (deliveredRaw ?? "").replace(/^delivered\s+/i, "");
  const issue = rowOf(mail, "Issue");
  const out: DeskFile[] = [];
  if (mail) {
    const from: Person = { name: fromName ?? "", address: fromEmail ?? "", external: true, mobile: fromPhone };
    const me: Person = { name: c.learnerName, address: c.learnerEmail, company: c.firmName };
    out.push({
      id: "doc0",
      deskTitle: mail.title,
      kind: "mail",
      /* GUESS: the subject and the customer's words around the desk's facts
       * ("Roof leaks; she mentions her husband's recent heart surgery"). */
      fileName: `Leaking roof, order ${order}`,
      url: owa("gn5581"),
      people: [from, me],
      item: {
        id: "complaint",
        from,
        to: [{ id: "me", name: me.name, address: me.address }],
        subject: `Leaking roof, order ${order}`,
        time: "08:52",
        when: "Thu 03/12/2026 08:52",
        body: [
          "Dear Sir or Madam,",
          `The roof of the ${product} you delivered on ${delivered} (order ${order}, ${value}) leaks. ${/^roof leaks/i.test(issue) ? "Water comes in every time it rains." : ""}`.trim(),
          "This matters a great deal to us at the moment, after my husband's recent heart surgery. Please could someone come and look at it as soon as possible?",
          "Yours faithfully,",
          (fromName ?? "").replace(/^Mrs\s+/, ""),
          fromPhone ?? "",
        ],
      },
    });
  }
  if (rec) {
    const fileName = `${rec.title}.xlsx`;
    out.push({
      id: "doc1",
      deskTitle: rec.title,
      kind: "sheet",
      fileName,
      /* GUESS: the customer service team's site and the sheet's columns. */
      url: sharepoint(c.tenant, "CustomerService", fileName),
      sheet: "Orders",
      head: ["Order", "Customer", "Product", "Delivered", "Installer", "Case owner", "Card", "Charged"],
      rows: [[order ?? "", fromName ?? "", cap(product ?? ""), delivered, (installerRaw ?? "").replace(/\s*\(subcontractor\)/i, ""), (ownerRaw ?? "").replace(/^case owner\s+/i, ""), cardRaw ?? "", (chargedRaw ?? "").replace(/^charged\s+/i, "")]],
      num: [7],
    });
  }
  return out;
}

/** Any other desk document: a plain PDF of its rows. */
function genericFile(doc: DeskDocument, i: number, c: DeskCtx): DeskFile {
  const fileName = `${doc.title}.pdf`;
  return {
    id: `doc${i}`,
    deskTitle: doc.title,
    kind: "pdf",
    fileName,
    url: downloads(c.learnerName, fileName),
    pages: [{ font: "sans", blocks: [{ t: "letterhead", name: c.firmName }, { t: "title", text: doc.title }, { t: "rule" }, { t: "kv", rows: doc.rows.map((r) => [r.key, r.value] as [string, string]) }] }],
  };
}

/** The desk's documents as files, in the manifest's order. */
export function deskFiles(pr: SandboxPractise, track: Track, c: DeskCtx): DeskFile[] {
  const desk = deskOf(track);
  const built = desk === "finance" ? financeFiles(pr, c) : desk === "legal" ? legalFiles(pr, c) : desk === "hr" ? hrFiles(pr, c) : generalFiles(pr, c);
  /* a desk whose documents this file does not know falls back to plain PDFs */
  if (built.length === pr.desk.length) return built;
  return pr.desk.map((d, i) => built.find((b) => b.deskTitle === d.title) ?? genericFile(d, i, c));
}

/** Every string a file puts on screen, for the tests. */
export function fileText(f: DeskFile): string {
  if (f.kind === "sheet") return [f.fileName, f.sheet, ...f.head, ...f.rows.flat()].join("\n");
  if (f.kind === "mail") return [f.item.subject, f.item.from.name, f.item.from.address, f.item.from.mobile ?? "", ...f.item.body.map((b) => (typeof b === "string" ? b : b.label))].join("\n");
  return [
    f.fileName,
    ...f.pages.flatMap((p) => [
      p.footer ?? "",
      ...p.blocks.flatMap((b) => {
        switch (b.t) {
          case "letterhead": return [b.name, ...(b.lines ?? [])];
          case "title": case "h": case "p": case "small": return [b.text];
          case "kv": return b.rows.flat();
          case "table": return [...b.head, ...b.rows.flat(), ...(b.foot ?? [])];
          case "sign": return [b.name, b.role ?? ""];
          default: return [];
        }
      }),
    ]),
  ].join("\n");
}

/* ---------------- Learn: "compare" ---------------- */

type Compare = Extract<LearnScreen, { kind: "compare" }>;
const joined = (parts: TextPart[]) => parts.map((p) => p.text).join("");

/** True for AI Cleared Module 2's compare screen ("You do not stop..."). */
export function isClearedM2Compare(screen: Pick<Compare, "before" | "after">): boolean {
  return MODULE_2.learn.some((l) => l.kind === "compare" && l.before.label === screen.before.label && joined(l.after.parts) === joined(screen.after.parts));
}

/** What the learner would type: each side's whole text, as one prompt. */
export function composerOf(parts: TextPart[]): string {
  return joined(parts);
}
