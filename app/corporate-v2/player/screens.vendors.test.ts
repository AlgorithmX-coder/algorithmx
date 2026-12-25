import { describe, expect, it } from "vitest";
import { GENERIC_FIRM, type LearnScreen } from "@/app/ai-cleared/engine/types";
import { cardsFor, ukDate } from "./screens";

/* UAT 12-24 row 49: the vendor cards on Module 1 Learn 7 and 8. */
describe("ukDate", () => {
  it("writes a stored date the UK way", () => {
    expect(ukDate("2026-12-16")).toBe("16 December 2026");
    expect(ukDate("2026-08-01")).toBe("1 August 2026");
  });
  it("leaves anything else as it is", () => {
    expect(ukDate("soon")).toBe("soon");
    expect(ukDate("2026-13-01")).toBe("2026-13-01");
  });
});

describe("the vendor cards", () => {
  const L: Extract<LearnScreen, { kind: "cards" }> = { kind: "cards", eyebrow: "", heading: "", source: "vendors.terms" };
  const cards = cardsFor(L, GENERIC_FIRM);

  it("put Consumer and Enterprise on lines of their own", () => {
    for (const c of cards.filter((c) => c.rows)) {
      expect(c.rows!.map((r) => r.label)).toEqual(["Consumer", "Enterprise"]);
      for (const r of c.rows!) expect(c.body).toContain(r.text);
    }
    expect(cards.filter((c) => c.rows).length).toBe(4);
  });

  it("show the checked date in UK format", () => {
    for (const c of cards) expect(c.tag).toMatch(/^Checked \d{1,2} [A-Z][a-z]+ \d{4}$/);
  });
});
