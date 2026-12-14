import { describe, expect, it } from "vitest";
import { rulesGrade } from "@/app/ai-fluent/engine/rubric";
import { FLUENT_GRADER_RULES, mergeModelGrade, sentenceStart } from "./aiFluentGrader";

describe("sentenceStart", () => {
  it("capitalises the first letter of a line the model sent in lower case", () => {
    expect(sentenceStart("you restated the task word for word.")).toBe("You restated the task word for word.");
    expect(sentenceStart("  you have added a reader.  ")).toBe("You have added a reader.");
  });
  it("keeps leading quotes and brackets, and leaves a capital or a number alone", () => {
    expect(sentenceStart('"one page" is a clear length.')).toBe('"One page" is a clear length.');
    expect(sentenceStart("(a table) suits this reader.")).toBe("(A table) suits this reader.");
    expect(sentenceStart("Already fine.")).toBe("Already fine.");
    expect(sentenceStart("3 bullets is a clear length.")).toBe("3 bullets is a clear length.");
    expect(sentenceStart("")).toBe("");
  });
});

describe("the grader rules", () => {
  it("ask for full sentences that start with a capital", () => {
    expect(FLUENT_GRADER_RULES).toMatch(/full sentences that start with a capital letter/);
  });
  it("say a fresh chat is never marked repeated", () => {
    expect(FLUENT_GRADER_RULES).toMatch(/fresh chat[^.]*whole prompt again[^.]*never "repeated"/);
  });
});

describe("mergeModelGrade", () => {
  const turns = ["Write a summary of the report for the board.", "Write a summary of the report for the board, in five bullets."];
  const requires = ["reader" as const, "length" as const];

  it("capitalises every why line and the coaching", () => {
    const base = rulesGrade({ turns, rubric: { requires, goal: "" }, followUp: true });
    const out = {
      elements: [
        { key: "reader" as const, score: 2, why: "you named the board." },
        { key: "length" as const, score: 2, why: "five bullets is a clear length." },
      ],
      turns: [
        { i: 0, move: "moved" as const, why: "the opening send." },
        { i: 1, move: "moved" as const, why: "you added a length." },
      ],
      coach: "you have added the one thing it was missing.",
    };
    const g = mergeModelGrade({ base, out, requires, followUp: true });
    for (const e of g.elements) expect(e.why).toMatch(/^[A-Z0-9"(]/);
    expect(g.elements.map((e) => e.why)).toEqual(["You named the board.", "Five bullets is a clear length."]);
    expect(g.turns.map((t) => t.why)).toEqual(["The opening send.", "You added a length."]);
    expect(g.coach).toBe("You have added the one thing it was missing.");
  });

  it("in a fresh-chat practice, never applies the model's repeated move", () => {
    const base = rulesGrade({ turns, rubric: { requires, goal: "" }, followUp: false });
    const out = {
      elements: [
        { key: "reader" as const, score: 2, why: "you named the board." },
        { key: "length" as const, score: 2, why: "five bullets." },
      ],
      turns: [
        { i: 0, move: "moved" as const, why: "the opening send." },
        { i: 1, move: "repeated" as const, why: "you restated the task." },
      ],
      coach: "good.",
    };
    const g = mergeModelGrade({ base, out, requires, followUp: false });
    expect(g.turns[1].move).toBe("moved");
    expect(g.turns[1].why).not.toMatch(/restated/);
    /* the score does not lose the move mark */
    const kept = mergeModelGrade({ base, out: { ...out, turns: [out.turns[0], { i: 1, move: "moved" as const, why: "x" }] }, requires, followUp: false });
    expect(g.score).toBe(kept.score);
    expect(g.verdict).toBe(kept.verdict);
  });

  it("in a kept conversation, still applies the model's repeated move", () => {
    const base = rulesGrade({ turns: ["Summarise the report for the board.", "Now make it shorter."], rubric: { requires, goal: "" }, followUp: true });
    expect(base.turns[1].move).toBe("moved");
    const out = {
      elements: [],
      turns: [
        { i: 0, move: "moved" as const, why: "the opening send." },
        { i: 1, move: "repeated" as const, why: "you restated the task." },
      ],
      coach: "say what was wrong.",
    };
    const g = mergeModelGrade({ base, out, requires, followUp: true });
    expect(g.turns[1]).toMatchObject({ move: "repeated", why: "You restated the task." });
  });

  it("a fresh-chat practice still takes the model's wandered move", () => {
    const base = rulesGrade({ turns, rubric: { requires, goal: "" }, followUp: false });
    const out = { elements: [], turns: [{ i: 1, move: "wandered" as const, why: "you asked for something else." }], coach: "" };
    const g = mergeModelGrade({ base, out, requires, followUp: false });
    expect(g.turns[1].move).toBe("wandered");
  });
});
