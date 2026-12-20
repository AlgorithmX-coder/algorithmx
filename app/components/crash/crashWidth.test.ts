import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

/* The crash screen on a phone: a 32-character reference (Sentry's event id)
 * has no break point, and as a grid item the column grew to fit it, pushing
 * the card, both buttons and Copy off a 360 screen. */
const css = readFileSync("app/components/crash/crash.css", "utf8").replace(/\r\n/g, "\n");
const phone = (() => {
  const at = css.indexOf("@media (max-width: 640px)");
  expect(at).toBeGreaterThan(-1);
  let depth = 0;
  for (let i = css.indexOf("{", at); i < css.length; i++) {
    if (css[i] === "{") depth++;
    if (css[i] === "}" && --depth === 0) return css.slice(at, i + 1);
  }
  return "";
})();

describe("the crash screen on a phone", () => {
  it("lets the column shrink to the screen", () => {
    expect(css).toMatch(/\.axcrash-wrap \{[^}]*min-width: 0;/);
  });
  it("breaks a long reference rather than widen the card", () => {
    expect(phone).toMatch(/\.axcrash-ref code \{[^}]*white-space: normal;[^}]*overflow-wrap: anywhere;/);
  });
  it("keeps the reference on one line on a computer", () => {
    expect(css.replace(phone, "")).toMatch(/\.axcrash-ref code \{[^}]*white-space: nowrap;[^}]*text-overflow: ellipsis;/);
  });
});
