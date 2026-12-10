import { describe, expect, it } from "vitest";
import { gradeBrief } from "./aiClearedGrader";
import { GRADER_RULES } from "@/app/ai-cleared/engine/voices";

describe("the grader is the same for every tool (owner ruling 2026-12-09)", () => {
  it("names the practice company and the tool, never a firm's approval", () => {
    for (const tool of ["copilot", "chatgpt", "gemini", "claude"] as const) {
      const brief = gradeBrief(tool);
      expect(brief).toMatch(/Marlow Fenwick LLP/);
      expect(brief).toMatch(/company data never goes in/);
      expect(brief).not.toMatch(/approved|not approved|INTERNAL is allowed|the firm calls/i);
    }
  });

  it("gives Copilot and ChatGPT the same rule, only the tool name differs", () => {
    expect(gradeBrief("copilot").replace("Copilot", "X")).toBe(gradeBrief("chatgpt").replace("ChatGPT", "X"));
  });

  it("teaches no tool-specific allowance in the rules", () => {
    expect(GRADER_RULES).not.toMatch(/enterprise tool|personal or consumer tool/);
    expect(GRADER_RULES).toMatch(/company data never goes into an AI tool/);
  });
});
