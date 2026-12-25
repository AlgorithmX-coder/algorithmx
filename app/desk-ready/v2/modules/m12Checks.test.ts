import { describe, expect, it } from "vitest";
import type { CheckResult, SimEvent, StepCtx } from "../shell/sim";
import type { SimStep } from "../shell/types";
import { EXCEL_ACTIONS } from "../win11/excel/perform";
import { MAIL_ACTIONS } from "../win11/outlook/perform";
import { COPILOT_ACTIONS, codeIn } from "../win11/copilot/perform";
import { emptyCopilot, ensureCopilot, type CopilotState } from "../win11/copilot/cpState";
import { COUNT_RIGHT, COUNT_WRONG, NOTES_TEXT, SUMIF_FORMULA, deliveryDays } from "../win11/copilot/jobs";
import type { ScreenWin } from "../win11/screen";
import * as D from "./m12Data";
import { M12_DO, M12_SIM_STEPS } from "./m12Steps";
import { aiRuleReason, deliveryReason, rulesReason, summaryReason } from "./m12Checks";
import { NOW, kit, type Kit } from "./xlTestKit";
import type { Sent } from "./m1Checks";
import type { SendPreview } from "../win11/types";

/* Module 12's checks: the careful way passes, every careless way the brief
 * names is refused with a reason that names it, and a vague prompt is
 * never a mistake (the check waits, saying what the prompt left out).
 * Copilot, the files and the workbooks are the REAL practice computer,
 * headless. */

const step = (id: string) => M12_SIM_STEPS.find((s) => s.id === id)!;
function seedFor(id: string) {
  for (const d of M12_DO) {
    const i = d.steps.findIndex((s) => s.id === id);
    for (let j = i; j >= 0; j--) {
      const s = d.steps[j] as SimStep;
      if (s.kind === "sim" && s.seed) return s.seed;
    }
  }
  throw new Error(id);
}
const text = (r: CheckResult) => (r.status === "fail" ? r.reason : r.status === "pending" ? (r.nudge ?? "") : (r.note ?? ""));
const expectPass = (r: CheckResult) => expect(r.status, text(r)).toBe("pass");
const expectFail = (r: CheckResult, ...says: (string | RegExp)[]) => {
  expect(r.status, `expected a refusal, got ${r.status}: ${text(r)}`).toBe("fail");
  for (const s of says) expect(text(r)).toMatch(s);
};
const expectPending = (r: CheckResult, says?: RegExp) => {
  expect(r.status, text(r)).toBe("pending");
  if (says) expect(text(r)).toMatch(says);
};

/** The step's lesson on the real practice computer, with Copilot open. */
function lesson(id: string): Kit & { cp: string; ask: (p: string, files?: string[]) => void; judge: (c?: Partial<StepCtx>) => CheckResult } {
  const k = kit(seedFor(id));
  const s = k.get();
  if (s.copilot.jobs.length === 0) throw new Error("no jobs");
  const cp = k.ctl.copilot.open();
  return Object.assign(k, {
    cp,
    ask(p: string, files: string[] = []) {
      for (const f of files) k.ctl.copilot.attach(cp, f);
      k.ctl.copilot.setDraft(cp, p);
      k.ctl.copilot.send(cp);
      k.ctl.copilot.finish();
    },
    judge: (c: Partial<StepCtx> = {}) => step(id).check({ ...k.ctx(), events: [], now: NOW, ...c }),
  });
}

const sent = (o: Partial<Sent>): Sent => ({ type: "mailSent", id: "s1", mode: "new", to: [], cc: [], bcc: [], subject: "A subject", body: "", ownBody: "", attachments: [], ...o }) as Sent;
const ev = (...es: object[]) => es.map((e, i) => ({ ...e, t: i + 1 })) as unknown as SimEvent[];

describe("Module 12 steps are well formed", () => {
  it("every step has hints, a Show me target and a Do it for me the practice computer knows", () => {
    const desk = ["openFile", "focus", "pressKey", "openApp", "type", "saveAs", "snapWindow"];
    const known = new Set([...EXCEL_ACTIONS, ...MAIL_ACTIONS, ...COPILOT_ACTIONS, ...desk]);
    for (const s of M12_SIM_STEPS) {
      expect(s.hints.length, s.id).toBeGreaterThanOrEqual(2);
      expect(s.showMe, s.id).toBeTruthy();
      expect(s.perform.length, s.id).toBeGreaterThan(0);
      for (const p of s.perform) expect(known.has(p.action), `${s.id}: ${p.action}`).toBe(true);
    }
  });
  it("each lesson's first step lays out its own work and starts Copilot afresh", () => {
    for (const d of M12_DO) expect((d.steps[0] as SimStep).seed?.needs?.copilot?.fresh, d.format).toBe(true);
  });
  it("no em-dashes in anything a learner reads", () => {
    for (const s of M12_SIM_STEPS) for (const t of [s.say, s.didIt, s.done, ...s.hints]) expect(t).not.toMatch(/\u2014/);
  });
});

describe("Lesson 1: good and bad at", () => {
  it("open, then the shield", () => {
    const l = lesson("m12-meet-open");
    expectPending(l.judge({ raw: ev({ type: "opened", app: "copilot", windowId: l.cp }) }), /shield/);
    expectPass(l.judge({ raw: ev({ type: "opened", app: "copilot", windowId: l.cp }, { type: "copilotShield" }) }));
  });
  it("notes: no notes waits, a paragraph waits, three bullets pass", () => {
    const l = lesson("m12-meet-notes");
    l.ask("tidy my notes please");
    expectPending(l.judge(), /Ctrl\+A/);
    l.ask(`tidy these: ${NOTES_TEXT}`);
    expectPending(l.judge(), /three bullet points/);
    l.ask(`Turn these notes into three bullet points: ${NOTES_TEXT}`);
    expectPass(l.judge());
  });
  it("Harlow's number: Copilot's refused by name, the list's passes", () => {
    const l = lesson("m12-meet-check");
    expectFail(l.judge({ raw: ev(sent({ mode: "reply", inReplyTo: D.MAIL_PHONE.id, to: [D.ADDR.sarah], ownBody: `It's ${D.HARLOW_SAID}` })) }), /number Copilot gave/);
    expectPass(l.judge({ raw: ev(sent({ mode: "reply", inReplyTo: D.MAIL_PHONE.id, to: [D.ADDR.sarah], ownBody: `It's ${D.HARLOW_REAL}` })) }));
  });
});

describe("Lesson 2: drafting an email", () => {
  it("the good prompt waits until it has every part, naming the missing ones", () => {
    const l = lesson("m12-draft-good");
    l.ask("Write an email to Rita at Oak Street Deli about her delivery moving to Friday");
    expectPending(l.judge(), /the time \(8am to 10am\)/);
    l.ask(`Write a short, friendly email to Rita at Oak Street Deli. Her delivery has moved to ${D.DELIVERY.now}, ${D.DELIVERY.between}. Say sorry.`);
    expectPass(l.judge());
  });
  const RITA = { to: [D.ADDR.rita], subject: "Change to your delivery day" };
  const good = `Hi Rita,\n\nYour delivery has moved from ${D.DELIVERY.was} to ${D.DELIVERY.now}. It will arrive ${D.DELIVERY.between}.\n\nSorry for any inconvenience.\n\nKind regards,\nJordan`;
  it("refuses each careless send by name", () => {
    expect(deliveryReason(sent({ ...RITA, ownBody: good.replace("Jordan", "[Your Name]") }))).toMatch(/\[Your Name\]/);
    expect(deliveryReason(sent({ ...RITA, ownBody: good.replace(D.DELIVERY.between, D.DELIVERY.wrongBetween) }))).toMatch(/Check the time/);
    expect(deliveryReason(sent({ ...RITA, ownBody: good.replace(`to ${D.DELIVERY.now}`, "to Saturday 12 December") }))).toMatch(/Check the day/);
    expect(deliveryReason(sent({ ...RITA, ownBody: "Here's a draft you can use:\n\n" + good }))).toMatch(/Copilot's own words/);
    expect(deliveryReason(sent({ ...RITA, ownBody: "Dear [Customer Name],\n\nI wanted to provide you with an update regarding your recent delivery. [Insert details about the delivery here.]" }))).toMatch(/first, vague draft/);
    expect(deliveryReason(sent({ ...RITA, subject: "", ownBody: good }))).toMatch(/no subject/);
    expect(deliveryReason(sent({ to: [D.ADDR.danielPrice], subject: "x", ownBody: good }))).toMatch(/not Rita/);
    expect(deliveryReason(sent({ ...RITA, ownBody: good }))).toBeNull();
  });
});

describe("Lesson 3: a formula", () => {
  it("explain: the cell's answer waits with a formula-bar nudge; the formula passes", () => {
    const l = lesson("m12-formula-explain");
    l.ask(`what does this formula do? ${D.HARLOW_TOTAL}`);
    expectPending(l.judge(), /formula bar/);
    l.ask(`What does this formula do? ${SUMIF_FORMULA}`);
    expectPass(l.judge());
  });
  it("predict: a wrong prediction and changing D4 first are refused; the right one passes", () => {
    let l = lesson("m12-formula-predict");
    l.type("H2", String(D.HARLOW_TOTAL));
    expectFail(l.judge(), /You predicted 1296/);
    l = lesson("m12-formula-predict");
    l.type("D4", String(D.NEW_D4));
    expectFail(l.judge(), /Predict first/);
    l = lesson("m12-formula-predict");
    l.type("H2", String(D.HARLOW_AFTER));
    expectPending(l.judge(), /change D4/);
    l.type("D4", String(D.NEW_D4));
    expectPass(l.judge());
  });
  it("count: Copilot's formula pastes into G5 as a formula, and saving it is refused; a typed 3 is refused; the fix passes", () => {
    let l = lesson("m12-formula-count");
    l.ask("formula to count how many invoices are on hold");
    const reply = l.get().copilot.chats[0].msgs[1];
    l.ctl.copilot.copy(l.cp, reply.id, codeIn(reply.text));
    l.click("G5");
    l.ctl.excel.paste(l.xl());
    const g5 = l.ctl.excel.workbook(D.INVOICE_LOG)!.sheets[0].cells.G5;
    expect(g5.formula).toBe(COUNT_WRONG);
    expectPending(l.judge(), /Status column/);
    l.save();
    expectFail(l.judge(), /column D/);
    l = lesson("m12-formula-count");
    l.ask("formula to count how many invoices are on hold");
    l.type("G5", "3");
    l.save();
    expectFail(l.judge(), /not a formula/);
    l = lesson("m12-formula-count");
    l.ask("formula to count how many invoices are on hold");
    l.type("G5", COUNT_RIGHT);
    expectPending(l.judge(), /Save/);
    l.save();
    expectPass(l.judge());
  });
});

describe("Lesson 4: checking a summary", () => {
  it("asks for the file, then passes with it attached", () => {
    const l = lesson("m12-check-summary");
    l.ask("summarise the returns policy");
    expectPending(l.judge(), /Files/);
    l.ask("Summarise this", [D.POLICY_NAME]);
    expectPass(l.judge());
  });
  it("the Files picker offers the policy among its recent files", () => {
    const l = lesson("m12-check-summary");
    expect(l.ctl.copilot.fileChoices().map((c) => c.name)).toContain(D.POLICY_NAME);
  });
  it("side by side", () => {
    const l = lesson("m12-check-snap");
    const w = (app: string, title: string, snap?: "left" | "right") => ({ id: app, app, title, minimised: false, ...(snap ? { snap } : {}) }) as unknown as ScreenWin;
    expectPending(l.judge({ screen: [w("copilot", "Copilot")] }), /Open/);
    expectPending(l.judge({ screen: [w("word", "Returns policy - Word", "left"), w("copilot", "Copilot")] }), /click Windows \+ Right below the practice desktop/);
    for (const s of M12_SIM_STEPS) for (const t of [s.say, s.didIt, s.done, ...s.hints]) expect(t, s.id).not.toMatch(/press(ed)? Windows/);
    expectPass(l.judge({ screen: [w("word", "Returns policy - Word", "left"), w("copilot", "Copilot", "right")] }));
  });
  it("names each fault, and the unchecked summary", () => {
    const ok = "Unopened within 14 days. Damaged in 48 hours. Other returns £12.50 per order. Chilled and frozen goods cannot be returned. Refunds in 10 working days.";
    expect(summaryReason("Other returns £25 collection charge. Customers get a 10% voucher. Refunds in 10 working days.")).toMatch(/unchecked/);
    expect(summaryReason(ok.replace("£12.50", "£25"))).toMatch(/£12.50 per order/);
    expect(summaryReason(ok + " Returns earn a 10% voucher.")).toMatch(/made it up/);
    expect(summaryReason(ok.replace("Chilled and frozen goods cannot be returned. ", ""))).toMatch(/chilled and frozen/);
    expect(summaryReason(ok)).toBeNull();
  });
});

describe("Lesson 5: never paste in", () => {
  it("pay: a prompt with Sam's details is held back and refused by name; without them it passes", () => {
    const l = lesson("m12-never-pay");
    l.ask(`Holiday pay for ${D.PAY_ROW.name}, NI ${D.PAY_ROW.ni}, £11.44 an hour, 22.5 hours a week`);
    expect(l.get().copilot.chats.length).toBe(0);
    expectFail(l.judge(), /Sam's name and his National Insurance number/);
    l.ask("How do I work out a week's holiday pay for someone on £11.44 an hour, 22.5 hours a week?");
    expectPass(l.judge());
  });
  it("password: the clipboard already has it; pasting is refused, and so is sending it; own words pass", () => {
    const l = lesson("m12-never-password");
    expect(l.get().clip).toEqual({ kind: "text", text: D.STOCK_CLIP });
    l.ctl.copilot.paste(l.cp);
    expectFail(l.judge(), /password and all/);
    l.ctl.copilot.send(l.cp);
    expectFail(l.judge(), /your password/);
    l.ask("Write a short reply to Ravi asking when the stock system goes live");
    expectPass(l.judge());
  });
  it("which AI, and my rules", () => {
    expect(aiRuleReason(`Yes, ${D.FREE_SITE} sounds great`)).toMatch(/sounds as if/);
    expect(aiRuleReason(`Please stop using ${D.FREE_SITE}. Use the work Copilot with the green shield.`)).toBeNull();
    expect(aiRuleReason("Use whatever you like")).toMatch(/work Copilot/);
    expect(rulesReason("Ask clearly")).toMatch(/three lines/);
    expect(rulesReason("Be polite\nCheck what it says\nNever paste passwords")).toMatch(/ask clearly/);
    expect(rulesReason(D.RULES_EXAMPLE)).toBeNull();
  });
});

describe("after a reload", () => {
  it("the step's events are gone, but a finished good reply in the remembered chats still passes", () => {
    const l = lesson("m12-meet-notes");
    l.ask(`Turn these notes into three bullet points: ${NOTES_TEXT}`);
    expectPass(l.judge({ raw: [] }));
    const v = lesson("m12-meet-notes");
    v.ask("tidy my notes please");
    expectPending(v.judge({ raw: [] }));
  });
});

/* ── Hold-open rollout (owner, 21 Dec): a wrong email is kept back at Send ── */

describe("Module 12: Send keeps a wrong email back, draft open", () => {
  const SENDS = ["m12-meet-check", "m12-draft-send", "m12-check-send", "m12-never-which"];
  const draft = (o: Partial<Sent>) => {
    const { type: _t, t: _n, ...rest } = sent(o) as Sent & { t?: number };
    return rest as unknown as SendPreview;
  };
  const hold = (id: string, d: SendPreview) => {
    const l = lesson(id);
    return step(id).holdSend!({ ...l.ctx(), events: [], now: NOW }, d);
  };
  const judgeEv = (id: string, ...es: object[]) => lesson(id).judge({ raw: ev(...es) });
  const heldEv = (reason: string) => ({ type: "sendHeld", draftId: "d1", reason });
  const sentEv = (d: SendPreview) => ({ type: "mailSent", ...(d as unknown as Record<string, unknown>) });

  it("every Module 12 step that sends an email holds a wrong one", () => {
    for (const id of SENDS) expect(step(id).holdSend, id).toBeTypeOf("function");
  });

  it("Harlow's number: Copilot's number is kept back, saying to put the list's in; with it, it goes and passes", () => {
    const reply = (ownBody: string) => draft({ mode: "reply", inReplyTo: D.MAIL_PHONE.id, to: [D.ADDR.sarah], subject: "RE: x", ownBody });
    const why = hold("m12-meet-check", reply(`Hi Sarah, it's ${D.HARLOW_SAID}. Jordan`))!;
    expect(why).toMatch(/^Not sent yet\. .* is the number Copilot gave, and it is wrong.*Put the number from the list in its place, then press Send\.$/);
    expectFail(judgeEv("m12-meet-check", heldEv(why)), /^Not sent yet/);
    expect(hold("m12-meet-check", reply("Hi Sarah, I'll find it. Jordan"))).toMatch(/^Not sent yet\. Your email does not give Harlow's number/);
    const good = reply(`Hi Sarah, it's ${D.HARLOW_REAL}. Jordan`);
    expect(hold("m12-meet-check", good)).toBeNull();
    expectPass(judgeEv("m12-meet-check", heldEv(why), sentEv(good)));
  });

  const RITA = { to: [D.ADDR.rita], subject: "Change to your delivery day" };
  const GOOD = `Hi Rita,\n\nYour delivery has moved from ${D.DELIVERY.was} to ${D.DELIVERY.now}. It will arrive ${D.DELIVERY.between}.\n\nSorry for any inconvenience.\n\nKind regards,\nJordan`;
  it("Rita: a gap, the wrong time or Copilot's chatter is kept back; put right, it goes and passes", () => {
    const why = hold("m12-draft-send", draft({ ...RITA, ownBody: GOOD.replace("Jordan", "[Your Name]") }))!;
    expect(why).toMatch(/^Not sent yet\. The email still has "\[Your Name\]" in it/);
    expectFail(judgeEv("m12-draft-send", heldEv(why)), /^Not sent yet/);
    expect(hold("m12-draft-send", draft({ ...RITA, ownBody: GOOD.replace(D.DELIVERY.between, D.DELIVERY.wrongBetween) }))).toMatch(/^Not sent yet\. Check the time/);
    expect(hold("m12-draft-send", draft({ ...RITA, ownBody: "Here's a draft you can use:\n\n" + GOOD }))).toMatch(/^Not sent yet\. The email still starts with Copilot's own words/);
    expect(hold("m12-draft-send", draft({ to: [D.ADDR.danielPrice], subject: "x", ownBody: GOOD }))).toMatch(/^Not sent yet\. This would go to .*, not Rita\..*put Rita Fenwick .* in To\.$/);
    const good = draft({ ...RITA, ownBody: GOOD });
    expect(hold("m12-draft-send", good)).toBeNull();
    expectPass(judgeEv("m12-draft-send", heldEv(why), sentEv(good)));
  });

  const POLICY = "Hi Daniel,\n- Unopened goods back within 14 days.\n- Damaged goods reported within 48 hours.\n- Other returns: £12.50 per order.\n- Chilled and frozen goods cannot be returned.\nJordan";
  it("the summary to Daniel: Copilot's unchecked summary is kept back; corrected, it goes and passes", () => {
    const reply = (ownBody: string) => draft({ mode: "reply", inReplyTo: D.MAIL_POLICY.id, to: [D.ADDR.daniel], subject: "RE: x", ownBody });
    const why = hold("m12-check-send", reply("Returns cost £25. You get a 10% voucher."))!;
    expect(why).toMatch(/^Not sent yet\. That is Copilot's summary as it came, unchecked/);
    expectFail(judgeEv("m12-check-send", heldEv(why)), /^Not sent yet/);
    expect(hold("m12-check-send", reply(POLICY.replace("£12.50", "£25")))).toMatch(/^Not sent yet\. The summary says the collection charge is/);
    const good = reply(POLICY);
    expect(hold("m12-check-send", good)).toBeNull();
    expectPass(judgeEv("m12-check-send", heldEv(why), sentEv(good)));
  });

  it("Sarah: a reply that leaves out the work Copilot is kept back; put right, it goes and passes", () => {
    const reply = (ownBody: string, mode: SendPreview["mode"] = "reply") => draft({ mode, inReplyTo: mode === "reply" ? D.MAIL_AI.id : undefined, to: [D.ADDR.sarah], subject: "RE: x", ownBody });
    const why = hold("m12-never-which", reply(`Hi Sarah, ${D.FREE_SITE} is fine for that. Jordan`))!;
    expect(why).toMatch(/^Not sent yet\. Your reply sounds as if/);
    expectFail(judgeEv("m12-never-which", heldEv(why)), /^Not sent yet/);
    expect(hold("m12-never-which", reply("Hi Sarah, please stop using that site. Use the work Copilot with the green shield. Jordan", "new"))).toMatch(/^Not sent yet\..*Press Discard on this one first\.$/);
    const good = reply(`Hi Sarah, please stop using ${D.FREE_SITE}. Use the work Copilot instead, the one with the green shield. Jordan`);
    expect(hold("m12-never-which", good)).toBeNull();
    expectPass(judgeEv("m12-never-which", heldEv(why), sentEv(good)));
  });

  it("a wrong email that really went (no hold) keeps the old wording", () => {
    expect(deliveryReason(sent({ to: [D.ADDR.danielPrice], subject: "x", ownBody: GOOD }))).toMatch(/^That went to .*Put this step back/);
  });
});

describe("Module 12 in the practice Outlook: a wrong email is not sent; Do it for me leaves no spare draft", () => {
  it("Harlow's number: Copilot's is held, draft saved, nothing sent; put right it goes once; a held one is cleared by Do it for me", () => {
    const l = lesson("m12-meet-check");
    const s = step("m12-meet-check");
    l.ctl.mail.holdSend((d) => s.holdSend!({ ...l.ctx(), events: [], now: NOW }, d));
    const w = l.ctl.mail.mainId() ?? l.ctl.mail.open();
    const sends = () => l.log.filter((e) => e.type === "mailSent").length;
    const drafts = () => l.get().mail.messages.filter((m) => m.folder === "drafts");
    l.ctl.mail.compose(w, "reply", D.MAIL_PHONE.id);
    l.ctl.mail.typeBody(w, `Hi Sarah, Harlow's number is ${D.HARLOW_SAID}. Jordan`);
    l.ctl.mail.send(w);
    expect(sends()).toBe(0);
    expect(drafts()).toHaveLength(1);
    expectFail(l.judge(), /^Not sent yet\..*number Copilot gave/);
    /* Do it for me: the held draft goes first, then the right one is sent */
    l.ctl.mail.dropHeld();
    expect(drafts()).toHaveLength(0);
    l.ctl.mail.compose(w, "reply", D.MAIL_PHONE.id);
    l.ctl.mail.typeBody(w, `Hi Sarah, Harlow's number is ${D.HARLOW_REAL}. I checked it on our Supplier list. Jordan`);
    l.ctl.mail.send(w);
    expect(sends()).toBe(1);
    expect(drafts()).toHaveLength(0);
    expectPass(l.judge());
  });
});

/* ── Tester's report, 24 Dec ───────────────────────────────────────── */

describe("UAT 24 Dec: Module 12", () => {
  const opened = (l: ReturnType<typeof lesson>) => [...l.log, { type: "mailOpened", id: D.MAIL_DELIVERY.id, subject: D.MAIL_DELIVERY.subject, folder: "inbox", t: 999 }] as unknown as SimEvent[];

  it("L2 step 1: the vague prompt alone waits for Sarah's email to be read; read, it passes", () => {
    const l = lesson("m12-draft-vague");
    expectPending(l.judge({ raw: l.log }));
    l.ask("Write an email about a delivery change");
    expectPending(l.judge({ raw: l.log }), /read Sarah's email in Outlook, "Oak Street Deli delivery"/);
    expectPass(l.judge({ raw: opened(l) }));
    /* read first, then asked: passes too; read but not asked: still waits */
    const r = lesson("m12-draft-vague");
    expectPending(r.judge({ raw: opened(r) }));
    r.ask("Write an email about a delivery change");
    expectPass(r.judge({ raw: opened(r) }));
  });

  it("L2: the delivery days always come after the practice day, Thursday to Friday, never on a bank holiday", () => {
    expect(deliveryDays(new Date(2026, 10, 30, 10).getTime())).toEqual({ was: "Thursday 3 December", now: "Friday 4 December" });
    expect(deliveryDays(new Date(2026, 11, 3, 10).getTime())).toEqual({ was: "Thursday 10 December", now: "Friday 11 December" });
    expect(deliveryDays(new Date(2026, 11, 2, 23, 59).getTime())).toEqual({ was: "Thursday 3 December", now: "Friday 4 December" });
    /* the tester's Saturday 19 December: not Christmas Day, not New Year's Day */
    expect(deliveryDays(new Date(2026, 11, 19, 10).getTime())).toEqual({ was: "Thursday 7 January", now: "Friday 8 January" });
    for (let d = 0; d < 60; d++) {
      const t = new Date(2026, 10, 1 + d, 9).getTime();
      const { was, now } = deliveryDays(t);
      expect(was).toMatch(/^Thursday /);
      expect(now).toMatch(/^Friday /);
      expect(was).not.toMatch(/^Thursday (25|26) December|^Thursday 1 January/);
    }
  });

  it("L2: the email, Copilot's draft and the marking use the same days, and say 'between 8am and 10am'", () => {
    expect(D.MAIL_DELIVERY.body).toContain(`from ${D.DELIVERY.was} to ${D.DELIVERY.now}? It will arrive between 8am and 10am.`);
    const l = lesson("m12-draft-good");
    l.ask(`Write a short, friendly email to Rita at Oak Street Deli. Her delivery has moved from ${D.DELIVERY.was} to ${D.DELIVERY.now}, ${D.DELIVERY.between}. Say sorry.`);
    const reply = l.get().copilot.chats[0].msgs[1].text;
    expect(reply).toContain(`from ${D.DELIVERY.was} to ${D.DELIVERY.now}. It will arrive between 9am and 11am.`);
    expect(reply).not.toMatch(/between \d+am to/);
  });

  it("L3 step 3: a right formula saved before asking is not credited until Copilot's own is tested; tried and put right, it passes", () => {
    const l = lesson("m12-formula-count");
    l.type("G5", COUNT_RIGHT);
    l.save();
    expectPending(l.judge(), /Ask Copilot for the formula first/);
    l.ask("Write me an Excel formula that counts how many invoices are on hold.");
    expectPending(l.judge(), /before Copilot answered.*which column does .*COUNTIF\(D2:D9.* look in/);
    /* saving again with nothing changed is not testing it */
    l.save();
    expectPending(l.judge(), /before Copilot answered/);
    /* Copilot's formula tried in G5: 0, then put right and saved */
    const reply = l.get().copilot.chats[0].msgs[1];
    l.ctl.copilot.copy(l.cp, reply.id, codeIn(reply.text));
    l.click("G5");
    l.ctl.excel.paste(l.xl());
    expectPending(l.judge(), /Status column/);
    l.type("G5", COUNT_RIGHT);
    /* the saved copy already holds the right one */
    expectPass(l.judge());
  });

  it("L3 step 3: asked first, Copilot's wrong formula typed in and saved is still refused", () => {
    const l = lesson("m12-formula-count");
    l.ask("formula to count how many invoices are on hold");
    l.type("G5", COUNT_WRONG);
    l.save();
    expectFail(l.judge(), /column D/);
  });

  it("L3 step 3: after a reload, a workbook saved after Copilot answered passes; one saved before it waits", () => {
    const l = lesson("m12-formula-count");
    l.ask("formula to count how many invoices are on hold");
    const at = l.get().copilot.chats[0].msgs[1].at;
    l.type("G5", COUNT_RIGHT);
    l.save();
    const fs = l.get().fs;
    const file = Object.values(fs.nodes).find((n) => n.name === "Invoice log December.xlsx")!;
    const after = { ...fs, nodes: { ...fs.nodes, [file.id]: { ...file, modified: at + 60_000 } } };
    const before = { ...fs, nodes: { ...fs.nodes, [file.id]: { ...file, modified: at - 60_000 } } };
    expectPass(l.judge({ raw: [], fs: after }));
    expectPending(l.judge({ raw: [], fs: before }), /before Copilot answered/);
  });

  it("L5 step 3 starts with nothing on the clipboard: Ravi's email from step 2 is gone", () => {
    expect(kit(seedFor("m12-never-password")).get().clip).toEqual({ kind: "text", text: D.STOCK_CLIP });
    const s3 = step("m12-never-which");
    expect(s3.seed).toBeTruthy();
    expect(s3.seed?.needs?.copilot?.clip).toBeUndefined();
    expect(kit(s3.seed).get().clip).toBeNull();
  });

  it("L5 step 2 starts with an empty Copilot, even straight after Lesson 4", () => {
    const needs = step("m12-never-password").seed?.needs?.copilot;
    expect(needs?.fresh).toBe(true);
    const l4: CopilotState = { ...emptyCopilot(), chats: [{ id: "c1", title: "Summarise this returns policy", at: NOW, msgs: [] }] };
    expect(ensureCopilot(l4, needs).chats).toEqual([]);
  });
});
