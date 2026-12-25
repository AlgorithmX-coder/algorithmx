import { describe, expect, it } from "vitest";
import { AWARENESS_MODULE_LIST, getAwarenessModule } from "./index";

/* Owner rule: say "your company", never "firm". The Quick reference (each
 * module's dock) says it in every heading and line. {{firm.contact}} is a
 * placeholder for the contact's name, not a word the learner reads. */
describe("Cyber Awareness Quick reference wording", () => {
  it("never says firm", () => {
    for (const { n } of AWARENESS_MODULE_LIST) {
      const m = getAwarenessModule(n)!;
      for (const d of m.dock ?? []) {
        for (const s of [d.label, ...d.lines]) expect(s.replace(/\{\{[^}]*\}\}/g, ""), `Module ${n}: ${s}`).not.toMatch(/\bfirms?\b|\bfirm's\b/i);
      }
    }
  });

  it("Module 8 points outside your company", () => {
    expect(getAwarenessModule(8)!.dock?.map((d) => d.label)).toContain("Outside your company");
  });
});
