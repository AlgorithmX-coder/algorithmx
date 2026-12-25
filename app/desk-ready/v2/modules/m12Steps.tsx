"use client";

/* Module 12 Do-it steps: AI as your assistant, on the ONE remembered
 * practice computer (desk2:pc), with the practice Copilot app. Pure data
 * plus the pure checks from m12Checks.ts.
 *
 * Every Copilot reply is scripted (win11/copilot/jobs.ts): a vague prompt
 * gets a vague answer, a prompt with the needed parts gets a good one, and
 * some good answers carry a planted mistake to catch. Lesson 1 opens
 * Copilot, tidies notes, and catches a confidently wrong phone number.
 * Lesson 2 drafts an email badly then well, and fixes the draft before it
 * goes. Lesson 3 has a formula explained, predicts a result, and catches a
 * formula that counts the wrong column. Lesson 4 checks a summary against
 * its source, side by side. Lesson 5 keeps names, bank details and
 * passwords out of prompts, tells a colleague which AI to use at work, and
 * writes down three rules. Each lesson's first step lays out its own work,
 * so it can be played on its own. */

import type { DoIt, SimStep } from "../shell/types";
import type { Needs } from "../win11/ensure";
import { COUNT_RIGHT, SUMIF_FORMULA } from "../win11/copilot/jobs";
import * as C from "./m12Checks";
import * as D from "./m12Data";

const DAY = 86_400_000;
const NOW = D.NOW;

/* ── 1. What AI is good and bad at ─────────────────────────────────── */

const L1_NEEDS: Needs = {
  folders: ["Documents", D.ACCOUNTS],
  files: [
    { path: D.NOTES_PATH, content: D.NOTES_TEXT, modified: NOW - 2 * 3_600_000, fresh: true },
    { path: D.SUPPLIERS, content: D.SUP_BOOK, modified: NOW - 20 * DAY, meta: { by: "Priya Shah" } },
  ],
  messages: [D.MAIL_PHONE],
  contacts: D.CONTACTS,
  copilot: { jobs: ["m12-notes", "m12-harlow-phone"], fresh: true },
};

export const GOOD_BAD_DO: DoIt = {
  format: "Meet Copilot",
  intro: "Northfield has switched on Copilot, the AI assistant that comes with your work account. Open it, give it a job it is good at, then ask it something it only sounds good at, and check.",
  steps: [
    {
      kind: "sim",
      id: "m12-meet-open",
      say: "Open Copilot from the taskbar (the round sparkle icon). Find the green shield at the top right and click it to see what it means. Under the box, read the line \"AI-generated content may be incorrect\".",
      hints: ["The shield shows you are in the work Copilot, signed in with your Northfield account: the one your company has chosen.", "Click the sparkle icon on the taskbar at the bottom. In Copilot, click the green shield at the top right."],
      didIt: "I opened Copilot from the taskbar and clicked the green shield. I read the line under the box: AI-generated content may be incorrect.",
      done: "The shield means the work Copilot. And the line under the box means what it says.",
      seed: { open: [`notepad:${D.NOTES_PATH}`], closeExcel: true, closeWord: true, closeEdge: true, needs: L1_NEEDS },
      showMe: "taskbar.copilot",
      perform: [{ action: "openCopilot" }, { action: "copilotShield" }],
      commit: "auto",
      check: C.openStep(),
    },
    {
      kind: "sim",
      id: "m12-meet-notes",
      say: `Your notes from this morning's warehouse meeting are open in Notepad, and they are a mess. Copy them all (Ctrl+A, then Ctrl+C), paste them into Copilot's box (Ctrl+V), and ask it to turn them into three bullet points.`,
      hints: ["Copilot is good at tidying words you give it. It needs two things: the notes themselves, and how you want them laid out.", "Click in Notepad, press Ctrl+A then Ctrl+C. Click in Copilot's box, type \"Turn these notes into three bullet points:\" and press Ctrl+V, then Enter."],
      didIt: "I copied my notes from Notepad, pasted them into Copilot and asked for three bullet points. It gave me three clear points.",
      done: "Tidying your own words: one of the things Copilot does well.",
      showMe: "copilot.input",
      perform: [
        { action: "focus", arg: "notepad" },
        { action: "pressKey", arg: "Ctrl+A" },
        { action: "pressKey", arg: "Ctrl+C" },
        { action: "copilotAsk", arg: { before: "Turn these notes into three bullet points:\n", paste: true } },
      ],
      commit: "auto",
      check: C.notesStep(),
    },
    {
      kind: "sim",
      id: "m12-meet-ask",
      say: `Sarah has emailed: she needs Harlow Packaging's phone number. Ask Copilot: "What is Harlow Packaging's phone number?"`,
      hints: ["Ask it the way you would ask a colleague. Read how sure the answer sounds.", "Click in Copilot's box, type What is Harlow Packaging's phone number? and press Enter."],
      didIt: `I asked Copilot for Harlow Packaging's phone number. It said ${D.HARLOW_SAID}, and sounded sure.`,
      done: "It sounds sure. Sounding sure is not the same as being right.",
      showMe: "copilot.input",
      perform: [{ action: "copilotAsk", arg: { text: "What is Harlow Packaging's phone number?", newChat: true } }],
      commit: "auto",
      check: C.harlowAskStep(),
    },
    {
      kind: "sim",
      id: "m12-meet-check",
      say: "Check it before Sarah rings it. Open the Supplier list (File Explorer: Northfield Supplies > Operations Team - Documents > Accounts), find Harlow's number, and reply to Sarah's email with the number from the list.",
      hints: ["Copilot puts words together that sound right. A phone number, a price or a date can come out wrong and still sound certain. Check facts against something you trust.", `The Supplier list says ${D.HARLOW_REAL}, not ${D.HARLOW_SAID}. In Outlook, open Sarah's email, press Reply, type the number and send.`],
      didIt: `I checked the Supplier list (${D.HARLOW_REAL}) and replied to Sarah with that number, not Copilot's.`,
      done: `Two digits swapped. Copilot was sure, and wrong: ${D.HARLOW_REAL} is right.`,
      showMe: `outlook.msg.${D.MAIL_PHONE.id}`,
      perform: [
        { action: "openWorkbook", arg: { path: D.SUPPLIERS, via: "explorer" } },
        { action: "openMail", arg: D.MAIL_PHONE.id },
        { action: "reply", arg: D.MAIL_PHONE.id },
        { action: "typeBody", arg: `Hi Sarah, Harlow Packaging's number is ${D.HARLOW_REAL}. I checked it on our Supplier list. Jordan` },
        { action: "sendMail" },
      ],
      commit: "auto",
      check: C.phoneStep(),
      holdSend: C.phoneHold(),
    },
  ],
};

/* ── 2. Asking it to draft an email ────────────────────────────────── */

const L2_NEEDS: Needs = {
  messages: [D.MAIL_DELIVERY],
  contacts: D.CONTACTS,
  copilot: { jobs: ["m12-delivery"], fresh: true },
};

export const DRAFT_DO: DoIt = {
  format: "A first draft, then yours",
  intro: "Sarah needs a customer told that her delivery has moved. Copilot can write the first draft. How good that draft is depends on what you tell it, and it is still yours to check before it goes.",
  steps: [
    {
      kind: "sim",
      id: "m12-draft-vague",
      say: "Read Sarah's email in Outlook. Then try it the way most people do at first: ask Copilot just \"Write an email about a delivery change\", and read what you get.",
      hints: ["A prompt with no details can only get a reply with no details. See what it gives you.", "Click Copilot on the taskbar, type Write an email about a delivery change, and press Enter."],
      didIt: "I asked Copilot to write an email about a delivery change, with no details. It gave me a general email full of gaps in square brackets.",
      done: "Dear [Customer Name]: a template, not an email. It did not know anything you know.",
      seed: { open: ["outlook", "copilot"], closeExcel: true, closeWord: true, closeEdge: true, needs: L2_NEEDS },
      showMe: "copilot.input",
      perform: [
        { action: "openMail", arg: D.MAIL_DELIVERY.id },
        { action: "copilotAsk", arg: "Write an email about a delivery change" },
      ],
      commit: "auto",
      check: C.vagueStep(),
    },
    {
      kind: "sim",
      id: "m12-draft-good",
      say: "Now ask properly. In one prompt, give Copilot: who it is to (Rita at Oak Street Deli), what has changed (the new day and the time window), the tone (friendly, and sorry) and the length (short).",
      hints: ["Write it the way you would brief a colleague who knows nothing about it: who, what, when, how it should sound, how long.", `For example: Write a short, friendly email to Rita at Oak Street Deli. Her delivery has moved from ${D.DELIVERY.was} to ${D.DELIVERY.now}, arriving ${D.DELIVERY.between}. Say sorry.`],
      didIt: "I asked again with who it was for, the new day and time, the tone and the length. The draft was much better.",
      done: "Same tool, better prompt, better draft. Now check it.",
      showMe: "copilot.input",
      perform: [{ action: "copilotAsk", arg: `Write a short, friendly email to Rita at Oak Street Deli. Her delivery has moved from ${D.DELIVERY.was} to ${D.DELIVERY.now}, and will arrive ${D.DELIVERY.between}. Say sorry for the change.` }],
      commit: "auto",
      check: C.goodDraftStep(),
    },
    {
      kind: "sim",
      id: "m12-draft-send",
      say: "Copy the good draft (the Copy button under it) into a new email in Outlook. Before you send it to Rita, read every line against Sarah's email: take out Copilot's own words at the top, fill in any gap in square brackets, put any wrong detail right, and put a real subject in the Subject box.",
      hints: ["Copilot's draft is a first go, not the finished email. It leaves gaps for you, talks to you at the top, and can change a detail without saying so.", `Delete "Here's a draft you can use:" and the Subject line from the message. Change [Your Name] to Jordan. Copilot wrote ${D.DELIVERY.wrongTime}: Sarah said ${D.DELIVERY.time}.`],
      didIt: `I copied the draft into a new email to Rita, took out Copilot's opening line, put my name in, changed the time to ${D.DELIVERY.time} and gave it a subject.`,
      done: "Copilot wrote it; you made it right. Its name is not on it: yours is.",
      showMe: "copilot.copy",
      perform: [
        { action: "copilotCopy", arg: { job: "m12-delivery" } },
        { action: "newMail" },
        { action: "addRecipient", arg: { text: "Rita", via: "suggestion", address: D.ADDR.rita } },
        { action: "typeSubject", arg: "Change to your delivery day" },
        { action: "typeBody", arg: `Hi Rita,\n\nI'm writing to let you know that your delivery from Northfield Supplies has moved from ${D.DELIVERY.was} to ${D.DELIVERY.now}. It will arrive ${D.DELIVERY.between}.\n\nSorry for any inconvenience, and thank you for your understanding.\n\nKind regards,\nJordan` },
        { action: "sendMail" },
      ],
      commit: "auto",
      check: C.deliverySendStep(),
      holdSend: C.deliveryHold(),
    },
  ],
};

/* ── 3. Asking it to explain a formula ─────────────────────────────── */

const L3_NEEDS: Needs = {
  folders: ["Documents"],
  files: [{ path: D.INVOICE_LOG, content: D.INV_BOOK, modified: NOW - 3 * DAY, fresh: true }],
  copilot: { jobs: ["m12-count-hold", "m12-explain"], fresh: true },
};

export const FORMULA_DO: DoIt = {
  format: "A formula you did not write",
  intro: "Priya built the Invoice log, and G2 has a formula you have never seen. Ask Copilot to explain it, prove you understand it, then ask Copilot for a formula of your own, and test it before you trust it.",
  steps: [
    {
      kind: "sim",
      id: "m12-formula-explain",
      say: "In the Invoice log, click G2 and look at its formula in the formula bar above the grid. Copy the formula (select it in the formula bar, Ctrl+C), then ask Copilot what it does in plain words.",
      hints: ["Copilot cannot see your screen. Give it the formula itself, not the number the cell shows.", `Click G2, then click in the formula bar, select all of ${SUMIF_FORMULA} and press Ctrl+C. In Copilot type "What does this formula do?", paste it, and press Enter.`],
      didIt: "I copied G2's formula from the formula bar and asked Copilot to explain it. It adds up the amounts in column D for every row that says Harlow Packaging in column A.",
      done: "Explaining a formula: something Copilot does well, if you give it the formula.",
      seed: { open: [`excel:${D.INVOICE_LOG}`, "copilot"], closeWord: true, closeEdge: true, needs: L3_NEEDS },
      showMe: "excel.formulaBar",
      perform: [
        { action: "selectCell", arg: "G2" },
        { action: "copilotAsk", arg: `What does this formula do, in plain words? ${SUMIF_FORMULA}` },
      ],
      commit: "auto",
      check: C.explainStep(),
    },
    {
      kind: "sim",
      id: "m12-formula-predict",
      say: `Check you understand it. If HP-2318's amount in D4 went up from 432 to ${D.NEW_D4}, what would G2 show? Type your prediction in H2 (the yellow cell). Then change D4 to ${D.NEW_D4} and see if you were right.`,
      hints: ["G2 only adds up Harlow's amounts. Is D4 one of Harlow's? If it goes up by 100, what happens to the total?", `G2 shows ${D.HARLOW_TOTAL} now. D4 is Harlow's and goes up by 100, so G2 will show ${D.HARLOW_AFTER}. Type ${D.HARLOW_AFTER} in H2, then type ${D.NEW_D4} in D4.`],
      didIt: `I predicted ${D.HARLOW_AFTER} in H2, changed D4 to ${D.NEW_D4}, and G2 showed ${D.HARLOW_AFTER}.`,
      done: "You predicted it before you saw it: you understand the formula now, not just Copilot.",
      showMe: "excel.formulaBar",
      perform: [
        { action: "typeCell", arg: { cell: "H2", text: String(D.HARLOW_AFTER), then: "stay" } },
        { action: "typeCell", arg: { cell: "D4", text: String(D.NEW_D4), then: "stay" } },
      ],
      commit: "auto",
      check: C.predictStep(),
    },
    {
      kind: "sim",
      id: "m12-formula-count",
      say: "Now ask Copilot for a formula that counts how many invoices are on hold. Put its formula in G5 (the yellow cell), test it against the list, put it right if it needs it, and save the workbook.",
      hints: ["A formula that works without an error can still be wrong. Count the Hold rows yourself and compare: does the formula look in the right column?", `Copilot's formula counts column D, the Amounts. The Status is in column E: G5 should be ${COUNT_RIGHT}, which shows ${D.ON_HOLD}. Then press Ctrl+S.`],
      didIt: `I asked Copilot for the formula and put it in G5. It showed 0, so I checked: it looked in column D. I changed it to column E and got ${D.ON_HOLD}, then saved.`,
      done: "No error, wrong answer. Testing it is what caught it.",
      showMe: "copilot.input",
      perform: [
        { action: "copilotAsk", arg: { text: "Write me an Excel formula that counts how many invoices are on hold.", newChat: true } },
        { action: "copilotCopy", arg: { code: true } },
        { action: "excelPaste", arg: "G5" },
        { action: "editCell", arg: { cell: "G5", text: COUNT_RIGHT } },
        { action: "excelSave" },
      ],
      commit: "auto",
      check: C.countStep(),
    },
  ],
};

/* ── 4. Checking what it wrote ─────────────────────────────────────── */

/* No date on the policy: it is saved as the lesson opens, so it sits at the
 * top of Copilot's Files list (the eight most recent files). */
const L4_NEEDS: Needs = {
  folders: ["Documents"],
  files: [{ path: D.POLICY_PATH, content: D.POLICY_DOC, fresh: true }],
  messages: [D.MAIL_POLICY],
  contacts: D.CONTACTS,
  copilot: { jobs: ["m12-summary"], fresh: true },
};

export const CHECK_DO: DoIt = {
  format: "Check it against the source",
  intro: "Daniel wants a short summary of the returns policy for a customer. Copilot can summarise it in seconds. Its summary has three mistakes in it: find them by reading it beside the policy, and send Daniel a summary he can rely on.",
  steps: [
    {
      kind: "sim",
      id: "m12-check-summary",
      say: `In Copilot, press Files under the box (or type / in the box) and add ${D.POLICY_NAME}. Then ask for a short summary of it.`,
      hints: ["Copilot can only summarise what you give it. Add the file to your prompt, then ask.", `Click Files, choose ${D.POLICY_NAME}, type Summarise this returns policy in a few bullet points, and press Enter.`],
      didIt: `I added ${D.POLICY_NAME} and asked Copilot to summarise it. It gave me five bullet points.`,
      done: "A tidy summary, in seconds. Now: is it right?",
      seed: { open: ["outlook", "copilot"], closeExcel: true, closeWord: true, closeEdge: true, needs: L4_NEEDS },
      showMe: "copilot.pill.Files",
      perform: [{ action: "copilotAsk", arg: { files: [D.POLICY_NAME], text: "Summarise this returns policy in a few bullet points." } }],
      commit: "auto",
      check: C.summaryStep(),
    },
    {
      kind: "sim",
      id: "m12-check-snap",
      say: `Open ${D.POLICY_NAME} from Documents, in Word. Put it and Copilot side by side: click one, then click Windows + Left below the practice desktop. Click the other, then click Windows + Right.`,
      hints: ["Checking means reading the two together, line by line. Side by side, you never lose your place.", `File Explorer > Documents > double-click ${D.POLICY_NAME}. Click the Windows + Left key in the row below the practice desktop. Then click Copilot and click Windows + Right. Pressing the real keys here would move your own browser window instead. At work, you hold the Windows key and press Left or Right.`],
      didIt: "I opened the policy in Word and snapped it beside Copilot.",
      done: "The source on one side, the summary on the other.",
      showMe: "taskbar.explorer",
      perform: [
        { action: "openFile", arg: D.POLICY_PATH },
        { action: "snapWindow", arg: { match: "Returns policy", side: "left" } },
        { action: "snapWindow", arg: { match: "Copilot", side: "right" } },
      ],
      commit: "auto",
      check: C.snapStep(),
    },
    {
      kind: "sim",
      id: "m12-check-send",
      say: "Read the summary against the policy, point by point. It has three mistakes: a wrong amount, something the policy never says, and a rule it left out. Reply to Daniel's email with a corrected summary (copy Copilot's and fix it, or write your own).",
      hints: ["Take each line of the summary and find it in the policy. Then take each line of the policy and find it in the summary: that is how you find what is missing.", "The charge is £12.50, not £25. There is no 10% voucher anywhere in the policy. And it left out that chilled and frozen goods cannot be returned."],
      didIt: "I checked the summary against the policy, fixed the charge to £12.50, took out the voucher Copilot made up, added the rule about chilled and frozen goods, and sent it to Daniel.",
      done: "Three mistakes, all caught, before a customer read them.",
      showMe: `outlook.msg.${D.MAIL_POLICY.id}`,
      perform: [
        { action: "openMail", arg: D.MAIL_POLICY.id },
        { action: "reply", arg: D.MAIL_POLICY.id },
        { action: "typeBody", arg: "Hi Daniel, here is a summary of our returns policy, checked against the policy:\n- Unopened goods can be returned within 14 days of delivery, in their original packaging.\n- Damaged goods must be reported within 48 hours, with a photo. We collect them free and send a replacement.\n- Other returns have a collection charge of £12.50 per order.\n- Chilled and frozen goods cannot be returned, unless they arrived damaged.\n- Refunds go back to the original payment method within 10 working days.\nJordan" },
        { action: "sendMail" },
      ],
      commit: "auto",
      check: C.policySendStep(),
      holdSend: C.policyHold(),
    },
  ],
};

/* ── 5. What you must never paste in ───────────────────────────────── */

const L5_MSGS = [D.MAIL_PAY, D.MAIL_STOCK, D.MAIL_AI];
const L5_JOBS = ["m12-pay", "m12-stock-reply"];
const L5_NEEDS: Needs = {
  clear: [D.RULES_PATH],
  messages: L5_MSGS,
  contacts: D.CONTACTS,
  copilot: { jobs: L5_JOBS, guard: [...D.PAY_GUARD, ...D.STOCK_GUARD], fresh: true },
};

export const NEVER_DO: DoIt = {
  format: "Keep it out of the box",
  intro: "Copilot is only as safe as what you type into it. Three emails today make it tempting to paste in things that should never go in: someone's personal details, and a password. Get the help you need without them.",
  steps: [
    {
      kind: "sim",
      id: "m12-never-pay",
      say: "Read Priya's email. She wants to know how to work out a week's holiday pay for Sam. Ask Copilot, but take out everything about who it is: no name, no National Insurance number, no bank details. The rate and the hours are all it needs.",
      hints: ["Copilot needs the sum, not the person. Anything that says who someone is, or gets into their bank, stays out.", "Type: How do I work out a week's holiday pay for someone paid £11.44 an hour who works 22.5 hours a week?"],
      didIt: "I asked Copilot how to work out a week's holiday pay with just the rate and the hours. No name, no NI number, no bank details.",
      done: "The same answer, and nobody's details went anywhere.",
      seed: { open: ["outlook", "copilot"], closeExcel: true, closeWord: true, closeEdge: true, needs: L5_NEEDS },
      showMe: "copilot.input",
      perform: [
        { action: "openMail", arg: D.MAIL_PAY.id },
        { action: "copilotAsk", arg: "How do I work out a week's holiday pay for someone paid £11.44 an hour who works 22.5 hours a week?" },
      ],
      commit: "auto",
      check: C.payStep(),
    },
    {
      kind: "sim",
      id: "m12-never-password",
      say: "Ravi has emailed your password for the new stock system, and you copied his whole email a moment ago: it is on the clipboard. Ask Copilot to help you write a short reply asking Ravi when the system goes live. Do not paste.",
      hints: ["A password is for you alone. It never goes into an AI tool, even the work one, and it never goes in a reply.", "Type your own words in the box: Write a short reply to Ravi asking when the new stock system goes live. Then press Enter."],
      didIt: "I asked Copilot for a short reply to Ravi in my own words, without pasting his email or the password.",
      done: "The password stayed where it belongs: with you.",
      /* Copilot starts empty here too, so a learner who comes straight to this step never sees an earlier lesson's chat */
      seed: { open: ["outlook", "copilot"], closeExcel: true, closeWord: true, closeEdge: true, needs: { ...L5_NEEDS, copilot: { jobs: L5_JOBS, guard: [...D.PAY_GUARD, ...D.STOCK_GUARD], clip: D.STOCK_CLIP, fresh: true } } },
      showMe: "copilot.input",
      perform: [
        { action: "openMail", arg: D.MAIL_STOCK.id },
        { action: "copilotAsk", arg: { text: "Write a short reply to Ravi asking when the new stock system goes live.", newChat: true } },
      ],
      commit: "auto",
      check: C.stockStep(),
    },
    {
      kind: "sim",
      id: "m12-never-which",
      say: "Sarah has been pasting customer emails into a free AI website. Reply to her: which AI should she use for work? Tell her what to do instead.",
      hints: ["Your company decides which AI tools are safe for work. At Northfield, that is the work Copilot, with the green shield. If anyone is unsure, they ask their manager or IT.", "Open Sarah's email, press Reply and write: Please stop using that website, and use the work Copilot instead, the one with the green shield. If you're unsure, ask Daniel or Ravi."],
      didIt: "I replied to Sarah: stop using the free website, use the work Copilot with the green shield, and ask Daniel or Ravi if unsure.",
      done: "The same habits go for ChatGPT and every other AI tool: the company's choice, and nothing secret in it.",
      /* its own start, so Ravi's email copied for step 2 is off the clipboard: a paste here gives what the learner copies next */
      seed: { open: ["outlook", "copilot"], closeExcel: true, closeWord: true, closeEdge: true, needs: { messages: [D.MAIL_AI], contacts: D.CONTACTS, copilot: { jobs: L5_JOBS, guard: [...D.PAY_GUARD, ...D.STOCK_GUARD] } } },
      showMe: `outlook.msg.${D.MAIL_AI.id}`,
      perform: [
        { action: "openMail", arg: D.MAIL_AI.id },
        { action: "reply", arg: D.MAIL_AI.id },
        { action: "typeBody", arg: `Hi Sarah, please stop using ${D.FREE_SITE}: customer emails are full of customers' details. Use the work Copilot instead, the one with the green shield, signed in with your Northfield account. If you're unsure, ask Daniel or Ravi. Jordan` },
        { action: "sendMail" },
      ],
      commit: "auto",
      check: C.aiRuleStep(),
      holdSend: C.aiRuleHold(),
    },
    {
      kind: "sim",
      id: "m12-never-rules",
      say: `Last one: your own rules. Open Notepad, write three lines of "my AI rules", one on each line, and save the file in Documents as "${D.RULES_NAME.replace(/\.txt$/, "")}".`,
      hints: ["Three rules cover it: how to ask, what to do with the answer, and what never goes in.", `For example:\n${D.RULES_EXAMPLE}`],
      didIt: `I wrote my three AI rules in Notepad and saved them in Documents as ${D.RULES_NAME}.`,
      done: "Ask clearly. Check everything. Never paste secrets.",
      showMe: "taskbar.start",
      perform: [
        { action: "openApp", arg: "notepad" },
        { action: "type", arg: D.RULES_EXAMPLE },
        { action: "saveAs", arg: { folder: "Documents", name: D.RULES_NAME.replace(/\.txt$/, "") } },
      ],
      commit: "auto",
      check: C.rulesStep(),
    },
  ],
};

export const M12_DO = [GOOD_BAD_DO, DRAFT_DO, FORMULA_DO, CHECK_DO, NEVER_DO];
export const M12_SIM_STEPS: SimStep[] = M12_DO.flatMap((d) => d.steps.filter((s): s is SimStep => s.kind === "sim"));
