import { describe, expect, it } from "vitest";
import { AI_RULES_COPY, AI_RULES_LIMITS, aiRulesPanelFor, hasAiRules, parseAiRules } from "./firmAiRules";
import { INDIVIDUAL_LEARNERS_ORG_SLUG } from "./cyberSecured";

/* A firm's own AI rules: what the team page may save, and which panel a
 * learner's module shows. */

const FIRM = { slug: "harbour-legal" };
const RULES = { approved: "Microsoft 365 Copilot on your work account", notAllowed: "Personal ChatGPT\nAny AI browser extension", askWho: "Priya Nair, Data Protection Officer" };

describe("parseAiRules", () => {
  it("accepts three filled boxes and tidies them", () => {
    const r = parseAiRules({ approved: "  Copilot \r\n\r\n Claude Team  ", notAllowed: "Personal ChatGPT\n", askWho: "  the   IT team " });
    expect(r).toEqual({ ok: true, value: { approved: "Copilot\nClaude Team", notAllowed: "Personal ChatGPT", askWho: "the IT team" } });
  });

  it("every box is optional", () => {
    expect(parseAiRules({})).toEqual({ ok: true, value: { approved: "", notAllowed: "", askWho: "" } });
    expect(parseAiRules({ askWho: "IT" })).toEqual({ ok: true, value: { approved: "", notAllowed: "", askWho: "IT" } });
  });

  it("who to ask is one line", () => {
    const r = parseAiRules({ askWho: "Priya\nNair" });
    expect(r.ok && r.value.askWho).toBe("Priya Nair");
  });

  it.each([[null], ["text"], [[]], [3]])("refuses a body that is not an object: %j", (body) => {
    expect(parseAiRules(body).ok).toBe(false);
  });

  it.each([[{ approved: 3 }], [{ notAllowed: ["a"] }], [{ askWho: { x: 1 } }]])("refuses a box that is not text: %j", (body) => {
    expect(parseAiRules(body)).toEqual({ ok: false, error: "Each box takes plain text." });
  });

  it("caps the length of each box", () => {
    expect(parseAiRules({ approved: "a".repeat(AI_RULES_LIMITS.list) }).ok).toBe(true);
    expect(parseAiRules({ approved: "a".repeat(AI_RULES_LIMITS.list + 1) }).ok).toBe(false);
    expect(parseAiRules({ notAllowed: "a".repeat(AI_RULES_LIMITS.list + 1) }).ok).toBe(false);
    expect(parseAiRules({ askWho: "a".repeat(AI_RULES_LIMITS.askWho) }).ok).toBe(true);
    expect(parseAiRules({ askWho: "a".repeat(AI_RULES_LIMITS.askWho + 1) }).ok).toBe(false);
  });

  it("caps the number of lines", () => {
    const lines = (n: number) => Array.from({ length: n }, (_, i) => `Tool ${i}`).join("\n");
    expect(parseAiRules({ approved: lines(AI_RULES_LIMITS.lines) }).ok).toBe(true);
    expect(parseAiRules({ approved: lines(AI_RULES_LIMITS.lines + 1) }).ok).toBe(false);
  });

  it("strips control characters", () => {
    const r = parseAiRules({ approved: "Copilot\u0000\u0007 here" });
    expect(r.ok && r.value.approved).toBe("Copilot here");
  });
});

describe("hasAiRules", () => {
  it("is false for nothing or blanks, true once any box has words", () => {
    expect(hasAiRules(null)).toBe(false);
    expect(hasAiRules({ approved: " ", notAllowed: "", askWho: "\n" })).toBe(false);
    expect(hasAiRules({ approved: "", notAllowed: "", askWho: "IT" })).toBe(true);
  });
});

describe("aiRulesPanelFor", () => {
  it("a firm with rules: the admin's own lines", () => {
    expect(aiRulesPanelFor(FIRM, RULES)).toEqual({
      kind: "firm",
      approved: ["Microsoft 365 Copilot on your work account"],
      notAllowed: ["Personal ChatGPT", "Any AI browser extension"],
      askWho: "Priya Nair, Data Protection Officer",
    });
  });

  it("a firm with rules but no one named to ask: the generic contact", () => {
    const p = aiRulesPanelFor(FIRM, { ...RULES, askWho: "" });
    expect(p.kind === "firm" && p.askWho).toBe("your manager or IT team");
  });

  it("a firm without rules: the generic rule", () => {
    expect(aiRulesPanelFor(FIRM, null)).toEqual({ kind: "generic" });
    expect(aiRulesPanelFor(FIRM, { approved: "", notAllowed: "", askWho: "" })).toEqual({ kind: "generic" });
  });

  it("an individual: the generic rule, whatever is stored", () => {
    expect(aiRulesPanelFor({ slug: INDIVIDUAL_LEARNERS_ORG_SLUG }, RULES)).toEqual({ kind: "generic" });
  });

  it("no organisation: the generic rule", () => {
    expect(aiRulesPanelFor(null, RULES)).toEqual({ kind: "generic" });
  });
});

describe("the panel's words", () => {
  it("follow the copy rules: no em dashes, none of the banned words", () => {
    const all = JSON.stringify(AI_RULES_COPY);
    expect(all).not.toMatch(/—/);
    expect(all).not.toMatch(/\b(free|trial|pilot)\b/i);
    const generic = AI_RULES_COPY.generic.join(" ");
    expect(generic).toMatch(/^Your personal account, even a paid one: nothing from work, ever\./);
    expect(generic).toMatch(/The account your company gave you: work data can go in\./);
    expect(generic).toMatch(/only if your company says so\. Passwords never\./);
    expect(generic).toMatch(/Treat it as personal, and ask your manager or IT team\.$/);
    expect(generic).not.toMatch(/firm/i);
    expect(generic).not.toMatch(/Never put company data/);
  });
});
