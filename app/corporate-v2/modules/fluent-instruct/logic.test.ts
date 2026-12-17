import { describe, expect, it } from "vitest";
import { practisesOf, type InstructPractise } from "@/app/ai-cleared/engine/types";
import { FLUENT_MODULE_207 } from "@/app/ai-fluent/manifests/module207";
import { allAnswered, checksOf, reduce, saveVerdict, savedLines, START, testVerdict, traceVerdict, type Action } from "./logic";

const p = practisesOf(FLUENT_MODULE_207.tracks.general!)[0] as InstructPractise;
const play = (...as: Action[]) => as.reduce((s, a) => reduce(p, s, a), START);
const right = (xs: { right?: boolean }[]) => xs.findIndex((x) => x.right);
const wrong = (xs: { right?: boolean }[]) => xs.findIndex((x) => !x.right);
const keepIds = p.candidates.filter((c) => c.keep).map((c) => c.id);
const pickGood: Action[] = keepIds.map((id) => ({ t: "toggle", id }));
const answerRight: Action[] = p.test.checks.map((c) => ({ t: "answer", line: c.line, followed: c.followed }));
const toTest: Action[] = [...pickGood, { t: "save" }, { t: "toTest" }];
const toLater: Action[] = [...toTest, ...answerRight, { t: "checkTest" }, { t: "toTestFix" }, { t: "testFix", pick: right(p.test.fix) }, { t: "toLater" }];

describe("fluent-instruct logic: choosing and saving", () => {
  it("cannot save nothing, and toggles a line on and off", () => {
    expect(play({ t: "save" }).saved).toBe(false);
    expect(play({ t: "toggle", id: "vat" }, { t: "toggle", id: "vat" }).picked).toEqual([]);
    expect(play({ t: "toggle", id: "nope" }).picked).toEqual([]);
  });

  it("is right with the four rules and nothing else, and locks once saved", () => {
    const s = play(...pickGood, { t: "save" });
    expect(saveVerdict(p, s)).toMatchObject({ tone: "ok", title: "All 4 rules, and nothing that does not belong." });
    expect(reduce(p, s, { t: "toggle", id: "oneoff" })).toBe(s);
  });

  it("is crit when a line that should stay out is saved, and names what was missed", () => {
    const s = play({ t: "toggle", id: "spell" }, { t: "toggle", id: "customer" }, { t: "save" });
    const v = saveVerdict(p, s);
    expect(v.tone).toBe("crit");
    expect(v.title).toBe("1 of 4 rules, and one line that should stay out.");
    expect(v.body).toContain("Dana Whitlock");
    expect(v.body).toContain("Worth saving too:");
    expect(v.body).not.toContain(`."."`);
    expect(v.body).not.toMatch(/\."\./);
  });

  it("is warn when only some rules are saved", () => {
    expect(saveVerdict(p, play({ t: "toggle", id: "vat" }, { t: "save" })).tone).toBe("warn");
  });

  it("always saves the old line and the four rules", () => {
    expect(savedLines(p).map((l) => l.id)).toEqual(["lead", ...keepIds]);
    expect(savedLines(p, true)[0].text).toBe(p.later.fixed);
  });
});

describe("fluent-instruct logic: the test and the old line", () => {
  it("needs every line marked before it checks", () => {
    const s = play(...toTest, { t: "answer", line: "vat", followed: true });
    expect(allAnswered(p, s)).toBe(false);
    expect(reduce(p, s, { t: "checkTest" })).toBe(s);
  });

  it("is right when the missed line is marked missed and the rest followed", () => {
    const s = play(...toTest, ...answerRight, { t: "checkTest" });
    expect(testVerdict(p, s).tone).toBe("ok");
    const all = play(...toTest, ...p.test.checks.map((c) => ({ t: "answer", line: c.line, followed: true }) as Action), { t: "checkTest" });
    expect(testVerdict(p, all)).toMatchObject({ tone: "crit", title: "It missed a line, and the check did not catch it." });
  });

  it("traces the wrong sentence to the old saved line", () => {
    const s = play(...toLater, { t: "markReply", id: "r2" }, { t: "markLine", id: "lead" }, { t: "checkLater" });
    expect(traceVerdict(p, s).tone).toBe("ok");
    const half = play(...toLater, { t: "markReply", id: "r2" }, { t: "markLine", id: "vat" }, { t: "checkLater" });
    expect(traceVerdict(p, half)).toMatchObject({ tone: "warn", title: "The right sentence, but not where it came from." });
    const none = play(...toLater, { t: "markReply", id: "r1" }, { t: "markLine", id: "vat" }, { t: "checkLater" });
    expect(traceVerdict(p, none).tone).toBe("crit");
  });

  it("will not check the later reply until both are marked", () => {
    const s = play(...toLater, { t: "markReply", id: "r2" });
    expect(reduce(p, s, { t: "checkLater" })).toBe(s);
  });

  it("runs all five checks in order to done", () => {
    const s = play(...toLater, { t: "markReply", id: "r2" }, { t: "markLine", id: "lead" }, { t: "checkLater" }, { t: "toLaterFix" }, { t: "laterFix", pick: right(p.later.fix) }, { t: "finish" });
    expect(s.phase).toBe("done");
    const checks = checksOf(p, s);
    expect(checks.map((c) => c.id)).toEqual(["save", "test", "testFix", "trace", "laterFix"]);
    expect(checks.every((c) => c.tone === "ok")).toBe(true);
  });

  it("marks wrong choices in the checks", () => {
    const s = play(
      ...toTest,
      ...answerRight,
      { t: "checkTest" },
      { t: "toTestFix" },
      { t: "testFix", pick: wrong(p.test.fix) },
      { t: "toLater" },
      { t: "markReply", id: "r2" },
      { t: "markLine", id: "lead" },
      { t: "checkLater" },
      { t: "toLaterFix" },
      { t: "laterFix", pick: wrong(p.later.fix) },
      { t: "finish" },
    );
    const tone = Object.fromEntries(checksOf(p, s).map((c) => [c.id, c.tone]));
    expect(tone).toEqual({ save: "ok", test: "ok", testFix: "warn", trace: "ok", laterFix: "warn" });
  });
});
