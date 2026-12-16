import { describe, expect, it } from "vitest";
import { TOOLS } from "@/app/ai-cleared/engine/types";
import { CAN_LABEL, CAN_SUMMARY, checkedOn, checkedValue, FACTS_CHECKED, factsFor, TOOL_FACTS, UK_LABEL, ukTag, type CanKind } from "./toolFacts";

/* The per-tool block is re-checked monthly. Every line must carry its UK
 * mark, its plan, a source and the date it was checked, and keep to the
 * house rules, so a monthly edit cannot quietly drop one. */

const BACKSLASH = String.fromCharCode(92);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

describe("toolFacts: the per-tool block", () => {
  it("gives every line a UK mark, a plan, an https source and a checked date", () => {
    for (const f of TOOL_FACTS) {
      expect(UK_LABEL[f.uk], f.feature).toBeTruthy();
      expect(f.plan.trim(), f.feature).not.toBe("");
      expect(f.source, f.feature).toMatch(/^https:\/\/[^\s]+$/);
      expect(Number.isNaN(checkedValue(f.checked)), `${f.feature}: ${f.checked}`).toBe(false);
      /* never later than the last full pass */
      expect(checkedValue(f.checked), f.feature).toBeLessThanOrEqual(checkedValue(FACTS_CHECKED));
    }
  });

  it("keeps each line short enough for a card", () => {
    for (const f of TOOL_FACTS) {
      expect(words(f.detail), f.feature).toBeLessThanOrEqual(32);
      expect(words(f.feature), f.feature).toBeLessThanOrEqual(8);
    }
  });

  it("puts every 'can' line under one of the six things, and only those", () => {
    for (const f of TOOL_FACTS) {
      if (f.topic === "can") expect(Object.keys(CAN_LABEL)).toContain(f.can as CanKind);
      else expect(f.can, f.feature).toBeUndefined();
    }
  });

  it("covers each of the four tools with a version line and at least four things it can do", () => {
    for (const t of TOOLS) {
      expect(factsFor(t, ["version"]).length, t).toBeGreaterThanOrEqual(2);
      const can = factsFor(t, ["can"]);
      expect(can.length, t).toBeGreaterThanOrEqual(6);
      expect(new Set(can.map((f) => f.can)).size, t).toBeGreaterThanOrEqual(5);
    }
  });

  it("gives each of the four tools at least one line on reading files", () => {
    for (const t of TOOLS) expect(factsFor(t, ["files"]).length, t).toBeGreaterThanOrEqual(1);
    /* no number Microsoft does not publish */
    for (const f of factsFor("copilot", ["files"])) expect(f.detail, f.feature).not.toMatch(/\d+\s*(MB|GB|pages)/);
  });

  it("never lists a feature twice for the same tool", () => {
    for (const t of TOOLS) {
      const names = TOOL_FACTS.filter((f) => f.tool === t).map((f) => f.feature);
      expect(new Set(names).size, t).toBe(names.length);
    }
  });

  it("shows a UK tag only when there is something to say, in a few words", () => {
    expect(ukTag({ uk: "no" })).toBe("Not in the UK");
    expect(ukTag({ uk: "not-stated" })).toBeNull();
    expect(ukTag({ uk: "yes" })).toBeNull();
    expect(ukTag({ uk: "yes", ukTag: "In the UK since 16 June 2026" })).toBe("In the UK since 16 June 2026");
    for (const f of TOOL_FACTS) {
      const tag = ukTag(f);
      if (tag) expect(words(tag), f.feature).toBeLessThanOrEqual(7);
      if (f.uk === "not-stated") expect(f.ukTag, f.feature).toBeUndefined();
    }
  });

  it("gives each tool a one-line answer for each of the six things", () => {
    for (const t of TOOLS) for (const k of Object.keys(CAN_LABEL) as CanKind[]) expect(words(CAN_SUMMARY[t][k]), `${t} ${k}`).toBeLessThanOrEqual(12);
  });

  it("keeps the house rules: no em-dash, en-dash as punctuation, emoji or backslash; never 'your firm'", () => {
    const all = TOOL_FACTS.flatMap((f) => [f.feature, f.detail, f.plan, f.ukTag ?? ""]).join("\n");
    expect(all.includes(String.fromCharCode(0x2014))).toBe(false);
    expect(all.includes(String.fromCharCode(0x2013))).toBe(false);
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(all).not.toContain(BACKSLASH);
    expect(all).not.toMatch(/your firm/i);
  });
});

describe("toolFacts: the footer date", () => {
  it("reads a checked date, and refuses anything else", () => {
    expect(checkedValue("16 December 2026")).toBe(20261216);
    expect(checkedValue("1 April 2027")).toBe(20270401);
    expect(checkedValue("16 Dec 2026")).toBeNaN();
    expect(checkedValue("2026-12-16")).toBeNaN();
  });

  it("gives the oldest date among the lines shown, so it never claims a later check", () => {
    expect(checkedOn([{ checked: "16 December 2026" }, { checked: "3 November 2026" }, { checked: "15 December 2026" }])).toBe("3 November 2026");
    expect(checkedOn([{ checked: "16 December 2026" }])).toBe("16 December 2026");
    expect(checkedOn([])).toBe(FACTS_CHECKED);
  });

  it("is never later than any line in a block, for every tool and topic", () => {
    const topics = [...new Set(TOOL_FACTS.map((f) => f.topic))];
    for (const f of TOOL_FACTS) {
      const shown = factsFor(f.tool, topics.filter((t) => t === f.topic));
      expect(checkedValue(checkedOn(shown)), f.feature).toBeLessThanOrEqual(checkedValue(f.checked));
    }
  });
});
