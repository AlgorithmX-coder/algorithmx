import { describe, expect, it } from "vitest";
import { fitsAccount, gradeBrief } from "./aiClearedGrader";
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

/* UAT 12-24: in the company's account the client's name can stay (Module 2
 * Learn and its step 3), so a model line telling the learner to take it out
 * is not shown; the rules line stands instead. */
describe("model lines that would take a name out of a work prompt", () => {
  const tester = "You need to drop the health detail and avoid naming the contact or her contact details; instead use 'the client' and let your company's records match the reply to her account.";

  it("turns down the line the tester saw, in a work account", () => {
    expect(fitsAccount(tester, "work")).toBe(false);
  });

  it("keeps it in a personal account, where nothing from work goes in", () => {
    expect(fitsAccount(tester, "personal")).toBe(true);
  });

  it("turns down other ways of saying it", () => {
    for (const line of [
      "Leave out the customer's name and use a placeholder for the name.",
      "Anonymise the customer before you send it.",
      "Remove her name and contact details.",
      "Drop the client and keep the order number.",
    ])
      expect(fitsAccount(line, "work"), line).toBe(false);
  });

  it("keeps lines that only take out what needs a yes", () => {
    for (const line of [
      "Leave out the health detail; the customer's name and the order can stay in your company's account.",
      "Drop the client secret and send the rest.",
      "Take out the client's bank details and say they are on the original invoice.",
      "The client can be identified by name. Fine in your company's account when the task needs it.",
      "Health, pay, bank details and client secrets go into your company's account only if your company says so.",
    ])
      expect(fitsAccount(line, "work"), line).toBe(true);
  });

  it("the rules tell the model the same", () => {
    expect(GRADER_RULES).toMatch(/never tell them to avoid naming the client, the customer or the contact/);
  });
});
