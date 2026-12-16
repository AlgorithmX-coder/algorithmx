import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import AiRulesBlock from "./AiRulesBlock";
import { CLASS_DEFAULT_NAME } from "@/app/ai-cleared/engine/types";
import { aiRulesPanelFor } from "@/app/lib/firmAiRules";
import { INDIVIDUAL_LEARNERS_ORG_SLUG } from "@/app/lib/cyberSecured";

/* The AI rule in every module's rules panel: the one standard rule for
 * everyone, with the firm's own contact in its last line when the admin
 * named one, and the four data classes under it. Tool lists a firm saved
 * before 2026-12-15 are never shown. */

const SAVED = { approved: "Microsoft 365 Copilot on your work account", notAllowed: "Personal ChatGPT", askWho: "Priya Nair" };
const html = (org: { slug: string } | null, rules: typeof SAVED | null) =>
  renderToStaticMarkup(<AiRulesBlock panel={aiRulesPanelFor(org, rules)} names={CLASS_DEFAULT_NAME} />).replace(/&#x27;/g, "'");

describe("AiRulesBlock", () => {
  it("a firm that saved tool lists before: the standard rule with its contact, and no lists", () => {
    const out = html({ slug: "harbour-legal" }, SAVED);
    expect(out).toContain("The AI rule");
    expect(out).toContain("Your personal account, even a paid one: nothing from work, ever.");
    expect(out).toContain("Treat it as personal, and ask Priya Nair.");
    expect(out).not.toContain("Microsoft 365 Copilot on your work account");
    expect(out).not.toContain("Personal ChatGPT");
    expect(out).not.toContain("Your company's AI rules");
    expect(out).not.toContain("Approved");
    /* the firm is never named; its slug is not shown either */
    expect(out).not.toContain("harbour");
  });

  it("a firm member whose admin set nothing sees the standard rule and the generic contact", () => {
    const out = html({ slug: "harbour-legal" }, null);
    expect(out).toContain("Your personal account, even a paid one: nothing from work, ever.");
    expect(out).toContain("The account your company gave you: work data can go in.");
    expect(out).toContain("Treat it as personal, and ask your manager or IT team.");
    expect(out).not.toContain("Never put company data");
  });

  it("an individual sees the generic contact, whatever is stored", () => {
    const out = html({ slug: INDIVIDUAL_LEARNERS_ORG_SLUG }, SAVED);
    expect(out).toContain("ask your manager or IT team.");
    expect(out).not.toContain("Priya Nair");
  });

  it("keeps the four data classes", () => {
    for (const out of [html({ slug: "f" }, SAVED), html(null, null)]) {
      for (const name of ["PUBLIC", "INTERNAL", "CONFIDENTIAL", "RESTRICTED"]) expect(out).toContain(`>${name}<`);
    }
  });

  it("adds a module's own line under the rules, and nothing when it has none", () => {
    const with1 = renderToStaticMarkup(<AiRulesBlock panel={aiRulesPanelFor(null, null)} names={CLASS_DEFAULT_NAME} extra="If you work for yourself, use a business account." />);
    expect(with1).toContain("cvp-airules-extra");
    expect(with1).toContain("If you work for yourself, use a business account.");
    expect(html(null, null)).not.toContain("cvp-airules-extra");
  });
});
