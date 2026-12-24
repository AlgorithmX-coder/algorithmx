import { describe, expect, it } from "vitest";
import { deskModuleChangedSince, openingBeat } from "./contentChanged";
import { resumeBeat } from "./beats";
import deskStamps from "@/app/lib/contentStamps/desk-ready.json";
import { V2_READY } from "./catalogue";
import type { StampFile } from "@/app/lib/contentStamps/stamps";

/* Desk Ready: a rebuilt module whose files changed after the learner's
 * place in it was saved opens at its first beat; otherwise it opens where
 * they were, as before. */

const STAMPS = deskStamps as StampFile;
const changedAt = (id: string) => new Date(STAMPS[id].changedAt).getTime();

describe("Desk Ready content stamps", () => {
  it("stamps every rebuilt module", () => {
    expect(Object.keys(STAMPS).sort()).toEqual([...V2_READY].sort());
  });

  it("deskModuleChangedSince follows the module's stamp", () => {
    expect(deskModuleChangedSince("m5", changedAt("m5") - 1)).toBe(true);
    expect(deskModuleChangedSince("m5", changedAt("m5") + 1)).toBe(false);
    expect(deskModuleChangedSince("m5", null)).toBe(false);
    expect(deskModuleChangedSince("m99", 1)).toBe(false);
  });

  it("openingBeat: the start when the module changed since the place was saved", () => {
    expect(openingBeat("m5", 7, 9, 20, changedAt("m5") - 1000)).toBe(0);
  });

  it("openingBeat: the saved beat otherwise, exactly as resumeBeat", () => {
    expect(openingBeat("m5", 7, 9, 20, changedAt("m5") + 1000)).toBe(resumeBeat(7, 9, 20));
    expect(openingBeat("m5", 7, 9, 20, changedAt("m5") + 1000)).toBe(7);
    // a place kept before the time was saved: as before
    expect(openingBeat("m5", 7, 9, 20, null)).toBe(7);
  });
});
