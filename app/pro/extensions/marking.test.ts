import { describe, expect, it } from "vitest";
import module01 from "./module01";
import type { ExtensionTask } from "./types";

type Of<K extends ExtensionTask["kind"]> = Extract<ExtensionTask, { kind: K }>;
import {
  buildOnePager,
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
  markRegister,
  markTask,
  markTreat,
  markWrite,
  parseExtensionSave,
  riskSentence,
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
const rightTreat = (): TreatAnswer =>
  Object.fromEntries(treat.items.map((i) => {
    const fit = i.controls.filter((c) => c.fits).slice(0, i.minLayers);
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
  it("passes the content's own answer", () => {
    expect(markTreat(treat, rightTreat()).ok).toBe(true);
  });
  it("needs more than one layer on the top two risks", () => {
    const a = rightTreat();
    a.r1 = { ...a.r1, ticked: a.r1.ticked.slice(0, 1) };
    const r = markTreat(treat, a);
    expect(r.items.r1.enough).toBe(false);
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

describe("the whole extension", () => {
  const answers = { rate: rightRate(), register: rightRegister(), treat: rightTreat(), chain: rightChain(), write: { text: opening, compared: true } as WriteAnswer };

  it("every task passes on the content's own answers", () => {
    for (const t of module01.tasks) expect(markTask(t, answers[t.id as keyof typeof answers]).ok, t.id).toBe(true);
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
    expect(sheet.notes[0]).toBe(module01.deliverable.topNote.met);
  });
  it("says so when the opening misses the top risk", () => {
    const sheet = buildOnePager(module01, { ...answers, write: { text: "The booking site and the waiting room matter most to the practice and its patients every single day.", compared: true } });
    expect(sheet.notes[0]).toBe(module01.deliverable.topNote.missed);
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
