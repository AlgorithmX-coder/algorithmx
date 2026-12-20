import { describe, expect, it } from "vitest";
import { asksForSave, isSaveKey } from "./saveKey";
import { M7_SIM_STEPS } from "../modules/m7Steps";
import type { DoStep } from "./types";

const sim = (say: string, hints: [string, string] = ["", ""]): DoStep =>
  ({ kind: "sim", id: "x", say, hints, didIt: "", done: "", showMe: "", perform: [], commit: "auto", check: () => ({ status: "pending" }) }) as DoStep;

describe("Ctrl+S belongs to the practice computer on a save step", () => {
  it("knows a step that tells the learner to press Ctrl+S", () => {
    expect(asksForSave(sim("Save the sheet: press Ctrl+S."))).toBe(true);
    expect(asksForSave(sim("Fix G5.", ["Count the rows.", "Then press Ctrl+S."]))).toBe(true);
    expect(asksForSave(sim("Click the Excel icon."))).toBe(false);
    expect(asksForSave(sim("Press Ctrl+Shift+L to filter."))).toBe(false);
  });

  it("covers every Module 7 step that asks for Ctrl+S", () => {
    const save = M7_SIM_STEPS.filter((s) => asksForSave(s)).map((s) => s.id);
    expect(save).toEqual(expect.arrayContaining(["m7-wrong-save", "m7-chart-save", "m7-send-reply"]));
  });

  it("takes only Ctrl+S itself", () => {
    const k = (key: string, o: Partial<{ ctrlKey: boolean; metaKey: boolean; altKey: boolean; shiftKey: boolean }> = {}) => ({ key, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, ...o });
    expect(isSaveKey(k("s", { ctrlKey: true }))).toBe(true);
    expect(isSaveKey(k("S", { ctrlKey: true }))).toBe(true);
    expect(isSaveKey(k("s", { metaKey: true }))).toBe(true);
    expect(isSaveKey(k("s"))).toBe(false);
    expect(isSaveKey(k("s", { ctrlKey: true, shiftKey: true }))).toBe(false);
    expect(isSaveKey(k("a", { ctrlKey: true }))).toBe(false);
  });
});
