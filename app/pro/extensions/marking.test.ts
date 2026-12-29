import { describe, expect, it } from "vitest";
import module01 from "./module01";
import type { ExtensionTask } from "./types";

type Of<K extends ExtensionTask["kind"]> = Extract<ExtensionTask, { kind: K }>;
import {
  buildOnePager,
  rankRisks,
  topRisks,
  layersNeeded,
  emptyAnswer,
  extensionResumeLabel,
  isExtensionFinished,
  pickReflection,
  resumeAt,
  returnTarget,
  reflectionResult,
  tasksDone,
  levelFor,
  markChain,
  markRate,
  rateLine,
  rateWords,
  markRegister,
  markTask,
  markTreat,
  markWrite,
  parseExtensionSave,
  riskSentence,
  notYetLine,
  chainWords,
  registerLine,
  registerWords,
  writeIssueLine,
  NOT_YET_DEFAULT,
  type ChainAnswer,
  type RateAnswer,
  type RegisterAnswer,
  type TreatAnswer,
  type WriteAnswer,
} from "./marking";

const task = <K extends string>(id: string, kind: K) => {
  const t = module01.tasks.find((x) => x.id === id);
  if (!t || t.kind !== kind) throw new Error(`no ${kind} task ${id}`);
  return t;
};
const rate = task("rate", "rate") as Of<"rate">;
const reg = task("register", "register") as Of<"register">;
const treat = task("treat", "treat") as Of<"treat">;
const chain = task("chain", "chain") as Of<"chain">;
const write = task("write", "write") as Of<"write">;

/* The right answers, built from the content's own answer data. */
const rightRate = (): RateAnswer => JSON.parse(JSON.stringify(rate.answer));
const rightRegister = (): RegisterAnswer => ({
  picks: Object.fromEntries(reg.items.map((i) => [i.id, Object.fromEntries(reg.slots.map((s) => [s.id, i.accept[s.id][0]]))])),
  place: Object.fromEntries(reg.items.map((i) => [i.id, { ...i.place }])),
});
/* Two fitting layers on every risk, so it passes whichever two are on top. */
const rightTreat = (): TreatAnswer =>
  Object.fromEntries(treat.items.map((i) => {
    const fit = i.controls.filter((c) => c.fits).slice(0, 2);
    return [i.id, { treatment: i.accept[0], ticked: fit.map((c) => c.id), tags: Object.fromEntries(fit.map((c) => [c.id, c.kind])) }];
  }));
const rightChain = (): ChainAnswer => ({ order: chain.steps.map((s) => s.id), pick: chain.pick.answer });
const opening = "The biggest risk is that everyone shares one login to patient records with no MFA, so one phishing email could expose every record. Give each person their own login with MFA this month, then keep a backup where ransomware cannot reach it.";

describe("rate: one step out is close enough, the dominant pillar must be top", () => {
  it("passes the content's own answer", () => {
    const r = markRate(rate, rightRate());
    expect(r.ok).toBe(true);
    expect(Object.values(r.rows).every((x) => x.mark === "right")).toBe(true);
  });
  it("is not complete until every cell is rated", () => {
    const r = markRate(rate, emptyAnswer(rate) as RateAnswer);
    expect(r.complete).toBe(false);
    expect(r.ok).toBe(false);
  });
  it("counts one step out as near", () => {
    const a = rightRate();
    a.records.i = 2; // medium -> high
    const r = markRate(rate, a);
    expect(r.rows.records.mark).toBe("near");
    expect(r.ok).toBe(true);
  });
  it("fails a cell two steps out", () => {
    const a = rightRate();
    a.booking.c = 2; // low -> high
    expect(markRate(rate, a).rows.booking.problem).toBe("far");
  });
  it("fails when the dominant pillar is not at the top", () => {
    const a = rightRate();
    a.xray.i = 1; // integrity matters most for an X-ray
    const r = markRate(rate, a);
    expect(r.rows.xray.problem).toBe("dominant");
    expect(r.ok).toBe(false);
  });
  it("fails rating everything high when the answer is not all high", () => {
    const a = rightRate();
    a.records = { c: 2, i: 2, a: 2 };
    expect(markRate(rate, a).rows.records.problem).toBe("flat");
  });
});

describe("register: compose each risk, place it, one square out is near", () => {
  it("passes the content's own answer", () => {
    expect(markRegister(reg, rightRegister()).ok).toBe(true);
  });
  it("accepts one square out for an ordinary risk", () => {
    const a = rightRegister();
    a.place.r3 = { x: 2, y: 1 };
    const r = markRegister(reg, a);
    expect(r.items.r3.place).toBe("near");
    expect(r.ok).toBe(true);
  });
  it("needs the top risk in its exact square", () => {
    const a = rightRegister();
    a.place.r1 = { x: 1, y: 2 };
    const r = markRegister(reg, a);
    expect(r.items.r1.topExact).toBe(false);
    expect(r.ok).toBe(false);
  });
  it("fails a weakness that does not fit the threat", () => {
    const a = rightRegister();
    a.picks.r2.weakness = "wifi";
    const r = markRegister(reg, a);
    expect(r.items.r2.composed).toBe(false);
    expect(r.ok).toBe(false);
  });
  it("fails a risk two squares out, and an unplaced one", () => {
    const a = rightRegister();
    a.place.r4 = { x: 0, y: 0 };
    expect(markRegister(reg, { ...a, place: { ...a.place, r4: { x: 2, y: 2 } } }).items.r4.place).toBe("near");
    const far = { ...a, place: { ...a.place, r2: { x: 0, y: 0 } } };
    expect(markRegister(reg, far).items.r2.place).toBe("off");
    const none = { ...a, place: { ...a.place, r2: null } };
    expect(markRegister(reg, none).complete).toBe(false);
  });
  it("reads each risk as a sentence from the learner's own picks", () => {
    expect(riskSentence(reg, "r1", { weakness: "shared", asset: "records" })).toBe("A phishing email exploits the shared login with no MFA to reach every patient record.");
    expect(riskSentence(reg, "r1", { weakness: null, asset: null })).toBe("A phishing email exploits ... to reach ....");
  });
  it("turns a square into a level", () => {
    expect(levelFor({ x: 2, y: 2 })).toEqual({ level: "High", score: 9 });
    expect(levelFor({ x: 1, y: 2 }).level).toBe("High");
    expect(levelFor({ x: 1, y: 1 }).level).toBe("Medium");
    expect(levelFor({ x: 0, y: 2 }).level).toBe("Medium");
    expect(levelFor({ x: 0, y: 1 }).level).toBe("Low");
  });
});

describe("treat: a fitting treatment, fitting controls, the right tags, enough layers", () => {
  const modelTop = () => topRisks(treat, reg, rightRegister());
  it("passes the content's own answer", () => {
    expect(markTreat(treat, rightTreat(), modelTop()).ok).toBe(true);
  });
  it("needs more than one layer on the top two risks", () => {
    const a = rightTreat();
    a.r1 = { ...a.r1, ticked: a.r1.ticked.slice(0, 1) };
    const r = markTreat(treat, a, modelTop());
    expect(r.items.r1.enough).toBe(false);
    expect(r.items.r1.needed).toBe(2);
    expect(r.ok).toBe(false);
  });
  it("refuses insurance as a control: transfer, not a fix", () => {
    const a = rightTreat();
    a.r1 = { ...a.r1, ticked: [...a.r1.ticked, "insure"], tags: { ...a.r1.tags, insure: "corrective" } };
    expect(markTreat(treat, a).items.r1.misfits).toEqual(["insure"]);
  });
  it("refuses patching the X-ray PC, which cannot be updated", () => {
    const a = rightTreat();
    a.r4 = { treatment: "reduce", ticked: ["patch"], tags: { patch: "preventive" } };
    expect(markTreat(treat, a).items.r4.ok).toBe(false);
  });
  it("catches a wrong tag and an untagged control", () => {
    const a = rightTreat();
    a.r3 = { treatment: "reduce", ticked: ["separate"], tags: { separate: "detective" } };
    expect(markTreat(treat, a).items.r3.wrongTags).toEqual(["separate"]);
    a.r3 = { treatment: "reduce", ticked: ["separate"], tags: {} };
    const r = markTreat(treat, a);
    expect(r.items.r3.untagged).toEqual(["separate"]);
    expect(r.complete).toBe(false);
  });
  it("takes avoid for the guest Wi-Fi, but not transfer for the top risk", () => {
    const a = rightTreat();
    a.r3 = { ...a.r3, treatment: "avoid" };
    expect(markTreat(treat, a).items.r3.treatment).toBe(true);
    a.r1 = { ...a.r1, treatment: "transfer" };
    expect(markTreat(treat, a).items.r1.treatment).toBe(false);
  });
});

describe("treat: 'your top two' are the learner's own, from their grid in task 2", () => {
  const one = (id: string): TreatAnswer[string] => {
    const fit = treat.items.find((i) => i.id === id)!.controls.filter((c) => c.fits)[0];
    return { treatment: "reduce", ticked: [fit.id], tags: { [fit.id]: fit.kind } };
  };
  it("ranks by level, then impact, then likelihood, then register order", () => {
    expect(rankRisks(reg, rightRegister())).toEqual(["r1", "r2", "r3", "r4"]);
    // Same score (6): the one that would hurt more first.
    const a = rightRegister();
    a.place.r3 = { x: 2, y: 1 }; // likely, medium: 6
    expect(rankRisks(reg, a).slice(0, 2)).toEqual(["r1", "r2"]); // R2 possible, high: also 6, but more impact
    // Same square: register order.
    const b = rightRegister();
    b.place.r3 = { x: 2, y: 2 };
    expect(rankRisks(reg, b)).toEqual(["r1", "r3", "r2", "r4"]);
    // Nothing placed yet: the expected squares.
    expect(rankRisks(reg, emptyAnswer(reg) as RegisterAnswer)).toEqual(["r1", "r2", "r3", "r4"]);
  });
  it("the UAT case: guest Wi-Fi ranked second on the grid needs two layers, ransomware third needs one", () => {
    const grid = rightRegister();
    grid.place.r3 = { x: 2, y: 2 }; // the tester's second
    expect(markRegister(reg, grid).ok).toBe(true); // a grid that passes task 2
    const top = topRisks(treat, reg, grid);
    expect(top).toEqual(["r1", "r3"]);
    const a = rightTreat();
    a.r2 = one("r2");
    a.r3 = one("r3");
    const r = markTreat(treat, a, top);
    expect(r.items.r2).toMatchObject({ needed: 1, enough: true, ok: true });
    expect(r.items.r3).toMatchObject({ needed: 2, enough: false, ok: false });
    a.r3 = rightTreat().r3;
    expect(markTreat(treat, a, top).ok).toBe(true);
    expect(markTask(treat, a, top).ok).toBe(true);
  });
  it("every risk that can land in the top two has enough fitting controls to pass", () => {
    for (const i of treat.items) expect(i.controls.filter((c) => c.fits).length, i.id).toBeGreaterThanOrEqual(treat.top!.layers);
  });
  it("every grid that passes task 2 keeps R1, the top risk, first", () => {
    const squares = (p: { x: number; y: number }) => [-1, 0, 1].flatMap((dx) => [-1, 0, 1].map((dy) => ({ x: p.x + dx, y: p.y + dy }))).filter((q) => q.x >= 0 && q.x <= 2 && q.y >= 0 && q.y <= 2);
    const [r2, r3, r4] = ["r2", "r3", "r4"].map((id) => squares(reg.items.find((i) => i.id === id)!.place));
    for (const p2 of r2) for (const p3 of r3) for (const p4 of r4) {
      const g = rightRegister();
      Object.assign(g.place, { r2: p2, r3: p3, r4: p4 });
      expect(markRegister(reg, g).ok).toBe(true);
      expect(topRisks(treat, reg, g)[0]).toBe("r1");
      expect(layersNeeded(treat, "r1", topRisks(treat, reg, g))).toBe(2);
    }
  });
  it("orders the one-pager the same way", () => {
    const grid = rightRegister();
    grid.place.r3 = { x: 2, y: 2 };
    const sheet = buildOnePager(module01, { register: grid, treat: rightTreat() });
    expect(sheet.rows.map((r) => r.code)).toEqual(["R1", "R3", "R2", "R4"]);
  });
});

describe("chain: the order and the one control that breaks it", () => {
  it("passes the right order and MFA", () => {
    expect(markChain(chain, rightChain()).ok).toBe(true);
  });
  it("starts in an order that is not already right", () => {
    expect(markChain(chain, { order: chain.start, pick: chain.pick.answer }).orderOk).toBe(false);
  });
  it("fails training as the certain breaker", () => {
    const r = markChain(chain, { ...rightChain(), pick: "training" });
    expect(r.pickOk).toBe(false);
    expect(r.ok).toBe(false);
  });
});

describe("write: long enough, written as sentences, then compared", () => {
  it("needs the comparison before it counts", () => {
    expect(markWrite(write, { text: opening, compared: false }).ok).toBe(false);
    expect(markWrite(write, { text: opening, compared: true }).ok).toBe(true);
  });
  it("refuses a short answer and a bullet list", () => {
    expect(markWrite(write, { text: "Shared login is bad.", compared: true }).ok).toBe(false);
    const list = "- shared login with no MFA is the biggest risk to every record\n- give everyone their own login with MFA\n- move the backup offline so ransomware cannot reach it";
    expect(markWrite(write, { text: list, compared: true }).paragraph).toBe(false);
  });
  it("ticks the self-checks the opening meets", () => {
    const r = markWrite(write, { text: opening, compared: true });
    expect(r.checks).toEqual({ top: true, first: true, next: true });
    expect(markWrite(write, { text: "The practice should think carefully about its online booking website and the waiting room, because those are important to patients.", compared: true }).checks.top).toBe(false);
  });
});

describe("write: a sensible opening, not just twenty words", () => {
  const ready = (text: string) => markWrite(write, { text, compared: false });
  it("refuses one word over and over (the UAT case: 'a' twenty times)", () => {
    const r = ready(Array(20).fill("a").join(" "));
    expect(r.longEnough).toBe(true);
    expect(r.issue).toBe("repeats");
    expect(r.ready).toBe(false);
    expect(markWrite(write, { text: Array(20).fill("a").join(" "), compared: true }).ok).toBe(false);
    expect(ready(Array(10).fill("login risk").join(" ")).issue).toBe("repeats");
    expect(markTask(write, { text: Array(20).fill("a").join(" "), compared: true }).ok).toBe(false);
  });
  it("refuses too few different real words, and keyboard mashing", () => {
    expect(ready("a b c d e f g h i j k l m n o p q r s t u").issue).toBe("variety");
    expect(ready("sdf ghj klm qwr tzx vbn sdf ghj klm qwr tzx vbn sdf ghj klm qwr tzx vbn sdf ghj").issue).not.toBeNull();
    expect(ready("ok ok so so it is to be or no ok so it is to be or no as is login").issue).toBe("variety");
  });
  it("refuses real sentences that say nothing about the practice", () => {
    const r = ready("I really enjoyed this module and I think everyone should learn more about staying safe online because it matters a great deal today.");
    expect(r.issue).toBe("scenario");
    expect(r.ready).toBe(false);
  });
  it("accepts honest openings, including ones that differ from the model", () => {
    const good = [
      opening,
      write.model,
      "The biggest risk is that all staff share one login with no MFA, so a single phishing email could open every patient record. First, give everyone their own login with MFA.",
      "Ransomware could lock the server and the backup together, because the backup drive stays plugged in. Unplug it and keep a second copy offline this week.",
      "Patient records are at risk because everybody uses the same password and nobody checks who signs in. Start by giving each person their own account with a second check.",
      "Right now one convincing email could let someone into every patient's record using the reception login. The first job is separate logins with two-factor checks for every member of staff.",
    ];
    for (const text of good) expect(ready(text).issue, text).toBeNull();
    for (const text of good) expect(ready(text).ready, text).toBe(true);
  });
  it("explains what is missing in plain words", () => {
    expect(writeIssueLine(write, "repeats")).toMatch(/own sentences/);
    expect(writeIssueLine(write, "variety")).toMatch(/your own words/);
    expect(writeIssueLine(write, "scenario")).toBe(write.mention!.hint);
  });
});

describe("blank answers get their own message, never 'wrong'", () => {
  it("register: names what is still blank on each risk", () => {
    const a = rightRegister();
    a.picks.r2 = { weakness: null, asset: null };
    a.place.r2 = null;
    a.picks.r4 = { weakness: "oldos", asset: null };
    const res = markRegister(reg, a);
    expect(res.items.r2.blank).toEqual(["weakness", "asset"]);
    expect(registerLine(reg, res, "r2")).toEqual({ mark: "off", text: "Not finished: choose the weakness it uses and the asset it reaches. Then place it on the grid.", why: false });
    expect(registerLine(reg, res, "r4").text).toBe("Not finished: choose the asset it reaches.");
    expect(registerLine(reg, res, "r1")).toEqual({ mark: "right", text: "Spot on. ", why: true });
    expect(notYetLine(reg, a)).toBe("R2 and R4 are not finished yet: each risk needs a weakness, an asset and a square on the grid. Finish them, then check again.");
  });
  it("register: a wrong pick and an unplaced risk read differently from a blank one", () => {
    const a = rightRegister();
    a.picks.r3.weakness = "usb";
    a.place.r4 = null;
    const res = markRegister(reg, a);
    expect(registerLine(reg, res, "r3").text).toMatch(/does not fit this threat/);
    expect(registerLine(reg, res, "r4").text).toMatch(/^Not on the grid yet/);
    expect(notYetLine(reg, a)).toMatch(/^R4 is not finished yet/);
    const b = rightRegister();
    b.picks.r3.weakness = "usb";
    expect(notYetLine(reg, b)).toBe(NOT_YET_DEFAULT);
  });
  it("register: keeps Module 1's wording, word for word, when the task sets none", () => {
    expect(registerWords(reg)).toEqual({
      compose: "Write each risk \u00b7 threat + weakness + asset",
      lead: "Threat",
      misfit: "That weakness or asset does not fit this threat. Check the site notes.",
      needs: "a weakness, an asset and a square on the grid",
    });
    const a = rightRegister();
    a.picks.r3.weakness = "usb";
    expect(registerLine(reg, markRegister(reg, a), "r3").text).toBe("That weakness or asset does not fit this threat. Check the site notes.");
  });
  it("register: uses a task's own words, and an item's own line for a pick that does not fit", () => {
    const own = {
      ...reg,
      words: { compose: "Rank each flaw", lead: "Flaw", misfit: "That does not fit this flaw.", needs: "how exposed it is, what it could give an attacker and a square on the grid" },
      items: reg.items.map((i) => (i.id === "r4" ? { ...i, misfit: "Read the camera PC's notes again." } : i)),
    };
    expect(registerWords(own)).toEqual(own.words);
    const a = rightRegister();
    a.picks.r3.weakness = "usb";
    a.picks.r4.asset = "records";
    const res = markRegister(own, a);
    expect(registerLine(own, res, "r3").text).toBe("That does not fit this flaw.");
    expect(registerLine(own, res, "r4").text).toBe("Read the camera PC's notes again.");
    const b = rightRegister();
    b.place.r2 = null;
    expect(notYetLine(own, b)).toBe("R2 is not finished yet: each risk needs how exposed it is, what it could give an attacker and a square on the grid. Finish it, then check again.");
    // Words left out fall back to Module 1's, one by one.
    expect(registerWords({ ...reg, words: { lead: "Flaw" } }).compose).toBe("Write each risk \u00b7 threat + weakness + asset");
  });
  it("chain: says when only the control is missing", () => {
    expect(notYetLine(chain, { order: chain.steps.map((s) => s.id), pick: null })).toBe("The order is right. The only thing missing is the control: pick the one that breaks the chain, then check again.");
    expect(notYetLine(chain, { order: chain.start, pick: null })).toMatch(/no control is picked yet/);
    expect(notYetLine(chain, { order: chain.steps.map((s) => s.id), pick: "training" })).toMatch(/^The order is right\. The control you picked/);
    expect(notYetLine(chain, { order: chain.start, pick: chain.pick.answer })).toMatch(/^The control is right/);
    expect(notYetLine(chain, { order: chain.start, pick: "training" })).toBe(NOT_YET_DEFAULT);
  });
  it("chain: keeps Module 1's wording, word for word, when the task sets none", () => {
    expect(chainWords(chain)).toEqual({
      orderLabel: "The easiest attack path \u00b7 first step at the top",
      noun: "control",
      aNoun: "a control",
      cue: "pick the one that breaks the chain",
      wrongLine: "does not break the chain for certain",
    });
    expect(notYetLine(chain, { order: chain.start, pick: null })).toBe("The steps marked red are in the wrong place, and no control is picked yet. Fix the order, pick a control, then check again.");
    expect(notYetLine(chain, { order: chain.steps.map((s) => s.id), pick: "training" })).toBe("The order is right. The control you picked does not break the chain for certain: read why above, then try another.");
  });
  it("chain: uses a task's own words for what is picked", () => {
    const own = { ...chain, orderLabel: "A guest's first visit", pick: { ...chain.pick, noun: "answer", cue: "pick the most likely reason", wrongLine: "is not the most likely reason" } };
    expect(chainWords(own).aNoun).toBe("an answer");
    expect(notYetLine(own, { order: chain.steps.map((s) => s.id), pick: null })).toBe("The order is right. The only thing missing is the answer: pick the most likely reason, then check again.");
    expect(notYetLine(own, { order: chain.start, pick: null })).toBe("The steps marked red are in the wrong place, and no answer is picked yet. Fix the order, pick an answer, then check again.");
    expect(notYetLine(own, { order: chain.steps.map((s) => s.id), pick: "training" })).toBe("The order is right. The answer you picked is not the most likely reason: read why above, then try another.");
    expect(notYetLine(own, { order: chain.start, pick: chain.pick.answer })).toMatch(/^The answer is right\./);
  });
});

describe("rate: the note under the table tells the truth", () => {
  it("every pillar that must be High is High in the answer, so 'except the one that matters most' is the only exception", () => {
    for (const r of rate.rows) for (const c of rate.dominant[r.id]) expect(rate.answer[r.id][c], `${r.id} ${c}`).toBe(rate.scale.length - 1);
  });
  it("rating patient records' confidentiality Medium is one step out, yet still not enough", () => {
    const a = rightRate();
    a.records.c = 1;
    const r = markRate(rate, a);
    expect(r.rows.records.cells.c).toBe("near");
    expect(r.rows.records.problem).toBe("dominant");
    expect(r.ok).toBe(false);
  });
});

describe("the whole extension", () => {
  const answers = { rate: rightRate(), register: rightRegister(), treat: rightTreat(), chain: rightChain(), write: { text: opening, compared: true } as WriteAnswer };

  it("every task passes on the content's own answers", () => {
    for (const t of module01.tasks) expect(markTask(t, answers[t.id as keyof typeof answers], topRisks(treat, reg, answers.register)).ok, t.id).toBe(true);
  });
  it("is finished only when every task is passed and every reflection question answered", () => {
    const all = module01.tasks.map((t) => t.id);
    const rightPicks = Object.fromEntries(module01.reflection.map((q) => [q.id, [q.answer]]));
    expect(tasksDone(module01, ["rate", "register", "treat", "chain"])).toBe(false);
    expect(tasksDone(module01, all)).toBe(true);
    expect(isExtensionFinished(module01, { passed: all, reflection: {} })).toBe(false);
    expect(isExtensionFinished(module01, { passed: ["rate"], reflection: rightPicks })).toBe(false);
    expect(isExtensionFinished(module01, { passed: all, reflection: rightPicks })).toBe(true);
  });
  it("builds the one-pager from the learner's own answers, highest level first", () => {
    const sheet = buildOnePager(module01, answers);
    expect(sheet.title).toBe("Northgate Dental: top cyber risks");
    expect(sheet.rows.map((r) => [r.code, r.level])).toEqual([["R1", "High"], ["R2", "High"], ["R3", "Medium"], ["R4", "Medium"]]);
    expect(sheet.rows[0].risk).toContain("shared login");
    expect(sheet.rows[0].action).toBe("Named accounts for every member of staff, with MFA");
    expect(sheet.rows[3].action).toBe("Cannot patch, so isolate it: no internet, its own network");
    expect(sheet.opening).toBe(opening);
    expect(sheet.feedback).toEqual([module01.deliverable.topNote!.met]);
  });
  it("says so when the opening misses the top risk, to the learner and not on the page", () => {
    const sheet = buildOnePager(module01, { ...answers, write: { text: "The booking site and the waiting room matter most to the practice and its patients every single day.", compared: true } });
    expect(sheet.feedback).toEqual([module01.deliverable.topNote!.missed]);
    expect(sheet.notes).not.toContain(module01.deliverable.topNote!.missed);
  });
  it("puts nothing addressed to the learner on the page itself (it is for the practice manager)", () => {
    for (const write of [answers.write, { text: "The booking site and the waiting room matter most to the practice and its patients every single day.", compared: true }]) {
      const sheet = buildOnePager(module01, { ...answers, write });
      const page = [sheet.title, sheet.subtitle, ...sheet.notes, ...sheet.rows.flatMap((r) => [r.risk, r.action])].join(" ");
      expect(page).not.toMatch(/model answer|compared with|your opening|prepared by you/i);
      expect(sheet.notes).toEqual(module01.deliverable.notes);
    }
  });
  it("reads a damaged save as a fresh start, and keeps a good one", () => {
    expect(parseExtensionSave(module01, null)).toEqual({ v: 1, open: 0, answers: {}, passed: [], reflection: {} });
    expect(parseExtensionSave(module01, { open: 99, passed: ["nope", "rate", "rate"], answers: { rate: {}, junk: 1 } })).toEqual({ v: 1, open: 0, answers: { rate: {} }, passed: ["rate"], reflection: {} });
    // Reflection picks: unknown questions and options dropped, repeats counted once, nothing kept after the right answer.
    expect(parseExtensionSave(module01, { reflection: { q1: ["a", "a", "zz", "c", "d"], nope: ["a"], q2: "a" } }).reflection).toEqual({ q1: ["a", "c"] });
    expect(parseExtensionSave(module01, { open: 2, passed: ["rate", "register"], answers: {} }).open).toBe(2);
  });
  it("on coming back, opens the next unfinished task, not the one just passed", () => {
    const s = { v: 1 as const, open: 2, answers: { rate: {}, register: {}, treat: {} }, passed: ["rate", "register", "treat"], reflection: {} };
    expect(resumeAt(module01, s).open).toBe(3);
    expect(returnTarget(module01, resumeAt(module01, s))).toEqual({ kind: "task", id: "chain" });
    // An unfinished task left open stays open.
    expect(resumeAt(module01, { ...s, open: 3 }).open).toBe(3);
    // Part-way through task 1: back to task 1. A fresh start stays at the top.
    expect(returnTarget(module01, { v: 1, open: 0, answers: { rate: {} }, passed: [], reflection: {} })).toEqual({ kind: "task", id: "rate" });
    expect(returnTarget(module01, { v: 1, open: 0, answers: {}, passed: [], reflection: {} })).toBeNull();
  });
  it("on coming back after the tasks, goes to the reflection, or the one-pager once finished", () => {
    const all = module01.tasks.map((t) => t.id);
    const rightPicks = Object.fromEntries(module01.reflection.map((q) => [q.id, [q.answer]]));
    const done = { v: 1 as const, open: 4, answers: {}, passed: all, reflection: {} };
    expect(resumeAt(module01, done)).toBe(done);
    expect(returnTarget(module01, done)).toEqual({ kind: "reflection" });
    expect(returnTarget(module01, { ...done, reflection: rightPicks })).toEqual({ kind: "done" });
  });
  it("labels the saved place", () => {
    expect(extensionResumeLabel(module01, { v: 1, open: 1, answers: {}, passed: ["rate"], reflection: {} })).toBe("Your first risk assessment, task 2 of 5: Build the risk register");
    expect(extensionResumeLabel(module01, { v: 1, open: 4, answers: {}, passed: module01.tasks.map((t) => t.id), reflection: { q1: ["c"] } })).toBe("Your first risk assessment, reflection: 1 of 5 answered");
  });
});

describe("the reflection", () => {
  const q1 = module01.reflection[0];
  const wrong = q1.options.find((o) => o.id !== q1.answer)!.id;

  it("lets a wrong answer be tried again, and closes a question once it is right", () => {
    let p = pickReflection(module01, {}, "q1", wrong);
    expect(reflectionResult(module01, p).questions.q1).toEqual({ picks: [wrong], right: false, firstTry: false });
    expect(pickReflection(module01, p, "q1", wrong)).toBe(p);
    p = pickReflection(module01, p, "q1", q1.answer);
    expect(reflectionResult(module01, p).questions.q1.right).toBe(true);
    const other = q1.options.find((o) => o.id !== q1.answer && o.id !== wrong)!.id;
    expect(pickReflection(module01, p, "q1", other)).toBe(p);
  });
  it("ignores questions and options that do not exist", () => {
    expect(pickReflection(module01, {}, "nope", "a")).toEqual({});
    expect(pickReflection(module01, {}, "q1", "zz")).toEqual({});
  });
  it("counts answered and right first time separately", () => {
    let p = {};
    for (const q of module01.reflection) p = pickReflection(module01, p, q.id, q.answer);
    p = { ...p, q2: [module01.reflection[1].options.find((o) => o.id !== module01.reflection[1].answer)!.id, module01.reflection[1].answer] };
    const r = reflectionResult(module01, p);
    expect(r).toMatchObject({ total: 5, answered: 5, firstTry: 4, done: true });
    expect(reflectionResult(module01, {})).toMatchObject({ answered: 0, firstTry: 0, done: false });
  });
});

describe("rate: a table with its own words (Module 1 keeps its own)", () => {
  it("gives Module 1 exactly its old lines and labels", () => {
    expect(rateWords(rate)).toEqual({
      label: "Impact if each is lost \u00b7 low, medium or high",
      rowHead: "Asset",
      dominant: "The pillar that matters most here should be High.",
      flat: "If everything is High, nothing stands out. Which pillar matters most?",
      note: "L = low, M = medium, H = high. One step either way counts as close enough, except for the pillar that matters most to each asset: that one must be High.",
    });
    const empty = emptyAnswer(rate) as RateAnswer;
    expect(rateLine(rate, markRate(rate, empty), empty, "records")).toEqual({ mark: "off", text: "At least one rating is unset or two steps out.", why: false });
    expect(notYetLine(rate, empty)).toBe(NOT_YET_DEFAULT);
    const a = rightRate();
    a.xray.i = 1;
    expect(rateLine(rate, markRate(rate, a), a, "xray").text).toBe("The pillar that matters most here should be High.");
    a.records = { c: 2, i: 2, a: 2 };
    expect(rateLine(rate, markRate(rate, a), a, "records").text).toBe("If everything is High, nothing stands out. Which pillar matters most?");
    const right = rightRate();
    expect(rateLine(rate, markRate(rate, right), right, "records")).toEqual({ mark: "right", text: "Spot on. ", why: true });
  });

  const own: Of<"rate"> = {
    ...rate,
    rows: rate.rows.map((r) => (r.id === "records" ? { ...r, short: "the records" } : r)),
    words: { label: "Own label", rowHead: "Question", dominant: "The log that answers it should be High.", flat: "Not every log answers it.", far: "Ask what that log records.", note: "Own note." },
  };
  it("uses the task's own words", () => {
    const w = rateWords(own);
    expect([w.label, w.rowHead, w.note]).toEqual(["Own label", "Question", "Own note."]);
    const a = rightRate();
    a.xray.i = 1;
    expect(rateLine(own, markRate(own, a), a, "xray").text).toBe("The log that answers it should be High.");
  });
  it("calls a blank row not answered yet, naming it, never wrong (rule 8)", () => {
    const empty = emptyAnswer(own) as RateAnswer;
    expect(rateLine(own, markRate(own, empty), empty, "records")).toEqual({ mark: "blank", text: "Not answered yet: rate the records in every column.", why: false });
    const half = rightRate() as RateAnswer;
    half.booking = { c: 0, i: null, a: null };
    expect(rateLine(own, markRate(own, half), half, "booking").text).toBe(`Not finished: rate ${own.rows.find((r) => r.id === "booking")!.label} for ${own.cols[1].label} and ${own.cols[2].label}.`);
    expect(notYetLine(own, empty)).toMatch(/^The records, .* still have a rating left blank\. Rate every column, then check again\.$/);
    expect(notYetLine(own, half)).toMatch(/still has a rating left blank/);
  });
  it("names the column two steps out", () => {
    const a = rightRate();
    a.booking.c = 2;
    expect(rateLine(own, markRate(own, a), a, "booking")).toEqual({ mark: "off", text: `${own.cols[0].label} is two steps out. Ask what that log records.`, why: false });
    expect(notYetLine(own, a)).toBe(NOT_YET_DEFAULT);
  });
});
