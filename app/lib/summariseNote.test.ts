import { describe, expect, it } from "vitest";
import { MIN_SELECTION, SummariseBody, summariseSystem, summariseUserTurn, tidy } from "./summariseNote";

/* The note maker's fixed parts, shared by Cyber Pro and Cyber Awareness. */

describe("tidy", () => {
  it("collapses whitespace and trims", () => {
    expect(tidy("  Pause.\n\n  Then   check\tthrough a trusted channel. ")).toBe("Pause. Then check through a trusted channel.");
  });
  it("keeps a short highlight whole", () => {
    expect(tidy("x".repeat(400))).toBe("x".repeat(400));
  });
  it("cuts a long highlight to 400 characters with an ellipsis", () => {
    const out = tidy("word ".repeat(200));
    expect(out.length).toBeLessThanOrEqual(400);
    expect(out.endsWith("...")).toBe(true);
    expect(out).not.toMatch(/\s\.\.\.$/);
  });
});

describe("the prompt", () => {
  it("is Cyber Pro's prompt, word for word", () => {
    expect(summariseSystem()).toBe(
      [
        "You turn a passage a learner highlighted in a cyber security lesson into a short revision note.",
        "",
        "How to write the note:",
        '- Condense the passage to the key points only. Use 1 to 3 short bullet lines, each starting with "- ", or a single short sentence if that is enough.',
        "- Plain English a non-technical adult can revise from later. Keep it tight.",
        "- Keep ONLY facts that are in the passage. Do not add new facts, examples, figures or opinions, and do not pad it out.",
        "- British spelling. Do not use em dashes.",
        '- Output just the note. No preamble, no "Here is", no heading, no sign-off.',
      ].join("\n"),
    );
  });
  it("names the lesson in the user turn", () => {
    expect(summariseUserTurn("Phishing", "Check the sender.")).toBe('Passage to turn into a note (from the lesson "Phishing"):\n\nCheck the sender.');
  });
});

describe("the request body", () => {
  it("takes a title and a passage within bounds", () => {
    expect(SummariseBody.safeParse({ title: "T", text: "x" }).success).toBe(true);
    expect(SummariseBody.safeParse({ title: "", text: "x" }).success).toBe(false);
    expect(SummariseBody.safeParse({ title: "T", text: "" }).success).toBe(false);
    expect(SummariseBody.safeParse({ title: "t".repeat(201), text: "x" }).success).toBe(false);
    expect(SummariseBody.safeParse({ title: "T", text: "x".repeat(6001) }).success).toBe(false);
  });
  it("offers a note from 12 characters", () => {
    expect(MIN_SELECTION).toBe(12);
  });
});
