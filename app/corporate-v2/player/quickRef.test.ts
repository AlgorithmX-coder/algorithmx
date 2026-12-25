import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { quickRefInProve } from "./quickRef";

/* UAT 12-22 (Cyber Awareness, Modules 5, 6 and 8) and UAT 12-24 (AI
 * Cleared, every module): the Quick reference, open beside a Prove
 * question, gave the answer away. */

const src = readFileSync(join(process.cwd(), "app/corporate-v2/player/Player.tsx"), "utf8");

describe("the quick reference during Prove", () => {
  it("is hidden on Cyber Awareness", () => {
    expect(quickRefInProve("cyber-awareness")).toBe(false);
  });

  it("is hidden on AI Cleared", () => {
    expect(quickRefInProve("ai-cleared")).toBe(false);
  });

  it("stays on AI Fluent, as before", () => {
    expect(quickRefInProve("ai-fluent")).toBe(true);
  });

  it("is left off both Prove coaches (the question and the moment before the draw)", () => {
    const prove = src.slice(src.indexOf('} else if (screen.kind === "prove" && (!drawn'), src.indexOf("/* the result, worded exactly as"));
    expect(prove).toMatch(/rules=\{proveRules\}/);
    expect(prove.match(/rules=\{proveRules\}/g)?.length).toBe(2);
    expect(prove).not.toMatch(/rules=\{rules\}/);
  });

  it("is back on the result, Learn and Practise", () => {
    const result = src.slice(src.indexOf("/* the result, worded exactly as"));
    expect(result).toMatch(/rules=\{rules\}/);
    const before = src.slice(0, src.indexOf('} else if (screen.kind === "prove" && (!drawn'));
    expect(before.match(/rules=\{rules\}/g)?.length).toBe(2);
  });
});
