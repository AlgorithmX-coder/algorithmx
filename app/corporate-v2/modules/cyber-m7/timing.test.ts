import { describe, expect, it } from "vitest";
import type { CallsPractise } from "@/app/ai-cleared/engine/types";
import { AWARENESS_MODULE_7 } from "@/app/cyber-awareness/manifests/module7";
import { callerDone, holdFor, scriptOf, walkCall } from "./logic";

/* Cyber Awareness UAT 22 Dec item 39: the choices came up while the caller's
 * last line was still being written in, so the learner answered before the
 * caller had finished. They now wait until the last line has had its time. */

const CALLS = (Object.values(AWARENESS_MODULE_7.tracks)[0]!.practise as CallsPractise).calls;

describe("your choices wait for the caller to finish", () => {
  it("are not offered while the caller's last line is still on its way", () => {
    const dev = CALLS.find((c) => c.caller === "Dev Sharma")!;
    const { lines } = scriptOf(dev, walkCall(dev, []));
    expect(lines).toHaveLength(2);
    /* the tester's case: the second opening line has just appeared */
    expect(callerDone(lines.length, lines.length)).toBe(false);
    expect(callerDone(0, lines.length)).toBe(false);
    /* once it has been held long enough to read, they come up */
    expect(callerDone(lines.length + 1, lines.length)).toBe(true);
  });

  it("holds a long line for as long as Live Captions takes to write it in, plus a breath", () => {
    const dev = CALLS.find((c) => c.caller === "Dev Sharma")!;
    const { lines } = scriptOf(dev, walkCall(dev, []));
    const words = lines[1].text.split(/\s+/).length;
    expect(holdFor(lines[1])).toBeGreaterThanOrEqual(words * 240);
  });
});
