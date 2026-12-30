import { describe, expect, it } from "vitest";
import { EXTENSION_MODULES, extensionFor } from "./index";
import type { ExtensionDef } from "./types";
import { nextPartLine } from "./wording";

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
