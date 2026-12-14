import { describe, expect, it } from "vitest";
import type { ProveItem } from "@/app/ai-cleared/engine/types";
import { isLongStem, LONG_STEM_CHARS } from "./stem";

/* Which Prove questions drop from the large accent heading to the
 * situation line's style. */

const LONG =
  "A caller says he is from your bank's fraud team. He knows your name and the last four digits of your card, and says a payment goes out in minutes unless you read him the code he has just sent. What do you do next?";
const SHORT = "What most likely happened?";
const choose = (stem: string, scenario?: string): ProveItem => ({ kind: "choose", stem, scenario, options: ["A", "B"], answer: 0, why: "Because." });

describe("isLongStem", () => {
  it("a long question with no situation above it is long", () => {
    expect(LONG.length).toBeGreaterThan(LONG_STEM_CHARS);
    expect(isLongStem(choose(LONG), LONG)).toBe(true);
  });

  it("a short question keeps the large heading", () => {
    expect(isLongStem(choose(SHORT), SHORT)).toBe(false);
  });

  it("any question with a situation above it keeps the large heading, however long", () => {
    expect(isLongStem(choose(LONG, "A colleague forwards a message."), LONG)).toBe(false);
  });

  it("the threshold itself is not long; one character more is", () => {
    const at = "x".repeat(LONG_STEM_CHARS);
    expect(isLongStem(choose(at), at)).toBe(false);
    expect(isLongStem(choose(at + "x"), at + "x")).toBe(true);
  });

  it("measures the question as shown, placeholders filled", () => {
    const raw = "Who do you tell at {{firm.name}}?";
    const shown = raw.replace("{{firm.name}}", "y".repeat(LONG_STEM_CHARS));
    expect(isLongStem(choose(raw), raw)).toBe(false);
    expect(isLongStem(choose(raw), shown)).toBe(true);
  });

  it("a classify item never counts: its words are a quote, not the heading", () => {
    const q: ProveItem = { kind: "classify", stem: LONG, options: ["P", "I"], answer: "P", why: "Because." };
    expect(isLongStem(q, LONG)).toBe(false);
  });
});
