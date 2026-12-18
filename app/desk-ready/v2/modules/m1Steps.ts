/* Module 1 Do-it steps: real work in the practice Outlook, on the ONE
 * remembered practice computer every module shares (desk2:pc). Pure data
 * plus the pure checks from m1Checks.ts, so the tests can read it without
 * React.
 *
 * Every step starts the simulator with Outlook open and says what it NEEDS
 * (the emails it is about, the people, the files, the colleague who will
 * answer); the simulator adds whatever is missing and leaves the rest of
 * the learner's computer alone (win11/ensure.ts). Each is a believable
 * request from a named colleague at Northfield Supplies, and each can be
 * done by hand or by "Do it for me" (win11/outlook/perform.ts). */

import type { DoIt, SimStep } from "../shell/types";
import type { SimSeed } from "../shell/sim";
import type { Needs } from "../win11/ensure";
import { MAIL_PEOPLE, northfieldMail } from "../win11/seed";
import { msg, type Contact, type Message, type ReplyRule } from "../win11/outlook/mail";
import {
  ADDR,
  composeHold,
  composeStep,
  flagStep,
  folderStep,
  markUnreadStep,
  moveStep,
  openAttachmentStep,
  openMailStep,
  personStep,
  reportStep,
  saveThenFindStep,
  searchStep,
  type ComposeSpec,
} from "./m1Checks";

/* ── the people and emails Module 1 adds to Jordan's mailbox ────────── */

const P = MAIL_PEOPLE;
const NOW = Date.now();
const min = (m: number) => NOW - m * 60_000;

/** The Monday inbox as seeded, for the emails the steps are about. */
const SEEDED = northfieldMail(NOW);
const seeded = (id: string): Message => {
  const x = SEEDED.messages.find((m) => m.id === id);
  if (!x) throw new Error(`No seeded email ${id}`);
  return { ...x };
};
const seededRule = (id: string): ReplyRule => ({ ...SEEDED.rules.find((r) => r.id === id)! });

const LUCY = { name: "Lucy Ward", address: ADDR.lucy };
const SAM = { name: "Sam Ellis", address: ADDR.sam };
const PRIYA_SHARMA = { name: "Priya Sharma", address: ADDR.priyaSharma };

const SIG = {
  daniel: "Daniel Okafor\nOffice Manager | Northfield Supplies\n01632 960 400",
  emma: "Emma Clarke\nHR Advisor | Northfield Supplies\n01632 960 407",
  priya: "Priya Shah\nAccounts | Northfield Supplies\n01632 960 405",
  sarah: "Sarah Patel\nWarehouse Supervisor | Northfield Supplies\n01632 960 412",
};

/** Contacts the suggestions need, including the look-alikes a hurried click picks. */
const CONTACTS: Contact[] = [
  { ...LUCY, detail: "Shop Manager, Kent Bakery", lastUsed: min(60 * 24 * 14) },
  { ...SAM, detail: "Baker, Kent Bakery", lastUsed: min(60 * 24 * 21) },
  { ...PRIYA_SHARMA, detail: "Credit Control, Harlow Packaging", lastUsed: min(60 * 24 * 12) },
];

export const M1_MAIL = {
  danielPay: msg({
    id: "m1-daniel-pay",
    from: P.daniel,
    subject: "Please ask Priya to pay HP-2291",
    time: min(12),
    body: `Hi Jordan,\n\nI've checked Tom's invoice HP-2291 against the order. Could you email Priya in Accounts and ask her to pay it by Friday?\n\nThanks,\nDaniel\n\n${SIG.daniel}`,
  }),
  danielRecount: msg({
    id: "m1-daniel-recount",
    from: P.daniel,
    subject: "Recount in bay C",
    time: min(14),
    body: `Hi Jordan,\n\nCould you email Sarah and ask her to recount the pallets in bay C? Please copy me in, so I know it's in hand. I don't need to do anything.\n\nThanks,\nDaniel\n\n${SIG.daniel}`,
  }),
  danielAlarm: msg({
    id: "m1-daniel-alarm",
    from: P.daniel,
    subject: "Fire alarm test: please pass it on",
    time: min(16),
    body: `Hi Jordan,\n\nCould you email Sarah and Emma about Wednesday's fire alarm test at 10am? They both need to tell their teams, so it's a job for each of them.\n\nThanks,\nDaniel\n\n${SIG.daniel}`,
  }),
  emmaHours: msg({
    id: "m1-emma-hours",
    from: P.emma,
    subject: "Christmas opening hours for two customers",
    time: min(20),
    body: `Hi Jordan,\n\nCould you email our Christmas opening hours to Imran at Kent Bakery and Daniel Price at Bright Cafe? Put the two of them in Bcc, so they don't see each other's email address, and put me in To so I have a copy.\n\nWe close on 24 December and open again on 2 January.\n\nThanks,\nEmma\n\n${SIG.emma}`,
  }),
  kentThursday: msg({
    id: "m1-kent-thursday",
    from: P.imran,
    cc: [LUCY, SAM],
    subject: "Thursday's delivery: what time?",
    time: min(26),
    body: "Hello Jordan,\n\nAfter last Friday, can you tell us what time the van will reach us on Thursday? I've copied in Lucy and Sam, who open up the shop and take the deliveries, so they need to know too.\n\nImran Ahmed\nOwner, Kent Bakery",
  }),
  emmaLunch: msg({
    id: "m1-emma-lunch",
    from: P.emma,
    to: [P.allStaff],
    subject: "Team lunch on Friday",
    time: min(31),
    body: `Hi all,\n\nWe're having a team lunch at the Abbey Arms on Friday at 12:30. Could you let me know by Thursday if you're coming, so I can book the table?\n\nThanks,\nEmma\n\n${SIG.emma}`,
  }),
  priyaLost: msg({
    id: "m1-priya-lost",
    from: P.priya,
    subject: "Tom's invoice?",
    time: min(34),
    body: `Hi Jordan,\n\nI can't find Tom's invoice for order 4417 anywhere in my inbox. Could you forward it to me?\n\nThanks,\nPriya\n\n${SIG.priya}`,
  }),
  danielTs14: msg({
    id: "m1-daniel-ts14",
    from: P.daniel,
    subject: "Timesheet for 14 November",
    time: min(38),
    body: `Hi Jordan,\n\nCould you send me the timesheet for the week ending 14 November, for my records? It's in Documents, in the Timesheets folder: Timesheet 14-11-2026.\n\nThanks,\nDaniel\n\n${SIG.daniel}`,
  }),
  tomCredit: msg({
    id: "m1-tom-credit",
    from: P.tom,
    subject: "Credit note CN-118 for order 4417",
    time: min(45),
    body: "Hi Jordan,\n\nSorry about the two missing pallets on order 4417. Please find credit note CN-118 attached, for £96.00 plus VAT.\n\nKind regards,\nTom Hale\nAccount Manager, Harlow Packaging",
    attachments: [
      {
        id: "a-cn118",
        name: "Credit note CN-118.pdf",
        bytes: 58_368,
        preview: "CREDIT NOTE CN-118\nHarlow Packaging Ltd\n\nTo: Northfield Supplies\nOrder: 4417\n\n2 pallets stretch wrap not delivered at £48.00: £96.00\nVAT at 20%: £19.20\nCredit total: £115.20",
      },
    ],
  }),
  imranLetter: msg({
    id: "m1-imran-letter",
    from: P.imran,
    subject: "A copy of your letter",
    time: min(52),
    body: "Hello Jordan,\n\nCould you email me a copy of the letter Northfield sent us last month? I can't find the paper one.\n\nImran Ahmed\nOwner, Kent Bakery",
  }),
};

/* ── colleagues who answer (they answer every time the right email goes) ── */

const answer = (id: string, from: { name: string; address: string }, body: string, when: ReplyRule["when"], delayMs = 6000): ReplyRule => ({
  id,
  when,
  delayMs,
  once: false,
  reply: { id: `${id}-reply`, from, body },
});

export const M1_RULES = {
  sarah4417: { ...seededRule("r-sarah-4417"), when: { to: ADDR.sarah, inReplyTo: "m-sarah-4417", toOnly: true }, once: false } as ReplyRule,
  priyaPay: answer("r-m1-priya-pay", P.priya, `Will do, Jordan. I'll pay HP-2291 on Friday.\n\nPriya\n\n${SIG.priya}`, { to: ADDR.priya, subjectIncludes: "HP-2291", forward: false }),
  sarahRecount: answer("r-m1-sarah-recount", P.sarah, `No problem, I'll recount bay C after lunch and let you know.\n\nSarah\n\n${SIG.sarah}`, { to: ADDR.sarah, subjectIncludes: "bay C" }),
  emmaHours: answer("r-m1-emma-hours", P.emma, `Thanks Jordan, that's perfect. I can see it went to both of them.\n\nEmma\n\n${SIG.emma}`, { to: ADDR.emma, subjectIncludes: "Christmas" }),
  imranThursday: answer("r-m1-imran-thursday", P.imran, "Thanks Jordan. Lucy will look out for the van on Thursday.\n\nImran", { to: ADDR.imran, inReplyTo: "m1-kent-thursday" }),
  emmaLunch: answer("r-m1-emma-lunch", P.emma, `Lovely, I've put you down for Friday.\n\nEmma\n\n${SIG.emma}`, { to: ADDR.emma, inReplyTo: "m1-emma-lunch", toOnly: true }),
  priyaForward: answer("r-m1-priya-forward", P.priya, `Found it, thank you! I'll get it paid this week.\n\nPriya\n\n${SIG.priya}`, { to: ADDR.priya, inReplyTo: "m-tom-invoice", forward: true }),
  priyaTimesheet: { ...seededRule("r-priya-timesheet"), when: { to: ADDR.priya, attachment: "Timesheet 23-11-2026" }, once: false } as ReplyRule,
  danielTs14: answer("r-m1-daniel-ts14", P.daniel, `Got it, thanks Jordan.\n\nDaniel\n\n${SIG.daniel}`, { to: ADDR.daniel, inReplyTo: "m1-daniel-ts14", attachment: "Timesheet 14-11-2026" }),
  imranLetter: answer("r-m1-imran-letter", P.imran, "Thank you, that's the one.\n\nImran", { to: ADDR.imran, attachment: "Letter to Kent Bakery" }),
};

/* ── the seeds ─────────────────────────────────────────────────────── */

/** Outlook open on the Inbox, with what the step needs. */
const outlook = (needs: Needs): SimSeed => ({ open: ["outlook"], needs: { contacts: CONTACTS, ...needs } });

/** The timesheet the learner saved in Module 0, if it is there; if not, one like it. */
export const TS14 = {
  path: "Documents/Timesheets/Timesheet 14-11-2026.txt",
  content: "Timesheet: Dave Morris\nWeek ending 14-11-2026\nMon 8  Tue 8  Wed 7.5  Thu 8  Fri 6\nTotal: 37.5 hours",
};

/* ── 1. What is in an email: read it in Outlook ────────────────────── */

export const READ_DO: DoIt = {
  format: "Read it in Outlook",
  intro: "Four moves in the practice Outlook, all about reading. Nothing is sent, so take your time.",
  steps: [
    {
      kind: "sim",
      id: "m1-read-open",
      say: "Open Sarah Patel's email about delivery 4417: click it once in the list of emails.",
      hints: ["The list of emails is the middle column. Sarah's is near the top, with the subject Delivery 4417 is two pallets short.", "Click once anywhere on Sarah's line in the list. The email opens on the right."],
      didIt: "I clicked Sarah's email in the list. It opened on the right, in the reading pane.",
      done: "Open. The subject, who sent it and when are along the top; the message is underneath.",
      seed: outlook({ messages: [seeded("m-sarah-4417")] }),
      showMe: "outlook.msg.m-sarah-4417",
      perform: [{ action: "openMail", arg: "m-sarah-4417" }],
      commit: "auto",
      check: openMailStep("m-sarah-4417", "Sarah's email about delivery 4417"),
    },
    {
      kind: "sim",
      id: "m1-read-cc",
      say: "Who was copied in on Sarah's email? Find the Cc line at the top of her email and click the name on it.",
      hints: ["Open Sarah's email first, if it is not open. The lines at the top say From, To, then Cc.", "Cc is the third line, under To. Click the name on it once: a card opens saying who they are."],
      didIt: "I clicked the name on the Cc line of Sarah's email. A card opened: Daniel Okafor, the Office Manager, was copied in.",
      done: "Found. Daniel was copied in, so he knows about it, but Sarah is asking you to act.",
      seed: outlook({ messages: [seeded("m-sarah-4417")] }),
      showMe: `outlook.person.cc.${ADDR.daniel}`,
      perform: [
        { action: "openMail", arg: "m-sarah-4417" },
        { action: "openPerson", arg: { id: "m-sarah-4417", address: ADDR.daniel, field: "cc" } },
      ],
      commit: "auto",
      check: personStep("m-sarah-4417", ADDR.daniel, "cc", "Sarah's email about delivery 4417"),
    },
    {
      kind: "sim",
      id: "m1-read-attach",
      say: "Daniel's welcome email has a file attached with your jobs for today. Open Daniel's email, then click the file's name to look at it.",
      hints: ["Daniel's email is called Welcome, and your jobs for today. A paperclip in the list means it has a file attached.", "In the open email, the file sits in a small box under the names: Monday jobs.txt. Click its name once."],
      didIt: "I opened Daniel's email and clicked Monday jobs.txt, the file attached to it. It opened so you can read it.",
      done: "That is an attachment: a file that came with the email.",
      seed: outlook({ messages: [seeded("m-daniel-welcome")] }),
      showMe: "outlook.att.Monday jobs.txt",
      perform: [{ action: "previewAttachment", arg: { id: "m-daniel-welcome", name: "Monday jobs.txt" } }],
      commit: "auto",
      check: openAttachmentStep("m-daniel-welcome", "Monday jobs.txt", "Daniel's welcome email"),
    },
    {
      kind: "sim",
      id: "m1-read-unread",
      say: "You have not done Daniel's jobs yet. Mark his welcome email as unread, so it stands out in the list until you have.",
      hints: ["Point at Daniel's email in the list: a small envelope appears on the right of it. Or right-click his email.", "Click the small envelope (Mark as unread), or right-click and choose Mark as unread. The line turns bold again."],
      didIt: "I pointed at Daniel's email in the list and clicked the small envelope, Mark as unread. It is bold again, with a blue bar.",
      done: "Unread again. Bold with a blue bar means: still to deal with.",
      seed: outlook({ messages: [seeded("m-daniel-welcome")] }),
      showMe: "outlook.msg.m-daniel-welcome",
      perform: [{ action: "markRead", arg: { id: "m-daniel-welcome", unread: true } }],
      commit: "auto",
      check: markUnreadStep("m-daniel-welcome", "Daniel's welcome email"),
    },
  ],
};

/* ── 2. To, Cc and Bcc: address it right ───────────────────────────── */

const PAY: ComposeSpec = {
  mode: "new",
  source: { id: "m1-daniel-pay", desc: "Daniel's email", sender: ADDR.daniel },
  want: { to: [ADDR.priya] },
  suggestions: true,
  subject: { re: /hp-?\s?2291/i, say: "Make the subject Invoice HP-2291, so Priya knows what it is before she opens it." },
  body: {
    says: [
      { re: /\b(pay|paid|paying|payment)\b/i, need: "ask her to pay it" },
      { re: /\bfri(day)?\b/i, need: "say by Friday" },
    ],
    example: "Could you pay invoice HP-2291 by Friday?",
  },
};
const RECOUNT: ComposeSpec = {
  mode: "new",
  source: { id: "m1-daniel-recount", desc: "Daniel's email", sender: ADDR.daniel },
  want: { to: [ADDR.sarah], cc: [ADDR.daniel] },
  suggestions: true,
  subject: { re: /bay\s*c\b/i, say: "Make the subject Recount bay C." },
  body: {
    says: [
      { re: /\b(re-?count|count|check)/i, need: "ask her to recount" },
      { re: /\b(pallets?|bay\s*c)\b/i, need: "say it is the pallets in bay C" },
    ],
    example: "Could you recount the pallets in bay C today?",
  },
};
const HOURS: ComposeSpec = {
  mode: "new",
  source: { id: "m1-emma-hours", desc: "Emma's email", sender: ADDR.emma },
  want: { to: [ADDR.emma], bcc: [ADDR.imran, ADDR.danielPrice] },
  suggestions: true,
  subject: { re: /christmas/i, say: "Make the subject Our Christmas opening hours." },
  body: {
    says: [
      { re: /\b24(th)?\b/i, need: "say we close on 24 December" },
      { re: /\b(2(nd)?\s*(of\s*)?jan(uary)?|jan(uary)?\s*2(nd)?)\b/i, need: "say we open again on 2 January" },
    ],
    example: "We close on 24 December and open again on 2 January.",
  },
};
const ALARM: ComposeSpec = {
  mode: "new",
  source: { id: "m1-daniel-alarm", desc: "Daniel's email", sender: ADDR.daniel },
  want: { to: [ADDR.sarah, ADDR.emma] },
  suggestions: true,
  subject: { re: /fire|alarm/i, say: "Make the subject Fire alarm test on Wednesday." },
  body: {
    says: [
      { re: /\b(fire|alarm)\b/i, need: "mention the fire alarm test" },
      { re: /\bwed(nesday)?\b/i, need: "say it is on Wednesday" },
      { re: /\b(team|teams|staff|everyone|tell|let .* know)\b/i, need: "ask them to tell their teams" },
    ],
    example: "Could you tell your teams about the fire alarm test on Wednesday at 10am?",
  },
};

export const ADDRESS_DO: DoIt = {
  format: "Address it right",
  intro: "Four emails, each asked for by a colleague. The skill is who goes in To, Cc and Bcc, picked from the suggestions as you type.",
  steps: [
    {
      kind: "sim",
      id: "m1-addr-to",
      say: "Daniel asks you to email Priya in Accounts. Click New mail. In To, type pri and choose Priya Shah (Accounts) from the suggestions. Subject: Invoice HP-2291. Ask her to pay it by Friday, then Send.",
      hints: ["New mail is the blue button at the top left. Click in the To box and type pri: a list of names drops down.", "Two Priyas come up. Choose Priya Shah, with Accounts under her name. Then click Add a subject, type it, click in the big box below, write your line and press Send."],
      didIt: "I clicked New mail, typed pri in To and chose Priya Shah (Accounts) from the suggestions, added the subject Invoice HP-2291, asked her to pay it by Friday and pressed Send.",
      done: "Sent to the right Priya. Priya Sharma, at the supplier, would have got your company's payment plans.",
      seed: outlook({ messages: [M1_MAIL.danielPay], rules: [M1_RULES.priyaPay] }),
      showMe: "outlook.newMail",
      perform: [
        { action: "newMail" },
        { action: "addRecipient", arg: { text: "pri", field: "to", address: ADDR.priya } },
        { action: "typeSubject", arg: "Invoice HP-2291" },
        { action: "typeBody", arg: "Hi Priya, could you pay invoice HP-2291 by Friday?" },
        { action: "sendMail" },
      ],
      commit: "auto",
      check: composeStep(PAY),
      holdSend: composeHold(PAY),
    },
    {
      kind: "sim",
      id: "m1-addr-cc",
      say: "Daniel asks you to email Sarah and copy him in. Start a new email with Sarah Patel in To and Daniel Okafor in Cc, both from the suggestions. Subject: Recount bay C. Ask her to recount the pallets in bay C, then Send.",
      hints: ["To is the person who acts: Sarah. Cc is the box under To: Daniel goes there, because he only needs to know.", "Type dan in the Cc box. Two Daniels come up: choose Daniel Okafor (Office Manager), not Daniel Price at Bright Cafe."],
      didIt: "I started a new email, put Sarah Patel in To and Daniel Okafor in Cc from the suggestions, added the subject Recount bay C, asked Sarah to recount the pallets and pressed Send.",
      done: "Sarah acts, Daniel knows. That is To and Cc.",
      seed: outlook({ messages: [M1_MAIL.danielRecount], rules: [M1_RULES.sarahRecount] }),
      showMe: "outlook.newMail",
      perform: [
        { action: "newMail" },
        { action: "addRecipient", arg: { text: "sar", field: "to", address: ADDR.sarah } },
        { action: "addRecipient", arg: { text: "dan", field: "cc", address: ADDR.daniel } },
        { action: "typeSubject", arg: "Recount bay C" },
        { action: "typeBody", arg: "Hi Sarah, could you recount the pallets in bay C today?" },
        { action: "sendMail" },
      ],
      commit: "auto",
      check: composeStep(RECOUNT),
      holdSend: composeHold(RECOUNT),
    },
    {
      kind: "sim",
      id: "m1-addr-bcc",
      say: "Emma asks you to send the Christmas opening hours to two customers. New mail: Emma Clarke in To, and Imran Ahmed and Daniel Price in Bcc. Subject: Our Christmas opening hours. Say we close on 24 December and open again on 2 January, then Send.",
      hints: ["Bcc is hidden at first: click Bcc at the right-hand end of the To line to show its box.", "Customers who do not know each other go in Bcc, so neither sees the other's address. Type imr, then daniel p, in the Bcc box and choose them from the list."],
      didIt: "I started a new email, put Emma in To, showed the Bcc box and put Imran Ahmed and Daniel Price in it, added the subject, wrote the dates and pressed Send.",
      done: "Both customers got it, and neither can see the other's address. That is what Bcc is for.",
      seed: outlook({ messages: [M1_MAIL.emmaHours], rules: [M1_RULES.emmaHours] }),
      showMe: "outlook.newMail",
      perform: [
        { action: "newMail" },
        { action: "addRecipient", arg: { text: "emm", field: "to", address: ADDR.emma } },
        { action: "addRecipient", arg: { text: "imr", field: "bcc", address: ADDR.imran } },
        { action: "addRecipient", arg: { text: "daniel p", field: "bcc", address: ADDR.danielPrice } },
        { action: "typeSubject", arg: "Our Christmas opening hours" },
        { action: "typeBody", arg: "Hello, we close on 24 December and open again on 2 January. Have a lovely Christmas." },
        { action: "sendMail" },
      ],
      commit: "auto",
      check: composeStep(HOURS),
      holdSend: composeHold(HOURS),
      keyNote: "Bcc stands for blind carbon copy: everyone in it gets the email, but nobody sees who else did.",
    },
    {
      kind: "sim",
      id: "m1-addr-both",
      say: "Daniel needs Sarah and Emma to tell their teams about Wednesday's fire alarm test. Both have to act, so put both in To. Subject: Fire alarm test on Wednesday. Ask them to tell their teams, then Send.",
      hints: ["Two people who both have to do something both go in To. Nobody goes in Cc this time.", "In the To box, type sar and choose Sarah, then type emm and choose Emma. Both names sit side by side in To."],
      didIt: "I started a new email, put Sarah Patel and Emma Clarke both in To, added the subject Fire alarm test on Wednesday, asked them to tell their teams and pressed Send.",
      done: "Both in To, so both know it is their job.",
      seed: outlook({ messages: [M1_MAIL.danielAlarm, seeded("m-facilities")] }),
      showMe: "outlook.newMail",
      perform: [
        { action: "newMail" },
        { action: "addRecipient", arg: { text: "sar", field: "to", address: ADDR.sarah } },
        { action: "addRecipient", arg: { text: "emm", field: "to", address: ADDR.emma } },
        { action: "typeSubject", arg: "Fire alarm test on Wednesday" },
        { action: "typeBody", arg: "Hi Sarah and Emma, could you tell your teams about the fire alarm test on Wednesday at 10am?" },
        { action: "sendMail" },
      ],
      commit: "auto",
      check: composeStep(ALARM),
      holdSend: composeHold(ALARM),
    },
  ],
};

/* ── 3. Reply, Reply all and Forward: which button? ────────────────── */

const REPLY_SARAH: ComposeSpec = {
  mode: "reply",
  source: { id: "m-sarah-4417", desc: "Sarah's email about delivery 4417", sender: ADDR.sarah, extra: [ADDR.daniel] },
  want: { to: [ADDR.sarah] },
  body: {
    says: [
      { re: /\b(check|checking|look|compare|go through)/i, need: "say you will check it" },
      { re: /\b(invoice|tom'?s?|hp-?\s?2291)\b/i, need: "say it is against Tom's invoice" },
    ],
    example: "Thanks Sarah, I've seen this. I'll check it against Tom's invoice.",
  },
};
const REPLY_ALL_KENT: ComposeSpec = {
  mode: "replyAll",
  source: { id: "m1-kent-thursday", desc: "Imran's email about Thursday's delivery", sender: ADDR.imran, extra: [ADDR.lucy, ADDR.sam] },
  want: { to: [ADDR.imran], cc: [ADDR.lucy, ADDR.sam] },
  body: {
    says: [
      { re: /(\b7\s*(am|a\.m\.|o'?clock)|\b0?7[:.]00\b|\bseven\b)/i, need: "give the time, 7am" },
      { re: /\bthu(rs(day)?)?\b/i, need: "say it is Thursday" },
    ],
    example: "Hello Imran, the van will be with you by 7am on Thursday.",
  },
};
const REPLY_EMMA: ComposeSpec = {
  mode: "reply",
  source: { id: "m1-emma-lunch", desc: "Emma's email about the team lunch", sender: ADDR.emma, extra: [ADDR.allStaff] },
  want: { to: [ADDR.emma] },
  body: {
    says: [{ re: /\b(yes|yeah|count me in|i('|’)?ll (come|be there)|i will (come|be there)|i('|’)?m (coming|in)|coming|love to|would like to)\b/i, need: "say yes, you will come" }],
    example: "Hi Emma, yes please, I'll be there on Friday.",
  },
};
const FORWARD_PRIYA: ComposeSpec = {
  mode: "forward",
  source: { id: "m-tom-invoice", desc: "Tom's email with invoice HP-2291", sender: ADDR.tom },
  want: { to: [ADDR.priya] },
  attach: {
    base: "Invoice HP-2291",
    where: "Tom's email",
    missing: "The invoice was taken off before it was sent, so Priya still has not got it. Forward Tom's email again and leave Invoice HP-2291 on it: Forward carries it for you.",
    heldMissing: "The invoice has been taken off this one, so Priya would not get it. Press Discard on this one, then forward Tom's email again and leave Invoice HP-2291 on it: Forward carries it for you.",
  },
  body: {
    says: [{ re: /\b(invoice|here|attached|tom|hp-?\s?2291|4417)\b/i, need: "say what it is" }],
    example: "Hi Priya, here is Tom's invoice for order 4417.",
  },
};

export const REPLY_DO: DoIt = {
  format: "Which button?",
  intro: "Four real emails to answer. Each one needs a different button: work out who should get your answer, then press the button that sends it to just them.",
  steps: [
    {
      kind: "sim",
      id: "m1-reply-sarah",
      say: "Answer Sarah about delivery 4417. Only Sarah needs your answer, not Daniel. Open her email, press Reply, say you will check it against Tom's invoice, then Send.",
      hints: ["Reply, Reply all and Forward are at the bottom of the open email (and as arrows at its top right).", "Reply sends your answer to Sarah only. Reply all would send it to Daniel too, who was only copied in."],
      didIt: "I opened Sarah's email, pressed Reply, wrote that I'll check it against Tom's invoice and pressed Send. Only Sarah got it.",
      done: "Just Sarah. Watch the inbox: she may write back.",
      seed: outlook({ messages: [seeded("m-sarah-4417")], rules: [M1_RULES.sarah4417] }),
      showMe: "outlook.read.reply",
      perform: [
        { action: "openMail", arg: "m-sarah-4417" },
        { action: "reply", arg: "m-sarah-4417" },
        { action: "typeBody", arg: "Thanks Sarah, I've seen this. I'll check it against Tom's invoice this morning." },
        { action: "sendMail" },
      ],
      commit: "auto",
      check: composeStep(REPLY_SARAH),
      holdSend: composeHold(REPLY_SARAH),
    },
    {
      kind: "sim",
      id: "m1-reply-all",
      say: "Imran at Kent Bakery asks what time the van will come on Thursday, and Lucy and Sam need to know too. Open his email, press Reply all, say the van will be there by 7am on Thursday, then Send.",
      hints: ["Look at the Cc line on Imran's email: Lucy and Sam are on it. They open the shop, so they need your answer too.", "Reply all keeps everyone who was on the email: Imran in To, Lucy and Sam in Cc."],
      didIt: "I opened Imran's email, pressed Reply all, wrote that the van will be there by 7am on Thursday and pressed Send. Imran, Lucy and Sam all got it.",
      done: "All three have the time. That is when Reply all is right: everyone on it needs your answer.",
      seed: outlook({ messages: [M1_MAIL.kentThursday], rules: [M1_RULES.imranThursday] }),
      showMe: "outlook.read.replyAll",
      perform: [
        { action: "openMail", arg: "m1-kent-thursday" },
        { action: "replyAll", arg: "m1-kent-thursday" },
        { action: "typeBody", arg: "Hello Imran, the van will be with you by 7am on Thursday." },
        { action: "sendMail" },
      ],
      commit: "auto",
      check: composeStep(REPLY_ALL_KENT),
      holdSend: composeHold(REPLY_ALL_KENT),
    },
    {
      kind: "sim",
      id: "m1-reply-emma",
      say: "Emma asked everyone about Friday's team lunch. Tell Emma, and only Emma, that you will come: open her email, press the right button, say yes, then Send.",
      hints: ["Emma's email went to All Staff: everyone at Northfield. Do they all need to know you are coming?", "Only Emma is counting, so press Reply, not Reply all."],
      didIt: "I opened Emma's email, pressed Reply (not Reply all), wrote that I'll be there and pressed Send. Only Emma got it.",
      done: "Just Emma. The rest of the company is spared one more email.",
      seed: outlook({ messages: [M1_MAIL.emmaLunch], rules: [M1_RULES.emmaLunch] }),
      showMe: "outlook.read.reply",
      perform: [
        { action: "openMail", arg: "m1-emma-lunch" },
        { action: "reply", arg: "m1-emma-lunch" },
        { action: "typeBody", arg: "Hi Emma, yes please, I'll be there on Friday." },
        { action: "sendMail" },
      ],
      commit: "auto",
      check: composeStep(REPLY_EMMA),
      holdSend: composeHold(REPLY_EMMA),
    },
    {
      kind: "sim",
      id: "m1-forward",
      say: "Priya cannot find Tom's invoice. Open Tom Hale's email (Invoice HP-2291), press Forward, put Priya Shah in To, add a line saying what it is, and Send. The invoice file goes with it.",
      hints: ["Forward passes an email, and the file attached to it, on to someone new. Reply would only go back to Tom.", "After Forward, type pri in To and choose Priya Shah (Accounts). Check the invoice is still in the box above your message, then write your line and Send."],
      didIt: "I opened Tom's email, pressed Forward, put Priya Shah in To, wrote a line saying it is Tom's invoice and pressed Send. The invoice went with it.",
      done: "Forwarded, file and all.",
      seed: outlook({ messages: [seeded("m-tom-invoice"), M1_MAIL.priyaLost], rules: [M1_RULES.priyaForward] }),
      showMe: "outlook.read.forward",
      perform: [
        { action: "openMail", arg: "m-tom-invoice" },
        { action: "forward", arg: "m-tom-invoice" },
        { action: "addRecipient", arg: { text: "pri", field: "to", address: ADDR.priya } },
        { action: "typeBody", arg: "Hi Priya, here is Tom's invoice for order 4417." },
        { action: "sendMail" },
      ],
      commit: "auto",
      check: composeStep(FORWARD_PRIYA),
      holdSend: composeHold(FORWARD_PRIYA),
    },
  ],
};

/* ── 4. Attachments: files in and out ─────────────────────────────── */

const TS_PRIYA: ComposeSpec = {
  /* a reply to her request, with the file on it, is just as right */
  mode: ["new", "reply", "replyAll"],
  source: { id: "m-priya-timesheet", desc: "Priya's email", sender: ADDR.priya },
  want: { to: [ADDR.priya] },
  attach: {
    base: "Timesheet 23-11-2026",
    where: "Documents > Timesheets",
    wrong: {
      "Timesheet 16-11-2026": "That is the timesheet for the week of 16 November, the week before last.",
      "Overtime November": "That is the overtime sheet, not the timesheet.",
      "Timesheet 14-11-2026": "That is the timesheet for 14 November, from weeks ago.",
    },
  },
  subject: { re: /timesheet/i, say: "Make the subject say what it is, for example Timesheet 23-11-2026." },
  body: { says: [{ re: /\b(attach|attached|attaching|here|timesheet|enclosed)/i, need: "say the timesheet is attached" }], example: "Hi Priya, last week's timesheet is attached." },
};
const TS_DANIEL: ComposeSpec = {
  mode: ["reply", "replyAll"],
  source: { id: "m1-daniel-ts14", desc: "Daniel's email about the 14 November timesheet", sender: ADDR.daniel },
  want: { to: [ADDR.daniel] },
  attach: {
    base: "Timesheet 14-11-2026",
    where: "Documents > Timesheets",
    wrong: {
      "Timesheet 23-11-2026": "That is last week's timesheet. Daniel asked for the week ending 14 November.",
      "Timesheet 16-11-2026": "That is the week of 16 November. Daniel asked for the week ending 14 November.",
    },
  },
  body: { says: [{ re: /\b(attach|attached|here|timesheet|enclosed)/i, need: "say it is attached" }], example: "Hi Daniel, here it is, attached." },
};
const LETTER: ComposeSpec = {
  mode: "new",
  source: { id: "m1-imran-letter", desc: "Imran's email", sender: ADDR.imran },
  want: { to: [ADDR.imran] },
  attach: {
    base: "Letter to Kent Bakery",
    where: "Documents > Letters",
    wrong: {
      "Letter to Oak Street Deli": "That is the letter to Oak Street Deli, another customer. Sending one customer another customer's letter is a data breach.",
      "Letter to Bright Cafe": "That is the letter to Bright Cafe, another customer. Sending one customer another customer's letter is a data breach.",
    },
  },
  subject: { re: /letter/i, say: "Make the subject say what it is: Your letter." },
  body: { says: [{ re: /\b(attach|attached|here|letter|copy|enclosed)/i, need: "say the letter is attached" }], example: "Hello Imran, here is a copy of our letter, attached." },
};

export const FILES_DO: DoIt = {
  format: "Files in and out",
  intro: "Files go out with emails and come in with them. Four jobs: send a timesheet, send the one you saved earlier, save a supplier's file in the right folder, and send a customer the right letter.",
  steps: [
    {
      kind: "sim",
      id: "m1-files-timesheet",
      say: "Priya needs last week's timesheet. New mail to Priya Shah, subject Timesheet 23-11-2026. Attach Timesheet 23-11-2026 from Documents > Timesheets, say it is attached, then Send.",
      hints: ["In the new email, Attach file is on the Message tab along the top. Choose Browse this computer.", "In the box that opens, double-click Documents, then Timesheets, click Timesheet 23-11-2026 and press Open. It appears above your message."],
      didIt: "I started a new email to Priya Shah, added the subject, attached Timesheet 23-11-2026 from Documents > Timesheets, said it is attached and pressed Send.",
      done: "Sent with the file. Keep an eye on the inbox for Priya.",
      seed: outlook({ messages: [seeded("m-priya-timesheet")], files: [{ path: "Documents/Timesheets/Timesheet 23-11-2026.xlsx", bytes: 15_360 }], rules: [M1_RULES.priyaTimesheet] }),
      showMe: "outlook.newMail",
      perform: [
        { action: "newMail" },
        { action: "addRecipient", arg: { text: "pri", field: "to", address: ADDR.priya } },
        { action: "typeSubject", arg: "Timesheet 23-11-2026" },
        { action: "typeBody", arg: "Hi Priya, last week's timesheet is attached." },
        { action: "attachFile", arg: "Documents/Timesheets/Timesheet 23-11-2026.xlsx" },
        { action: "sendMail" },
      ],
      commit: "auto",
      check: composeStep(TS_PRIYA),
      holdSend: composeHold(TS_PRIYA),
    },
    {
      kind: "sim",
      id: "m1-files-reply-attach",
      say: "Daniel wants the timesheet for the week ending 14 November. Open his email, press Reply, attach Timesheet 14-11-2026 from Documents > Timesheets, say it is attached, then Send.",
      hints: ["A reply can carry a file too. After Reply, the Message tab along the top has Attach file.", "Attach file, Browse this computer, then Documents, Timesheets, and Timesheet 14-11-2026. If you saved it in Module 0, this is your own file."],
      didIt: "I opened Daniel's email, pressed Reply, attached Timesheet 14-11-2026 from Documents > Timesheets, said it is attached and pressed Send.",
      done: "A reply with the file on it. Timesheet 14-11-2026 is on its way to Daniel.",
      seed: outlook({ messages: [M1_MAIL.danielTs14], files: [{ path: TS14.path, content: TS14.content }], rules: [M1_RULES.danielTs14] }),
      showMe: "outlook.read.reply",
      perform: [
        { action: "openMail", arg: "m1-daniel-ts14" },
        { action: "reply", arg: "m1-daniel-ts14" },
        { action: "typeBody", arg: "Hi Daniel, here it is, attached." },
        { action: "attachFile", arg: TS14.path },
        { action: "sendMail" },
      ],
      commit: "auto",
      check: composeStep(TS_DANIEL),
      holdSend: composeHold(TS_DANIEL),
    },
    {
      kind: "sim",
      id: "m1-files-save",
      say: "Tom has sent a credit note. Save the file attached to his email into Documents > Invoices. Then open File Explorer from the taskbar, find it in Invoices, and double-click it.",
      hints: ["On Tom's email, point at the file's box and click the small arrow on it, then Download. A Save As box opens.", "In the Save As box, double-click Documents, then Invoices, and press Save. Then click the yellow folder on the taskbar, go into Documents, then Invoices, and double-click Credit note CN-118."],
      didIt: "I downloaded Credit note CN-118 from Tom's email into Documents > Invoices, opened File Explorer, went to Invoices and double-clicked it.",
      done: "Saved where the team will look for it, and found again.",
      seed: outlook({ messages: [M1_MAIL.tomCredit], folders: ["Documents/Invoices"], clear: ["Documents/Invoices/Credit note CN-118.pdf", "Downloads/Credit note CN-118.pdf"] }),
      showMe: "outlook.att.Credit note CN-118.pdf",
      perform: [
        { action: "saveAttachment", arg: { id: "m1-tom-credit", name: "Credit note CN-118.pdf", folder: "Documents/Invoices" } },
        { action: "navigate", arg: { path: "Documents/Invoices" } },
        { action: "openFile", arg: { path: "Documents/Invoices/Credit note CN-118.pdf" } },
      ],
      commit: "auto",
      check: saveThenFindStep("m1-tom-credit", "Credit note CN-118.pdf", "Documents/Invoices"),
    },
    {
      kind: "sim",
      id: "m1-files-letter",
      say: "Imran asks for a copy of our letter. New mail to Imran Ahmed, subject Your letter. Attach Letter to Kent Bakery from Documents > Letters (not another customer's), say it is attached, then Send.",
      hints: ["Imran is outside the company: Outlook marks him External. A PDF is the right kind of file for him.", "Attach file, Browse this computer, Documents, Letters. Three letters are there: choose Letter to Kent Bakery."],
      didIt: "I started a new email to Imran Ahmed, added the subject Your letter, attached Letter to Kent Bakery from Documents > Letters, said it is attached and pressed Send.",
      done: "The right letter to the right customer.",
      seed: outlook({ messages: [M1_MAIL.imranLetter], files: [{ path: "Documents/Letters/Letter to Kent Bakery.pdf", bytes: 52_224 }, { path: "Documents/Letters/Letter to Oak Street Deli.pdf", bytes: 49_152 }], rules: [M1_RULES.imranLetter] }),
      showMe: "outlook.newMail",
      perform: [
        { action: "newMail" },
        { action: "addRecipient", arg: { text: "imr", field: "to", address: ADDR.imran } },
        { action: "typeSubject", arg: "Your letter" },
        { action: "typeBody", arg: "Hello Imran, here is a copy of our letter, attached." },
        { action: "attachFile", arg: "Documents/Letters/Letter to Kent Bakery.pdf" },
        { action: "sendMail" },
      ],
      commit: "auto",
      check: composeStep(LETTER),
      holdSend: composeHold(LETTER),
    },
  ],
};

/* ── 5. Folders, flags and search: keep it in order ────────────────── */

export const ORDER_DO: DoIt = {
  format: "Keep it in order",
  intro: "Five moves that keep an inbox under control: a folder, filing, a flag, a search, and reporting a scam safely.",
  steps: [
    {
      kind: "sim",
      id: "m1-order-folder",
      say: "Make a new folder for delivery emails, called Deliveries: click Create new folder at the bottom of the folder list, type Deliveries and press Enter.",
      hints: ["The folder list is on the left of Outlook: Inbox, Drafts, Sent Items and so on. Create new folder is a blue link under them.", "Click Create new folder, type Deliveries with a capital D, and press Enter."],
      didIt: "I clicked Create new folder, typed Deliveries and pressed Enter. It is in the folder list now.",
      done: "A place for every delivery email.",
      seed: outlook({ clearMailFolders: ["Deliveries"], messages: [seeded("m-kentflour"), seeded("m-sarah-dn")] }),
      showMe: "outlook.newFolder",
      perform: [{ action: "createMailFolder", arg: "Deliveries" }],
      commit: "auto",
      check: folderStep("Deliveries"),
    },
    {
      kind: "sim",
      id: "m1-order-move",
      say: "File the two delivery emails into Deliveries: Kent Flour Mills' Delivery booked for Thursday, and Sarah's Delivery note DN-77790. Drag each one onto Deliveries, or open it and use Move to.",
      hints: ["Both are a little way down the Inbox list. Scroll the list if you need to.", "Press and hold on an email in the list, move it over Deliveries on the left, and let go. Or open it, click Move to along the top, and choose Deliveries."],
      didIt: "I moved Kent Flour Mills' email with Move to, then dragged Sarah's delivery note onto Deliveries. Both are filed.",
      done: "Filed. The Inbox now holds only what still needs doing.",
      seed: outlook({ mailFolders: ["Deliveries"], messages: [seeded("m-kentflour"), seeded("m-sarah-dn")] }),
      showMe: "outlook.msg.m-kentflour",
      perform: [
        { action: "moveMail", arg: { id: "m-kentflour", to: "Deliveries" } },
        { action: "dragMail", arg: { id: "m-sarah-dn", to: "Deliveries" } },
      ],
      commit: "auto",
      check: moveStep(
        [
          { id: "m-kentflour", desc: "Kent Flour Mills' email" },
          { id: "m-sarah-dn", desc: "Sarah's delivery note" },
        ],
        "Deliveries",
      ),
    },
    {
      kind: "sim",
      id: "m1-order-flag",
      say: "Emma needs your holiday form back by Friday, and you have not done it yet. Flag Emma's email, Christmas holiday requests, so you do not forget.",
      hints: ["Point at Emma's email in the list: a small flag appears on the right. Or open it and click Flag along the top.", "Click the flag once. It turns red, and the line turns pale yellow."],
      didIt: "I opened Emma's email and clicked Flag along the top. It has a red flag now.",
      done: "Flagged. A flag means: still to do. Click it again once the form has gone.",
      seed: outlook({ messages: [seeded("m-emma-holiday")] }),
      showMe: "outlook.msg.m-emma-holiday",
      perform: [{ action: "flagMail", arg: "m-emma-holiday" }],
      commit: "auto",
      check: flagStep("m-emma-holiday", "Emma's email about Christmas holidays"),
    },
    {
      kind: "sim",
      id: "m1-order-search",
      say: "Daniel asks what Harlow Packaging charged for order 4417. Type 4417 in the search box at the top of Outlook, press Enter, then open Tom Hale's invoice email from the results.",
      hints: ["The search box is in the middle of the very top of the Outlook window.", "Click in it, type 4417 and press Enter. Every email that mentions 4417 appears. Click Tom Hale's, called Invoice HP-2291."],
      didIt: "I typed 4417 in the search box, pressed Enter and opened Tom's invoice email from the results.",
      done: "Found in seconds, wherever it was filed.",
      seed: outlook({ messages: [seeded("m-tom-invoice")] }),
      showMe: "outlook.search",
      perform: [
        { action: "searchMail", arg: "4417" },
        { action: "openMail", arg: "m-tom-invoice" },
      ],
      commit: "auto",
      check: searchStep("4417", "m-tom-invoice", "Tom's invoice email"),
    },
    {
      kind: "sim",
      id: "m1-order-report",
      say: "One email is a scam: DocShare Secure's Invoice waiting for your signature. Do not click its link. Open it, then choose Report, then Report phishing.",
      hints: ["You can point at the link without clicking: Outlook shows where it really goes, at the bottom of the window. Do not click it.", "With the email open, click Report along the top, then Report phishing, then Report in the box that asks."],
      didIt: "I opened the DocShare email, pointed at the link without clicking (it goes to a fake site), then chose Report, Report phishing.",
      done: "Reported. It has gone to Junk, and IT can warn everyone else.",
      seed: outlook({ messages: [seeded("m-docshare")] }),
      showMe: "outlook.rb.report",
      perform: [
        { action: "hoverLink", arg: { id: "m-docshare", linkId: "sign" } },
        { action: "reportMail", arg: { id: "m-docshare", as: "phishing" } },
      ],
      commit: "auto",
      check: reportStep("m-docshare", "the DocShare email"),
    },
  ],
};

/** Every Module 1 step, for the tests. */
export const M1_DO = [READ_DO, ADDRESS_DO, REPLY_DO, FILES_DO, ORDER_DO];
export const M1_SIM_STEPS: SimStep[] = M1_DO.flatMap((d) => d.steps.filter((s): s is SimStep => s.kind === "sim"));
