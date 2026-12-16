/* AI Fluent `loop` in the v2 player: the pure parts, kept apart from the
 * drawing so they can be tested. Where the practice runs (the learner's
 * tool in Edge, or Copilot inside the Office app), the desk material as each
 * app holds it (Word paragraphs, an Excel sheet, Outlook messages, a Teams
 * recap, a PDF), and the small pieces of the live player's loop screens
 * (app/ai-cleared/engine/ClearedPlayer.tsx lines 1576-1659) that are
 * worded or worked out rather than drawn. Every word shown comes from the
 * manifests, the desk files and the engines. */

import { RUBRIC_LABEL, type AttachedDocument, type LoopPractise, type LoopTurn, type OfficeApp, type RubricElement, type Tool } from "@/app/ai-cleared/engine/types";
import type { FluentGrade } from "@/app/ai-fluent/engine/grading";

/* ---------- where it runs ---------- */

/** The window a piece of material opens in when no Office app is set:
 * a table in Excel, emails in Outlook, a transcript in Teams, a Word
 * document in Word, anything else (a statement, a letter) as a PDF in Edge. */
export type MaterialApp = OfficeApp | "pdf";

export function materialApp(doc: AttachedDocument): MaterialApp {
  if (doc.table) return "excel";
  if (doc.emails?.length) return "outlook";
  if (doc.transcript?.length) return "teams";
  if (/\bword document\b/i.test(doc.kind)) return "word";
  return "pdf";
}

export type Place = {
  /** The Office app on the desktop, if any (the material open in it). */
  app: OfficeApp | null;
  /** True: Copilot inside that app is where the sends go. */
  inApp: boolean;
  /** True: the learner's tool is open in Edge (where the sends go). */
  edge: boolean;
  /** True: the material is a PDF in the next Edge tab. */
  pdf: boolean;
};

/** Rollout design section 3 ("Non-Copilot firms") and section 5: an
 * Office app set on the practice has the Copilot pane only when the
 * learner's tool is Copilot; with any other tool the document is open in
 * the app and the tool is open in Edge with the same file attached. With
 * no Office app, the tool is in Edge and the material is open in its own
 * app or tab. */
export function placeOf(loop: Pick<LoopPractise, "office" | "material">, tool: Tool): Place {
  if (loop.office) {
    const inApp = tool === "copilot";
    return { app: loop.office, inApp, edge: !inApp, pdf: false };
  }
  if (!loop.material) return { app: null, inApp: false, edge: true, pdf: false };
  const m = materialApp(loop.material);
  if (m === "pdf") return { app: null, inApp: false, edge: true, pdf: true };
  return { app: m, inApp: false, edge: true, pdf: false };
}

/* ---------- the material as a file ---------- */

/** A name Windows would accept: no slashes, colons or other reserved marks. */
export function safeName(title: string): string {
  return title.replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim();
}

/** The material as a file, for the tool's attachment chip and the app's
 * title bar. GUESS: the file types and the chip's type words. */
export function fileOf(doc: AttachedDocument, app: MaterialApp): { name: string; kind: string } {
  const base = safeName(doc.title);
  if (app === "excel") return { name: `${base}.xlsx`, kind: "Spreadsheet" };
  if (app === "word" || app === "teams") return { name: `${base}.docx`, kind: "Document" };
  return { name: `${base}.pdf`, kind: "PDF" };
}

/* ---------- Word ---------- */

export type Block = { id: string; style?: "title" | "heading1" | "normal"; text: string };

/** The material as Word paragraphs: the title, then each section as a
 * Heading 1 and its paragraphs; a transcript's lines after them. */
export function wordBlocks(doc: AttachedDocument): Block[] {
  const out: Block[] = [{ id: "title", style: "title", text: doc.title }];
  doc.sections.forEach((s, i) => {
    out.push({ id: `h${i}`, style: "heading1", text: s.heading });
    s.paragraphs.forEach((p, j) => out.push({ id: `s${i}p${j}`, text: p.text }));
  });
  (doc.transcript ?? []).forEach((l, i) => out.push({ id: `t${i}`, text: `**${l.who}**: ${l.line}` }));
  return out;
}

/* ---------- Excel ---------- */

export type SheetCell = string | { v?: string; n?: number; money?: boolean; b?: boolean };

/** A value as Excel would hold it: "£42,300" a number in pounds, "61" a
 * number, anything else text. */
export function cellOf(text: string, bold = false): SheetCell {
  const t = text.trim();
  const money = /^£[0-9][0-9,]*$/.test(t);
  const plain = /^[0-9]+$/.test(t);
  if (money || plain) return { n: Number(t.replace(/[£,]/g, "")), money, b: bold || undefined };
  return bold ? { v: t, b: true } : t;
}

/** Excel limits a sheet name to 31 characters and some marks. */
export function sheetName(title: string): string {
  const head = title.split(",")[0].replace(/[\\/:*?[\]]+/g, " ").trim();
  return (head || "Sheet1").slice(0, 31);
}

/** The material as one sheet: the title in A1, a blank row, then the
 * table (header bold, the Total row bold). Without a table, the sections'
 * paragraphs one to a row, as the live player derives it. */
export function sheetOf(doc: AttachedDocument): { name: string; widths: number[]; rows: SheetCell[][] } {
  const table = doc.table ?? { columns: ["Item"], rows: doc.sections.flatMap((s) => s.paragraphs.map((p) => [p.text])) };
  const rows: SheetCell[][] = [[{ v: doc.title, b: true }], [], table.columns.map((c) => ({ v: c, b: true }))];
  for (const r of table.rows) {
    const total = /^total$/i.test(r[0] ?? "");
    rows.push(r.map((c) => cellOf(c, total)));
  }
  const widths = table.columns.map((c, i) => {
    const longest = Math.max(c.length, ...table.rows.map((r) => (r[i] ?? "").length));
    return Math.max(56, Math.min(300, Math.round(longest * 7.2 + 18)));
  });
  return { name: sheetName(doc.title), widths, rows };
}

/* ---------- Outlook ---------- */

export type Mail = { id: string; from: string; external: boolean; company?: string; subject: string; time: string; body: string[] };

const SUBJECT = /^subject:\s*/i;
const COMPANY = /\b(ltd|limited|llp|plc|supplies|hall|group|partners|hosting|print|growth)\b/i;

/** "Jon Reilly, Ashgrove Print" -> the person and the company. */
export function senderOf(from: string): { name: string; company?: string; external: boolean } {
  const at = from.indexOf(", ");
  if (at !== -1) return { name: from.slice(0, at), company: from.slice(at + 2), external: true };
  return { name: from, external: COMPANY.test(from), company: COMPANY.test(from) ? from : undefined };
}

/** The messages of an email material, newest first (a thread is written
 * oldest first; an inbox newest first), each with its body: the section
 * headed with its subject, else, in a thread, the section in the same
 * place, else the preview. */
export function mailOf(doc: AttachedDocument): Mail[] {
  const emails = doc.emails ?? [{ from: doc.title.replace(/^Email from /i, ""), subject: doc.sections[0]?.heading.replace(SUBJECT, "") ?? doc.title, time: doc.kind.split(",").pop()?.trim() ?? "", preview: doc.sections[0]?.paragraphs[0]?.text ?? "" }];
  const subjectSecs = doc.sections.filter((s) => SUBJECT.test(s.heading));
  const thread = /\bthread\b/i.test(doc.kind) && subjectSecs.length === emails.length;
  const mails = emails.map((e, i): Mail => {
    const exact = subjectSecs.find((s) => s.heading.replace(SUBJECT, "").trim() === e.subject.trim());
    const sec = exact ?? (thread ? subjectSecs[i] : undefined);
    const body = sec ? sec.paragraphs.map((p) => p.text) : [e.preview];
    const who = senderOf(e.from);
    return { id: `m${i}`, from: who.name, external: who.external, company: who.company, subject: e.subject, time: e.time, body };
  });
  return thread ? mails.reverse() : mails;
}

/** What an email material says that is not an email ("What you know"):
 * the learner's own knowledge, for the coach, never for Outlook. */
export function notesOf(doc: AttachedDocument): { heading: string; text: string }[] {
  if (!doc.emails?.length) return [];
  return doc.sections.filter((s) => !SUBJECT.test(s.heading)).map((s) => ({ heading: s.heading, text: s.paragraphs.map((p) => p.text).join(" ") }));
}

/* ---------- Teams recap ---------- */

/** "Meeting recap, Tuesday, 14 minutes" -> 14. */
export function minutesOf(kind: string): number {
  const m = kind.match(/(\d+)\s*minutes?/i);
  return m ? Number(m[1]) : 20;
}

/** A time into the meeting as Teams prints it ("0:41", "13:05"). */
export function atClock(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

/** The transcript with times spread over the meeting's length. GUESS: the
 * manifests give no times. */
export function transcriptOf(doc: AttachedDocument): { id: string; speaker: string; at: string; text: string }[] {
  const lines = doc.transcript ?? doc.sections.flatMap((s) => s.paragraphs.map((p) => ({ who: s.heading, line: p.text })));
  const total = minutesOf(doc.kind) * 60;
  const step = lines.length ? (total - 40) / lines.length : 0;
  return lines.map((l, i) => ({ id: `t${i}`, speaker: l.who, at: atClock(4 + i * step), text: l.line }));
}

/* ---------- the loop's own words (live player, unchanged) ---------- */

/** ClearedPlayer.tsx line 1611. */
export function scoredOn(requires: RubricElement[]): string {
  return `Scored on: ${requires.map((k) => (k === "scope" ? "one thing at a time" : k)).join(", ")}.`;
}

/** ClearedPlayer.tsx line 1590. */
export function introLine(sends: number, toolLabel: string, followUp: boolean, plain = false): string {
  /* Library modules (101 and up) say it without the word "rubric". */
  if (plain) return `${sends} send${sends === 1 ? "" : "s"}. You see what worked as soon as you send; ${toolLabel} answers after that. ${followUp ? "The conversation is kept between sends, so reply to what it gave you." : "Each send starts a fresh chat."}`;
  return `${sends} send${sends === 1 ? "" : "s"}. Each one is scored on the rubric the moment you send it; ${toolLabel} answers after the score. ${followUp ? "The conversation is kept between sends, so reply to what it gave you." : "Each send starts a fresh chat."}`;
}

/** ClearedPlayer.tsx line 1632: what the coach's Next says after a send.
 * `more`: another practice follows in the same module, so the last Next
 * goes there ("Continue"), not to Prove. */
export function nextLabel(turn: number, turns: number, playbook: boolean, more = false): string {
  return turn < turns - 1 ? "Next send" : playbook ? "Save to my playbook" : more ? "Continue" : "Continue to Prove";
}

/** ClearedPlayer.tsx line 1639: the best-scoring send, ties to the first. */
export function bestIndex(grades: Pick<FluentGrade, "score">[]): number {
  return grades.reduce((best, g, i) => (best < 0 || g.score > grades[best].score ? i : best), -1);
}

export function elementLabel(k: RubricElement): string {
  return RUBRIC_LABEL[k];
}

/** A fresh-chat practice whose surface has a real New chat: the next send
 * waits until the learner has pressed it (rollout design, M2). */
export function waitsForNewChat(p: { followUp: boolean; turn: number; sent: number; chatLength: number; hasNewChat: boolean }): boolean {
  return !p.followUp && p.hasNewChat && p.turn > 0 && p.sent === p.turn && p.chatLength > 0;
}

/** UAT 12-14 point 23: the line that says a fresh chat is needed first,
 * with the control's real label where the learner is. In Edge each tool's
 * sidebar has it at the top left (Claude's reads "New", the others "New
 * chat"); inside Word or Excel it is Copilot's own pane. */
export function newChatLine(tool: Tool, inApp: boolean): string {
  if (inApp) return "Start a new chat first: click New chat (the pencil at the top of the Copilot pane).";
  if (tool === "claude") return "Start a new chat first: click New (the + at the top left).";
  if (tool === "copilot") return "Start a new chat first: click New chat (the + at the top left).";
  return "Start a new chat first: click New chat (the pencil at the top left).";
}

/** The Do-this checklist for a turn: the turn's own steps, after the
 * new-chat step when that send must go in a fresh chat on a surface with a
 * real New chat (the player starts the fresh chat itself elsewhere).
 * Null when the turn has nothing to tick, show or hint. */
export function turnGuide(
  t: Pick<LoopTurn, "steps" | "shape" | "hint">,
  p: { id: string; turn: number; followUp: boolean; hasNewChat: boolean; tool: Tool; inApp: boolean; fill: (s: string) => string },
): { id: string; steps: string[]; shape?: string; hint?: string } | null {
  const fresh = !p.followUp && p.hasNewChat && p.turn > 0;
  const steps = [...(fresh ? [newChatLine(p.tool, p.inApp)] : []), ...(t.steps ?? []).map(p.fill)];
  if (!steps.length && !t.shape && !t.hint) return null;
  return { id: p.id, steps, shape: t.shape ? p.fill(t.shape) : undefined, hint: t.hint ? p.fill(t.hint) : undefined };
}

/* ---------- replies as a draft ---------- */

/** A reply as the paragraphs of an email draft (Outlook's Draft with
 * Copilot writes plain text): bold marks dropped, list lines kept. */
export function draftParagraphs(text: string): string[] {
  return text
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean);
}

/** Outlook's refine choices, as the words they put to Copilot: the
 * menu's own labels. */
export function adjustText(a: { kind: "shorter" } | { kind: "longer" } | { kind: "tone"; tone: string } | { kind: "custom"; text: string }): string {
  if (a.kind === "shorter") return "Make it shorter";
  if (a.kind === "longer") return "Make it longer";
  if (a.kind === "tone") return a.tone === "poem" ? "Make it a poem" : a.tone.charAt(0).toUpperCase() + a.tone.slice(1);
  return a.text;
}

/* ---------- people and dates ---------- */

export function domainOf(firmName: string): string {
  const base = firmName.replace(/\b(LLP|LTD|LIMITED|PLC|LLC|INC)\b[.]?/gi, "").toLowerCase().replace(/[^a-z0-9]/g, "");
  return `${base || "firm"}.example`;
}

/** first.last@domain; a company's domain from its name. GUESS: every address. */
export function addressOf(name: string, domain: string): string {
  const local = name.toLowerCase().replace(/[^a-z\s]/g, "").trim().split(/\s+/).filter(Boolean).join(".");
  return `${local || "info"}@${domain}`;
}

export function companyDomain(company: string): string {
  return `${company.toLowerCase().replace(/\b(ltd|limited|llp|plc)\b/g, "").replace(/[^a-z0-9]/g, "") || "mail"}.example`;
}

/** dd/mm/yyyy, as English (United Kingdom) Windows writes it. */
export function ukDate(d: Date): string {
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
}

const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

/** The last date on or before `today` that falls on the weekday a
 * material names ("Meeting recap, Tuesday, 14 minutes"); today if none. */
export function dayOf(kind: string, today: Date): Date {
  const i = DAYS.findIndex((d) => new RegExp(`\\b${d}\\b`, "i").test(kind));
  if (i === -1) return today;
  const d = new Date(today);
  d.setDate(d.getDate() - ((d.getDay() - i + 7) % 7));
  return d;
}

/** The send the composer is on (-1: none). `step` is -1 on the brief,
 * then the turn on screen. The brief opens send 1; an unsent turn is
 * itself; a sent turn whose send is the latest opens the next, if any. */
export function sendTurnOf(step: number, turns: number, sent: number): number {
  if (step === -1) return sent === 0 ? 0 : -1;
  if (step < 0 || step >= turns) return -1;
  if (sent === step) return step;
  if (sent === step + 1 && sent < turns) return sent;
  return -1;
}

/** Where a scroll area should scroll to so an item inside it is in view,
 * moving as little as it can (the browser's "nearest"), with a little
 * room round it. `top` is the item's offset from the top of the scroll
 * area's content. Unchanged when the item is already in view. */
export function nearestScrollTop(p: { scrollTop: number; height: number; top: number; size: number }, pad = 12): number {
  const from = p.top - pad;
  const to = p.top + p.size + pad;
  if (from >= p.scrollTop && to <= p.scrollTop + p.height) return p.scrollTop;
  if (from < p.scrollTop || p.size + 2 * pad > p.height) return Math.max(0, from);
  return to - p.height;
}

/** The lead on a practice's playbook page, the same in both editions: no
 * admin view shows playbook entries. */
export const PLAYBOOK_LEAD = "Your best-scoring prompt from this practice, with one line on when to use it and the check that goes with it. Edit anything, then save it to your playbook. It is yours: your company's admin does not see it.";

/** Under the save button on own work: the placeholder goes in place of
 * the detail, never round it. */
export const OWN_WORK_SAVE_NOTE = "Leave out real details: write what each one is in square brackets, like [client name], then save.";

/** The account line under a practice's brief. A practice with the bracket
 * check is the learner's own work, typed into this practice rather than
 * their company's account, so it asks for a placeholder in place of each
 * real detail instead of saying work details can go in. */
export function accountLine(toolName: string, bracketCheck: boolean | undefined): string {
  if (bracketCheck) return "This practice is not your company's account, so leave out real names, figures and clients. Write what each one is in square brackets, like [client name]. On the day, you fill them in on the account your company gave you.";
  return `You are in ${toolName} on the account your company gave you, so work details can go in. Health, pay, bank details and client secrets wait for a yes from your company.`;
}
