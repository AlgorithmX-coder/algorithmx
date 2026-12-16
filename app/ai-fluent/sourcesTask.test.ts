import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";

/* Module 7's sources practice opens with the colleague's request in the box
 * and no list yet: the opening line says to send it, then mark the one
 * that does not exist, and never "Here is the sources list". */
const FILES = ["app/ai-fluent/manifests/module7.ts", ...readdirSync("app/ai-fluent/desks").filter((f) => f.endsWith(".ts") && !f.includes(".test.")).map((f) => `app/ai-fluent/desks/${f}`)];
const LINE = "A colleague asked the same question, and their request for the sources is in the box. Send it to get the list they were given, then mark the one source of the four that does not exist.";

describe("Module 7 sources practice, before the send", () => {
  it("says to send the request first, in the manifest and every desk that has the practice", () => {
    const hits = FILES.filter((f) => readFileSync(f, "utf8").includes(LINE));
    expect(hits).toContain("app/ai-fluent/manifests/module7.ts");
    expect(hits.length).toBe(9);
  });
  it("no longer says the list is here before it is", () => {
    for (const f of FILES) expect(readFileSync(f, "utf8"), f).not.toContain("Here is the sources list");
  });
});
