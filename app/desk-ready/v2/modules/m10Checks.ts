/* Module 10 Do-it checks: admin in practice, judged strictly on what the
 * practice computer reports: the events since the step began (StepCtx.raw),
 * the windows on the screen (StepCtx.screen), the workbooks as Excel has
 * them (StepCtx.book), the files, the mailbox, the websites (StepCtx.web:
 * courier bookings and holiday requests) and the desk phone (StepCtx.teams).
 * Never the page.
 *
 * Money must be right to the penny, and the decision on an invoice must be
 * the one the paperwork supports: pay for what was ordered at the price
 * agreed and what was really delivered, hold back only what is in dispute,
 * VAT included on both. Times are worked out by formula, with the unpaid
 * break taken off. A booking must match the request in every field, and
 * only one may be live. A phone message must say who, from where, the
 * number to ring, what they want and by when, to the person it is for. */

import { type CheckResult, type StepCtx, fail, pass, pending, quiet } from "../shell/sim";
import type { CellOut, SheetOut, WorkbookOut } from "../win11/excel/workbook";
import { pathFromUrl } from "../win11/edge/edgeController";
import { money, pence } from "../win11/edge/paper";
import { SERVICES, SIZES } from "../win11/edge/courier/courierData";
import { clashesFor, dayList, longDay, shortDay, workingDays } from "../win11/web/leave";
import type { CourierBooking, LeaveRequest } from "../win11/web/webState";
import type { Voicemail } from "../win11/teams/tmState";
import type { SendPreview } from "../win11/types";
import { andList, asSent, bodyReason, composeHold, composeStep, lastHeld, recipientsReason, type ComposeSpec, type Say, type Sent } from "./m1Checks";
import { cellAt, changedCells, dateReason, evs, nice, numberReason, of, openBook, sheetOf, strayReason, textReason } from "./xlChecks";
import { formulaInfo, near } from "./xlMaths";
import * as D from "./m10Data";

const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const pounds = (v: number) => money(pence(v));
const fileName = (p: string) => p.split("/").pop() ?? p;
const isMoneyText = (c: CellOut | undefined) => typeof c?.value === "string" && c.value.trim() !== "";

/* ── Lesson 1: a purchase order and its invoice, side by side ──────── */

export const INVOICE_ATT = "Invoice HP-2318.pdf";
const isInvoice = (path: string | null | undefined) => !!path && fileName(path) === INVOICE_ATT;
const isPo = (path: string | null | undefined) => path === D.FILES.po4436;

/** What a document in the Accounts folders is, for messages. */
const WHAT_PAPER: Record<string, string> = {
  [D.FILES.po4417]: "PO 4417, the pallet wrap order",
  [D.FILES.po4441]: "PO 4441, the flour order from Kent Flour Mills",
  [D.FILES.po4438]: "PO 4438, the paper cups from Brightwater",
  [D.FILES.dn78040]: "the delivery note for the boxes",
  [D.FILES.dn77812]: "a delivery note",
  [D.FILES.dn40912]: "a delivery note",
  [D.FILES.dnBw2207]: "a delivery note",
  [D.FILES.kf1175]: "another invoice",
  [D.FILES.hp2291]: "another invoice",
  [D.FILES.bw5561]: "another invoice",
};

/** Open the invoice attached to Priya's email in Edge (not just the preview). */
export function invoiceInEdgeStep() {
  return (ctx: StepCtx): CheckResult => {
    if (of(ctx, "pageOpened").some((e) => isInvoice(e.path))) return pass();
    const opened = of(ctx, "attachmentOpened");
    const last = opened[opened.length - 1];
    if (last && last.name !== INVOICE_ATT) return pending(`That is ${last.name}. Priya's email about HP-2318 has ${INVOICE_ATT} attached.`);
    if (last?.how === "preview") return pending("That shows the invoice inside Outlook, where it cannot sit next to anything. Open it in Edge: press the small arrow on the attachment and choose Open in Microsoft Edge.");
    return pending();
  };
}

/** Open PO 4436 from the team library, so it opens in Edge as well. */
export function poOpenStep() {
  return (ctx: StepCtx): CheckResult => {
    const paths = [...of(ctx, "pageOpened").map((e) => e.path ?? ""), ...of(ctx, "fileOpened").map((e) => e.path)];
    if (paths.some(isPo)) return pass();
    const other = [...paths].reverse().find((p) => p && WHAT_PAPER[p]);
    if (other) {
      if (other.startsWith(D.PO_DIR)) return fail(`That is ${WHAT_PAPER[other]}. The invoice says which order it is for, under PO number: 4436. Open 2026-11-23 Purchase order PO 4436 instead.`);
      return pending(`That is ${WHAT_PAPER[other]}. The order is in Accounts > Purchase orders: open PO 4436.`);
    }
    return pending();
  };
}

const screenOf = (ctx: StepCtx) => (ctx.screen ?? []).filter((w) => !w.minimised);
const edgeWins = (ctx: StepCtx) => screenOf(ctx).filter((w) => w.app === "edge");
const shows = (w: { url?: string; urls?: string[] }, test: (p: string | null) => boolean) => (w.urls ?? (w.url ? [w.url] : [])).some((u) => test(pathFromUrl(u)));
const front = (w: { url?: string }, test: (p: string | null) => boolean) => !!w.url && test(pathFromUrl(w.url));

/** Move the PO's tab into a window of its own. */
export function tabWindowStep() {
  return (ctx: StepCtx): CheckResult => {
    const wins = edgeWins(ctx);
    const inv = wins.filter((w) => shows(w, isInvoice));
    const po = wins.filter((w) => shows(w, isPo));
    const apart = inv.some((a) => po.some((b) => a.id !== b.id));
    const moved = of(ctx, "tabMovedToWindow");
    /* apart is enough: the new window can reach the check a moment before
     * its tabMovedToWindow event does, so the event is not demanded */
    if (apart) return pass();
    if (!inv.length || !po.length) return pending(`Both need to be open in Edge: ${!inv.length ? "the invoice from Priya's email" : "PO 4436 from Accounts > Purchase orders"}.`);
    const last = moved[moved.length - 1];
    if (last) return pending(`That moved ${pathFromUrl(last.url) ? fileName(pathFromUrl(last.url)!) : "a different tab"} out. Right-click the PO 4436 tab and choose Move tab to new window.`);
    return pending();
  };
}

/** Snap the invoice and the PO side by side, one on each half of the screen. */
export function sideBySideStep() {
  return (ctx: StepCtx): CheckResult => {
    const wins = screenOf(ctx);
    const inv = wins.find((w) => w.app === "edge" && front(w, isInvoice));
    const po = wins.find((w) => w.app === "edge" && front(w, isPo) && w.id !== inv?.id);
    if (!inv || !po) return pending("Put the invoice and the order in their own windows first, each showing at the front.");
    if (inv.snap && po.snap && inv.snap !== po.snap) return pass(of(ctx, "windowSnapped").some((e) => e.via === "keyboard" || e.via === "keycap") ? undefined : "Windows + Left and Windows + Right, below the practice desktop, do the same, quicker.");
    const snapped = wins.filter((w) => w.snap);
    const odd = snapped.find((w) => w.id !== inv.id && w.id !== po.id);
    if (odd) return fail(`The ${odd.snap} half has ${odd.title.replace(/ - Microsoft Edge$/, "")} in it. The invoice and the order go side by side: click the ${inv.snap ? "order" : "invoice"}, then click Windows + ${odd.snap === "left" ? "Left" : "Right"} below the practice desktop.`);
    if (inv.snap && !po.snap) return pending(`The invoice is on the ${inv.snap}. Now click the PO 4436 window, then click Windows + ${inv.snap === "left" ? "Right" : "Left"} below the practice desktop (or choose it in Snap Assist).`);
    if (po.snap && !inv.snap) return pending(`The order is on the ${po.snap}. Now click the invoice window, then click Windows + ${po.snap === "left" ? "Right" : "Left"} below the practice desktop (or choose it in Snap Assist).`);
    return pending();
  };
}

/* ── the Invoice log, and other rows of cells ──────────────────────── */

export interface Field {
  addr: string;
  /** "G5 (the Gross)". */
  where: string;
  /** Other cells whose typing counts as typing this one (a VAT left empty on a row that is filled in). */
  with?: string[];
  /** Why the cell is wrong, or null; it may read the rest of the sheet. */
  reason: (c: CellOut | undefined, sh: SheetOut | undefined) => string | null;
}

export interface RowsSpec {
  path: string;
  sheet: string;
  start: WorkbookOut;
  fields: Field[];
  /** Cells an earlier step may already have changed ("Sheet!A1"). */
  allow?: string[];
  /** Said before anything is typed (for a step that checks earlier work). */
  explain?: boolean;
  /** Careless entries anywhere in the rows, spotted before the cells one by one. */
  scan?: (sh: SheetOut | undefined, touched: (addr: string) => boolean) => string | null;
  note?: string;
}

/** Passes once every field is right and nothing else changed. A field that
 *  has been typed in but is wrong fails with its reason; before that, pending. */
export function rowsStep(spec: RowsSpec) {
  return (ctx: StepCtx): CheckResult => {
    const book = openBook(ctx, spec.path);
    if (!book) return pending(`Open ${fileName(spec.path).replace(/\.xlsx$/, "")}: it is in ${nice(spec.path.split("/").slice(0, -1).join("/"))}.`);
    const sh = sheetOf(book, spec.sheet);
    const edits = of(ctx, "cellEdited").filter((e) => !e.windowId || e.windowId === book.windowId);
    const touched = (a: string) => edits.some((e) => e.sheet === spec.sheet && e.addr === a);
    const stray = changedCells(book, spec.start, [...spec.fields.map((f) => `${spec.sheet}!${f.addr}`), ...(spec.allow ?? [])]);
    const slip = spec.scan?.(sh, touched);
    if (slip) return fail(slip);
    const reasons = spec.fields.map((f) => f.reason(cellAt(sh, f.addr), sh));
    if (reasons.every((r) => r === null)) return stray.length ? fail(strayReason(book, spec.start, stray)) : pass(spec.note);
    for (let i = 0; i < spec.fields.length; i++) {
      const f = spec.fields[i];
      if (reasons[i] !== null && (touched(f.addr) || (f.with ?? []).some(touched))) return fail(reasons[i]!);
    }
    if (stray.length && edits.length) return fail(strayReason(book, spec.start, stray));
    if (spec.explain) return pending(reasons.find((r) => r !== null) ?? undefined);
    const done = spec.fields.filter((_, i) => reasons[i] === null);
    const left = spec.fields.filter((_, i) => reasons[i] !== null);
    if (done.length && edits.length) return pending(`${andList(done.map((f) => f.addr))} ${done.length > 1 ? "are" : "is"} right. Now ${andList(left.slice(0, 3).map((f) => f.where))}${left.length > 3 ? " and the rest" : ""}.`);
    return pending();
  };
}

/** A sum of money, to the penny: typed or worked out, either counts. */
export function moneyReason(c: CellOut | undefined, want: number, where: string, slips: { v: number; say: string }[] = []): string | null {
  if (c && typeof c.value === "number" && near(c.value, want)) return null;
  if (c && typeof c.value === "number") {
    const s = slips.find((x) => near(c.value, x.v));
    if (s) return s.say;
    if (want !== 0 && (near(c.value, want * 100) || near(c.value * 100, want))) return `${cap(where)} says ${c.text}: the decimal point is in the wrong place. It should be ${pounds(want).slice(1)}.`;
    return `${cap(where)} says ${c.text}. It should be ${pounds(want).slice(1)}.`;
  }
  if (c && isMoneyText(c)) {
    const n = Number(String(c.value).replace(/[£,\s]/g, ""));
    const s = Number.isFinite(n) ? slips.find((x) => near(n, x.v)) : undefined;
    if (s) return s.say;
  }
  return numberReason(c, want, where);
}

/** The log's own words: Approve, Hold or Part hold. */
type Decision = "Approve" | "Hold" | "Part hold";
export function decisionReason(c: CellOut | undefined, want: Decision, where: string, says: Partial<Record<Decision, string>> = {}): string | null {
  const t = typeof c?.value === "string" ? c.value : (c?.text ?? "");
  if (!t.trim()) return `${cap(where)} is empty. Type ${want}.`;
  const n = t.trim().toLowerCase().replace(/\s+/g, " ");
  const k: Decision | null = /^approved?$|^ok$|^pay$|^paid$/.test(n) ? "Approve" : /^(on )?hold$|^held$/.test(n) ? "Hold" : /^part[- ]?(hold|held)$|^partial(ly)? (hold|held)$|^hold part$/.test(n) ? "Part hold" : null;
  if (k && k !== want) return says[k] ?? `${cap(where)} says ${t.trim()}. It should be ${want}.`;
  if (!k) return `${cap(where)} says "${t.trim()}". The log uses three words only, so anyone can filter it: Approve, Hold or Part hold. This one is ${want}.`;
  return textReason(c, want, where);
}

/** A short note in words, saying why. */
export function noteReason(c: CellOut | undefined, re: RegExp, where: string, example: string): string | null {
  const t = typeof c?.value === "string" ? c.value.trim() : "";
  if (!t) return `${cap(where)} is empty. Add a short note saying why, so Priya knows at the payment run: for example, ${example}`;
  if (!re.test(t)) return `${cap(where)} says "${t}". Say what is wrong, so Priya knows without opening the paperwork: for example, ${example}`;
  return null;
}

const LOG_WHERE = (col: string, row: number, what: string) => `${col}${row} (the ${what} for ${row === 5 ? "HP-2318" : row === 6 ? "KF-1175" : row === 7 ? "HP-2291" : "BW-5561"})`;

/** Lesson 1: HP-2318 logged on row 5, B to H, as the invoice prints it. */
export const LOG_ROW5: Field[] = [
  { addr: "B5", where: LOG_WHERE("B", 5, "Supplier"), reason: (c) => (typeof c?.value === "string" && /^harlow packaging ltd\.?$/i.test(c.value.trim()) ? "B5 says Harlow Packaging Ltd. The log writes suppliers the short way, like the rows above: Harlow Packaging." : textReason(c, "Harlow Packaging", "B5 (the Supplier)")) },
  {
    addr: "C5",
    where: LOG_WHERE("C", 5, "Invoice no"),
    reason: (c) => {
      if (c && (c.value === 4436 || /4436/.test(String(c.value)))) return "C5 has 4436, the order number. The invoice number is the supplier's, top right on the invoice: HP-2318. The order number goes in D5.";
      return textReason(c, "HP-2318", "C5 (the Invoice no)");
    },
  },
  {
    addr: "D5",
    where: LOG_WHERE("D", 5, "PO no"),
    reason: (c) => {
      if (c && c.value === 4436) return null;
      if (typeof c?.value === "string" && /^(po\s?)?4436$/i.test(c.value.trim())) return null;
      if (typeof c?.value === "string" && /2318/.test(c.value)) return "D5 has the invoice number. The PO no is our order number, which the invoice quotes under PO number: 4436.";
      return numberReason(c, 4436, "D5 (the PO no)");
    },
  },
  {
    addr: "E5",
    where: LOG_WHERE("E", 5, "Net"),
    reason: (c) =>
      moneyReason(c, 432, "E5 (the Net)", [
        { v: 518.4, say: "E5 has 518.40, the total with VAT. Net is the amount before VAT: 432.00. The total goes in G5." },
        { v: 21.6, say: "E5 has 21.60, the price of one pack. Net is all 20 packs: 20 x 21.60 = 432.00." },
      ]),
  },
  {
    addr: "F5",
    where: LOG_WHERE("F", 5, "VAT"),
    reason: (c) => {
      if (c && (c.value === 20 || c.value === 0.2 || /%/.test(String(c.raw)))) return "F5 has the VAT rate, 20%. The column is VAT (£): the amount of VAT in pounds, from the invoice: 86.40.";
      return moneyReason(c, 86.4, "F5 (the VAT)", [{ v: 103.68, say: "F5 has 103.68, which is 20% of the total. VAT is 20% of the net: 432.00 x 20% = 86.40." }]);
    },
  },
  {
    addr: "G5",
    where: LOG_WHERE("G", 5, "Gross"),
    reason: (c) => moneyReason(c, 518.4, "G5 (the Gross)", [{ v: 432, say: "G5 has 432.00, the net. Gross is the total with VAT, what Harlow are owed: 518.40. The net goes in E5." }]),
  },
  {
    addr: "H5",
    where: LOG_WHERE("H", 5, "Due date"),
    reason: (c) => {
      if (c && typeof c.value === "number" && /d|y/i.test(c.format)) {
        const r = dateReason(c, [2026, 12, 1], "H5");
        if (r === null) return "H5 has 01/12/2026, the date on the invoice. The log wants the Due date, when it must be paid: under Due on the invoice, 31/12/2026.";
      }
      return dateReason(c, [2026, 12, 31], "H5 (the Due date)");
    },
  },
];

/** Lesson 2: what to type for each invoice. */
export const LOG_ROW6: Field[] = [
  { addr: "E6", where: LOG_WHERE("E", 6, "Net"), reason: (c) => moneyReason(c, 568, "E6 (the Net)", [{ v: 14.2, say: "E6 has 14.20, the price of one sack. Net is all 40 sacks: 40 x 14.20 = 568.00." }]) },
  {
    addr: "F6",
    where: LOG_WHERE("F", 6, "VAT"),
    reason: (c) =>
      moneyReason(c, 0, "F6 (the VAT)", [{ v: 113.6, say: "F6 has 113.60, 20% of the net. Flour is zero-rated: Kent Flour charge no VAT, and the invoice and the PO both say VAT 0.00. Put 0." }]),
  },
  { addr: "G6", where: LOG_WHERE("G", 6, "Gross"), reason: (c) => moneyReason(c, 568, "G6 (the Gross)", [{ v: 681.6, say: "G6 has 681.60, with 20% VAT added. Flour is zero-rated, so the total is the same as the net: 568.00." }]) },
  { addr: "I6", where: LOG_WHERE("I", 6, "Decision"), reason: (c) => decisionReason(c, "Approve", "I6 (the Decision for KF-1175)", { Hold: "I6 says Hold, but nothing is wrong with KF-1175: 40 sacks ordered at 14.20, 40 delivered and signed for, 40 billed at 14.20. Approve it, so Kent Flour are paid on time.", "Part hold": "I6 says Part hold, but nothing on KF-1175 is in dispute: 40 ordered, 40 delivered, 40 billed at the PO price. Approve it." }) },
  { addr: "J6", where: LOG_WHERE("J", 6, "Pay"), reason: (c) => moneyReason(c, 568, "J6 (Pay for KF-1175)", [{ v: 681.6, say: "J6 adds VAT that Kent Flour never charged. Pay what the invoice asks: 568.00." }, { v: 0, say: "J6 says 0, so Kent Flour would not be paid at all. The invoice is right: pay 568.00." }]) },
  { addr: "K6", where: LOG_WHERE("K", 6, "Hold"), reason: (c) => moneyReason(c, 0, "K6 (Hold for KF-1175)", [{ v: 568, say: "K6 holds back the whole invoice, but nothing is wrong with it. Hold 0." }]) },
];

export const LOG_ROW7: Field[] = [
  {
    addr: "I7",
    where: LOG_WHERE("I", 7, "Decision"),
    reason: (c) =>
      decisionReason(c, "Part hold", "I7 (the Decision for HP-2291)", {
        Approve: "Approving HP-2291 pays for 12 pallets, but only 10 arrived: Sarah wrote on the delivery note that 2 were short. Never pay for more than was delivered. Pay for the 10 and hold back the 2: Part hold.",
        Hold: "Holding the whole of HP-2291 stops Harlow being paid for the 10 pallets that did arrive, and are right. Only the 2 missing pallets are in dispute: Part hold, paying for the 10.",
      }),
  },
  {
    addr: "J7",
    where: LOG_WHERE("J", 7, "Pay"),
    reason: (c) =>
      moneyReason(c, 576, "J7 (Pay for HP-2291)", [
        { v: 691.2, say: "J7 pays the whole invoice, 691.20, for 12 pallets. Only 10 were delivered: pay for those, 10 x 48.00 = 480.00 plus 20% VAT = 576.00." },
        { v: 480, say: "J7 has 480.00, the 10 pallets before VAT. Pay includes VAT, as the invoice does: 480.00 + 96.00 VAT = 576.00." },
        { v: 0, say: "J7 says 0, so Harlow are paid nothing for the 10 pallets that did arrive. Pay for those: 576.00 with VAT." },
      ]),
  },
  {
    addr: "K7",
    where: LOG_WHERE("K", 7, "Hold"),
    reason: (c) =>
      moneyReason(c, 115.2, "K7 (Hold for HP-2291)", [
        { v: 96, say: "K7 has 96.00, the 2 missing pallets before VAT. Hold includes VAT too: 96.00 + 19.20 = 115.20." },
        { v: 691.2, say: "K7 holds back the whole invoice. Only the 2 missing pallets are in dispute: hold 115.20, with VAT." },
        { v: 0, say: "K7 says 0, so nothing is held back for the 2 pallets that never came. Hold 115.20, with VAT." },
      ]),
  },
  { addr: "L7", where: LOG_WHERE("L", 7, "Note"), reason: (c) => noteReason(c, /short|missing|not (arrived|delivered|received)|(2|two) pallets|only 10|credit/i, "L7 (the Note for HP-2291)", "2 pallets short (DN-77812). Credit note asked for.") },
];

export const LOG_ROW8: Field[] = [
  {
    addr: "I8",
    where: LOG_WHERE("I", 8, "Decision"),
    reason: (c) =>
      decisionReason(c, "Part hold", "I8 (the Decision for BW-5561)", {
        Approve: "Approving BW-5561 pays 18.50 a case, but our order, PO 4438, agreed 18.00. Never pay more than the PO price without asking why. Pay the agreed price and hold back the difference: Part hold.",
        Hold: "Holding the whole of BW-5561 stops Brightwater being paid for 30 cases that came, at the price we agreed. Only the extra 50p a case is in dispute: Part hold.",
      }),
  },
  {
    addr: "J8",
    where: LOG_WHERE("J", 8, "Pay"),
    reason: (c) =>
      moneyReason(c, 648, "J8 (Pay for BW-5561)", [
        { v: 666, say: "J8 pays the whole invoice, 666.00, at 18.50 a case. The PO agreed 18.00: pay 30 x 18.00 = 540.00 plus 20% VAT = 648.00." },
        { v: 540, say: "J8 has 540.00, the agreed price before VAT. Pay includes VAT: 540.00 + 108.00 = 648.00." },
        { v: 555, say: "J8 has 555.00, the invoice's net at 18.50 a case. Pay the agreed price with VAT: 30 x 18.00 = 540.00, plus 108.00 VAT = 648.00." },
      ]),
  },
  {
    addr: "K8",
    where: LOG_WHERE("K", 8, "Hold"),
    reason: (c) =>
      moneyReason(c, 18, "K8 (Hold for BW-5561)", [
        { v: 15, say: "K8 has 15.00, the difference before VAT. Hold includes VAT: 15.00 + 3.00 = 18.00." },
        { v: 0.5, say: "K8 has 0.50, the difference on one case. There are 30 cases: 30 x 0.50 = 15.00, plus 3.00 VAT = 18.00." },
        { v: 0.6, say: "K8 has 0.60, the difference on one case with VAT. There are 30 cases: 30 x 0.60 = 18.00." },
        { v: 666, say: "K8 holds back the whole invoice. Only the extra on the price is in dispute: 18.00, with VAT." },
      ]),
  },
  { addr: "L8", where: LOG_WHERE("L", 8, "Note"), reason: (c) => noteReason(c, /price|18\.50|£?18(\.00)?\b|overcharg|50p|0\.50|too much|more than/i, "L8 (the Note for BW-5561)", "Charged 18.50 a case, PO 4438 says 18.00.") },
];

/* ── Lesson 3: the timesheet ───────────────────────────────────────── */

const ROWS_TS = [2, 3, 4, 5, 6];
const DAY_NAME: Record<number, string> = { 2: "Monday", 3: "Tuesday", 4: "Wednesday", 5: "Thursday", 6: "Friday" };
const BREAK: Record<number, number> = { 2: 30, 3: 30, 4: 45, 5: 60, 6: 30 };
const noDollar = (s: string) => s.replace(/\$/g, "");

export interface ColFillSpec {
  path: string;
  sheet: string;
  start: WorkbookOut;
  col: string;
  rows: number[];
  want: Record<number, number>;
  /** The cells row r's formula may read (at least one of each group). */
  reads: (r: number) => string[];
  /** Why a row's formula is wrong, when it is a known slip. */
  slip: (c: CellOut, r: number) => string | null;
  model: string;
  /** "Friday". */
  lastWhat: string;
  allow?: string[];
  note?: string;
}

/** A formula in the first row, filled down: every row works out its own answer from its own cells. */
export function colFillStep(spec: ColFillSpec) {
  return (ctx: StepCtx): CheckResult => {
    const book = openBook(ctx, spec.path);
    if (!book) return pending(`Open ${fileName(spec.path).replace(/\.xlsx$/, "")}: it is in ${nice(spec.path.split("/").slice(0, -1).join("/"))}.`);
    const sh = sheetOf(book, spec.sheet);
    const own = spec.rows.map((r) => `${spec.sheet}!${spec.col}${r}`);
    const edits = of(ctx, "cellEdited").filter((e) => !e.windowId || e.windowId === book.windowId);
    const filled = of(ctx, "rangeFilled");
    const stray = changedCells(book, spec.start, [...own, ...(spec.allow ?? [])]);
    const last = spec.rows[spec.rows.length - 1];
    const over = stray.filter((s) => s.addr.replace(/\d+/, "") === spec.col && Number(s.addr.replace(/[A-Z]+/, "")) > last);
    if (over.length) {
      /* Undo is gone after a reload, so also say how to put each cell back by
       * hand, and only offer Ctrl+Z while Excel has something to undo */
      const back = over.map((s) => {
        const was = cellAt(sheetOf(spec.start, spec.sheet), s.addr)?.raw;
        return was ? `click ${s.addr} and type ${was} back in` : `click ${s.addr} and press Delete`;
      });
      return fail(`${andList(over.map((s) => s.addr))} ${over.length > 1 ? "have" : "has"} been changed too: ${over[0].addr === `${spec.col}${last + 1}` ? "that is the Total row, which adds the days up by itself" : "there is no day on that row"}. The days end at row ${last}, ${spec.lastWhat}. ${book.canUndo ? `Press Ctrl+Z and fill down only as far as row ${last}, or ${andList(back)}.` : `To put it right, ${andList(back)}.`}`);
    }
    if (stray.length && (edits.length || filled.length)) return fail(strayReason(book, spec.start, stray));
    const empty: number[] = [];
    const typed: number[] = [];
    const bad: { r: number; why: string }[] = [];
    for (const r of spec.rows) {
      const c = cellAt(sh, `${spec.col}${r}`);
      if (!c || c.raw === "") {
        empty.push(r);
        continue;
      }
      if (!c.formula) {
        typed.push(r);
        continue;
      }
      if (c.error) {
        bad.push({ r, why: `${spec.col}${r} shows ${c.error}: Excel cannot work out ${c.formula}. Use ${shift(spec.model, r - spec.rows[0])}.` });
        continue;
      }
      const info = formulaInfo(c.formula);
      const cells = new Set([...(info?.cells ?? [])].map(noDollar));
      const allowed = new Set(spec.reads(r));
      const foreign = [...cells].filter((x) => !allowed.has(x));
      if (typeof c.value === "number" && near(c.value, spec.want[r]) && !foreign.length && cells.size) continue;
      const s = spec.slip(c, r);
      if (s) {
        bad.push({ r, why: s });
        continue;
      }
      if (foreign.length) {
        const rows = [...new Set(foreign.map((x) => Number(x.replace(/[A-Z]+/, ""))))];
        bad.push({ r, why: rows.length === 1 && rows[0] !== r ? `${spec.col}${r} says ${c.formula}, which works with row ${rows[0]}'s times, not row ${r}'s. Each day uses its own row: ${shift(spec.model, r - spec.rows[0])}.` : `${spec.col}${r} says ${c.formula}, which reads ${andList(foreign)}. It should work from ${andList(spec.reads(r).slice(0, 3))}: ${shift(spec.model, r - spec.rows[0])}.` });
        continue;
      }
      if (!cells.size) {
        bad.push({ r, why: `${spec.col}${r} says ${c.formula}, with the numbers typed into it. Point it at the cells instead, so it follows if a time changes: ${shift(spec.model, r - spec.rows[0])}.` });
        continue;
      }
      bad.push({ r, why: `${spec.col}${r} gives ${c.text}, but ${DAY_NAME[r] ?? `row ${r}`} should come to ${spec.want[r]}. Use ${shift(spec.model, r - spec.rows[0])}.` });
    }
    const first = spec.rows[0];
    const firstBad = bad.find((b) => b.r === first);
    const touchedFirst = edits.some((e) => e.addr === `${spec.col}${first}`);
    if (firstBad && (touchedFirst || filled.length)) return fail(firstBad.why);
    if (typed.length) return fail(`${andList(typed.map((r) => `${spec.col}${r}`))} ${typed.length > 1 ? "have numbers" : "has a number"} typed in. Work it out with a formula, so it stays right if a time changes: put ${spec.model} in ${spec.col}${first}, then fill it down.`);
    if (bad.length) return fail(bad[0].why);
    if (empty.length === spec.rows.length) return pending();
    if (empty.length === spec.rows.length - 1 && empty[0] === first + 1) return pending(`${spec.col}${first} is right. Now fill it down to row ${last}, ${spec.lastWhat}: drag the small square at the corner of ${spec.col}${first} down to ${spec.col}${last}.`);
    if (empty.length) return filled.length ? fail(`${andList(empty.map((r) => `${spec.col}${r}`))} ${empty.length > 1 ? "are" : "is"} still empty: the fill stopped short. Drag the small square at the corner of ${spec.col}${first} down to row ${last}, ${spec.lastWhat}.`) : pending();
    if (!filled.length && edits.filter((e) => e.addr.startsWith(spec.col)).length > 2) return pass(`Right on every day. Next time, fill it down: one drag instead of ${spec.rows.length} formulas.`);
    return pass(spec.note);
  };
}

/** A model formula moved down `n` rows ("=(D2-C2)" -> "=(D3-C3)"). */
const shift = (f: string, n: number) => f.replace(/([A-Z])(\d+)/g, (_, c: string, r: string) => `${c}${Number(r) + n}`);

const hoursFrac = (v: number, r: number) => near(v, D.TS_NOBREAK[r] / 24) || near(v, D.TS_HOURS[r] / 24) || near(v, D.TS_NOBREAK[r] / 24 - BREAK[r] / 60);

/** Hours each day: finish minus start, in hours, less the unpaid break. */
export function hoursSpec(start: WorkbookOut): ColFillSpec {
  return {
    path: D.TIMESHEET,
    sheet: D.TS_SHEET,
    start,
    col: "F",
    rows: ROWS_TS,
    want: D.TS_HOURS,
    reads: (r) => [`C${r}`, `D${r}`, `E${r}`],
    model: "=(D2-C2)*24-E2/60",
    lastWhat: "Friday",
    slip: (c, r) => {
      const v = typeof c.value === "number" ? c.value : NaN;
      const f = c.formula ?? "";
      const day = DAY_NAME[r];
      if (near(v, D.TS_NOBREAK[r])) return `F${r} gives ${c.text}: the time from start to finish, with the break still in. Breaks are unpaid, so take the break off. It is in minutes, so divide it by 60 to make hours: ${shift("=(D2-C2)*24-E2/60", r - 2)}.`;
      if (near(v, D.TS_NOBREAK[r] - BREAK[r])) return `F${r} takes ${BREAK[r]} hours off, not ${BREAK[r]} minutes: E${r} is in minutes. Divide it by 60 first: ${shift("=(D2-C2)*24-E2/60", r - 2)}.`;
      if (!Number.isNaN(v) && v > 0 && v < 1 && hoursFrac(v, r)) return `F${r} shows ${c.text}, not hours. Excel keeps a time as a part of a day (12 hours is 0.5), so a time take away a time is a part of a day too. Multiply by 24 to turn it into hours: ${shift("=(D2-C2)*24-E2/60", r - 2)}.`;
      if (!Number.isNaN(v) && v < 0) return `F${r} gives ${c.text}, a minus number: the start is taken away from the finish the wrong way round. Finish minus start: ${shift("=(D2-C2)*24-E2/60", r - 2)}.`;
      if (/[*]\s*24/.test(f) && !/E\d/.test(f)) return `F${r} does not take the break off: ${day}'s break is in E${r}. Add -E${r}/60 at the end.`;
      return null;
    },
  };
}

/** Overtime each day: hours over 7.5, never below 0. */
export function overtimeSpec(start: WorkbookOut): ColFillSpec {
  return {
    path: D.TIMESHEET,
    sheet: D.TS_SHEET,
    start,
    col: "G",
    rows: ROWS_TS,
    want: D.TS_OVER,
    reads: (r) => [`F${r}`, `C${r}`, `D${r}`, `E${r}`],
    model: "=MAX(0,F2-7.5)",
    lastWhat: "Friday",
    allow: ROWS_TS.map((r) => `${D.TS_SHEET}!F${r}`),
    slip: (c, r) => {
      const v = typeof c.value === "number" ? c.value : NaN;
      if (v < 0 || (!Number.isNaN(v) && near(v, D.TS_HOURS[r] - D.CONTRACT_DAY) && D.TS_HOURS[r] < D.CONTRACT_DAY)) return `G${r} gives ${c.text}: ${DAY_NAME[r]} was a short day, and a short day is not minus overtime. Use MAX(0, ...), which never goes below 0: ${shift("=MAX(0,F2-7.5)", r - 2)}.`;
      if (!Number.isNaN(v) && near(v, Math.max(0, D.TS_NOBREAK[r] - D.CONTRACT_DAY)) && !near(v, D.TS_OVER[r])) return `G${r} gives ${c.text}, worked out from the start and finish times with the break still in. The break is unpaid: use the hours in F${r}, which have it taken off: ${shift("=MAX(0,F2-7.5)", r - 2)}.`;
      if (!Number.isNaN(v) && near(v, D.TS_HOURS[r]) && !near(v, D.TS_OVER[r])) return `G${r} gives ${c.text}, all of ${DAY_NAME[r]}'s hours. Overtime is only the time over the 7.5-hour day: ${shift("=MAX(0,F2-7.5)", r - 2)}.`;
      if (!Number.isNaN(v) && near(v, D.TS_HOURS[r] - 8)) return `G${r} takes 8 hours off. The contracted day is 7.5 hours (it says so under the table): ${shift("=MAX(0,F2-7.5)", r - 2)}.`;
      return null;
    },
  };
}

/* ── Lesson 3: holiday ─────────────────────────────────────────────── */

const live = (r: LeaveRequest) => r.status !== "cancelled";
const span = (r: { from: string; to: string }) => (r.from === r.to ? shortDay(r.from) : `${shortDay(r.from)} to ${shortDay(r.to)}`);

/** Why one holiday request is wrong, or null. */
export function leaveReason(r: LeaveRequest, ctx: StepCtx): string | null {
  const web = ctx.web;
  const team = web?.teamLeave ?? D.TEAM_LEAVE;
  const clash = clashesFor(r.from, r.to, team);
  const want = `${span({ from: D.HOL_FROM, to: D.HOL_TO })}`;
  if (clash.length) {
    const c = clash[0];
    const off = team.find((t) => t.who === c.who);
    return `Your request for ${span(r)} clashes with ${c.who}, who is off on ${dayList(c.days)}${off && off.status !== "approved" ? " (asked for already)" : ""}. Only one of the office team can be off at a time. Cancel it under Your requests, then ask for ${want}.`;
  }
  const balance = web?.balance ?? D.HOL_BALANCE;
  if (r.days > balance) return `That is ${r.days} days, and you have ${balance} left this year. Cancel it under Your requests, then ask for 3 days: ${want}.`;
  if (r.from !== D.HOL_FROM || r.to !== D.HOL_TO) {
    const days = workingDays(r.from, r.to).length;
    if (days !== 3) return `That is ${days} day${days === 1 ? "" : "s"} (${span(r)}). Daniel said three days in a row. Cancel it under Your requests, then ask for ${want}.`;
    return `You asked for ${span(r)}. Daniel said the week of ${longDay(D.HOL_MON)}, and Kai is off on the Monday and Tuesday, so the three days that are free are ${want}. Cancel it under Your requests, then ask for those.`;
  }
  return null;
}

/** Book three days off on the HR site, with no clash and within the balance. Exactly one live request. */
export function holidayStep() {
  return (ctx: StepCtx): CheckResult => {
    const reqs = (ctx.web?.leave ?? []).filter(live);
    if (!reqs.length) {
      const err = of(ctx, "leaveFormError").pop();
      if (of(ctx, "leaveCancelled").length) return pending(`Cancelled. Now ask for ${span({ from: D.HOL_FROM, to: D.HOL_TO })}.`);
      return err ? pending(err.message) : pending();
    }
    const right = reqs.filter((r) => leaveReason(r, ctx) === null);
    const wrong = reqs.filter((r) => leaveReason(r, ctx) !== null);
    if (right.length > 1) return fail(`You have asked for ${span(right[0])} ${right.length} times. Emma in HR would have to sort out ${right.length} requests for the same days: cancel the extra under Your requests.`);
    if (right.length === 1 && wrong.length) return fail(`Your request for ${span(wrong[0])} is still live as well. ${leaveReason(wrong[0], ctx)!.replace(/ Cancel it under Your requests, then ask for.*$/, "")} Cancel it under Your requests, so only ${span(right[0])} is left.`);
    if (right.length === 1) return pass();
    return fail(leaveReason(wrong[wrong.length - 1], ctx)!);
  };
}

/* ── Lesson 3: expenses ────────────────────────────────────────────── */

const EX = D.EX_SHEET;
const textIn = (c: CellOut | undefined, where: string, what: string): string | null => {
  const t = typeof c?.value === "string" ? c.value.trim() : "";
  if (!t) return `${cap(where)} is empty. Say what it was for, for example: ${what}.`;
  return null;
};
const blankOrZero = (c: CellOut | undefined, where: string, why: string): string | null => {
  if (!c || c.raw === "" || c.value === 0) return null;
  return `${cap(where)} says ${c.text}. ${why}`;
};

/** Things that are not claimable, or are claimed twice, anywhere in the claim. */
export function claimScan(sh: SheetOut | undefined, touched: (a: string) => boolean): string | null {
  const rows = [2, 3, 4, 5];
  const amt = (r: number) => cellAt(sh, `E${r}`);
  const words = (r: number) => String(cellAt(sh, `B${r}`)?.value ?? "");
  for (const r of rows) {
    const c = amt(r);
    if (!c || typeof c.value !== "number" || (!touched(`E${r}`) && !touched(`B${r}`))) continue;
    if (near(c.value, 14.99) || /diy|abbey|hardware/i.test(words(r))) return `Row ${r} claims the Abbey DIY card slip, 14.99. A card slip only shows that you paid: not what you bought, and no VAT. The policy pays only with a receipt that shows the items. Take it off the claim (select row ${r}'s cells and press Delete).`;
    if (near(c.value, 7.85) || /(lunch|coffee|sandwich|meal|flat white|corner kitchen)/i.test(words(r))) return `Row ${r} claims lunch, 7.85. The policy says food and drink are paid only on trips with a night away, and the Derby trip was a day out. Take it off the claim (select row ${r}'s cells and press Delete).`;
  }
  const sixes = rows.filter((r) => near(amt(r)?.value, 6));
  if (sixes.length > 1) return `Parking is on the claim twice, on rows ${andList(sixes.map(String))}. The card slip and the VAT receipt are the same 6.00, paid at 13:38 on 26 November: one payment, two bits of paper. Claim it once, from the VAT receipt, and delete the other row.`;
  return null;
}

export const CLAIM_ROW2: Field[] = [
  { addr: "A2", where: "A2 (the Date of the train)", reason: (c) => dateReason(c, D.CLAIM.train.date, "A2 (the Date of the train)") },
  { addr: "B2", where: "B2 (What for)", reason: (c) => textIn(c, "B2 (What for)", "Train to Derby, Brightwater visit") },
  { addr: "C2", where: "C2 (Miles)", reason: (c) => blankOrZero(c, "C2 (Miles)", "Miles are only for a trip in your own car. Leave it empty for the train.") },
  { addr: "D2", where: "D2 (VAT)", reason: (c) => blankOrZero(c, "D2 (VAT)", "Train fares have no VAT in the UK, and the ticket shows none. Leave it empty.") },
  { addr: "E2", where: "E2 (the Amount of the train)", reason: (c) => moneyReason(c, D.CLAIM.train.amount, "E2 (the Amount)") },
];

export const CLAIM_ROW3: Field[] = [
  { addr: "A3", where: "A3 (the Date of the parking)", reason: (c) => dateReason(c, D.CLAIM.parking.date, "A3 (the Date of the parking)") },
  { addr: "B3", where: "B3 (What for)", reason: (c) => textIn(c, "B3 (What for)", "Parking, Ashby Foods visit") },
  { addr: "C3", where: "C3 (Miles)", reason: (c) => blankOrZero(c, "C3 (Miles)", "Leave Miles empty here: the drive goes on its own row.") },
  {
    addr: "D3",
    where: "D3 (the VAT on the parking)",
    with: ["E3"],
    reason: (c) => {
      if (!c || c.raw === "" || c.value === 0) return "D3 is empty. The parking receipt is a VAT receipt: it shows VAT of 1.00. Put 1.00 under VAT (£), so Northfield can claim it back.";
      return moneyReason(c, D.CLAIM.parking.vat, "D3 (the VAT on the parking)", [
        { v: 1.2, say: "D3 has 1.20, which is 20% of 6.00. The 6.00 already has the VAT in it: the receipt shows VAT of 1.00 (5.00 plus 1.00). Use the receipt's figure, 1.00." },
        { v: 6, say: "D3 has 6.00, the whole price. VAT (£) is just the VAT in it, from the receipt: 1.00." },
        { v: 20, say: "D3 has the VAT rate. Put the VAT amount from the receipt, in pounds: 1.00." },
      ]);
    },
  },
  { addr: "E3", where: "E3 (the Amount of the parking)", reason: (c) => moneyReason(c, D.CLAIM.parking.amount, "E3 (the Amount)", [{ v: 5, say: "E3 has 5.00, the price before VAT. You paid 6.00, and that is what you are owed: 6.00." }]) },
];

export const CLAIM_ROW4: Field[] = [
  { addr: "A4", where: "A4 (the Date of the drive)", reason: (c) => dateReason(c, D.CLAIM.mileage.date, "A4 (the Date of the drive)") },
  { addr: "B4", where: "B4 (What for)", reason: (c) => textIn(c, "B4 (What for)", "Mileage to Ashby Foods and back") },
  {
    addr: "C4",
    where: "C4 (the Miles)",
    reason: (c) => (c && c.value === D.MILES_EACH_WAY ? `C4 has ${D.MILES_EACH_WAY}, one way. You drove there and back: ${D.MILES_EACH_WAY} x 2 = ${D.CLAIM.mileage.miles}.` : numberReason(c, D.CLAIM.mileage.miles, "C4 (the Miles)")),
  },
  { addr: "D4", where: "D4 (VAT)", reason: (c) => blankOrZero(c, "D4 (VAT)", "Mileage has no VAT receipt, so leave VAT empty.") },
  {
    addr: "E4",
    where: "E4 (the Amount for mileage)",
    reason: (c) =>
      moneyReason(c, D.CLAIM.mileage.amount, "E4 (the Amount for mileage)", [
        { v: 8.55, say: "E4 has 8.55, the money for one way. There and back is 38 miles: 38 x 0.45 = 17.10." },
        { v: 38, say: "E4 has 38, the miles. The amount is the miles at 45p each: =C4*0.45, which is 17.10." },
        { v: 17.1 * 100, say: "E4 has 1,710: 45p was typed as 45. Pounds go in pounds: =C4*0.45, which is 17.10." },
      ]),
  },
  { addr: "E6", where: "E6 (the Total)", reason: (c) => (c?.formula ? moneyReason(c, D.CLAIM.total, "E6 (the Total)") : "E6 was the total formula, =SUM(E2:E5), and it has been typed over. Press Ctrl+Z to put it back: it adds the claim up by itself.") },
];

/* ── Lesson 4: the courier ─────────────────────────────────────────── */

const SEEDED = new Set(D.SEEDED_BOOKINGS.map((b) => b.ref));
const mine = (ctx: StepCtx) => (ctx.web?.bookings ?? []).filter((b) => !SEEDED.has(b.ref));
const booked = (b: CourierBooking) => b.status === "booked";
const sizeOf = (k: string) => SIZES.find((s) => s.k === k);
const serviceOf = (k: string) => SERVICES.find((s) => s.k === k)?.label ?? k;
const refNorm = (s: string) => s.replace(/\s+/g, "").toUpperCase();

/** Why a booking is not Sarah's Brightwater return, or null. */
export function returnReason(b: CourierBooking): string | null {
  const w = D.RETURN;
  if (!/goods in/i.test(b.collect.name)) return `${b.ref} is collected from ${b.collect.name.replace(/^Northfield Supplies, /, "")}. The cups are at goods-in: choose Goods in under Collect from, so the driver goes to the rear yard.`;
  if (b.deliver.postcode !== w.postcode) return `${b.ref} goes to ${b.deliver.name}. The return is for Brightwater Cups in Derby, ${w.postcode}.`;
  if (b.parcels !== w.parcels) return `${b.ref} is for ${b.parcels} parcel${b.parcels === 1 ? "" : "s"}. Sarah has 2 boxes, so 2 parcels: the driver brings a label for each.`;
  if (b.weightKg !== w.weightKg) return b.weightKg === w.weightKg * w.parcels ? `${b.ref} says ${b.weightKg} kg each, which is both boxes together. Hopwell asks for the weight of each parcel: ${w.weightKg} kg.` : `${b.ref} says ${b.weightKg} kg each. Sarah said ${w.weightKg} kg each.`;
  if (b.size !== w.size) {
    const s = sizeOf(b.size);
    return b.size === "small" ? `${b.ref} is booked as Small: ${s?.guide.toLowerCase()} and ${s?.maxKg} kg at most. The boxes are 50 x 40 x 30 cm and 12 kg, so Medium.` : `${b.ref} is booked as Large, which costs more. The boxes are 50 x 40 x 30 cm and 12 kg, which fits Medium (up to 60 x 50 x 40 cm, 15 kg).`;
  }
  if (b.service !== w.service) return b.service === "economy" ? `${b.ref} is Economy, 2 to 3 days. Sarah said Next day.` : `${b.ref} is ${serviceOf(b.service)}, which costs more. Sarah said Next day is fine.`;
  if (b.date !== w.date) return `${b.ref} is collected on ${shortDay(b.date)}. Sarah asked for ${D.D1_SAYS}.`;
  if (!refNorm(b.reference).includes(refNorm("RMA 5561"))) return b.reference.trim() ? `${b.ref}'s reference says "${b.reference}". Put Sarah's return number, RMA 5561, so Brightwater know what it is.` : `${b.ref} has no reference. Put Sarah's return number, RMA 5561, so Brightwater know what it is.`;
  return null;
}

const REBOOK = "A booking cannot be changed once it is made: cancel it in My bookings, then book it again.";

/** Anything this step did to bookings it was not about. */
function seededSlip(ctx: StepCtx, keep: string[]): string | null {
  const cancelled = of(ctx, "courierCancelled").map((e) => e.ref).filter((r) => SEEDED.has(r) && !keep.includes(r));
  const r = cancelled[0];
  if (!r) return null;
  const what = r === D.CAFE.ref ? "Sarah's samples for Bright Cafe" : r === D.KAI_1.ref ? "Kai's Harlow return, the one Tom has the tracking for" : "one of Kai's Harlow returns";
  return `That cancelled ${r}, ${what}. A cancelled booking cannot be brought back, so press Put this step back to the start (on the right) and leave ${r} alone.`;
}

/** Book Sarah's return to Brightwater, exactly as asked, once. */
export function returnStep() {
  return (ctx: StepCtx): CheckResult => {
    const s = seededSlip(ctx, []);
    if (s) return fail(s);
    const live = mine(ctx).filter(booked);
    if (!of(ctx, "courierBooked").length && !live.length) {
      /* the page's own list of problems: one fixed since goes from here too */
      const err = evs(ctx).filter((e) => e.type === "courierFormError" || e.type === "courierFormFixed").pop();
      if (!err) return pending();
      if (err.type === "courierFormError") return pending(err.message);
      return err.type === "courierFormFixed" && err.left ? pending(err.left) : quiet();
    }
    const right = live.filter((b) => returnReason(b) === null);
    const wrong = live.filter((b) => returnReason(b) !== null);
    if (right.length > 1) return fail(`${andList(right.map((b) => b.ref))} are both booked for the same return: Hopwell would send two vans and charge twice. Cancel one of them in My bookings.`);
    if (right.length === 1 && wrong.length) return fail(`${wrong[0].ref} is still booked as well, and it is wrong: ${returnReason(wrong[0])!.replace(`${wrong[0].ref} `, "it ")} Cancel ${wrong[0].ref} in My bookings, so only ${right[0].ref} is live.`);
    if (right.length === 1) return pass();
    if (!wrong.length) return pending(`Cancelled. Now book the return again: Book a collection.`);
    return fail(`${returnReason(wrong[wrong.length - 1])} ${REBOOK}`);
  };
}

/** Cancel the second of Kai's two Harlow bookings, keeping the first. */
export function duplicateStep() {
  return (ctx: StepCtx): CheckResult => {
    const all = ctx.web?.bookings ?? [];
    const k1 = all.find((b) => b.ref === D.KAI_1.ref);
    const k2 = all.find((b) => b.ref === D.KAI_2.ref);
    if (!k1 || !k2) return pending("Kai's two bookings are not in My bookings. Press Put this step back to the start, on the right.");
    if (k1.status === "cancelled" && k2.status === "cancelled") return fail(`Both of Kai's bookings are cancelled now, so nobody collects the Harlow return. A cancelled booking cannot be brought back: press Put this step back to the start, and cancel only the later one, ${D.KAI_2.ref}.`);
    if (k1.status === "cancelled") return fail(`That cancelled ${D.KAI_1.ref}, the first booking, whose tracking number Tom already has. Daniel asked to keep it and cancel the later one, ${D.KAI_2.ref} (booked at ${new Date(D.KAI_2.bookedAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}). A cancelled booking cannot be brought back: press Put this step back to the start.`);
    const s = seededSlip(ctx, [D.KAI_2.ref]);
    if (s) return fail(s);
    if (of(ctx, "courierBooked").length) return fail("That made a new booking, so there is still a spare collection. This step only cancels Kai's second booking: cancel the new one in My bookings too.");
    if (k2.status === "cancelled") return pass();
    return pending();
  };
}

/** The new Bright Cafe booking, if made. */
const cafeNew = (ctx: StepCtx) => mine(ctx).filter((b) => booked(b) && b.deliver.postcode === D.CAFE.deliver.postcode);

/** Why a rebooking of the samples is not the same job on the new day, or null. */
export function cafeReason(b: CourierBooking): string | null {
  const c = D.CAFE;
  if (b.date !== D.D2) return b.date === D.D1 ? `${b.ref} is still collected on ${D.D1_SAYS}, so it would arrive on ${D.D2_SAYS}, when Bright Cafe are closed. Sarah asked for a collection on ${D.D2_SAYS}.` : `${b.ref} is for ${shortDay(b.date)}. Sarah asked for ${D.D2_SAYS}.`;
  if (b.collect.name !== c.collect.name) return `${b.ref} is collected from ${b.collect.name.replace(/^Northfield Supplies, /, "")}. The samples are at Reception, as before: everything else stays the same.`;
  if (b.parcels !== c.parcels || b.weightKg !== c.weightKg) return `${b.ref} is ${b.parcels} x ${b.weightKg} kg. The samples are 1 parcel of 4 kg, as before: everything else stays the same.`;
  if (b.size !== c.size) return `${b.ref} is ${sizeOf(b.size)?.label}. The samples were Small: everything else stays the same.`;
  if (b.service !== c.service) return `${b.ref} is ${serviceOf(b.service)}. The samples were Next day: everything else stays the same.`;
  if (refNorm(b.reference) !== refNorm(c.reference)) return `${b.ref}'s reference says "${b.reference}". Keep Sarah's reference, ${c.reference}: everything else stays the same.`;
  return null;
}

/** Move the samples to the next day: cancel the booking and book it again. */
export function cafeStep() {
  return (ctx: StepCtx): CheckResult => {
    const s = seededSlip(ctx, [D.CAFE.ref]);
    if (s) return fail(s);
    const old = (ctx.web?.bookings ?? []).find((b) => b.ref === D.CAFE.ref);
    const fresh = cafeNew(ctx);
    if (fresh.length > 1) return fail(`${andList(fresh.map((b) => b.ref))} are all booked for the samples: Hopwell would come more than once and charge each time. Cancel the extra in My bookings.`);
    const n = fresh[0];
    if (n && old?.status === "booked") return fail(`${n.ref} is booked, but the old booking, ${D.CAFE.ref}, is still live too: a driver would still come on ${D.D1_SAYS}, and you would pay for both. Cancel ${D.CAFE.ref} in My bookings.`);
    if (n) {
      const r = cafeReason(n);
      return r ? fail(`${r} ${REBOOK}`) : pass();
    }
    if (old?.status === "cancelled") return pending(`${D.CAFE.ref} is cancelled. Now book it again for ${D.D2_SAYS}: Book again, beside it in My bookings, fills in the rest for you.`);
    return pending();
  };
}

const digits = (s: string) => s.replace(/\D/g, "");

/** Why the email to Sarah would be refused, or null. `held`: Send is
 *  keeping it back, draft open, so the reason says how to put it right. */
function trackingReason(ctx: StepCtx, sent: Sent, held = false): string | null {
  const n = cafeNew(ctx).find((b) => cafeReason(b) === null);
  if (!n) return "There is no new booking for the samples to send. Go back a step and book them again for the new day first.";
  const r = recipientsReason(sent, { to: [D.ADDR.sarah] }, ctx.mail?.contacts.map((c) => c.address));
  if (r) return r;
  if (sent.mode === "forward" && sent.forwardOf === `hw-ok-${n.ref}`) return null;
  const text = `${sent.subject} ${sent.ownBody}`;
  if (sent.mode === "forward" && sent.forwardOf === `hw-ok-${D.CAFE.ref}`) return `That ${held ? "forwards" : "forwarded"} the confirmation for ${D.CAFE.ref}, the booking you cancelled. Forward the one for ${n.ref}, or write the new tracking number in a reply.`;
  if (digits(text).includes(digits(n.tracking))) return null;
  if (digits(text).includes(digits(D.CAFE.tracking))) return `That gives ${D.CAFE.tracking}, the old tracking number: that booking is cancelled, so Bright Cafe would track nothing. ${held ? `Change it to the new one, ${n.tracking}.` : `The new one is ${n.tracking}.`}`;
  if (text.includes(n.ref)) return `That gives the booking reference, ${n.ref}, which is for Hopwell's site. Sarah asked for the tracking number, which Bright Cafe can follow: ${n.tracking}.`;
  return `Your message does not give the new tracking number. It is on the confirmation page and in Hopwell's email: ${n.tracking}.`;
}

/** Email Sarah the new tracking number (a reply, or the confirmation forwarded). */
export function trackingStep() {
  return (ctx: StepCtx): CheckResult => {
    const sent = of(ctx, "mailSent").pop();
    if (!sent) {
      /* Send was pressed and the step kept it back (trackingHold): say why */
      const held = lastHeld(ctx);
      return held ? fail(held) : pending();
    }
    const r = trackingReason(ctx, sent);
    if (r) return fail(r);
    const n = cafeNew(ctx).find((b) => cafeReason(b) === null);
    return n && sent.mode === "forward" && sent.forwardOf === `hw-ok-${n.ref}` ? pass("Forwarding Hopwell's confirmation sends every detail at once.") : pass();
  };
}

/** For the tracking step's holdSend: an email the step would refuse is kept
 *  back when Send is pressed, draft open, saying what to change. */
export function trackingHold() {
  return (ctx: StepCtx, draft: SendPreview): string | null => {
    const s = asSent(draft);
    const r = trackingReason(ctx, s, true);
    if (!r) return null;
    /* the cancelled booking's confirmation, forwarded: this draft cannot become the right one */
    const discard = s.mode === "forward" && s.forwardOf === `hw-ok-${D.CAFE.ref}`;
    return `Not sent yet. ${r}${discard ? " Press Discard on this one first." : ""}`;
  };
}

/* ── Lesson 5: the desk phone ──────────────────────────────────────── */

const heard = (ctx: StepCtx, id: string) => of(ctx, "voicemailHeard").some((e) => e.id === id) || !!ctx.teams?.voicemails?.find((v) => v.id === id && v.heard);

/** Play a voicemail to the end. */
export function listenStep(vm: Voicemail) {
  return (ctx: StepCtx): CheckResult => {
    if (of(ctx, "voicemailHeard").some((e) => e.id === vm.id)) return pass();
    const other = of(ctx, "voicemailHeard").pop() ?? of(ctx, "voicemailPlayed").pop();
    if (other && other.id !== vm.id) return pending(`That is ${other.name}'s message. Play ${vm.name}'s.`);
    if (of(ctx, "voicemailPlayed").some((e) => e.id === vm.id)) return pending("Let it play to the end: the transcript fills in as it goes.");
    return pending();
  };
}

/** The number in a message, read the way a person would check it. */
export function numberSlip(text: string, want: string, who: string): string | null {
  const w = digits(want);
  const found = (text.match(/0[\d\s-]{8,15}\d/g) ?? []).map(digits).filter((d) => d.length >= 9 && d.length <= 12);
  if (found.includes(w)) return null;
  const got = found.find((d) => d.length === w.length) ?? found[0];
  if (!got) return `Your message does not give ${who}'s number, so the call cannot be returned without hunting for it. Add it, exactly: ${want}.`;
  const show = (d: string) => (d.length === 11 ? `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7)}` : d);
  if (got.length !== w.length) return `The number says ${show(got)}, which has ${got.length} digits: ${who}'s has ${w.length}. Check it against the message: ${want}.`;
  const diff = [...w].map((ch, i) => (ch !== got[i] ? i : -1)).filter((i) => i >= 0);
  if (diff.length === 2 && diff[1] === diff[0] + 1 && w[diff[0]] === got[diff[1]]) return `The number says ${show(got)}: the ${got[diff[0]]} and the ${got[diff[1]]} are the wrong way round. ${who} said ${want}.`;
  return `The number says ${show(got)}, but ${who} said ${want}. One wrong digit and the call goes to a stranger: check it against the transcript.`;
}

export interface PhoneSpec {
  vm: Voicemail;
  /** Who the message is for. */
  to: string;
  toName: string;
  /** Must be heard before the email goes. */
  mustHear?: boolean;
  subject: { re: RegExp[]; example: string };
  says: Say[];
  example: string;
}

const VAGUE_SUBJECT = /^(re:\s*)?(phone )?(message|call|voicemail|msg|urgent|fyi|hi|hello|phone call|missed call|call back|for you|important)[.!]?$/i;

/** Why the phone message email would be refused, or null. `held`: Send is
 *  keeping it back, draft open, so the reason says how to put it right. */
function phoneReason(ctx: StepCtx, sent: Sent, spec: PhoneSpec, held = false): string | null {
  if (spec.mustHear && !heard(ctx, spec.vm.id)) return held ? `${spec.vm.name}'s message has not been played to the end yet. Play it first (Calls, then Voicemail), so nothing in it is missed, then press Send.` : `That went before ${spec.vm.name}'s message was heard. Play it to the end first (Calls, then Voicemail), so nothing in it is missed, then send it again.`;
  if (sent.mode !== "new") return `That ${held ? "is" : "was"} a ${sent.mode === "reply" ? "reply" : sent.mode === "replyAll" ? "reply to all" : "forward"}, so it is joined to another email. A phone message is a new email: press New mail.`;
  const all = [...sent.to, ...sent.cc, ...sent.bcc].map((a) => a.toLowerCase());
  if (!all.includes(spec.to)) {
    const other = all[0];
    const name = ctx.mail?.contacts.find((c) => c.address.toLowerCase() === other)?.name ?? other;
    const first = spec.toName.split(" ")[0];
    if (held) return `This would go to ${name}. ${spec.vm.name} asked for ${spec.toName}: the message is ${first}'s to act on. Take ${name} off and put ${spec.toName} in To.`;
    return `That went to ${name}. ${spec.vm.name} asked for ${spec.toName}: the message is ${first}'s to act on. Send it to ${spec.toName}.`;
  }
  const r = recipientsReason(sent, { to: [spec.to] }, ctx.mail?.contacts.map((c) => c.address));
  if (r) return r;
  const subj = sent.subject.trim();
  if (!subj) return `There is no subject. Say who and what, so ${spec.toName.split(" ")[0]} knows before opening it: for example, ${spec.subject.example}.`;
  if (VAGUE_SUBJECT.test(subj) || !spec.subject.re.every((x) => x.test(subj))) return `The subject says "${subj}". Say who called and what about, so ${spec.toName.split(" ")[0]} knows before opening it: for example, ${spec.subject.example}.`;
  const num = numberSlip(sent.ownBody, spec.vm.number, spec.vm.name.split(" ")[0]);
  if (num) return num;
  return bodyReason(sent.ownBody, spec.says, spec.example);
}

/** Pass a phone message on by email: to the right person, saying all of it. */
export function phoneMessageStep(spec: PhoneSpec) {
  return (ctx: StepCtx): CheckResult => {
    const sent = of(ctx, "mailSent").pop();
    if (!sent) {
      /* Send was pressed and the step kept it back (phoneMessageHold): say why */
      const held = lastHeld(ctx);
      return held ? fail(held) : pending();
    }
    const r = phoneReason(ctx, sent, spec);
    return r ? fail(r) : pass();
  };
}

/** For a phone message step's holdSend: an email the step would refuse is
 *  kept back when Send is pressed, draft open, saying what to change. */
export function phoneMessageHold(spec: PhoneSpec) {
  return (ctx: StepCtx, draft: SendPreview): string | null => {
    const s = asSent(draft);
    const r = phoneReason(ctx, s, spec, true);
    if (!r) return null;
    /* a reply or a forward: this draft cannot become a new email */
    return `Not sent yet. ${r}${s.mode !== "new" ? " Press Discard on this one first." : ""}`;
  };
}

/* ── emails in Lesson 2 ────────────────────────────────────────────── */

/** Ask Tom for a credit note for the 2 missing pallets. */
export const TOM_CREDIT: ComposeSpec = {
  mode: "reply",
  source: { id: D.MAIL_TOM_2291.id, desc: "Tom's email with invoice HP-2291", sender: D.ADDR.tom },
  want: { to: [D.ADDR.tom] },
  body: {
    says: [
      { re: /credit/i, need: "ask for a credit note" },
      { re: /short|missing|not (arrive|deliver|receiv)|(2|two) pallets|only (10|ten)|(10|ten) (pallets )?(arrived|delivered|received|came)/i, need: "say what was wrong (2 of the 12 pallets did not arrive)" },
      { re: /115\.20/, need: "give the amount, £115.20 with VAT" },
    ],
    example: "Hi Tom, invoice HP-2291 bills 12 pallets, but only 10 arrived on 28 November (DN-77812). Please send a credit note for the 2 missing pallets, £115.20 with VAT.",
  },
};

/** Tell Priya what was found, flagging the changed bank details. */
export const PRIYA_SUMMARY: ComposeSpec = {
  mode: "reply",
  source: { id: D.MAIL_CHECK.id, desc: "Priya's email about the three invoices", sender: D.ADDR.priya },
  want: { to: [D.ADDR.priya] },
  body: {
    says: [
      { re: /KF-?\s?1175|kent/i, need: "say what you decided on Kent Flour's KF-1175" },
      { re: /HP-?\s?2291|harlow/i, need: "say what you decided on Harlow's HP-2291" },
      { re: /BW-?\s?5561|brightwater/i, need: "say what you decided on Brightwater's BW-5561" },
      { re: /bank/i, need: "flag that Brightwater's invoice asks to be paid into new bank details" },
      { re: /phon|call|ring/i, need: "say the new bank details need checking by phone, on the number we already have" },
    ],
    example: "Hi Priya, KF-1175 is fine: approve. HP-2291: 2 pallets short, so pay 576.00 and hold 115.20; I've asked Tom for a credit note. BW-5561 charges 18.50 a case against 18.00 on the PO, so pay 648.00 and hold 18.00. Also, BW-5561 asks us to pay into new bank details. Please check them by phone, on the number we already have for Brightwater, before paying.",
  },
};

/** The slip that matters most: bank details changed, or checked, on the invoice's word. */
function bankSlip(t: string): string | null {
  if (/\b(i('ve| have)?|we('ve| have)?)\s+(updated|changed|amended|put in)\b[^.]*bank/i.test(t)) return "Never change a supplier's bank details because an invoice or an email says so: that is exactly how invoice fraud works. Leave them as they are, and say they need checking by phone, on the number we already have for Brightwater.";
  if (/(number|phone)\s+(on|in|from)\s+(the|their)\s+invoice/i.test(t)) return "Do not ring the number on the invoice: if the invoice is a fake, so is its number. Check by phone on the number we already have for Brightwater.";
  return null;
}

/** The Priya summary. The bank slip is named first, before anything the message leaves out. */
export function priyaSummaryStep() {
  const base = composeStep(PRIYA_SUMMARY, (_ctx, sent: Sent) => bankSlip(sent.ownBody));
  return (ctx: StepCtx): CheckResult => {
    const sends = of(ctx, "mailSent");
    const last = sends[sends.length - 1];
    const slip = last ? bankSlip(last.ownBody) : null;
    return slip ? fail(slip) : base(ctx);
  };
}

/** For the Priya summary's holdSend: kept back at Send while the step would
 *  refuse it, the bank slip named first, as the check does. */
export function priyaSummaryHold() {
  const base = composeHold(PRIYA_SUMMARY);
  return (ctx: StepCtx, draft: SendPreview): string | null => {
    const slip = bankSlip(draft.ownBody ?? "");
    return slip ? `Not sent yet. ${slip}` : base(ctx, draft);
  };
}
