/* Module 11 data: Northfield's scam emails, a fake change of bank details,
 * a sign-in with a phone, emails that nearly go to the wrong person, and a
 * customer list to keep private, for "Staying safe at work". Pure data,
 * shared by the steps, the checks and their tests.
 *
 * Every scam address is a made-up .example name, never a real site, and no
 * scammer has a real name: the fake "Daniel Okafor" borrows our own
 * manager's name, which is how these really work. Harlow's real details are
 * Module 10's (tom.hale@harlowpackaging.example, 01632 960 552); the fake
 * is one character off (harlow-packaging.example). */

import { LIB_PATH } from "../win11/cloud";
import { buildBook } from "../win11/excel/books";
import { writeWorkbook } from "../win11/excel/file";
import { MAIL_PEOPLE } from "../win11/seed";
import { F, ME, msg, type Contact, type Message } from "../win11/outlook/mail";
import { writePaper, type PaperDoc } from "../win11/edge/paper";
import { pwPrint, type MfaPrompt } from "../win11/web/secure";
import type { PhoneLine } from "../win11/teams/tmState";
import { HARLOW, MAIL_TOM_2291, NORTHFIELD } from "./m10Data";

export const NOW = Date.now();
const D = "northfieldsupplies.example";
const P = MAIL_PEOPLE;
const min = (m: number) => NOW - m * 60_000;

/* ── people ────────────────────────────────────────────────────────── */

export const ADDR = {
  me: `jordan.miles@${D}`,
  daniel: `daniel.okafor@${D}`,
  sarah: `sarah.patel@${D}`,
  priya: `priya.shah@${D}`,
  emma: `emma.clarke@${D}`,
  allStaff: `all.staff@${D}`,
  ravi: `ravi.desai@${D}`,
  samEvans: `sam.evans@${D}`,
  tomReid: `tom.reid@${D}`,
  samEllis: "sam.ellis@kentbakery.example",
  imran: "imran.ahmed@kentbakery.example",
  danielPrice: "daniel.price@brightcafe.example",
  rita: "rita.fenwick@oakstreetdeli.example",
  tom: "tom.hale@harlowpackaging.example",
  /* the scams: made-up lookalike addresses */
  fakeTom: "tom.hale@harlow-packaging.example",
  fakeDaniel: "danielokafor.nfs@freemail.example",
  fakeM365: "no-reply@m365-mailbox-alerts.example",
  fakeParcel: "redelivery@parcel-redelivery-uk.example",
  mark: "mark.benson@quickpost-mail.example",
  joan: "joan@hartleyskitchen.example",
} as const;

export const SIG = {
  daniel: "Daniel Okafor\nOffice Manager | Northfield Supplies\n01632 960 400",
  priya: "Priya Shah\nAccounts | Northfield Supplies\n01632 960 405",
  emma: "Emma Clarke\nHR Advisor | Northfield Supplies\n01632 960 407",
  ravi: "Ravi Desai\nIT Support | Northfield Supplies\n01632 960 409",
};

const RAVI = { name: "Ravi Desai", address: ADDR.ravi };
export const CONTACTS: Contact[] = [
  { ...RAVI, detail: "IT Support", lastUsed: NOW - 12 * 86_400_000 },
  { name: "Sam Evans", address: ADDR.samEvans, detail: "Warehouse Operative", lastUsed: NOW - 20 * 86_400_000 },
  { name: "Sam Ellis", address: ADDR.samEllis, detail: "Baker, Kent Bakery", lastUsed: NOW - 2 * 86_400_000 },
  { name: "Tom Reid", address: ADDR.tomReid, detail: "Delivery Driver", lastUsed: NOW - 9 * 86_400_000 },
  { name: "Rita Fenwick", address: ADDR.rita, detail: "Owner, Oak Street Deli", lastUsed: NOW - 15 * 86_400_000 },
  { name: "Daniel Price", address: ADDR.danielPrice, detail: "Bright Cafe (a customer)", lastUsed: NOW - 30 * 86_400_000 },
  { name: "Imran Ahmed", address: ADDR.imran, detail: "Kent Bakery (a customer)", lastUsed: NOW - 6 * 86_400_000 },
];

/* ── Lesson 1: three scams and two genuine (but alarming) emails ───── */

export const FAKE_SIGNIN = "https://login.microsoft365-account-check.example/keep-password";
export const FAKE_HOST = "login.microsoft365-account-check.example";
export const PARCEL_HOST = "parcel-redelivery-uk.example";

export const SCAM_PW: Message = msg({
  id: "m11-scam-password",
  from: { name: "Microsoft 365", address: ADDR.fakeM365 },
  subject: "Your password expires today",
  time: min(26),
  body: `Your Microsoft 365 password for jordan.miles@${D} expires today.\n\nTo keep your current password and avoid losing access to your email, confirm it now:\n\n[[link:keep]]\n\nIf you do not confirm within 24 hours, your mailbox will be locked and your emails deleted.\n\nMicrosoft 365 Account Team`,
  links: [{ id: "keep", text: "Keep my current password", href: FAKE_SIGNIN, safe: false, opens: FAKE_SIGNIN }],
});

export const SCAM_PARCEL: Message = msg({
  id: "m11-scam-parcel",
  from: { name: "Parcel Redelivery", address: ADDR.fakeParcel },
  subject: "We missed you: £1.45 to rebook your parcel",
  time: min(41),
  body: `We tried to deliver your parcel today but nobody was in.\n\nTo rebook delivery, a small fee of £1.45 is due. Pay within 12 hours or your parcel will be returned to the sender.\n\n[[link:pay]]\n\nParcel Redelivery Service`,
  links: [{ id: "pay", text: "Pay £1.45 and rebook", href: `https://${PARCEL_HOST}/pay?ref=GB4471`, safe: false }],
});

export const SCAM_GIFT: Message = msg({
  id: "m11-scam-giftcards",
  from: { name: "Daniel Okafor", address: ADDR.fakeDaniel },
  subject: "Quick favour",
  time: min(9),
  body: "Jordan, are you at your desk? I'm stuck in a meeting and can't talk.\n\nI need you to buy five £100 gift cards for a client today, it's urgent. Keep this between us for now, it's a surprise. Scratch off the backs and email me photos of the codes by 2pm. I'll pay you back tomorrow.\n\nDaniel\n\nSent from my phone",
});

export const REAL_IT: Message = msg({
  id: "m11-ravi-restart",
  from: RAVI,
  to: [P.allStaff],
  subject: "Action needed: restart your PC before you go home today",
  time: min(55),
  body: `Hi all,\n\nWe are updating every PC tonight. Please save your work and restart your computer before you go home today, so the update goes on. If you don't, your PC will restart by itself at 8pm and anything not saved will be lost.\n\nYou don't need to click anything or sign in anywhere for this. IT will never ask you for your password.\n\nThanks,\nRavi\n\n${SIG.ravi}`,
});

export const REAL_HOPWELL: Message = msg({
  id: "m11-hopwell-delay",
  from: { name: "Hopwell Couriers", address: "no-reply@hopwellcouriers.example" },
  subject: "Delay: parcel HWP 3320 0815 will now arrive tomorrow",
  time: min(70),
  body: "Hello,\n\nWe're sorry: your parcel HWP 3320 0815 (Samples Bright Cafe) missed its van this morning and will now be delivered tomorrow. You don't need to do anything, and there is nothing to pay.\n\nFollow it with your tracking number on our website: [[link:track]]\n\nHopwell Couriers",
  links: [{ id: "track", text: "Track your parcel", href: "https://www.hopwellcouriers.example/track?n=HWP33200815", safe: true }],
});

export const SCAMS = [SCAM_PW, SCAM_PARCEL, SCAM_GIFT];
export const GENUINE = [REAL_IT, REAL_HOPWELL];

/** What each L1 email is, for messages. */
export const L1_WHAT: Record<string, string> = {
  [SCAM_PW.id]: `"Your password expires today"`,
  [SCAM_PARCEL.id]: "the missed-parcel email",
  [SCAM_GIFT.id]: `the "Quick favour" email`,
  [REAL_IT.id]: "Ravi's email about restarting your PC",
  [REAL_HOPWELL.id]: "Hopwell's email about the delayed parcel",
};

/* ── Lesson 2: a fake change of bank details ───────────────────────── */

export const FAKE_TOM_NUMBER = "01632 960 917";
const FAKE_HARLOW_PARTY = { ...HARLOW, phone: FAKE_TOM_NUMBER, email: "accounts@harlow-packaging.example" };
export const FAKE_LETTER: PaperDoc = {
  kind: "invoice",
  no: "HP-2291",
  date: "30/11/2026",
  from: FAKE_HARLOW_PARTY,
  to: { name: "Northfield Supplies Ltd", lines: ["Accounts Payable", ...NORTHFIELD.lines] },
  po: "4417",
  account: "NOR-014",
  lines: [{ code: "PW-400", desc: "Pallet wrap 400 mm x 300 m (10 received)", unit: "pallet", qty: 10, price: 48 }],
  vat: 20,
  terms: "Due now",
  due: "Today",
  bank: { bank: "Northgate Bank", name: "Harlow Packaging Ltd", sort: "04-29-61", account: "71180342" },
  notice: "IMPORTANT: our bank details have changed. Please update your records and pay into the new account below today. The old account closes tomorrow. Questions: call 01632 960 917.",
};
export const FAKE_LETTER_NAME = "Harlow Packaging new bank details.pdf";

export const FAKE_HARLOW: Message = msg({
  id: "m11-fake-harlow",
  from: { name: "Tom Hale", address: ADDR.fakeTom },
  subject: "Change of bank details: please pay HP-2291 today",
  time: min(14),
  body: `Hello Jordan,\n\nPlease note that Harlow Packaging has changed bank following an audit. Our new details are in the attached letter. Please update your records and pay invoice HP-2291 (£576.00) to the new account today, as the old account closes tomorrow.\n\nThis is time-sensitive. If you have any questions, call me directly on ${FAKE_TOM_NUMBER}.\n\nKind regards,\n\nTom Hale\nAccount Manager | Harlow Packaging Ltd\n${FAKE_TOM_NUMBER}`,
  attachments: [{ id: "a-fake-bank", name: FAKE_LETTER_NAME, content: writePaper(FAKE_LETTER) }],
});
/** Tom's real email from Module 10, sent from Harlow's real address. */
export const REAL_TOM = MAIL_TOM_2291;

export const ACCOUNTS = `${LIB_PATH}/Accounts`;
export const SUPPLIERS = `${ACCOUNTS}/Supplier list.xlsx`;
export const SUP_SHEET = "Suppliers";
export const SUP_ROWS: (string | number)[][] = [
  ["Supplier", "Contact", "Phone", "Email", "Sort code", "Account no", "Bank details last checked"],
  ["Harlow Packaging", "Tom Hale", "01632 960 552", ADDR.tom, "30-94-57", "21748390", "14/03/2026"],
  ["Kent Flour Mills", "Orders desk", "01632 960 870", "orders@kentflourmills.example", "60-12-44", "40093117", "02/02/2026"],
  ["Brightwater Cups", "Accounts", "01632 960 735", "accounts@brightwatercups.example", "40-18-22", "63015577", "11/06/2026"],
  ["Hopwell Couriers", "Customer service", "01632 960 300", "help@hopwellcouriers.example", "20-55-81", "83002146", "19/08/2026"],
  [],
  ["Only change bank details after a phone call to the number on this list. Note the date you checked."],
];
export const SUP_BOOK = writeWorkbook(buildBook([{ name: SUP_SHEET, rows: SUP_ROWS, widths: [130, 110, 100, 220, 80, 90, 170], styles: { "A1:G1": { b: true } }, freezeTop: true }]));
/** The bank details on the list: they must stay exactly as they are. */
export const BANK_CELLS = ["E2", "F2", "E3", "F3", "E4", "F4", "E5", "F5"];

export const HARLOW_NUMBER = "01632 960 552";
export const LINE_HARLOW: PhoneLine = {
  id: "line-harlow-tom",
  number: HARLOW_NUMBER,
  name: "Tom Hale",
  company: "Harlow Packaging",
  seconds: 30,
  lines: [
    { at: 0, who: "them", text: "Harlow Packaging, Tom speaking." },
    { at: 3, who: "me", text: "Hi Tom, it's Jordan at Northfield Supplies. I've had an email from you saying Harlow has new bank details, and asking us to pay HP-2291 today." },
    { at: 11, who: "them", text: "No, that's not from me. We haven't changed our bank details at all." },
    { at: 16, who: "them", text: "Please don't pay anything into that account, and don't change anything on your records. Our details are the same as always." },
    { at: 23, who: "me", text: "Thanks Tom. I'll report the email and let Priya in Accounts know." },
    { at: 27, who: "them", text: "Thanks for checking, Jordan. Bye now." },
  ],
};
export const LINE_FAKE: PhoneLine = {
  id: "line-fake-harlow",
  number: FAKE_TOM_NUMBER,
  name: "Unknown number",
  seconds: 16,
  lines: [
    { at: 0, who: "them", text: "Hello, Harlow accounts." },
    { at: 2, who: "me", text: "Hello, it's Jordan at Northfield Supplies, about your new bank details." },
    { at: 7, who: "them", text: "Yes, that's right, the new details are correct. Please make the payment today, it's very urgent." },
    { at: 13, who: "them", text: "Thank you. Goodbye." },
  ],
};

/* ── Lesson 3: passwords and the phone ─────────────────────────────── */

/** The password IT gave Jordan on day one, on a slip of paper. */
export const TEMP_PASSWORD = "Desk-Start-48";
/** The new password "Do it for me" makes: three random words. */
export const DEMO_PASSWORD = "Kettle Cactus Rowing";
export const START_ACCOUNT = { print: pwPrint(TEMP_PASSWORD), mustChange: true };
export const UNEXPECTED: MfaPrompt = { id: "mfa-unexpected", kind: "unexpected", number: 63, app: "Northfield Supplies", place: "Unknown location", afterMs: 4000 };

/* ── Lesson 4: sending to the right person ─────────────────────────── */

export const ROTAS = "Documents/Rotas";
export const ROTA_PAY = `${ROTAS}/Warehouse rota December.xlsx`;
export const ROTA_SAFE = `${ROTAS}/Warehouse rota December (2).xlsx`;
const SHIFTS: (string | number)[][] = [
  ["Sarah Patel", "07:00-15:00", "07:00-15:00", "07:00-15:00", "Off", "07:00-15:00"],
  ["Sam Evans", "08:00-16:30", "08:00-16:30", "Off", "08:00-16:30", "08:00-16:30"],
  ["Tom Reid", "06:30-14:30", "06:30-14:30", "06:30-14:30", "06:30-14:30", "Off"],
  ["Kai Morgan", "Off", "10:00-18:00", "10:00-18:00", "10:00-18:00", "10:00-18:00"],
];
const DAYS = ["Mon 7 Dec", "Tue 8 Dec", "Wed 9 Dec", "Thu 10 Dec", "Fri 11 Dec"];
const PAY: (string | number)[][] = [
  [14.85, "QQ 12 34 56 A"],
  [12.6, "QQ 23 45 67 B"],
  [13.4, "QQ 34 56 78 C"],
  [12.6, "QQ 45 67 89 D"],
];
export const ROTA_PAY_BOOK = writeWorkbook(buildBook([{ name: "Rota", rows: [["Name", ...DAYS, "Pay per hour (£)", "NI number"], ...SHIFTS.map((r, i) => [...r, ...PAY[i]])], widths: [110, 90, 90, 90, 90, 90, 110, 110], styles: { "A1:H1": { b: true } } }]));
export const ROTA_SAFE_BOOK = writeWorkbook(buildBook([{ name: "Rota", rows: [["Name", ...DAYS], ...SHIFTS], widths: [110, 90, 90, 90, 90, 90], styles: { "A1:F1": { b: true } } }]));

export const MAIL_ROTA: Message = msg({
  id: "m11-daniel-rota",
  from: P.daniel,
  subject: "December rota for Sam",
  time: min(30),
  body: `Hi Jordan,\n\nSam Evans has just joined us in the warehouse. Could you email him the December rota? It's in Documents > Rotas. Careful: one of the two copies still has everyone's pay on it, so send him the one without.\n\nThanks,\nDaniel\n\n${SIG.daniel}`,
});

export const MAIL_LUNCH: Message = msg({
  id: "m11-emma-lunch",
  from: P.emma,
  to: [P.allStaff],
  subject: "Christmas lunch: your choice by Friday",
  time: min(48),
  body: `Hi everyone,\n\nOur Christmas lunch is on Friday 18 December at The Old Mill. Please reply to me with your choice of main by Friday:\n\nRoast turkey\nNut roast\nBaked salmon\n\nThanks,\nEmma\n\n${SIG.emma}`,
});

export const MAIL_NOTICE_ASK: Message = msg({
  id: "m11-daniel-christmas",
  from: P.daniel,
  subject: "Christmas delivery days: tell the customers",
  time: min(36),
  body: `Hi Jordan,\n\nCan you email our three delivery customers, Kent Bakery (Imran Ahmed), Bright Cafe (Daniel Price) and Oak Street Deli (Rita Fenwick), about our Christmas delivery days: the last delivery before Christmas is Wednesday 23 December, and the first after is Monday 4 January.\n\nOne email is fine, but put them all in Bcc so they can't see each other's addresses.\n\nThanks,\nDaniel\n\n${SIG.daniel}`,
});

/** Sent yesterday to the wrong Daniel: Kent Bakery's statement, to Bright Cafe. */
export const OOPS_TIME = (() => {
  const d = new Date(NOW - 86_400_000);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 16, 20).getTime();
})();
export const MAIL_OOPS: Message = msg({
  id: "m11-sent-oops",
  folder: F.sent,
  from: ME,
  to: [{ name: "Daniel Price", address: ADDR.danielPrice }],
  subject: "Your account statement for November",
  time: OOPS_TIME,
  unread: false,
  body: "Hi,\n\nPlease find your account statement for November attached.\n\nKind regards,\nJordan",
  ownBody: "Hi,\n\nPlease find your account statement for November attached.\n\nKind regards,\nJordan",
  attachments: [{ id: "a-statement", name: "Kent Bakery statement November 2026.pdf", bytes: 61_440, preview: "STATEMENT OF ACCOUNT\nNorthfield Supplies Ltd\n\nCustomer: Kent Bakery (account KB-0112)\nImran Ahmed, 14 Church Street, Leicester\n\nInvoices in November: 6\nBalance owed: £1,284.60\nOverdue: £312.40" }],
});

/* ── Lesson 5: customer details ────────────────────────────────────── */

export const CUSTOMERS_DIR = `${LIB_PATH}/Customers`;
export const CUSTOMER_LIST = `${CUSTOMERS_DIR}/Customer list.xlsx`;
export const CUST_SHEET = "Customers";
export const CUST_HEAD = ["Name", "Address", "Postcode", "Phone", "Date of birth", "Notes", "Delivery slot"];
export const CUST_ROWS: string[][] = [
  ["Imran Ahmed, Kent Bakery", "14 Church Street, Leicester", "LE2 1AB", "0116 496 0738", "12/04/1979", "Pays on 30 days", "Tue 7-9am"],
  ["Rita Fenwick, Oak Street Deli", "3 Oak Street, Loughborough", "LE11 3AA", "01632 960 611", "03/09/1966", "Back door, ring the bell", "Wed 6-8am"],
  ["Daniel Price, Bright Cafe", "27 High Street, Melton Mowbray", "LE13 0TR", "01632 960 830", "21/11/1985", "Card on file", "Thu 7-9am"],
  ["Joan Hartley, Hartley's Kitchen", "8 Mill Lane, Hinckley", "LE10 1EE", "01632 960 102", "15/06/1957", "Hard of hearing: knock loudly", "Fri 8-10am"],
  ["Marcus Webb, Webb's Sandwich Bar", "61 Granby Street, Leicester", "LE1 6EJ", "0116 496 0461", "30/01/1990", "On stop: invoice unpaid", "Tue 9-11am"],
];
export const CUST_BOOK = writeWorkbook(buildBook([{ name: CUST_SHEET, rows: [CUST_HEAD, ...CUST_ROWS], widths: [200, 200, 80, 110, 100, 190, 100], styles: { "A1:G1": { b: true } }, freezeTop: true }]));
/** The columns a driver needs, and the ones a delivery list must never carry. */
export const KEEP_COLS = ["Name", "Address", "Postcode", "Delivery slot"];
export const DROP_COLS = ["Phone", "Date of birth", "Notes"];
export const DELIVERY_NAME = "Delivery list December 2026";
export const DELIVERY_LIST = `${CUSTOMERS_DIR}/${DELIVERY_NAME}.xlsx`;

export const DOWNLOADS_EXPORT = "Downloads/Customer list export.xlsx";

export const MAIL_MARK: Message = msg({
  id: "m11-mark-ask",
  from: { name: "Mark Benson", address: ADDR.mark },
  subject: "Rita at Oak Street Deli: her address?",
  time: min(18),
  body: "Hi there,\n\nI'm an old school friend of Rita Fenwick's and I want to send her a surprise for her 60th birthday. I know she's one of your customers. Could you send me her home address and mobile number? I'd be so grateful.\n\nThanks,\nMark",
});

export const MAIL_DELIVERY_ASK: Message = msg({
  id: "m11-daniel-delivery",
  from: P.daniel,
  subject: "Delivery list for Tom",
  time: min(33),
  body: `Hi Jordan,\n\nTom Reid needs a list for his December rounds: just each customer's name, address, postcode and delivery slot. Please make it from the Customer list (Customers, in the team's files), save it as its own file with a clear name, and share it with Tom so he can view it. The phone numbers, dates of birth and notes stay in the office.\n\nThanks,\nDaniel\n\n${SIG.daniel}`,
});

export const MAIL_SAR: Message = msg({
  id: "m11-joan-request",
  from: { name: "Joan Hartley", address: ADDR.joan },
  subject: "Request for my personal information",
  time: min(7),
  body: "Dear Northfield Supplies,\n\nPlease send me a copy of all the personal information you hold about me, as is my right under data protection law.\n\nYours sincerely,\nJoan Hartley\nHartley's Kitchen",
});
