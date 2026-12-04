import { describe, expect, it } from "vitest";
import { MODULE_1 } from "@/app/ai-cleared/manifests/module1";
import { FLUENT_MODULE_2 } from "@/app/ai-fluent/manifests/module2";
import type { LearnScreen, SortPractise } from "@/app/ai-cleared/engine/types";
import { TOOL_LABEL, type Tool } from "@/app/ai-cleared/engine/types";
import { WHERE, allTouched, isOn, isToolSwitches, sortHeading, sortTone, switchKind, toolFromLabel } from "./logic";

const toggles = MODULE_1.learn.find((l) => l.kind === "toggles") as Extract<LearnScreen, { kind: "toggles" }>;
const sort = MODULE_1.tracks.general!.practise as SortPractise;

describe("cleared M1 toggles", () => {
  it("maps the manifest's three switches to the three tool controls, in order", () => {
    expect(toggles.toggles.map((g, i) => switchKind(g.label, i))).toEqual(["training", "temporary", "account"]);
  });

  it("claims Cleared M1's switches and no other module's", () => {
    expect(isToolSwitches(toggles.toggles)).toBe(true);
    const other = FLUENT_MODULE_2.learn.find((l) => l.kind === "toggles") as Extract<LearnScreen, { kind: "toggles" }> | undefined;
    expect(other).toBeDefined();
    expect(isToolSwitches(other!.toggles)).toBe(false);
  });

  it("reads the tool back from the player's {{tool}} fill", () => {
    for (const k of Object.keys(TOOL_LABEL) as Tool[]) expect(toolFromLabel(TOOL_LABEL[k])).toBe(k);
    expect(toolFromLabel("{{tool}}")).toBe("copilot");
  });

  it("names a place for every switch in every tool, in plain text", () => {
    for (const k of Object.keys(TOOL_LABEL) as Tool[]) {
      for (const s of ["training", "temporary", "account"] as const) {
        expect(WHERE[k][s]).toBeTruthy();
        expect(WHERE[k][s]).not.toMatch(/—/);
      }
    }
  });

  it("reads each switch from the tool's state and gates on all three", () => {
    const w = { training: true, temporary: false, work: true };
    expect(isOn("training", w)).toBe(true);
    expect(isOn("temporary", w)).toBe(false);
    expect(isOn("account", w)).toBe(true);
    const kinds = ["training", "temporary", "account"] as const;
    expect(allTouched([...kinds], { training: true, temporary: true })).toBe(false);
    expect(allTouched([...kinds], { training: true, temporary: true, account: true })).toBe(true);
  });
});

describe("cleared M1 sort", () => {
  it("keeps the manifest's six windows and three bins", () => {
    expect(sort.items).toHaveLength(6);
    expect(sort.bins.map((b) => b.id)).toEqual(["consumer-free", "consumer-paid", "enterprise"]);
  });

  it("words the feedback as the live player does", () => {
    expect(sortHeading("enterprise", "enterprise")).toBe("Correct.");
    expect(sortHeading("consumer-paid", "consumer-free")).toBe("It is consumer, free.");
    expect(sortTone("enterprise", "enterprise")).toBe("ok");
    expect(sortTone("enterprise", "consumer-free")).toBe("warn");
  });
});
