import { describe, expect, it } from "vitest";
import { gradeBrief } from "./aiClearedGrader";
import { GRADER_RULES } from "@/app/ai-cleared/engine/voices";

/* The grader judges by the account, never by the tool: work data is fine
 * in the account the company gave the learner, nothing from work goes into
 * a personal one, and health, pay, bank details and client secrets need a
 * yes from the company in both. No approved lists, no company policies. */

describe("the grader judges by the account, the same for every tool", () => {
  it("names the practice company, the tool and the account, never a firm's approval", () => {
    for (const tool of ["copilot", "chatgpt", "gemini", "claude"] as const) {
      const work = gradeBrief(tool, "work");
      expect(work).toMatch(/Marlow Fenwick LLP/);
      expect(work).toMatch(/work account/);
      expect(work).toMatch(/only if the company says so/);
      const personal = gradeBrief(tool, "personal");
      expect(personal).toMatch(/personal account/);
      expect(personal).toMatch(/Nothing from work goes in/);
      for (const b of [work, personal]) expect(b).not.toMatch(/approved|not approved|INTERNAL is allowed|the firm calls/i);
    }
  });

  it("reads a missing account as the company's, where both practices run", () => {
    expect(gradeBrief("copilot")).toBe(gradeBrief("copilot", "work"));
  });

  it("gives Copilot and ChatGPT the same rule, only the tool name differs", () => {
    for (const account of ["work", "personal"] as const) {
      expect(gradeBrief("copilot", account).replace("Copilot", "X")).toBe(gradeBrief("chatgpt", account).replace("ChatGPT", "X"));
    }
  });

  it("teaches the account rule, with no tool-specific allowance", () => {
    expect(GRADER_RULES).not.toMatch(/enterprise tool|personal or consumer tool|company data never goes into an AI tool/);
    expect(GRADER_RULES).toMatch(/work account/);
    expect(GRADER_RULES).toMatch(/personal account, free or paid: nothing from work goes in/);
    expect(GRADER_RULES).toMatch(/Passwords never/);
  });
});
