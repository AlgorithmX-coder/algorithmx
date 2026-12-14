import { describe, expect, it } from "vitest";
import { rulesGrade } from "@/app/ai-fluent/engine/rubric";
import { FLUENT_GRADER_RULES, mergeModelGrade, readModelGrade, sentenceStart, tidyLine, verbatimQuote, type ModelGrade } from "./aiFluentGrader";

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

describe("tidyLine", () => {
  it("capitalises, drops em-dashes and says your company", () => {
    expect(tidyLine("name the reader \u2014 the board decides.")).toBe("Name the reader, the board decides.");
    expect(tidyLine("Write it for your firm's partners.")).toBe("Write it for your company's partners.");
    expect(tidyLine("Your firm needs it by Friday.")).toBe("Your company needs it by Friday.");
    expect(tidyLine("Three\u2013five bullets.")).toBe("Three\u2013five bullets.");
    expect(tidyLine(null)).toBe("");
  });
});

describe("the grader rules", () => {
  it("ask for full sentences that start with a capital", () => {
    expect(FLUENT_GRADER_RULES).toMatch(/full sentences that start with a capital letter/);
  });
  it("say a fresh chat is never marked repeated", () => {
    expect(FLUENT_GRADER_RULES).toMatch(/fresh chat[^.]*whole prompt again[^.]*never "repeated"/);
  });
  it("ask for verbatim quotes, the task's own looking-for line and a pasteable suggestion", () => {
    expect(FLUENT_GRADER_RULES).toMatch(/copied character for character/);
    expect(FLUENT_GRADER_RULES).toMatch(/lookingFor: one sentence saying what this part needed in THIS task/);
    expect(FLUENT_GRADER_RULES).toMatch(/suggestion: when met is false, one sentence the learner could paste/);
    expect(FLUENT_GRADER_RULES).toMatch(/nextMove: one sentence/);
  });
  it("never let a turn line or the next move credit a part marked not met", () => {
    expect(FLUENT_GRADER_RULES).toMatch(/never credit a part that this same answer marks as not met/);
    expect(FLUENT_GRADER_RULES).toMatch(/Say what the learner tried instead/);
  });
  it("carry the house rules: British English, no em-dashes, your company", () => {
    expect(FLUENT_GRADER_RULES).toMatch(/British English/);
    expect(FLUENT_GRADER_RULES).toMatch(/no em-dashes/);
    expect(FLUENT_GRADER_RULES).toMatch(/"your company", never "your firm"/);
    expect(FLUENT_GRADER_RULES).not.toMatch(/\u2014/);
  });
});

describe("verbatimQuote", () => {
  const prompts = ["Summarise the attached report for the Finance Director.", "Now   make it 5 bullets, and don’t use jargon."];
  it("keeps a quote that is a piece of the learner's prompt, as they typed it", () => {
    expect(verbatimQuote("for the Finance Director", prompts)).toBe("for the Finance Director");
    expect(verbatimQuote("for the finance director", prompts)).toBe("for the Finance Director");
    expect(verbatimQuote('"the attached report"', prompts)).toBe("the attached report");
    expect(verbatimQuote("make it 5 bullets", prompts)).toBe("make it 5 bullets");
    expect(verbatimQuote("Now make it 5 bullets", prompts)).toBe("Now   make it 5 bullets");
    expect(verbatimQuote("don't use jargon", prompts)).toBe("don’t use jargon");
    expect(verbatimQuote("...for the Finance Director", prompts)).toBe("for the Finance Director");
  });
  it("drops a quote the learner never wrote", () => {
    expect(verbatimQuote("for the board", prompts)).toBeNull();
    expect(verbatimQuote("Summarise the report for the Finance Director", prompts)).toBeNull();
    expect(verbatimQuote("Summarise ... Finance Director", prompts)).toBeNull();
    expect(verbatimQuote("a", prompts)).toBeNull();
    expect(verbatimQuote("", prompts)).toBeNull();
    expect(verbatimQuote(null, prompts)).toBeNull();
  });
});

describe("readModelGrade", () => {
  const good: ModelGrade = { parts: [{ key: "reader", met: true, quote: "for the board", lookingFor: "The board.", suggestion: null }], turns: [{ i: 0, move: "moved", why: "Opening.", quote: null, suggestion: null }], nextMove: "Add a length." };
  const text = (t: string) => [{ type: "text", text: t }];
  it("reads a whole answer", () => {
    const r = readModelGrade({ stop_reason: "end_turn", content: text(JSON.stringify(good)) });
    expect(r).toEqual({ ok: true, out: good });
  });
  it("refuses a cut-off answer even if it happens to parse", () => {
    expect(readModelGrade({ stop_reason: "max_tokens", content: text(JSON.stringify(good)) })).toEqual({ ok: false, reason: "truncated" });
    expect(readModelGrade({ stop_reason: "max_tokens", content: text(JSON.stringify(good).slice(0, 60)) })).toEqual({ ok: false, reason: "truncated" });
  });
  it("refuses a refusal, broken JSON and JSON that breaks the contract", () => {
    expect(readModelGrade({ stop_reason: "refusal", content: [] })).toEqual({ ok: false, reason: "refusal" });
    expect(readModelGrade({ stop_reason: "end_turn", content: text('{"parts": [') })).toEqual({ ok: false, reason: "malformed" });
    expect(readModelGrade({ stop_reason: "end_turn", content: text(JSON.stringify({ ...good, nextMove: undefined })) })).toEqual({ ok: false, reason: "malformed" });
    expect(readModelGrade({ stop_reason: "end_turn", content: text(JSON.stringify({ elements: [], turns: [], coach: "x" })) })).toEqual({ ok: false, reason: "malformed" });
    expect(readModelGrade({ stop_reason: "end_turn", content: [] })).toEqual({ ok: false, reason: "malformed" });
  });
});

const turn = (i: number, move: "moved" | "repeated" | "wandered", why: string, quote: string | null = null, suggestion: string | null = null) => ({ i, move, why, quote, suggestion });

describe("mergeModelGrade", () => {
  const prompts = ["Write a summary of the report for the board.", "Write a summary of the report for the board, in five bullets."];
  const requires = ["reader" as const, "length" as const];

  it("takes each part's met, verbatim quote, looking-for line and suggestion", () => {
    const base = rulesGrade({ turns: prompts.slice(0, 1), rubric: { requires, goal: "" }, followUp: true });
    const out: ModelGrade = {
      parts: [
        { key: "reader", met: true, quote: "for the board", lookingFor: "name the board as the reader.", suggestion: "Ignored when met." },
        { key: "length", met: false, quote: null, lookingFor: "a number of bullets the board can read in a minute.", suggestion: "keep it to five bullets." },
      ],
      turns: [turn(0, "moved", "the opening send.")],
      nextMove: "add a length and send again.",
    };
    const g = mergeModelGrade({ base, out, requires, followUp: true, prompts: prompts.slice(0, 1) });
    expect(g.elements).toEqual([
      { key: "reader", score: 2, met: true, quote: "for the board", lookingFor: "Name the board as the reader.", why: "Name the board as the reader.", suggestion: null },
      { key: "length", score: 0, met: false, quote: null, lookingFor: "A number of bullets the board can read in a minute.", why: "A number of bullets the board can read in a minute.", suggestion: "Keep it to five bullets." },
    ]);
    expect(g.coach).toBe("Add a length and send again.");
    expect(g.verdict).toBe("nearly");
  });

  it("drops a quote the learner never wrote, and an unmet part without one scores as absent", () => {
    const base = rulesGrade({ turns: prompts.slice(0, 1), rubric: { requires, goal: "" }, followUp: true });
    const out: ModelGrade = {
      parts: [
        { key: "reader", met: true, quote: "for the finance director", lookingFor: "x.", suggestion: null },
        { key: "length", met: false, quote: "in under 100 words", lookingFor: "y.", suggestion: "z." },
      ],
      turns: [],
      nextMove: "",
    };
    const g = mergeModelGrade({ base, out, requires, followUp: true, prompts: prompts.slice(0, 1) });
    expect(g.elements[0]).toMatchObject({ met: true, quote: null, score: 2 });
    expect(g.elements[1]).toMatchObject({ met: false, quote: null, score: 0 });
    /* an empty next move falls back to the default coaching line */
    expect(g.coach.length).toBeGreaterThan(0);
  });

  it("an attempted part (the learner's words, not enough) scores 1", () => {
    const base = rulesGrade({ turns: ["Summarise this, keep it short."], rubric: { requires: ["length"], goal: "" }, followUp: false });
    const out: ModelGrade = { parts: [{ key: "length", met: false, quote: "keep it short", lookingFor: "A number.", suggestion: "Keep it to 80 words." }], turns: [], nextMove: "Give a number." };
    const g = mergeModelGrade({ base, out, requires: ["length"], followUp: false, prompts: ["Summarise this, keep it short."] });
    expect(g.elements[0]).toMatchObject({ score: 1, quote: "keep it short", suggestion: "Keep it to 80 words." });
  });

  it("in a kept conversation a part may quote an earlier send; in a fresh chat it may not", () => {
    const out: ModelGrade = { parts: [{ key: "reader", met: true, quote: "for the board", lookingFor: "x.", suggestion: null }], turns: [], nextMove: "" };
    const two = ["Write a summary of the report for the board.", "Now five bullets."];
    const kept = mergeModelGrade({ base: rulesGrade({ turns: two, rubric: { requires: ["reader"], goal: "" }, followUp: true }), out, requires: ["reader"], followUp: true, prompts: two });
    expect(kept.elements[0].quote).toBe("for the board");
    const fresh = mergeModelGrade({ base: rulesGrade({ turns: two, rubric: { requires: ["reader"], goal: "" }, followUp: false }), out, requires: ["reader"], followUp: false, prompts: two });
    expect(fresh.elements[0].quote).toBeNull();
  });

  it("a part the model left out keeps the rules score and line, with no exact fields", () => {
    const base = rulesGrade({ turns: prompts.slice(0, 1), rubric: { requires, goal: "" }, followUp: true });
    const out: ModelGrade = { parts: [], turns: [], nextMove: "x." };
    const g = mergeModelGrade({ base, out, requires, followUp: true, prompts: prompts.slice(0, 1) });
    expect(g.elements.map((e) => e.score)).toEqual(base.elements.map((e) => e.score));
    expect(g.elements[0].lookingFor).toBeUndefined();
  });

  it("capitalises every line", () => {
    const base = rulesGrade({ turns: prompts, rubric: { requires, goal: "" }, followUp: true });
    const out: ModelGrade = {
      parts: [
        { key: "reader", met: true, quote: null, lookingFor: "you named the board.", suggestion: null },
        { key: "length", met: true, quote: null, lookingFor: "five bullets is a clear length.", suggestion: null },
      ],
      turns: [turn(0, "moved", "the opening send."), turn(1, "moved", "you added a length.")],
      nextMove: "you have added the one thing it was missing.",
    };
    const g = mergeModelGrade({ base, out, requires, followUp: true, prompts });
    for (const e of g.elements) expect(e.why).toMatch(/^[A-Z0-9"(]/);
    expect(g.turns.map((t) => t.why)).toEqual(["The opening send.", "You added a length."]);
    expect(g.coach).toBe("You have added the one thing it was missing.");
  });

  it("in a fresh-chat practice, never applies the model's repeated move", () => {
    const base = rulesGrade({ turns: prompts, rubric: { requires, goal: "" }, followUp: false });
    const parts: ModelGrade["parts"] = [
      { key: "reader", met: true, quote: null, lookingFor: "x.", suggestion: null },
      { key: "length", met: true, quote: null, lookingFor: "y.", suggestion: null },
    ];
    const out: ModelGrade = { parts, turns: [turn(0, "moved", "the opening send."), turn(1, "repeated", "you restated the task.", null, "Say what was wrong.")], nextMove: "good." };
    const g = mergeModelGrade({ base, out, requires, followUp: false, prompts });
    expect(g.turns[1].move).toBe("moved");
    expect(g.turns[1].why).not.toMatch(/restated/);
    expect(g.turns[1].suggestion ?? null).toBeNull();
    const kept = mergeModelGrade({ base, out: { ...out, turns: [out.turns[0], turn(1, "moved", "x")] }, requires, followUp: false, prompts });
    expect(g.score).toBe(kept.score);
    expect(g.verdict).toBe(kept.verdict);
  });

  it("a rubric-less follow-up: what changed, the learner's words, and how to word it when it did not move", () => {
    const sends = ["Summarise the report for the board.", "Summarise the report for the board."];
    const base = rulesGrade({ turns: sends, followUp: true });
    expect(base.elements).toEqual([]);
    const out: ModelGrade = {
      parts: [],
      turns: [turn(0, "moved", "the opening send."), turn(1, "repeated", "you sent the same prompt again.", "Summarise the report", "tell it the summary is too long and ask for five bullets.")],
      nextMove: "say what was wrong with the first answer.",
    };
    const g = mergeModelGrade({ base, out, requires: [], followUp: true, prompts: sends });
    expect(g.turns[1]).toEqual({ i: 1, move: "repeated", why: "You sent the same prompt again.", quote: "Summarise the report", suggestion: "Tell it the summary is too long and ask for five bullets." });
    expect(g.verdict).toBe("nearly");
  });

  it("a moved follow-up carries no suggestion; a quote from another turn is dropped", () => {
    const sends = ["Summarise the report for the board.", "Make it five bullets."];
    const base = rulesGrade({ turns: sends, followUp: true });
    const out: ModelGrade = { parts: [], turns: [turn(0, "moved", "x."), turn(1, "moved", "you set a length.", "for the board", "Unneeded.")], nextMove: "x." };
    const g = mergeModelGrade({ base, out, requires: [], followUp: true, prompts: sends });
    expect(g.turns[1]).toMatchObject({ move: "moved", quote: null, suggestion: null });
  });

  it("a fresh-chat practice still takes the model's wandered move", () => {
    const base = rulesGrade({ turns: prompts, rubric: { requires, goal: "" }, followUp: false });
    const out: ModelGrade = { parts: [], turns: [turn(1, "wandered", "you asked for something else.")], nextMove: "" };
    const g = mergeModelGrade({ base, out, requires, followUp: false, prompts });
    expect(g.turns[1].move).toBe("wandered");
  });
});
