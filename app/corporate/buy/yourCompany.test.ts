import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { SECURED_AUTH } from "@/app/components/course-auth/content";
import { SECURED_FORM, SECURED_SIDE } from "@/app/components/course-auth/doorContent";

/* The buyer and the staff member read "your company", never "your firm".
 * The sign-in door's words are checked as data; the buy pages are checked
 * as source with comments and code names taken out, so only what renders
 * is left. The Firm rate is a price band's name and is not wording. */
const ROOT = process.cwd();
const BUY = ["app/corporate/buy/page.tsx", "app/corporate/buy/BuyForm.tsx", "app/corporate/buy/parts.tsx", "app/corporate/buy/thanks/page.tsx"];

function shown(file: string): string {
  return readFileSync(join(ROOT, file), "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^\s*\/\/.*$/gm, "")
    .replace(/\b(firmName|FIRM_RATE_FROM|lab-firm|bf-firm|data-firm)\b/g, "")
    .replace(/\{firm\}|\bfirm \?|firm && |let firm\b|firm = /g, "")
    .replace(/["'`]FIRM["'`]|\.FIRM\b/g, "")
    .replace(/Firm Purchase|`firm:/g, "")
    .replace(/the Firm rate|Firm, \{FIRM_RATE_FROM\}|Firm, \{/g, "");
}

describe("your company, on the Cyber Secured buy and sign-in pages", () => {
  it("the sign-in door never says firm", () => {
    const words = JSON.stringify([SECURED_SIDE, SECURED_FORM, SECURED_AUTH.copy]);
    expect(words).not.toMatch(/firm/i);
    expect(SECURED_AUTH.copy.loginTitle).toBe("Sign in to your company");
    expect(SECURED_FORM.buyLead).toBe("Buying for your company?");
  });

  it("the buy pages never say firm, outside the Firm rate", () => {
    for (const f of BUY) expect(shown(f), f).not.toMatch(/firm/i);
  });

  it("the buy page heading says your company", () => {
    expect(readFileSync(join(ROOT, "app/corporate/buy/parts.tsx"), "utf8")).toContain("for your company, <span");
  });
});

/* The same words on the course home, the admin page, the team panel and
 * the pages around them: the old sentences are gone and the new ones read. */
const WORDS: [string, RegExp[], string[]][] = [
  ["app/cyber-secured/page.tsx", [/Your firm/, /licensed by firms/], ["Your company reserves your seat.", "is licensed by companies, one seat per person.", "Your company&rsquo;s {CYBER_SECURED_NAME} seat"]],
  ["app/cyber-secured/admin/page.tsx", [/your firm/], ["This page is for your company&rsquo;s", "If you run Cyber Secured for your company, ask"]],
  ["app/cyber-secured/layout.tsx", [/Your firm's/], ["Your company's Cyber Secured courses"]],
  ["app/cyber-secured/TeamPanel.tsx", [/one firm in a day/, /no firm domain/, /your firm&rsquo;s domain/, /Most firms/], ["for one company in a day", "no company domain", "outside your company&rsquo;s domain", "Most companies simply share"]],
  ["app/corporate/eu-ai-act/page.tsx", [/firms that deploy/, /UK firm/, /of a firm that/, /includes a firm/, /most firms/, /in the firm,/], ["companies that deploy AI", "Does it reach a UK company?", "for most companies is contractual"]],
  ["app/corporate/CorporateSubpage.tsx", [/information for firms/], ["general information for companies"]],
  ["app/workplace-skills/page.tsx", [/training for firms/], ["AI and cyber training for companies"]],
  ["app/components/home-holo/content.ts", [/courses for firms/], ["workplace courses for companies and licensing for schools"]],
  ["app/components/landing-v2/FAQ.tsx", [/courses for firms/], ["workplace courses for companies and licensing for schools"]],
];

describe("your company, on the pages around Cyber Secured", () => {
  for (const [file, gone, now] of WORDS) {
    it(file, () => {
      /* code comments are not read by anyone visiting */
      const text = readFileSync(join(ROOT, file), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
      for (const g of gone) expect(text, String(g)).not.toMatch(g);
      for (const n of now) expect(text).toContain(n);
    });
  }
});
