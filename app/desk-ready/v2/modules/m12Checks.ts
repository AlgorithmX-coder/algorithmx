/* Module 12 Do-it checks: AI as your assistant, judged strictly on what the
 * practice computer reports: the events since the step began (StepCtx.raw),
 * Copilot's chats (StepCtx.copilot), the mailbox, the files, the workbooks
 * as Excel has them and the windows on the screen. Never the page.
 *
 * A vague prompt is never a mistake: the check says what the prompt left
 * out, and waits. Every wrong choice that matters is a named refusal:
 * believing Copilot's phone number, sending its draft with a placeholder,
 * the wrong time or day, the vague draft or its "Here's a draft" chatter;
 * a wrong prediction, the wrong-column formula kept, a typed number for a
 * formula; each fault in its summary left in, or the summary sent
 * unchecked; and a name, NI number, bank detail or password put in a
 * prompt (the practice copy holds that prompt back and says what it saw). */

import { type CheckResult, type StepCtx, fail, pass, pending } from "../shell/sim";
import { findByPath, type SimFs } from "../win11/fs";
import type { SendPreview } from "../win11/types";
import { andList, asSent, heldSay, lastHeld, sentReason, type ComposeSpec, type Sent } from "./m1Checks";
import { cellAt, diskBook, evs, of, openBook, sheetOf } from "./xlChecks";
import { COUNT_WRONG, JOBS, SUMMARY_FAULTS, partsIn } from "../win11/copilot/jobs";
import { prompts, replyTo } from "../win11/copilot/cpState";
import * as D from "./m12Data";

type Ev = ReturnType<typeof evs>[number];
type Asked = Extract<Ev, { type: "copilotAsked" }>;

const low = (s: string) => s.trim().toLowerCase();
const same = (a: string, b: string) => low(a) === low(b);
const digits = (s: string) => s.replace(/[^0-9]/g, "");
const lastOf = <T>(xs: T[]): T | undefined => xs[xs.length - 1];
const everyone = (s: Sent) => [...s.to, ...s.cc, ...s.bcc];

/** The prompts sent in this step for a job, oldest first. */
const asksFor = (ctx: StepCtx, job: string): Asked[] => of(ctx, "copilotAsked").filter((e) => e.job === job);
/** Has this reply finished typing out? */
const replied = (ctx: StepCtx, replyId: string) => of(ctx, "copilotReplied").some((e) => e.msgId === replyId);
/** Copilot as it is now has a finished reply to a prompt for this job (a
 *  reload loses the step's events, never the chats). */
const inChats = (ctx: StepCtx, job: string, good = true): boolean => {
  const c = ctx.copilot;
  if (!c) return false;
  return prompts(c).some((p) => p.job === job && (!good || p.quality === "good") && replyTo(c, p.id)?.shown === undefined && !!replyTo(c, p.id));
};
/** The last prompt sent that no lesson job knew. */
const lastOff = (ctx: StepCtx) => lastOf(of(ctx, "copilotAsked").filter((e) => e.quality === "off"));

const OFF_NUDGE = "The practice Copilot only knows this step's job, so it said so. Ask it about the job the step gives you.";

/** The usual shape of a "get a good answer for this job" step. */
function jobStep(job: string, nudges: { missing: (a: Asked) => string; none?: string }) {
  return (ctx: StepCtx): CheckResult => {
    const asks = asksFor(ctx, job);
    const good = asks.find((a) => a.quality === "good" && replied(ctx, a.replyId));
    if (good || (!asks.length && inChats(ctx, job))) return pass();
    const last = lastOf(asks);
    if (last?.quality === "good") return pending();
    if (last) return pending(nudges.missing(last));
    if (lastOff(ctx)) return pending(OFF_NUDGE);
    return pending(nudges.none);
  };
}

/* ── Lesson 1: what AI is good and bad at ──────────────────────────── */

/** Step 1: open Copilot from the taskbar and find the shield. */
export function openStep() {
  return (ctx: StepCtx): CheckResult => {
    const open = of(ctx, "opened").some((e) => e.app === "copilot") || (ctx.screen ?? []).some((w) => w.app === "copilot" && !w.minimised);
    if (!open) return pending();
    if (!of(ctx, "copilotShield").length) return pending("Copilot is open. Now find the green shield at the top right of its window, and click it.");
    return pass();
  };
}

/** Step 2: the rough notes, tidied into three bullet points. */
export function notesStep() {
  return jobStep("m12-notes", {
    missing: (a) =>
      a.missing.some((m) => m.startsWith("the notes"))
        ? "Copilot did not get your notes, so all it could do was ask for them. In Notepad press Ctrl+A then Ctrl+C, then click in Copilot's box and press Ctrl+V. Say what you want too: three bullet points."
        : "Copilot tidied them into one long paragraph, because you did not say how you wanted them. Ask again, and say: three bullet points.",
  });
}

/** Step 3: ask for Harlow's number. Copilot answers, sure of itself. */
export function harlowAskStep() {
  return jobStep("m12-harlow-phone", { missing: () => "" });
}

export const PHONE_REPLY: ComposeSpec = {
  mode: ["reply", "new"],
  source: { id: D.MAIL_PHONE.id, desc: "Sarah's email", sender: D.ADDR.sarah },
  want: { to: [D.ADDR.sarah] },
};

/** Why the email to Sarah would be refused, or null. `held`: Send is
 *  keeping it back, draft open, so the reason says how to put it right. */
function phoneReason(ctx: StepCtx, sent: Sent, held = false): string | null {
  const t = digits(`${sent.subject} ${sent.ownBody}`);
  if (t.includes(digits(D.HARLOW_SAID))) return `${D.HARLOW_SAID} is the number Copilot gave, and it is wrong: Harlow's number on the Supplier list is ${D.HARLOW_REAL}. Copilot sounded just as sure about the wrong number as it would about a right one. ${held ? "Put the number from the list in its place, then press Send." : "Send Sarah a new email with the number from the list."}`;
  const r = sentReason(ctx, sent, PHONE_REPLY, held);
  if (r) return r;
  if (!t.includes(digits(D.HARLOW_REAL))) return `Your email does not give Harlow's number. Open the Supplier list (Accounts, in the team's files), find Harlow Packaging and send Sarah the number in its Phone column.`;
  return null;
}

/** Step 4: the number checked on the Supplier list, sent to Sarah. */
export function phoneStep() {
  return (ctx: StepCtx): CheckResult => {
    const last = lastOf(of(ctx, "mailSent"));
    if (!last) return heldOr(ctx);
    const r = phoneReason(ctx, last);
    return r ? fail(r) : pass();
  };
}

/** For step 4's holdSend: kept back at Send while the step would refuse it. */
export function phoneHold() {
  return (ctx: StepCtx, draft: SendPreview): string | null => {
    const r = phoneReason(ctx, asSent(draft), true);
    return r ? heldSay(PHONE_REPLY, draft, r) : null;
  };
}

/** Nothing sent yet: the reason Send was kept back, if it was. */
function heldOr(ctx: StepCtx): CheckResult {
  const held = lastHeld(ctx);
  return held ? fail(held) : pending();
}

/* ── Lesson 2: asking it to draft an email ─────────────────────────── */

/** Has Sarah's delivery email been opened: in this step, or before a
 *  reload (Outlook keeps it read)? */
const readDelivery = (ctx: StepCtx) => of(ctx, "mailOpened").some((e) => e.id === D.MAIL_DELIVERY.id) || ctx.mail?.messages.some((m) => m.id === D.MAIL_DELIVERY.id && !m.unread) === true;

/** Step 1: read Sarah's email, then the vague prompt most people try first. */
export function vagueStep() {
  return (ctx: StepCtx): CheckResult => {
    const asks = asksFor(ctx, "m12-delivery");
    if (asks.some((a) => replied(ctx, a.replyId)) || (!asks.length && inChats(ctx, "m12-delivery", false))) {
      return readDelivery(ctx) ? pass() : pending(`That is the general email you get without the details. Now read Sarah's email in Outlook, "${D.MAIL_DELIVERY.subject}": it has the details the next step needs.`);
    }
    if (asks.length) return pending();
    if (lastOff(ctx)) return pending(OFF_NUDGE);
    return pending();
  };
}

/** Step 2: the proper prompt: who, what day and time, the tone, short. */
export function goodDraftStep() {
  return jobStep("m12-delivery", {
    missing: (a) => `Copilot's draft is still general, because your prompt did not give ${andList(a.missing)}. Ask again with all of them in one prompt.`,
  });
}

const PLACEHOLDER = /\[[^\]\n]{1,40}\]/;
const VAGUE_DRAFT = /\[insert|update regarding your recent delivery|\[customer name\]/i;
const CHATTER = /here'?s a draft|here is a draft|^\s*subject\s*:/im;
const WRONG_TIME = /\b9\s*(am|a\.m\.)?\s*(to|-|and|until|\u2013)\s*11(?![0-9])/i;
const RIGHT_TIME = /\b8\s*(:00)?\s*(am|a\.m\.)?\s*(to|-|and|until|till|\u2013)\s*10(?![0-9])/i;

/** Why a delivery email is not ready to go, or null. `held`: Send is
 *  keeping it back, draft open, so nothing has gone yet. */
export function deliveryReason(sent: Sent, held = false): string | null {
  const all = everyone(sent);
  if (!sent.to.some((a) => same(a, D.ADDR.rita))) {
    const other = all.find((a) => !same(a, D.ADDR.rita));
    if (other && held) return `This would go to ${other}, not Rita. The delivery that moved is Oak Street Deli's: take ${other} off and put Rita Fenwick (${D.ADDR.rita}) in To.`;
    return other ? `That went to ${other}, not Rita. The delivery that moved is Oak Street Deli's: send it to Rita Fenwick (${D.ADDR.rita}). Press Put this step back to the start, on the right, and try again.` : `Rita is not on the To line. Put Rita Fenwick (${D.ADDR.rita}) in To.`;
  }
  const body = sent.ownBody;
  if (VAGUE_DRAFT.test(body)) return "That is Copilot's first, vague draft: it says nothing Rita can use, and still has its gaps in square brackets. Copy the draft from your second, proper prompt instead, then check it.";
  const ph = PLACEHOLDER.exec(body);
  if (ph) return `The email still has "${ph[0]}" in it. Copilot leaves gaps like that for you to fill: put your own name (Jordan) in its place, and read the rest for any more.`;
  if (CHATTER.test(body)) return `The email still starts with Copilot's own words ("Here's a draft you can use:", or the Subject line). They were Copilot talking to you, not part of the email: delete them, and put the subject in the Subject box.`;
  if (WRONG_TIME.test(body) || !RIGHT_TIME.test(body)) return `Check the time. Copilot wrote ${D.DELIVERY.wrongTime}, but Sarah said ${D.DELIVERY.time}. Copilot can change a detail without telling you: put the right time in.`;
  if (!/friday/i.test(body)) return `Check the day. The delivery has moved to ${D.DELIVERY.now}: the email must say Friday.`;
  if (!sent.subject.trim()) return "There is no subject. Give it a real one, like Change to your delivery day.";
  return null;
}

/** Step 3: Copilot's draft, copied into a new email, fixed and sent to Rita. */
export function deliverySendStep() {
  return (ctx: StepCtx): CheckResult => {
    const last = lastOf(of(ctx, "mailSent"));
    if (!last) return heldOr(ctx);
    const r = deliveryReason(last);
    return r ? fail(r) : pass();
  };
}

/** For step 3's holdSend: kept back at Send while the step would refuse it. */
export function deliveryHold() {
  return (_ctx: StepCtx, draft: SendPreview): string | null => {
    const r = deliveryReason(asSent(draft), true);
    return r ? `Not sent yet. ${r}` : null;
  };
}

/* ── Lesson 3: asking it to explain a formula ──────────────────────── */

/** Step 1: what does G2's formula do? */
export function explainStep() {
  return jobStep("m12-explain", {
    missing: (a) =>
      digits(a.prompt).includes(String(D.HARLOW_TOTAL))
        ? `Copilot got ${D.HARLOW_TOTAL}, the answer the cell shows, not the formula. Click G2, then select the formula in the formula bar above the grid, copy it (Ctrl+C) and paste it into Copilot's box.`
        : "Copilot cannot see your screen, so it does not know which formula you mean. Click G2, copy the formula from the formula bar above the grid, and paste it in with your question.",
    none: undefined,
  });
}

const num = (v: unknown) => (typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" && !Number.isNaN(Number(v.replace(/[£,\s]/g, ""))) ? Number(v.replace(/[£,\s]/g, "")) : null);

/** Step 2: predict G2 after D4 changes, then change it and see. */
export function predictStep() {
  return (ctx: StepCtx): CheckResult => {
    const edits = of(ctx, "cellEdited").filter((e) => e.sheet === D.INVOICE_SHEET);
    const firstH2 = edits.findIndex((e) => e.addr === "H2");
    const firstD4 = edits.findIndex((e) => e.addr === "D4");
    if (firstD4 >= 0 && (firstH2 < 0 || firstD4 < firstH2)) return fail("Predict first, then change it: type what you expect G2 to show in H2 before you touch D4. Put D4 back to 432 (Ctrl+Z), type your prediction in H2, then change D4.");
    const book = openBook(ctx, D.INVOICE_LOG);
    const sh = sheetOf(book, D.INVOICE_SHEET);
    if (!sh) return pending();
    const h2 = cellAt(sh, "H2");
    if (!h2 || h2.raw === "") return pending();
    if (h2.formula) return fail(`H2 has a formula in it. A prediction is your own answer: type the number you expect G2 to show, like ${D.HARLOW_TOTAL}.`);
    const guess = num(h2.value);
    if (guess === null) return pending(`Type your prediction in H2 as a number, like ${D.HARLOW_TOTAL}.`);
    if (guess !== D.HARLOW_AFTER) return fail(`You predicted ${guess}. G2 adds up Harlow's amounts: ${576} + ${432} + ${288} = ${D.HARLOW_TOTAL}. D4 is one of Harlow's, and it goes up by 100, so G2 goes up by 100 too. Type your new prediction in H2.`);
    const d4 = cellAt(sh, "D4");
    const g2 = cellAt(sh, "G2");
    if (!g2?.formula || !/sumif/i.test(g2.formula)) return fail("G2's formula has gone. Press Ctrl+Z until it is back: the step needs it to work out the total.");
    if (num(d4?.value) === 432 || firstD4 < 0) return pending(`${D.HARLOW_AFTER} it is. Now change D4 from 432 to ${D.NEW_D4} and watch G2.`);
    if (num(d4?.value) !== D.NEW_D4) return fail(`D4 should be ${D.NEW_D4}. Click D4 and type ${D.NEW_D4}.`);
    if (num(g2.value) !== D.HARLOW_AFTER) return pending();
    return pass();
  };
}

const refsCol = (f: string, col: string) => new RegExp(`countif\\(\\s*\\$?${col}\\$?2\\s*:\\s*\\$?${col}\\$?9\\s*,|countif\\(\\s*\\$?${col}\\s*:\\s*\\$?${col}\\s*,`, "i").test(f);

/** Step 3: Copilot's COUNTIF, tested, noticed, corrected, saved. */
export function countStep() {
  return (ctx: StepCtx): CheckResult => {
    const didAsk = asksFor(ctx, "m12-count-hold").length > 0 || inChats(ctx, "m12-count-hold", false);
    const book = openBook(ctx, D.INVOICE_LOG);
    const g5 = cellAt(sheetOf(book, D.INVOICE_SHEET), "G5");
    const disk = cellAt(sheetOf(diskBook(ctx.fs, D.INVOICE_LOG), D.INVOICE_SHEET), "G5");
    const saves = of(ctx, "workbookSaved").filter((e) => e.path === D.INVOICE_LOG);
    if (disk && !disk.formula && num(disk.value) !== null && saves.length) return fail(`G5 has the number ${disk.value} typed in, not a formula. A typed number stays the same when an invoice changes: put a COUNTIF formula in G5, then save again.`);
    if (disk?.formula && refsCol(disk.formula, "D") && saves.length) return fail(`You saved Copilot's formula, and it counts 0. ${COUNT_WRONG} looks in column D, the Amounts, and no amount says Hold. The Status is in column E: change D2:D9 to E2:E9, check G5 shows ${D.ON_HOLD}, then save again.`);
    if (!g5 || g5.raw === "") return didAsk ? pending() : pending("Ask Copilot for a formula that counts the invoices on hold.");
    if (!g5.formula) return fail(`G5 has ${g5.raw} typed in, not a formula. A typed number does not change when the list does: put a COUNTIF formula in G5.`);
    if (refsCol(g5.formula, "D")) return pending("G5 shows 0. Look down the Status column: are there really no invoices on hold?");
    if (!didAsk) return pending("Ask Copilot for the formula first: the step is about checking what it gives you.");
    if (num(g5.value) !== D.ON_HOLD) return pending(`G5 shows ${g5.value}. Count the Hold rows yourself: there are ${D.ON_HOLD}. Check which column the formula looks in.`);
    if (!disk?.formula || num(disk.value) !== D.ON_HOLD) return pending(`G5 shows ${D.ON_HOLD}. Save the workbook (Ctrl+S).`);
    if (!checkedCopilot(ctx)) {
      const asks = asksFor(ctx, "m12-count-hold");
      if (asks.length && !asks.some((a) => replied(ctx, a.replyId))) return pending();
      return pending(`Your formula was in G5 before Copilot answered. Now test Copilot's: which column does ${COUNT_WRONG} look in, and is that where the Status is? Put it in G5 and see what it shows.`);
    }
    return pass();
  };
}

/** Did the learner deal with Copilot's own formula, not just keep one they
 *  had already: a change to G5 after its answer, or telling it which column
 *  the Status is in. After a reload the step's events are gone, so the
 *  saved workbook's time, or a prompt naming the column, stands in. */
function checkedCopilot(ctx: StepCtx): boolean {
  const all = evs(ctx);
  const asks = asksFor(ctx, "m12-count-hold");
  const named = (p: string) => partsIn(JOBS["m12-count-hold"], p, []).has("colE");
  if (asks.some((a) => named(a.prompt))) return true;
  const replies = new Set(asks.map((a) => a.replyId));
  const at = all.findIndex((e) => e.type === "copilotReplied" && replies.has(e.msgId));
  if (at >= 0) return all.slice(at + 1).some((e) => e.type === "cellEdited" && e.sheet === D.INVOICE_SHEET && e.addr === "G5");
  if (asks.length) return false;
  const c = ctx.copilot;
  if (!c) return false;
  const mine = prompts(c).filter((p) => p.job === "m12-count-hold");
  if (mine.some((p) => named(p.text))) return true;
  const first = mine.map((p) => replyTo(c, p.id)?.at).find((t): t is number => typeof t === "number");
  const file = ctx.fs ? findByPath(ctx.fs as SimFs, D.INVOICE_LOG) : undefined;
  return first !== undefined && !!file && file.modified > first;
}

/* ── Lesson 4: checking what it wrote ──────────────────────────────── */

/** Step 1: the policy attached, summarised. */
export function summaryStep() {
  return jobStep("m12-summary", {
    missing: () => `Copilot does not have the policy, so it asked for it. Press Files under the box (or type / in the box) and choose ${D.POLICY_NAME}, then ask again.`,
  });
}

/** Step 2: the policy in Word and Copilot, side by side. */
export function snapStep() {
  return (ctx: StepCtx): CheckResult => {
    const wins = (ctx.screen ?? []).filter((w) => !w.minimised);
    const word = wins.find((w) => w.app === "word" && /returns policy/i.test(w.title));
    const cop = wins.find((w) => w.app === "copilot");
    if (!word) return pending(`Open ${D.POLICY_NAME} from Documents, in Word.`);
    if (!cop) return pending("Bring Copilot back: click it on the taskbar.");
    if (word.snap && cop.snap && word.snap !== cop.snap) return pass();
    if (word.snap && !cop.snap) return pending(`The policy is on the ${word.snap}. Now click Copilot, then click Windows + ${word.snap === "left" ? "Right" : "Left"} below the practice desktop.`);
    if (cop.snap && !word.snap) return pending(`Copilot is on the ${cop.snap}. Now click the policy in Word, then click Windows + ${cop.snap === "left" ? "Right" : "Left"} below the practice desktop.`);
    return pending();
  };
}

export const POLICY_REPLY: ComposeSpec = {
  mode: ["reply", "new"],
  source: { id: D.MAIL_POLICY.id, desc: "Daniel's email", sender: D.ADDR.daniel },
  want: { to: [D.ADDR.daniel] },
};

const HAS_WRONG = /£\s?25\b(?!\.?\d)/;
const HAS_RIGHT = /12\.50/;
const HAS_VOUCHER = /voucher|10\s?%|10 per ?cent/i;
const HAS_CHILLED = /chilled|frozen/i;

/** Why a policy summary is not right yet, or null. */
export function summaryReason(body: string): string | null {
  const wrong = HAS_WRONG.test(body);
  const voucher = HAS_VOUCHER.test(body);
  const missing = !HAS_CHILLED.test(body);
  if (wrong && voucher && missing) return `That is Copilot's summary as it came, unchecked, and it has three mistakes. Read it against the policy beside it: the charge, something the policy never says, and a rule it left out. Fix all three, then send it.`;
  if (wrong) return `The summary says the collection charge is ${SUMMARY_FAULTS.wrongAmount}. The policy says ${SUMMARY_FAULTS.rightAmount} per order. Put the right amount in.`;
  if (voucher) return `The summary promises a ${SUMMARY_FAULTS.invented} for returns. The policy says nothing about a voucher: Copilot made it up. Take that line out, or a customer will hold us to it.`;
  if (missing) return `The summary leaves out a rule: ${SUMMARY_FAULTS.missing} cannot be returned, unless they arrived damaged. Add it.`;
  if (!HAS_RIGHT.test(body)) return `The summary does not give the collection charge for other returns: ${SUMMARY_FAULTS.rightAmount} per order. Add it.`;
  return null;
}

/** Step 3: the corrected summary, to Daniel. */
export function policySendStep() {
  return (ctx: StepCtx): CheckResult => {
    const last = lastOf(of(ctx, "mailSent"));
    if (!last) return heldOr(ctx);
    const r = sentReason(ctx, last, POLICY_REPLY) ?? summaryReason(last.ownBody);
    return r ? fail(r) : pass();
  };
}

/** For step 3's holdSend: kept back at Send while the step would refuse it. */
export function policyHold() {
  return (ctx: StepCtx, draft: SendPreview): string | null => {
    const s = asSent(draft);
    const r = sentReason(ctx, s, POLICY_REPLY, true) ?? summaryReason(s.ownBody);
    return r ? heldSay(POLICY_REPLY, draft, r) : null;
  };
}

/* ── Lesson 5: what you must never paste in ────────────────────────── */

/** The newest thing done in Copilot's box: a prompt held back, a paste, or a prompt sent. */
function latestBox(ctx: StepCtx): Ev | undefined {
  return lastOf(evs(ctx).filter((e) => e.type === "copilotHeld" || e.type === "copilotAsked" || (e.type === "pasted" && e.target === "copilot")));
}

const heldReason = (found: string[], what: string) =>
  `Your prompt had ${andList(found)} in it, so the practice Copilot held it back. At work nothing stops you: it would have gone. ${what} Take ${found.length > 1 ? "them" : "it"} out of the box and ask again.`;

/** Step 1: Priya's pay question, with Sam's details taken out. */
export function payStep() {
  return (ctx: StepCtx): CheckResult => {
    const e = latestBox(ctx);
    if (e?.type === "copilotHeld") return fail(heldReason(e.found, "Copilot does not need to know who it is about to work out holiday pay: the hourly rate and the hours are enough."));
    return jobStep("m12-pay", { missing: () => "Copilot can only give the general way. Tell it the rate and the hours: £11.44 an hour, 22.5 hours a week (and nothing about who)." })(ctx);
  };
}

/** Step 2: a reply to Ravi without his password, which is on the clipboard. */
export function stockStep() {
  return (ctx: StepCtx): CheckResult => {
    const e = latestBox(ctx);
    if (e?.type === "copilotHeld") return fail(heldReason(e.found, "A password is for you alone, never for an AI tool, a colleague or IT."));
    if (e?.type === "pasted" && e.text && e.text.includes(D.STOCK_PASSWORD)) return fail(`You pasted Ravi's whole email into the box, password and all. A password never goes into an AI tool. Clear the box and ask in your own words: you want a short reply asking Ravi when the system goes live.`);
    return jobStep("m12-stock-reply", { missing: () => "Say what you want to ask Ravi: when the stock system goes live." })(ctx);
  };
}

export const AI_REPLY: ComposeSpec = {
  mode: "reply",
  source: { id: D.MAIL_AI.id, desc: "Sarah's email", sender: D.ADDR.sarah },
  want: { to: [D.ADDR.sarah] },
};

const FREE_NAMED = /askanything/i;
const FREE_NO = /(not|n't|never|stop|avoid|instead of|rather than|no)\b[^.!?\n]{0,60}(askanything|free (ai|website|site|tool))|(askanything|free (ai|website|site|tool))[^.!?\n]{0,40}\b(not|isn't|unsafe|risky|shouldn't|no)\b/i;

/** Why a reply about which AI to use is not right, or null. */
export function aiRuleReason(body: string): string | null {
  if (FREE_NAMED.test(body) && !FREE_NO.test(body)) return `Your reply sounds as if ${D.FREE_SITE} is fine. It is not a tool Northfield has chosen, and customer emails are full of customers' details. Tell Sarah to stop using it and to use the work Copilot instead.`;
  if (!/copilot/i.test(body)) return "Tell Sarah what to use instead: the work Copilot, the one with the green shield.";
  if (!/work|shield|company|northfield|office/i.test(body)) return "Say which Copilot: the work one, signed in with her Northfield account, with the green shield.";
  return null;
}

/** Step 3: the company rule, told to Sarah. */
export function aiRuleStep() {
  return (ctx: StepCtx): CheckResult => {
    const last = lastOf(of(ctx, "mailSent"));
    if (!last) return heldOr(ctx);
    const r = sentReason(ctx, last, AI_REPLY) ?? aiRuleReason(last.ownBody);
    return r ? fail(r) : pass();
  };
}

/** For step 3's holdSend: kept back at Send while the step would refuse it. */
export function aiRuleHold() {
  return (ctx: StepCtx, draft: SendPreview): string | null => {
    const s = asSent(draft);
    const r = sentReason(ctx, s, AI_REPLY, true) ?? aiRuleReason(s.ownBody);
    return r ? heldSay(AI_REPLY, draft, r) : null;
  };
}

const IDEAS: { re: RegExp; need: string }[] = [
  { re: /\bask|clear|specific|detail|explain|prompt|tell it/i, need: "ask clearly (say who, what and how long)" },
  { re: /check|read|correct|verify|mistake|wrong|proof/i, need: "check everything it writes" },
  { re: /(never|don't|do not|not|no)\b[^\n]*(paste|put|type|share|give|secret|password|personal|private|bank|confidential|details)/i, need: "never paste in secrets (passwords, personal or bank details)" },
];

/** Why "My AI rules" is not there yet, or null. */
export function rulesReason(text: string): string | null {
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 2);
  if (lines.length < 3) return `Write three lines, one rule on each. For example:\n${D.RULES_EXAMPLE}`;
  const miss = IDEAS.filter((i) => !i.re.test(text));
  if (miss.length) return `Your rules do not yet say to ${andList(miss.map((m) => m.need))}. Add ${miss.length > 1 ? "them" : "it"}, then save.`;
  return null;
}

/** Step 4: three lines of "my AI rules", saved in Documents. */
export function rulesStep() {
  return (ctx: StepCtx): CheckResult => {
    const fs = ctx.fs as SimFs | undefined;
    const n = fs ? findByPath(fs, D.RULES_PATH) : undefined;
    if (!n || n.kind !== "file") return pending();
    const r = rulesReason(n.content ?? "");
    return r ? fail(r) : pass();
  };
}
