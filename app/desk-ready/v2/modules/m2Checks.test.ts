import { describe, expect, it } from "vitest";
import type { CheckResult, SimEvent, StepCtx } from "../shell/sim";
import { ensure } from "../win11/ensure";
import { northfieldFs, northfieldMail } from "../win11/seed";
import { DEFAULT_SIGS, SIGNATURE, applyMail, saveSignature, type MailState } from "../win11/outlook/mail";
import { MAIL_ACTIONS } from "../win11/outlook/perform";
import { ADDR, apologyReason, blameReason, editDistance, greetingOf, greetReason, middleOf, mostlyCopied, shoutReason, signOffOf, signOffReason, sigReason } from "./m2Checks";
import { M2_DO, M2_MAIL, M2_RULES, M2_SIM_STEPS, NEW_PHONE, OLD_PHONE, SIG_WANT } from "./m2Steps";
import { M1_SIM_STEPS } from "./m1Steps";
import { createController, freshState } from "../win11/controller";
import type { EventInput, SendPreview, SimState } from "../win11/types";

/* Module 2's checks: every careless attempt refused with a reason that
 * names what is missing and where; every decent email, in several natural
 * wordings, accepted. */

const NOW = Date.now();
const step = (id: string) => M2_SIM_STEPS.find((s) => s.id === id)!;

function computer() {
  let pc = { fs: northfieldFs(), mail: northfieldMail(NOW) };
  for (const s of M2_SIM_STEPS) if (s.seed?.needs) pc = ensure(pc, s.seed.needs, NOW);
  return pc;
}
const MAIL = computer().mail;
const NEW_SIG_TEXT = `Jordan Miles\nOffice Administrator | Northfield Supplies\n${NEW_PHONE}`;
const withNewSig = (m: MailState) => applyMail(m, { type: "setSignatures", sigs: saveSignature(m, "Jordan Miles", { name: "Jordan Miles", text: NEW_SIG_TEXT }, true, true).sigs }).mail;

let tick = 0;
const ev = (type: string, x: Record<string, unknown> = {}): SimEvent => ({ t: ++tick, type, ...x });
const ctx = (raw: SimEvent[], mail: MailState = MAIL): StepCtx => ({ events: [], raw, mail });
const run = (id: string, raw: SimEvent[], mail?: MailState): CheckResult => step(id).check(ctx(raw, mail));
const reasonOf = (r: CheckResult) => (r.status === "fail" ? r.reason : r.status === "pending" ? (r.nudge ?? "") : (r.note ?? ""));

interface S {
  mode?: string;
  to?: string[];
  cc?: string[];
  bcc?: string[];
  subject?: string;
  own?: string;
  sig?: string;
  attachments?: string[];
  inReplyTo?: string;
  forwardOf?: string;
}
let draft = 0;
function sent(x: S): SimEvent {
  const own = x.own ?? "";
  const sig = x.sig === undefined ? SIGNATURE : x.sig;
  return ev("mailSent", { id: `d${++draft}`, mode: x.mode ?? "new", to: x.to ?? [], cc: x.cc ?? [], bcc: x.bcc ?? [], subject: x.subject ?? "", body: sig ? `${own}\n\n${sig}` : own, ownBody: own, attachments: x.attachments ?? [], inReplyTo: x.inReplyTo, forwardOf: x.forwardOf });
}
const pass_ = (r: CheckResult) => expect(r.status, reasonOf(r)).toBe("pass");
const fail_ = (r: CheckResult, ...says: (string | RegExp)[]) => {
  expect(r.status, `expected a refusal, got ${r.status}: ${reasonOf(r)}`).toBe("fail");
  for (const s of says) expect(reasonOf(r)).toMatch(s);
};

/* the emails each step is about */
const tom = (subject: string, own: string) => sent({ to: [ADDR.tom], subject, own });
const replyTo = (id: string, to: string[], own: string, subject = "RE: x", extra: Partial<S> = {}) => sent({ mode: "reply", to, inReplyTo: id, own, subject, ...extra });

/* ── the step data ─────────────────────────────────────────────────── */

describe("Module 2 step data", () => {
  it("has five lessons of four steps, each a real simulator task", () => {
    expect(M2_DO.map((d) => d.steps.length)).toEqual([4, 4, 4, 4, 4]);
    expect(M2_SIM_STEPS.length).toBe(20);
  });
  it("every step that starts the simulator opens Outlook on the remembered computer", () => {
    for (const s of M2_SIM_STEPS) {
      if (!s.seed) continue;
      expect(s.seed.open, s.id).toEqual(["outlook"]);
      expect(s.seed.fs, s.id).toBeUndefined();
      expect(s.seed.needs, s.id).toBeDefined();
    }
    expect(M2_SIM_STEPS.filter((s) => !s.seed).map((s) => s.id)).toEqual(["m2-sig-edit"]);
  });
  it("every Do it for me uses actions the simulator really has", () => {
    for (const s of M2_SIM_STEPS) {
      expect(s.perform.length, s.id).toBeGreaterThan(0);
      for (const p of s.perform) expect(MAIL_ACTIONS.has(p.action), `${s.id}: ${p.action}`).toBe(true);
    }
  });
  it("copy is plain: no em-dashes, two hints, past-tense Do it for me", () => {
    for (const d of M2_DO) expect(d.intro).not.toMatch(/—/);
    for (const s of M2_SIM_STEPS) {
      for (const t of [s.say, ...s.hints, s.didIt, s.done]) expect(t, s.id).not.toMatch(/—/);
      expect(s.didIt, s.id).toMatch(/^I /);
    }
  });
  it("ensure puts every email, person and file the steps name on the computer", () => {
    for (const m of Object.values(M2_MAIL)) expect(MAIL.messages.some((x) => x.id === m.id), m.id).toBe(true);
    for (const a of [ADDR.priyaSharma, ADDR.allStaff]) expect(MAIL.contacts.some((c) => c.address === a), a).toBe(true);
    expect(MAIL.messages.some((x) => x.id === "m-kentflour")).toBe(true);
  });
  it("Do it for me's own emails pass their own checks", () => {
    for (const s of M2_SIM_STEPS) {
      const typed = s.perform.filter((p) => p.action === "typeBody").map((p) => p.arg as string);
      if (!typed.length || s.id === "m2-ask-two") continue;
      const p = s.perform;
      const mode = p.some((x) => x.action === "reply") ? "reply" : p.some((x) => x.action === "forward") ? "forward" : "new";
      const src = p.find((x) => x.action === mode)?.arg as string | undefined;
      const to = (p.filter((x) => x.action === "addRecipient").map((x) => (x.arg as { address: string }).address) as string[]).concat(mode === "reply" ? [MAIL.messages.find((m) => m.id === src)!.from.address === ADDR.me ? ADDR.imran : MAIL.messages.find((m) => m.id === src)!.from.address] : []);
      const subjSrc = MAIL.messages.find((m) => m.id === src)?.subject ?? "";
      const subject = (p.find((x) => x.action === "typeSubject")?.arg as string) ?? (mode === "reply" ? `RE: ${subjSrc}` : `FW: ${subjSrc}`);
      const attachments = p.filter((x) => x.action === "attachFile").map((x) => (x.arg as string).split("/").pop()!);
      const mail = s.id === "m2-sig-customer" ? withNewSig(MAIL) : MAIL;
      const r = run(s.id, [sent({ mode, to, subject, own: typed.join(""), attachments, inReplyTo: mode === "reply" ? src : undefined, forwardOf: mode === "forward" ? src : undefined, sig: s.id === "m2-sig-customer" ? NEW_SIG_TEXT : SIGNATURE })], mail);
      pass_(r);
    }
  });
});

/* ── the reading helpers ───────────────────────────────────────────── */

describe("reading an email", () => {
  it("finds the greeting and who it names", () => {
    expect(greetingOf("Hi Priya,\nYes he is.")).toMatchObject({ word: "Hi", name: "Priya" });
    expect(greetingOf("Dear Ms Sharma,\nCould you...")).toMatchObject({ word: "Dear", name: "Ms Sharma" });
    expect(greetingOf("Good morning everyone,")).toMatchObject({ word: "Good morning", name: "everyone" });
    expect(greetingOf("Hi Priya, yes, Daniel is in.")).toMatchObject({ name: "Priya" });
    expect(greetingOf("Hello,\nCould you add...")).toMatchObject({ word: "Hello", name: "" });
    expect(greetingOf("Daniel is in on Friday.")).toBeNull();
  });
  it("finds the sign-off and the name, in the ways people write it", () => {
    expect(signOffOf("Hi\nYes.\nKind regards,\nJordan")).toEqual({ phrase: "Kind regards", name: "Jordan" });
    expect(signOffOf("Hi\nYes.\nThanks, Jordan")).toEqual({ phrase: "Thanks", name: "Jordan" });
    expect(signOffOf("Hi\nYes.\nMany thanks\nJordan Miles")).toEqual({ phrase: "Many thanks", name: "Jordan Miles" });
    expect(signOffOf("Hi Sarah, yes I can do 2pm. Thanks, Jordan")).toEqual({ phrase: "Thanks", name: "Jordan" });
    expect(signOffOf("Hi\nThanks for checking")).toBeNull();
    expect(signOffOf("Hi\nYes.\nKind regards,")).toEqual({ phrase: "Kind regards", name: "" });
    expect(signOffOf("Hi\nYes.\nThanks,\nDave")).toEqual({ phrase: "Thanks", name: "Dave" });
  });
  it("takes the greeting and sign-off away to leave the message", () => {
    expect(middleOf("Hi Priya,\nYes, he is in.\nThanks,\nJordan")).toBe("Yes, he is in.");
    expect(middleOf("Hi Priya, yes, he is in. Thanks, Jordan")).toBe("yes, he is in.");
    expect(middleOf("Hi Priya,\nThanks,\nJordan")).toBe("");
  });
  it("tells a misspelt name by a letter or two", () => {
    expect(editDistance("Prya", "Priya")).toBe(1);
    expect(editDistance("Sharma", "Shah")).toBe(3);
  });
  it("hears shouting, but not ordinary capitals", () => {
    expect(shoutReason("URGENT!!!", "subject")).toMatch(/URGENT.*capital letters/);
    expect(shoutReason("Please read this!!", "message")).toMatch(/!!/);
    expect(shoutReason("Invoice HP-2291: VAT and PDF", "subject")).toBeNull();
    expect(shoutReason("Could you reply ASAP?", "message")).toBeNull();
  });
  it("hears blame, but not a plain fact", () => {
    expect(blameReason("You still haven't paid this.", "Imran")).toMatch(/blame/);
    expect(blameReason("Why haven't you answered?", "Imran")).toMatch(/blame/);
    expect(blameReason("As I said last week, it is due.", "Imran")).toMatch(/blame/);
    expect(blameReason("We haven't received payment yet. Could you check?", "Imran")).toBeNull();
  });
  it("wants sorry once, without putting yourself down", () => {
    expect(apologyReason("The right one is attached.", "I sent the wrong week")).toMatch(/does not say sorry/);
    expect(apologyReason("Sorry sorry sorry, here it is.", "x")).toMatch(/3 times/);
    expect(apologyReason("Sorry, I'm useless at this.", "x")).toMatch(/useless/);
    expect(apologyReason("Apologies, I sent the wrong week.", "x")).toBeNull();
  });
  it("spots a job pasted back word for word, not an email that shares a few words", () => {
    const job = "This morning's delivery from Harlow Packaging, order 4452, came in with 3 boxes crushed. The rest is fine. Could you let Tom know?";
    expect(mostlyCopied(`Hi Tom,\n${job}`, [job])).toBe(true);
    expect(mostlyCopied("Hi Tom,\nOrder 4452 came in this morning with 3 boxes crushed. Could you let me know what you can do?", [job])).toBe(false);
  });
});

/* ── 1. subject lines ──────────────────────────────────────────────── */

describe("lesson 1: a subject line that says what is inside", () => {
  const body = "Hi Tom,\nOrder 4452 came in this morning with 3 boxes crushed. Could you let me know what you can do?\nThanks,\nJordan";
  it("accepts good subjects and messages in several wordings", () => {
    for (const subj of ["Order 4452: 3 boxes crushed", "Damaged boxes on order 4452", "4452 - three boxes arrived crushed", "Order 4452 delivered damaged"]) pass_(run("m2-subj-damaged", [tom(subj, body)]));
    pass_(run("m2-subj-damaged", [tom("Order 4452 damaged", "Hello Tom, three of the boxes on order 4452 were crushed when they arrived today. Can you help?")]));
    pass_(run("m2-subj-damaged", [tom("Order 4452 damaged", "Tom, 3 boxes in today's delivery came in damaged, the rest are fine.")]));
  });
  it("refuses a shouting, vague or half subject, saying what is missing", () => {
    fail_(run("m2-subj-damaged", [tom("URGENT!!!", body)]), /URGENT.*shouting/);
    fail_(run("m2-subj-damaged", [tom("Problem", body)]), /"Problem" but does not say which order, 4452 and say what is wrong/);
    fail_(run("m2-subj-damaged", [tom("Order 4452", body)]), /does not say what is wrong/);
    fail_(run("m2-subj-damaged", [tom("Hi Tom", body)]), /starts with a greeting/);
    fail_(run("m2-subj-damaged", [tom("", body)]), /There is no subject/);
    fail_(run("m2-subj-damaged", [tom("Order 4425: boxes crushed", body)]), /It is 4452/);
    fail_(run("m2-subj-damaged", [tom("Order 4452 arrived today from Harlow Packaging with three boxes in it that were crushed flat by the driver", body)]), /words long/);
  });
  it("refuses an empty body, a greeting alone, a wrong number and a pasted job", () => {
    fail_(run("m2-subj-damaged", [tom("Order 4452: 3 boxes crushed", "")]), /message is empty/);
    fail_(run("m2-subj-damaged", [tom("Order 4452: 3 boxes crushed", "Hi Tom,")]), /only a greeting/);
    fail_(run("m2-subj-damaged", [tom("Order 4452: 3 boxes crushed", "Hi Tom,\nOrder 4452 came with 4 boxes crushed.")]), /Sarah counted 3/);
    fail_(run("m2-subj-damaged", [tom("Order 4452: 3 boxes crushed", `Hi Tom,\n${M2_MAIL.sarah4452.body.split("\n\n")[1]}`)]), /copied word for word/);
  });
  it("refuses the right words sent to the wrong person", () => {
    fail_(run("m2-subj-damaged", [sent({ to: [ADDR.sarah], subject: "Order 4452: 3 boxes crushed", own: body })]), /Tom Hale is not on it/);
    fail_(run("m2-subj-damaged", [sent({ to: [ADDR.tom, ADDR.daniel], subject: "Order 4452: 3 boxes crushed", own: body })]), /Daniel Okafor should not be on this one/);
  });

  const emma = (subject: string, own = "Hi Emma,\nCould I have 21 to 23 December off, please?\nThanks,\nJordan") => sent({ to: [ADDR.emma], subject, own });
  it("holiday: the subject must say what it is and give the dates", () => {
    for (const s of ["Holiday request: 21 to 23 December", "Annual leave 21-23 Dec", "Time off 21st to 23rd December", "Days off: 21/12 to 23/12"]) pass_(run("m2-subj-holiday", [emma(s)]));
    fail_(run("m2-subj-holiday", [emma("Holiday request")]), /give the first day, 21 December, give the last day, 23 December and say the month/);
    fail_(run("m2-subj-holiday", [emma("21 to 23 December")]), /say what it is/);
    fail_(run("m2-subj-holiday", [emma("Christmas")]), /does not say what it is/);
  });

  const bayc = (subject: string, own = "Hi Sarah,\nYes, the recount is on the stock sheet now.") => replyTo("m2-sarah-bayc", [ADDR.sarah], own, subject);
  it("a reply keeps its subject", () => {
    pass_(run("m2-subj-keep", [bayc("RE: Bay C recount")]));
    pass_(run("m2-subj-keep", [bayc("RE: Bay C recount", "Yep, all done and on the sheet.")]));
    fail_(run("m2-subj-keep", [bayc("Done")]), /changed the subject to "Done".*RE: Bay C recount/);
    fail_(run("m2-subj-keep", [bayc("")]), /subject is empty/);
    fail_(run("m2-subj-keep", [sent({ to: [ADDR.sarah], subject: "Bay C recount", own: "Hi Sarah, yes it is done." })]), /brand new email.*press Reply/);
    fail_(run("m2-subj-keep", [bayc("RE: Bay C recount", "Hi Sarah,\nI will look at it later.")]), /answer her question/);
  });

  const flour = (subject: string, own = "Hi Sarah,\nKent Flour Mills are bringing 40 sacks of flour on Thursday morning. Can the warehouse take them?") => sent({ to: [ADDR.sarah], subject, own });
  it("a new topic gets a new email with its own subject", () => {
    pass_(run("m2-subj-new", [flour("Flour delivery on Thursday morning")]));
    pass_(run("m2-subj-new", [flour("Kent Flour delivery Thurs", "Sarah, could we take forty sacks of flour on Thursday between 7 and 9?")]));
    fail_(run("m2-subj-new", [replyTo("m2-sarah-bayc", [ADDR.sarah], "Hi Sarah, 40 sacks of flour come on Thursday. Can we take them?", "RE: Bay C recount")]), /That was a Reply.*New mail/);
    fail_(run("m2-subj-new", [flour("Flour")]), /say which day, Thursday/);
    fail_(run("m2-subj-new", [flour("Flour on Thursday", "Hi Sarah, 14 sacks of flour come on Thursday. Can we take them?")]), /40 sacks/);
    fail_(run("m2-subj-new", [flour("Flour on Thursday", "Hi Sarah, 40 sacks of flour come on Thursday.")]), /does not ask for anything clearly/);
  });
});

/* ── 2. greetings ──────────────────────────────────────────────────── */

describe("lesson 2: greetings that fit the reader", () => {
  const priya = (own: string) => replyTo("m2-priya-friday", [ADDR.priya], own, "RE: Is Daniel in on Friday?");
  it("a colleague: Hi and her name, in any of the usual ways", () => {
    for (const g of ["Hi Priya,\nYes, Daniel is in all day on Friday.", "Hello Priya,\nHe is in on Friday.", "Good morning Priya, yes he's in all day Friday.", "Dear Priya,\nYes, he will be in.", "Hi Priya\nYep, he's in all day."]) pass_(run("m2-greet-colleague", [priya(g)]));
  });
  it("a colleague: refuses no greeting, a casual one, the wrong name and a misspelt one", () => {
    fail_(run("m2-greet-colleague", [priya("Yes, Daniel is in on Friday.")]), /starts straight in/);
    fail_(run("m2-greet-colleague", [priya("Priya, yes he is in.")]), /abrupt/);
    fail_(run("m2-greet-colleague", [priya("Hey Priya,\nYes he is in.")]), /"Hey" is fine with friends/);
    fail_(run("m2-greet-colleague", [priya("Hiya mate!!\nYes he is in.")]), /too casual/);
    fail_(run("m2-greet-colleague", [priya("Hi Sarah,\nYes he is in.")]), /says Sarah, but this email goes to Priya/);
    fail_(run("m2-greet-colleague", [priya("Hi Jordan,\nYes he is in.")]), /that is you/);
    fail_(run("m2-greet-colleague", [priya("Hi Prya,\nYes he is in.")]), /it is Priya, not Prya/);
    fail_(run("m2-greet-colleague", [priya("Hi,\nYes he is in.")]), /no name/);
    fail_(run("m2-greet-colleague", [priya("Dear Sir or Madam,\nYes he is in.")]), /You know her name/);
    fail_(run("m2-greet-colleague", [priya("Hi Priya,\nNo, he's not in on Friday.")]), /in all day on Friday/);
  });

  const sharma = (own: string, to: string[] = [ADDR.priyaSharma], subject = "November statement") => sent({ to, subject, own });
  it("someone you have not met: Dear and her title and surname", () => {
    for (const g of ["Dear Ms Sharma,", "Dear Priya Sharma,", "Dear Mrs Sharma,", "Good morning Ms Sharma,", "Hello Ms Sharma,", "Dear Priya,"]) pass_(run("m2-greet-formal", [sharma(`${g}\nCould you send me a copy of our November statement, please?\nKind regards,\nJordan Miles`)]));
    fail_(run("m2-greet-formal", [sharma("Hi Priya,\nCould you send our November statement?")]), /has never met you.*Dear Ms Sharma/);
    fail_(run("m2-greet-formal", [sharma("Hello Priya,\nCould you send our November statement?")]), /Dear and her title and surname/);
    fail_(run("m2-greet-formal", [sharma("Dear Ms Shah,\nCould you send our November statement?")]), /it is Sharma, not Shah/);
    fail_(run("m2-greet-formal", [sharma("Dear Sir or Madam,\nCould you send our November statement?")]), /You know her name/);
    fail_(run("m2-greet-formal", [sharma("Dear Ms Sharma,\nCould you send our November statement?", [ADDR.priya])]), /Priya Shah.*not Priya Sharma/);
    fail_(run("m2-greet-formal", [sharma("Dear Ms Sharma,\nI need our statement.", undefined, "Statement")]), /say which month, November/);
  });

  const all = (own: string) => sent({ to: [ADDR.allStaff], subject: "Office closes at 3pm on 24 December", own });
  it("a group: everyone at once", () => {
    for (const g of ["Hi everyone,", "Hello all,", "Hi team,", "Dear all,", "Good morning everyone,", "Dear colleagues,"]) pass_(run("m2-greet-group", [all(`${g}\nThe office closes at 3pm on Thursday 24 December.`)]));
    pass_(run("m2-greet-group", [all("Hi all,\nWe close early on Christmas Eve, at 15:00.")]));
    fail_(run("m2-greet-group", [all("Hi Daniel,\nThe office closes at 3pm on 24 December.")]), /goes to everyone/);
    fail_(run("m2-greet-group", [all("Dear Sir or Madam,\nThe office closes at 3pm on 24 December.")]), /far too formal/);
    fail_(run("m2-greet-group", [all("Hey guys!!\nThe office closes at 3pm on 24 December.")]), /too casual/);
    fail_(run("m2-greet-group", [all("Hi everyone,\nThe office closes at 4pm on 24 December.")]), /closes at 3pm/);
    fail_(run("m2-greet-group", [all("Hi everyone,\nTHE OFFICE CLOSES AT 3PM ON 24 DECEMBER.")]), /capital letters/);
  });

  const kent = (own: string) => sent({ to: ["orders@kentflourmills.example"], subject: "Thursday's delivery: 10 sacks of wholemeal", own });
  it("an address with no name: a greeting that needs none", () => {
    for (const g of ["Hello,", "Good morning,", "Dear Sir or Madam,", "Dear Kent Flour Mills,", "Hello Kent Flour Mills team,", "Hi there,"]) pass_(run("m2-greet-noname", [kent(`${g}\nCould you add 10 sacks of wholemeal flour to Thursday's delivery, please?`)]));
    fail_(run("m2-greet-noname", [kent("Hi Kent,\nCould you add 10 sacks of wholemeal to Thursday's delivery?")]), /do not guess one/);
    fail_(run("m2-greet-noname", [kent("Dear John,\nCould you add 10 sacks of wholemeal to Thursday's delivery?")]), /do not guess one/);
    fail_(run("m2-greet-noname", [kent("Yo,\nCould you add 10 sacks of wholemeal to Thursday's delivery?")]), /too casual/);
    fail_(run("m2-greet-noname", [kent("Hello,\nCould you add 12 sacks of wholemeal to Thursday's delivery?")]), /10 sacks/);
    fail_(run("m2-greet-noname", [kent("Hello,\nCould you add 10 sacks of wholemeal, please?")]), /Thursday/);
  });
});

/* ── 3. say what you need ──────────────────────────────────────────── */

describe("lesson 3: say what you need, once", () => {
  const fac = (own: string, subject = "First floor printer needs toner") => sent({ to: ["facilities@northfieldsupplies.example"], subject, own });
  it("toner: which printer, what is wrong, a clear ask, by when, in a few lines", () => {
    pass_(run("m2-ask-toner", [fac("Hi Facilities team,\nThe printer on the first floor has run out of toner. Could you replace it by tomorrow morning?\nThanks,\nJordan")]));
    pass_(run("m2-ask-toner", [fac("Hello,\nPlease could someone put new toner in the 1st floor printer by first thing tomorrow?")]));
    pass_(run("m2-ask-toner", [fac("Hi team, the first floor printer is out of toner. Can it be replaced tomorrow morning please?")]));
    fail_(run("m2-ask-toner", [fac("Hi,\nThe printer has run out of toner. Could you replace it by tomorrow morning?")]), /say which printer/);
    fail_(run("m2-ask-toner", [fac("Hi,\nThe printer on the first floor has run out of toner. It needs replacing tomorrow morning.")]), /does not ask for anything clearly/);
    fail_(run("m2-ask-toner", [fac("Hi,\nThe first floor printer is out of toner. Could you replace it?")]), /say when you need it/);
    const story = "Hi,\nSo this morning I came in and was doing the usual checks and then I went upstairs to print the delivery notes for the drivers like I always do, and then the printer on the first floor would not print anything at all, and the little light was flashing, and I asked Sarah and she said it was probably the toner, so I had a look and it is out of toner. I tried shaking it but that did not work either, and I tried turning it off and on again too. Could you replace it by tomorrow morning?";
    fail_(run("m2-ask-toner", [fac(story)]), /words long/);
  });

  const sarah = (own: string) => replyTo("m2-sarah-flour", [ADDR.sarah], own, "RE: Flour this week?");
  it("facts: the supplier's numbers, exactly", () => {
    for (const t of ["Hi Sarah,\nIt's 40 sacks of plain flour, coming on Thursday between 7am and 9am.", "Hi Sarah, Kent Flour Mills are delivering 40 sacks on Thursday, between 07:00 and 09:00.", "Sarah, forty sacks, Thursday from 7 to 9 in the morning."]) pass_(run("m2-ask-facts", [sarah(t)]));
    fail_(run("m2-ask-facts", [sarah("Hi Sarah,\nIt's 14 sacks on Thursday between 7am and 9am.")]), /40 sacks/);
    fail_(run("m2-ask-facts", [sarah("Hi Sarah,\nIt's 40 sacks on Friday between 7am and 9am.")]), /says Thursday/);
    fail_(run("m2-ask-facts", [sarah("Hi Sarah,\nIt's 40 sacks on Thursday morning.")]), /say when it starts, 7am and say when it ends, 9am/);
    fail_(run("m2-ask-facts", [sent({ to: [ADDR.sarah], subject: "Flour", own: "Hi Sarah, 40 sacks on Thursday between 7am and 9am." })]), /brand new email.*Reply/);
  });

  const credit = (own: string, subject = "Order 4452: credit note for 3 boxes") => tom(subject, own);
  it("credit note: the order, how many, what you want, by when, as a question", () => {
    pass_(run("m2-ask-credit", [credit("Hi Tom,\nCould you send us a credit note for the 3 crushed boxes on order 4452, by Friday please?\nThanks,\nJordan")]));
    pass_(run("m2-ask-credit", [credit("Hi Tom,\nThanks for getting back to me. We'd like a credit note rather than new boxes, for the three crushed boxes on order 4452. Please could we have it by Friday?")]));
    pass_(run("m2-ask-credit", [credit("Dear Mr Hale, please can you issue a credit note for 3 boxes on order 4452 by Fri?", "Credit note: order 4452")]));
    fail_(run("m2-ask-credit", [credit("Hi Tom,\nCould you send a credit note for the boxes by Friday?")]), /say which order, 4452 and say how many boxes, 3/);
    fail_(run("m2-ask-credit", [credit("Hi Tom,\nCould you send a credit note for the 5 crushed boxes on order 4452 by Friday?")]), /It was 3 crushed boxes/);
    fail_(run("m2-ask-credit", [credit("Hi Tom,\nWe need a credit note for the 3 boxes on order 4452 by Friday.")]), /ask for anything clearly/);
  });

  const toPriya = (own: string, subject = "Invoice HP-2291 approved") => sent({ to: [ADDR.priya], subject, own });
  const toFac = (own: string, subject = "Fire door in bay 3 won't close") => sent({ to: ["facilities@northfieldsupplies.example"], subject, own });
  const P_OK = toPriya("Hi Priya,\nTom's invoice HP-2291 is approved, so you can pay it.");
  const F_OK = toFac("Hi Facilities team,\nThe fire door in bay 3 won't close again. Could you fix it today, please?");
  it("two jobs: two emails, in either order", () => {
    pass_(run("m2-ask-two", [P_OK, F_OK]));
    pass_(run("m2-ask-two", [F_OK, P_OK]));
    const r = run("m2-ask-two", [P_OK]);
    expect(r.status).toBe("pending");
    expect(reasonOf(r)).toMatch(/Now the one to the Facilities Team/);
  });
  it("two jobs: refuses one email to both, or either email carrying the other's job", () => {
    fail_(run("m2-ask-two", [sent({ to: [ADDR.priya, "facilities@northfieldsupplies.example"], subject: "Two things", own: "Hi both, HP-2291 is approved, and the fire door in bay 3 needs fixing today." })]), /went to Priya and the Facilities Team.*two emails/);
    fail_(run("m2-ask-two", [toPriya("Hi Priya,\nHP-2291 is approved. Also the fire door in bay 3 is broken.")]), /also talks about the fire door/);
    fail_(run("m2-ask-two", [toFac("Hi Facilities,\nThe fire door in bay 3 won't close. Could you fix it today? And HP-2291 is approved.")]), /also talks about invoice HP-2291/);
    fail_(run("m2-ask-two", [P_OK, toFac("Hi Facilities,\nThe door won't close. Could you fix it?")]), /say where, bay 3/);
  });
});

/* ── 4. sign-offs and the signature ────────────────────────────────── */

describe("lesson 4: signing off, and your signature", () => {
  const cover = (own: string) => replyTo("m2-sarah-cover", [ADDR.sarah], own, "RE: Goods-in desk at 2pm");
  it("a sign-off and your own name, in the usual ways", () => {
    for (const end of ["Thanks,\nJordan", "Many thanks,\nJordan", "Kind regards,\nJordan", "Best wishes,\nJordan Miles", "Cheers,\nJordan", "Thanks, Jordan", "Thank you\nJordan"]) pass_(run("m2-sig-signoff", [cover(`Hi Sarah,\nYes, I can cover the desk at 2pm.\n${end}`)]));
  });
  it("refuses no sign-off, no name, someone else's name, and love and kisses", () => {
    fail_(run("m2-sig-signoff", [cover("Hi Sarah,\nYes, I can cover the desk at 2pm.")]), /stops after the message/);
    fail_(run("m2-sig-signoff", [cover("Hi Sarah,\nYes, I can cover the desk at 2pm.\nKind regards,")]), /no name under/);
    fail_(run("m2-sig-signoff", [cover("Hi Sarah,\nYes, I can cover the desk at 2pm.\nThanks,\nDave")]), /signed it Dave/);
    fail_(run("m2-sig-signoff", [cover("Hi Sarah,\nYes, I can cover the desk at 2pm.\nLove,\nJordan xx")]), /family and friends/);
    fail_(run("m2-sig-signoff", [cover("Hi Sarah,\nYes, I can cover the desk at 2pm.\nJordan")]), /nothing before it/);
    fail_(run("m2-sig-signoff", [cover("Hi Sarah,\nYes, I can cover the desk at 3pm.\nThanks,\nJordan")]), /say the time, 2pm/);
  });
  it("a sign-off for a customer is never Cheers", () => {
    expect(signOffReason("Hello Imran,\nI'll ring at 11am.\nCheers,\nJordan", true)).toMatch(/not with a customer/);
    expect(signOffReason("Hello Imran,\nI'll ring at 11am.\nCheers mate,\nJordan", false)).toMatch(/too casual/);
    expect(signOffReason("Hello Imran,\nI'll ring at 11am.\nKind regards,\nJordan", true)).toBeNull();
    expect(signOffReason("Hello Imran,\nI'll ring at 11am.", true)).toMatch(/: Kind regards, then Jordan on the next line\.$/);
  });

  it("finding the signature: Settings, Accounts, Signatures", () => {
    pass_(run("m2-sig-find", [ev("settingsOpened", { section: "Accounts", page: "Email accounts" }), ev("settingsOpened", { section: "Accounts", page: "Signatures" })]));
    const r = run("m2-sig-find", [ev("settingsOpened", { section: "Mail", page: "Layout" })]);
    expect(r.status).toBe("pending");
    expect(reasonOf(r)).toMatch(/Signatures is under Accounts/);
  });

  const saved = (mail: MailState) => run("m2-sig-edit", [ev("signatureSaved", { name: "Jordan Miles", text: "", forNew: true, forReply: true })], mail);
  const edit = (text: string, forNew = true, forReply = true, name = "Jordan Miles") => applyMail(MAIL, { type: "setSignatures", sigs: saveSignature(MAIL, "Jordan Miles", { name, text }, forNew, forReply).sigs }).mail;
  it("updating the signature: the new number, everything else kept, on both", () => {
    pass_(saved(edit(NEW_SIG_TEXT)));
    pass_(saved(edit(`Jordan Miles\nOffice Administrator\nNorthfield Supplies\n${NEW_PHONE}`)));
    const none = run("m2-sig-edit", [], edit(NEW_SIG_TEXT));
    expect(none.status).toBe("pending");
  });
  it("updating the signature: refuses the old number, a typo, a lost line, an untick and a smiley", () => {
    fail_(saved(MAIL), /still has your old number, 01632 960 409/);
    fail_(saved(edit("Jordan Miles\nOffice Administrator | Northfield Supplies\n01632 960 413")), /is 01632 960 413.*01632 960 431/);
    fail_(saved(edit("Jordan Miles\nOffice Administrator | Northfield Supplies\n01632960431")), /with its spaces/);
    fail_(saved(edit(`Jordan Miles\nNorthfield Supplies\n${NEW_PHONE}`)), /lost your job title/);
    fail_(saved(edit(NEW_SIG_TEXT, true, false)), /replies and forwards get none/);
    fail_(saved(edit(NEW_SIG_TEXT, false, true)), /no longer added to new messages/);
    fail_(saved(edit(`${NEW_SIG_TEXT}\nSent from my iPhone`)), /plain/);
    fail_(saved(edit(`${NEW_SIG_TEXT} 😊`)), /plain/);
    expect(sigReason({ sigs: DEFAULT_SIGS }, SIG_WANT)).toMatch(/old number/);
  });
  it("updating the signature: closing Settings without Save says so", () => {
    const r = run("m2-sig-edit", [ev("settingsClosed", { unsaved: true })]);
    expect(reasonOf(r)).toMatch(/before you pressed Save/);
  });

  const imran = (own: string, sig = NEW_SIG_TEXT) => replyTo("m2-imran-call", [ADDR.imran], own, "RE: Thursday's delivery time", { sig });
  const NEWMAIL = withNewSig(MAIL);
  it("to a customer: a polite ending, with the new signature under it", () => {
    for (const t of ["Hello Imran,\nI'll ring you at 3pm this afternoon about Thursday's delivery.\nKind regards,\nJordan", "Dear Mr Ahmed,\nI will call you at 15:00 this afternoon.\nBest regards,\nJordan Miles", "Hi Imran, I'll give you a ring at 3 pm.\nMany thanks,\nJordan"]) pass_(run("m2-sig-customer", [imran(t)], NEWMAIL));
  });
  it("to a customer (UAT 18 Dec): the call is later the same afternoon, never a time already gone", () => {
    const s = M2_SIM_STEPS.find((x) => x.id === "m2-sig-customer")!;
    expect(s.seed?.clock).toBe("13:05");
    const email = M2_MAIL.imranCall;
    expect(new Date(email.time).getHours() * 60 + new Date(email.time).getMinutes()).toBeLessThan(13 * 60 + 5);
    expect(s.say).toMatch(/3pm this afternoon/);
    expect(s.say).not.toMatch(/11am/);
    /* the tester's answer, 11am, is now refused, saying the time to give */
    fail_(run("m2-sig-customer", [imran("Hello Imran,\nI'll ring you at 11am today about Thursday's delivery.\nKind regards,\nJordan")], NEWMAIL), /3pm/);
  });
  it("to a customer: refuses Cheers, the old signature, and a signature typed by hand", () => {
    fail_(run("m2-sig-customer", [imran("Hello Imran,\nI'll ring you at 3pm.\nCheers,\nJordan")], NEWMAIL), /not with a customer/);
    fail_(run("m2-sig-customer", [imran("Hello Imran,\nI'll ring you at 3pm.\nKind regards,\nJordan", SIGNATURE)], NEWMAIL), /old signature, 01632 960 409/);
    fail_(run("m2-sig-customer", [imran(`Hello Imran,\nI'll ring you at 3pm.\nKind regards,\nJordan\n${NEW_SIG_TEXT}`)], NEWMAIL), /typed your signature/);
    fail_(run("m2-sig-customer", [imran("Hello Imran,\nI'll ring you at 3pm.\nKind regards,\nJordan", "")], NEWMAIL), /no signature under it/);
    fail_(run("m2-sig-customer", [imran("Hello Imran,\nI'll ring you this afternoon.\nKind regards,\nJordan")], NEWMAIL), /3pm/);
  });
});

/* ── 5. chasing and saying sorry ───────────────────────────────────── */

describe("lesson 5: polite but direct", () => {
  const chase = (own: string, mode = "reply") => sent({ mode, to: [ADDR.imran], subject: "RE: Invoice 4420", own, inReplyTo: mode === "reply" ? "m2-sent-4420" : undefined });
  it("chasing: a reply to your own email, calm, with by when", () => {
    for (const t of [
      "Hello Imran,\nJust following up on my email below about invoice 4420. Could you let me know by Friday when it will be paid?\nKind regards,\nJordan",
      "Dear Imran,\nI know you are busy, so just a quick reminder about invoice 4420. Please could you let me know by Friday?\nMany thanks,\nJordan",
      "Hi Imran, I wanted to check in about my email below. Can you tell me by Friday when it will be paid? Thanks, Jordan",
    ])
      pass_(run("m2-chase-own", [chase(t)]));
  });
  it("chasing: refuses blame, shouting, a new email, the wrong amount and no deadline", () => {
    fail_(run("m2-chase-own", [chase("Hello Imran,\nYou still haven't paid invoice 4420. Could you pay by Friday?\nKind regards,\nJordan")]), /reads as blame/);
    fail_(run("m2-chase-own", [chase("Hello Imran,\nYou still haven't paid invoice 4420. Pay it by Friday.\nKind regards,\nJordan")]), /reads as blame/);
    fail_(run("m2-chase-own", [chase("Hello Imran,\nPLEASE PAY invoice 4420 by Friday.\nKind regards,\nJordan")]), /PLEASE.*shouting/);
    fail_(run("m2-chase-own", [chase("Hello Imran,\nWhy haven't you answered about invoice 4420?? Let me know by Friday.\nKind regards,\nJordan")]), /blame|shouting/);
    fail_(run("m2-chase-own", [chase("Hello Imran,\nCould you let me know by Friday when invoice 4420 will be paid?\nKind regards,\nJordan", "new")]), /brand new email.*Sent Items/);
    fail_(run("m2-chase-own", [chase("Hello Imran,\nCould you let me know by Friday when the £321.50 for invoice 4420 will be paid?\nKind regards,\nJordan")]), /£312\.50/);
    fail_(run("m2-chase-own", [chase("Hello Imran,\nCould you let me know when invoice 4420 will be paid?\nKind regards,\nJordan")]), /by when: Friday/);
  });

  const SORRY_SUBJ = "RE: RE: Timesheet 16-11-2026";
  const sorry = (own: string, attachments = ["Timesheet 16-11-2026.xlsx"]) => replyTo("m2-priya-wrongweek", [ADDR.priya], own, SORRY_SUBJ, { attachments });
  it("sorry for a mistake: once, with the fix attached", () => {
    for (const t of ["Hi Priya,\nSorry, I sent the wrong week. The right one is attached.\nThanks,\nJordan", "Hi Priya, apologies for that. Here is the correct one, for the week of 16 November.\nThanks, Jordan", "Hi Priya,\nSorry about that! The right timesheet is attached now.\nMany thanks,\nJordan"]) pass_(run("m2-sorry-file", [sorry(t)]));
  });
  it("sorry for a mistake: refuses no file, the same wrong file, too many sorries and no sorry", () => {
    fail_(run("m2-sorry-file", [sorry("Hi Priya,\nSorry, the right one is attached.\nThanks,\nJordan", [])]), /Nothing was attached/);
    fail_(run("m2-sorry-file", [sorry("Hi Priya,\nSorry, the right one is attached.\nThanks,\nJordan", ["Timesheet 14-11-2026.txt"])]), /same wrong one again/);
    fail_(run("m2-sorry-file", [sorry("Hi Priya,\nSorry, the right one is attached.\nThanks,\nJordan", ["Timesheet 23-11-2026.xlsx"])]), /week of 23 November/);
  });
  it("sorry for a mistake (UAT 18 Dec): a week of its own, so Module 1's timesheet thread never mixes in", () => {
    const m1 = M1_SIM_STEPS.find((s) => s.id === "m1-files-timesheet")!;
    const m1Subject = m1.perform.find((p) => p.action === "typeSubject")!.arg as string;
    expect(m1Subject).toBe("Timesheet 23-11-2026");
    const step = M2_SIM_STEPS.find((s) => s.id === "m2-sorry-file")!;
    for (const text of [M2_MAIL.sentWrongWeek.subject, M2_MAIL.priyaWrongWeek.subject, step.say, ...step.hints]) expect(text).not.toContain(m1Subject);
    expect(M2_MAIL.priyaWrongWeek.subject).toBe("RE: Timesheet 16-11-2026");
    expect(step.say).toMatch(/RE: Timesheet 16-11-2026.*Timesheet 16-11-2026, from Documents > Timesheets/);
    fail_(run("m2-sorry-file", [sorry("Hi Priya,\nSorry sorry sorry!! I'm so useless. Here it is.\nThanks,\nJordan")]), /useless|shouting|sorry 3 times/);
    fail_(run("m2-sorry-file", [sorry("Hi Priya,\nSorry, so sorry, really sorry. The right one is attached.\nThanks,\nJordan")]), /sorry 3 times/);
    fail_(run("m2-sorry-file", [sorry("Hi Priya,\nThe right one is attached.\nThanks,\nJordan")]), /does not say sorry/);
  });

  const late = (own: string) => replyTo("m-imran-late", [ADDR.imran], own, "RE: Late delivery on Friday");
  it("sorry for the company: sorry, what went wrong, what happens now", () => {
    for (const t of [
      "Hello Imran,\nI'm sorry your delivery on Friday was late. Our van had a flat tyre on the way. From this week you will be our first delivery of the day, so you will have it by 8am.\nKind regards,\nJordan",
      "Dear Mr Ahmed,\nPlease accept our apologies for Friday. The van got a puncture. We have made Kent Bakery our first drop each day, so your order will arrive by 08:00.\nBest regards,\nJordan Miles",
    ])
      pass_(run("m2-sorry-late", [late(t)]));
  });
  it("sorry for the company: refuses no reason, no fix, and grovelling", () => {
    fail_(run("m2-sorry-late", [late("Hello Imran,\nSorry it was late. You will be our first delivery, by 8am.\nKind regards,\nJordan")]), /say what went wrong/);
    fail_(run("m2-sorry-late", [late("Hello Imran,\nSorry, our van had a flat tyre.\nKind regards,\nJordan")]), /say what happens now.*8am/);
    fail_(run("m2-sorry-late", [late("Hello Imran,\nSorry sorry sorry, our van had a flat tyre. You are our first delivery now, by 8am.\nKind regards,\nJordan")]), /3 times/);
  });

  const fw = (own: string, mode = "forward") => sent({ mode, to: [ADDR.priya], subject: "FW: Payment for HP-2291", own, forwardOf: mode === "forward" ? "m2-tom-payment" : undefined, inReplyTo: mode === "reply" ? "m2-tom-payment" : undefined });
  it("passing a problem to a colleague: polite, with by when", () => {
    for (const t of ["Hi Priya,\nTom says invoice HP-2291 hasn't been paid yet. Could you check it and let me know by Wednesday?\nThanks,\nJordan", "Hi Priya, could you look at Tom's email below and let me know by Wednesday? Thanks, Jordan"]) pass_(run("m2-chase-priya", [fw(t)]));
  });
  it("passing a problem to a colleague: refuses blame, a reply to Tom, and no deadline", () => {
    fail_(run("m2-chase-priya", [fw("Hi Priya,\nYou forgot to pay HP-2291. Could you pay it by Wednesday?\nThanks,\nJordan")]), /reads as blame/);
    fail_(run("m2-chase-priya", [fw("Hi Priya,\nYou forgot to pay HP-2291. Sort it out by Wednesday.\nJordan")]), /reads as blame/);
    fail_(run("m2-chase-priya", [sent({ mode: "reply", to: [ADDR.tom], subject: "RE: Payment for HP-2291", own: "Hi Tom, I'll ask Priya.", inReplyTo: "m2-tom-payment" })]), /Forward/);
    fail_(run("m2-chase-priya", [fw("Hi Priya,\nCould you check Tom's email below?\nThanks,\nJordan")]), /by when: Wednesday/);
    fail_(run("m2-chase-priya", [fw("Hi Priya,\nTom's email below: could you check it by Wednesday?")]), /stops after the message/);
  });
});

describe("the old phone number is the one IT set up", () => {
  it("matches the first-day signature", () => {
    expect(SIGNATURE).toContain(OLD_PHONE);
  });
});

/* UAT 18 Dec follow-up: Lesson 4 step 1 has its own story time */
describe("lesson 4: the cover at 2pm is always still to come", () => {
  const hm = (t: number) => new Date(t).toTimeString().slice(0, 5);
  it("the step runs at 11:45, after Sarah's email (11:32) and before the lesson's last step (13:05)", () => {
    const first = step("m2-sig-signoff");
    const last = step("m2-sig-customer");
    expect(first.seed?.clock).toBe("11:45");
    expect(hm(M2_MAIL.sarahCover.time)).toBe("11:32");
    expect(first.seed!.clock! < last.seed!.clock!).toBe(true);
    expect(M2_MAIL.sarahCover.body).toMatch(/at 2pm today/);
  });
});

/* ── UAT 18 Dec follow-up: Module 2's emails are kept back until right ── */

const preview = (raw: SimEvent): SendPreview => {
  const { type: _t, t: _n, ...rest } = raw;
  return rest as unknown as SendPreview;
};
const hold = (id: string, draft: SimEvent, raw: SimEvent[] = [], mail?: MailState) => step(id).holdSend!(ctx(raw, mail), preview(draft));
const heldThen = (why: string | null, ...rest: SimEvent[]) => [ev("sendHeld", { draftId: "d1", reason: why ?? "" }), ...rest];

describe("Module 2: Send keeps a wrong email back, draft open", () => {
  it("every Module 2 step that sends an email holds a wrong one", () => {
    const sends = M2_SIM_STEPS.filter((s) => s.id !== "m2-sig-find" && s.id !== "m2-sig-edit");
    expect(sends).toHaveLength(18);
    for (const s of sends) expect(s.holdSend, s.id).toBeTypeOf("function");
  });

  const body = "Hi Tom,\nOrder 4452 came in this morning with 3 boxes crushed. Could you let me know what you can do?\nThanks,\nJordan";
  it("lesson 1, the tester's case: a vague subject is kept back; put right it goes, and passes", () => {
    const why = hold("m2-subj-damaged", tom("Problem", body));
    expect(why).toMatch(/^Not sent yet\. /);
    expect(why).toMatch(/which order, 4452/);
    fail_(run("m2-subj-damaged", heldThen(why)), /^Not sent yet/);
    const good = tom("Order 4452: 3 boxes crushed", body);
    expect(hold("m2-subj-damaged", good)).toBeNull();
    pass_(run("m2-subj-damaged", heldThen(why, good)));
  });
  it("lesson 1: a reply that changed or lost its subject says to put it back, not to start again", () => {
    const bayc = (subject: string) => replyTo("m2-sarah-bayc", [ADDR.sarah], "Hi Sarah,\nYes, the recount is on the stock sheet now.", subject);
    expect(hold("m2-subj-keep", bayc("Done"))).toMatch(/^Not sent yet\..*Change it back to RE: Bay C recount\.$/);
    expect(hold("m2-subj-keep", bayc(""))).toMatch(/^Not sent yet\. The subject is empty\. Put it back as it was, RE: Bay C recount/);
    expect(hold("m2-subj-keep", bayc("RE: Bay C recount"))).toBeNull();
  });
  it("lesson 1, a wrong path: a Reply in place of New mail is kept back, and told to discard it", () => {
    const why = hold("m2-subj-new", replyTo("m2-sarah-bayc", [ADDR.sarah], "Hi Sarah, 40 sacks of flour come on Thursday. Can we take them?", "RE: Bay C recount"));
    expect(why).toMatch(/^Not sent yet\..*New mail.*Press Discard on this one first\.$/);
  });

  const priya = (own: string) => replyTo("m2-priya-friday", [ADDR.priya], own, "RE: Is Daniel in on Friday?");
  it("lesson 2, the tester's case: a casual greeting is kept back; put right it goes, and passes", () => {
    const why = hold("m2-greet-colleague", priya("Hey Priya,\nYes he is in."));
    expect(why).toMatch(/^Not sent yet\..*"Hey" is fine with friends/);
    expect(why).not.toMatch(/Discard/);
    const good = priya("Hi Priya,\nYes, Daniel is in all day on Friday.");
    expect(hold("m2-greet-colleague", good)).toBeNull();
    pass_(run("m2-greet-colleague", heldThen(why, good)));
  });
  it("lesson 2, a wrong path: the wrong Priya and a guessed name are kept back", () => {
    expect(hold("m2-greet-formal", sent({ to: [ADDR.priya], subject: "November statement", own: "Dear Ms Sharma,\nCould you send our November statement?" }))).toMatch(/^Not sent yet\..*Priya Shah/);
    expect(hold("m2-greet-noname", sent({ to: ["orders@kentflourmills.example"], subject: "Thursday's delivery: 10 sacks of wholemeal", own: "Hi Kent,\nCould you add 10 sacks of wholemeal to Thursday's delivery?" }))).toMatch(/^Not sent yet\..*do not guess one/);
  });

  const toPriya = (own: string, subject = "Invoice HP-2291 approved") => sent({ to: [ADDR.priya], subject, own });
  const toFac = (own: string, subject = "Fire door in bay 3 won't close") => sent({ to: ["facilities@northfieldsupplies.example"], subject, own });
  const P_OK = toPriya("Hi Priya,\nTom's invoice HP-2291 is approved, so you can pay it.");
  const F_OK = toFac("Hi Facilities team,\nThe fire door in bay 3 won't close again. Could you fix it today, please?");
  it("lesson 3, the tester's case: one email to both is kept back, saying to make it two", () => {
    const both = sent({ to: [ADDR.priya, "facilities@northfieldsupplies.example"], subject: "Two things", own: "Hi both, HP-2291 is approved, and the fire door in bay 3 needs fixing today." });
    const why = hold("m2-ask-two", both);
    expect(why).toMatch(/^Not sent yet\. This one email would go to Priya and the Facilities Team/);
    expect(why).toMatch(/Make it two emails/);
    fail_(run("m2-ask-two", heldThen(why)), /^Not sent yet/);
    expect(hold("m2-ask-two", P_OK)).toBeNull();
    expect(run("m2-ask-two", heldThen(why, P_OK)).status).toBe("pending");
    expect(hold("m2-ask-two", F_OK, [P_OK])).toBeNull();
    pass_(run("m2-ask-two", heldThen(why, P_OK, F_OK)));
  });
  it("lesson 3, a wrong path: an email carrying the other job is kept back, saying to keep to one", () => {
    expect(hold("m2-ask-two", toPriya("Hi Priya,\nHP-2291 is approved. Also the fire door in bay 3 is broken."))).toMatch(/^Not sent yet\..*also talks about the fire door.*Make this one about just invoice HP-2291\.$/);
    expect(hold("m2-ask-two", toFac("Hi Facilities,\nThe door won't close. Could you fix it?"), [P_OK])).toMatch(/^Not sent yet\..*bay 3/);
    expect(hold("m2-ask-credit", tom("Order 4452: credit note for 3 boxes", "Hi Tom,\nWe need a credit note for the 3 boxes on order 4452 by Friday."))).toMatch(/^Not sent yet\..*ask for anything clearly/);
  });

  const cover = (own: string) => replyTo("m2-sarah-cover", [ADDR.sarah], own, "RE: Goods-in desk at 2pm");
  it("lesson 4, the tester's case: no sign-off is kept back; with one it goes, and passes", () => {
    const why = hold("m2-sig-signoff", cover("Hi Sarah,\nYes, I can cover the desk at 2pm."));
    expect(why).toMatch(/^Not sent yet\..*stops after the message/);
    const good = cover("Hi Sarah,\nYes, I can cover the desk at 2pm.\nThanks,\nJordan");
    expect(hold("m2-sig-signoff", good)).toBeNull();
    pass_(run("m2-sig-signoff", heldThen(why, good)));
  });
  it("lesson 4, a wrong path: the old signature says to discard and start again; none says to add it", () => {
    const NEWMAIL = withNewSig(MAIL);
    const imran = (sig: string) => replyTo("m2-imran-call", [ADDR.imran], "Hello Imran,\nI'll ring you at 3pm this afternoon.\nKind regards,\nJordan", "RE: Thursday's delivery time", { sig });
    expect(hold("m2-sig-customer", imran(SIGNATURE), [], NEWMAIL)).toMatch(/^Not sent yet\..*old signature.*Press Discard on this one, then start the reply again/);
    expect(hold("m2-sig-customer", imran(""), [], NEWMAIL)).toMatch(/^Not sent yet\..*no signature under it.*choose Signature/);
    expect(hold("m2-sig-customer", imran(NEW_SIG_TEXT), [], NEWMAIL)).toBeNull();
  });

  const late = (own: string) => replyTo("m-imran-late", [ADDR.imran], own, "RE: Late delivery on Friday");
  it("lesson 5, the tester's case: no fix for the customer is kept back; with it it goes, and passes", () => {
    const why = hold("m2-sorry-late", late("Hello Imran,\nSorry, our van had a flat tyre.\nKind regards,\nJordan"));
    expect(why).toMatch(/^Not sent yet\..*8am/);
    const good = late("Hello Imran,\nI'm sorry your delivery on Friday was late. Our van had a flat tyre on the way. From this week you will be our first delivery of the day, so you will have it by 8am.\nKind regards,\nJordan");
    expect(hold("m2-sorry-late", good)).toBeNull();
    pass_(run("m2-sorry-late", heldThen(why, good)));
  });
  it("lesson 5, a wrong path: blame is kept back, and a new email in place of a reply is told to discard", () => {
    const chase = (own: string, mode = "reply") => sent({ mode, to: [ADDR.imran], subject: "RE: Invoice 4420", own, inReplyTo: mode === "reply" ? "m2-sent-4420" : undefined });
    expect(hold("m2-chase-own", chase("Hello Imran,\nYou still haven't paid invoice 4420. Could you pay by Friday?\nKind regards,\nJordan"))).toMatch(/^Not sent yet\..*reads as blame/);
    expect(hold("m2-chase-own", chase("Hello Imran,\nCould you let me know by Friday when invoice 4420 will be paid?\nKind regards,\nJordan", "new"))).toMatch(/^Not sent yet\..*Press Discard on this one first\.$/);
    expect(hold("m2-sorry-file", replyTo("m2-priya-wrongweek", [ADDR.priya], "Hi Priya,\nSorry, the right one is attached.\nThanks,\nJordan", "RE: RE: Timesheet 16-11-2026", { attachments: [] }))).toMatch(/^Not sent yet\./);
  });
  it("an empty email is held on every step, never sent", () => {
    const NEWMAIL = withNewSig(MAIL);
    for (const s of M2_SIM_STEPS) {
      if (!s.holdSend) continue;
      expect(s.holdSend(ctx([], s.id === "m2-sig-customer" ? NEWMAIL : MAIL), preview(sent({ to: [] }))), s.id).toMatch(/^Not sent yet\./);
    }
  });
  it("a wrong email that really went (no hold) keeps the old wording", () => {
    fail_(run("m2-subj-damaged", [tom("Problem", body)]), /^(?!Not sent yet)/);
  });
});

/* ── UAT 18 Dec leftovers: Daniel answers the email to All Staff ── */

describe("lesson 2, All Staff: Daniel answers once, only after the right email", () => {
  const ALL_STAFF_OK = "Hi everyone,\nThe office closes early, at 3pm, on Thursday 24 December.\nThanks,\nJordan";
  function write(p: ReturnType<typeof play>, own: string) {
    p.ctl.mail.compose(p.w, "new");
    p.to(ADDR.allStaff);
    p.ctl.mail.updateCompose(p.w, { subject: "Office closes at 3pm on 24 December" });
    p.ctl.mail.typeBody(p.w, own);
    p.ctl.mail.send(p.w);
  }
  const daniel = (p: ReturnType<typeof play>) => p.st().mail.messages.filter((m) => m.folder === "inbox" && m.id.startsWith("r-m2-daniel-closing-reply"));

  it("the step brings Daniel's answer, and only his", () => {
    expect(step("m2-greet-group").seed?.needs?.rules?.map((r) => r.id)).toEqual(["r-m2-daniel-closing"]);
    expect(M2_RULES.danielClosing.reply.body).not.toMatch(/—|\bfirm\b/i);
  });
  it("the right email passes at once; a few seconds later Daniel answers Jordan, once", () => {
    const p = play("m2-greet-group");
    write(p, ALL_STAFF_OK);
    expect(p.sends()).toBe(1);
    pass_(p.s0.check(ctx(p.log, p.st().mail)));
    expect(daniel(p)).toHaveLength(0);
    p.later();
    const got = daniel(p);
    expect(got).toHaveLength(1);
    expect(got[0].from.address).toBe(ADDR.daniel);
    expect(got[0].to.map((x) => x.address)).toEqual([ADDR.me]);
    expect(got[0].subject).toBe("RE: Office closes at 3pm on 24 December");
    expect(got[0].time).toBeLessThanOrEqual(NOW + 60_000);
    /* the answer coming in does not change the step's verdict */
    pass_(p.s0.check(ctx(p.log, p.st().mail)));
    p.later();
    expect(daniel(p)).toHaveLength(1);
  });
  it("a wrong email is held: no answer; put right, it goes and Daniel answers once", () => {
    const p = play("m2-greet-group");
    write(p, "Hi everyone,\nThe office closes early on Thursday 24 December.");
    expect(p.sends()).toBe(0);
    expect(p.log.find((e) => e.type === "sendHeld")?.reason).toMatch(/^Not sent yet\..*3pm/);
    p.later();
    expect(daniel(p)).toHaveLength(0);
    p.ctl.mail.typeBody(p.w, " It closes at 3pm.\nThanks,\nJordan");
    p.ctl.mail.send(p.w);
    expect(p.sends()).toBe(1);
    pass_(p.s0.check(ctx(p.log, p.st().mail)));
    p.later();
    expect(daniel(p)).toHaveLength(1);
  });
  it("an obviously wrong greeting still fails, and is not answered", () => {
    const p = play("m2-greet-group");
    write(p, "Hi Daniel,\nThe office closes early, at 3pm, on Thursday 24 December.\nThanks,\nJordan");
    expect(p.sends()).toBe(0);
    fail_(p.s0.check(ctx(p.log, p.st().mail)), /^Not sent yet/);
    p.later();
    expect(daniel(p)).toHaveLength(0);
  });
});

/* ── the same, in the practice Outlook: one reply, only once it is right ── */

const body1 = "Hi Tom,\nOrder 4452 came in this morning with 3 boxes crushed. Could you let me know what you can do?\nThanks,\nJordan";

function play(id: string, mail?: (m: MailState) => MailState) {
  const s0 = step(id);
  let st: SimState = freshState({ fs: northfieldFs(), open: [], desktopIcons: [] });
  const pc = ensure({ fs: st.fs, mail: st.mail }, s0.seed!.needs!, NOW);
  st = { ...st, fs: pc.fs, mail: mail ? mail(pc.mail) : pc.mail };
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
  const person = (address: string) => st.mail.contacts.find((c) => c.address === address) ?? { name: address, address };
  return {
    s0,
    ctl,
    w,
    log,
    st: () => st,
    to: (address: string) => ctl.mail.addRecipient(w, "to", person(address), "suggestion"),
    compose: () => (st.apps[w] as { compose: { id: string; held?: boolean } | null }).compose,
    sends: () => log.filter((e) => e.type === "mailSent").length,
    later: () => {
      clock.now += 60_000;
      ctl.mail.tick();
    },
    answers: (rule: { reply: { id?: string } }) => st.mail.messages.filter((m) => m.folder === "inbox" && m.id.startsWith(rule.reply.id!)).length,
  };
}

describe("Module 2 in the practice Outlook: the colleague answers once, after the pass", () => {
  it("lesson 1: a vague subject is held (no answer); put right, Tom answers once", () => {
    const p = play("m2-subj-damaged");
    p.ctl.mail.compose(p.w, "new");
    p.to(ADDR.tom);
    p.ctl.mail.updateCompose(p.w, { subject: "Order 4452" });
    p.ctl.mail.typeBody(p.w, body1);
    p.ctl.mail.send(p.w);
    expect(p.sends()).toBe(0);
    expect(p.compose()).not.toBeNull();
    p.later();
    expect(p.answers(M2_RULES.tom4452)).toBe(0);
    p.ctl.mail.updateCompose(p.w, { subject: "Order 4452: 3 boxes crushed" });
    p.ctl.mail.send(p.w);
    expect(p.sends()).toBe(1);
    pass_(p.s0.check(ctx(p.log, p.st().mail)));
    p.later();
    expect(p.answers(M2_RULES.tom4452)).toBe(1);
  });
  it("lesson 2: a greeting alone is held; with the answer, Priya answers once", () => {
    const p = play("m2-greet-colleague");
    p.ctl.mail.compose(p.w, "reply", "m2-priya-friday");
    p.ctl.mail.typeBody(p.w, "Hi Priya,");
    p.ctl.mail.send(p.w);
    expect(p.sends()).toBe(0);
    expect(p.log.find((e) => e.type === "sendHeld")?.reason).toMatch(/^Not sent yet\./);
    p.later();
    p.ctl.mail.typeBody(p.w, "\nYes, Daniel is in all day on Friday.\nThanks,\nJordan");
    p.ctl.mail.send(p.w);
    expect(p.sends()).toBe(1);
    pass_(p.s0.check(ctx(p.log, p.st().mail)));
    p.later();
    expect(p.answers(M2_RULES.priyaFriday)).toBe(1);
  });
  it("lesson 3: one email to both is held; split in two, Priya and Facilities answer once each", () => {
    const p = play("m2-ask-two");
    p.ctl.mail.compose(p.w, "new");
    p.to(ADDR.priya);
    p.to("facilities@northfieldsupplies.example");
    p.ctl.mail.updateCompose(p.w, { subject: "Invoice HP-2291 approved" });
    p.ctl.mail.typeBody(p.w, "Hi Priya,\nTom's invoice HP-2291 is approved, so you can pay it.\nThanks,\nJordan");
    p.ctl.mail.send(p.w);
    expect(p.sends()).toBe(0);
    expect(p.log.find((e) => e.type === "sendHeld")?.reason).toMatch(/Make it two emails/);
    p.ctl.mail.removeRecipient(p.w, "to", "facilities@northfieldsupplies.example");
    p.ctl.mail.send(p.w);
    expect(p.sends()).toBe(1);
    p.ctl.mail.compose(p.w, "new");
    p.to("facilities@northfieldsupplies.example");
    p.ctl.mail.updateCompose(p.w, { subject: "Fire door in bay 3 won't close" });
    p.ctl.mail.typeBody(p.w, "Hi Facilities team,\nThe fire door in bay 3 won't close again. Could you fix it today, please?\nThanks,\nJordan");
    p.ctl.mail.send(p.w);
    expect(p.sends()).toBe(2);
    pass_(p.s0.check(ctx(p.log, p.st().mail)));
    p.later();
    expect(p.answers(M2_RULES.priyaApproved)).toBe(1);
    expect(p.answers(M2_RULES.facilitiesDoor)).toBe(1);
  });
  it("lesson 4: no sign-off is held; with one, Sarah answers once", () => {
    const p = play("m2-sig-signoff");
    p.ctl.mail.compose(p.w, "reply", "m2-sarah-cover");
    p.ctl.mail.typeBody(p.w, "Hi Sarah,\nYes, I can cover the desk at 2pm.");
    p.ctl.mail.send(p.w);
    expect(p.sends()).toBe(0);
    p.later();
    expect(p.answers(M2_RULES.sarahCover)).toBe(0);
    p.ctl.mail.typeBody(p.w, "\nThanks,\nJordan");
    p.ctl.mail.send(p.w);
    expect(p.sends()).toBe(1);
    pass_(p.s0.check(ctx(p.log, p.st().mail)));
    p.later();
    expect(p.answers(M2_RULES.sarahCover)).toBe(1);
  });
  it("lesson 5: no fix for the customer is held; with it, Imran answers once", () => {
    const p = play("m2-sorry-late");
    p.ctl.mail.compose(p.w, "reply", "m-imran-late");
    p.ctl.mail.typeBody(p.w, "Hello Imran,\nI'm sorry your delivery on Friday was late. Our van had a flat tyre on the way.");
    p.ctl.mail.send(p.w);
    expect(p.sends()).toBe(0);
    p.ctl.mail.typeBody(p.w, " From this week you will be our first delivery of the day, so you will have it by 8am.\nKind regards,\nJordan");
    p.ctl.mail.send(p.w);
    expect(p.sends()).toBe(1);
    pass_(p.s0.check(ctx(p.log, p.st().mail)));
    p.later();
    expect(p.answers(M2_RULES.imranLate)).toBe(1);
  });
  it("the right email first time goes at once, and is answered once", () => {
    const p = play("m2-sig-signoff");
    p.ctl.mail.compose(p.w, "reply", "m2-sarah-cover");
    p.ctl.mail.typeBody(p.w, "Hi Sarah,\nYes, I can cover the desk at 2pm.\nThanks,\nJordan");
    p.ctl.mail.send(p.w);
    expect(p.log.some((e) => e.type === "sendHeld")).toBe(false);
    p.later();
    expect(p.answers(M2_RULES.sarahCover)).toBe(1);
  });
  it("after a reload, a draft held before it is still known as held, and Put back clears it", () => {
    const p = play("m2-sig-signoff");
    p.ctl.mail.compose(p.w, "reply", "m2-sarah-cover");
    p.ctl.mail.typeBody(p.w, "Hi Sarah,\nYes, I can cover the desk at 2pm.");
    p.ctl.mail.send(p.w);
    const id = p.compose()!.id;
    expect(p.compose()?.held).toBe(true);
    const saved = p.st().mail.messages.find((m) => m.id === id);
    expect(saved?.folder).toBe("drafts");
    expect(saved?.draft?.held).toBe(true);
    /* a reload keeps only the mail (as desk2:pc does) and starts a new controller */
    let st: SimState = { ...freshState({ fs: northfieldFs(), open: [], desktopIcons: [] }), mail: JSON.parse(JSON.stringify(p.st().mail)) };
    const ctl = createController(
      () => st,
      (fn) => {
        st = fn(st);
      },
      () => {},
      () => NOW,
    );
    ctl.mail.dropHeld();
    expect(st.mail.messages.some((m) => m.id === id)).toBe(false);
  });
  it("a held draft put right and sent loses the mark, and stays in Sent Items after Put back", () => {
    const p = play("m2-sig-signoff");
    p.ctl.mail.compose(p.w, "reply", "m2-sarah-cover");
    p.ctl.mail.typeBody(p.w, "Hi Sarah,\nYes, I can cover the desk at 2pm.");
    p.ctl.mail.send(p.w);
    const id = p.compose()!.id;
    p.ctl.mail.typeBody(p.w, "\nThanks,\nJordan");
    p.ctl.mail.send(p.w);
    p.ctl.mail.dropHeld();
    const m = p.st().mail.messages.find((x) => x.id === id);
    expect(m?.folder).toBe("sent");
    expect(m?.draft).toBeUndefined();
  });
});

/* ── UAT 18 Dec leftovers: a held email is saved to Drafts the usual way ── */

describe("a wrong email kept back at Send is saved to Drafts like any draft", () => {
  it("the tester's case: Draft saved shows at once, and the event comes before the step's Not sent yet", () => {
    const p = play("m2-greet-colleague");
    p.ctl.mail.compose(p.w, "reply", "m2-priya-friday");
    p.ctl.mail.typeBody(p.w, "Hey Priya, yes he is in.");
    p.ctl.mail.send(p.w);
    const types = p.log.map((e) => e.type).filter((t) => t === "draftSaved" || t === "sendHeld");
    expect(types).toEqual(["draftSaved", "sendHeld"]);
    const c = (p.st().apps[p.w] as { compose: { id: string; savedAt: number | null; dirty: boolean; held?: boolean } }).compose;
    expect(c.savedAt).toBe(NOW);
    expect(c.dirty).toBe(false);
    expect(c.held).toBe(true);
    const d = p.st().mail.messages.find((m) => m.id === c.id);
    expect(d?.folder).toBe("drafts");
    expect(d?.draft?.held).toBe(true);
  });
  it("the saved draft does not pass the step, and nobody answers it", () => {
    const p = play("m2-greet-colleague");
    p.ctl.mail.compose(p.w, "reply", "m2-priya-friday");
    p.ctl.mail.typeBody(p.w, "Hi Priya,");
    p.ctl.mail.send(p.w);
    expect(p.log.some((e) => e.type === "draftSaved")).toBe(true);
    fail_(p.s0.check(ctx(p.log, p.st().mail)), /^Not sent yet/);
    p.later();
    expect(p.answers(M2_RULES.priyaFriday)).toBe(0);
    /* put right, it goes and passes, and Priya answers once */
    p.ctl.mail.typeBody(p.w, "\nYes, Daniel is in all day on Friday.\nThanks,\nJordan");
    p.ctl.mail.send(p.w);
    expect(p.sends()).toBe(1);
    pass_(p.s0.check(ctx(p.log, p.st().mail)));
    p.later();
    expect(p.answers(M2_RULES.priyaFriday)).toBe(1);
  });
  it("no Module 1 or 2 email step passes on a draft that was saved, held or not", () => {
    const saved = [ev("draftSaved", { id: "d1", subject: "x" }), ev("sendHeld", { draftId: "d1", reason: "Not sent yet. x" }), ev("draftSaved", { id: "d1", subject: "x" })];
    for (const s of [...M1_SIM_STEPS, ...M2_SIM_STEPS]) {
      if (!s.holdSend) continue;
      expect(s.check(ctx(saved)).status, s.id).not.toBe("pass");
    }
  });
  it("a right email first time is not saved on the way out: it simply goes", () => {
    const p = play("m2-greet-colleague");
    p.ctl.mail.compose(p.w, "reply", "m2-priya-friday");
    p.ctl.mail.typeBody(p.w, "Hi Priya,\nYes, Daniel is in all day on Friday.\nThanks,\nJordan");
    p.ctl.mail.send(p.w);
    expect(p.log.some((e) => e.type === "draftSaved" || e.type === "sendHeld")).toBe(false);
    expect(p.sends()).toBe(1);
  });
});
