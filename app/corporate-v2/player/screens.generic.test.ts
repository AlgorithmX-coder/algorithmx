import { describe, expect, it } from "vitest";
import { GENERIC_FIRM, type LearnScreen } from "@/app/ai-cleared/engine/types";
import { cardsFor, sameTint } from "./screens";

describe("the firm-rules cards (owner ruling 2026-12-09)", () => {
  it("teach the account rule, with no tool lists and no approval", () => {
    const L: Extract<LearnScreen, { kind: "cards" }> = { kind: "cards", eyebrow: "", heading: "", source: "firm.rules" };
    const cards = cardsFor(L, GENERIC_FIRM);
    const text = cards.map((c) => [c.title, c.tag, c.body, c.detail].join(" ")).join(" ");
    expect(text).toMatch(/Work data can go in/);
    expect(text).toMatch(/nothing from work goes in/);
    expect(text).toMatch(/only if your company says so/);
    expect(text).toMatch(/Passwords never/);
    expect(text).not.toMatch(/company data never goes in/);
    expect(text).toMatch(/Ask your manager or IT team/);
    expect(text).not.toMatch(/approved|Nothing listed|Not allowed/i);
  });
});

describe("sameTint: one-colour card screens (owner 2026-12-10)", () => {
  it("is true only when two or more cards share one colour", () => {
    expect(sameTint([{ tint: "I" }, { tint: "I" }, { tint: "I" }])).toBe(true);
    expect(sameTint([{}, { tint: undefined }])).toBe(true);
    expect(sameTint([{ tint: "R" }, { tint: "C" }, { tint: "I" }, { tint: "P" }])).toBe(false);
    expect(sameTint([{ tint: "I" }])).toBe(false);
    expect(sameTint([])).toBe(false);
  });
});
