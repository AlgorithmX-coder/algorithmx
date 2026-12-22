import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

/* Tester, 22 Dec: sorting the eighth message jumped straight to the final
 * score, so its own verdict never showed. The result now waits for the
 * learner's "See the result", as the other seven wait for "Next message". */
const src = readFileSync("app/corporate-v2/inbox/Inbox.tsx", "utf8").replace(/\r\n/g, "\n");

describe("the inbox result after the last message", () => {
  it("is never opened by itself when the last message is sorted", () => {
    expect(src).not.toMatch(/if \(s\.done\) setShowResult\(true\)/);
    const opens = src.match(/setShowResult\(true\)/g) ?? [];
    expect(opens, "only the See the result button opens it").toHaveLength(1);
  });
  it("is one button away from the last message's own verdict", () => {
    expect(src).toMatch(/else if \(s\.done\) next = \{ label: "See the result", onClick: \(\) => setShowResult\(true\) \};/);
  });
});
