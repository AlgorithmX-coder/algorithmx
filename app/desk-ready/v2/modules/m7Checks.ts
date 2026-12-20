/* Module 7 Do-it checks: reading what the numbers mean, in the practice
 * Excel, then sending the answer from the practice Outlook. Pure functions
 * of the events since the step began, the workbook as Excel has it now, the
 * files on disk and the mailbox (xlChecks.ts says how). Never the page.
 *
 * Colour must be a rule on exactly the asked-for cells (never the heading or
 * the total), one colour for one meaning. A chart must be of the right cells
 * (not the whole sheet, not the total), the asked-for kind, with a title
 * that says what and when. An answer must be the figure asked for, from the
 * right week, in words, and the email must carry the saved, up-to-date
 * sheet and say the figure in its first line. */

import { type CheckResult, type StepCtx, fail, pass, pending } from "../shell/sim";
import type { SheetOut, WorkbookOut } from "../win11/excel/workbook";
import { parseRange, rangeText, type Range } from "../win11/excel/addr";
import type { SendPreview } from "../win11/types";
import { andList, asSent, heldSay, lastHeld, of as mailOf, sentReason, type ComposeSpec, type Sent } from "./m1Checks";
import { baseName, cellAt, changedCells, diskBook, evs, of, openBook, sheetOf, strayReason } from "./xlChecks";

const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const same = (a: Range, b: Range) => a.r0 === b.r0 && a.c0 === b.c0 && a.r1 === b.r1 && a.c1 === b.c1;
const colL = (c: number) => String.fromCharCode(65 + c);

/* ── colour that points things out ─────────────────────────────────── */

export interface CfWant {
  path: string;
  sheet: string;
  /** "H2:H13". */
  range: string;
  kind: "gt" | "text";
  /** 500, or "Late". */
  a: number | string;
  /** The look it must have ("Yellow Fill with Dark Yellow Text"), if one is asked for. */
  look?: string;
  /** What the colour means, for messages: "late deliveries". */
  means: string;
  /** What the cells round the range are: the heading row, a total row. */
  head?: number;
  total?: number;
  /** Rules made by an earlier step of the lesson, which stay. */
  keep?: { range: string; kind: string; look: string; means: string }[];
}

type Rule = SheetOut["conditionalFormats"][number];
const KIND: Record<string, string> = { gt: "Greater Than", lt: "Less Than", between: "Between", eq: "Equal To", text: "Text that Contains", duplicate: "Duplicate Values", scale: "a Colour Scale" };

/** Why one rule is not the one asked for, or null when it is. */
export function ruleReason(r: Rule, w: CfWant, others: Rule[]): string | null {
  const want = parseRange(w.range)!;
  const got = parseRange(r.range);
  if (r.kind !== w.kind) return `That rule is ${KIND[r.kind] ?? r.kind}. To colour the ${w.means}, use Highlight Cells Rules, ${KIND[w.kind]}. Undo it with Ctrl+Z (or Conditional Formatting, Clear Rules, Clear Rules from Selected Cells) and make it again.`;
  if (w.kind === "gt" && Number(r.a) !== Number(w.a)) return `The rule colours values greater than ${r.a}. It should be greater than ${w.a}. Press Ctrl+Z and make it again with ${w.a}.`;
  if (w.kind === "text" && String(r.a ?? "").trim().toLowerCase() !== String(w.a).toLowerCase()) return `The rule looks for "${r.a}". The cells say ${w.a}: press Ctrl+Z and make it again with ${w.a}, spelt the same.`;
  if (got && !same(got, want)) {
    if (got.c0 !== want.c0 || got.c1 !== want.c1) {
      if (got.c1 - got.c0 > want.c1 - want.c0) return `The rule covers ${r.range}, more than the one column. Every cell in it over the line lights up, wherever it is. Press Ctrl+Z, select just ${w.range}, and make the rule again.`;
      return `The rule is on ${r.range}, column ${colL(got.c0)}. The ${w.means} are in column ${colL(want.c0)}: press Ctrl+Z, select ${w.range}, and make it again.`;
    }
    if (w.total && got.r1 + 1 >= w.total) return `The rule reaches down to row ${got.r1 + 1}, which takes in the total. A total is always big, so it lights up too, and it is not one of the ${w.means}. Press Ctrl+Z, select ${w.range} (not the total), and make the rule again.`;
    if (got.r0 + 1 <= (w.head ?? 1)) return `The rule starts at row ${got.r0 + 1}, the heading. Start it at row ${want.r0 + 1}, under the heading: press Ctrl+Z, select ${w.range}, and make it again.`;
    if (got.r1 < want.r1 || got.r0 > want.r0) return `The rule covers ${r.range}, so some of the list is left out. Press Ctrl+Z, select all of ${w.range}, and make it again.`;
    return `The rule covers ${r.range}. It should cover ${w.range}.`;
  }
  const clash = others.find((o) => o.look === r.look);
  if (clash) {
    const k = w.keep?.find((x) => x.range === clash.range);
    return `That is the same colour as the rule for the ${k?.means ?? "other cells"}. One colour, one meaning: press Ctrl+Z, make the rule again, and choose ${w.look ?? "a different colour"} in the box on the right.`;
  }
  if (w.look && r.look !== w.look) return `The rule is right, but it uses ${r.look}. Choose ${w.look} in the box on the right, so the two meanings look different.`;
  return null;
}

/** "Colour the cells that are X." Passes once exactly the asked-for rule is there, and nothing else changed. */
export function cfStep(w: CfWant) {
  return (ctx: StepCtx): CheckResult => {
    const book = openBook(ctx, w.path);
    if (!book) return pending();
    const sh = sheetOf(book, w.sheet);
    const rules = sh?.conditionalFormats ?? [];
    const kept = rules.filter((r) => w.keep?.some((k) => k.range === r.range && k.kind === r.kind));
    const mine = rules.filter((r) => !kept.includes(r));
    if (!mine.length) return pending();
    const right = mine.find((r) => ruleReason(r, w, kept) === null);
    if (right && mine.length === 1) return pass();
    if (right) {
      const extra = mine.find((r) => r !== right)!;
      return fail(`The right rule is there, but there is another one too, on ${extra.range}. Two rules on the same cells muddle the colours: select ${extra.range}, then Conditional Formatting, Clear Rules, Clear Rules from Selected Cells.`);
    }
    return fail(ruleReason(mine[mine.length - 1], w, kept)!);
  };
}

/* ── a chart ───────────────────────────────────────────────────────── */

export interface ChartWant {
  path: string;
  sheet: string;
  range: string;
  kind: "column";
  /** The heading of the labels and of the numbers, for messages. */
  labels: string;
  numbers: string;
  total?: number;
}

type ChartOut = SheetOut["charts"][number];
const chartsOf = (book: WorkbookOut | null, sheet: string) => sheetOf(book, sheet)?.charts ?? [];

/** Why a chart is not of the right cells and kind, or null. */
export function chartReason(c: ChartOut, w: ChartWant): string | null {
  const want = parseRange(w.range)!;
  const got = parseRange(c.range)!;
  if (!same(got, want)) {
    const big = (got.r1 - got.r0 + 1) * (got.c1 - got.c0 + 1) > (want.r1 - want.r0 + 1) * (want.c1 - want.c0 + 1) * 2;
    if (big) return `That chart is of ${c.range}, much more than the days and their sales, so it is a muddle of bars nobody can read. Delete it (click its edge and press Delete), select just ${w.range}, and insert it again.`;
    if (got.c0 === want.c0 && got.c1 === want.c1 && w.total && got.r1 + 1 >= w.total) return `That chart takes in the Total row, so one bar towers over the days and squashes them flat. Delete it (click its edge and press Delete), select ${w.range}, without the total, and insert it again.`;
    if (got.c0 > want.c0) return `That chart has no ${w.labels.toLowerCase()} along the bottom, only numbers 1, 2, 3, because column ${colL(want.c0)} was not selected. Delete it, select ${w.range}, the ${w.labels.toLowerCase()} and the ${w.numbers.toLowerCase()}, and insert it again.`;
    return `That chart is of ${c.range}. It should be of ${w.range}: delete it, select ${w.range}, and insert it again.`;
  }
  if (c.kind !== w.kind) return `That is a ${c.kind} chart. A column chart shows the days side by side, easy to compare: on the chart, Chart Design, Change Chart Type, Column. Or delete it and insert a Column chart.`;
  return null;
}

/** "Insert a column chart of RANGE." */
export function chartStep(w: ChartWant) {
  return (ctx: StepCtx): CheckResult => {
    const book = openBook(ctx, w.path);
    if (!book) return pending();
    const charts = chartsOf(book, w.sheet);
    if (!charts.length) return pending();
    if (charts.length > 1) return fail(`There are ${charts.length} charts on the sheet now. One chart, one point: click the extra one's edge and press Delete.`);
    const r = chartReason(charts[0], w);
    return r ? fail(r) : pass();
  };
}

/** "Give it a title that says what it shows, and when." */
export function chartTitleStep(w: ChartWant & { what: RegExp; whatSay: string; when: RegExp; whenSay: string; example: string }) {
  return (ctx: StepCtx): CheckResult => {
    const book = openBook(ctx, w.path);
    if (!book) return pending();
    const charts = chartsOf(book, w.sheet);
    if (!charts.length) return fail("The chart has gone. Press Ctrl+Z to bring it back.");
    const c = charts[0];
    const r = chartReason(c, w);
    if (r) return fail(r);
    const t = c.title.trim();
    const changed = of(ctx, "chartChanged").some((e) => e.what === "title");
    if (!changed) return pending();
    if (!t) return fail(`The chart has no title now. Give it one that says what it shows and when, for example: ${w.example}.`);
    if (/^chart\s*(title|\d+)?$/i.test(t) || /^(data|numbers|sales)$/i.test(t)) return fail(`"${t}" does not tell anyone what the chart shows. Say what and when, for example: ${w.example}.`);
    if (!w.what.test(t)) return fail(`"${t}" does not say what the bars are. ${w.whatSay} For example: ${w.example}.`);
    if (!w.when.test(t)) return fail(`"${t}" does not say which week. ${w.whenSay} For example: ${w.example}.`);
    return pass();
  };
}

/** "Move the chart so it sits in BOX and hides nothing." Sheet pixels. */
export function chartMoveStep(path: string, sheet: string, box: { x0: number; x1: number; y0: number }, hide: { x0: number; y0: number; x1: number; y1: number }[], say: string) {
  return (ctx: StepCtx): CheckResult => {
    const book = openBook(ctx, path);
    if (!book) return pending();
    const c = chartsOf(book, sheet)[0];
    if (!c) return fail("The chart has gone. Press Ctrl+Z to bring it back.");
    const moved = of(ctx, "chartChanged").filter((e) => e.what === "moved" || e.what === "resized");
    if (!moved.length) return pending();
    const over = hide.find((h) => c.x < h.x1 && c.x + c.w > h.x0 && c.y < h.y1 && c.y + c.h > h.y0);
    if (over) return fail(`The chart is on top of some of the numbers now. ${say}`);
    if (c.y < box.y0) return pending(`Lower still: ${say}`);
    if (c.x < box.x0 || c.x > box.x1) return pending(say);
    return pass();
  };
}

/* ── an answer, in words ───────────────────────────────────────────── */

export interface SentenceWant {
  path: string;
  sheet: string;
  addr: string;
  start: WorkbookOut;
  /** What it must say: each a pattern and what is missing ("give last week's total, £1,820.75"). */
  must: { re: RegExp; need: string }[];
  /** Answers that are wrong, with why. */
  wrong?: { re: RegExp; say: string }[];
  /** Cells an earlier step may already have changed. */
  allow?: string[];
  /** A figure given next to WORD must be VALUE (a figure that is another right answer, in `others`, is let be). */
  near?: NearWant;
  example: string;
}

const MONTHS = /^\s*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i;
/** The money figures in a piece of text: dates, day numbers ("27th", "27 November"), counts ("2 orders") and limits ("over £250") are not. */
function figures(seg: string): number[] {
  const out: number[] = [];
  for (const m of seg.matchAll(/£?\s?(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?/g)) {
    const end = m.index + m[0].length;
    const next = seg.slice(end);
    const prev = seg.slice(0, m.index);
    if (/^(st|nd|rd|th)\b/i.test(next) || /^\s*[/-]\s*\d/.test(next) || /\d\s*[/-]\s*$/.test(prev) || /\b(over|under|above|below|than)\s*$/i.test(prev) || MONTHS.test(next) || /^\s*(orders?|deliveries|customers|days?)\b/i.test(next)) continue;
    out.push(Number(m[1].replace(/,/g, "") + (m[2] ?? "")));
  }
  return out;
}

/** The figures said next to WORD: after it, up to the end of that part of
 *  the sentence ("Friday was the best day with £723.68"), or straight before
 *  it ("£723.68 on Friday"). */
export function figuresNear(text: string, word: RegExp): number[] {
  const out: number[] = [];
  for (const m of text.matchAll(new RegExp(word.source, "gi"))) {
    const after = text.slice(m.index + m[0].length).split(/[;!?]|\.(?!\d)|\s(?:and|but)\s/i)[0].slice(0, 60);
    const before = /(£?\s?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?)\s*(?:on|for|,|\(|-|:)?\s*$/i.exec(text.slice(Math.max(0, m.index - 24), m.index));
    out.push(...figures(after), ...(before ? figures(before[1]) : []));
  }
  return out;
}

const near2 = (a: number, b: number) => Math.abs(a - b) < 0.005;

export type NearWant = { word: RegExp; value: number; others?: number[]; say: string };
/** True when a figure said next to the word is neither the right one nor another right answer. */
const wrongNear = (text: string, n: NearWant) => figuresNear(text, n.word).some((v) => !near2(v, n.value) && !(n.others ?? []).some((o) => near2(v, o)));

/** Why a typed answer does not say what it must, or null. */
export function sentenceReason(text: string, w: SentenceWant): string | null {
  const t = text.replace(/\s+/g, " ").trim();
  for (const x of w.wrong ?? []) if (x.re.test(t)) return x.say;
  if (w.near && wrongNear(t, w.near)) return w.near.say;
  const missing = w.must.filter((m) => !m.re.test(t));
  if (!missing.length) return null;
  return `Your answer does not ${andList(missing.map((m) => m.need))}. For example: ${w.example}`;
}

/** "Type the answer in one sentence, in ADDR." */
export function sentenceStep(w: SentenceWant) {
  return (ctx: StepCtx): CheckResult => {
    const book = openBook(ctx, w.path);
    if (!book) return pending();
    const c = cellAt(sheetOf(book, w.sheet), w.addr);
    const stray = changedCells(book, w.start, [`${w.sheet}!${w.addr}`, ...(w.allow ?? [])]);
    const edited = of(ctx, "cellEdited").some((e) => e.addr === w.addr && e.sheet === w.sheet);
    if (stray.length) {
      const s = stray[0];
      const sc = cellAt(sheetOf(book, s.sheet), s.addr);
      if (sc && typeof sc.value === "string" && sc.value.length > 20 && !c?.raw) return fail(`That went in ${s.addr}. The answer goes in ${w.addr}, under "Answer in one line". Press Ctrl+Z, click ${w.addr} and type it there.`);
      return fail(strayReason(book, w.start, stray));
    }
    if (!c || c.raw === "" || !edited) return pending();
    if (c.formula) return fail(`${w.addr} holds a formula. Type the answer in plain words, as you would say it to Daniel. For example: ${w.example}`);
    const r = sentenceReason(String(c.value ?? ""), w);
    return r ? fail(r) : pass();
  };
}

/* ── sending the answer ────────────────────────────────────────────── */

export interface AnswerMail {
  spec: ComposeSpec;
  path: string;
  /** Why the saved file is not up to date, or null. */
  diskWrong: (disk: WorkbookOut | null) => string | null;
  /** The figure the first line must give. */
  figure: RegExp;
  figureSay: string;
  /** An old figure, with why it is wrong. */
  stale?: { re: RegExp; say: string; heldSay?: string };
  /** A figure given next to a word in the email (Friday's takings) must be the right one. Each line is read on its own. */
  near?: NearWant;
}

const GREETING = /^(hi|hello|dear|morning|good (morning|afternoon)|hey)\b/i;

/** Why the answer is not in the first line, or null. */
export function firstLineReason(own: string, a: AnswerMail): string | null {
  const lines = own.split(/\r?\n|(?<=[.!?])\s+/).map((l) => l.trim()).filter(Boolean);
  const body = lines.filter((l, i) => !(i === 0 && GREETING.test(l) && l.length < 40));
  /* "Hi Daniel, last week we took..." on one line counts as first */
  const first = body[0] ?? "";
  if (a.figure.test(first)) return null;
  if (body.some((l) => a.figure.test(l))) return `The answer is in there, but not first. Busy people may only read the first line: put ${a.figureSay} straight after "Hi Daniel,", then anything else.`;
  return null;
}

/** Why the reply would be refused, or null. `sentAt`: where it went in the
 *  events (or, held, the end of them). `held`: Send is keeping it back, the
 *  draft still open, so the reason says how to put it right where it is. */
function answerReason(ctx: StepCtx, sent: Sent, a: AnswerMail, sentAt: number, held = false): string | null {
  const fileName = a.path.split("/").pop()!;
  const own = sent.ownBody ?? "";
  if (a.stale && a.stale.re.test(own) && !a.figure.test(own)) return held ? (a.stale.heldSay ?? a.stale.say) : a.stale.say;
  if (a.near && own.split(/\r?\n/).some((l) => wrongNear(l.replace(/\s+/g, " ").trim(), a.near!))) return a.near.say;
  const r = sentReason(ctx, sent, a.spec, held);
  if (r) return r;
  const fl = firstLineReason(own, a);
  if (fl) return fl;
  const all = evs(ctx);
  /* the copy that went is the last one attached before Send */
  let attachedAt = -1;
  for (let i = 0; i < sentAt && i < all.length; i++) {
    const e = all[i];
    if (e.type === "attachmentAdded" && baseName(e.name) === baseName(fileName)) attachedAt = i;
  }
  const savedAfter = all.some((e, i) => e.type === "workbookSaved" && e.path === a.path && attachedAt >= 0 && i > attachedAt && i < sentAt);
  const again = "take the sheet off this email (the small x on it), attach it again from Documents > Sales, and press Send.";
  if (savedAfter) return held ? `The sheet went on this email before your last save, so it is the old copy. Now it is saved, ${again}` : "The sheet went on the email before your last save, so Daniel got the old copy. Attach it again now it is saved, and send it again.";
  const disk = diskBook(ctx.fs, a.path);
  const wrong = a.diskWrong(disk);
  if (wrong) {
    const book = openBook(ctx, a.path);
    const fixedInWindow = book && !a.diskWrong(book);
    if (held) return fixedInWindow ? `Your email is right, but the sheet attached is the copy on disk, and your changes are not saved: ${wrong} In Excel, press Ctrl+S. Then ${again}` : `The sheet attached is not up to date: ${wrong} Put it right in Excel and press Ctrl+S. Then ${again}`;
    return fixedInWindow ? `Your email is right, but the sheet attached is the copy on disk, and your changes were not saved: ${wrong} In Excel, press Ctrl+S, then send it again with the saved sheet attached.` : `The sheet you sent is not up to date: ${wrong}`;
  }
  return null;
}

/** "Reply with the answer first, the saved sheet attached, and send it." */
export function answerMailStep(a: AnswerMail) {
  return (ctx: StepCtx): CheckResult => {
    const sends = mailOf(ctx, "mailSent");
    const last: Sent | undefined = sends[sends.length - 1];
    if (!last) {
      /* Send was pressed and the step kept it back (answerMailHold): say why */
      const held = lastHeld(ctx);
      return held ? fail(held) : pending();
    }
    const r = answerReason(ctx, last, a, evs(ctx).lastIndexOf(last as never));
    return r ? fail(r) : pass();
  };
}

/** For the reply step's holdSend: a reply that would be refused is kept
 *  back when Send is pressed, draft open, saying what to change (as
 *  composeHold does in Module 1). Nothing wrong goes, so Daniel answers
 *  once, after the reply that passes. */
export function answerMailHold(a: AnswerMail) {
  return (ctx: StepCtx, draft: SendPreview): string | null => {
    const r = answerReason(ctx, asSent(draft), a, evs(ctx).length, true);
    return r ? heldSay(a.spec, draft, r) : null;
  };
}

export { rangeText };
export const describeRule = (r: Rule) => `${KIND[r.kind] ?? r.kind} ${r.a ?? ""} on ${r.range}`.trim();
export { cap };
