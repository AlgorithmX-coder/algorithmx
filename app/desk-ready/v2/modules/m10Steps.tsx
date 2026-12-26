"use client";

/* Module 10 Do-it steps: admin in practice, on the ONE remembered practice
 * computer (desk2:pc). Pure data plus the pure checks from m10Checks.ts.
 *
 * Lesson 1 opens Harlow's invoice from Priya's email and the purchase order
 * from the team library, both in Edge, puts them in windows of their own,
 * snaps them side by side and logs the invoice. Lesson 2 checks three
 * invoices against their orders and delivery notes (one right, one short,
 * one over the agreed price with new bank details), decides each in the
 * Invoice log, asks Harlow for a credit note and tells Priya. Lesson 3 does
 * the week's timesheet, books holiday on the HR site and claims November's
 * expenses from photos of receipts. Lesson 4 books, cancels and rebooks on a
 * courier's site and sends on the new tracking number. Lesson 5 takes two
 * voicemails off the desk phone and passes each on by email. Each lesson's
 * first step lays out its own files, so it can be played on its own. */

import type { DoIt, PaperDoc as DeskPaper, SimStep } from "../shell/types";
import type { FileNeed, Needs } from "../win11/ensure";
import { readWorkbook } from "../win11/excel/file";
import { workbookOut } from "../win11/excel/workbook";
import { HR_HOME } from "../win11/edge/edgeController";
import { HW_BOOKINGS, HW_HOME } from "../win11/edge/courier/courierData";
import { writePaper, type PaperDoc } from "../win11/edge/paper";
import { longDay } from "../win11/web/leave";
import { STORY_DAY } from "./xlChecks";
import { savedStep } from "./xlMaths";
import { composeHold, composeStep } from "./m1Checks";
import * as D from "./m10Data";
import {
  CLAIM_ROW2,
  CLAIM_ROW3,
  CLAIM_ROW4,
  INVOICE_ATT,
  LOG_ROW5,
  LOG_ROW6,
  LOG_ROW7,
  LOG_ROW8,
  TOM_CREDIT,
  cafeStep,
  claimScan,
  colFillStep,
  duplicateStep,
  holidayStep,
  hoursSpec,
  invoiceInEdgeStep,
  listenStep,
  overtimeSpec,
  phoneMessageHold,
  phoneMessageStep,
  poOpenStep,
  priyaSummaryHold,
  priyaSummaryStep,
  returnStep,
  rowsStep,
  sideBySideStep,
  tabWindowStep,
  trackingHold,
  trackingStep,
  type PhoneSpec,
} from "./m10Checks";

const at = (y: number, mo: number, d: number, h = 9, mi = 0) => new Date(y, mo - 1, d, h, mi).getTime();
const NOW = D.NOW;
const out = (name: string, content: string) => workbookOut(readWorkbook(name, content, STORY_DAY).wb, STORY_DAY);
const ukAt = (s: string, h = 9) => {
  const [d, m, y] = s.split("/").map(Number);
  return at(y, m, d, h);
};
const paperFile = (path: string, doc: PaperDoc): FileNeed => ({ path, content: writePaper(doc), modified: "date" in doc && /^[0-9]{2}[/][0-9]{2}[/][0-9]{4}$/.test(doc.date) ? ukAt(doc.date, 10) : NOW, fresh: true });
const PAPER = D.PAPER_FILES.map(([p, d]) => paperFile(p, d));
const ACCOUNT_FOLDERS = [D.PO_DIR, D.DN_DIR, D.INV_DIR];

/* ── 1. Reading a PO and an invoice ────────────────────────────────── */

const LOG_START_1 = out(D.LOG_NAME, D.LOG_L1);
const L1_NEEDS: Needs = {
  folders: ACCOUNT_FOLDERS,
  files: [...PAPER, { path: D.LOG, content: D.LOG_L1, modified: at(2026, 11, 30, 16, 12), fresh: true, meta: { by: "Priya Shah" } }],
  messages: [D.MAIL_2318],
};

export const READ_DO: DoIt = {
  format: "An invoice next to its order",
  intro: "Harlow Packaging have sent their invoice for the boxes. Open it next to the purchase order it is for, so you can check one against the other line by line, then log it the way Accounts does.",
  steps: [
    {
      kind: "sim",
      id: "m10-read-open",
      say: `Priya has sent Harlow's invoice. In Outlook, open her email "Harlow invoice HP-2318 to log". Press the small arrow on ${INVOICE_ATT} and choose Open in Microsoft Edge.`,
      hints: ["Clicking the attachment shows a preview inside Outlook. Open in Microsoft Edge puts it in a window you can move and put next to another.", `Open Priya's email, find ${INVOICE_ATT} under the subject, press the small down arrow on it and choose Open in Microsoft Edge.`],
      didIt: `I opened Priya's email, pressed the arrow on ${INVOICE_ATT} and chose Open in Microsoft Edge.`,
      done: "The invoice is open in Edge, a copy of it saved in Downloads.",
      seed: { open: ["outlook"], maximise: true, closeExcel: true, closeEdge: true, closeWord: true, needs: L1_NEEDS },
      showMe: `outlook.msg.${D.MAIL_2318.id}`,
      perform: [
        { action: "openMail", arg: D.MAIL_2318.id },
        { action: "openAttachment", arg: { id: D.MAIL_2318.id, name: INVOICE_ATT } },
      ],
      commit: "auto",
      check: invoiceInEdgeStep(),
    },
    {
      kind: "sim",
      id: "m10-read-po",
      say: "The invoice says it is for order 4436. Open File Explorer from the taskbar, go to Northfield Supplies > Operations Team - Documents > Accounts > Purchase orders, and double-click 2026-11-23 Purchase order PO 4436. It opens in Edge, in a new tab.",
      hints: ["An invoice always quotes our order number, under PO number. That tells you which order to check it against.", "Open File Explorer. On the left choose Northfield Supplies, then Operations Team - Documents, Accounts, Purchase orders. Double-click the one ending PO 4436."],
      didIt: "I opened Accounts > Purchase orders in File Explorer and double-clicked PO 4436.",
      done: "The order opened as a second tab, beside the invoice.",
      showMe: "taskbar.explorer",
      perform: [{ action: "openFile", arg: D.FILES.po4436 }],
      commit: "auto",
      check: poOpenStep(),
    },
    {
      kind: "sim",
      id: "m10-read-tab",
      say: "Tabs show one page at a time. Give the order a window of its own: in Edge, right-click the PO 4436 tab and choose Move tab to new window.",
      hints: ["Each window can go on its own half of the screen; tabs inside one window cannot.", "Right-click the tab along the top of Edge that says 2026-11-23 Purchase order PO 4436, then choose Move tab to new window."],
      didIt: "I right-clicked the PO 4436 tab and chose Move tab to new window.",
      done: "Two windows now: the invoice in one, the order in the other.",
      showMe: "edge.tab.1",
      perform: [{ action: "edgeMoveTab", arg: "PO 4436" }],
      commit: "auto",
      check: tabWindowStep(),
    },
    {
      kind: "sim",
      id: "m10-read-snap",
      say: "Now put them side by side. Click the invoice window, then click Windows + Left below the practice desktop: it fills the left half. Then pick the order in Snap Assist (or click it, then click Windows + Right).",
      hints: ["Windows + Left and Windows + Right snap a window to half the screen. Snap Assist then offers your other windows for the empty half.", "Click on the invoice, then click the Windows + Left key in the row below the practice desktop. In the thumbnails that appear on the right, click PO 4436. Pressing the real keys here would move your own browser window instead. At work, you hold the Windows key and press Left."],
      didIt: "I clicked the invoice, clicked Windows + Left below the practice desktop, then chose PO 4436 in Snap Assist.",
      done: "Side by side: read across, line by line. Same item, same quantity, same price.",
      showMe: "keys.snapLeft",
      keyNote: "Windows + Left / Windows + Right",
      perform: [
        { action: "snapWindow", arg: { match: "HP-2318", side: "left" } },
        { action: "snapAssist", arg: { match: "PO 4436" } },
      ],
      commit: "auto",
      check: sideBySideStep(),
    },
    {
      kind: "sim",
      id: "m10-read-log",
      say: "They match: 20 packs at 21.60, as ordered. Log it. Open Accounts > Invoice log, and on row 5 type the invoice's details from B5 to H5: Supplier, Invoice no, PO no, Net, VAT, Gross and Due date. Then press Ctrl+S.",
      hints: ["Net is before VAT, VAT is the VAT in pounds, Gross is the total to pay. The due date is when it must be paid, not the date on the invoice.", "In File Explorer, open Accounts and double-click Invoice log. Click B5 and type: Harlow Packaging, Tab, HP-2318, Tab, 4436, Tab, 432, Tab, 86.40, Tab, 518.40, Tab, 31/12/2026, Enter. Then Ctrl+S."],
      didIt: "I opened the Invoice log and typed Harlow Packaging, HP-2318, 4436, 432.00, 86.40, 518.40 and 31/12/2026 on row 5, then pressed Ctrl+S.",
      done: "Logged: Accounts can see what is owed, to whom and by when.",
      showMe: "excel.col.B",
      perform: [
        { action: "openFile", arg: D.LOG },
        { action: "typeCells", arg: { start: "B5", rows: [["Harlow Packaging", "HP-2318", 4436, 432, 86.4, 518.4, "31/12/2026"]] } },
        { action: "excelSave" },
      ],
      commit: "auto",
      check: savedStep(rowsStep({ path: D.LOG, sheet: D.LOG_SHEET, start: LOG_START_1, fields: LOG_ROW5 }), D.LOG, "the Invoice log"),
    },
  ],
};

/* ── 2. Checking an invoice against a delivery ─────────────────────── */

const LOG_START_2 = out(D.LOG_NAME, D.LOG_L2);
const L2_NEEDS: Needs = {
  folders: ACCOUNT_FOLDERS,
  files: [...PAPER, { path: D.LOG, content: D.LOG_L2, modified: at(2026, 12, 3, 15, 40), fresh: true, meta: { by: "Priya Shah" } }],
  messages: [D.MAIL_CHECK, D.MAIL_TOM_2291],
};
const LOG_CELLS = (rows: number[]) => rows.flatMap((r) => ["E", "F", "G", "I", "J", "K", "L"].map((c) => `${D.LOG_SHEET}!${c}${r}`));

const MATCH_CARD: DeskPaper = {
  label: "Three-way match",
  title: "Accounts' card: checking an invoice",
  body: (
    <div style={{ display: "grid", gap: 6, fontSize: "0.92em" }}>
      <b>Before you approve an invoice, check three things:</b>
      <div>1. The order (PO): what we agreed to buy, and at what price.</div>
      <div>2. The delivery note: what really came, signed for at goods-in.</div>
      <div>3. The invoice: what they want paying for.</div>
      <div style={{ borderTop: "1px solid #c9c4b8", paddingTop: 6 }}>
        <b>Approve</b> when all three agree. <b>Part hold</b> when only part is wrong: pay the rest, hold back the part. <b>Hold</b> only when none of it can be paid.
      </div>
      <div>Pay and Hold both include VAT.</div>
      <div>New bank details on an invoice: never change them without a phone check, on the number we already have.</div>
    </div>
  ),
};

export const MATCH_DO: DoIt = {
  format: "Three invoices to check",
  intro: "Before Accounts pays anything, someone checks each invoice against the order and the delivery note. Priya has three for you: decide each one in the Invoice log, then write to the people who need to know.",
  steps: [
    {
      kind: "sim",
      id: "m10-match-kent",
      say: "Start with Kent Flour Mills. From Accounts, open the invoice KF-1175, its order PO 4441 and its delivery note DN-40912, and the Invoice log. On row 6 type the Net, VAT and Gross from the invoice (E6 to G6), then Approve, Pay and Hold (I6 to K6) if all three agree.",
      hints: ["Read across: 40 sacks ordered at 14.20, 40 delivered and signed for, 40 billed at 14.20. Flour is zero-rated, so its VAT is 0.", "Type 568, 0 and 568 in E6, F6 and G6. In I6 type Approve, in J6 568 and in K6 0."],
      didIt: "I opened KF-1175, PO 4441 and DN-40912, and typed 568, 0, 568, Approve, 568 and 0 on row 6.",
      done: "All three agree, so it is approved in full.",
      seed: { open: [`explorer:${D.ACCOUNTS}`], closeExcel: true, closeEdge: true, closeWord: true, needs: L2_NEEDS },
      showMe: `explorer.item.Invoices to check`,
      paper: [MATCH_CARD],
      perform: [
        { action: "openFile", arg: D.FILES.kf1175 },
        { action: "openFile", arg: D.FILES.po4441 },
        { action: "openFile", arg: D.FILES.dn40912 },
        { action: "openFile", arg: D.LOG },
        { action: "typeCells", arg: { start: "E6", rows: [[568, 0, 568]] } },
        { action: "typeCells", arg: { start: "I6", rows: [["Approve", 568, 0]] } },
      ],
      commit: "auto",
      check: rowsStep({ path: D.LOG, sheet: D.LOG_SHEET, start: LOG_START_2, fields: LOG_ROW6, allow: LOG_CELLS([7, 8]) }),
    },
    {
      kind: "sim",
      id: "m10-match-harlow",
      say: "Now Harlow's HP-2291. Open it with PO 4417 and delivery note DN-77812, and read what Sarah wrote on the note. On row 7 put the Decision, what to Pay and what to Hold (both with VAT), and a short Note.",
      hints: ["Billed for 12, but Sarah counted 10 in. The 10 that came are fine, so pay for those; hold back only the 2 that never arrived. Pay and Hold include VAT.", "10 x 48.00 = 480.00, plus VAT 96.00 = 576.00 to pay. 2 x 48.00 = 96.00, plus VAT 19.20 = 115.20 to hold. Type Part hold, 576, 115.20 and a note in I7 to L7."],
      didIt: "I opened HP-2291, PO 4417 and DN-77812, and typed Part hold, 576.00, 115.20 and a note about the 2 missing pallets on row 7.",
      done: "Part hold: Harlow are paid for what came, and the shortage waits for a credit note.",
      showMe: "excel.col.I",
      perform: [
        { action: "openFile", arg: D.FILES.hp2291 },
        { action: "openFile", arg: D.FILES.po4417 },
        { action: "openFile", arg: D.FILES.dn77812 },
        { action: "typeCells", arg: { start: "I7", rows: [["Part hold", 576, 115.2, "2 pallets short (DN-77812). Credit note asked for."]] } },
      ],
      commit: "auto",
      check: rowsStep({ path: D.LOG, sheet: D.LOG_SHEET, start: LOG_START_2, fields: LOG_ROW7, allow: LOG_CELLS([6, 8]) }),
    },
    {
      kind: "sim",
      id: "m10-match-bright",
      say: "Last, Brightwater's BW-5561, with PO 4438 and delivery note BWD-2207. Compare the price on the invoice with the price on the order. On row 8 put the Decision, Pay, Hold and a Note, then press Ctrl+S.",
      hints: ["All 30 cases came, but the invoice charges 18.50 a case and the order agreed 18.00. Pay the agreed price; hold back the difference. Both with VAT.", "30 x 18.00 = 540.00, plus VAT 108.00 = 648.00 to pay. 30 x 0.50 = 15.00, plus VAT 3.00 = 18.00 to hold. Type Part hold, 648, 18 and a note in I8 to L8, then Ctrl+S."],
      didIt: "I opened BW-5561, PO 4438 and BWD-2207, typed Part hold, 648.00, 18.00 and a note about the price on row 8, and pressed Ctrl+S.",
      done: "Paid at the price we agreed. And did you see the red box on the invoice? New bank details: that is next.",
      showMe: "excel.col.I",
      perform: [
        { action: "openFile", arg: D.FILES.bw5561 },
        { action: "openFile", arg: D.FILES.po4438 },
        { action: "openFile", arg: D.FILES.dnBw2207 },
        { action: "typeCells", arg: { start: "I8", rows: [["Part hold", 648, 18, "Charged 18.50 a case, PO 4438 says 18.00."]] } },
        { action: "excelSave" },
      ],
      commit: "auto",
      check: savedStep(rowsStep({ path: D.LOG, sheet: D.LOG_SHEET, start: LOG_START_2, fields: [...LOG_ROW6, ...LOG_ROW7, ...LOG_ROW8], explain: true }), D.LOG, "the Invoice log"),
    },
    {
      kind: "sim",
      id: "m10-match-tom",
      say: "Ask Harlow to put HP-2291 right. In Outlook, open Tom Hale's email with the invoice and press Reply. Say what was short, ask for a credit note, and give the amount with VAT. Send.",
      hints: ["A credit note is the supplier's way of taking money off an invoice. Ask for one for exactly what is in dispute.", "Reply to Tom: invoice HP-2291 bills 12 pallets, only 10 arrived (DN-77812). Please send a credit note for the 2 missing pallets, 115.20 with VAT."],
      didIt: "I replied to Tom asking for a credit note for the 2 missing pallets, 115.20 with VAT.",
      done: "Tom knows exactly what is wrong and what you need.",
      showMe: `outlook.msg.${D.MAIL_TOM_2291.id}`,
      perform: [
        { action: "openMail", arg: D.MAIL_TOM_2291.id },
        { action: "reply" },
        { action: "typeBody", arg: "Hi Tom,\n\nInvoice HP-2291 bills 12 pallets of pallet wrap, but only 10 arrived on 28 November (delivery note DN-77812). Please send a credit note for the 2 missing pallets, £115.20 including VAT.\n\nThanks,\nJordan" },
        { action: "sendMail" },
      ],
      commit: "auto",
      check: composeStep(TOM_CREDIT),
      holdSend: composeHold(TOM_CREDIT),
    },
    {
      kind: "sim",
      id: "m10-match-priya",
      say: "Tell Priya what you found. Reply to her email about the three invoices: your decision on each, and flag that Brightwater's invoice asks to be paid into new bank details, which need checking by phone before anything is paid.",
      hints: ["New bank details on an invoice are how invoice fraud works: a fake invoice, or a real one changed. The check is a phone call to the number you already have, never the one on the invoice.", "Reply to Priya: KF-1175 approve; HP-2291 part hold, 2 pallets short, credit note asked for; BW-5561 part hold, price over the PO. Brightwater's invoice has new bank details: please check by phone on the number we already have."],
      didIt: "I replied to Priya with the three decisions and flagged Brightwater's new bank details for a phone check.",
      done: "Priya can pay with confidence, and the bank change gets checked before a penny goes.",
      showMe: `outlook.msg.${D.MAIL_CHECK.id}`,
      perform: [
        { action: "openMail", arg: D.MAIL_CHECK.id },
        { action: "reply" },
        { action: "typeBody", arg: "Hi Priya,\n\nKF-1175 (Kent Flour): all correct, approve.\nHP-2291 (Harlow): 2 pallets short, so pay £576.00 and hold £115.20. I've asked Tom for a credit note.\nBW-5561 (Brightwater): charged £18.50 a case against £18.00 on the PO, so pay £648.00 and hold £18.00.\n\nAlso, BW-5561 asks us to pay into new bank details. Please check them by phone, on the number we already have for Brightwater, before paying.\n\nThanks,\nJordan" },
        { action: "sendMail" },
      ],
      commit: "auto",
      check: priyaSummaryStep(),
      holdSend: priyaSummaryHold(),
    },
  ],
};

/* ── 3. Timesheets, holidays and expenses ──────────────────────────── */

const TS_START = out("Timesheet.xlsx", D.TS_BOOK);
/* The timesheet as the overtime step starts it: as it came, with the hours
 * in F2:F6. Do it for me puts it back to this first (keeping any right
 * hours, however they were written), so whatever a learner left in it (a
 * fill dragged on into the Total in G7) cannot stop it finishing. */
const HOURS_ROWS = [2, 3, 4, 5, 6];
const OVER_START: Record<string, string> = {
  ...Object.fromEntries(Object.entries(TS_START.sheets.find((s) => s.name === D.TS_SHEET)!.cells).map(([a, c]) => [a, c.raw])),
  ...Object.fromEntries(HOURS_ROWS.map((r) => [`F${r}`, `=(D${r}-C${r})*24-E${r}/60`])),
};
const HOURS_OK = Object.fromEntries(HOURS_ROWS.map((r) => [`F${r}`, D.TS_HOURS[r]]));
const EX_START = out("Expenses.xlsx", D.EX_BOOK);
const RECEIPT_NEEDS: FileNeed[] = D.RECEIPT_DOCS.map(([path, doc]) => ({ path, content: writePaper(doc), modified: at(2026, 11, 27, 18, 5), fresh: true }));
const L3_NEEDS: Needs = {
  folders: ["Documents/Timesheets", D.RECEIPTS],
  files: [
    { path: D.TIMESHEET, content: D.TS_BOOK, modified: at(2026, 11, 30, 8, 40), fresh: true },
    { path: D.EXPENSES, content: D.EX_BOOK, modified: at(2026, 11, 2, 9, 10), fresh: true },
    ...RECEIPT_NEEDS,
  ],
  messages: [D.MAIL_TIMESHEET, D.MAIL_HOLIDAY, D.MAIL_MILEAGE],
  web: { balance: D.HOL_BALANCE, teamLeave: D.TEAM_LEAVE, leave: [], freshLeave: true },
};

export const POLICY: DeskPaper = {
  label: "Expenses policy",
  title: "Northfield Supplies expenses policy (the part that matters)",
  body: (
    <div style={{ display: "grid", gap: 5, fontSize: "0.92em" }}>
      <b>Expenses policy</b>
      <div>1. Claim each month, on your claim sheet, one row per item, in date order.</div>
      <div>2. Every item needs a receipt that shows what was bought. A card slip only shows that you paid: it is not a receipt.</div>
      <div>3. If the receipt shows VAT, put the VAT in the VAT column, so we can claim it back.</div>
      <div>4. Trains at the fare paid. Your own car: 45p a mile, there and back.</div>
      <div>5. Food and drink: only on trips with a night away.</div>
      <div>6. Nothing for your own use.</div>
    </div>
  ),
};

export const ADMIN_DO: DoIt = {
  format: "Your hours, your holiday, your expenses",
  intro: "Three bits of admin every job has: the week's hours with the break taken off and the overtime worked out, three days of holiday booked without leaving the office empty, and November's expenses claimed by the rules.",
  steps: [
    {
      kind: "sim",
      id: "m10-admin-hours",
      say: "Open your timesheet: Documents > Timesheets. In F2 work out Monday's hours: =(D2-C2)*24-E2/60 (finish take away start, in hours, less the break in minutes over 60). Fill it down to F6, Friday.",
      hints: ["Excel keeps a time as part of a day, so finish minus start is a part of a day too: times 24 makes it hours. The break is in minutes, and unpaid: divide by 60 and take it off.", "Double-click the timesheet. Click F2, type =(D2-C2)*24-E2/60 and press Enter. Click F2 again and drag the small square at its corner down to F6."],
      didIt: "I typed =(D2-C2)*24-E2/60 in F2 and filled it down to F6.",
      done: "39 hours this week, with every break taken off.",
      seed: { open: ["explorer:Documents/Timesheets"], closeExcel: true, closeEdge: true, closeWord: true, needs: L3_NEEDS },
      showMe: "excel.col.F",
      perform: [
        { action: "openFile", arg: D.TIMESHEET },
        { action: "typeCell", arg: { cell: "F2", text: "=(D2-C2)*24-E2/60" } },
        { action: "fillHandle", arg: { from: "F2", to: "F6" } },
      ],
      commit: "auto",
      check: colFillStep(hoursSpec(TS_START)),
    },
    {
      kind: "sim",
      id: "m10-admin-over",
      say: "Overtime is time over the 7.5-hour day, and a short day is not minus overtime. In G2 type =MAX(0,F2-7.5), fill it down to G6, and press Ctrl+S.",
      hints: ["F2-7.5 alone gives a minus number on a short day (Friday). MAX(0, ...) picks the bigger of 0 and the answer, so it never goes below 0.", "Click G2, type =MAX(0,F2-7.5), Enter. Drag G2's small corner square down to G6. Ctrl+S."],
      didIt: "I typed =MAX(0,F2-7.5) in G2, filled it down to G6 and pressed Ctrl+S.",
      done: "2.5 hours of overtime: half an hour on Monday and 2 on Wednesday.",
      showMe: "excel.col.G",
      perform: [
        { action: "putBackCells", arg: { path: D.TIMESHEET, sheet: D.TS_SHEET, want: OVER_START, keep: HOURS_ROWS.map((r) => `G${r}`), ok: HOURS_OK } },
        { action: "typeCell", arg: { cell: "G2", text: "=MAX(0,F2-7.5)" } },
        { action: "fillHandle", arg: { from: "G2", to: "G6" } },
        { action: "excelSave" },
      ],
      commit: "auto",
      check: savedStep(colFillStep(overtimeSpec(TS_START)), D.TIMESHEET, "your timesheet"),
    },
    {
      kind: "sim",
      id: "m10-admin-holiday",
      say: `Book three days off in a row in the week of ${longDay(D.HOL_MON)}. In Edge, open Northfield HR, then Time off. Check the team calendar and your days left, click the first day and the last, and press Send request.`,
      hints: ["Only one of the office team can be off at a time, so look at who is already off that week before you choose. And you cannot book more days than you have left.", `Go to the week of ${longDay(D.HOL_MON)}. Kai is off Monday and Tuesday, so click Wednesday, then Friday, and press Send request.`],
      didIt: `I opened Time off on the HR site, chose ${longDay(D.HOL_FROM)} to ${longDay(D.HOL_TO)} and pressed Send request.`,
      done: "Three days asked for, no clash, within what you have left. Daniel will approve it.",
      seed: { open: [`edge:${HR_HOME}`], maximise: true, closeExcel: true, closeEdge: true, needs: { web: { balance: D.HOL_BALANCE, teamLeave: D.TEAM_LEAVE, leave: [], freshLeave: true }, messages: [D.MAIL_HOLIDAY] } },
      showMe: "edge.hr.book",
      perform: [{ action: "leaveBook", arg: { from: D.HOL_FROM, to: D.HOL_TO } }],
      commit: "auto",
      check: holidayStep(),
    },
    {
      kind: "sim",
      id: "m10-admin-claim",
      say: "Now November's expenses. Look at the photos in Documents > Expenses > Receipts November and the policy on your desk. Open the claim sheet in Documents > Expenses and put the claimable receipts on rows 2 and 3, in date order: Date, What for, VAT and Amount.",
      hints: ["Read each photo against the policy. One is lunch on a day trip; one is a card slip with no receipt; one card slip is the same payment as a receipt.", "Two can be claimed: the train ticket on 24 November (23.40, no VAT) and the parking receipt on 26 November (6.00, VAT 1.00). Row 2: 24/11/2026, Train to Derby, then 23.40 in E2. Row 3: 26/11/2026, Parking, 1.00 in D3, 6.00 in E3."],
      didIt: "I looked at each receipt and typed the train (24/11/2026, 23.40) on row 2 and the parking (26/11/2026, VAT 1.00, 6.00) on row 3.",
      done: "Only what the policy pays, each from a proper receipt, the VAT noted.",
      seed: { open: [`explorer:${D.RECEIPTS}`], closeExcel: true, closeEdge: true, needs: { folders: [D.RECEIPTS], files: [{ path: D.EXPENSES, content: D.EX_BOOK, modified: at(2026, 11, 2, 9, 10), fresh: true }, ...RECEIPT_NEEDS], messages: [D.MAIL_TIMESHEET, D.MAIL_MILEAGE] } },
      showMe: `explorer.item.${D.RECEIPT_FILES.parking.split("/").pop()}`,
      paper: [POLICY],
      perform: [
        { action: "openFile", arg: D.RECEIPT_FILES.train },
        { action: "openFile", arg: D.RECEIPT_FILES.parking },
        { action: "openFile", arg: D.EXPENSES },
        {
          action: "typeCells",
          arg: {
            start: "A2",
            rows: [
              ["24/11/2026", "Train to Derby, Brightwater visit", "", "", 23.4],
              ["26/11/2026", "Parking, Ashby Foods visit", "", 1, 6],
            ],
          },
        },
      ],
      commit: "auto",
      check: rowsStep({ path: D.EXPENSES, sheet: D.EX_SHEET, start: EX_START, fields: [...CLAIM_ROW2, ...CLAIM_ROW3], scan: claimScan, allow: ["A4", "B4", "C4", "D4", "E4", "A5", "B5", "C5", "D5", "E5"].map((a) => `${D.EX_SHEET}!${a}`) }),
    },
    {
      kind: "sim",
      id: "m10-admin-miles",
      say: `Daniel's email says it is ${D.MILES_EACH_WAY} miles each way to Ashby Foods. On row 4 claim the drive on 26 November: the Date, What for, the Miles there and back in C4, and the Amount in E4 at 45p a mile (=C4*0.45). Then press Ctrl+S.`,
      hints: ["Mileage is paid on the whole drive: there and back. The amount is the miles times 0.45.", `Row 4: 26/11/2026, Mileage to Ashby Foods and back, ${D.CLAIM.mileage.miles} in C4, and =C4*0.45 in E4 (it shows 17.10). Ctrl+S.`],
      didIt: `I typed 26/11/2026, the drive and ${D.CLAIM.mileage.miles} miles on row 4, =C4*0.45 in E4, and pressed Ctrl+S.`,
      done: "46.50 claimed, every penny of it backed by the policy.",
      showMe: "excel.col.C",
      paper: [POLICY],
      perform: [
        { action: "typeCells", arg: { start: "A4", rows: [["26/11/2026", "Mileage to Ashby Foods and back", D.CLAIM.mileage.miles]] } },
        { action: "typeCell", arg: { cell: "E4", text: "=C4*0.45" } },
        { action: "excelSave" },
      ],
      commit: "auto",
      check: savedStep(rowsStep({ path: D.EXPENSES, sheet: D.EX_SHEET, start: EX_START, fields: [...CLAIM_ROW2, ...CLAIM_ROW3, ...CLAIM_ROW4], scan: claimScan, explain: true }), D.EXPENSES, "your expenses claim"),
    },
  ],
};

/* ── 4. Booking systems ────────────────────────────────────────────── */

const L4_NEEDS: Needs = { messages: [D.MAIL_RETURN, D.MAIL_KAI, D.MAIL_CAFE], web: { bookings: D.SEEDED_BOOKINGS, freshBookings: true } };
/* moving the samples starts after Kai's duplicate is cancelled: putting that step back must not book it again */
const AFTER_DUP = D.SEEDED_BOOKINGS.map((b) => (b.ref === D.KAI_2.ref ? { ...b, status: "cancelled" as const } : b));

export const BOOK_DO: DoIt = {
  format: "Book, cancel and rebook a courier",
  intro: "Northfield sends parcels with Hopwell Couriers. Book a collection exactly as asked, cancel a booking made twice, move one to another day, and pass on the new tracking number.",
  steps: [
    {
      kind: "sim",
      id: "m10-book-return",
      say: `Sarah wants the returned cups collected. On Hopwell Couriers (open in Edge), choose Book a collection: from Goods in, to Brightwater Cups, 2 parcels of 12 kg each, about 50 x 40 x 30 cm, Next day, collected ${D.D1_SAYS}, reference RMA 5561. Press Book collection.`,
      hints: ["Weight is per parcel. The size guide says what fits each size: pick the smallest that fits both the size and the weight.", `Collect from: Goods in. Deliver to: Brightwater Cups. Parcels 2, weight 12. Size: Medium. Service: Next day. Date: ${D.D1_SHORT}. Reference: RMA 5561. Book collection.`],
      didIt: `I booked Goods in to Brightwater Cups, 2 x 12 kg, Medium, Next day, ${D.D1_SHORT}, reference RMA 5561.`,
      done: "Booked once, exactly as asked. The confirmation email is on its way.",
      seed: { open: ["outlook", `edge:${HW_HOME}`], maximise: true, closeExcel: true, closeEdge: true, needs: L4_NEEDS },
      showMe: "courier.book",
      perform: [{ action: "courierBook", arg: { collect: "Goods in", deliver: "Brightwater", parcels: D.RETURN.parcels, weightKg: D.RETURN.weightKg, size: D.RETURN.size, service: D.RETURN.service, date: D.D1, reference: D.RETURN.reference } }],
      commit: "auto",
      check: returnStep(),
    },
    {
      kind: "sim",
      id: "m10-book-dup",
      say: `Kai booked the Harlow return twice by mistake. Open My bookings, cancel the later one, ${D.KAI_2.ref}, and keep the first, ${D.KAI_1.ref}: Tom already has its tracking number.`,
      hints: ["Two bookings for one job means two vans and two bills. Check the reference and the time booked before you cancel: a cancelled booking cannot be brought back.", `My bookings, then Cancel beside ${D.KAI_2.ref}, then Yes, cancel it.`],
      didIt: `I opened My bookings and cancelled ${D.KAI_2.ref}.`,
      done: "One collection for the Harlow return, the one Tom can track.",
      seed: { open: ["outlook", `edge:${HW_BOOKINGS}`], maximise: true, closeEdge: true, needs: { messages: [D.MAIL_RETURN, D.MAIL_KAI, D.MAIL_CAFE], web: { bookings: D.SEEDED_BOOKINGS } } },
      showMe: `courier.cancel.${D.KAI_2.ref}`,
      perform: [{ action: "courierCancel", arg: D.KAI_2.ref }],
      commit: "auto",
      check: duplicateStep(),
    },
    {
      kind: "sim",
      id: "m10-book-move",
      say: `Bright Cafe are closed on ${D.D2_SAYS}, the day the samples are due to arrive. A booking cannot be changed, so move it: in My bookings cancel ${D.CAFE.ref}, then press Book again beside it, choose ${D.D2_SAYS} and book it. Everything else stays the same.`,
      hints: ["Book again fills the form from the old booking, so only the date needs choosing. Cancel the old one too, or a van still comes on the old day.", `Cancel beside ${D.CAFE.ref}, Yes, cancel it. Then Book again beside it, choose ${D.D2_SHORT} and press Book collection.`],
      didIt: `I cancelled ${D.CAFE.ref}, pressed Book again, chose ${D.D2_SHORT} and booked it.`,
      done: "Moved: the old booking is cancelled and the new one is for the right day.",
      seed: { open: ["outlook", `edge:${HW_BOOKINGS}`], maximise: true, closeEdge: true, needs: { messages: [D.MAIL_RETURN, D.MAIL_KAI, D.MAIL_CAFE], web: { bookings: AFTER_DUP } } },
      showMe: `courier.cancel.${D.CAFE.ref}`,
      perform: [
        { action: "courierCancel", arg: D.CAFE.ref },
        { action: "courierAgain", arg: { ref: D.CAFE.ref, date: D.D2 } },
      ],
      commit: "auto",
      check: cafeStep(),
    },
    {
      kind: "sim",
      id: "m10-book-track",
      say: "Send Sarah the new tracking number, as she asked. Forward Hopwell's newest Booking confirmed email to her, or reply to her email and type the tracking number in.",
      hints: ["The tracking number (HWP and eight digits) is what Bright Cafe can follow. The booking reference is only for Hopwell's site.", "In Outlook, open the newest Booking confirmed email from Hopwell, press Forward, choose Sarah Patel and press Send."],
      didIt: "I forwarded the new Booking confirmed email to Sarah.",
      done: "Sarah has the new tracking number to give Bright Cafe.",
      showMe: "taskbar.outlook",
      perform: [
        { action: "openMail", arg: "newest:Booking confirmed" },
        { action: "forward" },
        { action: "addRecipient", arg: { text: "sar", field: "to", address: D.ADDR.sarah } },
        { action: "typeBody", arg: "Hi Sarah, the Bright Cafe samples are moved. The new tracking number is below.\n\nJordan" },
        { action: "sendMail" },
      ],
      commit: "auto",
      check: trackingStep(),
      holdSend: trackingHold(),
    },
  ],
};

/* ── 5. Phone message into an email ────────────────────────────────── */

const L5_NEEDS: Needs = { messages: [D.MAIL_PHONE], teams: { voicemails: [D.VM_KENT, D.VM_HARLOW], calls: D.CALLS } };

/* Each phone message email: judged once it goes, and kept back at Send while it is wrong. */
const PHONE_SARAH: PhoneSpec = {
  vm: D.VM_KENT,
  to: D.ADDR.sarah,
  toName: "Sarah Patel",
  subject: { re: [/kent|imran/i, /flour|sack|deliver|order|call|ring|thursday/i], example: "Kent Bakery: 30 sacks on Thursday, call back by 4pm" },
  says: [
    { re: /imran/i, need: "say who called (Imran Ahmed)" },
    { re: /kent bakery/i, need: "say where he is from (Kent Bakery)" },
    { re: /\b30\b|thirty/i, need: "say what he wants (30 sacks, not 20)" },
    { re: /sack|flour/i, need: "say what it is (sacks of flour)" },
    { re: /\b(4|four)\s*(pm|p\.m\.|o'?clock)|\b16[:.]00\b|\bfour\b/i, need: "say by when (before 4 o'clock today)" },
  ],
  example: "Imran Ahmed from Kent Bakery rang. They need 30 sacks of flour on Thursday, not 20. Please ring him back before 4pm today on 0116 496 0738.",
};
const PHONE_PRIYA: PhoneSpec = {
  vm: D.VM_HARLOW,
  to: D.ADDR.priya,
  toName: "Priya Shah",
  mustHear: true,
  subject: { re: [/harlow|tom/i, /credit|CN-?0417|2291|invoice/i], example: "Harlow credit note CN-0417 for HP-2291" },
  says: [
    { re: /tom/i, need: "say who called (Tom Hale)" },
    { re: /harlow/i, need: "say where he is from (Harlow Packaging)" },
    { re: /credit/i, need: "say what it is about (credit note CN-0417)" },
    { re: /115\.20/, need: "give the amount, 115.20" },
    { re: /friday/i, need: "say by when (by Friday)" },
  ],
  example: "Tom Hale from Harlow Packaging rang. Credit note CN-0417 for £115.20 against HP-2291 is on its way by email. Please let him know you have it by Friday on 01632 960 552.",
};

export const PHONE_DO: DoIt = {
  format: "Messages off the desk phone",
  intro: "Sarah is on the warehouse floor, so her calls come to your desk phone, and two people have left voicemails. Listen to each, then pass it on by email to the person it is for, with everything they need to act on it.",
  steps: [
    {
      kind: "sim",
      id: "m10-phone-listen",
      say: "Teams is your desk phone. Choose Calls on the left, then Voicemail, and play Imran Ahmed's message to the end. The words appear as it plays.",
      hints: ["Voicemail lists every message with who left it and when. The transcript fills in line by line, and you can play it again.", "Calls on the left of Teams, the Voicemail tab, click Imran Ahmed, then press Play."],
      didIt: "I opened Calls, then Voicemail, and played Imran Ahmed's message.",
      done: "Heard it all: who, the number, what he wants and by when.",
      seed: { open: ["outlook", "teams"], maximise: true, clock: D.L5_CLOCK, closeExcel: true, closeEdge: true, needs: L5_NEEDS },
      showMe: "teams.rail.calls",
      perform: [
        { action: "openCalls", arg: "voicemail" },
        { action: "playVoicemail", arg: D.VM_KENT.id },
      ],
      commit: "auto",
      check: listenStep(D.VM_KENT),
    },
    {
      kind: "sim",
      id: "m10-phone-sarah",
      say: "Pass Imran's message to Sarah. In Outlook, press New mail, send it to Sarah Patel, with a subject that says who and what. Say who called and from where, the number to ring back, what he wants and by when.",
      hints: ["The subject should tell Sarah what it is before she opens it. Copy the number from the transcript, digit by digit.", "To: Sarah Patel. Subject: Kent Bakery: 30 sacks on Thursday, call back by 4pm. Message: Imran Ahmed from Kent Bakery rang. They need 30 sacks of flour on Thursday instead of 20. Please ring him back before 4pm on 0116 496 0738."],
      didIt: "I sent Sarah a new email: Imran Ahmed, Kent Bakery, 0116 496 0738, 30 sacks on Thursday not 20, call back before 4pm.",
      done: "Sarah can act on it from her phone without ringing anyone first.",
      showMe: "outlook.newMail",
      perform: [
        { action: "focus", arg: "outlook" },
        { action: "newMail" },
        { action: "addRecipient", arg: { text: "sar", field: "to", address: D.ADDR.sarah } },
        { action: "typeSubject", arg: "Kent Bakery: 30 sacks on Thursday, call back by 4pm" },
        { action: "typeBody", arg: "Hi Sarah,\n\nImran Ahmed from Kent Bakery rang for you. They have 20 sacks of flour booked for Thursday but need 30 now, for a big wedding order. Please ring him back before 4pm today to confirm: 0116 496 0738.\n\nJordan" },
        { action: "sendMail" },
      ],
      commit: "auto",
      check: phoneMessageStep(PHONE_SARAH),
      holdSend: phoneMessageHold(PHONE_SARAH),
    },
    {
      kind: "sim",
      id: "m10-phone-priya",
      say: "Tom Hale has left a message too. Play it to the end in Teams, then email it to the person it is for, the same way: who, from where, the number, what it is about and by when.",
      hints: ["Listen for who the message is for: it is not always the person whose phone it rang.", "Play Tom Hale's voicemail. New mail to Priya Shah. Subject: Harlow credit note CN-0417 for HP-2291. Say: Tom Hale from Harlow Packaging rang. Credit note CN-0417 for £115.20 is on its way by email. Please let him know you have it by Friday: 01632 960 552."],
      didIt: "I played Tom's message and emailed Priya: Tom Hale, Harlow Packaging, 01632 960 552, credit note CN-0417 for 115.20 on HP-2291, confirm by Friday.",
      done: "The credit note is in the right hands, and Tom will hear back by Friday.",
      showMe: `vm.item.${D.VM_HARLOW.id}`,
      perform: [
        { action: "playVoicemail", arg: D.VM_HARLOW.id },
        { action: "focus", arg: "outlook" },
        { action: "newMail" },
        { action: "addRecipient", arg: { text: "pri", field: "to", address: D.ADDR.priya } },
        { action: "typeSubject", arg: "Harlow credit note CN-0417 for HP-2291" },
        { action: "typeBody", arg: "Hi Priya,\n\nTom Hale from Harlow Packaging rang. He has raised credit note CN-0417 for £115.20 against invoice HP-2291 (the 2 missing pallets), and it is on its way to you by email. Please let him know you have it by Friday: 01632 960 552.\n\nJordan" },
        { action: "sendMail" },
      ],
      commit: "auto",
      check: phoneMessageStep(PHONE_PRIYA),
      holdSend: phoneMessageHold(PHONE_PRIYA),
    },
  ],
};

export const M10_DO = [READ_DO, MATCH_DO, ADMIN_DO, BOOK_DO, PHONE_DO];
export const M10_SIM_STEPS: SimStep[] = M10_DO.flatMap((d) => d.steps.filter((s): s is SimStep => s.kind === "sim"));
export { LOG_START_1, LOG_START_2, TS_START, EX_START };
