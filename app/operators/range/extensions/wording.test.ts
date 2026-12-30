import { describe, expect, it } from "vitest";
import { EXTENSION_MODULES, extensionFor } from "./index";
import type { ExtensionDef } from "./types";
import { checkLineLabel, nextPartLine, notAnsweredLine } from "./wording";

/* The player's own lines, checked on every module (UAT sheet 14). */

const all = EXTENSION_MODULES.map((n) => extensionFor(n) as ExtensionDef);

describe("the line naming the next part", () => {
  it("never puts a full stop after a question or exclamation mark", () => {
    expect(nextPartLine("Which backup?")).toBe("Next: Which backup? It opens when this one is done.");
    expect(nextPartLine("Welcome aboard!")).toBe("Next: Welcome aboard! It opens when this one is done.");
    expect(nextPartLine("Zara's question")).toBe("Next: Zara's question. It opens when this one is done.");
  });
  it("reads cleanly for every part of every extension", () => {
    for (const ext of all) for (const p of ext.stages.flatMap((s) => s.parts)) expect(nextPartLine(p.title), `Ops ${ext.moduleNo}`).not.toMatch(/[?!.][?!.]/);
  });
});

describe("the check button on a line-by-line part", () => {
  it("names what is being checked, and a log by default", () => {
    expect(checkLineLabel(undefined)).toBe("CHECK THE LOG →");
    expect(checkLineLabel("the code")).toBe("CHECK THE CODE →");
  });
  it("says log only where the learner is reading a log", () => {
    const said = Object.fromEntries(all.flatMap((ext) => ext.stages.flatMap((s) => s.parts.flatMap((p) => (p.kind === "log" ? [[ext.moduleNo, checkLineLabel(p.terms?.source)]] : [])))));
    const logs = Object.keys(said).filter((n) => said[n] === "CHECK THE LOG →").map(Number);
    expect(logs).toEqual([1, 4, 11, 15]);
    expect(said).toMatchObject({ 3: "CHECK THE RESPONSE →", 5: "CHECK THE CODE →", 6: "CHECK THE PAGE →", 8: "CHECK THE FILE →", 10: "CHECK THE SCAN →", 13: "CHECK THE EMAIL →" });
  });
});

describe("the line under an empty answer box", () => {
  it("keeps the capital on a name and drops it on an ordinary word", () => {
    expect(notAnsweredLine("Tumblewick's security contact")).toBe("Not answered yet: type Tumblewick's security contact, then check it.");
    expect(notAnsweredLine("The person Jory calls")).toBe("Not answered yet: type the person Jory calls, then check it.");
    expect(notAnsweredLine("How many places each letter moved")).toMatch(/type how many places/);
  });
});
