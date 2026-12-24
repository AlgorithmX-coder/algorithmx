/* Module 10 data: Northfield's paperwork, workbooks, emails, websites and
 * phone, for "Admin in practice". Pure data, shared by the steps, the
 * checks and their tests. Money is right to the penny (see edge/paper.ts).
 *
 * The story, carried on from Modules 1 and 9: Harlow Packaging's order
 * 4417 came in on Saturday 28 November two pallets short (Sarah counted 10
 * of 12), and their invoice HP-2291 bills all 12. Dates on paper are fixed
 * (late November and early December 2026); the courier, the holiday
 * calendar and the voicemails are set from today, so they always read as
 * this week. */

import { LIB_PATH } from "../win11/cloud";
import { buildBook } from "../win11/excel/books";
import { writeWorkbook } from "../win11/excel/file";
import { MAIL_PEOPLE } from "../win11/seed";
import { msg, type Message } from "../win11/outlook/mail";
import { practiceDay } from "../win11/outlook/cal";
import { writePaper, type BankDetails, type PaperDoc, type PaperParty } from "../win11/edge/paper";
import type { CourierBooking } from "../win11/web/webState";
import type { TeamLeave } from "../win11/web/webState";
import type { CallRecord, Voicemail } from "../win11/teams/tmState";
import { COLLECT_FROM, DELIVER_TO, strip } from "../win11/edge/courier/courierData";
import { addDays, isWorkingDay, longDay, mondayOf, shortDay, workingDays, ymd } from "../win11/web/leave";

export const NOW = Date.now();
const D = "northfieldsupplies.example";

/* ── people ────────────────────────────────────────────────────────── */

export const ADDR = {
  me: `jordan.miles@${D}`,
  daniel: `daniel.okafor@${D}`,
  sarah: `sarah.patel@${D}`,
  priya: `priya.shah@${D}`,
  emma: `emma.clarke@${D}`,
  tom: "tom.hale@harlowpackaging.example",
} as const;

export const SIG = {
  daniel: "Daniel Okafor\nOffice Manager | Northfield Supplies\n01632 960 400",
  sarah: "Sarah Patel\nWarehouse Supervisor | Northfield Supplies\n01632 960 412",
  priya: "Priya Shah\nAccounts | Northfield Supplies\n01632 960 405",
  tom: "Tom Hale\nAccount Manager | Harlow Packaging Ltd\n01632 960 552",
};

/* ── the firms ─────────────────────────────────────────────────────── */

export const NORTHFIELD: PaperParty = { name: "Northfield Supplies Ltd", lines: ["Unit 2, Abbey Trade Park", "Leicester LE4 5AA"], phone: "01632 960 400", email: `accounts@${D}`, vatNo: "GB 401 2283 17", companyNo: "08814263" };
const NF_TO: PaperParty = { name: "Northfield Supplies Ltd", lines: ["Accounts Payable", "Unit 2, Abbey Trade Park", "Leicester LE4 5AA"] };
const NF_GOODS = ["Goods in, rear yard, gate B", "Unit 2, Abbey Trade Park", "Leicester LE4 5AA"];
export const HARLOW: PaperParty = { name: "Harlow Packaging Ltd", lines: ["Unit 9, Canal Business Park", "Leicester LE4 0XA"], phone: "01632 960 552", email: "accounts@harlowpackaging.example", vatNo: "GB 293 4471 58", companyNo: "06128834" };
export const KENT: PaperParty = { name: "Kent Flour Mills Ltd", lines: ["Mill Lane", "Ashford TN24 8QH"], phone: "01632 960 870", email: "orders@kentflourmills.example", vatNo: "GB 418 2290 31", companyNo: "03317752" };
export const BRIGHTWATER: PaperParty = { name: "Brightwater Cups Ltd", lines: ["Unit 4, Riverside Trade Centre", "Derby DE1 2QY"], phone: "01632 960 735", email: "accounts@brightwatercups.example", vatNo: "GB 377 1054 62", companyNo: "07702419" };

const HARLOW_BANK: BankDetails = { bank: "Midshire Bank plc", name: "Harlow Packaging Ltd", sort: "30-94-57", account: "21748390" };
const KENT_BANK: BankDetails = { bank: "Weald and Downs Bank", name: "Kent Flour Mills Ltd", sort: "60-12-44", account: "40093117" };
/** What Accounts has on file for Brightwater, from every invoice before this one. */
export const BRIGHTWATER_BANK_ON_FILE: BankDetails = { bank: "Trent Valley Bank", name: "Brightwater Cups Ltd", sort: "40-18-22", account: "63015577" };
/** What the new invoice asks us to pay into. */
export const BRIGHTWATER_BANK_NEW: BankDetails = { bank: "Lockside Bank", name: "Brightwater Cups Ltd", sort: "07-55-31", account: "88204116" };

/* ── Lesson 1: a purchase order and its invoice ────────────────────── */

export const PO_4436: PaperDoc = {
  kind: "po",
  no: "PO 4436",
  date: "23/11/2026",
  from: NORTHFIELD,
  to: HARLOW,
  deliverTo: NF_GOODS,
  lines: [{ code: "CB-450", desc: "Cardboard boxes 450 x 350 x 300 mm, double wall", unit: "pack of 25", qty: 20, price: 21.6 }],
  vat: 20,
  terms: "30 days from the invoice date",
  raisedBy: "Sarah Patel",
  approvedBy: "Daniel Okafor",
};
export const DN_78040: PaperDoc = { kind: "deliveryNote", no: "DN-78040", date: "30/11/2026", from: HARLOW, to: { name: "Northfield Supplies Ltd", lines: NF_GOODS }, po: "4436", carrier: "Harlow own van", lines: [{ code: "CB-450", desc: "Cardboard boxes 450 x 350 x 300 mm, double wall", unit: "packs of 25", qty: 20, delivered: 20 }], signedBy: "S Patel", signedAt: "30/11/26" };
export const INV_HP2318: PaperDoc = {
  kind: "invoice",
  no: "HP-2318",
  date: "01/12/2026",
  from: HARLOW,
  to: NF_TO,
  po: "4436",
  delivery: "DN-78040",
  account: "NOR-014",
  lines: [{ code: "CB-450", desc: "Cardboard boxes 450 x 350 x 300 mm, double wall", unit: "pack of 25", qty: 20, price: 21.6 }],
  vat: 20,
  terms: "30 days",
  due: "31/12/2026",
  bank: HARLOW_BANK,
};

/* ── Lesson 2: three invoices to check against PO and delivery note ── */

export const PO_4417: PaperDoc = { kind: "po", no: "PO 4417", date: "16/11/2026", from: NORTHFIELD, to: HARLOW, deliverTo: NF_GOODS, lines: [{ code: "PW-400", desc: "Pallet wrap 400 mm x 300 m", unit: "pallet", qty: 12, price: 48 }], vat: 20, terms: "30 days from the invoice date", raisedBy: "Sarah Patel", approvedBy: "Daniel Okafor" };
export const DN_77812: PaperDoc = { kind: "deliveryNote", no: "DN-77812", date: "28/11/2026", from: HARLOW, to: { name: "Northfield Supplies Ltd", lines: NF_GOODS }, po: "4417", carrier: "Harlow own van", lines: [{ code: "PW-400", desc: "Pallet wrap 400 mm x 300 m", unit: "pallets", qty: 12, delivered: 12, received: 10 }], signedBy: "S Patel", signedAt: "28/11/26", handNote: "Only 10 received. 2 pallets short. SP" };
export const INV_HP2291: PaperDoc = { kind: "invoice", no: "HP-2291", date: "30/11/2026", from: HARLOW, to: NF_TO, po: "4417", delivery: "DN-77812", account: "NOR-014", lines: [{ code: "PW-400", desc: "Pallet wrap 400 mm x 300 m", unit: "pallet", qty: 12, price: 48 }], vat: 20, terms: "30 days", due: "30/12/2026", bank: HARLOW_BANK };

export const PO_4441: PaperDoc = { kind: "po", no: "PO 4441", date: "18/11/2026", from: NORTHFIELD, to: KENT, deliverTo: NF_GOODS, lines: [{ code: "KF-201", desc: "Plain flour, 25 kg sack", unit: "sack", qty: 40, price: 14.2, vat: 0 }], vat: 0, terms: "30 days from the invoice date", raisedBy: "Sarah Patel", approvedBy: "Daniel Okafor", note: "Flour is zero-rated for VAT." };
export const DN_40912: PaperDoc = { kind: "deliveryNote", no: "DN-40912", date: "25/11/2026", from: KENT, to: { name: "Northfield Supplies Ltd", lines: NF_GOODS }, po: "4441", carrier: "Kent Flour Mills transport", lines: [{ code: "KF-201", desc: "Plain flour, 25 kg sack", unit: "sacks", qty: 40, delivered: 40 }], signedBy: "S Patel", signedAt: "25/11/26" };
export const INV_KF1175: PaperDoc = { kind: "invoice", no: "KF-1175", date: "26/11/2026", from: KENT, to: NF_TO, po: "4441", delivery: "DN-40912", account: "NORTH01", lines: [{ code: "KF-201", desc: "Plain flour, 25 kg sack", unit: "sack", qty: 40, price: 14.2, vat: 0 }], vat: 0, terms: "30 days", due: "26/12/2026", bank: KENT_BANK };

export const PO_4438: PaperDoc = { kind: "po", no: "PO 4438", date: "20/11/2026", from: NORTHFIELD, to: BRIGHTWATER, deliverTo: NF_GOODS, lines: [{ code: "BC-301", desc: "Paper cups 8 oz, white", unit: "case of 500", qty: 30, price: 18 }], vat: 20, terms: "30 days from the invoice date", raisedBy: "Sarah Patel", approvedBy: "Daniel Okafor" };
export const DN_BW2207: PaperDoc = { kind: "deliveryNote", no: "BWD-2207", date: "27/11/2026", from: BRIGHTWATER, to: { name: "Northfield Supplies Ltd", lines: NF_GOODS }, po: "4438", carrier: "Hopwell Couriers", lines: [{ code: "BC-301", desc: "Paper cups 8 oz, white", unit: "cases of 500", qty: 30, delivered: 30 }], signedBy: "S Patel", signedAt: "27/11/26" };
export const INV_BW5561: PaperDoc = {
  kind: "invoice",
  no: "BW-5561",
  date: "01/12/2026",
  from: BRIGHTWATER,
  to: NF_TO,
  po: "4438",
  delivery: "BWD-2207",
  account: "NFS-220",
  lines: [{ code: "BC-301", desc: "Paper cups 8 oz, white", unit: "case of 500", qty: 30, price: 18.5 }],
  vat: 20,
  terms: "30 days",
  due: "31/12/2026",
  bank: BRIGHTWATER_BANK_NEW,
  notice: "Please note our new bank details below. Please update your records.",
};

/** What each invoice comes to, and what to pay and hold (pounds). */
export const ANSWERS = {
  HP2318: { net: 432, vat: 86.4, gross: 518.4 },
  KF1175: { net: 568, vat: 0, gross: 568, decision: "Approve", pay: 568, hold: 0 },
  HP2291: { net: 576, vat: 115.2, gross: 691.2, decision: "Part hold", pay: 576, hold: 115.2 },
  BW5561: { net: 555, vat: 111, gross: 666, decision: "Part hold", pay: 648, hold: 18 },
} as const;

/* ── where the paperwork lives ─────────────────────────────────────── */

export const ACCOUNTS = `${LIB_PATH}/Accounts`;
export const PO_DIR = `${ACCOUNTS}/Purchase orders`;
export const DN_DIR = `${ACCOUNTS}/Delivery notes`;
export const INV_DIR = `${ACCOUNTS}/Invoices to check`;
export const LOG = `${ACCOUNTS}/Invoice log.xlsx`;
export const LOG_NAME = "Invoice log.xlsx";
export const LOG_SHEET = "Invoices";

export const FILES = {
  po4436: `${PO_DIR}/2026-11-23 Purchase order PO 4436.pdf`,
  po4417: `${PO_DIR}/2026-11-16 Purchase order PO 4417.pdf`,
  po4441: `${PO_DIR}/2026-11-18 Purchase order PO 4441.pdf`,
  po4438: `${PO_DIR}/2026-11-20 Purchase order PO 4438.pdf`,
  dn78040: `${DN_DIR}/2026-11-30 Delivery note DN-78040.pdf`,
  dn77812: `${DN_DIR}/2026-11-28 Delivery note DN-77812.pdf`,
  dn40912: `${DN_DIR}/2026-11-25 Delivery note DN-40912.pdf`,
  dnBw2207: `${DN_DIR}/2026-11-27 Delivery note BWD-2207.pdf`,
  kf1175: `${INV_DIR}/2026-11-26 Invoice KF-1175 Kent Flour Mills.pdf`,
  hp2291: `${INV_DIR}/2026-11-30 Invoice HP-2291 Harlow Packaging.pdf`,
  bw5561: `${INV_DIR}/2026-12-01 Invoice BW-5561 Brightwater Cups.pdf`,
} as const;

export const PAPER_FILES: [string, PaperDoc][] = [
  [FILES.po4436, PO_4436],
  [FILES.po4417, PO_4417],
  [FILES.po4441, PO_4441],
  [FILES.po4438, PO_4438],
  [FILES.dn78040, DN_78040],
  [FILES.dn77812, DN_77812],
  [FILES.dn40912, DN_40912],
  [FILES.dnBw2207, DN_BW2207],
  [FILES.kf1175, INV_KF1175],
  [FILES.hp2291, INV_HP2291],
  [FILES.bw5561, INV_BW5561],
];
export const paperContent = (d: PaperDoc) => writePaper(d);

/* ── the Invoice log ───────────────────────────────────────────────── */

export const LOG_HEAD = ["Received", "Supplier", "Invoice no", "PO no", "Net (£)", "VAT (£)", "Gross (£)", "Due date", "Decision", "Pay (£)", "Hold (£)", "Note"];
const LOG_DONE: (string | number)[][] = [
  ["13/11/2026", "Kent Flour Mills", "KF-1162", 4393, 426, 0, 426, "13/12/2026", "Approve", 426, 0, ""],
  ["17/11/2026", "Harlow Packaging", "HP-2264", 4402, 384, 76.8, 460.8, "17/12/2026", "Approve", 460.8, 0, ""],
  ["20/11/2026", "Ashby Foods", "AF-0931", 4406, 212.5, 0, 212.5, "20/12/2026", "Hold", 0, 212.5, "Wrong item sent. Credit note asked for."],
];
/** Row 5: Harlow's HP-2318, received today, for the learner to log (L1). */
const ROW_2318 = (filled: boolean): (string | number)[] => (filled ? ["01/12/2026", "Harlow Packaging", "HP-2318", 4436, 432, 86.4, 518.4, "31/12/2026", "", "", "", ""] : ["01/12/2026"]);
/** Rows 6 to 8: Priya logged these as they came in; Kent Flour's amounts are still to type (L2). */
const ROWS_L2: (string | number)[][] = [
  ["02/12/2026", "Kent Flour Mills", "KF-1175", 4441, "", "", "", "26/12/2026"],
  ["02/12/2026", "Harlow Packaging", "HP-2291", 4417, 576, 115.2, 691.2, "30/12/2026"],
  ["03/12/2026", "Brightwater Cups", "BW-5561", 4438, 555, 111, 666, "31/12/2026"],
];
const MONEY_COLS = { "E2:G30": { fmt: { type: "currency" as const, dp: 2 } }, "J2:K30": { fmt: { type: "currency" as const, dp: 2 } } };
const logBook = (rows: (string | number)[][]) => writeWorkbook(buildBook([{ name: LOG_SHEET, rows: [LOG_HEAD, ...LOG_DONE, ...rows], widths: [84, 130, 84, 62, 78, 70, 80, 84, 80, 76, 76, 220], styles: MONEY_COLS, freezeTop: true }]));
/** As Lesson 1 starts: HP-2318 to log on row 5. */
export const LOG_L1 = logBook([ROW_2318(false)]);
/** As Lesson 2 starts: HP-2318 logged, three invoices to decide on rows 6 to 8. */
export const LOG_L2 = logBook([ROW_2318(true), ...ROWS_L2]);

/* ── Lesson 3: timesheet, holiday, expenses ────────────────────────── */

export const TIMESHEET = "Documents/Timesheets/Timesheet Jordan Miles w-c 30-11-2026.xlsx";
export const TS_SHEET = "Week";
export const TS_ROWS: (string | number)[][] = [
  ["Day", "Date", "Start", "Finish", "Break (mins)", "Hours", "Overtime"],
  ["Mon", "30/11/2026", "08:30", "17:00", 30, "", ""],
  ["Tue", "01/12/2026", "08:30", "16:30", 30, "", ""],
  ["Wed", "02/12/2026", "08:00", "18:15", 45, "", ""],
  ["Thu", "03/12/2026", "08:30", "17:00", 60, "", ""],
  ["Fri", "04/12/2026", "08:30", "15:30", 30, "", ""],
  ["Total", "", "", "", "", "=SUM(F2:F6)", "=SUM(G2:G6)"],
  [],
  ["Contracted day: 7.5 hours. Overtime is time worked over 7.5 hours in a day. Breaks are unpaid."],
];
export const TS_BOOK = writeWorkbook(buildBook([{ name: TS_SHEET, rows: TS_ROWS, widths: [52, 90, 64, 64, 92, 72, 80], styles: { "F2:G7": { fmt: { type: "number" as const, dp: 2 } }, "A7:G7": { b: true } } }]));
/** Hours worked each day, break taken off; and overtime over 7.5. */
export const TS_HOURS: Record<number, number> = { 2: 8, 3: 7.5, 4: 9.5, 5: 7.5, 6: 6.5 };
export const TS_NOBREAK: Record<number, number> = { 2: 8.5, 3: 8, 4: 10.25, 5: 8.5, 6: 7 };
export const TS_OVER: Record<number, number> = { 2: 0.5, 3: 0, 4: 2, 5: 0, 6: 0 };
export const CONTRACT_DAY = 7.5;

/* Holiday: three days in a row in the week after next, where nobody on the office team is off. */

/** The Monday of the week after next (moved on a week if it has a bank holiday in it). */
export function holidayWeek(now = NOW): string {
  let mon = addDays(mondayOf(ymd(new Date(now))), 14);
  for (let i = 0; i < 6 && workingDays(mon, addDays(mon, 4)).length < 5; i++) mon = addDays(mon, 7);
  return mon;
}
export const HOL_MON = holidayWeek();
export const HOL_FROM = addDays(HOL_MON, 2);
export const HOL_TO = addDays(HOL_MON, 4);
export const HOL_BALANCE = 3;
export const TEAM_LEAVE: TeamLeave[] = [
  { who: "Kai Morgan", from: HOL_MON, to: addDays(HOL_MON, 1), status: "approved" },
  { who: "Daniel Okafor", from: addDays(HOL_MON, 10), to: addDays(HOL_MON, 11), status: "approved" },
  { who: "Sarah Patel", from: addDays(HOL_MON, -4), to: addDays(HOL_MON, -4), status: "pending" },
];

/* Expenses: November's claim. */

export const EXPENSES = "Documents/Expenses/Expenses claim November 2026.xlsx";
export const EX_SHEET = "Claim";
export const RECEIPTS = "Documents/Expenses/Receipts November";
export const EX_HEAD = ["Date", "What for", "Miles", "VAT (£)", "Amount (£)"];
export const EX_BOOK = writeWorkbook(
  buildBook([
    {
      name: EX_SHEET,
      rows: [EX_HEAD, [], [], [], [], ["", "", "", "Total", "=SUM(E2:E5)"], [], ["Jordan Miles, Office Administrator. Mileage is paid at 45p a mile."]],
      widths: [90, 260, 60, 76, 90],
      styles: { "D2:E6": { fmt: { type: "currency" as const, dp: 2 } }, "D6:E6": { b: true } },
    },
  ]),
);
export const MILEAGE_RATE = 0.45;
export const MILES_EACH_WAY = 19;
export const RECEIPT_FILES = {
  train: `${RECEIPTS}/Train ticket 24-11-2026.jpg`,
  lunch: `${RECEIPTS}/Lunch 24-11-2026.jpg`,
  parking: `${RECEIPTS}/Parking receipt 26-11-2026.jpg`,
  parkingSlip: `${RECEIPTS}/Card slip parking 26-11-2026.jpg`,
  diy: `${RECEIPTS}/Card slip Abbey DIY 25-11-2026.jpg`,
} as const;
export const RECEIPT_DOCS: [string, PaperDoc][] = [
  [RECEIPT_FILES.train, { kind: "ticket", operator: "Shires Railway", type: "Off-peak day return", from: "Leicester", to: "Derby", date: "24 NOV 2026", price: 23.4, route: "Any permitted", no: "TKT 4471 2096" }],
  [RECEIPT_FILES.lunch, { kind: "receipt", shop: "The Corner Kitchen", address: ["14 Market Place", "Derby DE1 3AA"], vatNo: "GB 612 9934 05", date: "24/11/2026", time: "12:51", items: [{ desc: "Flat white", amount: 3.1 }, { desc: "Cheese and pickle", amount: 4.75 }], vat: { rate: 20, net: 6.54, vat: 1.31 }, paid: "Contactless", foot: "Thank you for visiting" }],
  [RECEIPT_FILES.parking, { kind: "receipt", shop: "Market Street Car Park", address: ["Ivanhoe Parking Ltd", "Market Street, Ashby de la Zouch LE65 1AP"], vatNo: "GB 554 1180 26", date: "26/11/2026", time: "13:38", items: [{ desc: "Parking, 4 hours", amount: 6 }], vat: { rate: 20, net: 5, vat: 1 }, paid: "Card", foot: "VAT receipt. Keep for your records" }],
  [RECEIPT_FILES.parkingSlip, { kind: "cardSlip", merchant: "MARKET ST CAR PARK", address: ["ASHBY DE LA ZOUCH"], date: "26/11/26", time: "13:38", amount: 6, card: "VISA DEBIT ************4417", auth: "083421" }],
  [RECEIPT_FILES.diy, { kind: "cardSlip", merchant: "ABBEY DIY AND HARDWARE", address: ["ABBEY LANE", "LEICESTER"], date: "25/11/26", time: "16:02", amount: 14.99, card: "VISA DEBIT ************4417", auth: "551902" }],
];
export const CLAIM = {
  train: { date: [2026, 11, 24] as [number, number, number], amount: 23.4, vat: 0 },
  parking: { date: [2026, 11, 26] as [number, number, number], amount: 6, vat: 1 },
  mileage: { date: [2026, 11, 26] as [number, number, number], miles: 38, amount: 17.1, vat: 0 },
  total: 46.5,
};

/* ── Lesson 4: the courier ─────────────────────────────────────────── */

/** The next working day after a date, and the one after that. */
function nextWorking(from: string): string {
  let d = addDays(from, 1);
  while (!isWorkingDay(d)) d = addDays(d, 1);
  return d;
}
const TODAY = ymd(new Date(NOW));
export const D1 = nextWorking(TODAY);
export const D2 = nextWorking(D1);
export const D1_SAYS = longDay(D1);
export const D2_SAYS = longDay(D2);
/** The day after D2: when samples collected on D2, next day, arrive. */
export const D3_SAYS = longDay(nextWorking(D2));
export const D1_SHORT = shortDay(D1);
export const D2_SHORT = shortDay(D2);

const goodsIn = strip(COLLECT_FROM.find((a) => a.label === "Goods in")!);
const reception = strip(COLLECT_FROM.find((a) => a.label === "Reception")!);
const harlowTo = strip(DELIVER_TO.find((a) => a.label === "Harlow Packaging")!);
const brightCafe = strip(DELIVER_TO.find((a) => a.label === "Bright Cafe")!);

/** Kai's Harlow return, booked twice by mistake yesterday. */
export const KAI_1: CourierBooking = { ref: "HW-K7Q2MD", tracking: "HWP 3318 2041", status: "booked", bookedAt: NOW - 26 * 3_600_000, by: "Kai Morgan", collect: goodsIn, deliver: harlowTo, parcels: 1, weightKg: 22, size: "large", service: "nextDay", date: D1, reference: "Return PO 4417", price: 13.74 };
export const KAI_2: CourierBooking = { ...KAI_1, ref: "HW-K7Q9TX", tracking: "HWP 3318 2177", bookedAt: NOW - 25.5 * 3_600_000 };
/** Sarah's samples for Bright Cafe, to move to the next day. */
export const CAFE: CourierBooking = { ref: "HW-P2M6RA", tracking: "HWP 3320 0815", status: "booked", bookedAt: NOW - 3 * 3_600_000, by: "Sarah Patel", collect: reception, deliver: brightCafe, parcels: 1, weightKg: 4, size: "small", service: "nextDay", date: D1, reference: "Samples Bright Cafe", price: 8.94 };
export const SEEDED_BOOKINGS = [KAI_1, KAI_2, CAFE];

/** What Sarah asks for in Lesson 4, step 1. */
export const RETURN = { collect: "Goods in", deliver: "Brightwater Cups", postcode: "DE1 2QY", parcels: 2, weightKg: 12, size: "medium" as const, service: "nextDay" as const, date: D1, reference: "RMA 5561" };

/* ── Lesson 5: the desk phone ──────────────────────────────────────── */

/* The lesson runs on its own clock, early afternoon (the step seed's clock),
 * so Imran's "before 4 o'clock today" is always still ahead. The phone's
 * calls and Sarah's email are timed from it, never from the real time. */
export const L5_CLOCK = "14:10";
const L5_NOW = (() => {
  const d = new Date(practiceDay(NOW));
  const [h, m] = L5_CLOCK.split(":").map(Number);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m).getTime();
})();

export const VM_KENT: Voicemail = {
  id: "vm-kent-bakery",
  name: "Imran Ahmed",
  company: "Kent Bakery",
  number: "0116 496 0738",
  at: L5_NOW - 18 * 60_000,
  seconds: 27,
  heard: false,
  lines: [
    { at: 0, text: "Hello, it's Imran Ahmed from Kent Bakery. This is a message for Sarah Patel, please." },
    { at: 5, text: "It's about our flour delivery on Thursday. We've got 20 sacks booked, but we need 30 now. A big wedding order has just come in." },
    { at: 13, text: "Could Sarah ring me back before 4 o'clock today, to confirm?" },
    { at: 17, text: "My number is 0116 496 0738. That's 0116 496 0738." },
    { at: 24, text: "Thanks very much. Bye." },
  ],
};
export const VM_HARLOW: Voicemail = {
  id: "vm-harlow-credit",
  name: "Tom Hale",
  company: "Harlow Packaging",
  number: "01632 960 552",
  at: L5_NOW - 6 * 60_000,
  seconds: 25,
  heard: false,
  lines: [
    { at: 0, text: "Hi, it's Tom Hale at Harlow Packaging. This one's for Priya in Accounts, please." },
    { at: 5, text: "Thanks for letting us know invoice HP-2291 was two pallets short." },
    { at: 9, text: "I've raised credit note CN-0417 for £115.20, and it's on its way to you by email." },
    { at: 15, text: "Could Priya let me know she's got it, by Friday? You can get me on 01632 960 552." },
    { at: 22, text: "Cheers, bye now." },
  ],
};
export const CALLS: CallRecord[] = [
  { id: "call-sarah-am", name: "Sarah Patel", company: "Warehouse, ext 412", number: "412", at: L5_NOW - 3.2 * 3_600_000, way: "out", seconds: 48 },
  { id: "call-kentflour", name: "Kent Flour Mills", company: "Kent Flour Mills", number: "01632 960 870", at: L5_NOW - 2.6 * 3_600_000, way: "in", seconds: 131 },
  { id: "call-missed-kent", name: "Imran Ahmed", company: "Kent Bakery", number: "0116 496 0738", at: L5_NOW - 19 * 60_000, way: "missed", seconds: 0 },
  { id: "call-missed-tom", name: "Tom Hale", company: "Harlow Packaging", number: "01632 960 552", at: L5_NOW - 7 * 60_000, way: "missed", seconds: 0 },
];

/* ── emails ────────────────────────────────────────────────────────── */

const P = MAIL_PEOPLE;
const att = (id: string, name: string, d: PaperDoc) => ({ id, name, content: writePaper(d) });

export const MAIL_2318: Message = msg({
  id: "m10-priya-2318",
  from: P.priya,
  subject: "Harlow invoice HP-2318 to log",
  time: NOW - 22 * 60_000,
  body: `Hi Jordan,\n\nHarlow's invoice for the boxes has come in, attached. Can you open it next to our purchase order (PO 4436, in the team library under Accounts > Purchase orders), check they match, and log it in the Invoice log? That is in Accounts too.\n\nThanks,\nPriya\n\n${SIG.priya}`,
  attachments: [att("a-hp2318", "Invoice HP-2318.pdf", INV_HP2318)],
});

export const MAIL_CHECK: Message = msg({
  id: "m10-priya-check",
  from: P.priya,
  subject: "Three invoices to check before I pay",
  time: NOW - 35 * 60_000,
  body: `Hi Jordan,\n\nThree invoices need checking before the payment run: Kent Flour Mills KF-1175, Harlow HP-2291 and Brightwater BW-5561. They are in Accounts > Invoices to check, with the POs and delivery notes in their own folders.\n\nCheck each one against its PO and its delivery note. In the Invoice log, put Approve, Hold or Part hold, what to pay and what to hold back (both with VAT), and a short note if anything is wrong. Then let me know what you found.\n\nThanks,\nPriya\n\n${SIG.priya}`,
});

export const MAIL_TOM_2291: Message = msg({
  id: "m10-tom-2291",
  from: P.tom,
  subject: "Invoice HP-2291 for PO 4417",
  time: NOW - 2 * 86_400_000,
  unread: false,
  body: `Hello Jordan,\n\nPlease find our invoice HP-2291 attached, for your PO 4417: 12 pallets of pallet wrap, delivered on Saturday.\n\nKind regards,\n\n${SIG.tom}`,
  attachments: [att("a-hp2291", "Invoice HP-2291.pdf", INV_HP2291)],
});

export const MAIL_TIMESHEET: Message = msg({
  id: "m10-priya-timesheet",
  from: P.priya,
  subject: "Timesheets and November expenses",
  time: NOW - 50 * 60_000,
  body: `Hi Jordan,\n\nPlease fill in this week's hours on your timesheet (Documents > Timesheets): Hours with the unpaid break taken off, and Overtime over the 7.5-hour day. And your November expenses claim is due today. The rules are on the sheet on your desk.\n\nThanks,\nPriya\n\n${SIG.priya}`,
});

export const MAIL_MILEAGE: Message = msg({
  id: "m10-daniel-mileage",
  from: P.daniel,
  subject: "Thanks for going to Harlow",
  time: NOW - 6 * 86_400_000,
  unread: false,
  body: `Hi Jordan,\n\nThanks for driving over to Ashby Foods on Thursday 26 November to sort out the wrong item they sent. Do claim your mileage: it's 19 miles each way from here.\n\nThanks,\nDaniel\n\n${SIG.daniel}`,
});

export const MAIL_HOLIDAY: Message = msg({
  id: "m10-daniel-holiday",
  from: P.daniel,
  subject: "Your holiday",
  time: NOW - 40 * 60_000,
  body: `Hi Jordan,\n\nYou said you'd like three days off in a row in the week of ${longDay(HOL_MON)}. Book them on the HR site (Time off). Only one of the office team can be off at a time, so check the calendar first, and keep within the days you have left.\n\nThanks,\nDaniel\n\n${SIG.daniel}`,
});

export const MAIL_RETURN: Message = msg({
  id: "m10-sarah-return",
  from: P.sarah,
  subject: "Courier for the Brightwater return",
  time: NOW - 30 * 60_000,
  body: `Hi Jordan,\n\nCan you book Hopwell to collect the returned cups? 2 boxes, 12 kg each, about 50 x 40 x 30 cm, from goods-in, on ${D1_SAYS}, to Brightwater Cups in Derby. Next day is fine. Put our return number, RMA 5561, as the reference so Brightwater know what it is.\n\nThanks,\nSarah\n\n${SIG.sarah}`,
});

export const MAIL_KAI: Message = msg({
  id: "m10-daniel-kai",
  from: P.daniel,
  subject: "Harlow collection booked twice",
  time: NOW - 20 * 60_000,
  body: `Hi Jordan,\n\nKai booked the Harlow return twice on Hopwell yesterday by mistake, so we'd pay for two collections and confuse the driver. Please cancel the second booking (the later one, ${KAI_2.ref}) and keep the first, ${KAI_1.ref}: Tom already has its tracking number.\n\nThanks,\nDaniel\n\n${SIG.daniel}`,
});

export const MAIL_CAFE: Message = msg({
  id: "m10-sarah-cafe",
  from: P.sarah,
  subject: "Bright Cafe samples: new day",
  time: NOW - 12 * 60_000,
  body: `Hi Jordan,\n\nBright Cafe are closed on ${D2_SAYS} for a refit, and that is the day the samples are due to arrive. Can you move the collection (${CAFE.ref}) to ${D2_SAYS}, so they arrive on ${D3_SAYS}? Everything else the same. Send me the new tracking number when it's done, so I can tell them.\n\nThanks,\nSarah\n\n${SIG.sarah}`,
});

export const MAIL_PHONE: Message = msg({
  id: "m10-sarah-floor",
  from: P.sarah,
  subject: "On the floor this afternoon",
  time: L5_NOW - 2.5 * 3_600_000,
  unread: false,
  body: `Hi,\n\nI'm on the warehouse floor doing the stock count all afternoon, so my calls come through to your desk phone. If anyone leaves a message for me, email it to me: I'll see it on my phone.\n\nThanks,\nSarah\n\n${SIG.sarah}`,
});
