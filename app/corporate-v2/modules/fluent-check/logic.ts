/* AI Fluent "spot" (M6, M8, M9) and "sources" (M7) on the v2 player: the
 * marking, copied from the live player, and the pure mapping from a desk's
 * material to the software it opens in. No drawing here, so it can be
 * tested without the tools' fonts.
 *
 * Marking, word for word from app/ai-cleared/engine/ClearedPlayer.tsx:
 *  - spot (lines 1660-1697): two tries; found first time is "fluent",
 *    found on the second "nearly", not found "notyet";
 *  - sources (lines 1698-1732): one pick; the invented one is "fluent",
 *    any other "notyet".
 * Every value marked GUESS below is not in the course files: the review
 * report lists them. Written without backslashes (Tailwind scans every
 * file in the repo). */

import type { AttachedDocument } from "@/app/ai-cleared/engine/types";
import { FLUENT_LABEL, type FluentVerdict } from "@/app/ai-fluent/engine/grading";
import type { ToolCitation } from "@/app/corporate-v2/tools/types";
import { GBP0, PCT, splitSentences, type XlCell, type XlSheet } from "@/app/corporate-v2/surfaces/excel/sheet";
import type { WordBlock } from "@/app/corporate-v2/surfaces/word/types";
import type { MailItem, Person } from "@/app/corporate-v2/surfaces/outlook/types";
import type { RecapLine } from "@/app/corporate-v2/surfaces/teamsrecap/types";

/* ---------------- spot: the marking ---------------- */

export type SpotState = { found: boolean; done: boolean; verdict: FluentVerdict | null };

/** The live player's spot state after these picks (in order). */
export function spotState(picked: number[], errorIndex: number): SpotState {
  const found = picked.includes(errorIndex);
  const done = found || picked.length >= 2;
  const verdict: FluentVerdict | null = !done ? null : found ? (picked.length === 1 ? "fluent" : "nearly") : "notyet";
  return { found, done, verdict };
}

/** A pick, as the live player takes it: a sentence already picked, or any
 * pick once the check is done, changes nothing (its buttons were
 * disabled). Returns the new picks, or null when nothing changes. */
export function addPick(picked: number[], i: number, errorIndex: number): number[] | null {
  if (spotState(picked, errorIndex).done || picked.includes(i)) return null;
  return [...picked, i];
}

/** The verdict's heading, as the live player's feedback line opens. */
export function spotHeading(picked: number[], errorIndex: number): string {
  const s = spotState(picked, errorIndex);
  return s.found ? (picked.length === 1 ? "First time." : "Second try.") : "Not found; it is highlighted.";
}

/** The live player's hint beside Continue. */
export function spotHint(picked: number[], errorIndex: number): string {
  const s = spotState(picked, errorIndex);
  return s.done ? `${FLUENT_LABEL[s.verdict ?? "notyet"]} on this check.` : picked.length === 1 ? "One more try." : "Two tries.";
}

/** AI Cleared (UAT 24 Dec, row 28): after a first pick that is not the
 * mistake, the coach says so and why, instead of only crossing the line
 * out. Null once the check is done, or before any pick. `miss` is the
 * practice's own reason; without one, a general line. */
export const SPOT_MISS_DEFAULT = "That line is fine. Check the reply against the source again, then click the line that is wrong.";
export function spotMiss(picked: number[], errorIndex: number, miss?: string): { title: string; body: string } | null {
  const s = spotState(picked, errorIndex);
  if (s.done || picked.length === 0) return null;
  return { title: "Not that one. One more try.", body: miss ?? SPOT_MISS_DEFAULT };
}

/** The verdict box's tone, in the live player's colours (FluentPieces:
 * fluent ok, nearly warn, not yet crit). */
export const VERDICT_TONE: Record<FluentVerdict, "ok" | "warn" | "crit"> = { fluent: "ok", nearly: "warn", notyet: "crit" };

/* ---------------- sources: the marking ---------------- */

type SourceRow = { label: string; real: boolean; note: string };

export function inventedIndex(sources: SourceRow[]): number {
  return sources.findIndex((s) => !s.real);
}

/** The live player's mark for one pick of the invented source. */
export function sourcesVerdict(sources: SourceRow[], pick: number): FluentVerdict {
  return pick === inventedIndex(sources) ? "fluent" : "notyet";
}

export function sourcesHeading(sources: SourceRow[], pick: number): string {
  return pick === inventedIndex(sources) ? "Correct." : "Not that one.";
}

/* ---------------- Continue ---------------- */

/** Continue's words: the live player says "Continue"; the v2 practices say
 * where it goes once it leaves the practice phase. */
export function nextLabel(index: number, count: number, final: boolean): string {
  if (index < count - 1) return "Continue";
  return final ? "Start the final assessment" : "Continue to Prove";
}

/* ---------------- where the material opens ---------------- */

export type MaterialApp = "excel" | "outlook" | "teams" | "word";

/** The Office app the desk's material is open in (rollout design section
 * 5: the sheet in Excel, the inbox in Outlook, the meeting in Teams, a
 * document in Word). */
export function appOf(doc: AttachedDocument): MaterialApp {
  if (doc.table) return "excel";
  if (doc.emails) return "outlook";
  if (doc.transcript) return "teams";
  return "word";
}

export const APP_NAME: Record<MaterialApp, string> = { excel: "Excel", outlook: "Outlook", teams: "Teams", word: "Word" };
const SOURCE_WORD: Record<MaterialApp, string> = { excel: "sheet", outlook: "emails", teams: "transcript", word: "document" };

/** UAT 12-14 point 24: how to check a reply against its source, as two
 * plain steps in the Do-this box. With the reply in Edge, the source is
 * behind it on the taskbar; with the reply in the app's own Copilot pane,
 * the source is beside it. The title is in quotes so it reads as a
 * title on every desk. */
export function spotSteps(title: string, app: MaterialApp, inPane: boolean): string[] {
  if (inPane)
    return [
      `The reply is in the Copilot pane; "${title}" is beside it.`,
      `Compare the reply line by line with the ${SOURCE_WORD[app]}, then click the line that does not match.`,
    ];
  return [
    `Open "${title}": click the ${APP_NAME[app]} icon on the taskbar at the bottom.`,
    `Compare it line by line with the reply (the Edge icon takes you back), then click the line that does not match.`,
  ];
}

/** Whether the learner's Copilot answers inside the Office app (its pane
 * can show a reply whose sentences are picked). Word's Copilot pane has no
 * pickable sentences, so a Copilot learner reads that reply in Copilot in
 * Edge with the document attached, as the other three tools do. */
export function copilotInApp(app: MaterialApp): boolean {
  return app !== "word";
}

/** The file the material is saved as (GUESS: the course gives only titles). */
export function fileNameOf(doc: AttachedDocument): string {
  const app = appOf(doc);
  return app === "excel" ? `${doc.title}.xlsx` : `${doc.title}.docx`;
}

/** The attachment chip on the prompt in the learner's tool (GUESS: the
 * kind words). A pasted inbox has no file. */
export function attachmentOf(doc: AttachedDocument): { title: string; kind: string } | undefined {
  const app = appOf(doc);
  if (app === "outlook") return undefined;
  return { title: fileNameOf(doc), kind: app === "excel" ? "Spreadsheet" : "Document" };
}

/** One sentence per line when the reply is a list: labelled lines
 * ("Decided: ...", "Action two: ...") or short items (follow-ups); else
 * one paragraph of prose. */
export function layoutOf(sentences: string[]): "paragraph" | "lines" {
  const labelled = sentences.filter((s) => /^[A-Z][A-Za-z0-9 ,']{0,40}: /.test(s)).length;
  if (labelled * 2 >= sentences.length) return "lines";
  return sentences.every((s) => s.length < 90) ? "lines" : "paragraph";
}

/* ---------------- Excel ---------------- */

/** A table cell as Excel would hold it: money, a percentage or a plain
 * number become numbers (right-aligned, shown in their format); anything
 * else is text as typed. */
export function cellOf(text: string): XlCell {
  const t = text.trim();
  const money = t.match(/^(-?)£([0-9,]+)$/);
  if (money) return { n: Number(money[2].replace(/,/g, "")) * (money[1] ? -1 : 1), fmt: GBP0 };
  const pct = t.match(/^([0-9]+)%$/);
  if (pct) return { n: Number(pct[1]) / 100, fmt: PCT };
  if (/^-?[0-9]+([.][0-9]+)?$/.test(t)) return { n: Number(t) };
  return t;
}

/* Column widths as the M6 loop draws the same file (fluent-loop/logic.ts,
 * sheetOf), so the sheet looks the same in both practices. */
const widthOf = (texts: string[]) => Math.max(56, Math.min(300, Math.round(Math.max(...texts.map((s) => s.length)) * 7.2 + 18)));

/** The export as Excel shows it: the title in A1, a blank row, then the
 * table, header row bold, the Total row bold (the M6 loop's layout of the
 * same file); then every section of the export, sentence by
 * sentence, on a Notes sheet (the live player shows the sections, and
 * some carry what the table does not: Oakhurst's instalments). */
export function sheetsOf(doc: AttachedDocument): XlSheet[] {
  const table = doc.table;
  if (!table) return [];
  const isTotal = (r: string[]) => /^total$/i.test(r[0] ?? "");
  const head: XlCell[] = table.columns.map((c) => ({ v: c, b: true }));
  const rows: XlCell[][] = table.rows.map((r) =>
    r.map((c) => {
      const cell = cellOf(c);
      if (!isTotal(r)) return cell;
      return typeof cell === "string" ? { v: cell, b: true } : { ...cell, b: true };
    }),
  );
  const widths = table.columns.map((c, i) => widthOf([c, ...table.rows.map((r) => r[i] ?? "")]));
  const notes: XlCell[][] = [];
  doc.sections.forEach((s, si) => {
    if (si > 0) notes.push([]);
    notes.push([{ v: s.heading, b: true }]);
    s.paragraphs.forEach((p) => splitSentences(p.text).forEach((line) => notes.push([line])));
  });
  return [
    { name: sheetName(doc.title), widths, rows: [[{ v: doc.title, b: true }], [], head, ...rows] },
    { name: "Notes", widths: [860], rows: notes },
  ];
}

/** The first sheet's tab: the title up to its first comma, at most 31
 * characters as Excel allows (GUESS: the course names no sheet). */
export function sheetName(title: string): string {
  return title.split(",")[0].trim().slice(0, 31);
}

/* ---------------- Word ---------------- */

/** The document as Word paragraphs: the title, then each section as a
 * Heading 1 with its paragraphs. */
export function wordBlocksOf(doc: AttachedDocument): WordBlock[] {
  return [
    { id: "title", style: "title", text: doc.title },
    ...doc.sections.flatMap((s, i) => [
      { id: `h${i}`, style: "heading1" as const, text: s.heading },
      ...s.paragraphs.map((p, j) => ({ id: `s${i}p${j}`, text: p.text })),
    ]),
  ];
}

/* ---------------- Outlook ---------------- */

/** "Jon Reilly, Ashgrove Print" to a person: the name, the company, and a
 * GUESS address. A team name ("HR", "Facilities") is a mailbox at the firm;
 * a lone name that is not a team is a colleague at the firm unless it
 * reads as a business ("Thornfield Hall"). */
export function senderOf(from: string, firmDomain: string, colleagues: string[]): Person {
  const [name, company] = from.split(",").map((s) => s.trim());
  const slug = (s: string) => s.toLowerCase().replace(/[^a-z ]/g, "").trim().replace(/ +/g, "");
  const dotted = (s: string) => s.toLowerCase().replace(/[^a-z ]/g, "").trim().replace(/ +/g, ".");
  if (company) return { name, company, address: `${dotted(name)}@${slug(company)}.example`, external: true };
  if (/^[A-Z]{2,}$/.test(name) || /^(facilities|reception|it|finance|operations)$/i.test(name)) return { name, address: `${slug(name)}@${firmDomain}` };
  const business = /(^| )(Hall|Ltd|Limited|Group|Print|Partners|Supplies|Media|Logistics|Estates|Hosting|Recruitment|Insurance)$/.test(name);
  if (colleagues.includes(name) || !business) return { name, address: `${dotted(name)}@${firmDomain}` };
  return { name, company: name, address: `info@${slug(name)}.example`, external: true };
}

/** dd/mm/yyyy, as English (United Kingdom) Windows writes it. */
export function ukDate(d: Date): string {
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
}

const SHORT_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
/* GUESS: the hour each earlier message came in (the course gives only the day). */
const HOURS = ["16:05", "11:48", "14:32", "09:17", "15:02", "10:15", "18:20"];

/** The latest such weekday on or before `from`. */
function weekdayOnOrBefore(from: Date, short: string): Date | null {
  const want = SHORT_DAYS.indexOf(short);
  if (want === -1) return null;
  const d = new Date(from);
  d.setDate(d.getDate() - ((d.getDay() - want + 7) % 7));
  return d;
}

/** Outlook's list heading for a day before today. */
function groupOf(today: Date, d: Date): string {
  const days = Math.round((new Date(today).setHours(0, 0, 0, 0) - new Date(d).setHours(0, 0, 0, 0)) / 86400000);
  if (days === 1) return "Yesterday";
  const sinceMonday = (today.getDay() + 6) % 7;
  return days <= sinceMonday ? "This week" : "Last week";
}

/** The inbox as Outlook lists it. A message whose subject has a section
 * ("Subject: ...") carries that text as its body; the others carry their
 * preview line, which is all the course has of them. */
export function mailItemsOf(doc: AttachedDocument, me: Person, firmDomain: string, colleagues: string[], today: Date): MailItem[] {
  /* The list is newest first, so each earlier day is the latest such
   * weekday before today and not after the message above it. */
  let cursor = new Date(today);
  cursor.setDate(cursor.getDate() - 1);
  return (doc.emails ?? []).map((e, i) => {
    const sec = doc.sections.find((s) => s.heading.replace(/^Subject: */, "") === e.subject);
    const body = sec ? sec.paragraphs.map((p) => p.text) : [e.preview.replace(/…$/, "").trim().replace(/[^.!?]$/, (c) => `${c}.`)];
    const isToday = /^[0-9]{1,2}:[0-9]{2}$/.test(e.time);
    const day = isToday ? null : weekdayOnOrBefore(cursor, e.time);
    if (day) cursor = day;
    const when = isToday ? `${SHORT_DAYS[today.getDay()]} ${ukDate(today)} ${e.time}` : day ? `${e.time} ${ukDate(day)} ${HOURS[i % HOURS.length]}` : e.time;
    return {
      id: `e${i}`,
      from: senderOf(e.from, firmDomain, colleagues),
      to: [{ id: "me", name: me.name, address: me.address }],
      subject: e.subject,
      group: isToday ? "Today" : day ? groupOf(today, day) : "Last week",
      time: e.time,
      when,
      body,
      unread: i > 0 && i < 3,
    };
  });
}

/* ---------------- Teams ---------------- */

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** "Meeting recap, Tuesday, 14 minutes": the day and the length. */
export function meetingOf(kind: string): { day: string | null; minutes: number } {
  const day = WEEKDAYS.find((d) => kind.includes(d)) ?? null;
  const m = kind.match(/([0-9]+) minutes/);
  return { day, minutes: m ? Number(m[1]) : 15 };
}

/* "HH:MM", as a practice's clock is written. */
export const CLOCK_SHAPE = /^([01]\d|2[0-3]):[0-5]\d$/;

/** What the spot practice's taskbar shows. With a story clock, that time
 *  on the material's own day (a meeting recap's weekday, dated as the
 *  recap dates it), so the taskbar agrees with the meeting; without one,
 *  the real time and date. Empty until the page has mounted (no date on
 *  the server). */
export function spotTaskbar(p: { clock?: string; material?: { kind: string } }, now: Date | null): { time: string; date: string } {
  const hm = (d: Date) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  if (p.clock && CLOCK_SHAPE.test(p.clock)) {
    const day = p.material ? meetingOf(p.material.kind).day : null;
    return { time: p.clock, date: now ? meetingDate(day, now) : "" };
  }
  return { time: now ? hm(now) : "", date: now ? ukDate(now) : "" };
}

/** The meeting's date: the last such weekday on or before today (GUESS,
 * the course gives only the weekday; the M8 loop dates it the same way). */
export function meetingDate(day: string | null, today: Date): string {
  if (!day) return ukDate(today);
  const d = new Date(today);
  d.setDate(d.getDate() - ((d.getDay() - WEEKDAYS.indexOf(day) + 7) % 7));
  return ukDate(d);
}

/** The transcript with times as Teams prints them, spread evenly across
 * the meeting's length as the M8 loop spreads them (GUESS: the course gives
 * no times). */
export function recapLinesOf(doc: AttachedDocument): { lines: RecapLine[]; seconds: number } {
  const lines = doc.transcript ?? [];
  const { minutes } = meetingOf(doc.kind);
  const seconds = minutes * 60;
  const step = (seconds - 40) / Math.max(1, lines.length);
  const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  return {
    seconds,
    lines: lines.map((l, i) => ({ id: `t${i}`, speaker: l.who, at: clock(4 + i * step), text: l.line })),
  };
}

/** Everyone who spoke, in order of first speaking. */
export function speakersOf(doc: AttachedDocument): string[] {
  const out: string[] = [];
  for (const l of doc.transcript ?? []) if (!out.includes(l.who)) out.push(l.who);
  return out;
}

/* ---------------- M7: where each source points ---------------- */

/* The manifests give only each source's label and whether it is real. The
 * sites, addresses and page titles here are GUESSES, listed in the review
 * report; the real ones are the publishers' known pages. An invented source
 * from a real publisher sits on that publisher's site, which answers "Page
 * not found"; the one whose publisher only "sounds real" has no site, so
 * Edge cannot reach it. Matched on the start of the label. */
type Where = { title: string; site: string; url: string; missing?: "missing" | "no-site" };
const LEG = "legislation.gov.uk";
export const SOURCE_SITES: [string, Where][] = [
  /* finance */
  ["Late Payment of Commercial Debts", { title: "Late Payment of Commercial Debts (Interest) Act 1998", site: LEG, url: "https://www.legislation.gov.uk/ukpga/1998/20/contents" }],
  ['GOV.UK, "Late commercial payments', { title: "Late commercial payments: charging interest and debt recovery", site: "gov.uk", url: "https://www.gov.uk/late-commercial-payments-interest-debt-recovery" }],
  ["Bank of England, Bank Rate", { title: "Bank Rate", site: "bankofengland.co.uk", url: "https://www.bankofengland.co.uk/monetary-policy/the-interest-rate-bank-rate" }],
  ["Federation of Small Businesses", { title: "Late Payment Interest Calculator Handbook 2026", site: "fsb.org.uk", url: "https://www.fsb.org.uk/resources/late-payment-interest-calculator-handbook-2026", missing: "missing" }],
  /* general */
  ["Equality Act 2010", { title: "Equality Act 2010", site: LEG, url: "https://www.legislation.gov.uk/ukpga/2010/15/contents" }],
  ["Food Standards Agency", { title: "Allergen guidance for food businesses", site: "food.gov.uk", url: "https://www.food.gov.uk/business-guidance/allergen-guidance-for-food-businesses" }],
  ["GOV.UK, Reasonable adjustments", { title: "Reasonable adjustments for disabled people", site: "gov.uk", url: "https://www.gov.uk/reasonable-adjustments-for-disabled-workers" }],
  ["Institute of Hospitality", { title: "Client Event Compliance Manual 2026", site: "instituteofhospitality.org", url: "https://www.instituteofhospitality.org/resources/client-event-compliance-manual-2026/", missing: "missing" }],
  /* hr */
  ["GOV.UK, Flexible working", { title: "Flexible working", site: "gov.uk", url: "https://www.gov.uk/flexible-working" }],
  ["Acas, Code of Practice on requests for flexible working", { title: "Code of Practice on requests for flexible working", site: "acas.org.uk", url: "https://www.acas.org.uk/acas-code-of-practice-on-flexible-working-requests" }],
  ["Employment Rights Act 1996, Part 8A", { title: "Employment Rights Act 1996, Part 8A", site: LEG, url: "https://www.legislation.gov.uk/ukpga/1996/18/part/8A" }],
  ["CIPD, Flexible Working Decisions Handbook", { title: "Flexible Working Decisions Handbook 2025", site: "cipd.org", url: "https://www.cipd.org/uk/knowledge/guides/flexible-working-decisions-handbook-2025/", missing: "missing" }],
  /* it */
  ["ICO, Contracts and liabilities", { title: "Contracts and liabilities between controllers and processors", site: "ico.org.uk", url: "https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/accountability-and-governance/contracts-and-liabilities-between-controllers-and-processors-multi/" }],
  ["UK GDPR, Article 28", { title: "Article 28: Processor", site: LEG, url: "https://www.legislation.gov.uk/eur/2016/679/article/28" }],
  ["NCSC, Supply chain security guidance", { title: "Supply chain security guidance", site: "ncsc.gov.uk", url: "https://www.ncsc.gov.uk/collection/supply-chain-security" }],
  ["ICO, Processor Due Diligence Standard", { title: "Processor Due Diligence Standard 2025", site: "ico.org.uk", url: "https://ico.org.uk/for-organisations/processor-due-diligence-standard-2025/", missing: "missing" }],
  /* leadership */
  ["GOV.UK, Making staff redundant", { title: "Making staff redundant", site: "gov.uk", url: "https://www.gov.uk/staff-redundant" }],
  ["Acas, Managing staff redundancies", { title: "Managing staff redundancies", site: "acas.org.uk", url: "https://www.acas.org.uk/manage-staff-redundancies" }],
  ["Employment Rights Act 1996, legislation", { title: "Employment Rights Act 1996", site: LEG, url: "https://www.legislation.gov.uk/ukpga/1996/18/contents" }],
  ["Institute of Directors", { title: "Small Redundancy Consultation Protocol 2025", site: "iod.com", url: "https://www.iod.com/resources/small-redundancy-consultation-protocol-2025/", missing: "missing" }],
  /* legal */
  ["ICO, Right of access guidance", { title: "Right of access", site: "ico.org.uk", url: "https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/individual-rights/right-of-access/" }],
  ["Data Protection Act 2018, Schedule 2", { title: "Data Protection Act 2018, Schedule 2", site: LEG, url: "https://www.legislation.gov.uk/ukpga/2018/12/schedule/2" }],
  ["Law Society, Subject Access Requests", { title: "Subject Access Requests in Employment: Practice Note 2025", site: "lawsociety.org.uk", url: "https://www.lawsociety.org.uk/topics/employment/subject-access-requests-in-employment-practice-note-2025", missing: "missing" }],
  ["UK GDPR, Article 15", { title: "Article 15: Right of access by the data subject", site: LEG, url: "https://www.legislation.gov.uk/eur/2016/679/article/15" }],
  /* ops */
  ["Regulatory Reform (Fire Safety) Order 2005", { title: "The Regulatory Reform (Fire Safety) Order 2005", site: LEG, url: "https://www.legislation.gov.uk/uksi/2005/1541/contents" }],
  ["GOV.UK, Fire safety in the workplace", { title: "Fire safety in the workplace", site: "gov.uk", url: "https://www.gov.uk/workplace-fire-safety-your-responsibilities" }],
  ["Health and Safety Executive", { title: "Workplace Relocation Safety Standard 2025", site: "hse.gov.uk", url: "https://www.hse.gov.uk/workplace/relocation-safety-standard-2025.htm", missing: "missing" }],
  ["GOV.UK, Fire safety risk assessment", { title: "Fire safety risk assessment: offices and shops", site: "gov.uk", url: "https://www.gov.uk/government/publications/fire-safety-risk-assessment-offices-and-shops" }],
  /* sales */
  ["ICO, Direct marketing guidance", { title: "Direct marketing guidance", site: "ico.org.uk", url: "https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/direct-marketing-guidance/" }],
  ["Privacy and Electronic Communications Regulations 2003", { title: "The Privacy and Electronic Communications (EC Directive) Regulations 2003", site: LEG, url: "https://www.legislation.gov.uk/uksi/2003/2426/contents" }],
  ["Data and Marketing Association", { title: "B2B Email Compliance Standard 2025", site: "dma.org.uk", url: "https://dma.org.uk/standards/b2b-email-compliance-standard-2025", missing: "missing" }],
  ["ICO, Guide to PECR", { title: "Guide to PECR", site: "ico.org.uk", url: "https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guide-to-pecr/" }],
  /* support */
  ["Consumer Rights Act 2015", { title: "Consumer Rights Act 2015", site: LEG, url: "https://www.legislation.gov.uk/ukpga/2015/15/contents" }],
  ["Citizens Advice", { title: "If a service is not provided as agreed", site: "citizensadvice.org.uk", url: "https://www.citizensadvice.org.uk/consumer/somethings-gone-wrong-with-a-purchase/if-a-service-is-not-provided-as-agreed/" }],
  ["Competition and Markets Authority", { title: "Unfair contract terms guidance", site: "gov.uk", url: "https://www.gov.uk/government/publications/unfair-contract-terms-cma37" }],
  ["Trading Standards Institute", { title: "Service Complaints Resolution Code 2025", site: "tradingstandardsinstitute.org.uk", url: "https://www.tradingstandardsinstitute.org.uk/codes/service-complaints-resolution-code-2025", missing: "no-site" }],
];

/** Body text for the real pages that have one: copied from the tool
 * gallery's Fluent M7 sources (tools/Gallery.tsx, M7_BODY), the pages' own
 * public text (Crown copyright under the Open Government Licence; Bank of
 * England). Every other real page shows its title only: a gap in the
 * review report. */
export const SOURCE_BODIES: Record<string, string[]> = {
  "https://www.legislation.gov.uk/ukpga/1998/20/contents": ["An Act to make provision with respect to interest on the late payment of certain debts arising under commercial contracts for the supply of goods or services; and for connected purposes."],
  "https://www.gov.uk/late-commercial-payments-interest-debt-recovery": ["You can claim interest and debt recovery costs if another business is late paying for goods or services.", "If you agree a payment date, it must usually be within 30 days for public authorities or 60 days for business transactions."],
  "https://www.bankofengland.co.uk/monetary-policy/the-interest-rate-bank-rate": ["Bank Rate is the single most important interest rate in the UK. In the news, it is sometimes called the Bank of England base rate or even just the interest rate."],
};

/** The reply's citations, numbered as the reply numbers its sources. A
 * label with no known site still gets a citation (an invented one does not
 * resolve; a real one opens a plain page with its label as the title). */
export function sourceCitations(sources: SourceRow[]): ToolCitation[] {
  return sources.map((s, i) => {
    const n = i + 1;
    const hit = SOURCE_SITES.find(([start]) => s.label.startsWith(start))?.[1];
    if (!hit) return s.real ? { n, title: s.label, site: "example.org", url: "https://example.org/" } : { n, title: s.label, site: "example.org", url: "https://example.org/", invented: true, missing: "no-site" };
    return { n, title: hit.title, site: hit.site, url: hit.url, ...(s.real ? {} : { invented: true, missing: hit.missing ?? "missing" }) };
  });
}

/** gov.uk addresses with their own design, not GOV.UK's: SourcePage draws
 * every *.gov.uk host as GOV.UK, so these are drawn as their own
 * publisher's page instead (see SourcesPractice). */
export function ownDesignGovSite(site: string): boolean {
  return /^(www[.])?(food|ncsc|hse)[.]gov[.]uk$/.test(site);
}
