import { describe, expect, it } from "vitest";
import type { CheckResult, SimEvent, StepCtx } from "../shell/sim";
import type { SimStep } from "../shell/types";
import { ADDR, andList, bodyReason, recipientsReason } from "./m1Checks";
import { ADDRESS_DO, FILES_DO, M1_DO, M1_MAIL, M1_SIM_STEPS, ORDER_DO, READ_DO, REPLY_DO, TS14 } from "./m1Steps";
import { ensure } from "../win11/ensure";
import { northfieldFs, northfieldMail } from "../win11/seed";
import { applyMail, folderId, type MailState } from "../win11/outlook/mail";
import { MAIL_ACTIONS } from "../win11/outlook/perform";
import { findByPath } from "../win11/fs";
import { createController, freshState } from "../win11/controller";
import type { EventInput, SendPreview, SimState } from "../win11/types";

/* Module 1's strict checks, with the careless tester's attempts: each must
 * be refused with a reason that names what went wrong and how to fix it. */

const NOW = Date.now();
const step = (id: string) => M1_SIM_STEPS.find((s) => s.id === id)!;

/** The remembered computer with everything Module 1 needs on it. */
function computer() {
  let pc = { fs: northfieldFs(), mail: northfieldMail(NOW) };
  for (const s of M1_SIM_STEPS) if (s.seed?.needs) pc = ensure(pc, s.seed.needs, NOW);
  return pc;
}
const MAIL = computer().mail;

let tick = 0;
const ev = (type: string, x: Record<string, unknown> = {}): SimEvent => ({ t: ++tick, type, ...x });
const ctx = (raw: SimEvent[], mail: MailState = MAIL): StepCtx => ({ events: [], raw, mail });
const run = (id: string, raw: SimEvent[], mail?: MailState): CheckResult => step(id).check(ctx(raw, mail));
const reasonOf = (r: CheckResult) => (r.status === "fail" ? r.reason : r.status === "pending" ? r.nudge ?? "" : r.note ?? "");

/** A sent email, as the simulator reports it. */
function sent(x: { mode?: string; to?: string[]; cc?: string[]; bcc?: string[]; subject?: string; own?: string; attachments?: string[]; inReplyTo?: string; forwardOf?: string; id?: string }): SimEvent {
  return ev("mailSent", { id: x.id ?? "d1", mode: x.mode ?? "new", to: x.to ?? [], cc: x.cc ?? [], bcc: x.bcc ?? [], subject: x.subject ?? "", body: x.own ?? "", ownBody: x.own ?? "", attachments: x.attachments ?? [], inReplyTo: x.inReplyTo, forwardOf: x.forwardOf });
}
/** Recipients added from the suggestions, as the simulator reports them. */
const picked = (draftId: string, field: string, ...addresses: string[]) => addresses.map((address) => ev("recipientAdded", { field, address, name: address, via: "suggestion", external: false, draftId }));
const typed = (draftId: string, field: string, address: string, text: string) => ev("recipientAdded", { field, address, name: address, via: "typed", external: false, draftId, typed: text });

const expectPass = (r: CheckResult) => expect(r.status, reasonOf(r)).toBe("pass");
const expectFail = (r: CheckResult, ...says: (string | RegExp)[]) => {
  expect(r.status, `expected a refusal, got ${r.status}: ${reasonOf(r)}`).toBe("fail");
  for (const s of says) expect(reasonOf(r)).toMatch(s);
};

/* ── the step data itself ─────────────────────────────────────────── */

describe("Module 1 step data", () => {
  it("has 4 to 5 steps per lesson, 21 in all, each a real simulator task", () => {
    expect(M1_DO.map((d) => d.steps.length)).toEqual([4, 4, 4, 4, 5]);
    expect(M1_SIM_STEPS.length).toBe(21);
  });
  it("every step starts Outlook on the remembered computer, with no file system of its own", () => {
    for (const s of M1_SIM_STEPS) {
      expect(s.seed?.open, s.id).toEqual(["outlook"]);
      expect(s.seed?.fs, s.id).toBeUndefined();
      expect(s.seed?.needs, s.id).toBeDefined();
    }
  });
  it("every Do it for me uses actions the simulator really has", () => {
    const desktop = new Set(["navigate", "openFile", "openApp"]);
    for (const s of M1_SIM_STEPS) {
      expect(s.perform.length, s.id).toBeGreaterThan(0);
      for (const p of s.perform) expect(MAIL_ACTIONS.has(p.action) || desktop.has(p.action), `${s.id}: ${p.action}`).toBe(true);
    }
  });
  it("copy is plain: no em-dashes, two hints, past-tense Do it for me", () => {
    for (const s of M1_SIM_STEPS) {
      for (const t of [s.say, ...s.hints, s.didIt, s.done]) expect(t, s.id).not.toMatch(/—/);
      expect(s.hints.length).toBe(2);
      expect(s.didIt, s.id).toMatch(/^I /);
    }
  });
  it("ensure puts every email, person and file the steps name on the computer", () => {
    const pc = computer();
    for (const m of Object.values(M1_MAIL)) expect(pc.mail.messages.some((x) => x.id === m.id), m.id).toBe(true);
    for (const a of [ADDR.lucy, ADDR.sam, ADDR.priyaSharma, ADDR.danielPrice]) expect(pc.mail.contacts.some((c) => c.address === a), a).toBe(true);
    expect(findByPath(pc.fs, TS14.path)).toBeDefined();
    expect(findByPath(pc.fs, "Documents/Letters/Letter to Kent Bakery.pdf")).toBeDefined();
  });
  it("keeps the Module 0 timesheet the learner saved, rather than writing over it", () => {
    let pc = { fs: northfieldFs(), mail: northfieldMail(NOW) };
    pc = ensure(pc, { files: [{ path: TS14.path, content: "Jordan's own timesheet" }] }, NOW);
    const after = ensure(pc, step("m1-files-reply-attach").seed!.needs!, NOW);
    expect(findByPath(after.fs, TS14.path)?.content).toBe("Jordan's own timesheet");
  });
});

/* ── the plain-words helpers ──────────────────────────────────────── */

describe("helpers", () => {
  it("lists names the way people say them", () => {
    expect(andList(["Lucy"])).toBe("Lucy");
    expect(andList(["Lucy", "Sam"])).toBe("Lucy and Sam");
    expect(andList(["Daniel", "Lucy", "Sam"])).toBe("Daniel, Lucy and Sam");
  });
  it("refuses an empty or off-topic message, accepts natural wordings", () => {
    const says = [
      { re: /\b(pay|paid|payment)\b/i, need: "ask her to pay it" },
      { re: /\bfri(day)?\b/i, need: "say by Friday" },
    ];
    expect(bodyReason("   ", says, "x")).toMatch(/empty/);
    expect(bodyReason("Hello Priya, hope you are well.", says, "x")).toMatch(/does not ask her to pay it and say by Friday/);
    expect(bodyReason("Could you pay this one?", says, "x")).toMatch(/say by Friday/);
    expect(bodyReason("Can payment go out by Fri please", says, "x")).toBeNull();
    expect(bodyReason("Please could it be PAID before FRIDAY", says, "x")).toBeNull();
  });
  it("names a look-alike before anything else", () => {
    expect(recipientsReason({ to: [ADDR.priyaSharma], cc: [], bcc: [] }, { to: [ADDR.priya] })).toMatch(/Priya Sharma.*not Priya Shah/);
  });
  it("spots an address nobody has", () => {
    expect(recipientsReason({ to: [ADDR.priya, "priya.sha@northfieldsupplies.example"], cc: [], bcc: [] }, { to: [ADDR.priya] })).toMatch(/Nobody has the address priya\.sha@/);
  });
});

/* ── 1. reading ───────────────────────────────────────────────────── */

describe("lesson 1: what is in an email", () => {
  it("open Sarah's email: another email is a detour with a pointer, Sarah's passes", () => {
    const r = run("m1-read-open", [ev("mailOpened", { id: "m-priya-timesheet", subject: "Last week's timesheet, please", folder: "Inbox" })]);
    expect(r.status).toBe("pending");
    expect(reasonOf(r)).toMatch(/Sarah's email about delivery 4417 is the one/);
    expectPass(run("m1-read-open", [ev("mailOpened", { id: "m-sarah-4417", subject: "x", folder: "Inbox" })]));
  });
  it("open Sarah's email: says where it is when she binned it earlier", () => {
    const binned = applyMail(MAIL, { type: "delete", ids: ["m-sarah-4417"] }).mail;
    expect(reasonOf(run("m1-read-open", [], binned))).toMatch(/is in Deleted Items/);
  });
  it("who was copied in: the sender and the To line are refused, each saying where Cc is", () => {
    expectFail(run("m1-read-cc", [ev("personOpened", { id: "m-sarah-4417", address: ADDR.sarah, name: "Sarah Patel", field: "from" })]), /From line/, /Cc line/);
    expectFail(run("m1-read-cc", [ev("personOpened", { id: "m-sarah-4417", address: ADDR.me, name: "Jordan Miles", field: "to" })]), /That is you/, /Cc/);
    expectFail(run("m1-read-cc", [ev("personOpened", { id: "m-tom-invoice", address: ADDR.priya, name: "Priya Shah", field: "cc" })]), /different email/);
    expectPass(run("m1-read-cc", [ev("personOpened", { id: "m-sarah-4417", address: ADDR.daniel, name: "Daniel Okafor", field: "cc" })]));
  });
  it("open the attachment: another file or a download is not it; Monday jobs passes", () => {
    expect(reasonOf(run("m1-read-attach", [ev("attachmentOpened", { id: "m-tom-invoice", name: "Invoice HP-2291.pdf", how: "preview" })]))).toMatch(/different email/);
    expect(reasonOf(run("m1-read-attach", [ev("attachmentSaved", { id: "m-daniel-welcome", name: "Monday jobs.txt", path: "Downloads/Monday jobs.txt", folder: "Downloads" })]))).toMatch(/saved a copy/);
    expectPass(run("m1-read-attach", [ev("attachmentOpened", { id: "m-daniel-welcome", name: "Monday jobs.txt", how: "preview" })]));
  });
  it("mark as unread: the wrong email is refused; opening it again undoes it", () => {
    expectFail(run("m1-read-unread", [ev("mailRead", { id: "m-newsletter", unread: true })]), /mark Daniel's welcome email as unread/);
    expect(run("m1-read-unread", [ev("mailRead", { id: "m-daniel-welcome", unread: true }), ev("mailRead", { id: "m-daniel-welcome", unread: false })]).status).toBe("pending");
    expectPass(run("m1-read-unread", [ev("mailRead", { id: "m-daniel-welcome", unread: true })]));
  });
});

/* ── 2. To, Cc and Bcc ────────────────────────────────────────────── */

describe("lesson 2: To, Cc and Bcc", () => {
  const pay = { subject: "Invoice HP-2291", own: "Hi Priya, could you pay invoice HP-2291 by Friday?" };
  it("Priya: the right one from the suggestions, asked to pay by Friday, passes", () => {
    expectPass(run("m1-addr-to", [...picked("d1", "to", ADDR.priya), sent({ to: [ADDR.priya], ...pay })]));
  });
  it("Priya: sent to the similarly named Priya at the supplier is refused", () => {
    expectFail(run("m1-addr-to", [...picked("d1", "to", ADDR.priyaSharma), sent({ to: [ADDR.priyaSharma], ...pay })]), /Priya Sharma/, /read the line under each suggestion/);
  });
  it("Priya: the address typed by hand with capitals is refused, saying so", () => {
    expectFail(run("m1-addr-to", [typed("d1", "to", ADDR.priya, "Priya.Shah@NorthfieldSupplies.example"), sent({ to: [ADDR.priya], ...pay })]), /by hand as Priya\.Shah@NorthfieldSupplies\.example/, /small letters/, /suggestions/);
  });
  it("Priya: a whole address typed out (even if Outlook then matched it) is refused", () => {
    const matched = ev("recipientAdded", { field: "to", address: ADDR.priya, name: "Priya Shah", via: "suggestion", external: false, draftId: "d1", typed: "Priya.Shah@NorthfieldSupplies.example" });
    expectFail(run("m1-addr-to", [matched, sent({ to: [ADDR.priya], ...pay })]), /by hand as Priya.Shah@NorthfieldSupplies.example/);
    const fine = ev("recipientAdded", { field: "to", address: ADDR.priya, name: "Priya Shah", via: "suggestion", external: false, draftId: "d1", typed: "pri" });
    expectPass(run("m1-addr-to", [fine, sent({ to: [ADDR.priya], ...pay })]));
  });
  it("Priya: even an exactly typed address is refused on the suggestions step", () => {
    expectFail(run("m1-addr-to", [typed("d1", "to", ADDR.priya, ADDR.priya), sent({ to: [ADDR.priya], ...pay })]), /whole address by hand/);
  });
  it("Priya: an empty or off-topic message, or a wrong subject, is refused", () => {
    expectFail(run("m1-addr-to", [...picked("d1", "to", ADDR.priya), sent({ to: [ADDR.priya], subject: pay.subject, own: "" })]), /empty/);
    expectFail(run("m1-addr-to", [...picked("d1", "to", ADDR.priya), sent({ to: [ADDR.priya], subject: pay.subject, own: "Hi Priya, how are you?" })]), /ask her to pay it and say by Friday/);
    expectFail(run("m1-addr-to", [...picked("d1", "to", ADDR.priya), sent({ to: [ADDR.priya], subject: "Hello", own: pay.own })]), /subject says "Hello"/);
  });
  it("Priya: replying to Daniel's email instead of a new email is refused", () => {
    expectFail(run("m1-addr-to", [...picked("d1", "to", ADDR.priya), sent({ mode: "reply", inReplyTo: "m1-daniel-pay", to: [ADDR.priya], ...pay })]), /brand new email/, /New mail/);
  });
  const recount = { subject: "Recount bay C", own: "Hi Sarah, could you recount the pallets in bay C?" };
  it("Sarah and Daniel: Daniel in Cc passes; in To, in Bcc, or the other Daniel is refused", () => {
    expectPass(run("m1-addr-cc", [...picked("d1", "to", ADDR.sarah), ...picked("d1", "cc", ADDR.daniel), sent({ to: [ADDR.sarah], cc: [ADDR.daniel], ...recount })]));
    expectFail(run("m1-addr-cc", [...picked("d1", "to", ADDR.sarah, ADDR.daniel), sent({ to: [ADDR.sarah, ADDR.daniel], ...recount })]), /Daniel is in To/, /only needs to know/, /put Daniel in Cc/);
    expectFail(run("m1-addr-cc", [...picked("d1", "to", ADDR.sarah), ...picked("d1", "bcc", ADDR.daniel), sent({ to: [ADDR.sarah], bcc: [ADDR.daniel], ...recount })]), /Daniel is in Bcc/, /openly/);
    expectFail(run("m1-addr-cc", [...picked("d1", "to", ADDR.sarah), ...picked("d1", "cc", ADDR.danielPrice), sent({ to: [ADDR.sarah], cc: [ADDR.danielPrice], ...recount })]), /Daniel Price, a customer at Bright Cafe, not Daniel Okafor/);
  });
  it("Sarah and Daniel: forgetting to copy Daniel in is refused", () => {
    expectFail(run("m1-addr-cc", [...picked("d1", "to", ADDR.sarah), sent({ to: [ADDR.sarah], ...recount })]), /Daniel Okafor is not on it/, /Cc box/);
  });
  const hours = { subject: "Our Christmas opening hours", own: "We close on 24th December and open again on 2nd January." };
  it("Christmas hours: customers in Bcc passes; in Cc (Cc instead of Bcc) or To is refused", () => {
    expectPass(run("m1-addr-bcc", [...picked("d1", "to", ADDR.emma), ...picked("d1", "bcc", ADDR.imran, ADDR.danielPrice), sent({ to: [ADDR.emma], bcc: [ADDR.imran, ADDR.danielPrice], ...hours })]));
    expectFail(run("m1-addr-bcc", [...picked("d1", "to", ADDR.emma), ...picked("d1", "cc", ADDR.imran, ADDR.danielPrice), sent({ to: [ADDR.emma], cc: [ADDR.imran, ADDR.danielPrice], ...hours })]), /Imran is in Cc/, /everyone on the email would see/, /Bcc/);
    expectFail(run("m1-addr-bcc", [...picked("d1", "to", ADDR.emma, ADDR.imran, ADDR.danielPrice), sent({ to: [ADDR.emma, ADDR.imran, ADDR.danielPrice], ...hours })]), /in To/, /Bcc/);
  });
  it("Christmas hours: your manager in Bcc instead of the customer is refused", () => {
    expectFail(run("m1-addr-bcc", [...picked("d1", "to", ADDR.emma), ...picked("d1", "bcc", ADDR.imran, ADDR.daniel), sent({ to: [ADDR.emma], bcc: [ADDR.imran, ADDR.daniel], ...hours })]), /Daniel Okafor, your manager, not Daniel Price/);
  });
  it("Christmas hours: the message must give both dates", () => {
    expectFail(run("m1-addr-bcc", [...picked("d1", "to", ADDR.emma), ...picked("d1", "bcc", ADDR.imran, ADDR.danielPrice), sent({ to: [ADDR.emma], bcc: [ADDR.imran, ADDR.danielPrice], subject: hours.subject, own: "We close on 24 December." })]), /open again on 2 January/);
    expectPass(run("m1-addr-bcc", [...picked("d1", "to", ADDR.emma), ...picked("d1", "bcc", ADDR.imran, ADDR.danielPrice), sent({ to: [ADDR.emma], bcc: [ADDR.imran, ADDR.danielPrice], subject: "christmas", own: "Closed from Dec 24, back on January 2." })]));
  });
  const alarm = { subject: "Fire alarm test on Wednesday", own: "Could you tell your teams about the fire alarm test on Wednesday?" };
  it("fire alarm: both in To passes; one of them in Cc is refused", () => {
    expectPass(run("m1-addr-both", [...picked("d1", "to", ADDR.sarah, ADDR.emma), sent({ to: [ADDR.sarah, ADDR.emma], ...alarm })]));
    expectFail(run("m1-addr-both", [...picked("d1", "to", ADDR.sarah), ...picked("d1", "cc", ADDR.emma), sent({ to: [ADDR.sarah], cc: [ADDR.emma], ...alarm })]), /Emma is in Cc/, /has to act/);
  });
});

/* ── 3. Reply, Reply all and Forward ──────────────────────────────── */

describe("lesson 3: Reply, Reply all and Forward", () => {
  const own = "Thanks Sarah, I've seen this. I'll check it against Tom's invoice.";
  it("Sarah: a plain Reply passes; Reply all by mistake is refused, naming Daniel", () => {
    expectPass(run("m1-reply-sarah", [sent({ mode: "reply", inReplyTo: "m-sarah-4417", to: [ADDR.sarah], own })]));
    expectFail(run("m1-reply-sarah", [sent({ mode: "replyAll", inReplyTo: "m-sarah-4417", to: [ADDR.sarah], cc: [ADDR.daniel], own })]), /You pressed Reply all, so Daniel got it too/, /press Reply/);
  });
  it("Sarah: a brand new email, or a reply to the wrong email, is refused", () => {
    expectFail(run("m1-reply-sarah", [sent({ mode: "new", to: [ADDR.sarah], subject: "4417", own })]), /brand new email/);
    expectFail(run("m1-reply-sarah", [sent({ mode: "reply", inReplyTo: "m-sarah-dn", to: [ADDR.sarah], own })]), /answered "Delivery note DN-77790"/);
  });
  it("Sarah: a reply that only says ok is refused", () => {
    expectFail(run("m1-reply-sarah", [sent({ mode: "reply", inReplyTo: "m-sarah-4417", to: [ADDR.sarah], own: "ok" })]), /say you will check it and say it is against Tom's invoice/);
  });
  it("Sarah: pressing the wrong button is pointed out before anything is sent", () => {
    const r = run("m1-reply-sarah", [ev("composeStarted", { mode: "replyAll", sourceId: "m-sarah-4417", draftId: "d1" })]);
    expect(r.status).toBe("pending");
    expect(reasonOf(r)).toMatch(/Reply all/);
    expect(reasonOf(r)).toMatch(/Discard/);
  });
  const kent = "Hello Imran, the van will be with you by 7am on Thursday.";
  it("Kent Bakery: Reply all passes; a plain Reply is refused, naming Lucy and Sam", () => {
    expectPass(run("m1-reply-all", [sent({ mode: "replyAll", inReplyTo: "m1-kent-thursday", to: [ADDR.imran], cc: [ADDR.lucy, ADDR.sam], own: kent })]));
    expectFail(run("m1-reply-all", [sent({ mode: "reply", inReplyTo: "m1-kent-thursday", to: [ADDR.imran], own: kent })]), /only Imran got it/, /Lucy and Sam were copied in/, /Reply all/);
  });
  it("Kent Bakery: the time in natural forms is accepted; no time is refused", () => {
    const base = { mode: "replyAll", inReplyTo: "m1-kent-thursday", to: [ADDR.imran], cc: [ADDR.lucy, ADDR.sam] };
    for (const own2 of ["By 7 am on Thursday.", "The van arrives at 07:00 on Thurs.", "Thursday, seven o'clock at the latest."]) expectPass(run("m1-reply-all", [sent({ ...base, own: own2 })]));
    expectFail(run("m1-reply-all", [sent({ ...base, own: "It will be there on Thursday morning." })]), /give the time, 7am/);
  });
  const lunch = "Hi Emma, yes please, I'll be there.";
  it("team lunch: Reply to Emma passes; Reply all to All Staff is refused", () => {
    expectPass(run("m1-reply-emma", [sent({ mode: "reply", inReplyTo: "m1-emma-lunch", to: [ADDR.emma], own: lunch })]));
    expectFail(run("m1-reply-emma", [sent({ mode: "replyAll", inReplyTo: "m1-emma-lunch", to: [ADDR.emma, ADDR.allStaff], own: lunch })]), /All Staff got it too/, /press Reply/);
    expectFail(run("m1-reply-emma", [sent({ mode: "reply", inReplyTo: "m1-emma-lunch", to: [ADDR.emma], own: "Thanks Emma" })]), /say yes/);
  });
  const fwd = { inReplyTo: undefined, forwardOf: "m-tom-invoice", own: "Hi Priya, here is Tom's invoice." };
  it("forward: to Priya with the invoice passes", () => {
    expectPass(run("m1-forward", [...picked("d1", "to", ADDR.priya), sent({ mode: "forward", to: [ADDR.priya], attachments: ["Invoice HP-2291.pdf"], ...fwd })]));
  });
  it("forward: replied (or replied all) instead of forwarding is refused", () => {
    expectFail(run("m1-forward", [sent({ mode: "reply", inReplyTo: "m-tom-invoice", to: [ADDR.tom], own: "Here you go" })]), /You pressed Reply/, /does not carry the attached file/, /Forward/);
    expectFail(run("m1-forward", [sent({ mode: "replyAll", inReplyTo: "m-tom-invoice", to: [ADDR.tom], cc: [ADDR.priya], own: "Here you go" })]), /Reply all/, /Forward instead/);
  });
  it("forward: the invoice taken off before sending is refused", () => {
    expectFail(run("m1-forward", [sent({ mode: "forward", to: [ADDR.priya], attachments: [], ...fwd })]), /taken off before it was sent/, /leave Invoice HP-2291 on it/);
  });
  it("forward: to the other Priya, or with no line on top, is refused", () => {
    expectFail(run("m1-forward", [sent({ mode: "forward", to: [ADDR.priyaSharma], attachments: ["Invoice HP-2291.pdf"], ...fwd })]), /Priya Sharma/);
    expectFail(run("m1-forward", [sent({ mode: "forward", to: [ADDR.priya], attachments: ["Invoice HP-2291.pdf"], forwardOf: "m-tom-invoice", own: "" })]), /empty/);
  });
});

/* ── 4. Attachments ───────────────────────────────────────────────── */

describe("lesson 4: attachments", () => {
  const ts = { to: [ADDR.priya], subject: "Timesheet 23-11-2026", own: "Hi Priya, last week's timesheet is attached." };
  it("timesheet: the right file passes, as a new email or a reply to Priya", () => {
    expectPass(run("m1-files-timesheet", [sent({ ...ts, attachments: ["Timesheet 23-11-2026.xlsx"] })]));
    expectPass(run("m1-files-timesheet", [sent({ ...ts, mode: "reply", inReplyTo: "m-priya-timesheet", subject: "RE: Last week's timesheet, please", attachments: ["Timesheet 23-11-2026.xlsx"] })]));
  });
  it("timesheet: forgot the attachment, or the wrong week, is refused", () => {
    expectFail(run("m1-files-timesheet", [sent({ ...ts })]), /Nothing was attached/, /Documents > Timesheets/);
    expectFail(run("m1-files-timesheet", [sent({ ...ts, attachments: ["Timesheet 16-11-2026.xlsx"] })]), /week of 16 November/, /Timesheet 23-11-2026/);
  });
  it("timesheet: sent to the wrong person is refused", () => {
    expectFail(run("m1-files-timesheet", [sent({ ...ts, to: [ADDR.priyaSharma], attachments: ["Timesheet 23-11-2026.xlsx"] })]), /Priya Sharma/);
  });
  const d = { mode: "reply", inReplyTo: "m1-daniel-ts14", to: [ADDR.daniel], own: "Hi Daniel, here it is, attached." };
  it("Daniel's timesheet: the 14 November file on a reply passes; a new email or the wrong file is refused", () => {
    expectPass(run("m1-files-reply-attach", [sent({ ...d, attachments: ["Timesheet 14-11-2026.txt"] })]));
    expectFail(run("m1-files-reply-attach", [sent({ ...d, attachments: ["Timesheet 23-11-2026.xlsx"] })]), /Daniel asked for the week ending 14 November/);
    expectFail(run("m1-files-reply-attach", [sent({ ...d, mode: "new", inReplyTo: undefined, subject: "Timesheet", attachments: ["Timesheet 14-11-2026.txt"] })]), /brand new email/);
  });
  const saved = (folder: string, name = "Credit note CN-118.pdf", id = "m1-tom-credit") => ev("attachmentSaved", { name, path: `${folder}/${name}`, folder, id });
  const opened = (path: string) => ev("fileOpened", { path, name: path.split("/").pop(), app: "none" });
  it("credit note: saved into Invoices and then opened in File Explorer passes", () => {
    expectPass(run("m1-files-save", [saved("Documents/Invoices"), opened("Documents/Invoices/Credit note CN-118.pdf")]));
  });
  it("credit note: saved into Downloads (the default) is refused, naming the folder", () => {
    expectFail(run("m1-files-save", [saved("Downloads")]), /went into Downloads/, /Documents > Invoices/);
  });
  it("credit note: opening it without saving it first is refused (the last step without the first)", () => {
    expectFail(run("m1-files-save", [opened("Documents/Invoices/Credit note CN-118.pdf")]), /saving it from the email first/);
  });
  it("credit note: a renamed file is refused", () => {
    expectFail(run("m1-files-save", [saved("Documents/Invoices", "credit.pdf")]), /saved as credit\.pdf/);
  });
  const letter = { to: [ADDR.imran], subject: "Your letter", own: "Hello Imran, here is a copy of our letter, attached." };
  it("letter: Kent Bakery's letter passes; another customer's letter is refused as a data breach", () => {
    expectPass(run("m1-files-letter", [sent({ ...letter, attachments: ["Letter to Kent Bakery.pdf"] })]));
    expectFail(run("m1-files-letter", [sent({ ...letter, attachments: ["Letter to Oak Street Deli.pdf"] })]), /Oak Street Deli/, /data breach/);
  });
});

/* ── 5. Folders, flags, search and reporting ─────────────────────── */

describe("lesson 5: folders, flags and search", () => {
  it("folder: Deliveries passes; small d or a different name is refused", () => {
    expectPass(run("m1-order-folder", [ev("folderCreated", { name: "Deliveries", id: "f1", parent: null })]));
    expectPass(run("m1-order-folder", [ev("folderCreated", { name: "Deliveries", id: "f1", parent: "Inbox" })]));
    expectFail(run("m1-order-folder", [ev("folderCreated", { name: "deliveries", id: "f1", parent: null })]), /capital D/, /Rename/);
    expectFail(run("m1-order-folder", [ev("folderCreated", { name: "Delivery", id: "f1", parent: null })]), /called Delivery/);
  });
  const withDeliveries = () => applyMail(MAIL, { type: "createFolder", name: "Deliveries" }).mail;
  const moveIn = (mail: MailState, ids: string[]) => applyMail(mail, { type: "move", ids, to: folderId(mail, "Deliveries")! }).mail;
  const moved = (id: string, to = "Deliveries", toId?: string) => ev("mailMoved", { id, from: "Inbox", to, fromId: "inbox", toId: toId ?? "f1", how: "menu" });
  it("filing: one moved is a nudge naming the other; both moved passes", () => {
    const mail = withDeliveries();
    const fid = folderId(mail, "Deliveries")!;
    const one = moveIn(mail, ["m-kentflour"]);
    const r = run("m1-order-move", [moved("m-kentflour", "Deliveries", fid)], one);
    expect(r.status).toBe("pending");
    expect(reasonOf(r)).toMatch(/Sarah's delivery note/);
    expectPass(run("m1-order-move", [moved("m-kentflour", "Deliveries", fid), moved("m-sarah-dn", "Deliveries", fid)], moveIn(mail, ["m-kentflour", "m-sarah-dn"])));
  });
  it("filing: an email that is not about a delivery is refused", () => {
    const mail = withDeliveries();
    const fid = folderId(mail, "Deliveries")!;
    expectFail(run("m1-order-move", [moved("m-newsletter", "Deliveries", fid)], moveIn(mail, ["m-newsletter"])), /not about a delivery/, /Undo/);
  });
  it("flag: Emma's passes; flagging something else is refused", () => {
    const flagged = applyMail(MAIL, { type: "flag", ids: ["m-emma-holiday"], on: true }).mail;
    expectPass(run("m1-order-flag", [ev("mailFlagged", { id: "m-emma-holiday", on: true })], flagged));
    expectFail(run("m1-order-flag", [ev("mailFlagged", { id: "m-newsletter", on: true })]), /Flags are for things you still have to do/);
  });
  it("search: found by scrolling instead of searching is refused", () => {
    expectFail(run("m1-order-search", [ev("mailOpened", { id: "m-tom-invoice", subject: "Invoice HP-2291", folder: "Inbox" })]), /without searching/, /4417/);
  });
  it("search: any case or extra words count, and the learner is told so", () => {
    const r = run("m1-order-search", [ev("mailSearched", { query: "ORDER 4417", results: 3 }), ev("mailOpened", { id: "m-tom-invoice", subject: "Invoice HP-2291", folder: "Inbox" })]);
    expectPass(r);
    expect(reasonOf(r)).toMatch(/does not mind small or capital letters/);
  });
  it("search: searching for something else is a nudge", () => {
    expect(reasonOf(run("m1-order-search", [ev("mailSearched", { query: "Tom", results: 2 })]))).toMatch(/Search for 4417 instead/);
  });
  it("report: phishing passes; junk, the wrong email, deleting or clicking the link is refused", () => {
    expectPass(run("m1-order-report", [ev("mailReported", { id: "m-docshare", as: "phishing" })]));
    expectFail(run("m1-order-report", [ev("mailReported", { id: "m-docshare", as: "junk" })]), /trying to get your password/, /Report phishing/);
    expectFail(run("m1-order-report", [ev("mailReported", { id: "m-newsletter", as: "phishing" })]), /not a scam/, /It's not junk/);
    expectFail(run("m1-order-report", [ev("mailDeleted", { id: "m-docshare", from: "Inbox", permanent: false })]), /IT never hears about it/);
    expectFail(run("m1-order-report", [ev("linkClicked", { id: "m-docshare", linkId: "sign", href: "x", safe: false }), ev("mailReported", { id: "m-docshare", as: "phishing" })]), /You clicked the link/, /Put this step back/);
  });
  it("report: pointing at the link first is praised with where it really goes", () => {
    const r = run("m1-order-report", [ev("linkHovered", { id: "m-docshare", linkId: "sign", href: "https://northfield-supplies.docshare-login.example/sign-in" }), ev("mailReported", { id: "m-docshare", as: "phishing" })]);
    expectPass(r);
    expect(reasonOf(r)).toMatch(/docshare-login\.example/);
  });
});

/* ── UAT 18 Dec: a wrong email on the To/Cc/Bcc steps is kept back ── */

describe("lesson 2: Send keeps a wrong email back, draft open", () => {
  const recount = { subject: "Recount bay C", own: "Hi Sarah, could you recount the pallets in bay C today?" };
  const preview = (raw: SimEvent): SendPreview => {
    const { type: _t, t: _n, ...rest } = raw;
    return rest as unknown as SendPreview;
  };
  const hold = (id: string, raw: SimEvent[], draft: SimEvent) => step(id).holdSend!(ctx(raw), preview(draft));

  it("every To/Cc/Bcc step holds a wrong email back", () => {
    for (const s of ADDRESS_DO.steps) expect((s as SimStep).holdSend, s.id).toBeTypeOf("function");
  });
  it("the tester's case: Daniel typed into Cc by hand is kept back, saying to pick him from the list", () => {
    const raw = [...picked("d1", "to", ADDR.sarah), typed("d1", "cc", ADDR.daniel, ADDR.daniel)];
    const why = hold("m1-addr-cc", raw, sent({ to: [ADDR.sarah], cc: [ADDR.daniel], ...recount }));
    expect(why).toMatch(/^Not sent yet\./);
    expect(why).toMatch(/take Daniel off/);
    /* the step then says the same, and nothing was sent */
    expectFail(run("m1-addr-cc", [...raw, ev("sendHeld", { draftId: "d1", reason: why })]), /Not sent yet/, /choose Daniel from the list/);
  });
  it("the tester's case: Daniel taken off and picked from the list then goes, and passes", () => {
    const raw = [...picked("d1", "to", ADDR.sarah), typed("d1", "cc", ADDR.daniel, ADDR.daniel), ev("sendHeld", { draftId: "d1", reason: "Not sent yet." }), ev("recipientRemoved", { field: "cc", address: ADDR.daniel, draftId: "d1" }), ...picked("d1", "cc", ADDR.daniel)];
    expect(hold("m1-addr-cc", raw, sent({ to: [ADDR.sarah], cc: [ADDR.daniel], ...recount }))).toBeNull();
    expectPass(run("m1-addr-cc", [...raw, sent({ to: [ADDR.sarah], cc: [ADDR.daniel], ...recount })]));
  });
  it("the right email from the start is never held", () => {
    const raw = [...picked("d1", "to", ADDR.sarah), ...picked("d1", "cc", ADDR.daniel)];
    expect(hold("m1-addr-cc", raw, sent({ to: [ADDR.sarah], cc: [ADDR.daniel], ...recount }))).toBeNull();
  });
  it("other wrong emails are held too: Daniel in To, the other Daniel, no subject", () => {
    expect(hold("m1-addr-cc", picked("d1", "to", ADDR.sarah, ADDR.daniel), sent({ to: [ADDR.sarah, ADDR.daniel], ...recount }))).toMatch(/Daniel is in To/);
    expect(hold("m1-addr-cc", [...picked("d1", "to", ADDR.sarah), ...picked("d1", "cc", ADDR.danielPrice)], sent({ to: [ADDR.sarah], cc: [ADDR.danielPrice], ...recount }))).toMatch(/Daniel Price/);
    expect(hold("m1-addr-cc", [...picked("d1", "to", ADDR.sarah), ...picked("d1", "cc", ADDR.daniel)], sent({ to: [ADDR.sarah], cc: [ADDR.daniel], subject: "", own: recount.own }))).toMatch(/no subject/);
  });
  it("a Reply in place of New mail is held, and told to discard it", () => {
    expect(hold("m1-addr-cc", picked("d1", "to", ADDR.sarah), sent({ mode: "reply", inReplyTo: "m1-daniel-recount", to: [ADDR.sarah], cc: [ADDR.daniel], ...recount }))).toMatch(/New mail.*Press Discard on this one first/);
  });
});

describe("lesson 2 in the practice Outlook: one reply from Sarah, only once it is right", () => {
  it("a hand-typed Daniel is not sent (draft stays open, no reply); picked from the list it goes, and Sarah answers once", () => {
    const s0 = step("m1-addr-cc");
    let st: SimState = freshState({ fs: northfieldFs(), open: [], desktopIcons: [] });
    const pc = ensure({ fs: st.fs, mail: st.mail }, s0.seed!.needs!, NOW);
    st = { ...st, fs: pc.fs, mail: pc.mail };
    const log: SimEvent[] = [];
    let clock = NOW;
    const ctl = createController(
      () => st,
      (fn) => {
        st = fn(st);
      },
      (e: EventInput) => log.push({ t: log.length + 1, ...(e as object) } as SimEvent),
      () => clock,
    );
    ctl.mail.holdSend((d) => s0.holdSend!(ctx(log, st.mail), d));
    const w = ctl.mail.open();
    const pick = (field: "to" | "cc", text: string, address: string) => {
      ctl.mail.setInput(w, field, text);
      const p = st.mail.contacts.find((c) => c.address === address)!;
      ctl.mail.addRecipient(w, field, p, "suggestion");
    };
    ctl.mail.compose(w, "new");
    pick("to", "sar", ADDR.sarah);
    ctl.mail.setInput(w, "cc", ADDR.daniel);
    ctl.mail.commitTyped(w, "cc");
    ctl.mail.updateCompose(w, { subject: "Recount bay C" });
    ctl.mail.typeBody(w, "Hi Sarah, could you recount the pallets in bay C today?");
    const olOf = () => st.apps[w] as { compose: { id: string; cc: { address: string }[] } | null };

    ctl.mail.send(w);
    expect(log.some((e) => e.type === "mailSent")).toBe(false);
    expect(log.find((e) => e.type === "sendHeld")?.reason).toMatch(/take Daniel off/);
    expect(olOf().compose?.cc.map((r) => r.address)).toEqual([ADDR.daniel]); // the draft is still open, as it was
    expect(st.mail.pending).toHaveLength(0);

    ctl.mail.removeRecipient(w, "cc", ADDR.daniel);
    pick("cc", "dan", ADDR.daniel);
    ctl.mail.send(w);
    expect(log.filter((e) => e.type === "mailSent")).toHaveLength(1);
    expect(olOf().compose).toBeNull();
    expectPass(s0.check(ctx(log, st.mail)));
    clock += 60_000;
    ctl.mail.tick();
    expect(st.mail.messages.filter((m) => m.from.address === ADDR.sarah && /bay C/.test(m.subject) && m.folder === "inbox")).toHaveLength(1);
  });
});

/* ── UAT 18 Dec follow-up: every other Module 1 email step holds a wrong one too ── */

describe("lessons 3 and 4: Send keeps a wrong email back, draft open", () => {
  const preview = (raw: SimEvent): SendPreview => {
    const { type: _t, t: _n, ...rest } = raw;
    return rest as unknown as SendPreview;
  };
  const hold = (id: string, draft: SimEvent, raw: SimEvent[] = []) => step(id).holdSend!(ctx(raw), preview(draft));
  const sarah = { mode: "reply", inReplyTo: "m-sarah-4417", to: [ADDR.sarah] };
  const ts = { to: [ADDR.priya], subject: "Timesheet 23-11-2026", own: "Hi Priya, last week's timesheet is attached." };

  it("every Module 1 step that sends an email holds a wrong one", () => {
    const sends = [...ADDRESS_DO.steps, ...REPLY_DO.steps, ...FILES_DO.steps].filter((s) => s.id !== "m1-files-save");
    expect(sends).toHaveLength(11);
    for (const s of sends) expect((s as SimStep).holdSend, s.id).toBeTypeOf("function");
  });
  it("Sarah: a message that leaves out Tom's invoice is kept back, saying what to add; once added it goes and passes", () => {
    const why = hold("m1-reply-sarah", sent({ ...sarah, own: "Thanks Sarah, I've seen this. I'll check it." }));
    expect(why).toMatch(/^Not sent yet. Your message does not say it is against Tom's invoice/);
    expect(why).not.toMatch(/Discard/);
    expectFail(run("m1-reply-sarah", [ev("sendHeld", { draftId: "d1", reason: why })]), /Not sent yet/);
    const good = sent({ ...sarah, own: "Thanks Sarah, I've seen this. I'll check it against Tom's invoice." });
    expect(hold("m1-reply-sarah", good)).toBeNull();
    expectPass(run("m1-reply-sarah", [ev("sendHeld", { draftId: "d1", reason: why }), good]));
  });
  it("the wrong button, or an answer to the wrong email, is kept back with nothing sent, and told to discard it", () => {
    const own = "Thanks Sarah, I'll check it against Tom's invoice.";
    const all = hold("m1-reply-sarah", sent({ ...sarah, mode: "replyAll", cc: [ADDR.daniel], own }));
    expect(all).toMatch(/You pressed Reply all, so Daniel would get it too/);
    expect(all).toMatch(/Press Discard on this one first.$/);
    expect(hold("m1-reply-all", sent({ mode: "reply", inReplyTo: "m1-kent-thursday", to: [ADDR.imran], own: "Hello Imran, by 7am on Thursday." }))).toMatch(/only Imran would get it.*Press Discard/);
    expect(hold("m1-reply-sarah", sent({ ...sarah, inReplyTo: "m-sarah-dn", own }))).toMatch(/That answers "Delivery note DN-77790".*Press Discard on this one first/);
  });
  it("timesheet: the wrong week is kept back, saying to take it off and attach the right one", () => {
    const why = hold("m1-files-timesheet", sent({ ...ts, attachments: ["Timesheet 16-11-2026.xlsx"] }));
    expect(why).toMatch(/^Not sent yet. That is the timesheet for the week of 16 November/);
    expect(why).toMatch(/Take it off \(the small x on it\), then attach Timesheet 23-11-2026, from Documents > Timesheets, and press Send\.$/);
    expect(hold("m1-files-timesheet", sent({ ...ts }))).toBe("Not sent yet. Nothing is attached yet. Attach Timesheet 23-11-2026, from Documents > Timesheets, then press Send.");
    expect(hold("m1-files-timesheet", sent({ ...ts, attachments: ["Timesheet 23-11-2026.xlsx"] }))).toBeNull();
  });
  it("Daniel's timesheet and Imran's letter: the wrong file is kept back; the right one goes", () => {
    const d = { mode: "reply", inReplyTo: "m1-daniel-ts14", to: [ADDR.daniel], own: "Hi Daniel, here it is, attached." };
    expect(hold("m1-files-reply-attach", sent({ ...d, attachments: ["Timesheet 23-11-2026.xlsx"] }))).toMatch(/^Not sent yet. That is last week's timesheet.*Take it off/);
    expect(hold("m1-files-reply-attach", sent({ ...d, attachments: ["Timesheet 14-11-2026.txt"] }))).toBeNull();
    const letter = { to: [ADDR.imran], subject: "Your letter", own: "Hello Imran, here is a copy of our letter, attached." };
    expect(hold("m1-files-letter", sent({ ...letter, attachments: ["Letter to Oak Street Deli.pdf"] }))).toMatch(/data breach.*Take it off/);
    expect(hold("m1-files-letter", sent({ ...letter, attachments: ["Letter to Kent Bakery.pdf"] }))).toBeNull();
  });
  it("forward: the invoice taken off is kept back, and told to discard and forward again", () => {
    const why = hold("m1-forward", sent({ mode: "forward", forwardOf: "m-tom-invoice", to: [ADDR.priya], attachments: [], own: "Hi Priya, here is Tom's invoice." }), picked("d1", "to", ADDR.priya));
    expect(why).toMatch(/^Not sent yet. The invoice has been taken off this one, so Priya would not get it. Press Discard on this one/);
  });
  it("a wrong email that was really sent (no hold) still gets the old wording", () => {
    expectFail(run("m1-files-timesheet", [sent({ ...ts, attachments: ["Timesheet 16-11-2026.xlsx"] })]), /Send it again with Timesheet 23-11-2026/);
  });
});

describe("lesson 4 in the practice Outlook: the wrong file is not sent, the right one gets one answer", () => {
  function play() {
    const s0 = step("m1-files-timesheet");
    let st: SimState = freshState({ fs: northfieldFs(), open: [], desktopIcons: [] });
    const pc = ensure({ fs: st.fs, mail: st.mail }, s0.seed!.needs!, NOW);
    st = { ...st, fs: pc.fs, mail: pc.mail };
    const log: SimEvent[] = [];
    const clock = { now: NOW };
    const ctl = createController(
      () => st,
      (fn) => {
        st = fn(st);
      },
      (e: EventInput) => log.push({ t: log.length + 1, ...(e as object) } as SimEvent),
      () => clock.now,
    );
    ctl.mail.holdSend((d) => s0.holdSend!(ctx(log, st.mail), d));
    const w = ctl.mail.open();
    ctl.mail.compose(w, "new");
    ctl.mail.addRecipient(w, "to", st.mail.contacts.find((c) => c.address === ADDR.priya)!, "suggestion");
    ctl.mail.updateCompose(w, { subject: "Timesheet 23-11-2026" });
    ctl.mail.typeBody(w, "Hi Priya, last week's timesheet is attached.");
    const file = (name: string) => findByPath(st.fs, `Documents/Timesheets/${name}`)!.id;
    const compose = () => (st.apps[w] as { compose: { id: string; attachments: { id: string; name: string }[] } | null }).compose;
    return { s0, ctl, w, log, clock, file, compose, mail: () => st.mail };
  }
  const priyaAnswers = (m: MailState) => m.messages.filter((x) => x.folder === "inbox" && x.from.address === ADDR.priya && x.id.startsWith("m-priya-thanks"));

  it("the wrong week is held with the draft open; swapped for the right one it goes, and Priya answers once", () => {
    const p = play();
    p.ctl.mail.attachNode(p.w, p.file("Timesheet 16-11-2026.xlsx"));
    p.ctl.mail.send(p.w);
    expect(p.log.some((e) => e.type === "mailSent")).toBe(false);
    expect(p.log.find((e) => e.type === "sendHeld")?.reason).toMatch(/week of 16 November/);
    expect(p.compose()?.attachments.map((a) => a.name)).toEqual(["Timesheet 16-11-2026.xlsx"]);
    expect(p.mail().pending).toHaveLength(0);

    p.ctl.mail.removeAttachment(p.w, p.compose()!.attachments[0].id);
    p.ctl.mail.attachNode(p.w, p.file("Timesheet 23-11-2026.xlsx"));
    p.ctl.mail.send(p.w);
    expect(p.log.filter((e) => e.type === "mailSent")).toHaveLength(1);
    expect(p.compose()).toBeNull();
    expectPass(p.s0.check(ctx(p.log, p.mail())));
    p.clock.now += 60_000;
    p.ctl.mail.tick();
    expect(priyaAnswers(p.mail())).toHaveLength(1);
  });
  it("a held draft is cleared when the step is put back (and by Do it for me): no stray copy in Drafts", () => {
    const p = play();
    p.ctl.mail.attachNode(p.w, p.file("Timesheet 16-11-2026.xlsx"));
    p.ctl.mail.send(p.w);
    const id = p.compose()!.id;
    /* clicking away parks it in Drafts, as Outlook does */
    p.ctl.mail.compose(p.w, "new");
    expect(p.mail().messages.some((m) => m.id === id && m.folder === "drafts")).toBe(true);
    p.ctl.mail.dropHeld();
    expect(p.mail().messages.some((m) => m.id === id)).toBe(false);
    /* and a held draft still open in its window goes too */
    const q = play();
    q.ctl.mail.attachNode(q.w, q.file("Timesheet 16-11-2026.xlsx"));
    q.ctl.mail.send(q.w);
    expect(q.compose()).not.toBeNull();
    q.ctl.mail.dropHeld();
    expect(q.compose()).toBeNull();
    expect(q.mail().messages.filter((m) => m.folder === "drafts")).toHaveLength(0);
  });
  it("a draft that was held, put right and sent stays in Sent Items", () => {
    const p = play();
    p.ctl.mail.attachNode(p.w, p.file("Timesheet 16-11-2026.xlsx"));
    p.ctl.mail.send(p.w);
    p.ctl.mail.removeAttachment(p.w, p.compose()!.attachments[0].id);
    p.ctl.mail.attachNode(p.w, p.file("Timesheet 23-11-2026.xlsx"));
    const id = p.compose()!.id;
    p.ctl.mail.send(p.w);
    p.ctl.mail.dropHeld();
    expect(p.mail().messages.find((m) => m.id === id)?.folder).toBe("sent");
  });
});

/* every lesson's Do it is in the module, in order */
it("lessons line up with their Do it", () => {
  expect([READ_DO, ADDRESS_DO, REPLY_DO, FILES_DO, ORDER_DO].every((d) => d.steps.every((s) => (s as SimStep).kind === "sim"))).toBe(true);
});
