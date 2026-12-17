import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

/* The Teams recap on a phone: a long date and time left no room for the
 * bar's Copilot label, so it ran past the meeting's right edge. The same
 * test sits in surfaces/phoneFit.test.ts on the AI Cleared release. */
const src = (f: string) => readFileSync(f, "utf8").replace(/\r\n/g, "\n");

describe("the Teams recap bar on a phone", () => {
  it("keeps Copilot's icon inside the meeting and lets the date give way", () => {
    const css = src("app/corporate-v2/surfaces/teamsrecap/recap.css");
    const at = css.indexOf("/* The bar under the tabs on a phone");
    expect(at).toBeGreaterThan(-1);
    const b = css.slice(at, css.indexOf(".tmr-cp-head {", at));
    expect(b).toContain("@container tmrmeet (max-width: 460px)");
    expect(b).toMatch(/\.tmr-date \{\s*min-width: 0;\s*overflow: hidden;/);
    expect(b).toMatch(/\.tmr-bar button\.tmr-barbtn \{\s*flex: none;\s*gap: 0;\s*padding: 0 7px;\s*font-size: 0;/);
  });
});
