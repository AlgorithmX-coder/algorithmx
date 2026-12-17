import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import AiRulesBlock from "./AiRulesBlock";
import { CLASS_DEFAULT_NAME } from "@/app/ai-cleared/engine/types";
import { aiRulesPanelFor } from "@/app/lib/firmAiRules";
import { INDIVIDUAL_LEARNERS_ORG_SLUG } from "@/app/lib/cyberSecured";
import { SELF_EMPLOYED_ACCOUNT } from "@/app/ai-fluent/selfEmployed";
import { LIBRARY_MANIFESTS } from "@/app/ai-fluent/manifests/library";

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

  const self = (org: { slug: string } | null, rules: typeof SAVED | null, extra?: string) =>
    renderToStaticMarkup(<AiRulesBlock panel={aiRulesPanelFor(org, rules)} names={CLASS_DEFAULT_NAME} extra={extra} selfEmployed />).replace(/&#x27;/g, "'");

  it("a module for people who work for themselves: the self-employed rule in place of the company rule, once, with passwords never", () => {
    for (const out of [self(null, null, SELF_EMPLOYED_ACCOUNT.body), self({ slug: INDIVIDUAL_LEARNERS_ORG_SLUG }, SAVED, SELF_EMPLOYED_ACCOUNT.body), self({ slug: "harbour-legal" }, null, SELF_EMPLOYED_ACCOUNT.body)]) {
      expect(out).toContain('data-kind="self-employed"');
      expect(out).toContain("The AI rule");
      expect(out).toContain("If you work for yourself, use a business account for customer details.");
      expect(out).toContain("On a personal account, leave out anything that identifies a customer.");
      expect(out).toContain("Passwords never.");
      expect(out).not.toContain("Your personal account, even a paid one");
      expect(out).not.toContain("The account your company gave you");
      /* said once, not repeated under itself */
      expect(out.split("leave out anything that identifies a customer").length - 1).toBe(1);
      expect(out).not.toContain("cvp-airules-extra");
      for (const name of ["PUBLIC", "INTERNAL", "CONFIDENTIAL", "RESTRICTED"]) expect(out).toContain(`>${name}<`);
    }
  });

  it("a module for people who work for themselves, when the company named its own contact: the company rule first, then the module's line", () => {
    const out = self({ slug: "harbour-legal" }, SAVED, SELF_EMPLOYED_ACCOUNT.body);
    expect(out).toContain('data-kind="generic"');
    expect(out).toContain("Treat it as personal, and ask Priya Nair.");
    expect(out).toContain("cvp-airules-extra");
    expect(out.indexOf("Your personal account, even a paid one")).toBeLessThan(out.indexOf(SELF_EMPLOYED_ACCOUNT.body));
  });

  it("every other module is unchanged: no flag, the company rule", () => {
    const out = renderToStaticMarkup(<AiRulesBlock panel={aiRulesPanelFor(null, null)} names={CLASS_DEFAULT_NAME} extra="A line." selfEmployed={false} />);
    expect(out).toBe(renderToStaticMarkup(<AiRulesBlock panel={aiRulesPanelFor(null, null)} names={CLASS_DEFAULT_NAME} extra="A line." />));
    expect(out).toContain('data-kind="generic"');
  });

  it("flags exactly the modules whose quick reference is the self-employed rule", () => {
    const flagged = Object.values(LIBRARY_MANIFESTS).filter((m) => m?.selfEmployed).map((m) => m!.n).sort();
    const selfRef = Object.values(LIBRARY_MANIFESTS).filter((m) => m?.quickRef === SELF_EMPLOYED_ACCOUNT.body).map((m) => m!.n).sort();
    expect(flagged).toEqual(selfRef);
    expect(flagged).toEqual(expect.arrayContaining([326, 327]));
  });
});
