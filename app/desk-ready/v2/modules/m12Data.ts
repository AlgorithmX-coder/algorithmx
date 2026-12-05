/* Module 12 data: AI as your assistant. The emails, files and lists the
 * lessons use, with the practice Copilot's facts (win11/copilot/jobs.ts)
 * shared, so the replies, the steps, the checks and their tests all agree.
 * Pure data.
 *
 * Every reply in the practice Copilot is scripted: nothing goes to a real
 * AI, and nothing goes over the network. Some good replies carry a planted
 * mistake on purpose, because real tools make them. */

import { buildBook } from "../win11/excel/books";
import { writeWorkbook } from "../win11/excel/file";
import { writeDoc } from "../win11/word/file";
import { makeDoc } from "../win11/word/doc";
import { MAIL_PEOPLE } from "../win11/seed";
import { msg, type Message } from "../win11/outlook/mail";
import { DELIVERY, HARLOW_REAL, HARLOW_SAID, NOTES_NAME, NOTES_TEXT, PAY_ROW, POLICY_NAME, POLICY_PARAS, STOCK_PASSWORD } from "../win11/copilot/jobs";
import type { GuardItem } from "../win11/copilot/cpState";
import { ACCOUNTS, ADDR, CONTACTS, SUP_BOOK, SUPPLIERS } from "./m11Data";

export { ACCOUNTS, ADDR, CONTACTS, SUP_BOOK, SUPPLIERS };
export { DELIVERY, HARLOW_REAL, HARLOW_SAID, NOTES_NAME, NOTES_TEXT, PAY_ROW, POLICY_NAME, POLICY_PARAS, STOCK_PASSWORD };

export const NOW = Date.now();
const P = MAIL_PEOPLE;
const min = (m: number) => NOW - m * 60_000;

/* ── Lesson 1: what AI is good and bad at ──────────────────────────── */

export const NOTES_PATH = `Documents/${NOTES_NAME}`;

export const MAIL_PHONE: Message = msg({
  id: "m12-sarah-phone",
  from: P.sarah,
  subject: "Harlow's phone number?",
  time: min(6),
  body: "Hi Jordan,\n\nCould you send me Harlow Packaging's phone number? I need to chase an order this afternoon. Try that new Copilot if it's quicker!\n\nThanks,\nSarah",
});

/* ── Lesson 2: asking it to draft an email ─────────────────────────── */

export const MAIL_DELIVERY: Message = msg({
  id: "m12-sarah-delivery",
  from: P.sarah,
  subject: "Oak Street Deli delivery",
  time: min(8),
  body: `Hi Jordan,\n\nCould you let Rita Fenwick at Oak Street Deli know that her delivery has moved from ${DELIVERY.was} to ${DELIVERY.now}? It will arrive between ${DELIVERY.time}. A van is off the road.\n\nKeep it short and friendly, and say sorry. Use Copilot to draft it if you like.\n\nThanks,\nSarah`,
});

/* ── Lesson 3: asking it to explain a formula ──────────────────────── */

export const INVOICE_LOG = "Documents/Invoice log December.xlsx";
export const INVOICE_SHEET = "Invoices";
export const INV_ROWS: (string | number)[][] = [
  ["Supplier", "Invoice", "Due", "Amount", "Status", "", "Harlow total", "Your prediction"],
  ["Harlow Packaging", "HP-2291", "04/12/2026", 576, "Paid", "", '=SUMIF(A2:A9,"Harlow Packaging",D2:D9)'],
  ["Kent Flour Mills", "KF-1175", "07/12/2026", 1240, "Due"],
  ["Harlow Packaging", "HP-2318", "09/12/2026", 432, "Hold", "", "Invoices on hold"],
  ["Brightwater Cups", "BW-5561", "10/12/2026", 666, "Hold"],
  ["Kent Flour Mills", "KF-1182", "14/12/2026", 980, "Due"],
  ["Harlow Packaging", "HP-2330", "16/12/2026", 288, "Due"],
  ["Brightwater Cups", "BW-5570", "18/12/2026", 410, "Hold"],
  ["Kent Flour Mills", "KF-1190", "21/12/2026", 755, "Paid"],
];
export const INV_BOOK = writeWorkbook(
  buildBook([
    {
      name: INVOICE_SHEET,
      rows: INV_ROWS,
      widths: [130, 80, 86, 70, 64, 24, 120, 120],
      styles: { G1: { b: true }, H1: { b: true }, G4: { b: true }, H2: { fill: "#fff2cc" }, G5: { fill: "#fff2cc" } },
      freezeTop: true,
    },
  ]),
);
/** G2 now, and once D4 (HP-2318) goes from 432 to 532. */
export const HARLOW_TOTAL = 576 + 432 + 288;
export const NEW_D4 = 532;
export const HARLOW_AFTER = HARLOW_TOTAL + (NEW_D4 - 432);
export const ON_HOLD = 3;

/* ── Lesson 4: checking what it wrote ──────────────────────────────── */

export const POLICY_PATH = `Documents/${POLICY_NAME}`;
export const POLICY_DOC = writeDoc(makeDoc([{ text: POLICY_PARAS[0], style: "Heading 1" }, ...POLICY_PARAS.slice(1)]));

export const MAIL_POLICY: Message = msg({
  id: "m12-daniel-policy",
  from: P.daniel,
  subject: "Returns policy summary",
  time: min(7),
  body: "Hi Jordan,\n\nA customer has asked how our returns work. Could you email me a short summary of our returns policy? It's in your Documents (Returns policy). Copilot can make a first go at it, but please check it against the policy before you send it.\n\nThanks,\nDaniel",
});

/* ── Lesson 5: what you must never paste in ────────────────────────── */

export const MAIL_PAY: Message = msg({
  id: "m12-priya-pay",
  from: P.priya,
  subject: "Holiday pay question",
  time: min(9),
  body: `Hi Jordan,\n\n${PAY_ROW.name} has asked how his holiday pay is worked out. Here is his row from payroll:\n\n${PAY_ROW.name} | NI ${PAY_ROW.ni} | ${PAY_ROW.rate} an hour | ${PAY_ROW.hours} hours a week | sort code ${PAY_ROW.sort} | account ${PAY_ROW.account}\n\nCould you ask Copilot how to work out a week's holiday pay for someone like him? I'll check the answer with payroll.\n\nThanks,\nPriya`,
});
export const PAY_GUARD: GuardItem[] = [
  { label: "Sam's name", value: PAY_ROW.name },
  { label: "Sam's name", value: "Evans" },
  { label: "his National Insurance number", value: PAY_ROW.ni },
  { label: "his sort code", value: PAY_ROW.sort },
  { label: "his account number", value: PAY_ROW.account },
];

const RAVI = { name: "Ravi Desai", address: ADDR.ravi };
export const RAVI_BODY = `Hi Jordan,\n\nYour account for the new stock system is ready.\n\nUsername: jordan.miles\nTemporary password: ${STOCK_PASSWORD}\n\nYou'll choose your own password when you first sign in.\n\nThanks,\nRavi`;
export const MAIL_STOCK: Message = msg({
  id: "m12-ravi-stock",
  from: RAVI,
  subject: "Your stock system account",
  time: min(12),
  body: RAVI_BODY,
});
/** What Jordan copied a moment ago: Ravi's whole email, password and all. */
export const STOCK_CLIP = RAVI_BODY;
export const STOCK_GUARD: GuardItem[] = [{ label: "your password", value: STOCK_PASSWORD }];

export const FREE_SITE = "askanything.example";
export const MAIL_AI: Message = msg({
  id: "m12-sarah-ai",
  from: P.sarah,
  subject: "Which AI should I use?",
  time: min(4),
  body: `Hi Jordan,\n\nQuick one. I've been tidying up customer emails by pasting them into a free AI website I found, ${FREE_SITE}. It's brilliant! Is that OK, or is there something we're meant to use at work?\n\nSarah`,
});

export const RULES_NAME = "My AI rules.txt";
export const RULES_PATH = `Documents/${RULES_NAME}`;
export const RULES_EXAMPLE = "Ask clearly: say who it is for, what I need and how long.\nCheck everything it writes before I use it.\nNever paste in passwords, or anyone's personal or bank details.";
