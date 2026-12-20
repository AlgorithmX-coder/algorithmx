import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { phoneOut } from "./deskSide";

/* The iPhone tucked away on a wide screen (UAT 12-20, Cyber Awareness:
 * "the option to collapse the phone UI until needed"). */
describe("whether the iPhone is out", () => {
  it("is out unless the learner tucked it", () => {
    expect(phoneOut(false, false, 1, null)).toBe(true);
    expect(phoneOut(true, false, 1, null)).toBe(false);
  });
  it("comes back while a step needs it, tucked or not", () => {
    expect(phoneOut(true, true, 3, null)).toBe(true);
  });
  it("tucks again once the step no longer needs it", () => {
    expect(phoneOut(true, false, 4, { step: 3, out: true })).toBe(false);
  });
  it("follows the learner's own choice for this step, even when needed", () => {
    expect(phoneOut(true, true, 3, { step: 3, out: false })).toBe(false);
    expect(phoneOut(true, false, 2, { step: 2, out: true })).toBe(true);
  });
});

describe("the CSS", () => {
  const css = readFileSync("app/corporate-v2/inbox/inbox.css", "utf8").replace(/\r\n/g, "\n");
  it("hides a tucked iPhone only on a screen wide enough for both", () => {
    expect(css).toMatch(/@container ibx \(min-width: 601px\) \{\s*\.ibx-screen:has\(> \.ibx-dock\[data-tucked\]\) > \.ibx-phone \{\s*display: none;/);
  });
  it("never shows the handle on a narrow screen, where the switch is", () => {
    expect(css).toMatch(/@container ibx \(max-width: 600px\) \{\s*\.ibx-screen > \.ibx-dock \{\s*display: none;/);
  });
  it("shows the handle only on the shared desk-and-iPhone screen", () => {
    expect(css).toMatch(/\.ibx-dock \{\s*display: none;\s*\}\s*\.ibx-screen > \.ibx-dock \{/);
  });
});
