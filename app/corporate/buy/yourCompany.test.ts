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
