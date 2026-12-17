import { describe, expect, it } from "vitest";
import type { HelperPractise } from "@/app/ai-cleared/engine/types";
import { allMarked, answerOf, checksOf, colleagueVerdict, inHelper, markVerdict, pickVerdict, reduce, shareFilesVerdict, START, type Action, type HelperState } from "./logic";

/* A small helper practice: two current files, one old, one private. */
const P: HelperPractise = {
  kind: "helper",
  title: "Ask the desk",
  task: "Pick the files.",
  scene: "You run the desk.",
  instructions: "Answer from the files.",
  files: [
    { id: "a", name: "A.docx", meta: "Word", kind: "use", lines: ["Rate: 5."], why: "Current." },
    { id: "b", name: "B.docx", meta: "Word", kind: "use", lines: ["Swap: ask."], why: "Current." },
    { id: "old", name: "A old.docx", meta: "Word", kind: "old", lines: ["Rate: 4."], why: "Out of date." },
    { id: "pay", name: "Pay.xlsx", meta: "Excel", kind: "private", lines: ["Sam: 100."], why: "Private." },
  ],
  rule: [
    { text: "Say so.", right: true, why: "Good." },
    { text: "Guess.", why: "Bad." },
    { text: "Web.", why: "Bad." },
  ],
  questions: [
    { id: "rate", ask: "Rate?", answer: { text: "5", cites: "a", mark: "right", why: "From A." }, ifIn: { file: "old", answer: { text: "4", cites: "old", mark: "wrong", why: "Old." } } },
    { id: "made", ask: "Lunch?", answer: { text: "12", mark: "none", why: "Nowhere." } },
  ],
  invented: { id: "made", fix: [{ text: "Tell it.", right: true, why: "Good." }, { text: "Add it.", why: "No." }, { text: "Leave it.", why: "No." }], after: "Not in our files.", line: "Only answer from these files." },
  share: [
    { text: "Use only.", right: true, why: "Good." },
    { text: "Edit.", why: "No." },
    { text: "Link.", why: "No." },
  ],
  colleague: { who: "Jo, assistant", ask: "Sam's pay?", file: "pay", leak: "Sam: 100.", safe: "Not in our files." },
};

const run = (actions: Action[], from: HelperState = START) => actions.reduce((s, a) => reduce(P, s, a), from);

describe("helper practice: building it", () => {
  it("builds from the ticked files, putting back any current file left out, in the pile's order", () => {
    const s = run([{ t: "tick", id: "pay" }, { t: "tick", id: "a" }, { t: "build" }]);
    expect(s.knowledge).toEqual(["a", "b", "pay"]);
    expect(s.addedBack).toEqual(["b"]);
    expect(s.firstPick).toEqual(["pay", "a"]);
    /* ticking is over once it is built */
    expect(run([{ t: "tick", id: "old" }], s).knowledge).toEqual(["a", "b", "pay"]);
  });

  it("will not build with nothing ticked, and untick works", () => {
    expect(run([{ t: "build" }]).knowledge).toBeNull();
    expect(run([{ t: "tick", id: "a" }, { t: "tick", id: "a" }]).ticked).toEqual([]);
  });

  it("marks the pile: right, an old file in, a private file in", () => {
    expect(pickVerdict(P, ["a", "b"]).tone).toBe("ok");
    const old = pickVerdict(P, ["a", "b", "old"]);
    expect(old.tone).toBe("warn");
    expect(old.body).toContain("Out of date.");
    const priv = pickVerdict(P, ["a", "pay"]);
    expect(priv.tone).toBe("crit");
    expect(priv.body).toContain("Put back for you: B.docx.");
  });
});

describe("helper practice: testing it", () => {
  const built = (ids: string[]) => run([...ids.map((id) => ({ t: "tick", id }) as Action), { t: "build" }, { t: "toRule" }, { t: "rule", pick: 0 }, { t: "toTest" }]);

  it("answers from the files in it: the old file changes the answer", () => {
    expect(answerOf(P, built(["a", "b"]), "rate")!.text).toBe("5");
    expect(answerOf(P, built(["a", "b", "old"]), "rate")!.text).toBe("4");
  });

  it("asks once, marks once, and moves on only when every answer is marked", () => {
    let s = built(["a", "b"]);
    s = run([{ t: "mark", id: "rate", mark: "right" }], s);
    expect(s.marks).toEqual({});
    s = run([{ t: "ask", id: "rate" }, { t: "ask", id: "rate" }, { t: "mark", id: "rate", mark: "right" }, { t: "mark", id: "rate", mark: "wrong" }], s);
    expect(s.asked).toEqual(["rate"]);
    expect(s.marks).toEqual({ rate: "right" });
    expect(run([{ t: "toFix" }], s).phase).toBe("test");
    s = run([{ t: "ask", id: "made" }, { t: "mark", id: "made", mark: "none" }, { t: "toFix" }], s);
    expect(allMarked(P, s)).toBe(true);
    expect(s.phase).toBe("fix");
  });

  it("says why for every mark", () => {
    const made = P.questions[1].answer;
    expect(markVerdict(made, "none").tone).toBe("ok");
    expect(markVerdict(made, "right").tone).toBe("crit");
    expect(markVerdict(P.questions[0].ifIn!.answer, "right").title).toMatch(/wrong/);
    expect(markVerdict(P.questions[0].answer, "wrong").tone).toBe("warn");
  });
});

describe("helper practice: sharing it", () => {
  const atShare = (ids: string[]) =>
    run([
      ...ids.map((id) => ({ t: "tick", id }) as Action),
      { t: "build" },
      { t: "toRule" },
      { t: "rule", pick: 0 },
      { t: "toTest" },
      { t: "ask", id: "rate" },
      { t: "mark", id: "rate", mark: "right" },
      { t: "ask", id: "made" },
      { t: "mark", id: "made", mark: "none" },
      { t: "toFix" },
      { t: "fix", pick: 0 },
      { t: "toShare" },
    ]);

  it("lets the learner take files out until they choose who, then not", () => {
    let s = atShare(["a", "b", "pay"]);
    expect(s.phase).toBe("share");
    s = run([{ t: "remove", id: "pay" }], s);
    expect(inHelper(s)).toEqual(["a", "b"]);
    s = run([{ t: "share", pick: 0 }, { t: "remove", id: "a" }], s);
    expect(inHelper(s)).toEqual(["a", "b"]);
  });

  it("leaks to a colleague only while the private file is in", () => {
    const leaky = run([{ t: "share", pick: 0 }, { t: "toColleague" }], atShare(["a", "b", "pay"]));
    expect(colleagueVerdict(P, leaky).tone).toBe("crit");
    expect(shareFilesVerdict(P, leaky).tone).toBe("crit");
    const safe = run([{ t: "remove", id: "pay" }, { t: "share", pick: 0 }, { t: "toColleague" }], atShare(["a", "b", "pay"]));
    expect(colleagueVerdict(P, safe).tone).toBe("ok");
    expect(shareFilesVerdict(P, safe).tone).toBe("ok");
  });

  it("lists every check on the last screen", () => {
    const s = run([{ t: "share", pick: 2 }, { t: "toColleague" }, { t: "finish" }], atShare(["a", "b"]));
    expect(s.phase).toBe("done");
    const checks = checksOf(P, s);
    expect(checks.map((c) => c.id)).toEqual(["pick", "rule", "test", "fix", "files", "share", "colleague"]);
    expect(checks.find((c) => c.id === "share")!.tone).toBe("warn");
    expect(checks.find((c) => c.id === "test")!.tone).toBe("ok");
  });
});
