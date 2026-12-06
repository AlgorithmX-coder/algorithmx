import { describe, expect, it } from "vitest";
import { resumeSeed } from "./DoIt";

/* A simulator started part-way through a run (after a reload) keeps the
 * learner's work: nothing is written afresh, and nothing is cleared. */

describe("resumeSeed", () => {
  it("keeps the learner's files: no fresh rewrite and no clearing", () => {
    const seed = { open: ["explorer"], closeExcel: true, needs: { clear: ["Documents/Mine.xlsx"], files: [{ path: "Documents/Theirs.xlsx", content: "x", fresh: true }] } };
    const out = resumeSeed(seed as never)!;
    expect(out.needs?.clear).toBeUndefined();
    expect(out.needs?.files?.[0].fresh).toBe(false);
    expect(out.closeExcel).toBe(false);
  });
  it("brings back a site already open in Edge instead of a second tab", () => {
    const out = resumeSeed({ open: ["outlook", "edge:https://www.roleways.example/"] } as never)!;
    expect(out.open).toEqual(["outlook", "edgeKeep:https://www.roleways.example/"]);
  });
});
