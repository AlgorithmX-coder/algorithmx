import { describe, expect, it } from "vitest";
import { getAwarenessModule } from "./index";

/* Module 8 Learn, UAT 2026-12-22: the "who first" card and the "money
 * moved" card agree. You tell {{firm.contact}} before anyone else, except
 * when money has moved: then the bank comes first, and {{firm.contact}}
 * straight after. */

const m8 = getAwarenessModule(8)!;
const cards = m8.learn.flatMap((l) => (l.kind === "cards" ? l.cards ?? [] : []));
const card = (title: RegExp) => cards.find((c) => title.test(c.title))!;

describe("Cyber Awareness module 8 Learn: who you tell first", () => {
  it("names the bank as the one exception on the 'tell first' card", () => {
    const first = card(/^Tell \{\{firm\.contact\}\} first$/);
    expect(first.body).toMatch(/before anyone else/);
    expect(first.body).toMatch(/unless money has moved: then ring your bank first/);
  });

  it("puts the bank first, then {{firm.contact}}, on the money card", () => {
    const money = card(/^Money moved\?/);
    expect(money.title).toBe("Money moved? Ring the bank first");
    const body = money.body;
    expect(body.indexOf("bank")).toBeGreaterThanOrEqual(0);
    expect(body.indexOf("{{firm.contact}}"), "the contact comes after the bank").toBeGreaterThan(body.indexOf("bank"));
    expect(money.detail).toMatch(/The bank comes first/);
    expect(`${money.body} ${money.detail}`).not.toContain(String.fromCharCode(0x2014));
  });
});
