import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { DEFAULT_FIRM, practisesOf, resolveTrack, type ModuleManifest } from "@/app/ai-cleared/engine/types";
import { getAwarenessModule } from "@/app/cyber-awareness/manifests";
import { getModule } from "@/app/ai-cleared/manifests";
import { buildScreens } from "./screens";
import { drawProveRefs, proveToRestore, restoreProve, resumeIndex, resumesSavedPlace, type CorpSnapshot, type ResumeFrom } from "./resume";

/* UAT 12-22 (Cyber Awareness Module 7): a learner who had finished the
 * module before went through it again, refreshed on Prove 3 of 5, and was
 * sent back to Learn 1 with Learn and Practise to do again. The live route
 * only resumed a module that was not yet complete. */

const FIRM = { ...DEFAULT_FIRM, name: "Marlow Fenwick LLP", contactName: "Priya Nair", contactRole: "Head of IT and Security" };

/* What the live route does for a row: resume or not, and if so where the
 * player lands (the same calls Player.tsx makes on mount). */
function landing(m: ModuleManifest, row: { completed: boolean; phase: "learn" | "practise" | "prove" | "done"; legacy: number }, snap: CorpSnapshot | null) {
  const { block } = resolveTrack(m, "general");
  const screens = buildScreens(m, practisesOf(block), block.prove.length, FIRM);
  if (!resumesSavedPlace(row.completed, row.phase)) return { screens, at: 0 };
  const from: ResumeFrom = { phase: row.phase, legacy: row.legacy, snap };
  const restored = restoreProve(m, block.prove, proveToRestore(from));
  return { screens, at: resumeIndex(screens, from, restored?.answers ?? null, m.placesVersion) };
}

/* A Prove attempt two answers in, on item 3, as the player saves it. */
function onProve3(m: ModuleManifest) {
  const { block } = resolveTrack(m, "general");
  const screens = buildScreens(m, practisesOf(block), block.prove.length, FIRM);
  const start = screens.findIndex((s) => s.kind === "prove");
  const third = screens[start + 2];
  const { refs } = drawProveRefs(m, block.prove);
  const snap: CorpSnapshot = { v: 1, at: start + 2, phase: "prove", legacy: third.legacy, prove: { refs, answers: ["0", "1", null, null, null] }, ...(m.placesVersion !== undefined ? { pv: m.placesVersion } : {}) };
  return { snap, legacy: third.legacy, start };
}

describe("a refresh part way through a module already complete", () => {
  for (const [name, m] of [
    ["Cyber Awareness Module 7", getAwarenessModule(7)!],
    ["AI Cleared Module 3", getModule(3)!],
  ] as const) {
    it(`${name}: back on Prove 3 of 5, the answers kept, Learn and Practise behind`, () => {
      const { snap, legacy, start } = onProve3(m);
      const { screens, at } = landing(m, { completed: true, phase: "prove", legacy }, snap);
      expect(at).toBe(start + 2);
      expect(screens[at].kind).toBe("prove");
      expect(screens.slice(0, at).some((s) => s.phase === "learn")).toBe(true);
    });

    it(`${name}: a module not yet complete resumes as before`, () => {
      const { snap, legacy, start } = onProve3(m);
      expect(landing(m, { completed: false, phase: "prove", legacy }, snap).at).toBe(start + 2);
    });

    it(`${name}: a complete module whose last run reached its result opens at the start`, () => {
      const { snap, legacy } = onProve3(m);
      expect(landing(m, { completed: true, phase: "done", legacy: legacy + 3 }, { ...snap, phase: "done" }).at).toBe(0);
    });
  }

  it("resumes a complete module on any phase but its result", () => {
    expect(resumesSavedPlace(true, "learn")).toBe(true);
    expect(resumesSavedPlace(true, "practise")).toBe(true);
    expect(resumesSavedPlace(true, "prove")).toBe(true);
    expect(resumesSavedPlace(true, "done")).toBe(false);
    for (const p of ["learn", "practise", "prove", "done"] as const) expect(resumesSavedPlace(false, p)).toBe(true);
  });

  it("the live route asks it, for every course", () => {
    const src = readFileSync(join(process.cwd(), "app/corporate-v2/live/modulePage.tsx"), "utf8");
    expect(src).toMatch(/mine && resumesSavedPlace\(!!mine\.completedAt, DB_TO_PHASE\[mine\.phase\]\)/);
    expect(src).not.toMatch(/mine && !mine\.completedAt \?/);
  });
});
