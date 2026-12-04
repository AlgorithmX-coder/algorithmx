"use client";

import "@/app/corporate-v2/inbox/inbox.css";
import type { ReactNode } from "react";
import type { AttachedDocument } from "@/app/ai-cleared/engine/types";
import { TB_ICON, WinDesk, type TaskbarApp } from "@/app/corporate-v2/surfaces/windows/WinDesk";
import { WordMark, type WordBlock } from "@/app/corporate-v2/surfaces/word";
import { GBP0, type XlCell, type XlSheet } from "@/app/corporate-v2/surfaces/excel/Excel";
import type { ComposeDraft, MailItem, Person } from "@/app/corporate-v2/surfaces/outlook";
import { ExcelMark } from "@/app/desk-ready/v2/win11/excel/xlIcons";
import { signedInEmail } from "@/app/corporate-v2/tools";
import type { Office } from "./logic";

/* The Office side of AI Fluent's software Learn screens: the desk
 * documents drawn as Word paragraphs, an Excel sheet and an Outlook
 * thread, and the Windows desktop they sit on. Words come from the finance
 * desk file (app/ai-fluent/desks/finance.ts); anything the desk does not
 * give (addresses, the clock) is marked GUESS and listed in the report. */

/* GUESS: the clock. The chaser arrived "Thursday 11:02" (desks/finance.ts);
 * Thursday is 03/12/2026, and the screens are a little after it. */
export const CLOCK = { time: "11:20", date: "03/12/2026" };

/* ---------------- Word ---------------- */

/** The document as Word paragraphs: the title, then each section as a
 * Heading 1 and its paragraphs (as the Word gallery draws it). */
export function wordBlocks(doc: AttachedDocument): WordBlock[] {
  return [
    { id: "title", style: "title", text: doc.title },
    ...doc.sections.flatMap((s, i) => [{ id: `h${i}`, style: "heading1" as const, text: s.heading }, ...s.paragraphs.map((p, j) => ({ id: `s${i}p${j}`, text: p.text }))]),
  ];
}

export const wordFile = (doc: AttachedDocument) => `${doc.title}.docx`;

/* ---------------- Excel ---------------- */

const H = (v: string): XlCell => ({ v, b: true });
const money = (s: string): XlCell => {
  const n = Number(s.replace(/[£,]/g, ""));
  return s && Number.isFinite(n) ? { n, fmt: GBP0 } : s;
};
const num = (s: string): XlCell => (s && /^\d+$/.test(s) ? { n: Number(s) } : s);

/** The export's table as a sheet: the title in A1, the column headings in
 * row 3, the rows, and the total as a SUM of the amounts above it. */
export function excelSheet(doc: AttachedDocument): XlSheet {
  const tb = doc.table;
  const cols = tb?.columns ?? [];
  const rows = tb?.rows ?? [];
  const amount = cols.indexOf("Amount");
  const days = cols.indexOf("Days");
  const first = 4;
  const body = rows.filter((r) => r[0] !== "Total");
  const total = rows.find((r) => r[0] === "Total");
  const col = String.fromCharCode(65 + Math.max(amount, 0));
  const cell = (r: string[], i: number): XlCell => (i === amount ? money(r[i]) : i === days ? num(r[i]) : r[i]);
  return {
    name: "Aged debtors",
    widths: [176, 136, 78, 48, 206, 112],
    rows: [
      [H(doc.title)],
      [],
      cols.map(H),
      ...body.map((r) => r.map((_, i) => cell(r, i))),
      ...(total ? [total.map((v, i): XlCell => (i === amount ? { n: Number(v.replace(/[£,]/g, "")), fmt: GBP0, f: `=SUM(${col}${first}:${col}${first + body.length - 1})`, b: true } : i === 0 ? H(v) : v))] : []),
    ],
  };
}

export const excelFile = (doc: AttachedDocument) => `${doc.title}.xlsx`;

/* ---------------- Outlook ---------------- */

export function people(learnerName: string, firmName: string) {
  const domain = signedInEmail({ learnerName, firmName, tier: "enterprise" }).split("@")[1];
  const me: Person = { name: learnerName, address: signedInEmail({ learnerName, firmName, tier: "enterprise" }), company: firmName };
  /* GUESS: the addresses. The desk names Marion Kettle of Penrose's
   * accounts team; her address follows the desk's ".example" pattern. */
  const marion: Person = { name: "Marion Kettle", address: "marion.kettle@penroseofficesupplies.example", external: true, company: "Penrose Office Supplies", department: "Accounts" };
  const helen: Person = { name: "Helen Okonkwo", address: `helen.okonkwo@${domain}`, title: "Finance Director", company: firmName };
  const sam: Person = { name: "Sam Whitlow", address: `sam.whitlow@${domain}`, company: firmName };
  return { me, marion, helen, sam };
}

/** The inbox: the chaser (the email's first section, split where Outlook
 * would break the lines), then the other two emails from the desk's list
 * with their previews as the body. */
export function outlookInbox(doc: AttachedDocument, who: ReturnType<typeof people>): MailItem[] {
  const emails = doc.emails ?? [];
  const text = doc.sections[0]?.paragraphs[0]?.text ?? "";
  const [greeting, ...rest] = text.split(/(?<=morning\.)\s/);
  const [main, sign] = rest.join(" ").split(/\s(?=Kind regards,)/);
  const subject = emails[0]?.subject ?? doc.sections[0]?.heading.replace(/^Subject:\s*/, "") ?? "";
  const to = [{ id: "me", name: who.me.name, address: who.me.address }];
  const items: MailItem[] = [
    {
      id: "chaser",
      from: who.marion,
      to,
      subject,
      time: emails[0]?.time ?? "",
      when: `Thu ${CLOCK.date} ${emails[0]?.time ?? ""}`,
      body: [greeting, main, "Kind regards,", (sign ?? "").replace(/^Kind regards,\s*/, "")].filter(Boolean),
      unread: false,
    },
  ];
  const from = [who.helen, who.sam];
  emails.slice(1).forEach((e, i) => {
    const p = from.find((x) => x.name === e.from);
    if (!p) return;
    /* GUESS: the hours of the earlier emails; the desk gives only the day. */
    const hour = i === 0 ? "16:40" : "09:12";
    const date = e.time === "Tue" ? "01/12/2026" : "30/11/2026";
    items.push({ id: `e${i}`, from: p, to, subject: e.subject, group: "Earlier this week", time: `${e.time} ${hour}`, when: `${e.time} ${date} ${hour}`, body: [e.preview] });
  });
  return items;
}

export function replyDraft(item: MailItem, me: Person, body: string[] = [""]): ComposeDraft {
  return {
    from: me.address,
    to: [{ id: "to", name: item.from.name, address: item.from.address, external: item.from.external }],
    cc: [],
    bcc: [],
    subject: `RE: ${item.subject}`,
    body,
    attachments: [],
  };
}

export const newMail = (me: Person): ComposeDraft => ({ from: me.address, to: [], cc: [], bcc: [], subject: "", body: [""], attachments: [] });

/* ---------------- the desktop ---------------- */

export type DeskWin = "edge" | Office;

const OFFICE_LABEL: Record<Office, string> = { word: "Word", excel: "Excel", outlook: "Outlook" };

/** The Windows desktop with Edge and the module's Office app running. The
 * taskbar switches between them, as it does for real. */
export function Desk({ office, active, onActive, children }: { office: Office; active: DeskWin; onActive: (w: DeskWin) => void; children: ReactNode }) {
  const icon = office === "word" ? <WordMark s={24} /> : office === "excel" ? <ExcelMark size={24} /> : TB_ICON.outlook;
  const apps: TaskbarApp[] = [
    { id: "explorer", label: "File Explorer", icon: TB_ICON.explorer },
    { id: "edge", label: "Microsoft Edge", icon: TB_ICON.edge, running: true, active: active === "edge", onClick: () => onActive("edge") },
    ...(office === "outlook" ? [] : [{ id: "outlook", label: "Outlook", icon: TB_ICON.outlook, running: true }]),
    { id: "teams", label: "Microsoft Teams", icon: TB_ICON.teams, running: true },
    { id: office, label: OFFICE_LABEL[office], icon, running: true, active: active === office, onClick: () => onActive(office) },
  ];
  return (
    <div className="ibx-screen fln-desk">
      <div className="ibx-monitor">
        <WinDesk apps={apps} time={CLOCK.time} date={CLOCK.date}>
          {children}
        </WinDesk>
      </div>
    </div>
  );
}
