import { describe, expect, it } from "vitest";
import { AI_RULES_COPY, AI_RULES_LIMITS, aiRuleLines, aiRulesPanelFor, parseAiRules } from "./firmAiRules";
import { INDIVIDUAL_LEARNERS_ORG_SLUG } from "./cyberSecured";

/* Who a firm's people should ask about AI: what the team page may save,
 * and what a learner's rules panel shows. Tool lists are no longer
 * accepted or shown. */

const FIRM = { slug: "harbour-legal" };
const SAVED = { approved: "Microsoft 365 Copilot on your work account", notAllowed: "Personal ChatGPT\nAny AI browser extension", askWho: "Priya Nair, Data Protection Officer" };

describe("parseAiRules", () => {
  it("accepts who to ask and tidies it to one line", () => {
    expect(parseAiRules({ askWho: "  the   IT team " })).toEqual({ ok: true, value: { askWho: "the IT team" } });
    expect(parseAiRules({ askWho: "Priya\nNair" })).toEqual({ ok: true, value: { askWho: "Priya Nair" } });
  });

  it("who to ask is optional", () => {
    expect(parseAiRules({})).toEqual({ ok: true, value: { askWho: "" } });
    expect(parseAiRules({ askWho: null })).toEqual({ ok: true, value: { askWho: "" } });
  });

  it("refuses tool lists, so nothing can save them", () => {
    expect(parseAiRules({ approved: "Copilot", askWho: "IT" }).ok).toBe(false);
    expect(parseAiRules({ notAllowed: "Personal ChatGPT" }).ok).toBe(false);
    expect(parseAiRules({ approved: ["Copilot"] }).ok).toBe(false);
  });

  it("lets an old page through when its list boxes are empty, and drops them", () => {
    expect(parseAiRules({ approved: "", notAllowed: "  ", askWho: "IT" })).toEqual({ ok: true, value: { askWho: "IT" } });
  });

  it.each([[null], ["text"], [[]], [3]])("refuses a body that is not an object: %j", (body) => {
    expect(parseAiRules(body).ok).toBe(false);
  });

  it("refuses who to ask that is not text", () => {
    expect(parseAiRules({ askWho: ["x"] })).toEqual({ ok: false, error: "Who to ask takes plain text." });
  });

  it("caps the length", () => {
    expect(parseAiRules({ askWho: "a".repeat(AI_RULES_LIMITS.askWho) }).ok).toBe(true);
    expect(parseAiRules({ askWho: "a".repeat(AI_RULES_LIMITS.askWho + 1) }).ok).toBe(false);
  });

  it("strips control characters", () => {
    const r = parseAiRules({ askWho: "IT\u0000\u0007 team" });
    expect(r.ok && r.value.askWho).toBe("IT team");
  });
});

describe("aiRulesPanelFor", () => {
  it("a firm that saved a contact and old tool lists: the contact only", () => {
    expect(aiRulesPanelFor(FIRM, SAVED)).toEqual({ askWho: "Priya Nair, Data Protection Officer" });
  });

  it("a firm with no contact named: the generic contact", () => {
    expect(aiRulesPanelFor(FIRM, { ...SAVED, askWho: "" })).toEqual({ askWho: "your manager or IT team" });
    expect(aiRulesPanelFor(FIRM, null)).toEqual({ askWho: "your manager or IT team" });
  });

  it("an individual: the generic contact, whatever is stored", () => {
    expect(aiRulesPanelFor({ slug: INDIVIDUAL_LEARNERS_ORG_SLUG }, SAVED)).toEqual({ askWho: "your manager or IT team" });
  });

  it("no organisation: the generic contact", () => {
    expect(aiRulesPanelFor(null, SAVED)).toEqual({ askWho: "your manager or IT team" });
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

  it("put a named contact in the last line", () => {
    expect(aiRuleLines("the IT team").at(-1)).toBe("Not sure which? Treat it as personal, and ask the IT team.");
  });
});
