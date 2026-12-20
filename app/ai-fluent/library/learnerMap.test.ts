import { describe, expect, it } from "vitest";
import { learnerMap } from "./learnerMap";
import { libraryModuleLabel } from "@/app/corporate-v2/player/moduleLabel";
import { fluentHome, libraryStages, routePlaces } from "@/app/ai-fluent/home/model";
import { CORE_MODULES, FINISH_MODULE } from "./catalogue";
import { cleanPicks } from "./editions";

/* The course home and the module player number modules from one map, so a
 * module's "Module n" never differs between them. The map is the core,
 * what the learner ticked and the finish: unticking takes a module off,
 * begun or passed, and its saved progress waits for it to be ticked again. */

const row = (module: number, phase: "LEARN" | "PRACTISE" | "PROVE" | "DONE", screen: number, done = false) => ({ module, phase, screen, completedAt: done ? new Date() : null });
const picks = [201, 202, 203, 320];
const ns = (map: { n: number }[]) => map.map((m) => m.n);

/* the course home as app/ai-fluent/course/page.tsx builds it: only the
 * saved rows of modules on the map */
const homeOf = (map: ReturnType<typeof learnerMap>, saved: ReturnType<typeof row>[]) =>
  fluentHome(map, saved.filter((m) => map.some((x) => x.n === m.module)), false, libraryStages(map, CORE_MODULES, FINISH_MODULE));

describe("learnerMap", () => {
  it("is the core, what they ticked in the picker's order of kinds of work, then the finish", () => {
    /* 201 and 202 write, 203 numbers, 320 drawings */
    expect(ns(learnerMap(picks, false))).toEqual([101, 102, 103, 104, 105, 201, 202, 203, 320, 401]);
  });

  it("drops a module they unticked, whether begun or passed, and brings it back in its place when ticked again", () => {
    const without = learnerMap([201, 202, 203], false);
    expect(ns(without)).not.toContain(320);
    const back = learnerMap(picks, false);
    expect(ns(back)).toContain(320);
    expect(ns(back)).toEqual([101, 102, 103, 104, 105, 201, 202, 203, 320, 401]);
  });

  it("the course home shows only what is on the map and counts only that (unticked progress is kept, not shown)", () => {
    /* begun 205, passed 320; then 205 and 320 are unticked */
    const saved = [...CORE_MODULES.map((n) => row(n, "DONE", 3, true)), row(205, "PRACTISE", 2), row(320, "DONE", 4, true)];
    const before = homeOf(learnerMap([201, 202, 205, 320], false), saved);
    expect(before.doneCount).toBe(6);
    expect(before.total).toBe(10);
    const after = homeOf(learnerMap([201, 202, 203, 204], false), saved);
    const shown = after.stages.flatMap((s) => s.rows.map((r) => r.n));
    expect(shown).not.toContain(205);
    expect(shown).not.toContain(320);
    expect(after.doneCount).toBe(5);
    expect(after.total).toBe(10);
    /* 320 ticked again: back, done, with its progress */
    const again = homeOf(learnerMap([201, 202, 203, 320], false), saved);
    expect(again.stages.flatMap((s) => s.rows).find((r) => r.n === 320)?.state).toBe("done");
    expect(again.doneCount).toBe(6);
  });

  it("the home, the player and the result screen agree after the picks change (end-to-end Part 1)", () => {
    /* tick 201, 303, 320, 326, 341, 349; finish 320; untick 303 and 320; tick 211 */
    const finalPicks = cleanPicks([201, 326, 341, 349, 211], false);
    const map = learnerMap(finalPicks, false);
    /* 201 write, 326 shifts, 341 and 349 care, 211 more; 320 is unticked, so off */
    expect(ns(map)).toEqual([101, 102, 103, 104, 105, 201, 326, 341, 349, 211, 401]);
    const home = homeOf(map, [...CORE_MODULES.map((n) => row(n, "DONE", 3, true)), row(320, "DONE", 4, true)]);
    const places = routePlaces(home.stages);
    expect(places.get(211)).toBe(10);
    expect(places.get(320)).toBeUndefined();
    for (const m of map) {
      const homeLabel = `Module ${places.get(m.n)}`;
      /* the player (and its result screen) opening any module on the map */
      for (const opening of [211, 401, m.n]) expect(libraryModuleLabel(m.n, learnerMap(finalPicks, false, opening))).toBe(homeLabel);
    }
  });

  it("the player's map (home map plus the module being opened) numbers every home module the same", () => {
    const home = learnerMap(picks, false);
    for (const opening of [102, 201, 320, 401]) {
      const player = learnerMap(picks, false, opening);
      for (const m of home) expect(libraryModuleLabel(m.n, player)).toBe(libraryModuleLabel(m.n, home));
    }
    expect(libraryModuleLabel(401, learnerMap(picks, false, 102))).toBe("Module 10");
  });

  it("a module they have not ticked still opens by its address, numbered in the place it would take if ticked", () => {
    const opened = learnerMap(picks, false, 206);
    expect(ns(opened)).toContain(206);
    expect(libraryModuleLabel(206, opened)).toBe(libraryModuleLabel(206, learnerMap([...picks, 206], false)));
    /* and it is not on the home */
    expect(ns(learnerMap(picks, false))).not.toContain(206);
  });
});
