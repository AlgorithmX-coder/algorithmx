import { describe, expect, it } from "vitest";
import { GENERIC_FIRM, type LearnScreen } from "@/app/ai-cleared/engine/types";
import { cardsFor } from "./screens";

describe("the firm-rules cards (owner ruling 2026-12-09)", () => {
  it("teach the one generic habit, with no tool lists and no approval", () => {
    const L: Extract<LearnScreen, { kind: "cards" }> = { kind: "cards", eyebrow: "", heading: "", source: "firm.rules" };
    const cards = cardsFor(L, GENERIC_FIRM);
    const text = cards.map((c) => [c.title, c.tag, c.body, c.detail].join(" ")).join(" ");
    expect(text).toMatch(/company data never goes in/);
    expect(text).toMatch(/Ask your manager or IT team/);
    expect(text).not.toMatch(/approved|Nothing listed|Not allowed/i);
  });
});
