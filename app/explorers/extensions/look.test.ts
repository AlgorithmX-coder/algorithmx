import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

/* The extension player's look, where a rule in extension.css is the whole
 * fix (batch 4, 2026-12-29). Read as text: a later edit that undoes one of
 * these fails here before it reaches a tester. */
const css = readFileSync("app/explorers/extensions/extension.css", "utf8");
/** The declarations of the one rule written for exactly this selector. */
function rule(selector: string): string {
  const at = css.indexOf(`${selector}{`);
  expect(at, `${selector} has a rule`).toBeGreaterThanOrEqual(0);
  return css.slice(at + selector.length + 1, css.indexOf("}", at));
}

describe("the sort piles", () => {
  it("let a long item wrap onto a second line instead of cutting it short on the first", () => {
    const li = rule(".xext-pile li");
    expect(li).not.toMatch(/white-space:\s*nowrap/);
    expect(li).not.toMatch(/text-overflow:\s*ellipsis/);
    expect(li).toMatch(/-webkit-line-clamp:\s*2/);
    expect(li).toMatch(/-webkit-box-orient:\s*vertical/);
    expect(li).toMatch(/display:\s*-webkit-box/);
  });
});
