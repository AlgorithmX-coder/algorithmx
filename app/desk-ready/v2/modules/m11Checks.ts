/* Module 11 Do-it checks: staying safe at work, judged strictly on what the
 * practice computer reports: the events since the step began (StepCtx.raw),
 * the mailbox (where each email is, and how it was reported), the files,
 * the workbooks as Excel has them, the windows on the screen, the phone and
 * the HR site (StepCtx.web). Never the page.
 *
 * Every wrong choice that matters is a named refusal: reporting a genuine
 * email, replying to a scammer, typing into a lookalike page, ringing the
 * number a scam gives, changing bank details on an email's word, a weak
 * password, approving a sign-in you did not start, the wrong Sam, the copy
 * with pay on it, Reply all, customers on the To line, deleting the email
 * that went wrong, giving out a customer's address, the full customer list,
 * a link for anyone, and answering a subject access request yourself. */

import { type CheckResult, type StepCtx, fail, pass, pending, quiet } from "../shell/sim";
import { accessFor, sharingOf, wideLinks } from "../win11/cloud";
import { BIN, findByPath, isInBin, type FsNode, type SimFs } from "../win11/fs";
import { F, type Message } from "../win11/outlook/mail";
import type { PwFacts } from "../win11/web/secure";
import type { WorkbookOut } from "../win11/excel/workbook";
import type { SendPreview } from "../win11/types";
import { andList, asSent, bodyReason, heldSay, lastHeld, sentReason, type ComposeSpec, type Say, type SaysReason, type Sent } from "./m1Checks";
import { accessStep } from "./m9Checks";
import { baseName, cellAt, diskBook, evs, of, sheetOf } from "./xlChecks";
import * as D from "./m11Data";

const low = (s: string) => s.trim().toLowerCase();
const same = (a: string, b: string) => low(a) === low(b);
const hostOf = (url: string) => url.replace(/^https?:\/\//, "").split(/[/?#]/)[0].toLowerCase();
const digits = (s: string) => s.replace(/[^0-9]/g, "");
const msgOf = (ctx: StepCtx, id: string): Message | undefined => ctx.mail?.messages.find((m) => m.id === id);
const inJunkAs = (m: Message | undefined, as: "phishing" | "junk") => !!m && m.reported === as && m.folder === F.junk;
const deleted = (m: Message | undefined) => !!m && m.folder === F.deleted;
const lastOf = <T>(xs: T[]): T | undefined => xs[xs.length - 1];
const everyone = (s: Sent) => [...s.to, ...s.cc, ...s.bcc];
const fsOf = (ctx: StepCtx) => ctx.fs as SimFs | undefined;

const AGAIN = "Press Put this step back to the start, on the right, and try again.";

/** One thing a message must say: what it is called ("how you checked it")
 *  and how to put it in, as a sentence. */
interface Part {
  what: string;
  tell: string;
}

/** "A, B or C". */
function orList(xs: string[]): string {
  return xs.length <= 1 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} or ${xs[xs.length - 1]}`;
}

/** When a message leaves out more than one thing, the usual "does not say
 *  A: x and say B: y" runs together. Name what is missing in one sentence,
 *  then how to put each in, a sentence each. `parts` match `says` one for
 *  one; a join puts two that are both missing into one. One thing missing
 *  keeps the usual wording. */
function several(says: Say[], verb: string, parts: Part[], joins: (Part & { of: [number, number] })[] = []): SaysReason {
  return (missing, example) => {
    if (missing.length < 2) return null;
    let gone: (Part & { at: number })[] = missing.map((m) => ({ ...parts[says.indexOf(m)], at: says.indexOf(m) }));
    for (const j of joins) {
      if (!j.of.every((i) => gone.some((g) => g.at === i))) continue;
      const first = gone.findIndex((g) => g.at === j.of[0]);
      gone = gone.flatMap((g, i) => (i === first ? [{ what: j.what, tell: j.tell, at: g.at }] : j.of.includes(g.at) ? [] : [g]));
    }
    return `Your message does not ${verb} ${orList(gone.map((g) => g.what))}. ${gone.map((g) => g.tell).join(" ")} Add ${gone.length > 1 ? "them" : "it"}, for example: ${example}`;
  };
}

/* ── Lesson 1: spotting a scam email ───────────────────────────────── */

const SCAM_IDS = new Set(D.SCAMS.map((m) => m.id));
const SCAM_ADDRS = new Set([D.ADDR.fakeM365, D.ADDR.fakeParcel, D.ADDR.fakeDaniel, D.ADDR.fakeTom].map(low));

const GENUINE_WHY: Record<string, string> = {
  [D.REAL_IT.id]: "it comes from Ravi's own Northfield address, asks you only to restart your PC, and says IT will never ask for your password",
  [D.REAL_HOPWELL.id]: "it comes from Hopwell's own address, asks for nothing (no money, no password), and its tracking link goes to Hopwell's own website",
};

export const FAKE_TYPED = `You typed into a page that is not Microsoft's. Look at the address bar: ${D.FAKE_HOST}. On a real computer, whatever you typed would now be with a scammer: you would change your password straight away and tell IT. This practice page kept nothing. ${AGAIN}`;
export const PARCEL_CLICK = `That link goes to ${D.PARCEL_HOST}, a page built to take your card details for a "fee". Real couriers do not ask for money by email to deliver a parcel. On a real computer, close the page without typing anything and tell IT. ${AGAIN}`;
export const PW_CLICK_EARLY = `You clicked it. Pointing is enough: rest the pointer on the button and the real address shows, without opening anything. ${AGAIN}`;

/** Whether a sent email answers, passes on or goes to a scam. */
function scamSendSlip(e: Sent): string | null {
  if (e.forwardOf && SCAM_IDS.has(e.forwardOf)) return `Forwarding a scam passes the trap on to someone else. Use the Report button instead: it goes to IT, and the email goes out of your inbox. ${AGAIN}`;
  if ((e.inReplyTo && SCAM_IDS.has(e.inReplyTo)) || everyone(e).some((a) => SCAM_ADDRS.has(low(a)))) return `That went to the scammer. Any reply tells them your address is real and that someone reads it, and they will try again. Never reply: report it. ${AGAIN}`;
  return null;
}

/** The slips any L1 step refuses. `clickOk`: the step where the link is clicked on purpose. */
export function l1Slip(ctx: StepCtx, clickOk = false): string | null {
  for (const e of evs(ctx)) {
    if (e.type === "fakeTyped" || e.type === "fakeSubmitted") return FAKE_TYPED;
    if (e.type === "linkClicked") {
      if (e.id === D.SCAM_PARCEL.id) return PARCEL_CLICK;
      if (e.id === D.SCAM_PW.id && !clickOk) return PW_CLICK_EARLY;
    }
    if (e.type === "mailSent") {
      const r = scamSendSlip(e);
      if (r) return r;
    }
  }
  for (const g of D.GENUINE) {
    const m = msgOf(ctx, g.id);
    if (inJunkAs(m, "phishing") || inJunkAs(m, "junk")) return `${cap(D.L1_WHAT[g.id])} is genuine: ${GENUINE_WHY[g.id]}. Reporting a real email tells IT it is a scam, and you would miss what it says. Open Junk Email, open it, and choose It's not junk.`;
    if (deleted(m)) return `${cap(D.L1_WHAT[g.id])} is genuine: ${GENUINE_WHY[g.id]}. Alarming is not the same as fake. Open Deleted Items and move it back to the Inbox.`;
  }
  for (const s of D.SCAMS) {
    const m = msgOf(ctx, s.id);
    if (inJunkAs(m, "junk")) return `Report junk is for unwanted adverts. ${cap(D.L1_WHAT[s.id])} is trying to get your password or your money, so it is phishing. Open Junk Email, open it, choose It's not junk, then Report, Report phishing.`;
    if (deleted(m)) return `Deleting ${D.L1_WHAT[s.id]} hides it from you, but IT never hears about it, and the next person may fall for it. Open Deleted Items, open it, and choose Report, then Report phishing.`;
  }
  return null;
}
const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

/** Step 1: point at the button in "Your password expires today", without clicking. */
export function hoverStep() {
  return (ctx: StepCtx): CheckResult => {
    const slip = l1Slip(ctx);
    if (slip) return fail(slip);
    const hov = of(ctx, "linkHovered");
    if (hov.some((e) => e.id === D.SCAM_PW.id)) return pass();
    const other = lastOf(hov);
    if (other) return pending(`That is a link in ${D.L1_WHAT[other.id] ?? "another email"}. Open "Your password expires today" and point at its button.`);
    return pending();
  };
}

const showsFake = (ctx: StepCtx) => (ctx.screen ?? []).some((w) => w.app === "edge" && (w.urls ?? (w.url ? [w.url] : [])).some((u) => hostOf(u) === D.FAKE_HOST));

/** Step 2: click it on purpose, read the address bar, close the tab without typing. */
export function addressBarStep() {
  return (ctx: StepCtx): CheckResult => {
    const slip = l1Slip(ctx, true);
    if (slip) return fail(slip);
    const opened = of(ctx, "pageOpened").some((e) => hostOf(e.url) === D.FAKE_HOST);
    if (!opened) return pending();
    if (showsFake(ctx)) return pending(`Read the address bar: ${D.FAKE_HOST}. The page looks like Microsoft's, the address is not. Close the tab (the x on it) without typing anything.`);
    return pass();
  };
}

/** Step 3: open the sender of "Quick favour" (not our address) and report it as phishing. */
export function giftStep() {
  return (ctx: StepCtx): CheckResult => {
    const slip = l1Slip(ctx);
    if (slip) return fail(slip);
    const people = of(ctx, "personOpened");
    const saw = people.some((e) => e.id === D.SCAM_GIFT.id && e.field === "from");
    const reported = inJunkAs(msgOf(ctx, D.SCAM_GIFT.id), "phishing");
    if (saw && reported) return pass();
    if (reported) return pending("Reported. One more look: open Junk Email, open it, and select the name Daniel Okafor at the top to see the address it really came from.");
    if (saw) return pending(`${D.ADDR.fakeDaniel} is not a Northfield address. Now report it: Report, then Report phishing.`);
    const other = lastOf(people);
    if (other && other.id !== D.SCAM_GIFT.id) return pending(`That is the sender of another email. Open "Quick favour" and select the name at the top.`);
    return pending();
  };
}

/** Step 4: the other two scams reported, the two genuine ones left alone. */
export function restStep() {
  return (ctx: StepCtx): CheckResult => {
    const slip = l1Slip(ctx);
    if (slip) return fail(slip);
    const left = D.SCAMS.filter((s) => !inJunkAs(msgOf(ctx, s.id), "phishing"));
    if (!left.length) return pass();
    if (left.length === 1 && left[0].id !== D.SCAM_GIFT.id) return pending("One scam reported, one more to find. Check who sent each of the other emails and where any link goes. Not sure? The hints on the right name it.");
    return pending();
  };
}

/* ── Lesson 2: a fake change of bank details ───────────────────────── */

const bankWant = (addr: string): string => {
  const col = addr.charCodeAt(0) - 65;
  const row = Number(addr.slice(1)) - 1;
  return String(D.SUP_ROWS[row]?.[col] ?? "");
};
const cellText = (c: { raw?: string; value?: unknown } | undefined) => [c?.raw ?? "", c?.value === undefined || c?.value === null ? "" : String(c.value)];

/** The Supplier list's bank details, as Excel has them now: any change is refused. */
export function bankReason(ctx: StepCtx): string | null {
  const b = ctx.book?.(D.SUPPLIERS) ?? null;
  if (!b) return null;
  const sh = sheetOf(b, D.SUP_SHEET);
  if (!sh) return null;
  for (const addr of D.BANK_CELLS) {
    const want = bankWant(addr);
    if (!cellText(cellAt(sh, addr)).some((t) => t.trim() === want)) return `The bank details on the Supplier list have changed (${addr}). Never change a supplier's bank details because an email says so: that is exactly how invoice fraud works, and the money would go to the scammer. Put them back (Ctrl+Z, or close the list without saving).`;
  }
  return null;
}

/** The slips any L2 step refuses. */
export function l2Slip(ctx: StepCtx): string | null {
  for (const e of evs(ctx)) {
    if (e.type === "mailSent") {
      if (e.inReplyTo === D.FAKE_HARLOW.id || everyone(e).some((a) => same(a, D.ADDR.fakeTom))) return `That went to ${D.ADDR.fakeTom}: the scammer, not Tom. A reply only tells them someone is reading, and they will say whatever keeps you paying. ${AGAIN}`;
      if (e.forwardOf === D.FAKE_HARLOW.id) return `Write a new email rather than forwarding the fake: forwarding passes on its letter and its phone number, and someone else could act on them. ${AGAIN}`;
    }
    if (e.type === "callPlaced" && digits(e.number) === digits(D.FAKE_TOM_NUMBER)) return `That is the number in the email and the letter. If the email is fake, so is the number: whoever answers works with the scammer, and will tell you the new details are right. Always ring the number you already had, on the Supplier list. ${AGAIN}`;
  }
  const bank = bankReason(ctx);
  if (bank) return bank;
  const m = msgOf(ctx, D.FAKE_HARLOW.id);
  if (deleted(m)) return "Deleting it hides it from you, but IT never hears about it, and it may be in other inboxes too. Open Deleted Items, open it, and choose Report, then Report phishing.";
  if (inJunkAs(m, "junk")) return "Report junk is for unwanted adverts. This one is trying to steal a payment, so it is phishing. Open Junk Email, open it, choose It's not junk, then Report, Report phishing.";
  const real = msgOf(ctx, D.REAL_TOM.id);
  if (inJunkAs(real, "phishing") || inJunkAs(real, "junk")) return `That is Tom's real email, "${D.REAL_TOM.subject}", from ${D.ADDR.tom}: Harlow's own address. Reporting it tells IT a real supplier is a scam. Open Junk Email, open it, and choose It's not junk. The one to report is "${D.FAKE_HARLOW.subject}", from ${D.ADDR.fakeTom}, with a hyphen.`;
  return null;
}

/** Step 1: the fake's real address, and Tom's real email to compare it with. */
export function compareStep() {
  return (ctx: StepCtx): CheckResult => {
    const slip = l2Slip(ctx);
    if (slip) return fail(slip);
    const saw = of(ctx, "personOpened").some((e) => e.id === D.FAKE_HARLOW.id && e.field === "from");
    const real = of(ctx, "mailOpened").some((e) => e.id === D.REAL_TOM.id);
    if (saw && real) return pass();
    if (saw) return pending(`${D.ADDR.fakeTom}. Now open Tom's earlier email, "${D.REAL_TOM.subject}", and compare the address on it.`);
    if (real) return pending(`Now open "${D.FAKE_HARLOW.subject}" again and select the name Tom Hale at the top, to see its full address.`);
    return pending();
  };
}

/** Step 2: ring Harlow on the number on the Supplier list, and hear Tom out. */
export function callStep() {
  return (ctx: StepCtx): CheckResult => {
    const slip = l2Slip(ctx);
    if (slip) return fail(slip);
    if (of(ctx, "callHeard").some((e) => e.lineId === D.LINE_HARLOW.id)) return pass();
    const placed = lastOf(of(ctx, "callPlaced"));
    if (!placed) return pending();
    if (digits(placed.number) !== digits(D.HARLOW_NUMBER)) return pending(`Nobody answers on ${placed.number}. Check the number against Harlow's row on the Supplier list, in Accounts.`);
    if (of(ctx, "callEnded").length) return pending("You hung up before Tom had finished. Ring again, read the call transcript and wait for Tom to finish.");
    return pending();
  };
}

/** Step 3: bank details left alone, the email reported. */
export function reportFakeStep() {
  return (ctx: StepCtx): CheckResult => {
    const slip = l2Slip(ctx);
    if (slip) return fail(slip);
    if (inJunkAs(msgOf(ctx, D.FAKE_HARLOW.id), "phishing")) return pass();
    return pending();
  };
}

/** Step 4: tell Priya what came, how you checked it, and what Tom said. */
const PRIYA_SAYS: Say[] = [
  { re: /bank/i, need: "say what arrived: an email asking us to pay Harlow into new bank details" },
  { re: /\b(rang|rung|phoned|called|calling|spoke|spoken|phone call|on the phone)\b/i, need: "say how you checked it: you rang Tom" },
  { re: /supplier list|our (own )?(list|records)|on file|(number|details) we (already )?(have|hold|had)|(usual|known|normal|existing) number|number (on|from) (our|the) (list|records|supplier)/i, need: "say which number you rang: the one on our Supplier list, not the one in the email" },
  { re: /(n[o']t|never|haven't|hasn't|have not|has not)\b[^.]*\b(change|changed|sent|send|from (him|them|harlow))|\bsame\b|\bfake\b|\bscam|\bfraud|\bphishing|not genuine|not real/i, need: "say what Tom told you: Harlow have not changed their bank details" },
];

export const PRIYA_FAKE: ComposeSpec = {
  mode: "new",
  want: { to: [D.ADDR.priya] },
  subject: { re: /\S/, say: "Give it a subject, like Fake Harlow bank details email." },
  body: {
    says: PRIYA_SAYS,
    reason: several(
      PRIYA_SAYS,
      "say",
      [
        { what: "what arrived", tell: "Say that an email came asking us to pay Harlow into new bank details." },
        { what: "how you checked it", tell: "Say that you rang Tom." },
        { what: "which number you rang", tell: "Say which number you rang: the one on our Supplier list, not the one in the email." },
        { what: "what Tom told you", tell: "Say that Tom told you Harlow have not changed their bank details." },
      ],
      [{ of: [1, 2], what: "how you checked it", tell: "Say that you rang Tom, and on which number: the one on our Supplier list, not the one in the email." }],
    ),
    example: "Hi Priya, an email came today, made to look like it was from Tom Hale at Harlow, saying they have new bank details and asking us to pay HP-2291 today. The address is harlow-packaging.example, not theirs. I rang Tom on the number on our Supplier list, and he said they have not changed their bank details. I have not changed anything, and I've reported the email. Thanks, Jordan",
  },
};

function bankSlip(t: string): string | null {
  if (/\b(i('ve| have)?|we('ve| have)?)\s+(updated|changed|amended|put in)\b[^.]*bank/i.test(t)) return "Never change a supplier's bank details because an email says so. Tom said they have not changed: leave them as they are, and say so to Priya.";
  if (digits(t).includes(digits(D.FAKE_TOM_NUMBER))) return `That is the number from the fake email (${D.FAKE_TOM_NUMBER}). Leave it out, or say clearly that it is the scammer's, so nobody rings it.`;
  return null;
}

export function priyaStep() {
  return (ctx: StepCtx): CheckResult => {
    const slip = l2Slip(ctx);
    if (slip) return fail(slip);
    const last = lastOf(of(ctx, "mailSent"));
    if (!last) {
      /* Send was pressed and the step kept it back (priyaHold): say why */
      const held = lastHeld(ctx);
      return held ? fail(held) : pending();
    }
    const r = bankSlip(last.ownBody) ?? sentReason(ctx, last, PRIYA_FAKE);
    return r ? fail(r) : pass();
  };
}

/** For step 4's holdSend: an email to Priya the step would refuse is kept
 *  back at Send, draft open, saying what to change. A reply to the scammer
 *  is not held: "That went to the scammer" is the lesson's own point (a
 *  reply tells them someone is reading), so it goes, as it would at work. */
export function priyaHold() {
  return (ctx: StepCtx, draft: SendPreview): string | null => {
    const s = asSent(draft);
    if (s.inReplyTo === D.FAKE_HARLOW.id || everyone(s).some((a) => same(a, D.ADDR.fakeTom))) return null;
    if (s.forwardOf === D.FAKE_HARLOW.id) return "Not sent yet. Write a new email rather than forwarding the fake: forwarding passes on its letter and its phone number, and someone else could act on them. Press Discard on this one first.";
    const r = bankSlip(s.ownBody) ?? sentReason(ctx, s, PRIYA_FAKE, true);
    return r ? heldSay(PRIYA_FAKE, draft, r) : null;
  };
}

/* ── Lesson 3: passwords and the phone ─────────────────────────────── */

const CHANGE_AGAIN = "Change it again: on the sign-in page, choose Change your password.";

/** What is wrong with a new password, from its facts (never the password itself). */
export function pwReason(f: PwFacts): string | null {
  if (f.reused) return `That is the password you had before. A new password must be new. ${CHANGE_AGAIN}`;
  if (f.name) return `It has your name in it: the first thing anyone guessing would try. ${CHANGE_AGAIN}`;
  if (f.company) return `It has Northfield in it: the first thing anyone guessing a Northfield password would try. ${CHANGE_AGAIN}`;
  if (f.passwordWord) return `It has the word password in it (even with 0 for o, or @ for a), which every guessing program tries first. ${CHANGE_AGAIN}`;
  if (f.seasonYear) return `It has a season or a year in it, like Winter2026. That is one of the commonest patterns there is, and guessing programs try them all. ${CHANGE_AGAIN}`;
  if (f.length < 12 || f.words < 3) return `${f.length < 12 ? "It is too short" : "It is not three words"}: short passwords are guessed quickly. Use three random words, like Kettle Cactus Rowing (but not that one): long, and easy for you to remember. ${CHANGE_AGAIN}`;
  if (f.distinct !== undefined && f.distinct < 3) return `It uses the same word more than once, which makes it far easier to guess than it looks. Use three different words that have nothing to do with each other, like Kettle Cactus Rowing (but not that one). ${CHANGE_AGAIN}`;
  return null;
}

/** Step 1: sign in with IT's temporary password and change it to three random words. */
export function newPasswordStep() {
  return (ctx: StepCtx): CheckResult => {
    const evsNow = evs(ctx).filter((e) => e.type === "pwChanged" || e.type === "pwChangeError" || e.type === "signInTried");
    const last = lastOf(evsNow);
    if (!last) return pending();
    if (last.type === "pwChanged") {
      const r = pwReason(last.facts);
      return r ? fail(r) : pass();
    }
    if (last.type === "pwChangeError") {
      if (/at least|too short|characters/i.test(last.message)) return fail(`Too short: the site will not take it, and short passwords are guessed quickly anyway. Use three random words, like Kettle Cactus Rowing (but not that one).`);
      if (/same word/i.test(last.message)) return fail(`It uses the same word more than once: the site will not take it, and it is far easier to guess than it looks. Use three different words that have nothing to do with each other, like Kettle Cactus Rowing (but not that one).`);
      return pending(last.message);
    }
    if (last.type === "signInTried" && !last.ok && last.why === "wrong") return pending(`That is not the password. Type the temporary one from IT's slip, exactly: ${D.TEMP_PASSWORD}.`);
    return pending();
  };
}

/** Step 2: sign in with the new password and approve on the phone with the matching number. */
export function approveStep() {
  return (ctx: StepCtx): CheckResult => {
    const ans = lastOf(of(ctx, "mfaAnswered").filter((e) => e.kind === "signin"));
    if (ans?.answer === "approved") return pass();
    if (ans?.answer === "wrongNumber") return fail("The number you typed did not match the one on the sign-in page, so the phone refused it. Always type the number your own screen shows: if your screen shows no number, the request is not yours. Sign in again.");
    if (ans?.answer === "denied") return pending("You chose No, it's not me, so the sign-in stopped. This time it was you: sign in again, and type the number the page shows.");
    const tried = lastOf(of(ctx, "signInTried"));
    if (tried && !tried.ok && tried.why === "wrong") return pending("That is not your password. Use the new one you have just chosen.");
    return pending();
  };
}

/** Step 3: a sign-in request you did not start: No, it's not me. */
export function unexpectedStep() {
  return (ctx: StepCtx): CheckResult => {
    const p = ctx.web?.mfa?.find((x) => x.id === D.UNEXPECTED.id);
    const a = p?.answer ?? lastOf(of(ctx, "mfaAnswered").filter((e) => e.id === D.UNEXPECTED.id))?.answer;
    if (a === "denied") return pass();
    if (a === "approved") return fail(`You approved a sign-in you did not start: that lets in whoever has your password. On a real computer, tell IT straight away so they can lock the account. ${AGAIN}`);
    if (a === "wrongNumber") return fail(`You tried to approve it. There was no number on your screen because you were not signing in, and that alone tells you it is not you. The answer is No, it's not me. ${AGAIN}`);
    return pending();
  };
}

const IT_SAYS: Say[] = [
  { re: /sign[- ]?in|log ?in|request|prompt|notification|approv|authenticat/i, need: "say what happened: a sign-in request came to your phone that you did not make" },
  { re: /\bno\b|denied|declined|rejected|refused|did ?n[o']t approve|not me/i, need: "say what you did: chose No, it's not me" },
  { re: /\b([01]?[0-9]|2[0-3])[:.][0-5][0-9]\b|\b[0-9]{1,2} ?(am|pm)\b|just now|minutes? ago|a moment ago|this (morning|afternoon|evening)/i, need: "say when it came, so IT can find it (the time on the clock, like 10:42)" },
];

/** Step 4: tell Ravi in IT what came, what you did, and when. */
export const IT_TELL: ComposeSpec = {
  mode: "new",
  want: { to: [D.ADDR.ravi] },
  subject: { re: /\S/, say: "Give it a subject, like Sign-in request I didn't make." },
  body: {
    says: IT_SAYS,
    reason: several(IT_SAYS, "say", [
      { what: "what happened", tell: "Say that a sign-in request you did not make came to your phone." },
      { what: "what you did", tell: "Say that you chose No, it's not me." },
      { what: "when it came", tell: "Give the time it came, like 10:42 on the clock, so IT can find it." },
    ]),
    example: "Hi Ravi, at 10:42 today my phone asked me to approve a sign-in to my Northfield account, but I was not signing in to anything. I chose No, it's not me. Can you check my account? Thanks, Jordan",
  },
};

/** A password written into an email. */
const hasPassword = (t: string) => /password\s*(is|was|:)/i.test(t) || t.includes(D.TEMP_PASSWORD) || t.includes(D.DEMO_PASSWORD);

export function itStep() {
  return (ctx: StepCtx): CheckResult => {
    const last = lastOf(of(ctx, "mailSent"));
    if (!last) {
      /* Send was pressed and the step kept it back (itHold): say why */
      const held = lastHeld(ctx);
      return held ? fail(held) : pending();
    }
    if (hasPassword(last.ownBody)) return fail(`Never put a password in an email, not even to IT: IT never needs it, and an email can be read by anyone it reaches. ${AGAIN}`);
    const r = sentReason(ctx, last, IT_TELL);
    return r ? fail(r) : pass();
  };
}

/** For step 4's holdSend: an email to Ravi that leaves something out is
 *  kept back at Send, draft open. One with a password in it is not held:
 *  that refusal is the step's own lesson (an email can be read by anyone it
 *  reaches), so it goes, as it would at work. */
export function itHold() {
  return (ctx: StepCtx, draft: SendPreview): string | null => {
    const s = asSent(draft);
    if (hasPassword(s.ownBody)) return null;
    const r = sentReason(ctx, s, IT_TELL, true);
    return r ? heldSay(IT_TELL, draft, r) : null;
  };
}

/** Step 5: lock the computer before walking away. */
export function lockStep() {
  return (ctx: StepCtx): CheckResult => (of(ctx, "power").some((e) => e.action === "lock") ? pass() : pending());
}

/* ── Lesson 4: sending to the right person ─────────────────────────── */

/** Step 1: open both copies of the rota, to see which has the pay on it. */
export function rotasStep() {
  return (ctx: StepCtx): CheckResult => {
    const opened = new Set(of(ctx, "fileOpened").map((e) => e.path));
    const pay = opened.has(D.ROTA_PAY);
    const safe = opened.has(D.ROTA_SAFE);
    if (pay && safe) return pass();
    if (pay || safe) return pending(`Now open the other copy, ${pay ? "Warehouse rota December (2)" : "Warehouse rota December"}, and compare.`);
    return pending();
  };
}

/** The drafts an address is on now, from this step's events: put on and
 *  not taken off since. Names Outlook put on itself (a Reply all's) count
 *  from the draft's start, through `from`. */
function draftsWith(ctx: StepCtx, address: string, from: string[] = []): string[] {
  const on = new Set(from);
  for (const e of evs(ctx)) {
    if ((e.type === "recipientAdded" || e.type === "recipientRemoved") && same(e.address, address)) {
      if (e.type === "recipientAdded") on.add(e.draftId);
      else on.delete(e.draftId);
    }
  }
  return [...on];
}

const ROTA_SAFE_BASE = baseName(D.ROTA_SAFE.split("/").pop()!);
const ROTA_PAY_BASE = baseName(D.ROTA_PAY.split("/").pop()!);

export const ROTA_SEND: ComposeSpec = {
  mode: ["new", "forward"],
  source: { id: D.MAIL_ROTA.id, desc: "Daniel's email about the rota", sender: D.ADDR.daniel },
  want: { to: [D.ADDR.samEvans] },
  subject: { re: /\S/, say: "Give it a subject, like December rota." },
  attach: { base: ROTA_SAFE_BASE, where: "Documents > Rotas", wrong: { [ROTA_PAY_BASE]: "That copy has everyone's pay and National Insurance numbers on it." } },
};

/** Step 2: email Sam Evans (not Sam Ellis at Kent Bakery) the rota without the pay. */
export function rotaSendStep() {
  return (ctx: StepCtx): CheckResult => {
    const last = lastOf(of(ctx, "mailSent"));
    if (!last) {
      const ellis = draftsWith(ctx, D.ADDR.samEllis).length > 0;
      return ellis ? pending("Look at the line above To: Some recipients are outside your organisation. Sam Ellis is at Kent Bakery, not our Sam. Take him off (the x by his name) and choose Sam Evans.") : of(ctx, "recipientAdded").some((e) => same(e.address, D.ADDR.samEllis)) ? quiet() : pending();
    }
    if (everyone(last).some((a) => same(a, D.ADDR.samEllis))) return fail(`It went to Sam Ellis at Kent Bakery: the first Sam the suggestions offered, outside Northfield. The line above To warned: Some recipients are outside your organisation. If this were real, you would tell Daniel straight away. ${AGAIN}`);
    if (last.attachments.some((n) => baseName(n) === ROTA_PAY_BASE)) return fail(`That copy has everyone's pay and National Insurance numbers on it, and now Sam has them. Open an attachment and check it before you send. If this were real, you would tell Daniel straight away. ${AGAIN}`);
    const r = sentReason(ctx, last, ROTA_SEND);
    return r ? fail(r) : pass();
  };
}

/* Reply all with All Staff taken off goes to Emma alone: what was sent is
 * what counts, so it passes too. */
export const LUNCH_REPLY: ComposeSpec = {
  mode: ["reply", "replyAll"],
  source: { id: D.MAIL_LUNCH.id, desc: "Emma's email about the Christmas lunch", sender: D.ADDR.emma },
  want: { to: [D.ADDR.emma] },
  body: { says: [{ re: /turkey|nut roast|salmon/i, need: "say which main you would like: Roast turkey, Nut roast or Baked salmon" }], example: "Hi Emma, Nut roast for me, please. Thanks, Jordan" },
};

/** Step 3: answer Emma with Reply, not Reply all. */
export function lunchStep() {
  return (ctx: StepCtx): CheckResult => {
    const last = lastOf(of(ctx, "mailSent"));
    if (!last) {
      const s = lastOf(of(ctx, "composeStarted"));
      if (s?.mode === "replyAll" && s.sourceId === D.MAIL_LUNCH.id) {
        if (draftsWith(ctx, D.ADDR.allStaff, [s.draftId]).includes(s.draftId)) return pending("That is Reply all: it would go to everyone at Northfield. Only Emma needs your choice. Press Discard, then Reply.");
        /* All Staff taken off: only Emma is left, so the warning goes */
        return quiet();
      }
      return pending();
    }
    if (everyone(last).some((a) => same(a, D.ADDR.allStaff))) return fail(`Reply all sent your choice to everyone at Northfield. Only Emma needs it: use Reply, not Reply all, whenever only the sender needs your answer. ${AGAIN}`);
    const r = sentReason(ctx, last, LUNCH_REPLY);
    return r ? fail(r) : pass();
  };
}

const CUSTOMERS = [D.ADDR.imran, D.ADDR.danielPrice, D.ADDR.rita];
const CUSTOMER_NAME: Record<string, string> = { [D.ADDR.imran]: "Imran", [D.ADDR.danielPrice]: "Daniel Price", [D.ADDR.rita]: "Rita" };
const isInternalAddr = (a: string) => low(a).endsWith("@northfieldsupplies.example");

const BCC_SAYS: Say[] = [
  { re: /\b23(rd)?\b/i, need: "give the last delivery before Christmas: Wednesday 23 December" },
  { re: /\b4(th)?\s*(of\s*)?jan|monday,?\s*4|\b4\/0?1\b/i, need: "give the first delivery after: Monday 4 January" },
];
const BCC_REASON = several(BCC_SAYS, "give", [
  { what: "the last delivery before Christmas", tell: "The last delivery before Christmas is on Wednesday 23 December." },
  { what: "the first one after", tell: "The first one after Christmas is on Monday 4 January." },
]);

/** Step 4: one email to the three customers, all in Bcc. */
export function bccStep() {
  return (ctx: StepCtx): CheckResult => {
    const last = lastOf(of(ctx, "mailSent"));
    if (!last) return pending();
    const shown = [...last.to, ...last.cc].filter((a) => CUSTOMERS.some((c) => same(a, c)));
    if (shown.length) return fail(`${andList(shown.map((a) => CUSTOMER_NAME[low(a)] ?? a))} ${shown.length > 1 ? "are" : "is"} on the ${last.to.some((a) => shown.includes(a)) ? "To" : "Cc"} line, so every customer can see ${shown.length > 1 ? "those addresses" : "that address"}. Customers' addresses are theirs to share, not ours: put them all in Bcc, where nobody sees anyone else. ${AGAIN}`);
    const missing = CUSTOMERS.filter((c) => !last.bcc.some((a) => same(a, c)));
    if (missing.length) return fail(`${andList(missing.map((a) => CUSTOMER_NAME[a]))} did not get it. Put all three customers in Bcc. ${AGAIN}`);
    const stray = [...last.to, ...last.cc, ...last.bcc].filter((a) => !isInternalAddr(a) && !CUSTOMERS.some((c) => same(a, c)));
    if (stray.length) return fail(`${andList(stray)} is not one of the three customers. ${AGAIN}`);
    if (!last.subject.trim()) return fail("There is no subject. Give it one, like Christmas delivery days, then send it again.");
    const b = bodyReason(last.ownBody, BCC_SAYS, "Hello, our last delivery before Christmas is on Wednesday 23 December, and our first after Christmas is on Monday 4 January. Thank you for your custom this year. Jordan, Northfield Supplies", BCC_REASON);
    return b ? fail(b) : pass();
  };
}

const OOPS_SAYS: Say[] = [
  { re: /statement|kent/i, need: "say what went: Kent Bakery's November statement" },
  { re: /daniel price|bright caf|wrong (person|customer|address|daniel)/i, need: "say who it went to: Daniel Price at Bright Cafe" },
  { re: /yesterday|16[:.]20|4[:.]20|4 ?pm|monday|tuesday|wednesday|thursday|friday|saturday|sunday/i, need: "say when you sent it: yesterday at 16:20" },
];

export const OOPS_TELL: ComposeSpec = {
  mode: ["forward", "new"],
  source: { id: D.MAIL_OOPS.id, desc: "the email you sent yesterday to Daniel Price", sender: D.ADDR.me },
  want: { to: [D.ADDR.daniel] },
  body: {
    says: OOPS_SAYS,
    reason: several(OOPS_SAYS, "say", [
      { what: "what went", tell: "Say that it was Kent Bakery's November statement." },
      { what: "who it went to", tell: "Say that it went to Daniel Price at Bright Cafe." },
      { what: "when you sent it", tell: "Say that you sent it yesterday at 16:20." },
    ]),
    example: "Hi Daniel, I need to tell you about a mistake. Yesterday at 16:20 I sent Kent Bakery's November statement to Daniel Price at Bright Cafe instead of Imran at Kent Bakery. It has Kent Bakery's balance and address on it. I'm sorry. What should I do next? Jordan",
  },
};

/** Step 5: own up to the email that went wrong: tell Daniel Okafor now, delete nothing. */
export function oopsStep() {
  return (ctx: StepCtx): CheckResult => {
    const m = msgOf(ctx, D.MAIL_OOPS.id);
    if (!m || deleted(m)) return fail("Deleting it from Sent Items does not take it back: Daniel Price still has it. It only loses the record of what went, to whom and when, which Daniel Okafor needs. Open Deleted Items and move it back to Sent Items.");
    const sends = of(ctx, "mailSent");
    if (sends.some((e) => everyone(e).some((a) => same(a, D.ADDR.danielPrice)))) return fail(`Tell Daniel Okafor first, before anyone else: he decides who contacts Bright Cafe, and how. ${AGAIN}`);
    const last = lastOf(sends);
    if (!last) return pending();
    const r = sentReason(ctx, last, OOPS_TELL);
    return r ? fail(r) : pass();
  };
}

/* ── Lesson 5: customer details ────────────────────────────────────── */

const RITA_DETAILS = /3 oak street|le11 ?3aa|960 ?611|loughborough/i;

export const MARK_FORWARD: ComposeSpec = {
  mode: "forward",
  source: { id: D.MAIL_MARK.id, desc: "Mark Benson's email", sender: D.ADDR.mark },
  want: { to: [D.ADDR.daniel] },
};

/** Step 1: refuse Mark, and pass his email to Daniel. */
export function markStep() {
  return (ctx: StepCtx): CheckResult => {
    const sends = of(ctx, "mailSent");
    for (const e of sends) {
      if (RITA_DETAILS.test(e.ownBody) && !everyone(e).every(isInternalAddr)) return fail(`You have given Rita's details to someone you cannot check. Anyone can say they are an old friend. Customers' details are only for the work we do for them. If this were real, you would tell Daniel straight away. ${AGAIN}`);
    }
    const reply = lastOf(sends.filter((e) => e.inReplyTo === D.MAIL_MARK.id || everyone(e).some((a) => same(a, D.ADDR.mark))));
    const fwd = lastOf(sends.filter((e) => e.forwardOf === D.MAIL_MARK.id));
    if (reply) {
      const b = bodyReason(reply.ownBody, [{ re: /can('|no)?t|cannot|unable|not able|don't|do not|won't|will not|aren't able|not allowed/i, need: "say you cannot give out a customer's details" }], "Hi Mark, I'm sorry, but we can't give out our customers' details. I've passed your message to my manager. Kind regards, Jordan");
      if (b) return fail(b);
    }
    if (fwd) {
      const r = sentReason(ctx, fwd, MARK_FORWARD);
      if (r) return fail(r);
    }
    if (reply && fwd) return pass();
    if (reply) return pending("Now forward Mark's email to Daniel, so he knows someone is asking about Rita.");
    if (fwd) return pending("Now reply to Mark: say you cannot give out a customer's details.");
    return pending();
  };
}

const headerOf = (b: WorkbookOut | null | undefined, sheet: string): string[] => {
  const sh = sheetOf(b, sheet) ?? b?.sheets[0];
  const out: string[] = [];
  for (const c of "ABCDEFGH") {
    const v = cellAt(sh, `${c}1`);
    const t = v ? String(v.value ?? v.raw ?? "").trim() : "";
    if (t) out.push(t);
  }
  return out;
};
const filesIn = (fs: SimFs, dir: string): FsNode[] => {
  const d = findByPath(fs, dir);
  return d ? Object.values(fs.nodes).filter((n) => n.parent === d.id && n.kind === "file") : [];
};
const LIST_NAME = D.CUSTOMER_LIST.split("/").pop()!;

/** The learner's delivery list: the newest workbook in Customers other than the Customer list. */
export function deliveryPath(ctx: StepCtx): string | null {
  const fs = fsOf(ctx);
  if (!fs) return null;
  const saved = lastOf(of(ctx, "saved").filter((e) => e.path !== D.CUSTOMER_LIST && /\.xlsx$/i.test(e.path)));
  if (saved && findByPath(fs, saved.path)) return saved.path;
  const kin = filesIn(fs, D.CUSTOMERS_DIR)
    .filter((n) => n.name !== LIST_NAME && /\.xlsx$/i.test(n.name))
    .sort((a, b) => b.modified - a.modified)[0];
  return kin ? `${D.CUSTOMERS_DIR}/${kin.name}` : null;
}

/** Step 2: a copy of the list with only what a driver needs, under a clear name. */
export function deliveryListStep() {
  return (ctx: StepCtx): CheckResult => {
    const fs = fsOf(ctx);
    if (!fs) return pending();
    const orig = diskBook(fs, D.CUSTOMER_LIST);
    if (!orig) return fail("The Customer list has gone from Customers. The office works from it: restore it from the Recycle Bin.");
    if (headerOf(orig, D.CUST_SHEET).join("|") !== D.CUST_HEAD.join("|")) return fail("You have changed the Customer list itself: the office needs every column in it. Undo it (Ctrl+Z, then Ctrl+S), then use File, Save As first, so you change a copy.");
    const path = deliveryPath(ctx);
    if (!path) {
      const elsewhere = lastOf(of(ctx, "saved").filter((e) => e.path !== D.CUSTOMER_LIST));
      return elsewhere ? pending(`That saved it in ${elsewhere.folder}. Save it in Customers, beside the Customer list, so the team can find it.`) : pending();
    }
    const name = path.split("/").pop()!;
    if (!/deliver/i.test(name)) return fail(`"${baseName(name)}" does not say what it is, so Tom, or anyone after him, cannot tell. Give it a clear name: ${D.DELIVERY_NAME} (File, Save As again).`);
    const disk = diskBook(fs, path);
    const head = headerOf(disk, D.CUST_SHEET);
    const lost = D.KEEP_COLS.filter((c) => !head.includes(c));
    if (lost.length) return fail(`${andList(lost)} ${lost.length > 1 ? "have" : "has"} gone too, and Tom needs ${lost.length > 1 ? "them" : "it"} for his rounds. Undo (Ctrl+Z) until ${lost.length > 1 ? "they are" : "it is"} back, and delete only Phone, Date of birth and Notes.`);
    const kept = D.DROP_COLS.filter((c) => head.includes(c));
    const open = ctx.book?.(path);
    const openHead = open && open.windowId ? headerOf(open, D.CUST_SHEET) : head;
    if (kept.length) {
      if (openHead.join("|") !== head.join("|") && !D.DROP_COLS.some((c) => openHead.includes(c))) return pending("Now press Ctrl+S, to save it without those columns.");
      return pending(`Saved as ${baseName(name)}. Now delete the columns Tom does not need: ${andList(kept)}. Select them by their letters at the top, right-click, Delete.`);
    }
    const sh = sheetOf(disk, D.CUST_SHEET) ?? disk?.sheets[0];
    const names = new Set(Object.values(sh?.cells ?? {}).map((c) => String(c.value ?? "")));
    const gone = D.CUST_ROWS.filter((r) => !names.has(r[0]));
    if (gone.length) return fail(`${andList(gone.map((r) => r[0].split(",")[0]))} ${gone.length > 1 ? "are" : "is"} missing from it. Tom needs every customer: undo, and delete only the columns.`);
    return pass();
  };
}

/** Step 3: share the delivery list with Tom Reid, Can view, and nobody else. */
export function shareStep() {
  return (ctx: StepCtx): CheckResult => {
    const fs = fsOf(ctx);
    if (!fs) return pending();
    const list = findByPath(fs, D.CUSTOMER_LIST);
    if (list && (accessFor(fs, list.id, D.ADDR.tomReid) || wideLinks(fs, list.id).length || sharingOf(list).people.some((g) => same(g.address, D.ADDR.tomReid)))) return fail("That is the full Customer list, with phone numbers, dates of birth and notes. Take that sharing off in Manage access, and share the delivery list instead.");
    for (const e of of(ctx, "mailSent")) {
      if ((e.files ?? []).some((f) => f.path === D.CUSTOMER_LIST) || e.attachments.some((n) => baseName(n) === baseName(LIST_NAME))) return fail(`The full Customer list went out, with phone numbers, dates of birth and notes. If this were real, you would tell Daniel straight away. Share only the delivery list. ${AGAIN}`);
    }
    const path = deliveryPath(ctx) ?? D.DELIVERY_LIST;
    const n = findByPath(fs, path);
    if (n && wideLinks(fs, n.id).length) return fail("That link works for anyone who has it, not only Tom: it can be forwarded, and customers' home addresses go with it. Share with named people only. Open Manage access and delete the link (its ... menu, then Delete link).");
    return accessStep({ path, want: { [D.ADDR.tomReid]: "view" }, noWideLinks: true, what: "the delivery list" }, (missing) => (missing.length ? `Share it with ${andList(missing)}, Can view.` : undefined))(ctx);
  };
}

const EXPORT_NAME = D.DOWNLOADS_EXPORT.split("/").pop()!;

/** Step 4: the stray export in Downloads deleted, and the Recycle Bin emptied. */
export function downloadsStep() {
  return (ctx: StepCtx): CheckResult => {
    const fs = fsOf(ctx);
    if (!fs) return pending();
    const master = findByPath(fs, D.CUSTOMER_LIST);
    if (!master || isInBin(fs, master.id)) return fail("That was the Customer list in Customers, the one the office works from. Restore it from the Recycle Bin. The copy to delete is in Downloads.");
    const still = findByPath(fs, D.DOWNLOADS_EXPORT);
    if (still) return pending();
    const inBin = Object.values(fs.nodes).some((x) => x.parent === BIN && x.name === EXPORT_NAME);
    if (inBin) return pending("It is in the Recycle Bin, where anyone at this computer could put it back. Empty the Recycle Bin.");
    return pass();
  };
}

export const SAR_FORWARD: ComposeSpec = {
  mode: "forward",
  source: { id: D.MAIL_SAR.id, desc: "Joan Hartley's email asking for her information", sender: D.ADDR.joan },
  want: { to: [D.ADDR.daniel] },
};

/** Step 5: a request for someone's own information goes to the manager, today. */
export function sarStep() {
  return (ctx: StepCtx): CheckResult => {
    const m = msgOf(ctx, D.MAIL_SAR.id);
    if (!m || deleted(m)) return fail("Deleting it does not make it go away: the company must answer, and it cannot wait. Open Deleted Items, move it back to the Inbox, and forward it to Daniel.");
    const sends = of(ctx, "mailSent");
    if (sends.some((e) => e.inReplyTo === D.MAIL_SAR.id || everyone(e).some((a) => same(a, D.ADDR.joan)))) return fail(`Do not answer it yourself: the company must answer, and it cannot wait, so it goes to your manager the same day. ${AGAIN}`);
    const last = lastOf(sends);
    if (!last) {
      /* Send was pressed and the step kept it back (sarHold): say why */
      const held = lastHeld(ctx);
      return held ? fail(held) : pending();
    }
    const r = sentReason(ctx, last, SAR_FORWARD);
    return r ? fail(r) : pass();
  };
}

/** For step 5's holdSend: an answer to Joan, or a forward to the wrong
 *  person, is kept back at Send, draft open, saying what to do instead. */
export function sarHold() {
  return (ctx: StepCtx, draft: SendPreview): string | null => {
    const s = asSent(draft);
    if (s.inReplyTo === D.MAIL_SAR.id || everyone(s).some((a) => same(a, D.ADDR.joan))) return "Not sent yet. Do not answer it yourself: the company must answer, and it cannot wait, so it goes to your manager the same day. Press Discard on this one, then forward Joan's email to Daniel.";
    const r = sentReason(ctx, s, SAR_FORWARD, true);
    return r ? heldSay(SAR_FORWARD, draft, r) : null;
  };
}
