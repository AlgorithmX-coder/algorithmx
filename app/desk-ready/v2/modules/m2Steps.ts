/* Module 2 Do-it steps: writing real work emails in the practice Outlook,
 * on the ONE remembered practice computer every module shares (desk2:pc).
 * Pure data plus the pure checks from m2Checks.ts, so the tests can read it
 * without React.
 *
 * Every step starts the simulator with Outlook open and says what it NEEDS
 * (the emails it is about, the people, the files, the colleague who will
 * answer); the simulator adds whatever is missing and leaves the rest of
 * the learner's computer alone (win11/ensure.ts). Each job comes from the
 * Northfield Supplies cast of Modules 1 and 7, and each is judged on the
 * email actually sent, never on exact wording. */

import type { DoIt, SimStep } from "../shell/types";
import type { SimSeed } from "../shell/sim";
import type { Needs } from "../win11/ensure";
import { MAIL_PEOPLE, northfieldMail } from "../win11/seed";
import { DEFAULT_SIGS, F, ME, SIGNATURE, msg, type Contact, type Message, type ReplyRule } from "../win11/outlook/mail";
import { at, practiceDay } from "../win11/outlook/cal";
import { ADDR, sentSigReason, settingsPageStep, sigEditStep, twoEmailsHold, twoEmailsStep, writeHold, writeStep, type Fact, type Part, type Sent, type SigWant, type WriteSpec } from "./m2Checks";

/* ── the people and emails Module 2 adds to Jordan's mailbox ────────── */

const P = MAIL_PEOPLE;
const NOW = Date.now();
const min = (m: number) => NOW - m * 60_000;
const daysAgo = (d: number, h: number, m = 0) => {
  const x = new Date(NOW);
  return new Date(x.getFullYear(), x.getMonth(), x.getDate() - d, h, m).getTime();
};

const SEEDED = northfieldMail(NOW);
/** Imran's email about a call: lunchtime on the practice day, so the call he
 *  is offered (3pm) is always later the same afternoon (the step's clock is 13:05). */
const IMRAN_CALL_AT = at(practiceDay(NOW), 12, 19);
/** Sarah asks for cover at 2pm: mid-morning on the practice day, and the
 *  step's clock is 11:45, so 2pm is always still to come (and before the
 *  13:05 of the lesson's last step). */
const SARAH_COVER_AT = at(practiceDay(NOW), 11, 32);
const seeded = (id: string): Message => {
  const x = SEEDED.messages.find((m) => m.id === id);
  if (!x) throw new Error(`No seeded email ${id}`);
  return { ...x };
};

const PRIYA_SHARMA = { name: "Priya Sharma", address: ADDR.priyaSharma };
const SIG = {
  daniel: "Daniel Okafor\nOffice Manager | Northfield Supplies\n01632 960 400",
  emma: "Emma Clarke\nHR Advisor | Northfield Supplies\n01632 960 407",
  priya: "Priya Shah\nAccounts | Northfield Supplies\n01632 960 405",
  sarah: "Sarah Patel\nWarehouse Supervisor | Northfield Supplies\n01632 960 412",
  tom: "Tom Hale\nAccount Manager, Harlow Packaging",
  sharma: "Priya Sharma\nCredit Control, Harlow Packaging",
};

/** Contacts the suggestions need. */
const CONTACTS: Contact[] = [
  { ...PRIYA_SHARMA, detail: "Credit Control, Harlow Packaging", lastUsed: min(60 * 24 * 12) },
  { ...P.allStaff, detail: "Everyone at Northfield Supplies", lastUsed: min(60 * 24 * 40) },
];

/** The facts of the module, matched exactly. */
export const NEW_PHONE = "01632 960 431";
export const OLD_PHONE = "01632 960 409";
const T = {
  /* times, in the ways people write them */
  am7: /(\b0?7[:.]00\b|\b7\s*(am|a\.m\.|o'?clock)|\bseven\b|\b(between|from)\s+0?7\b)/i,
  am8: /(\b0?8[:.]00\b|\b8\s*(am|a\.m\.|o'?clock)|\beight\b|\bby\s+0?8\b)/i,
  am9: /(\b0?9[:.]00\b|\b9\s*(am|a\.m\.|o'?clock)|\bnine\b|\b(and|to|until|till|-)\s*0?9\b)/i,
  am11: /(\b11[:.]00\b|\b11\s*(am|a\.m\.|o'?clock)|\beleven\b|\bat\s+11\b)/i,
  pm2: /(\b14[:.]00\b|\b2\s*(pm|p\.m\.|o'?clock)|\btwo\s*(pm|o'?clock)?\b|\bat\s+2\b)/i,
  pm3: /(\b15[:.]00\b|\b3\s*(pm|p\.m\.|o'?clock)|\bthree\s*(pm|o'?clock)?\b|\bat\s+3\b)/i,
};
const THU = /\bthu(r|rs|rsday)?\b/i;
const FRI = /\bfri(day)?\b/i;
const DAMAGE = /\b(damag\w*|crush\w*|broken|split|squash\w*|dented|smashed|ruined|torn|wrecked)\b/i;

export const M2_MAIL = {
  sarah4452: msg({
    id: "m2-sarah-4452",
    from: P.sarah,
    subject: "This morning's Harlow delivery",
    time: min(9),
    body: `Hi Jordan,\n\nThis morning's delivery from Harlow Packaging, order 4452, came in with 3 boxes crushed. The rest is fine. Could you let Tom know?\n\nThanks,\nSarah\n\n${SIG.sarah}`,
  }),
  emmaXmas: msg({
    id: "m2-emma-xmas",
    from: P.emma,
    subject: "Days off over Christmas",
    time: min(14),
    body: `Hi Jordan,\n\nIf you'd like any days off over Christmas, just email me. Please put the dates in the subject, so I can see them at a glance in my inbox.\n\nThanks,\nEmma\n\n${SIG.emma}`,
  }),
  sarahBayC: msg({
    id: "m2-sarah-bayc",
    from: P.sarah,
    subject: "Bay C recount",
    time: min(18),
    body: `Hi Jordan,\n\nHas the bay C recount gone on the stock sheet yet?\n\nSarah\n\n${SIG.sarah}`,
  }),
  priyaFriday: msg({
    id: "m2-priya-friday",
    from: P.priya,
    subject: "Is Daniel in on Friday?",
    time: min(21),
    body: `Hi Jordan,\n\nIs Daniel in the office on Friday? I need him to sign the cheques for Harlow Packaging.\n\nThanks,\nPriya\n\n${SIG.priya}`,
  }),
  danielStatement: msg({
    id: "m2-daniel-statement",
    from: P.daniel,
    subject: "Harlow's November statement",
    time: min(24),
    body: `Hi Jordan,\n\nCould you email Priya Sharma in credit control at Harlow Packaging, and ask her for a copy of our November statement? You haven't dealt with her before.\n\nThanks,\nDaniel\n\n${SIG.daniel}`,
  }),
  danielClosing: msg({
    id: "m2-daniel-closing",
    from: P.daniel,
    subject: "Christmas Eve",
    time: min(27),
    body: `Hi Jordan,\n\nCould you let everyone know that the office closes early, at 3pm, on Thursday 24 December? Send it to All Staff.\n\nThanks,\nDaniel\n\n${SIG.daniel}`,
  }),
  danielWholemeal: msg({
    id: "m2-daniel-wholemeal",
    from: P.daniel,
    subject: "Wholemeal flour",
    time: min(30),
    body: `Hi Jordan,\n\nCould you email Kent Flour Mills and ask them to add 10 sacks of wholemeal flour to Thursday's delivery? Their orders address is orders@kentflourmills.example. There's no name on it.\n\nThanks,\nDaniel\n\n${SIG.daniel}`,
  }),
  sarahFlour: msg({
    id: "m2-sarah-flour",
    from: P.sarah,
    subject: "Flour this week?",
    time: min(33),
    body: `Hi Jordan,\n\nWhen is Kent Flour Mills delivering this week, and how many sacks? I need to clear space in the warehouse.\n\nSarah\n\n${SIG.sarah}`,
  }),
  danielCredit: msg({
    id: "m2-daniel-credit",
    from: P.daniel,
    subject: "Order 4452: credit note",
    time: min(36),
    body: `Hi Jordan,\n\nTom can send us new boxes or a credit note for the 3 crushed boxes on order 4452. We'd rather have the credit note. Could you ask him for one, and say we need it by Friday?\n\nThanks,\nDaniel\n\n${SIG.daniel}`,
  }),
  danielTwo: msg({
    id: "m2-daniel-two",
    from: P.daniel,
    subject: "Two things, please",
    time: min(39),
    body: `Hi Jordan,\n\nTwo things, please. Could you tell Priya that Tom's invoice HP-2291 is approved, so she can pay it? And the fire door in bay 3 won't close again: could you ask Facilities to fix it today?\n\nThanks,\nDaniel\n\n${SIG.daniel}`,
  }),
  sarahCover: msg({
    id: "m2-sarah-cover",
    from: P.sarah,
    subject: "Goods-in desk at 2pm",
    time: SARAH_COVER_AT,
    body: `Hi Jordan,\n\nCould you cover the goods-in desk for half an hour at 2pm today, while I'm in a meeting?\n\nSarah\n\n${SIG.sarah}`,
  }),
  danielPhone: msg({
    id: "m2-daniel-phone",
    from: P.daniel,
    subject: "Your new phone number",
    time: min(45),
    body: `Hi Jordan,\n\nIT have moved your phone to your new desk, so your direct line is now ${NEW_PHONE}. Could you update your email signature, so customers have the right number?\n\nThanks,\nDaniel\n\n${SIG.daniel}`,
  }),
  imranCall: msg({
    id: "m2-imran-call",
    from: P.imran,
    subject: "Thursday's delivery time",
    time: IMRAN_CALL_AT,
    body: "Hello Jordan,\n\nCould someone ring me today about Thursday's delivery? I'd like to change the time.\n\nImran Ahmed\nOwner, Kent Bakery",
  }),
  sent4420: msg({
    id: "m2-sent-4420",
    folder: F.sent,
    from: ME,
    to: [P.imran],
    subject: "Invoice 4420",
    time: daysAgo(7, 10, 5),
    unread: false,
    external: false,
    body: `Hello Imran,\n\nInvoice 4420, for £312.50, was due on 16 November. Could you let me know when it will be paid?\n\nKind regards,\nJordan\n\n${SIGNATURE}`,
    ownBody: "Hello Imran,\n\nInvoice 4420, for £312.50, was due on 16 November. Could you let me know when it will be paid?\n\nKind regards,\nJordan",
  }),
  sentWrongWeek: msg({
    id: "m2-sent-ts-wrong",
    folder: F.sent,
    from: ME,
    to: [P.priya],
    subject: "Timesheet 16-11-2026",
    time: min(95),
    unread: false,
    external: false,
    body: `Hi Priya,\n\nMy timesheet for the week of 16 November is attached.\n\nThanks,\nJordan\n\n${SIGNATURE}`,
    ownBody: "Hi Priya,\n\nMy timesheet for the week of 16 November is attached.\n\nThanks,\nJordan",
    attachments: [{ id: "a-m2-ts14", name: "Timesheet 14-11-2026.txt", bytes: 98 }],
  }),
  priyaWrongWeek: msg({
    id: "m2-priya-wrongweek",
    from: P.priya,
    subject: "RE: Timesheet 16-11-2026",
    time: min(70),
    inReplyTo: "m2-sent-ts-wrong",
    body: `Hi Jordan,\n\nThe timesheet you sent is for the week ending 14 November, not the week of 16 November. Could you send me the right one?\n\nThanks,\nPriya\n\n${SIG.priya}`,
  }),
  danielLate: msg({
    id: "m2-daniel-late",
    from: P.daniel,
    subject: "Kent Bakery's late delivery",
    time: min(52),
    body: `Hi Jordan,\n\nCould you reply to Imran about Friday's late delivery, and say sorry for us? The van had a flat tyre on the way. From this week, Kent Bakery will be our first delivery of the day, so they will have it by 8am.\n\nThanks,\nDaniel\n\n${SIG.daniel}`,
  }),
  tomPayment: msg({
    id: "m2-tom-payment",
    from: P.tom,
    subject: "Payment for HP-2291",
    time: min(55),
    body: `Hi Jordan,\n\nWe haven't yet had payment for invoice HP-2291, which was due on Friday 13 November. Could you look into it for me?\n\nKind regards,\n${SIG.tom}`,
  }),
};

/* ── colleagues who answer (every time the right email goes) ───────── */

/** A colleague who answers every time the right email goes; `once` for a
 *  first answer that a later email on the same order must not set off. */
const answer = (id: string, from: { name: string; address: string }, body: string, when: ReplyRule["when"], extra: Partial<ReplyRule["reply"]> = {}, delayMs = 6000, once = false): ReplyRule => ({
  id,
  when,
  delayMs,
  once,
  reply: { id: `${id}-reply`, from, body, ...extra },
});

export const M2_RULES = {
  tom4452: answer("r-m2-tom-4452", P.tom, `Hi Jordan,\n\nSorry about that. We can send new boxes or a credit note: just let me know which you'd prefer.\n\nKind regards,\n${SIG.tom}`, { to: ADDR.tom, subjectIncludes: "4452", forward: false }, {}, 6000, true),
  emmaXmas: answer("r-m2-emma-xmas", P.emma, `Thanks Jordan, that's fine. I've put 21 to 23 December in the holiday diary.\n\nEmma\n\n${SIG.emma}`, { to: ADDR.emma, subjectIncludes: "21" }),
  sarahBayC: answer("r-m2-sarah-bayc", P.sarah, `Brilliant, thanks.\n\nSarah\n\n${SIG.sarah}`, { to: ADDR.sarah, inReplyTo: "m2-sarah-bayc" }),
  sarahFlourDay: answer("r-m2-sarah-flourday", P.sarah, `Yes, we can take it on Thursday morning. I'll keep the bay by the door clear.\n\nSarah\n\n${SIG.sarah}`, { to: ADDR.sarah, subjectIncludes: "flour", forward: false }, {}, 6000, true),
  priyaFriday: answer("r-m2-priya-friday", P.priya, `Great, thanks Jordan.\n\nPriya\n\n${SIG.priya}`, { to: ADDR.priya, inReplyTo: "m2-priya-friday" }),
  danielClosing: answer("r-m2-daniel-closing", P.daniel, `Thanks Jordan, that's clear. I'll pin a copy on the staff noticeboard too.\n\nDaniel\n\n${SIG.daniel}`, { to: ADDR.allStaff }),
  sharmaStatement: answer(
    "r-m2-sharma-statement",
    PRIYA_SHARMA,
    `Dear Jordan,\n\nThank you for your email. Please find our November statement attached.\n\nKind regards,\n${SIG.sharma}`,
    { to: ADDR.priyaSharma, subjectIncludes: "statement" },
    {
      attachments: [
        {
          id: "a-m2-statement",
          name: "Statement November 2026.pdf",
          bytes: 61_440,
          preview: "STATEMENT OF ACCOUNT\nHarlow Packaging Ltd\n\nCustomer: Northfield Supplies\nPeriod: November 2026\n\nHP-2291  12 pallets stretch wrap  £691.20\n\nBalance due: £691.20",
        },
      ],
    },
  ),
  kentWholemeal: answer("r-m2-kent-wholemeal", P.kentFlour, "Hello,\n\nThat's added: 40 sacks of plain flour and 10 sacks of wholemeal on Thursday, between 07:00 and 09:00.\n\nKent Flour Mills", { to: P.kentFlour.address, bodyIncludes: "wholemeal" }),
  facilitiesToner: answer("r-m2-fac-toner", P.facilities, "Thanks Jordan, we'll replace the toner first thing tomorrow.\n\nFacilities Team", { to: P.facilities.address, bodyIncludes: "toner" }),
  sarahFlour: answer("r-m2-sarah-flour", P.sarah, `Perfect, I'll have the space ready on Thursday.\n\nSarah\n\n${SIG.sarah}`, { to: ADDR.sarah, inReplyTo: "m2-sarah-flour" }),
  tomCredit: answer("r-m2-tom-credit", P.tom, `Hi Jordan,\n\nNo problem. I'll send a credit note for the 3 boxes by Friday.\n\nKind regards,\n${SIG.tom}`, { to: ADDR.tom, bodyIncludes: "credit" }),
  priyaApproved: answer("r-m2-priya-approved", P.priya, `Thanks Jordan, I'll pay it today.\n\nPriya\n\n${SIG.priya}`, { to: ADDR.priya, subjectIncludes: "2291", forward: false }),
  facilitiesDoor: answer("r-m2-fac-door", P.facilities, "Thanks Jordan, someone will look at the bay 3 fire door this afternoon.\n\nFacilities Team", { to: P.facilities.address, bodyIncludes: "door" }),
  sarahCover: answer("r-m2-sarah-cover", P.sarah, `Thank you, see you at 2.\n\nSarah\n\n${SIG.sarah}`, { to: ADDR.sarah, inReplyTo: "m2-sarah-cover" }),
  imranCall: answer("r-m2-imran-call", P.imran, "Thank you, Jordan. I'll be by the phone at 3.\n\nImran", { to: ADDR.imran, inReplyTo: "m2-imran-call" }),
  imran4420: answer("r-m2-imran-4420", P.imran, "Hello Jordan,\n\nSorry, this slipped through. We'll pay invoice 4420 on Friday.\n\nImran Ahmed\nOwner, Kent Bakery", { to: ADDR.imran, inReplyTo: "m2-sent-4420" }),
  priyaRightWeek: answer("r-m2-priya-rightweek", P.priya, `That's the one, thanks Jordan.\n\nPriya\n\n${SIG.priya}`, { to: ADDR.priya, inReplyTo: "m2-priya-wrongweek", attachment: "Timesheet 16-11-2026" }),
  imranLate: answer("r-m2-imran-late", P.imran, "Thank you, Jordan. That's good to hear. We'll look out for the van by 8am.\n\nImran", { to: ADDR.imran, inReplyTo: "m-imran-late" }),
  priyaChase: answer("r-m2-priya-chase", P.priya, `Thanks Jordan. I've found it: it went out yesterday. I'll let Tom know.\n\nPriya\n\n${SIG.priya}`, { to: ADDR.priya, inReplyTo: "m2-tom-payment", forward: true }),
};

/* ── the seeds ─────────────────────────────────────────────────────── */

/** Outlook open on the Inbox, with what the step needs. */
const outlook = (needs: Needs): SimSeed => ({ open: ["outlook"], needs: { contacts: CONTACTS, ...needs } });

/** What the learner might paste instead of writing: the email the job came in, and the step's own words. */
const src = (...xs: Message[]) => xs.map((x) => x.body);

/* ── 1. A subject line that says what is inside ────────────────────── */

const ORDER_4452: Fact = { re: /\b4452\b/, need: "say which order, 4452" };
const NOT_4452 = { re: /^(?![\s\S]*\b4452\b)[\s\S]*\b4\d{3}\b/, say: "The order number is not right. It is 4452: the number on Sarah's email, and the one Tom will look up." };

const SAY_DAMAGED = "Sarah has emailed: this morning's Harlow Packaging delivery, order 4452, came in with 3 boxes crushed. Click New mail and write to Tom Hale. Give it a subject that says which order and what is wrong, write a line or two saying what happened, then Send.";
const DAMAGED: WriteSpec = {
  mode: "new",
  source: { id: "m2-sarah-4452", desc: "Sarah's email", sender: ADDR.sarah },
  want: { to: [ADDR.tom] },
  subjectNeeds: [ORDER_4452, { re: DAMAGE, need: "say what is wrong with it (3 boxes crushed)" }],
  subjectWrong: [NOT_4452],
  subjectExample: "Order 4452: 3 boxes crushed",
  facts: [
    { re: /\b(3|three)\b/i, need: "say how many boxes, 3" },
    { re: DAMAGE, need: "say what happened to them (crushed)" },
  ],
  wrong: [NOT_4452, { re: /\b(2|4|5|6|13|30|two|four|five|six)\s+(\w+\s+)?(boxes|cartons|cases)\b/i, say: "Sarah counted 3 crushed boxes. Check the number in your message." }],
  reader: "Tom",
  copied: [...src(M2_MAIL.sarah4452), SAY_DAMAGED],
  example: "Hi Tom, order 4452 arrived this morning with 3 boxes crushed. Could you let me know what you can do?",
};

const SAY_HOLIDAY = "You would like 21, 22 and 23 December off. Emma asks for the dates in the subject. Click New mail and write to Emma Clarke: a subject that says it is a holiday request and gives the dates, a line asking for the days, then Send.";
const HOLIDAY: WriteSpec = {
  mode: "new",
  source: { id: "m2-emma-xmas", desc: "Emma's email", sender: ADDR.emma },
  want: { to: [ADDR.emma] },
  subjectNeeds: [
    { re: /holiday|leave|time\s*off|days?\s*off|off\s+work|annual/i, need: "say what it is (a holiday request)" },
    { re: /\b21(st)?\b/, need: "give the first day, 21 December" },
    { re: /\b23(rd)?\b/, need: "give the last day, 23 December" },
    { re: /\bdec(ember)?\b|[/.-]12\b/i, need: "say the month, December" },
  ],
  subjectExample: "Holiday request: 21 to 23 December",
  facts: [{ re: /\b21(st)?\b[\s\S]*\b23(rd)?\b/, need: "ask for the days, 21 to 23 December" }],
  reader: "Emma",
  copied: [...src(M2_MAIL.emmaXmas), SAY_HOLIDAY],
  example: "Hi Emma, could I have 21 to 23 December off, please?",
};

const SAY_KEEP = "Sarah asks whether the bay C recount has gone on the stock sheet. It has. Open her email, Bay C recount, press Reply, and tell her. Leave the subject as it is, then Send.";
const KEEP: WriteSpec = {
  mode: "reply",
  source: { id: "m2-sarah-bayc", desc: "Sarah's email, Bay C recount", sender: ADDR.sarah },
  want: { to: [ADDR.sarah] },
  keepSubject: "Bay C recount",
  facts: [{ re: /\b(yes|yep|yeah|done|it has|it is|it's|updated|added|gone on|on the (stock )?sheet|all in)\b/i, need: "answer her question (yes, it is on the stock sheet)" }],
  reader: "Sarah",
  example: "Hi Sarah, yes, the recount is on the stock sheet now.",
};

const SAY_NEWTOPIC = "Something new for Sarah: Kent Flour Mills are bringing 40 sacks of flour on Thursday morning. This is not about the bay C recount, so click New mail (not Reply). Write to Sarah Patel with a subject about the flour delivery on Thursday, ask whether the warehouse can take it, then Send.";
const NEWTOPIC: WriteSpec = {
  mode: "new",
  source: { id: "m2-sarah-bayc", desc: "Sarah's email, Bay C recount", sender: ADDR.sarah },
  want: { to: [ADDR.sarah] },
  subjectNeeds: [
    { re: /\bflour\b/i, need: "say what it is about (the flour delivery)" },
    { re: THU, need: "say which day, Thursday" },
  ],
  subjectExample: "Flour delivery on Thursday morning",
  facts: [
    { re: /\b40\b|\bforty\b/i, need: "say how many sacks, 40" },
    { re: THU, need: "say which day, Thursday" },
  ],
  wrong: [{ re: /^(?![\s\S]*\b(40|forty)\b)[\s\S]*\b\d+\s+sacks\b/i, say: "Kent Flour Mills are bringing 40 sacks. Check the number in your message." }],
  ask: true,
  reader: "Sarah",
  copied: [SAY_NEWTOPIC],
  example: "Hi Sarah, Kent Flour Mills are bringing 40 sacks of flour on Thursday morning. Can the warehouse take them?",
};

export const SUBJECT_DO: DoIt = {
  format: "Write the subject",
  intro: "Four real emails. The skill is the subject line: what it is about and the detail that matters, so people know before they open it. You write every word.",
  steps: [
    {
      kind: "sim",
      id: "m2-subj-damaged",
      say: SAY_DAMAGED,
      hints: ["A good subject is the thing, then what about it. Put in the number Tom will look up: the order number.", "New mail, type tom in To and choose Tom Hale. Subject: Order 4452: 3 boxes crushed. Then a line saying what happened, and Send."],
      didIt: "I clicked New mail, chose Tom Hale, typed the subject Order 4452: 3 boxes crushed, wrote what happened and pressed Send.",
      done: "Tom knows what it is and which order before he opens it.",
      seed: outlook({ messages: [M2_MAIL.sarah4452], rules: [M2_RULES.tom4452] }),
      showMe: "outlook.newMail",
      perform: [
        { action: "newMail" },
        { action: "addRecipient", arg: { text: "tom", field: "to", address: ADDR.tom } },
        { action: "typeSubject", arg: "Order 4452: 3 boxes crushed" },
        { action: "typeBody", arg: "Hi Tom,\nOrder 4452 came in this morning with 3 boxes crushed. The rest is fine. Could you let me know what you can do?\nThanks,\nJordan" },
        { action: "sendMail" },
      ],
      commit: "auto",
      check: writeStep(DAMAGED),

      holdSend: writeHold(DAMAGED),
    },
    {
      kind: "sim",
      id: "m2-subj-holiday",
      say: SAY_HOLIDAY,
      hints: ["Emma will see the subject in her list before she opens anything. Put what it is, then the dates.", "New mail, type emm in To and choose Emma Clarke. Subject: Holiday request: 21 to 23 December. Then ask for the days, and Send."],
      didIt: "I clicked New mail, chose Emma Clarke, typed the subject Holiday request: 21 to 23 December, asked for the days and pressed Send.",
      done: "The dates are in the subject, so Emma can see them at a glance.",
      seed: outlook({ messages: [M2_MAIL.emmaXmas], rules: [M2_RULES.emmaXmas] }),
      showMe: "outlook.newMail",
      perform: [
        { action: "newMail" },
        { action: "addRecipient", arg: { text: "emm", field: "to", address: ADDR.emma } },
        { action: "typeSubject", arg: "Holiday request: 21 to 23 December" },
        { action: "typeBody", arg: "Hi Emma,\nCould I have 21 to 23 December off, please?\nThanks,\nJordan" },
        { action: "sendMail" },
      ],
      commit: "auto",
      check: writeStep(HOLIDAY),

      holdSend: writeHold(HOLIDAY),
    },
    {
      kind: "sim",
      id: "m2-subj-keep",
      say: SAY_KEEP,
      hints: ["When you press Reply, the subject is filled in for you with RE: in front. That keeps the whole conversation together.", "Open Sarah's email, press Reply, type your answer above her email, and press Send. Do not touch the subject."],
      didIt: "I opened Sarah's email, pressed Reply, left the subject as RE: Bay C recount, wrote that it is on the stock sheet and pressed Send.",
      done: "Same subject, with RE: in front, so Sarah sees it with her question.",
      seed: outlook({ messages: [M2_MAIL.sarahBayC], rules: [M2_RULES.sarahBayC] }),
      showMe: "outlook.read.reply",
      perform: [
        { action: "openMail", arg: "m2-sarah-bayc" },
        { action: "reply", arg: "m2-sarah-bayc" },
        { action: "typeBody", arg: "Hi Sarah,\nYes, the recount is on the stock sheet now.\nThanks,\nJordan" },
        { action: "sendMail" },
      ],
      commit: "auto",
      check: writeStep(KEEP),

      holdSend: writeHold(KEEP),
    },
    {
      kind: "sim",
      id: "m2-subj-new",
      say: SAY_NEWTOPIC,
      hints: ["A new topic gets a new email with its own subject. A reply to Bay C recount would hide it in that conversation.", "New mail, type sar in To and choose Sarah Patel. Subject: Flour delivery on Thursday morning. Then say it is 40 sacks, ask if the warehouse can take them, and Send."],
      didIt: "I clicked New mail, chose Sarah Patel, typed the subject Flour delivery on Thursday morning, asked whether the warehouse can take the 40 sacks and pressed Send.",
      done: "A new topic, a new email, a subject that says what it is.",
      seed: outlook({ messages: [M2_MAIL.sarahBayC], rules: [M2_RULES.sarahFlourDay] }),
      showMe: "outlook.newMail",
      perform: [
        { action: "newMail" },
        { action: "addRecipient", arg: { text: "sar", field: "to", address: ADDR.sarah } },
        { action: "typeSubject", arg: "Flour delivery on Thursday morning" },
        { action: "typeBody", arg: "Hi Sarah,\nKent Flour Mills are bringing 40 sacks of flour on Thursday morning. Can the warehouse take them?\nThanks,\nJordan" },
        { action: "sendMail" },
      ],
      commit: "auto",
      check: writeStep(NEWTOPIC),

      holdSend: writeHold(NEWTOPIC),
    },
  ],
};

/* ── 2. Starting it off: greetings ─────────────────────────────────── */

const SAY_COLLEAGUE = "Priya in Accounts asks if Daniel is in on Friday. His calendar shows he is in all day. Open her email, press Reply, and start with a greeting that suits a colleague. Tell her yes, then Send.";
const COLLEAGUE: WriteSpec = {
  mode: "reply",
  source: { id: "m2-priya-friday", desc: "Priya's email, Is Daniel in on Friday?", sender: ADDR.priya },
  want: { to: [ADDR.priya] },
  greet: { kind: "name", first: "Priya", last: "Shah", pron: "her", example: "Hi Priya,", who: "Priya" },
  facts: [{ re: /\b(yes|yep|yeah|he is|he's|he will be|he'll be|in all day|is in|will be in)\b/i, need: "answer her: yes, Daniel is in on Friday" }],
  wrong: [{ re: /\b(he('s| is) not|he isn'?t|not in|is away|he'?s away|he is off|he'?s off|on holiday)\b/i, say: "Daniel's calendar says he is in all day on Friday, so the answer is yes." }],
  reader: "Priya",
  example: "Hi Priya, yes, Daniel is in all day on Friday.",
};

const SAY_FORMAL = "Daniel asks you to email Priya Sharma in credit control at Harlow Packaging, who has never met you, for a copy of our November statement. Click New mail, choose Priya Sharma (Harlow Packaging, not Priya Shah), start with a formal greeting, ask for the statement, then Send.";
const FORMAL: WriteSpec = {
  mode: "new",
  source: { id: "m2-daniel-statement", desc: "Daniel's email", sender: ADDR.daniel },
  want: { to: [ADDR.priyaSharma] },
  subjectNeeds: [
    { re: /statement/i, need: "say what you need (the statement)" },
    { re: /\bnov(ember)?\b|[/.-]11\b/i, need: "say which month, November" },
  ],
  subjectExample: "November statement, please",
  greet: { kind: "formal", first: "Priya", last: "Sharma", pron: "her", example: "Dear Ms Sharma,", who: "Priya Sharma" },
  facts: [
    { re: /statement/i, need: "say what you need (a copy of our statement)" },
    { re: /\bnov(ember)?\b/i, need: "say which month, November" },
  ],
  ask: true,
  reader: "Ms Sharma",
  copied: [...src(M2_MAIL.danielStatement), SAY_FORMAL],
  example: "Dear Ms Sharma, could you send me a copy of our November statement, please?",
};

const SAY_GROUP = "Daniel asks you to tell everyone that the office closes at 3pm on Thursday 24 December. Click New mail, choose All Staff in To, start with a greeting for the whole group, say when the office closes, then Send.";
const GROUP_SPEC: WriteSpec = {
  mode: "new",
  source: { id: "m2-daniel-closing", desc: "Daniel's email", sender: ADDR.daniel },
  want: { to: [ADDR.allStaff] },
  subjectNeeds: [
    { re: /clos|shut|early|hours|finish/i, need: "say what it is about (the office closing early)" },
    { re: /\b24(th)?\b|christmas\s+eve/i, need: "say which day, 24 December" },
  ],
  subjectExample: "Office closes at 3pm on 24 December",
  greet: { kind: "group", example: "Hi everyone,", who: "everyone at Northfield" },
  facts: [
    { re: T.pm3, need: "give the time, 3pm" },
    { re: /\b24(th)?\b|christmas\s+eve/i, need: "give the day, 24 December" },
  ],
  wrong: [{ re: /^(?![\s\S]*(\b3\s*(pm|p\.m\.)|\b15[:.]00|\bthree))[\s\S]*\b(1[0-2]|[1-9])\s*(pm|p\.m\.)/i, say: "Daniel said the office closes at 3pm. Check the time in your message." }],
  reader: "everyone",
  copied: [...src(M2_MAIL.danielClosing), SAY_GROUP],
  example: "Hi everyone, the office closes early, at 3pm, on Thursday 24 December.",
};

const SAY_NONAME = "Daniel asks you to email Kent Flour Mills' orders address, which has no person's name on it, to add 10 sacks of wholemeal flour to Thursday's delivery. Click New mail, choose Kent Flour Mills, start with a greeting that needs no name, ask for the extra sacks, then Send.";
const NONAME: WriteSpec = {
  mode: "new",
  source: { id: "m2-daniel-wholemeal", desc: "Daniel's email", sender: ADDR.daniel },
  want: { to: [P.kentFlour.address] },
  subjectNeeds: [{ re: /wholemeal|flour|thursday|order|delivery/i, need: "say what it is about (Thursday's flour order)" }],
  subjectExample: "Thursday's delivery: 10 sacks of wholemeal",
  greet: { kind: "noname", org: ["Kent Flour Mills"], example: "Hello, or Dear Sir or Madam,", who: "Kent Flour Mills" },
  facts: [
    { re: /\b(10|ten)\b/i, need: "say how many, 10 sacks" },
    { re: /wholemeal/i, need: "say which flour, wholemeal" },
    { re: THU, need: "say it is for Thursday's delivery" },
  ],
  wrong: [{ re: /^(?![\s\S]*\b(10|ten)\b)[\s\S]*\b\d+\s+(more\s+)?sacks\s+of\s+wholemeal/i, say: "Daniel asked for 10 sacks of wholemeal. Check the number in your message." }],
  ask: true,
  reader: "Kent Flour Mills",
  copied: [...src(M2_MAIL.danielWholemeal), SAY_NONAME],
  example: "Hello, could you add 10 sacks of wholemeal flour to our delivery on Thursday, please?",
};

export const GREET_DO: DoIt = {
  format: "Start it right",
  intro: "Four emails to four kinds of reader: a colleague, someone you have never met, the whole company, and an address with no name. The skill is the first line.",
  steps: [
    {
      kind: "sim",
      id: "m2-greet-colleague",
      say: SAY_COLLEAGUE,
      hints: ["For someone you work with, Hi and their first name is right, with a comma after it.", "Open Priya's email and press Reply. Type Hi Priya, then on the next line: yes, Daniel is in all day on Friday. Then Send."],
      didIt: "I opened Priya's email, pressed Reply, started with Hi Priya, said Daniel is in all day on Friday and pressed Send.",
      done: "Hi and her name: friendly and right for a colleague.",
      seed: outlook({ messages: [M2_MAIL.priyaFriday], rules: [M2_RULES.priyaFriday] }),
      showMe: "outlook.read.reply",
      perform: [
        { action: "openMail", arg: "m2-priya-friday" },
        { action: "reply", arg: "m2-priya-friday" },
        { action: "typeBody", arg: "Hi Priya,\nYes, Daniel is in all day on Friday.\nThanks,\nJordan" },
        { action: "sendMail" },
      ],
      commit: "auto",
      check: writeStep(COLLEAGUE),

      holdSend: writeHold(COLLEAGUE),
    },
    {
      kind: "sim",
      id: "m2-greet-formal",
      say: SAY_FORMAL,
      hints: ["For a first email to someone you have not met, start with Dear, then their title and surname: Dear Ms Sharma,", "New mail, type pri in To and choose Priya Sharma, with Harlow Packaging under her name. Subject: November statement. Start Dear Ms Sharma, then ask for the statement, and Send."],
      didIt: "I clicked New mail, chose Priya Sharma (Harlow Packaging), typed the subject November statement, started with Dear Ms Sharma, asked for a copy of our November statement and pressed Send.",
      done: "Dear and her title and surname: polite and right for someone new.",
      seed: outlook({ messages: [M2_MAIL.danielStatement], rules: [M2_RULES.sharmaStatement] }),
      showMe: "outlook.newMail",
      perform: [
        { action: "newMail" },
        { action: "addRecipient", arg: { text: "priya sh", field: "to", address: ADDR.priyaSharma } },
        { action: "typeSubject", arg: "November statement" },
        { action: "typeBody", arg: "Dear Ms Sharma,\nCould you send me a copy of our November statement, please?\nKind regards,\nJordan Miles" },
        { action: "sendMail" },
      ],
      commit: "auto",
      check: writeStep(FORMAL),

      holdSend: writeHold(FORMAL),
    },
    {
      kind: "sim",
      id: "m2-greet-group",
      say: SAY_GROUP,
      hints: ["An email to a group greets them all together: Hi everyone, or Hello all,", "New mail, type all in To and choose All Staff. Subject: Office closes at 3pm on 24 December. Start Hi everyone, say when the office closes, and Send."],
      didIt: "I clicked New mail, chose All Staff, typed the subject Office closes at 3pm on 24 December, started with Hi everyone, said when the office closes and pressed Send.",
      done: "One greeting for everyone. Nobody is left out.",
      seed: outlook({ messages: [M2_MAIL.danielClosing], rules: [M2_RULES.danielClosing] }),
      showMe: "outlook.newMail",
      perform: [
        { action: "newMail" },
        { action: "addRecipient", arg: { text: "all", field: "to", address: ADDR.allStaff } },
        { action: "typeSubject", arg: "Office closes at 3pm on 24 December" },
        { action: "typeBody", arg: "Hi everyone,\nThe office closes early, at 3pm, on Thursday 24 December.\nThanks,\nJordan" },
        { action: "sendMail" },
      ],
      commit: "auto",
      check: writeStep(GROUP_SPEC),

      holdSend: writeHold(GROUP_SPEC),
    },
    {
      kind: "sim",
      id: "m2-greet-noname",
      say: SAY_NONAME,
      hints: ["With no name to use, start with Hello, or Good morning, or, for a formal letter, Dear Sir or Madam. Never guess a name.", "New mail, type kent in To and choose Kent Flour Mills. Subject: Thursday's delivery: 10 sacks of wholemeal. Start Hello, ask for the 10 extra sacks on Thursday, and Send."],
      didIt: "I clicked New mail, chose Kent Flour Mills, typed the subject Thursday's delivery: 10 sacks of wholemeal, started with Hello, asked for the extra sacks and pressed Send.",
      done: "No name to use, so a greeting that needs none.",
      seed: outlook({ messages: [M2_MAIL.danielWholemeal], rules: [M2_RULES.kentWholemeal] }),
      showMe: "outlook.newMail",
      perform: [
        { action: "newMail" },
        { action: "addRecipient", arg: { text: "kent", field: "to", address: P.kentFlour.address } },
        { action: "typeSubject", arg: "Thursday's delivery: 10 sacks of wholemeal" },
        { action: "typeBody", arg: "Hello,\nCould you add 10 sacks of wholemeal flour to our delivery on Thursday, please?\nKind regards,\nJordan Miles" },
        { action: "sendMail" },
      ],
      commit: "auto",
      check: writeStep(NONAME),

      holdSend: writeHold(NONAME),
    },
  ],
};

/* ── 3. Say what you need, once ────────────────────────────────────── */

const SAY_TONER = "The printer on the first floor has run out of toner. Click New mail and write to the Facilities Team: a subject, a greeting, which printer and what is wrong, and ask them to replace the toner by tomorrow morning. Keep it to a few lines, then Send.";
const TONER: WriteSpec = {
  mode: "new",
  want: { to: [P.facilities.address] },
  subjectNeeds: [{ re: /printer|toner/i, need: "say what it is about (the printer)" }],
  subjectExample: "First floor printer needs toner",
  greet: { kind: "noname", org: ["Facilities", "Facilities Team", "Team"], example: "Hi Facilities team,", who: "the Facilities Team" },
  facts: [
    { re: /\b(first|1st)\s+floor\b/i, need: "say which printer, the one on the first floor" },
    { re: /\btoner\b|\bink\b/i, need: "say what is wrong (it has run out of toner)" },
    { re: /\b(tomorrow|by\s+\d|morning|first\s+thing|9\s*am)\b/i, need: "say when you need it (by tomorrow morning)" },
  ],
  ask: true,
  maxWords: 90,
  reader: "Facilities",
  copied: [SAY_TONER],
  example: "Hi Facilities team, the printer on the first floor has run out of toner. Could you replace it by tomorrow morning?",
};

const SAY_FACTS = "Sarah asks when Kent Flour Mills are delivering this week, and how many sacks. Find their email, Delivery booked for Thursday (search for Kent Flour if it has been filed), and read it. Then open Sarah's email, Flour this week?, press Reply, give her the day, the times and the number of sacks, then Send.";
const FACTS: WriteSpec = {
  mode: "reply",
  source: { id: "m2-sarah-flour", desc: "Sarah's email, Flour this week?", sender: ADDR.sarah },
  want: { to: [ADDR.sarah] },
  facts: [
    { re: /\b40\b|\bforty\b/i, need: "say how many sacks, 40" },
    { re: THU, need: "say the day, Thursday" },
    { re: T.am7, need: "say when it starts, 7am" },
    { re: T.am9, need: "say when it ends, 9am" },
  ],
  wrong: [
    { re: /^(?![\s\S]*\b(40|forty)\b)[\s\S]*\b(\d+|four|fourteen|thirty|fifty)\s+sacks\b/i, say: "Kent Flour Mills' email says 40 sacks of plain flour. Check the number: Sarah will clear space for exactly what you tell her." },
    { re: /^(?![\s\S]*\bthu(r|rs|rsday)?\b)[\s\S]*\b(mon|tues|wednes|fri|satur|sun)day\b/i, say: "Kent Flour Mills' email says Thursday. Check the day in your message." },
  ],
  reader: "Sarah",
  copied: [...src(M2_MAIL.sarahFlour)],
  example: "Hi Sarah, it's 40 sacks of plain flour, coming on Thursday between 7am and 9am.",
};

const SAY_CREDIT = "Daniel wants a credit note from Tom for the 3 crushed boxes on order 4452, by Friday. Click New mail and write to Tom Hale: which order, what is wrong, what you want and by when, as a clear question. Then Send.";
const CREDIT: WriteSpec = {
  mode: "new",
  source: { id: "m2-daniel-credit", desc: "Daniel's email", sender: ADDR.daniel },
  want: { to: [ADDR.tom] },
  subjectNeeds: [ORDER_4452, { re: /credit/i, need: "say what you need (a credit note)" }],
  subjectWrong: [NOT_4452],
  subjectExample: "Order 4452: credit note for 3 boxes",
  greet: { kind: "name", first: "Tom", last: "Hale", pron: "his", example: "Hi Tom,", who: "Tom" },
  facts: [
    ORDER_4452,
    { re: /\b(3|three)\b/i, need: "say how many boxes, 3" },
    { re: /credit/i, need: "say what you want (a credit note)" },
    { re: FRI, need: "say when you need it (by Friday)" },
  ],
  wrong: [NOT_4452, { re: /\b(2|4|5|6|13|30|two|four|five|six)\s+(\w+\s+)?(boxes|cartons|cases)\b/i, say: "It was 3 crushed boxes. Check the number in your message: the credit note will be for exactly what you ask." }],
  ask: true,
  maxWords: 100,
  reader: "Tom",
  copied: [...src(M2_MAIL.danielCredit), SAY_CREDIT],
  example: "Hi Tom, could you send us a credit note for the 3 crushed boxes on order 4452, by Friday please?",
};

const SAY_TWO = "Daniel asks for two things: tell Priya Shah that Tom's invoice HP-2291 is approved, so she can pay it, and ask the Facilities Team to fix the fire door in bay 3, which won't close. Two people, two jobs: send two emails, one each, each with its own subject.";
const TWO_PRIYA: WriteSpec = {
  mode: ["new", "forward"],
  source: { id: "m2-daniel-two", desc: "Daniel's email, Two things, please", sender: ADDR.daniel },
  want: { to: [ADDR.priya] },
  subjectNeeds: [{ re: /hp-?\s?2291|invoice/i, need: "say which invoice, HP-2291" }],
  subjectExample: "Invoice HP-2291 approved",
  greet: { kind: "name", first: "Priya", last: "Shah", pron: "her", example: "Hi Priya,", who: "Priya" },
  facts: [
    { re: /hp-?\s?2291/i, need: "say which invoice, HP-2291" },
    { re: /approv|ok\s+to\s+pay|okay\s+to\s+pay|can\s+(now\s+)?pay|go\s+ahead|signed\s+off|fine\s+to\s+pay|please\s+pay/i, need: "say it is approved, so she can pay it" },
  ],
  reader: "Priya",
  example: "Hi Priya, Tom's invoice HP-2291 is approved, so you can pay it.",
};
const TWO_FAC: WriteSpec = {
  mode: ["new", "forward"],
  source: { id: "m2-daniel-two", desc: "Daniel's email, Two things, please", sender: ADDR.daniel },
  want: { to: [P.facilities.address] },
  subjectNeeds: [{ re: /door/i, need: "say what it is about (the fire door)" }],
  subjectExample: "Fire door in bay 3 won't close",
  greet: { kind: "noname", org: ["Facilities", "Facilities Team", "Team"], example: "Hi Facilities team,", who: "the Facilities Team" },
  facts: [
    { re: /\bdoor\b/i, need: "say what is wrong (the fire door will not close)" },
    { re: /\bbay\s*(3|three)\b/i, need: "say where, bay 3" },
  ],
  ask: true,
  reader: "Facilities",
  example: "Hi Facilities team, the fire door in bay 3 won't close again. Could you fix it today, please?",
};
const TWO_A: Part = { to: ADDR.priya, name: "Priya", topic: "invoice HP-2291", own: /hp-?\s?2291|invoice/i, spec: TWO_PRIYA };
const TWO_B: Part = { to: P.facilities.address, name: "the Facilities Team", topic: "the fire door in bay 3", own: /\bdoor\b|\bbay\s*(3|three)\b/i, spec: TWO_FAC };

export const ASK_DO: DoIt = {
  format: "Say it once, clearly",
  intro: "Four requests. The skill is the message itself: the point first, the details the reader needs to act, one clear ask, and no more than a few lines.",
  steps: [
    {
      kind: "sim",
      id: "m2-ask-toner",
      say: SAY_TONER,
      hints: ["Before you send, ask yourself: could they do this without asking me anything? Which printer, what is wrong, by when.", "New mail, type fac in To and choose Facilities Team. Subject: First floor printer needs toner. Then: Hi Facilities team, the printer on the first floor has run out of toner. Could you replace it by tomorrow morning?"],
      didIt: "I clicked New mail, chose the Facilities Team, typed the subject First floor printer needs toner, said which printer and what is wrong, asked for it by tomorrow morning and pressed Send.",
      done: "Which printer, what is wrong, what you need, by when. Nothing to ask back.",
      seed: outlook({ rules: [M2_RULES.facilitiesToner] }),
      showMe: "outlook.newMail",
      perform: [
        { action: "newMail" },
        { action: "addRecipient", arg: { text: "fac", field: "to", address: P.facilities.address } },
        { action: "typeSubject", arg: "First floor printer needs toner" },
        { action: "typeBody", arg: "Hi Facilities team,\nThe printer on the first floor has run out of toner. Could you replace it by tomorrow morning, please?\nThanks,\nJordan" },
        { action: "sendMail" },
      ],
      commit: "auto",
      check: writeStep(TONER),

      holdSend: writeHold(TONER),
    },
    {
      kind: "sim",
      id: "m2-ask-facts",
      say: SAY_FACTS,
      hints: ["Read Kent Flour Mills' email first: the day, the time and the number of sacks are all in it. Copy the facts exactly.", "Kent Flour Mills says 40 sacks of plain flour on Thursday, between 07:00 and 09:00. Open Sarah's email, press Reply, write that, and Send."],
      didIt: "I opened Kent Flour Mills' email to read the facts, then opened Sarah's email, pressed Reply, wrote 40 sacks on Thursday between 7am and 9am and pressed Send.",
      done: "The facts, exactly as the supplier gave them. Sarah can plan around them.",
      seed: outlook({ messages: [seeded("m-kentflour"), M2_MAIL.sarahFlour], rules: [M2_RULES.sarahFlour] }),
      showMe: "outlook.msg.m2-sarah-flour",
      perform: [
        { action: "openMail", arg: "m-kentflour" },
        { action: "openMail", arg: "m2-sarah-flour" },
        { action: "reply", arg: "m2-sarah-flour" },
        { action: "typeBody", arg: "Hi Sarah,\nIt's 40 sacks of plain flour, coming on Thursday between 7am and 9am.\nThanks,\nJordan" },
        { action: "sendMail" },
      ],
      commit: "auto",
      check: writeStep(FACTS),

      holdSend: writeHold(FACTS),
    },
    {
      kind: "sim",
      id: "m2-ask-credit",
      say: SAY_CREDIT,
      hints: ["Put the point first, straight after the greeting. Then give Tom what he needs to act: the order, how many boxes, what you want and by when.", "New mail to Tom Hale. Subject: Order 4452: credit note for 3 boxes. Then: Hi Tom, could you send us a credit note for the 3 crushed boxes on order 4452, by Friday please?"],
      didIt: "I clicked New mail, chose Tom Hale, typed the subject Order 4452: credit note for 3 boxes, asked for a credit note for the 3 crushed boxes by Friday and pressed Send.",
      done: "One clear ask, with everything Tom needs to do it.",
      seed: outlook({ messages: [M2_MAIL.danielCredit], rules: [M2_RULES.tomCredit] }),
      showMe: "outlook.newMail",
      perform: [
        { action: "newMail" },
        { action: "addRecipient", arg: { text: "tom", field: "to", address: ADDR.tom } },
        { action: "typeSubject", arg: "Order 4452: credit note for 3 boxes" },
        { action: "typeBody", arg: "Hi Tom,\nCould you send us a credit note for the 3 crushed boxes on order 4452, by Friday please?\nThanks,\nJordan" },
        { action: "sendMail" },
      ],
      commit: "auto",
      check: writeStep(CREDIT),

      holdSend: writeHold(CREDIT),
    },
    {
      kind: "sim",
      id: "m2-ask-two",
      say: SAY_TWO,
      hints: ["Two different people, two different jobs. One email to both would leave each reading half an email that is not for them.", "First: New mail to Priya Shah, subject Invoice HP-2291 approved, say she can pay it, Send. Then: New mail to the Facilities Team, subject Fire door in bay 3 won't close, ask them to fix it today, Send."],
      didIt: "I sent two emails: one to Priya Shah saying invoice HP-2291 is approved to pay, and one to the Facilities Team asking them to fix the fire door in bay 3 today.",
      done: "Two jobs, two emails, each to the person who does it.",
      seed: outlook({ messages: [M2_MAIL.danielTwo], rules: [M2_RULES.priyaApproved, M2_RULES.facilitiesDoor] }),
      showMe: "outlook.newMail",
      perform: [
        { action: "newMail" },
        { action: "addRecipient", arg: { text: "pri", field: "to", address: ADDR.priya } },
        { action: "typeSubject", arg: "Invoice HP-2291 approved" },
        { action: "typeBody", arg: "Hi Priya,\nTom's invoice HP-2291 is approved, so you can pay it.\nThanks,\nJordan" },
        { action: "sendMail" },
        { action: "newMail" },
        { action: "addRecipient", arg: { text: "fac", field: "to", address: P.facilities.address } },
        { action: "typeSubject", arg: "Fire door in bay 3 won't close" },
        { action: "typeBody", arg: "Hi Facilities team,\nThe fire door in bay 3 won't close again. Could you fix it today, please?\nThanks,\nJordan" },
        { action: "sendMail" },
      ],
      commit: "auto",
      check: twoEmailsStep(TWO_A, TWO_B),
      holdSend: twoEmailsHold(TWO_A, TWO_B),
    },
  ],
};

/* ── 4. Signing off and your signature ─────────────────────────────── */

/** The step's own rule for the customer email: the new signature went with it. */
const customerSig = (_ctx: unknown, sent: Sent, held?: boolean) => sentSigReason(sent, SIG_WANT, "Imran", held);

export const SIG_WANT: SigWant = {
  keep: [
    { text: "Jordan Miles", what: "your name" },
    { text: "Office Administrator", what: "your job title" },
    { text: "Northfield Supplies", what: "the company's name" },
  ],
  phone: NEW_PHONE,
  oldPhone: OLD_PHONE,
};

const SAY_SIGNOFF = "Sarah asks if you can cover the goods-in desk at 2pm today. You can. Open her email, press Reply, say yes, and end with a sign-off and your first name, such as Thanks, then Jordan on the next line. Then Send.";
const SIGNOFF: WriteSpec = {
  mode: "reply",
  source: { id: "m2-sarah-cover", desc: "Sarah's email, Goods-in desk at 2pm", sender: ADDR.sarah },
  want: { to: [ADDR.sarah] },
  greet: { kind: "name", first: "Sarah", last: "Patel", pron: "her", example: "Hi Sarah,", who: "Sarah" },
  facts: [
    { re: /\b(yes|yep|yeah|happy to|no problem|of course|sure|can do|will do|i can|i will|i'll|that'?s fine|fine)\b/i, need: "say yes, you can" },
    { re: T.pm2, need: "say the time, 2pm" },
  ],
  signoff: "any",
  reader: "Sarah",
  example: "Hi Sarah, yes, I can cover the goods-in desk at 2pm.\nThanks,\nJordan",
};

const SAY_FIND = `Daniel says your direct line is now ${NEW_PHONE}, so your signature needs the new number. First, find your signature: click Settings (the cog at the top right of Outlook), then Accounts, then Signatures.`;
const SAY_EDIT = `Now change it. Click the pencil (Edit signature) beside Jordan Miles, change the last line from ${OLD_PHONE} to ${NEW_PHONE}, keep both boxes at the bottom ticked, and press Save.`;
const SAY_CUSTOMER = "Imran at Kent Bakery asks someone to ring him today about Thursday's delivery. Close Settings if it is open. Open his email, press Reply, say you will ring him at 3pm this afternoon, and end with Kind regards and your name. Your new signature goes under it by itself. Then Send.";
const CUSTOMER: WriteSpec = {
  mode: "reply",
  source: { id: "m2-imran-call", desc: "Imran's email, Thursday's delivery time", sender: ADDR.imran },
  want: { to: [ADDR.imran] },
  greet: { kind: "name", first: "Imran", last: "Ahmed", pron: "his", example: "Hello Imran,", who: "Imran" },
  facts: [{ re: T.pm3, need: "say when you will ring, 3pm" }],
  signoff: "formal",
  reader: "Imran",
  example: "Hello Imran, I'll ring you at 3pm this afternoon about Thursday's delivery.\nKind regards,\nJordan",
};

export const SIGN_DO: DoIt = {
  format: "End it well",
  intro: "The end of an email: a sign-off with your name, then your signature, which Outlook adds for you. Four moves: sign off a reply, find your signature in Settings, update it, and send a customer an email with it on.",
  steps: [
    {
      kind: "sim",
      id: "m2-sig-signoff",
      say: SAY_SIGNOFF,
      hints: ["A sign-off is a short polite word or two, a comma, then your first name on the next line. Your signature is added under it by Outlook.", "Open Sarah's email and press Reply. Type Hi Sarah, then yes, I can cover the desk at 2pm. Then Thanks, and Jordan on the next line. Send."],
      didIt: "I opened Sarah's email, pressed Reply, said yes, I can cover the desk at 2pm, signed off with Thanks and Jordan, and pressed Send.",
      done: "A sign-off and your name. Your signature went under it by itself.",
      seed: { ...outlook({ messages: [M2_MAIL.sarahCover], rules: [M2_RULES.sarahCover] }), clock: "11:45" },
      showMe: "outlook.read.reply",
      perform: [
        { action: "openMail", arg: "m2-sarah-cover" },
        { action: "reply", arg: "m2-sarah-cover" },
        { action: "typeBody", arg: "Hi Sarah,\nYes, I can cover the goods-in desk at 2pm.\nThanks,\nJordan" },
        { action: "sendMail" },
      ],
      commit: "auto",
      check: writeStep(SIGNOFF),

      holdSend: writeHold(SIGNOFF),
    },
    {
      kind: "sim",
      id: "m2-sig-find",
      say: SAY_FIND,
      hints: ["The cog is in the top right corner of the Outlook window, beside the light bulb.", "Click the cog. Settings opens. On the left, click Accounts. In the next list, click Signatures."],
      didIt: "I clicked the cog at the top right of Outlook, then Accounts, then Signatures.",
      done: "This is where your signature lives. Next, change the number.",
      seed: outlook({ messages: [M2_MAIL.danielPhone], sigs: DEFAULT_SIGS }),
      showMe: "outlook.title.settings",
      perform: [{ action: "openSettings", arg: { section: "accounts", page: "Signatures" } }],
      commit: "auto",
      check: settingsPageStep("Signatures"),
    },
    {
      kind: "sim",
      id: "m2-sig-edit",
      say: SAY_EDIT,
      hints: ["The pencil is on the right of the Jordan Miles signature. The box that opens holds the signature: click at the end of the last line.", `Select ${OLD_PHONE} on the last line (or delete it) and type ${NEW_PHONE}. Leave the name, job and company as they are. Both boxes ticked, then Save.`],
      didIt: `I clicked the pencil beside Jordan Miles, changed ${OLD_PHONE} to ${NEW_PHONE} on the last line, left both boxes ticked and pressed Save.`,
      done: "Saved. Every email you start from now on carries the new number.",
      showMe: "outlook.sig.edit.Jordan Miles",
      perform: [
        { action: "editSignature", arg: { name: "Jordan Miles", replace: { from: OLD_PHONE, to: NEW_PHONE }, forNew: true, forReply: true } },
        { action: "saveSignature" },
      ],
      commit: "auto",
      check: sigEditStep(SIG_WANT),
    },
    {
      kind: "sim",
      id: "m2-sig-customer",
      say: SAY_CUSTOMER,
      hints: ["To a customer, end with Kind regards, then your name. Do not type your signature: Outlook adds it, with your new number.", "Open Imran's email, press Reply. Hello Imran, then I'll ring you at 3pm this afternoon. Then Kind regards, and Jordan on the next line. Send."],
      didIt: "I opened Imran's email, pressed Reply, said I'll ring him at 3pm this afternoon, signed off with Kind regards and Jordan, and pressed Send. The new signature, with 01632 960 431, went under it.",
      done: "A polite ending, and your new number under it for Imran.",
      seed: { ...outlook({ messages: [M2_MAIL.imranCall], rules: [M2_RULES.imranCall] }), clock: "13:05" },
      showMe: "outlook.read.reply",
      perform: [
        { action: "openMail", arg: "m2-imran-call" },
        { action: "reply", arg: "m2-imran-call" },
        { action: "typeBody", arg: "Hello Imran,\nI'll ring you at 3pm this afternoon about Thursday's delivery.\nKind regards,\nJordan" },
        { action: "sendMail" },
      ],
      commit: "auto",
      check: writeStep(CUSTOMER, customerSig),
      holdSend: writeHold(CUSTOMER, customerSig),
    },
  ],
};

/* ── 5. Polite but direct: chasing and saying sorry ────────────────── */

const SAY_CHASE = "A week ago you emailed Imran at Kent Bakery about invoice 4420, and he has not replied. Chase him politely: open Sent Items, open your email, Invoice 4420, and press Reply. Ask him to let you know by Friday when it will be paid. No blame. Sign off with your name, then Send.";
const CHASE: WriteSpec = {
  mode: "reply",
  source: { id: "m2-sent-4420", desc: "your email about invoice 4420, in Sent Items", sender: ADDR.me },
  want: { to: [ADDR.imran] },
  greet: { kind: "name", first: "Imran", last: "Ahmed", pron: "his", example: "Hello Imran,", who: "Imran" },
  facts: [
    { re: /\b4420\b|\bbelow\b|my\s+(last\s+|earlier\s+|previous\s+)?email|\bthe\s+invoice\b/i, need: "say what it is about (invoice 4420, or my email below)" },
    { re: FRI, need: "say by when: Friday" },
  ],
  wrong: [{ re: /£\s?(?!312\.50\b)\d[\d,.]*/, say: "Invoice 4420 is for £312.50. Check the amount in your message, or leave it out: your first email is underneath." }],
  ask: true,
  signoff: "formal",
  reader: "Imran",
  copied: [...src(M2_MAIL.sent4420), SAY_CHASE],
  example: "Hello Imran, just following up on my email below about invoice 4420. Could you let me know by Friday when it will be paid?\nKind regards,\nJordan",
};

const SAY_SORRY_FILE = "Earlier you sent Priya the wrong week's timesheet, and she has written back. Open her email, RE: Timesheet 16-11-2026, press Reply, say sorry once, and attach the right one: Timesheet 16-11-2026, from Documents > Timesheets. Say it is attached, sign off, then Send.";
const SORRY_FILE: WriteSpec = {
  mode: "reply",
  source: { id: "m2-priya-wrongweek", desc: "Priya's email, RE: Timesheet 16-11-2026", sender: ADDR.priya },
  want: { to: [ADDR.priya] },
  attach: {
    base: "Timesheet 16-11-2026",
    where: "Documents > Timesheets",
    wrong: {
      "Timesheet 14-11-2026": "That is the same wrong one again: the week ending 14 November.",
      "Overtime November": "That is the overtime sheet, not the timesheet.",
      "Timesheet 23-11-2026": "That is the week of 23 November. Priya asked for the week of 16 November.",
    },
  },
  greet: { kind: "name", first: "Priya", last: "Shah", pron: "her", example: "Hi Priya,", who: "Priya" },
  facts: [{ re: /attach|here\s+(it\s+)?is|here'?s|enclosed|right\s+one|correct\s+one|16/i, need: "say the right one is attached" }],
  apology: { what: "I sent the wrong week" },
  signoff: "any",
  reader: "Priya",
  example: "Hi Priya, sorry, I sent the wrong week. The right one, Timesheet 16-11-2026, is attached.\nThanks,\nJordan",
};

const SAY_SORRY_LATE = "Daniel asks you to say sorry to Imran for Friday's late delivery. Open Imran's email, Late delivery on Friday, and press Reply. Say sorry once, say what went wrong (the van had a flat tyre), and what happens now (Kent Bakery is our first delivery of the day, so they will have it by 8am). Sign off, then Send.";
const SORRY_LATE: WriteSpec = {
  mode: "reply",
  source: { id: "m-imran-late", desc: "Imran's email, Late delivery on Friday", sender: ADDR.imran },
  want: { to: [ADDR.imran] },
  greet: { kind: "name", first: "Imran", last: "Ahmed", pron: "his", example: "Hello Imran,", who: "Imran" },
  apology: { what: "your delivery on Friday was late" },
  facts: [
    { re: /tyre|tire|puncture|flat/i, need: "say what went wrong (the van had a flat tyre)" },
    { re: /\bfirst\b/i, need: "say what happens now (Kent Bakery is our first delivery of the day)" },
    { re: T.am8, need: "say they will have it by 8am" },
  ],
  signoff: "formal",
  maxWords: 130,
  reader: "Imran",
  copied: [...src(M2_MAIL.danielLate), SAY_SORRY_LATE],
  example: "Hello Imran, I'm sorry your delivery on Friday was late. Our van had a flat tyre on the way. From this week you will be our first delivery of the day, so you will have it by 8am.\nKind regards,\nJordan",
};

const SAY_CHASE_PRIYA = "Tom at Harlow Packaging says invoice HP-2291 has not been paid. Priya in Accounts pays invoices. Open Tom's email, Payment for HP-2291, press Forward, and choose Priya Shah. Ask her politely to check it and let you know by Wednesday, sign off, then Send.";
const CHASE_PRIYA: WriteSpec = {
  mode: "forward",
  source: { id: "m2-tom-payment", desc: "Tom's email, Payment for HP-2291", sender: ADDR.tom },
  want: { to: [ADDR.priya] },
  greet: { kind: "name", first: "Priya", last: "Shah", pron: "her", example: "Hi Priya,", who: "Priya" },
  facts: [
    { re: /hp-?\s?2291|\bbelow\b|tom'?s|\bthis\b|\binvoice\b/i, need: "say what it is about (Tom's email below, about HP-2291)" },
    { re: /\bwed(nesday)?\b/i, need: "say by when: Wednesday" },
  ],
  ask: true,
  signoff: "any",
  reader: "Priya",
  copied: [...src(M2_MAIL.tomPayment), SAY_CHASE_PRIYA],
  example: "Hi Priya, Tom says invoice HP-2291 hasn't been paid yet. Could you check it and let me know by Wednesday?\nThanks,\nJordan",
};

export const CHASE_DO: DoIt = {
  format: "Chase and put it right",
  intro: "Four emails for when things go slowly or wrong: chase a customer, put a mistake right, say sorry for the company, and pass a problem to a colleague. Calm, clear and kind every time.",
  steps: [
    {
      kind: "sim",
      id: "m2-chase-own",
      say: SAY_CHASE,
      hints: ["Reply to your own email in Sent Items, so Imran sees what you asked before, right underneath.", "Sent Items is in the folder list on the left. Open Invoice 4420, press Reply, and write: Hello Imran, just following up on my email below. Could you let me know by Friday when it will be paid? Kind regards, Jordan."],
      didIt: "I opened Sent Items, opened my email Invoice 4420, pressed Reply, asked Imran politely to let me know by Friday, signed off and pressed Send.",
      done: "A calm chaser, with your first email underneath. Watch the inbox.",
      seed: outlook({ messages: [M2_MAIL.sent4420], rules: [M2_RULES.imran4420] }),
      showMe: "outlook.folder.Sent Items",
      perform: [
        { action: "selectFolder", arg: "Sent Items" },
        { action: "openMail", arg: "m2-sent-4420" },
        { action: "reply", arg: "m2-sent-4420" },
        { action: "typeBody", arg: "Hello Imran,\nJust following up on my email below about invoice 4420. Could you let me know by Friday when it will be paid?\nKind regards,\nJordan" },
        { action: "sendMail" },
      ],
      commit: "auto",
      check: writeStep(CHASE),

      holdSend: writeHold(CHASE),
    },
    {
      kind: "sim",
      id: "m2-sorry-file",
      say: SAY_SORRY_FILE,
      hints: ["A good sorry is short: sorry once, what went wrong, and the fix. Here the fix is the right file, attached.", "Open Priya's email, Reply. Hi Priya, sorry, I sent the wrong week. The right one is attached. Then Attach file, Browse this computer, Documents, Timesheets, Timesheet 16-11-2026, Open. Thanks, Jordan. Send."],
      didIt: "I opened Priya's email, pressed Reply, said sorry once, attached Timesheet 16-11-2026 from Documents > Timesheets, said it is attached, signed off and pressed Send.",
      done: "Sorry once, and the right file. That is all a mistake needs.",
      seed: outlook({ messages: [M2_MAIL.sentWrongWeek, M2_MAIL.priyaWrongWeek], files: [{ path: "Documents/Timesheets/Timesheet 16-11-2026.xlsx", bytes: 15_872 }], rules: [M2_RULES.priyaRightWeek] }),
      showMe: "outlook.msg.m2-priya-wrongweek",
      perform: [
        { action: "openMail", arg: "m2-priya-wrongweek" },
        { action: "reply", arg: "m2-priya-wrongweek" },
        { action: "typeBody", arg: "Hi Priya,\nSorry, I sent the wrong week. The right one, Timesheet 16-11-2026, is attached.\nThanks,\nJordan" },
        { action: "attachFile", arg: "Documents/Timesheets/Timesheet 16-11-2026.xlsx" },
        { action: "sendMail" },
      ],
      commit: "auto",
      check: writeStep(SORRY_FILE),

      holdSend: writeHold(SORRY_FILE),
    },
    {
      kind: "sim",
      id: "m2-sorry-late",
      say: SAY_SORRY_LATE,
      hints: ["Three parts: sorry, what went wrong, what you have done about it. No long excuses, and no blame.", "Open Imran's email and press Reply. Hello Imran, I'm sorry your delivery on Friday was late. Our van had a flat tyre. From this week you will be our first delivery of the day, so you will have it by 8am. Kind regards, Jordan."],
      didIt: "I opened Imran's email, pressed Reply, said sorry once, explained the flat tyre, said Kent Bakery is now our first delivery so they will have it by 8am, signed off and pressed Send.",
      done: "Sorry, what went wrong, what happens now. A customer can trust that.",
      seed: outlook({ messages: [seeded("m-imran-late"), M2_MAIL.danielLate], rules: [M2_RULES.imranLate] }),
      showMe: "outlook.msg.m-imran-late",
      perform: [
        { action: "openMail", arg: "m-imran-late" },
        { action: "reply", arg: "m-imran-late" },
        { action: "typeBody", arg: "Hello Imran,\nI'm sorry your delivery on Friday was late. Our van had a flat tyre on the way. From this week you will be our first delivery of the day, so you will have it by 8am.\nKind regards,\nJordan" },
        { action: "sendMail" },
      ],
      commit: "auto",
      check: writeStep(SORRY_LATE),

      holdSend: writeHold(SORRY_LATE),
    },
    {
      kind: "sim",
      id: "m2-chase-priya",
      say: SAY_CHASE_PRIYA,
      hints: ["Forward passes Tom's email to Priya, so she sees exactly what he said. Your line on top says what you need, and by when.", "Open Tom's email, press Forward, type pri in To and choose Priya Shah. Hi Priya, Tom says HP-2291 hasn't been paid yet. Could you check it and let me know by Wednesday? Thanks, Jordan. Send."],
      didIt: "I opened Tom's email, pressed Forward, chose Priya Shah, asked her politely to check it and let me know by Wednesday, signed off and pressed Send.",
      done: "Polite, and direct: what, who, by when. No blame for anyone.",
      seed: outlook({ messages: [M2_MAIL.tomPayment], rules: [M2_RULES.priyaChase] }),
      showMe: "outlook.read.forward",
      perform: [
        { action: "openMail", arg: "m2-tom-payment" },
        { action: "forward", arg: "m2-tom-payment" },
        { action: "addRecipient", arg: { text: "pri", field: "to", address: ADDR.priya } },
        { action: "typeBody", arg: "Hi Priya,\nTom says invoice HP-2291 hasn't been paid yet. Could you check it and let me know by Wednesday?\nThanks,\nJordan" },
        { action: "sendMail" },
      ],
      commit: "auto",
      check: writeStep(CHASE_PRIYA),

      holdSend: writeHold(CHASE_PRIYA),
    },
  ],
};

/** Every Module 2 step, for the tests. */
export const M2_DO = [SUBJECT_DO, GREET_DO, ASK_DO, SIGN_DO, CHASE_DO];
export const M2_SIM_STEPS: SimStep[] = M2_DO.flatMap((d) => d.steps.filter((s): s is SimStep => s.kind === "sim"));
export const M2_SPECS = { DAMAGED, HOLIDAY, KEEP, NEWTOPIC, COLLEAGUE, FORMAL, GROUP: GROUP_SPEC, NONAME, TONER, FACTS, CREDIT, TWO_PRIYA, TWO_FAC, SIGNOFF, CUSTOMER, CHASE, SORRY_FILE, SORRY_LATE, CHASE_PRIYA };
