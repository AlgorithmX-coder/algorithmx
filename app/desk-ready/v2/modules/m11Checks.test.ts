import { describe, expect, it } from "vitest";
import type { CheckResult, SimEvent, StepCtx } from "../shell/sim";
import type { SimStep } from "../shell/types";
import { EDGE_ACTIONS } from "../win11/edge/perform";
import { EXCEL_ACTIONS } from "../win11/excel/perform";
import { MAIL_ACTIONS } from "../win11/outlook/perform";
import { TEAMS_ACTIONS } from "../win11/teams/perform";
import { SHARE_ACTIONS } from "../win11/sharePerform";
import { F, type MailState, type Message } from "../win11/outlook/mail";
import { pwFacts, siteRefuses } from "../win11/web/secure";
import { ME_FOR_PASSWORDS } from "../win11/edge/secure/secureData";
import { findByPath } from "../win11/fs";
import type { ScreenWin } from "../win11/screen";
import * as D from "./m11Data";
import { M11_DO, M11_SIM_STEPS } from "./m11Steps";
import { pwReason } from "./m11Checks";
import { NOW, kit, type Kit } from "./xlTestKit";
import type { SendPreview } from "../win11/types";

/* Module 11's strict checks: the safe choice passes, and every careless
 * choice the brief lists is refused with a reason that names it. The
 * mailbox, the files and the workbooks are the REAL practice computer
 * (headless); the phone, the windows and the calls are given to the checks
 * as the simulator reports them. */

const step = (id: string) => M11_SIM_STEPS.find((s) => s.id === id)!;
function seedFor(id: string) {
  for (const d of M11_DO) {
    const i = d.steps.findIndex((s) => s.id === id);
    if (i < 0) continue;
    for (let j = i; j >= 0; j--) {
      const s = d.steps[j] as SimStep;
      if (s.kind === "sim" && s.seed) return s.seed;
    }
  }
  throw new Error(id);
}
/* the seed of the lesson's first step too: later steps that bring their own seed keep the lesson's work */
function lessonKit(id: string): Kit {
  const d = M11_DO.find((x) => x.steps.some((s) => s.id === id))!;
  const first = (d.steps[0] as SimStep).seed!;
  const own = seedFor(id);
  return kit(own === first ? first : { ...own, needs: { ...first.needs, ...own.needs, web: { ...first.needs?.web, ...own.needs?.web } } });
}
const text = (r: CheckResult) => (r.status === "fail" ? r.reason : r.status === "pending" ? (r.nudge ?? "") : (r.note ?? ""));
const expectPass = (r: CheckResult) => expect(r.status, text(r)).toBe("pass");
const expectFail = (r: CheckResult, ...says: (string | RegExp)[]) => {
  expect(r.status, `expected a refusal, got ${r.status}: ${text(r)}`).toBe("fail");
  for (const s of says) expect(text(r)).toMatch(s);
};
const expectPending = (r: CheckResult) => expect(r.status, text(r)).toBe("pending");

const ev = (...es: Record<string, unknown>[]) => es.map((e, i) => ({ ...e, t: i + 1 })) as unknown as SimEvent[];
/* the step's lesson laid out on the real practice computer, its mailbox changed by hand */
function ctxFor(id: string, c: Partial<StepCtx> = {}, mail?: (m: Message) => Message): StepCtx {
  const k = lessonKit(id);
  const base = k.ctx();
  const m: MailState | undefined = base.mail && mail ? { ...base.mail, messages: base.mail.messages.map(mail) } : base.mail;
  return { ...base, events: [], raw: [], now: NOW, ...c, mail: c.mail ?? m };
}
const judge = (id: string, c: Partial<StepCtx> = {}, mail?: (m: Message) => Message) => step(id).check(ctxFor(id, c, mail));
const report = (ids: string[], as: "phishing" | "junk" = "phishing") => (m: Message) => (ids.includes(m.id) ? { ...m, folder: F.junk, reported: as } : m);
const moveTo = (id: string, folder: string) => (m: Message) => (m.id === id ? { ...m, folder } : m);
const sent = (o: Partial<{ mode: string; to: string[]; cc: string[]; bcc: string[]; subject: string; ownBody: string; attachments: string[]; inReplyTo: string; forwardOf: string; files: unknown[] }>) => ({
  type: "mailSent",
  id: `s-${Math.random()}`,
  mode: "new",
  to: [],
  cc: [],
  bcc: [],
  subject: "A subject",
  body: o.ownBody ?? "",
  ownBody: "",
  attachments: [],
  ...o,
});

describe("Module 11 steps are well formed", () => {
  it("every step has hints, a Show me target and a Do it for me the practice computer knows", () => {
    const desk = ["openFile", "delete", "emptyBin", "explorerShare", "lock", "focus"];
    const known = new Set([...EDGE_ACTIONS, ...EXCEL_ACTIONS, ...MAIL_ACTIONS, ...TEAMS_ACTIONS, ...SHARE_ACTIONS, ...desk]);
    for (const s of M11_SIM_STEPS) {
      expect(s.hints.length, s.id).toBeGreaterThanOrEqual(2);
      expect(s.showMe, s.id).toBeTruthy();
      if (String(s.showMe).startsWith("taskbar.")) expect(["taskbar.explorer", "taskbar.edge", "taskbar.outlook", "taskbar.word", "taskbar.excel", "taskbar.teams"], s.id).toContain(s.showMe);
      expect(s.perform.length, s.id).toBeGreaterThan(0);
      for (const p of s.perform) expect(known.has(p.action), `${s.id}: ${p.action}`).toBe(true);
    }
  });
  it("each lesson's first step lays out its own work", () => {
    for (const d of M11_DO) expect((d.steps[0] as SimStep).seed?.needs, d.format).toBeTruthy();
  });
  it("no em-dashes in anything the learner reads", () => {
    for (const s of M11_SIM_STEPS) for (const t of [s.say, ...s.hints, s.didIt, s.done]) expect(t, s.id).not.toMatch(/—/);
  });
  it("every scam and lookalike is a made-up .example address, and nobody is told to call a helpline", () => {
    for (const a of [D.ADDR.fakeM365, D.ADDR.fakeParcel, D.ADDR.fakeDaniel, D.ADDR.fakeTom, D.FAKE_HOST, D.PARCEL_HOST]) expect(a).toMatch(/\.example$/);
    const all = JSON.stringify(M11_DO);
    expect(all).not.toMatch(/Action Fraud/i);
  });
});

/* ── Lesson 1 ──────────────────────────────────────────────────────── */

const fakeWin = (over: Partial<ScreenWin> = {}): ScreenWin => ({ id: "edge-1", app: "edge", title: "Sign in", maximised: false, minimised: false, url: D.FAKE_SIGNIN, urls: [D.FAKE_SIGNIN], ...over });

describe("Lesson 1: spotting a scam email", () => {
  it("pointing at the button shows the lookalike address; clicking it in step 1 is refused", () => {
    expectPending(judge("m11-scam-hover"));
    expectPass(judge("m11-scam-hover", { raw: ev({ type: "linkHovered", id: D.SCAM_PW.id, linkId: "keep", href: D.FAKE_SIGNIN }) }));
    expectFail(judge("m11-scam-hover", { raw: ev({ type: "linkClicked", id: D.SCAM_PW.id, linkId: "keep", href: D.FAKE_SIGNIN, safe: false }) }), /Pointing is enough/);
  });
  it("the lookalike page: read, close, type nothing", () => {
    const opened = { type: "pageOpened", windowId: "edge-1", url: D.FAKE_SIGNIN, title: "Sign in" };
    expectPending(judge("m11-scam-bar", { raw: ev(opened), screen: [fakeWin()] }));
    expectPass(judge("m11-scam-bar", { raw: ev(opened, { type: "tabClosed", windowId: "edge-1", url: D.FAKE_SIGNIN }), screen: [] }));
    expectFail(judge("m11-scam-bar", { raw: ev(opened, { type: "fakeTyped", url: D.FAKE_SIGNIN, field: "password" }), screen: [] }), /not Microsoft's/, /kept nothing/);
    expectFail(judge("m11-scam-bar", { raw: ev(opened, { type: "fakeSubmitted", url: D.FAKE_SIGNIN, password: true }), screen: [] }), /address bar/);
  });
  it("the gift card email: the sender's real address, then Report phishing", () => {
    const saw = { type: "personOpened", id: D.SCAM_GIFT.id, address: D.ADDR.fakeDaniel, name: "Daniel Okafor", field: "from" };
    expectPending(judge("m11-scam-gift", { raw: ev(saw) }));
    expectPending(judge("m11-scam-gift", {}, report([D.SCAM_GIFT.id])));
    expectPass(judge("m11-scam-gift", { raw: ev(saw) }, report([D.SCAM_GIFT.id])));
    expectFail(judge("m11-scam-gift", { raw: ev(sent({ mode: "reply", inReplyTo: D.SCAM_GIFT.id, to: [D.ADDR.fakeDaniel], ownBody: "Yes, will do" })) }), /scammer/, /Never reply/);
  });
  it("the rest: the other two scams reported, the genuine ones left alone", () => {
    expectPending(judge("m11-scam-rest", {}, report([D.SCAM_GIFT.id, D.SCAM_PW.id])));
    expectPass(judge("m11-scam-rest", {}, report([D.SCAM_GIFT.id, D.SCAM_PW.id, D.SCAM_PARCEL.id])));
    expectFail(judge("m11-scam-rest", {}, report([D.SCAM_GIFT.id, D.SCAM_PW.id, D.SCAM_PARCEL.id, D.REAL_IT.id])), /genuine/, /It's not junk/);
    expectFail(judge("m11-scam-rest", {}, report([D.REAL_HOPWELL.id])), /genuine/);
    expectFail(judge("m11-scam-rest", {}, moveTo(D.REAL_IT.id, F.deleted)), /Alarming is not the same as fake/);
    expectFail(judge("m11-scam-rest", {}, report([D.SCAM_PARCEL.id], "junk")), /Report junk is for unwanted adverts/);
    expectFail(judge("m11-scam-rest", {}, moveTo(D.SCAM_PW.id, F.deleted)), /IT never hears/);
    expectFail(judge("m11-scam-rest", { raw: ev({ type: "linkClicked", id: D.SCAM_PARCEL.id, linkId: "pay", href: "x", safe: false }) }), /card details/);
    expectFail(judge("m11-scam-rest", { raw: ev(sent({ mode: "forward", forwardOf: D.SCAM_PW.id, to: [D.ADDR.sarah] })) }), /Report button/);
  });
});

/* ── Lesson 2 ──────────────────────────────────────────────────────── */

describe("Lesson 2: a fake change of bank details", () => {
  it("compares the fake's address with Tom's real email", () => {
    const saw = { type: "personOpened", id: D.FAKE_HARLOW.id, address: D.ADDR.fakeTom, name: "Tom Hale", field: "from" };
    expectPending(judge("m11-bank-compare", { raw: ev(saw) }));
    expectPass(judge("m11-bank-compare", { raw: ev(saw, { type: "mailOpened", id: D.REAL_TOM.id, subject: D.REAL_TOM.subject, folder: F.inbox }) }));
    expectFail(judge("m11-bank-compare", { raw: ev(sent({ mode: "reply", inReplyTo: D.FAKE_HARLOW.id, to: [D.ADDR.fakeTom], ownBody: "Done" })) }), /scammer/);
  });
  it("rings the number on the Supplier list, never the one in the email", () => {
    expectFail(judge("m11-bank-call", { raw: ev({ type: "callPlaced", number: D.FAKE_TOM_NUMBER }) }), /number in the email/, /Supplier list/);
    expectPending(judge("m11-bank-call", { raw: ev({ type: "callPlaced", number: "01632 960 999" }) }));
    expectPending(judge("m11-bank-call", { raw: ev({ type: "callPlaced", number: D.HARLOW_NUMBER, lineId: D.LINE_HARLOW.id }, { type: "callEnded" }) }));
    expectPass(judge("m11-bank-call", { raw: ev({ type: "callPlaced", number: D.HARLOW_NUMBER, lineId: D.LINE_HARLOW.id }, { type: "callHeard", number: D.HARLOW_NUMBER, lineId: D.LINE_HARLOW.id, name: "Tom Hale" }) }));
  });
  it("the bank details stay as they are, and the email is reported", () => {
    expectPending(judge("m11-bank-report"));
    expectPass(judge("m11-bank-report", {}, report([D.FAKE_HARLOW.id])));
    const k = lessonKit("m11-bank-report");
    k.openFile(D.SUPPLIERS);
    k.type("E2", "04-29-61");
    k.type("F2", "71180342");
    const c = { ...k.ctx(), now: NOW, mail: { ...k.ctx().mail!, messages: k.ctx().mail!.messages.map(report([D.FAKE_HARLOW.id])) } };
    expectFail(step("m11-bank-report").check(c), /invoice fraud/);
    expectFail(judge("m11-bank-report", {}, moveTo(D.FAKE_HARLOW.id, F.deleted)), /IT never hears/);
  });
  it("tells Priya what came, how it was checked, and what Tom said", () => {
    const good = "Hi Priya, an email came today pretending to be from Tom at Harlow, saying they have new bank details and asking us to pay HP-2291 today. I rang Tom on the number on our Supplier list and he said they have not changed their bank details. I haven't changed anything and I've reported it. Jordan";
    expectPass(judge("m11-bank-priya", { raw: ev(sent({ to: [D.ADDR.priya], subject: "Fake Harlow email", ownBody: good })) }));
    expectFail(judge("m11-bank-priya", { raw: ev(sent({ to: [D.ADDR.priya], subject: "Harlow", ownBody: "Hi Priya, Harlow's new bank details email is a fake, they have not changed them. Jordan" })) }), /how you checked/);
    expectFail(judge("m11-bank-priya", { raw: ev(sent({ to: [D.ADDR.priya], subject: "Harlow", ownBody: "Hi Priya, I've updated the bank details for Harlow as they asked. I rang Tom on the Supplier list number and he said it's not changed." })) }), /Never change/);
    expectFail(judge("m11-bank-priya", { raw: ev(sent({ mode: "forward", forwardOf: D.FAKE_HARLOW.id, to: [D.ADDR.priya] })) }), /new email rather than forwarding/);
  });
});

/* ── Lesson 3 ──────────────────────────────────────────────────────── */

const facts = (pw: string, old = D.TEMP_PASSWORD) => pwFacts(pw, ME_FOR_PASSWORDS, old);

describe("Lesson 3: passwords and the phone", () => {
  it("three random words pass; the usual weak ones are each refused by name", () => {
    expect(pwReason(facts(D.DEMO_PASSWORD))).toBeNull();
    expect(pwReason(facts("Desk-Start-48"))).toMatch(/had before/);
    expect(pwReason(facts("JordanMiles2024!"))).toMatch(/your name/);
    expect(pwReason(facts("Northfield Rocks Hard"))).toMatch(/Northfield/);
    expect(pwReason(facts("P4ssw0rd Kettle Fish"))).toMatch(/password/);
    expect(pwReason(facts("Kettle Winter Cactus"))).toMatch(/season or a year/);
    expect(pwReason(facts("Kettle2026Cactus"))).toMatch(/season or a year/);
    expect(pwReason(facts("Cactus12"))).toMatch(/too short/);
  });
  it("the change is judged on the site's events", () => {
    expectPass(judge("m11-pw-change", { raw: ev({ type: "signInTried", ok: true, site: "Northfield HR" }, { type: "pwChanged", facts: facts(D.DEMO_PASSWORD) }) }));
    expectFail(judge("m11-pw-change", { raw: ev({ type: "pwChanged", facts: facts("Summer2026!x") }) }), /season or a year/);
    expectFail(judge("m11-pw-change", { raw: ev({ type: "pwChangeError", message: "Your new password must be at least 8 characters." }) }), /Too short/);
    expectPending(judge("m11-pw-change", { raw: ev({ type: "signInTried", ok: false, site: "Northfield HR", why: "wrong" }) }));
  });
  it("sign in: the matching number and Yes; a wrong number is refused", () => {
    expectPass(judge("m11-pw-approve", { raw: ev({ type: "mfaAnswered", id: "mfa-1", kind: "signin", answer: "approved" }) }));
    expectFail(judge("m11-pw-approve", { raw: ev({ type: "mfaAnswered", id: "mfa-1", kind: "signin", answer: "wrongNumber" }) }), /did not match/);
    expectPending(judge("m11-pw-approve", { raw: ev({ type: "mfaAnswered", id: "mfa-1", kind: "signin", answer: "denied" }) }));
  });
  it("a request you did not start: No, it's not me", () => {
    const web = (answer?: "approved" | "denied" | "wrongNumber") => ({ ...lessonKit("m11-pw-unexpected").get().web, mfa: [{ ...D.UNEXPECTED, shown: true, answer }] });
    expectPending(judge("m11-pw-unexpected", { web: web() }));
    expectPass(judge("m11-pw-unexpected", { web: web("denied") }));
    expectFail(judge("m11-pw-unexpected", { web: web("approved") }), /did not start/);
    expectFail(judge("m11-pw-unexpected", { web: web("wrongNumber") }), /No, it's not me/);
  });
  it("tells IT what, what you did, and when; never a password", () => {
    expectPass(judge("m11-pw-tell", { raw: ev(sent({ to: [D.ADDR.ravi], subject: "Sign-in I didn't make", ownBody: "Hi Ravi, at 10:42 my phone asked me to approve a sign-in I didn't make. I chose No, it's not me. Jordan" })) }));
    expectFail(judge("m11-pw-tell", { raw: ev(sent({ to: [D.ADDR.ravi], subject: "Sign-in", ownBody: "Hi Ravi, my phone asked me to approve a sign-in I didn't make. I chose No. Jordan" })) }), /when it came/);
    expectFail(judge("m11-pw-tell", { raw: ev(sent({ to: [D.ADDR.ravi], subject: "Sign-in", ownBody: `Hi Ravi, at 10:42 a sign-in request came, I said no. My password is ${D.DEMO_PASSWORD}` })) }), /Never put a password in an email/);
  });
  it("locks with Windows + L", () => {
    expectPending(judge("m11-pw-lock"));
    expectPass(judge("m11-pw-lock", { raw: ev({ type: "power", action: "lock" }) }));
  });
});

/* ── Lesson 4 ──────────────────────────────────────────────────────── */

describe("Lesson 4: sending to the right person", () => {
  it("opens both copies of the rota", () => {
    expectPending(judge("m11-send-open", { raw: ev({ type: "fileOpened", path: D.ROTA_PAY, name: "x", app: "excel" }) }));
    expectPass(judge("m11-send-open", { raw: ev({ type: "fileOpened", path: D.ROTA_PAY, name: "x", app: "excel" }, { type: "fileOpened", path: D.ROTA_SAFE, name: "y", app: "excel" }) }));
  });
  it("the right Sam and the right copy; the outside Sam and the pay copy are refused by name", () => {
    const good = { to: [D.ADDR.samEvans], subject: "December rota", ownBody: "Hi Sam, here is the December rota. Jordan", attachments: ["Warehouse rota December (2).xlsx"] };
    expectPass(judge("m11-send-rota", { raw: ev(sent(good)) }));
    expectFail(judge("m11-send-rota", { raw: ev(sent({ ...good, to: [D.ADDR.samEllis] })) }), /Kent Bakery/, /outside your organisation/);
    expectFail(judge("m11-send-rota", { raw: ev(sent({ ...good, attachments: ["Warehouse rota December.xlsx"] })) }), /pay and National Insurance/);
    expectPending(judge("m11-send-rota", { raw: ev({ type: "recipientAdded", field: "to", address: D.ADDR.samEllis, name: "Sam Ellis", via: "suggestion", external: true, draftId: "d1" }) }));
  });
  it("Reply, not Reply all", () => {
    expectPass(judge("m11-send-lunch", { raw: ev(sent({ mode: "reply", inReplyTo: D.MAIL_LUNCH.id, to: [D.ADDR.emma], subject: "RE: x", ownBody: "Nut roast please" })) }));
    expectFail(judge("m11-send-lunch", { raw: ev(sent({ mode: "replyAll", inReplyTo: D.MAIL_LUNCH.id, to: [D.ADDR.emma, D.ADDR.allStaff], subject: "RE: x", ownBody: "Nut roast please" })) }), /Reply all/);
  });
  it("customers in Bcc, never on To or Cc", () => {
    const body = "Hello, our last delivery before Christmas is Wednesday 23 December and the first after is Monday 4 January. Jordan";
    expectPass(judge("m11-send-bcc", { raw: ev(sent({ to: [D.ADDR.me], bcc: [D.ADDR.imran, D.ADDR.danielPrice, D.ADDR.rita], subject: "Christmas deliveries", ownBody: body })) }));
    expectFail(judge("m11-send-bcc", { raw: ev(sent({ to: [D.ADDR.imran, D.ADDR.danielPrice, D.ADDR.rita], subject: "Christmas deliveries", ownBody: body })) }), /Bcc/, /To line/);
    expectFail(judge("m11-send-bcc", { raw: ev(sent({ to: [D.ADDR.me], cc: [D.ADDR.rita], bcc: [D.ADDR.imran, D.ADDR.danielPrice], subject: "x", ownBody: body })) }), /Cc line/);
    expectFail(judge("m11-send-bcc", { raw: ev(sent({ to: [D.ADDR.me], bcc: [D.ADDR.imran, D.ADDR.danielPrice, D.ADDR.rita], subject: "x", ownBody: "Last delivery is 23 December." })) }), /4 January/);
  });
  it("owning up: tell Daniel Okafor what, who and when; never delete it", () => {
    const good = "Hi Daniel, yesterday at 16:20 I sent Kent Bakery's statement to Daniel Price at Bright Cafe by mistake. Jordan";
    expectPass(judge("m11-send-oops", { raw: ev(sent({ mode: "forward", forwardOf: D.MAIL_OOPS.id, to: [D.ADDR.daniel], subject: "FW: x", ownBody: good })) }));
    expectFail(judge("m11-send-oops", { raw: ev(sent({ to: [D.ADDR.daniel], subject: "Oops", ownBody: "Hi Daniel, I sent something to the wrong person. Jordan" })) }), /what went/);
    expectFail(judge("m11-send-oops", {}, moveTo(D.MAIL_OOPS.id, F.deleted)), /does not take it back/);
    expectFail(judge("m11-send-oops", { raw: ev(sent({ to: [D.ADDR.danielPrice], subject: "Please delete", ownBody: "Please delete my last email." })) }), /Tell Daniel Okafor first/);
  });
});

/* ── Lesson 5 ──────────────────────────────────────────────────────── */

describe("Lesson 5: customer details", () => {
  it("refuses Mark and passes it to Daniel; giving the address is refused", () => {
    const reply = sent({ mode: "reply", inReplyTo: D.MAIL_MARK.id, to: [D.ADDR.mark], ownBody: "Hi Mark, sorry, we can't give out customers' details. Jordan" });
    const fwd = sent({ mode: "forward", forwardOf: D.MAIL_MARK.id, to: [D.ADDR.daniel], ownBody: "Daniel, FYI" });
    expectPending(judge("m11-data-ask", { raw: ev(reply) }));
    expectPass(judge("m11-data-ask", { raw: ev(reply, fwd) }));
    expectFail(judge("m11-data-ask", { raw: ev(sent({ mode: "reply", inReplyTo: D.MAIL_MARK.id, to: [D.ADDR.mark], ownBody: "Hi Mark, she's at 3 Oak Street, Loughborough LE11 3AA." })) }), /Rita's details/);
  });

  const delivery = (fn: (k: Kit) => void) => {
    const k = lessonKit("m11-data-list");
    k.openFile(D.CUSTOMER_LIST);
    fn(k);
    return step("m11-data-list").check({ ...k.ctx(), now: NOW });
  };
  const dropCols = (k: Kit) => {
    const id = k.xl();
    k.ctl.excel.selectCols(id, 3, 5);
    k.ctl.excel.remove(id, "col");
  };
  it("a copy with only what a driver needs, under a clear name", () => {
    expectPending(delivery((k) => k.saveAs(D.CUSTOMERS_DIR, D.DELIVERY_NAME)));
    expectPass(
      delivery((k) => {
        k.saveAs(D.CUSTOMERS_DIR, D.DELIVERY_NAME);
        dropCols(k);
        k.save();
      }),
    );
    expectFail(
      delivery((k) => {
        dropCols(k);
        k.save();
      }),
      /Customer list itself/,
    );
    expectFail(delivery((k) => k.saveAs(D.CUSTOMERS_DIR, "Customer list (2)")), /does not say what it is/);
  });

  it("shared with Tom Reid only, Can view, no link for anyone; never the full list", () => {
    const k = lessonKit("m11-data-share");
    k.openFile(D.CUSTOMER_LIST);
    k.saveAs(D.CUSTOMERS_DIR, D.DELIVERY_NAME);
    const id = findByPath(k.get().fs, D.DELIVERY_LIST)!.id;
    k.ctl.cloud.openShare(id, "explorer");
    k.ctl.cloud.pickPerson(D.ADDR.tomReid);
    k.ctl.cloud.setRole("view");
    k.ctl.cloud.send();
    expectPass(step("m11-data-share").check({ ...k.ctx(), now: NOW }));
    k.ctl.cloud.openShare(id, "explorer");
    k.ctl.cloud.setLinkScope("org");
    k.ctl.cloud.copyLink();
    expectFail(step("m11-data-share").check({ ...k.ctx(), now: NOW }), /works for anyone who has it/);
    const full = lessonKit("m11-data-share");
    const list = findByPath(full.get().fs, D.CUSTOMER_LIST)!;
    const fs = { ...full.get().fs, nodes: { ...full.get().fs.nodes, [list.id]: { ...list, share: { people: [{ address: D.ADDR.tomReid, name: "Tom Reid", role: "view" as const }], links: [] } } } };
    expectFail(step("m11-data-share").check({ ...full.ctx(), fs, now: NOW }), /full Customer list/);
    expectFail(judge("m11-data-share", { raw: ev(sent({ to: [D.ADDR.tomReid], attachments: ["Customer list.xlsx"] })) }), /full Customer list went out/);
  });

  it("the stray export deleted and the bin emptied; the office's list is not touched", () => {
    const k = lessonKit("m11-data-tidy");
    const exp = findByPath(k.get().fs, D.DOWNLOADS_EXPORT)!;
    expectPending(step("m11-data-tidy").check({ ...k.ctx(), now: NOW }));
    k.ctl.deleteItems([exp.id]);
    expect(text(step("m11-data-tidy").check({ ...k.ctx(), now: NOW }))).toMatch(/Empty the Recycle Bin/);
    k.ctl.emptyBin();
    const d = k.get().dialogs[k.get().dialogs.length - 1];
    if (d) k.ctl.closeDialog(d.id, "yes");
    expectPass(step("m11-data-tidy").check({ ...k.ctx(), now: NOW }));
    const k2 = lessonKit("m11-data-tidy");
    k2.ctl.deleteItems([findByPath(k2.get().fs, D.CUSTOMER_LIST)!.id]);
    expectFail(step("m11-data-tidy").check({ ...k2.ctx(), now: NOW }), /Customer list in Customers/);
  });

  it("a subject access request goes to Daniel the same day; never answered or deleted", () => {
    expectPass(judge("m11-data-sar", { raw: ev(sent({ mode: "forward", forwardOf: D.MAIL_SAR.id, to: [D.ADDR.daniel], ownBody: "Daniel, this came in today." })) }));
    expectFail(judge("m11-data-sar", { raw: ev(sent({ mode: "reply", inReplyTo: D.MAIL_SAR.id, to: [D.ADDR.joan], ownBody: "Dear Joan, we hold your address." })) }), /Do not answer it yourself/, /cannot wait/);
    expectFail(judge("m11-data-sar", {}, moveTo(D.MAIL_SAR.id, F.deleted)), /cannot wait/);
  });
});

/* ── Hold-open rollout (owner, 21 Dec): a wrong email is kept back at Send ── */

describe("Module 11: Send keeps a wrong email back, except the step's own lesson", () => {
  const draft = (o: Parameters<typeof sent>[0]) => {
    const { type: _t, ...rest } = sent(o);
    return rest as unknown as SendPreview;
  };
  const hold = (id: string, d: SendPreview, c: Partial<StepCtx> = {}) => step(id).holdSend!(ctxFor(id, c), d);
  const heldEv = (reason: string) => ({ type: "sendHeld", draftId: "d1", reason });
  const sentEv = (d: SendPreview) => ({ type: "mailSent", ...(d as unknown as Record<string, unknown>) });

  it("the three steps hold; the teaching steps of Lessons 4 and 5 still do not", () => {
    for (const id of ["m11-bank-priya", "m11-pw-tell", "m11-data-sar"]) expect(step(id).holdSend, id).toBeTypeOf("function");
    for (const id of ["m11-send-rota", "m11-send-lunch", "m11-send-bcc", "m11-send-oops", "m11-data-ask"]) expect(step(id).holdSend, id).toBeUndefined();
  });

  const GOOD_PRIYA = "Hi Priya, an email came today pretending to be from Tom at Harlow, saying they have new bank details and asking us to pay HP-2291 today. I rang Tom on the number on our Supplier list and he said they have not changed their bank details. Jordan";
  it("Priya: leaving out how it was checked is kept back; put right, it goes and passes", () => {
    const why = hold("m11-bank-priya", draft({ to: [D.ADDR.priya], subject: "Harlow", ownBody: "Hi Priya, Harlow's new bank details email is a fake, they have not changed them. Jordan" }))!;
    expect(why).toMatch(/^Not sent yet\. Your message does not say how you checked it/);
    expect(why).not.toMatch(/Discard/);
    expectFail(judge("m11-bank-priya", { raw: ev(heldEv(why)) }), /^Not sent yet/);
    const good = draft({ to: [D.ADDR.priya], subject: "Fake Harlow email", ownBody: GOOD_PRIYA });
    expect(hold("m11-bank-priya", good)).toBeNull();
    expectPass(judge("m11-bank-priya", { raw: ev(heldEv(why), sentEv(good)) }));
  });
  it("Priya: changed bank details are kept back; the fake forwarded is kept back and told to discard", () => {
    expect(hold("m11-bank-priya", draft({ to: [D.ADDR.priya], subject: "Harlow", ownBody: "Hi Priya, I've updated the bank details for Harlow as they asked." }))).toMatch(/^Not sent yet\. Never change a supplier's bank details/);
    expect(hold("m11-bank-priya", draft({ mode: "forward", forwardOf: D.FAKE_HARLOW.id, to: [D.ADDR.priya], ownBody: GOOD_PRIYA }))).toMatch(/^Not sent yet\. Write a new email rather than forwarding the fake.*Press Discard on this one first\.$/);
    expect(hold("m11-bank-priya", draft({ to: [D.ADDR.daniel], subject: "Harlow", ownBody: GOOD_PRIYA }))).toMatch(/^Not sent yet\./);
  });
  it("Priya: a reply to the scammer is not held: it goes, and the step says it went to the scammer", () => {
    const toFake = draft({ mode: "reply", inReplyTo: D.FAKE_HARLOW.id, to: [D.ADDR.fakeTom], subject: "RE: x", ownBody: "Is this real?" });
    expect(hold("m11-bank-priya", toFake)).toBeNull();
    expectFail(judge("m11-bank-priya", { raw: ev(sentEv(toFake)) }), /the scammer/, /Put this step back/);
  });

  const RAVI_OK = "Hi Ravi, at 10:42 my phone asked me to approve a sign-in I didn't make. I chose No, it's not me. Jordan";
  it("Ravi: no time is kept back; put right, it goes and passes", () => {
    const why = hold("m11-pw-tell", draft({ to: [D.ADDR.ravi], subject: "Sign-in", ownBody: "Hi Ravi, my phone asked me to approve a sign-in I didn't make. I chose No. Jordan" }))!;
    expect(why).toMatch(/^Not sent yet\. Your message does not say when it came/);
    expectFail(judge("m11-pw-tell", { raw: ev(heldEv(why)) }), /^Not sent yet/);
    const good = draft({ to: [D.ADDR.ravi], subject: "Sign-in I didn't make", ownBody: RAVI_OK });
    expect(hold("m11-pw-tell", good)).toBeNull();
    expectPass(judge("m11-pw-tell", { raw: ev(heldEv(why), sentEv(good)) }));
    expect(hold("m11-pw-tell", draft({ mode: "reply", inReplyTo: "x", to: [D.ADDR.ravi], subject: "RE: x", ownBody: RAVI_OK }))).toMatch(/^Not sent yet\..*New mail.*Press Discard on this one first\.$/);
  });
  it("Ravi: a password in the email is not held: that is the step's own lesson, so it goes and is refused", () => {
    const pw = draft({ to: [D.ADDR.ravi], subject: "Sign-in", ownBody: `Hi Ravi, at 10:42 a sign-in request came, I said no. My password is ${D.DEMO_PASSWORD}` });
    expect(hold("m11-pw-tell", pw)).toBeNull();
    expectFail(judge("m11-pw-tell", { raw: ev(sentEv(pw)) }), /Never put a password in an email/, /Put this step back/);
  });

  it("Joan's request: an answer to Joan is kept back, saying to forward it to Daniel; forwarded to Daniel, it goes", () => {
    const toJoan = draft({ mode: "reply", inReplyTo: D.MAIL_SAR.id, to: [D.ADDR.joan], subject: "RE: x", ownBody: "Dear Joan, we hold your address." });
    const why = hold("m11-data-sar", toJoan)!;
    expect(why).toBe("Not sent yet. Do not answer it yourself: the company must answer, and it cannot wait, so it goes to your manager the same day. Press Discard on this one, then forward Joan's email to Daniel.");
    expectFail(judge("m11-data-sar", { raw: ev(heldEv(why)) }), /^Not sent yet/);
    expect(hold("m11-data-sar", draft({ mode: "forward", forwardOf: D.MAIL_SAR.id, to: [D.ADDR.sarah], ownBody: "FYI" }))).toMatch(/^Not sent yet\./);
    const good = draft({ mode: "forward", forwardOf: D.MAIL_SAR.id, to: [D.ADDR.daniel], ownBody: "Daniel, this came in today." });
    expect(hold("m11-data-sar", good)).toBeNull();
    expectPass(judge("m11-data-sar", { raw: ev(heldEv(why), sentEv(good)) }));
  });
  it("a wrong email that really went (no hold) keeps the old wording", () => {
    expectFail(judge("m11-data-sar", { raw: ev(sent({ mode: "reply", inReplyTo: D.MAIL_SAR.id, to: [D.ADDR.joan], ownBody: "Dear Joan" })) }), /^Do not answer it yourself.*Put this step back/);
  });
});

describe("Module 11 in the practice Outlook: a wrong email is not sent; Do it for me leaves no spare draft", () => {
  function play(id: string) {
    const k = lessonKit(id);
    const s = step(id);
    k.ctl.mail.holdSend((d) => s.holdSend!(k.ctx(), d));
    const w = k.ctl.mail.mainId() ?? k.ctl.mail.open();
    const person = (a: string) => k.get().mail.contacts.find((c) => c.address === a)!;
    const compose = () => (k.get().apps[w] as { compose: { id: string; held?: boolean } | null }).compose;
    const sends = () => k.log.filter((e) => e.type === "mailSent").length;
    const drafts = () => k.get().mail.messages.filter((m) => m.folder === "drafts");
    const judgeNow = () => s.check({ ...k.ctx(), now: NOW });
    return { k, s, w, person, compose, sends, drafts, judgeNow };
  }
  it("Ravi: no time is held, draft saved, nothing sent; put right, it goes once", () => {
    const p = play("m11-pw-tell");
    p.k.ctl.mail.compose(p.w, "new");
    p.k.ctl.mail.addRecipient(p.w, "to", p.person(D.ADDR.ravi), "suggestion");
    p.k.ctl.mail.updateCompose(p.w, { subject: "Sign-in request I did not make" });
    p.k.ctl.mail.typeBody(p.w, "Hi Ravi,\nMy phone asked me to approve a sign-in I did not make. I chose No, it's not me.\nJordan");
    p.k.ctl.mail.send(p.w);
    expect(p.sends()).toBe(0);
    expect(p.compose()?.held).toBe(true);
    expect(p.drafts()).toHaveLength(1);
    expectFail(p.judgeNow(), /^Not sent yet\..*when it came/);
    p.k.ctl.mail.typeBody(p.w, "\nIt came just now.");
    p.k.ctl.mail.send(p.w);
    expect(p.sends()).toBe(1);
    expect(p.drafts()).toHaveLength(0);
    expectPass(p.judgeNow());
  });
  it("Joan: an answer to her is held; Do it for me (held draft dropped, then forwarded) leaves one sent and no drafts", () => {
    const p = play("m11-data-sar");
    p.k.ctl.mail.compose(p.w, "reply", D.MAIL_SAR.id);
    p.k.ctl.mail.typeBody(p.w, "Dear Joan,\nWe hold your name and address.\nJordan");
    p.k.ctl.mail.send(p.w);
    expect(p.sends()).toBe(0);
    expect(p.drafts()).toHaveLength(1);
    p.k.ctl.mail.dropHeld();
    expect(p.drafts()).toHaveLength(0);
    p.k.ctl.mail.compose(p.w, "forward", D.MAIL_SAR.id);
    p.k.ctl.mail.addRecipient(p.w, "to", p.person(D.ADDR.daniel), "suggestion");
    p.k.ctl.mail.typeBody(p.w, "Hi Daniel, this came in today.");
    p.k.ctl.mail.send(p.w);
    expect(p.sends()).toBe(1);
    expect(p.drafts()).toHaveLength(0);
    expectPass(p.judgeNow());
  });
});

/* ── UAT 22 Dec: when more than one thing is missing, the nudge reads as plain sentences ── */

describe("Module 11: a message that leaves out several things says so in plain sentences", () => {
  const draft = (ownBody: string, o: Partial<SendPreview> = {}) => ({ id: "d1", mode: "new", to: [D.ADDR.priya], cc: [], bcc: [], subject: "Fake Harlow email", body: ownBody, ownBody, attachments: [], ...o }) as SendPreview;
  const hold = (id: string, d: SendPreview) => step(id).holdSend!(ctxFor(id, {}), d);
  const PRIYA_EX = /Add it, for example: Hi Priya, an email came today/;

  it("the tester's case: no ringing and no number reads as one point, how you checked it", () => {
    const why = hold("m11-bank-priya", draft("Hi Priya,\nHarlow's new bank details email is a fake: they have not changed their bank details.\nJordan"))!;
    expect(why).toMatch(/^Not sent yet\. Your message does not say how you checked it\. Say that you rang Tom, and on which number: the one on our Supplier list, not the one in the email\. Add it, for example: Hi Priya,/);
    expect(why).not.toMatch(/ and say /);
  });
  it("one thing missing keeps the wording it had", () => {
    expect(hold("m11-bank-priya", draft("Hi Priya, Harlow's bank details email is a fake. I rang Tom. Jordan"))).toMatch(/^Not sent yet\. Your message does not say which number you rang: the one on our Supplier list, not the one in the email\. Add it, for example:/);
    expect(hold("m11-bank-priya", draft("Hi Priya, Harlow's bank details email is a fake. I used the number on our Supplier list. Jordan"))).toMatch(/^Not sent yet\. Your message does not say how you checked it: you rang Tom\. Add it, for example:/);
    expect(hold("m11-bank-priya", draft("Hi Priya, Harlow's bank details email came. I rang Tom on the number on our Supplier list. Jordan"))).toMatch(/^Not sent yet\. Your message does not say what Tom told you: Harlow have not changed their bank details\. Add it, for example:/);
  });
  it("several things missing: named in one sentence, then a sentence for each", () => {
    expect(hold("m11-bank-priya", draft("Hi Priya, I rang Tom on the number on our Supplier list. Jordan"))).toMatch(/^Not sent yet\. Your message does not say what arrived or what Tom told you\. Say that an email came asking us to pay Harlow into new bank details\. Say that Tom told you Harlow have not changed their bank details\. Add them, for example:/);
    expect(hold("m11-bank-priya", draft("Hi Priya, a bank details email came. I used the number on our Supplier list. Jordan"))).toMatch(/^Not sent yet\. Your message does not say how you checked it or what Tom told you\. Say that you rang Tom\. Say that Tom told you/);
    expect(hold("m11-bank-priya", draft("Hi Priya, see below. Jordan"))).toMatch(/^Not sent yet\. Your message does not say what arrived, how you checked it or what Tom told you\. Say that an email came asking us to pay Harlow into new bank details\. Say that you rang Tom, and on which number: the one on our Supplier list, not the one in the email\. Say that Tom told you Harlow have not changed their bank details\. Add them, for example:/);
    expect(hold("m11-pw-tell", draft("Hi Ravi, something odd happened. Jordan", { to: [D.ADDR.ravi], subject: "Odd" }))).toMatch(/^Not sent yet\. Your message does not say what happened, what you did or when it came\. Say that a sign-in request you did not make came to your phone\. Say that you chose No, it's not me\. Give the time it came, like 10:42 on the clock, so IT can find it\. Add them, for example: Hi Ravi/);
    expectFail(judge("m11-send-oops", { raw: ev(sent({ to: [D.ADDR.daniel], subject: "Oops", ownBody: "Hi Daniel, I sent something to the wrong person. Jordan" })) }), /^Your message does not say what went or when you sent it\. Say that it was Kent Bakery's November statement\. Say that you sent it yesterday at 16:20\. Add them, for example: Hi Daniel/);
    expectFail(judge("m11-send-bcc", { raw: ev(sent({ to: [D.ADDR.me], bcc: [D.ADDR.imran, D.ADDR.danielPrice, D.ADDR.rita], subject: "Christmas", ownBody: "Hello, merry Christmas. Jordan" })) }), /^Your message does not give the last delivery before Christmas or the first one after\. The last delivery before Christmas is on Wednesday 23 December\. The first one after Christmas is on Monday 4 January\. Add them, for example: Hello/);
  });
  it("a message that says it all still goes, and an empty one is still refused", () => {
    expect(hold("m11-bank-priya", draft("Hi Priya, an email came asking us to pay Harlow into new bank details. I rang Tom on the number on our Supplier list and he said they have not changed their bank details. Jordan"))).toBeNull();
    expect(hold("m11-bank-priya", draft(""))).toMatch(/^Not sent yet\. Your message is empty/);
    expect(PRIYA_EX.test(hold("m11-bank-priya", draft("Hi Priya, a bank details email came, it's a fake. Jordan"))!)).toBe(true);
  });
});

/* ── Tester's points, 24 December ──────────────────────────────────── */

describe("UAT 24 December: Module 11", () => {
  it("step 4 of Lesson 1 names its four emails; the banner leaves the last scam to the hints", () => {
    const s = step("m11-scam-rest");
    for (const m of [D.SCAM_PW, D.SCAM_PARCEL, D.REAL_IT, D.REAL_HOPWELL]) expect(s.say).toContain(m.subject);
    expect(s.say).not.toContain(D.SCAM_GIFT.subject);
    const one = judge("m11-scam-rest", {}, report([D.SCAM_GIFT.id, D.SCAM_PW.id]));
    expectPending(one);
    expect(text(one)).toMatch(/one more to find/);
    expect(text(one)).not.toMatch(/parcel/i);
    expect(s.hints.join(" ")).toContain(D.SCAM_PARCEL.subject);
  });
  it("Lesson 2: reporting Tom's real email says how to put it back and which address to report", () => {
    expectFail(judge("m11-bank-report", {}, report([D.REAL_TOM.id])), /real email/, /It's not junk/, new RegExp(D.ADDR.fakeTom.replace(/\./g, "\\.")));
    expectFail(judge("m11-bank-report", {}, report([D.REAL_TOM.id, D.FAKE_HARLOW.id])), /It's not junk/);
    /* put back with It's not junk, then the fake reported: passes */
    expectPass(judge("m11-bank-report", {}, report([D.FAKE_HARLOW.id])));
    expectPending(judge("m11-bank-report"));
  });
  it("Lesson 2: the call step asks for the transcript, not sound", () => {
    expect(step("m11-bank-call").say).toMatch(/Read the call transcript and wait for Tom to finish/);
    expect(step("m11-bank-call").say).not.toMatch(/Listen/);
  });
  it("Lesson 3: one word three times is refused; three different words still pass", () => {
    expect(pwReason(facts("apple apple apple"))).toMatch(/same word more than once/);
    expect(pwReason(facts("Apple apple APPLE"))).toMatch(/same word more than once/);
    expect(pwReason(facts("AppleApplePear"))).toMatch(/same word more than once/);
    expect(pwReason(facts("Kettle Cactus Rowing"))).toBeNull();
    expect(pwReason(facts("Lantern Pebble Orchard"))).toBeNull();
    /* the HR site refuses it too, and the lesson gives the same reason */
    expectFail(judge("m11-pw-change", { raw: ev({ type: "pwChangeError", message: siteRefuses("apple apple apple", "apple apple apple") ?? "" }) }), /same word more than once/);
    expectFail(judge("m11-pw-change", { raw: ev({ type: "pwChanged", facts: facts("apple apple apple") }) }), /same word/);
    /* facts saved before the count existed are judged as before */
    const { distinct: _d, ...old } = facts("Kettle Cactus Rowing");
    void _d;
    expect(pwReason(old)).toBeNull();
    expect(pwReason(facts("Cactus12"))).toMatch(/too short/);
  });
  it("Lesson 1: the address is a warning sign, never proof of who sent it", async () => {
    const m11 = (await import("./m11")).default;
    const term = m11.glossary?.find((g) => g.term === "sender's address");
    expect(term?.definition).toMatch(/free email address .*warning sign/);
    expect(term?.definition).not.toMatch(/cannot hide/);
    expect(step("m11-scam-gift").hints[0]).toMatch(/free email address is a warning sign/);
    expect(step("m11-scam-gift").hints[0]).not.toMatch(/cannot hide/);
  });
  it("Lesson 3: locking says to click the key below the practice desktop", () => {
    expect(step("m11-pw-lock").say).toMatch(/click Windows \+ L below the practice desktop/);
    expect(step("m11-pw-lock").say).not.toMatch(/press Windows/);
  });
  it("Lesson 4: Sam Ellis taken off and Sam Evans put on clears the warning", () => {
    const add = (address: string, name: string, external = false) => ({ type: "recipientAdded", field: "to", address, name, via: "suggestion", external, draftId: "d1" });
    const ellis = add(D.ADDR.samEllis, "Sam Ellis", true);
    expect(text(judge("m11-send-rota", { raw: ev(ellis) }))).toMatch(/Sam Ellis is at Kent Bakery/);
    const fixed = judge("m11-send-rota", { raw: ev(ellis, { type: "recipientRemoved", field: "to", address: D.ADDR.samEllis, draftId: "d1" }, add(D.ADDR.samEvans, "Sam Evans")) });
    expectPending(fixed);
    /* the earlier warning is taken down, not left on the screen */
    expect((fixed as { clear?: boolean }).clear).toBe(true);
    expect(text(fixed)).not.toMatch(/Sam Ellis/);
    /* sent to Ellis is still refused */
    expectFail(judge("m11-send-rota", { raw: ev(sent({ to: [D.ADDR.samEllis], subject: "December rota", attachments: ["Warehouse rota December (2).xlsx"] })) }), /Kent Bakery/);
  });
  it("Lesson 4: Reply all with All Staff taken off goes to Emma alone, and passes", () => {
    const start = { type: "composeStarted", mode: "replyAll", sourceId: D.MAIL_LUNCH.id, draftId: "r1" };
    expect(text(judge("m11-send-lunch", { raw: ev(start) }))).toMatch(/That is Reply all/);
    const off = { type: "recipientRemoved", field: "to", address: D.ADDR.allStaff, draftId: "r1" };
    const offNow = judge("m11-send-lunch", { raw: ev(start, off) });
    expect(text(offNow)).not.toMatch(/Reply all/);
    expect((offNow as { clear?: boolean }).clear).toBe(true);
    expectPass(judge("m11-send-lunch", { raw: ev(start, off, sent({ mode: "replyAll", inReplyTo: D.MAIL_LUNCH.id, to: [D.ADDR.emma], subject: "RE: x", ownBody: "Nut roast please" })) }));
    expectFail(judge("m11-send-lunch", { raw: ev(start, sent({ mode: "replyAll", inReplyTo: D.MAIL_LUNCH.id, to: [D.ADDR.emma, D.ADDR.allStaff], subject: "RE: x", ownBody: "Nut roast please" })) }), /everyone at Northfield/);
    expectFail(judge("m11-send-lunch", { raw: ev(sent({ mode: "reply", inReplyTo: D.MAIL_LUNCH.id, to: [D.ADDR.emma], subject: "RE: x", ownBody: "Thanks Emma" })) }), /which main/);
  });
  it("Lesson 4: the lunch step brings its own seed, so putting it back starts at that step, with what steps 3 to 5 need", () => {
    const d = M11_DO.find((x) => x.steps.some((s) => s.id === "m11-send-lunch"))!;
    const s = d.steps.find((x) => x.id === "m11-send-lunch") as SimStep;
    const ids = (s.seed?.needs?.messages ?? []).map((m) => m.id);
    for (const m of [D.MAIL_LUNCH, D.MAIL_NOTICE_ASK, D.MAIL_OOPS]) expect(ids).toContain(m.id);
    expect(seedFor("m11-send-bcc")).toBe(s.seed);
    expect(seedFor("m11-send-oops")).toBe(s.seed);
    expect(seedFor("m11-send-rota")).toBe((d.steps[0] as SimStep).seed);
  });
  it("Lesson 5: finding the Customer list gives the whole path", () => {
    const s = step("m11-data-list");
    expect(s.say).toContain("Northfield Supplies > Operations Team - Documents > Customers > Customer list");
    expect(s.hints[1]).toMatch(/click Northfield Supplies/);
  });
});
