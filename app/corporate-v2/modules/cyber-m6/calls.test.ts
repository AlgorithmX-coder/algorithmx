import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { CALL_REPLY, callTarget, NUM } from "./logic";

/* UAT 12-22, Module 6 Practise 2: the call to Helen showed only the timer,
 * and ran on into the next request. */
describe("cyber m6 payments: the calls", () => {
  it("gives every number on file a reply, in the person's own words", () => {
    const answering = [NUM.helenMobile, NUM.helenWork, NUM.brightwell, NUM.hamlin, NUM.ashby, NUM.lauraMobile].map((n) => callTarget(n)!.req);
    for (const r of answering) {
      expect(CALL_REPLY[r], `request ${r}`).toBeTruthy();
      expect(CALL_REPLY[r].text.length).toBeGreaterThan(40);
      expect(CALL_REPLY[r].text.replace(/\{\{[^}]+\}\}/g, "")).not.toMatch(/—|\bfirm\b/);
    }
    expect(CALL_REPLY[1].text).toMatch(/Quillmere/);
    /* A number not on file still rings on, with no reply. */
    expect(callTarget(NUM.orchard)).toBeNull();
  });
  it("ends a call when the learner moves on to another request, and captions the reply", () => {
    const s = readFileSync("app/corporate-v2/modules/cyber-m6/Payments.tsx", "utf8");
    expect(s).toMatch(/setPh\(\(p\) => \(p\.app === "call" \? \{ app: "home" \} : p\)\);\s*\}, \[focus\]\);/);
    expect(s).toMatch(/captions=\{reply \?/);
  });
});
