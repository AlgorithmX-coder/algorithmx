import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, resolveTrack, type ModuleManifest } from "@/app/ai-cleared/engine/types";
import { getModule } from "@/app/ai-cleared/manifests";
import { buildScreens, startOf } from "./screens";
import { isStalePlace, parseSnapshot, resumeIndex, type CorpSnapshot, type ResumeFrom } from "./resume";

/* placesVersion: when Learn screens are added, a place saved before the
 * change points at a different screen. Such a learner starts their phase
 * again; a phase already passed stays passed; a place saved under the new
 * version is kept exactly. */

const FIRM = { ...DEFAULT_FIRM, name: "Marlow Fenwick LLP", contactName: "Priya Nair", contactRole: "Head of IT and Security" };

function screensOf(m: ModuleManifest) {
  const { block } = resolveTrack(m, "general");
  return buildScreens(m, practisesOf(block), m.final ? m.final.draw : block.prove.length, FIRM);
}

describe("resume after Learn screens were added", () => {
  const m = getModule(1)!;
  const pv = m.placesVersion;
  const screens = screensOf(m);
  const learn = screens.filter((s) => s.phase === "learn");
  const mid = learn[3];

  it("the refreshed modules carry a places version", () => {
    for (const n of [1, 2, 3]) expect(getModule(n)!.placesVersion).toBe(2);
  });

  it("sends a Learn place saved before the change to the start of Learn", () => {
    /* no snapshot at all (the old player), or one saved without a version */
    expect(resumeIndex(screens, { phase: "learn", legacy: mid.legacy }, null, pv)).toBe(0);
    const old: CorpSnapshot = { v: 1, at: screens.indexOf(mid), phase: "learn", legacy: mid.legacy };
    expect(resumeIndex(screens, { phase: "learn", legacy: mid.legacy, snap: old }, null, pv)).toBe(0);
    expect(resumeIndex(screens, { phase: "learn", legacy: mid.legacy, snap: { ...old, pv: 1 } }, null, pv)).toBe(0);
  });

  it("keeps a Learn place saved under the new version", () => {
    const snap: CorpSnapshot = { v: 1, at: screens.indexOf(mid), phase: "learn", legacy: mid.legacy, pv };
    expect(resumeIndex(screens, { phase: "learn", legacy: mid.legacy, snap }, null, pv)).toBe(screens.indexOf(mid));
  });

  it("keeps a passed Learn passed: an old Practise place lands on Practise, not Learn", () => {
    const practise = screens.find((s) => s.phase === "practise")!;
    expect(resumeIndex(screens, { phase: "practise", legacy: practise.legacy + 7 }, null, pv)).toBe(startOf(screens, "practise"));
  });

  it("an old Prove place lands on Prove: the first unanswered item of a restored attempt", () => {
    const start = startOf(screens, "prove");
    expect(resumeIndex(screens, { phase: "prove", legacy: 3 }, null, pv)).toBe(start);
    expect(resumeIndex(screens, { phase: "prove", legacy: 3 }, ["1", "0", null, null, null], pv)).toBe(start + 2);
  });

  it("leaves a failed attempt's result alone", () => {
    const result = screens.findIndex((s) => s.kind === "result");
    expect(resumeIndex(screens, { phase: "done", legacy: 0 }, ["1", "1", "1", "1", "1"], pv)).toBe(result);
  });

  it("does nothing on a module without a places version", () => {
    const from: ResumeFrom = { phase: "learn", legacy: mid.legacy };
    expect(isStalePlace(from, undefined)).toBe(false);
    expect(resumeIndex(screens, from, null)).toBe(screens.indexOf(mid));
  });

  it("a snapshot that disagrees with the row is not trusted", () => {
    const snap: CorpSnapshot = { v: 1, at: 1, phase: "learn", legacy: learn[1].legacy, pv };
    expect(isStalePlace({ phase: "learn", legacy: mid.legacy, snap }, pv)).toBe(true);
  });

  it("reads the version back from a saved snapshot", () => {
    expect(parseSnapshot({ v: 1, at: 4, phase: "learn", legacy: 4, pv: 2 })?.pv).toBe(2);
    expect(parseSnapshot({ v: 1, at: 4, phase: "learn", legacy: 4 })?.pv).toBeUndefined();
    expect(parseSnapshot({ v: 1, at: 4, phase: "learn", legacy: 4, pv: "2" })?.pv).toBeUndefined();
  });
});
