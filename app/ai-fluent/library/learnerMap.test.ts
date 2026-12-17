import { describe, expect, it } from "vitest";
import { learnerMap } from "./learnerMap";
import { libraryModuleLabel } from "@/app/corporate-v2/player/moduleLabel";
import { fluentHome, libraryStages, routePlaces } from "@/app/ai-fluent/home/model";
import { CORE_MODULES, FINISH_MODULE } from "./catalogue";
import { cleanPicks } from "./editions";

/* The course home and the module player number modules from one map, so a
 * module's "Module n" never differs between them. */

const row = (module: number, phase: "LEARN" | "PRACTISE" | "PROVE" | "DONE", screen: number, done = false) => ({ module, phase, screen, completedAt: done ? new Date() : null });
const picks = [201, 202, 203, 320];

describe("learnerMap", () => {
  it("a module only opened (Learn, screen 0) does not join the map", () => {
    const map = learnerMap(picks, [row(101, "DONE", 3, true), row(205, "LEARN", 0)], false);
    expect(map.map((m) => m.n)).toEqual([101, 102, 103, 104, 105, 201, 202, 203, 320, 401]);
  });

  it("a module begun but not ticked joins the learner's modules in the picker's order of kinds of work", () => {
    /* 201 and 202 write, 205 meetings, 203 numbers, 320 drawings */
    const map = learnerMap(picks, [row(205, "LEARN", 2)], false);
    expect(map.map((m) => m.n)).toEqual([101, 102, 103, 104, 105, 201, 202, 205, 203, 320, 401]);
  });

  it("the home, the player and the result screen agree after the picks change (end-to-end Part 1)", () => {
    /* tick 201, 303, 320, 326, 341, 349; finish 320; untick 303 and 320; tick 211 */
    const finalPicks = cleanPicks([201, 326, 341, 349, 211], false);
    const saved = [...[101, 102, 103, 104, 105].map((n) => row(n, "DONE", 3, true)), row(320, "DONE", 4, true)];
    const map = learnerMap(finalPicks, saved, false);
    /* 201 write, 320 drawings, 326 shifts, 341 and 349 care, 211 more */
    expect(map.map((m) => m.n)).toEqual([101, 102, 103, 104, 105, 201, 320, 326, 341, 349, 211, 401]);
    const home = fluentHome(map, saved, false, libraryStages(map, CORE_MODULES, FINISH_MODULE));
    const places = routePlaces(home.stages);
    expect(places.get(211)).toBe(11);
    expect(places.get(320)).toBe(7);
    for (const m of map) {
      const homeLabel = `Module ${places.get(m.n)}`;
      /* the player (and its result screen) opening any module on the map */
      for (const opening of [211, 320, 401, m.n]) expect(libraryModuleLabel(m.n, learnerMap(finalPicks, saved, false, opening))).toBe(homeLabel);
    }
  });

  it("the player's map (home map plus the module being opened) numbers every home module the same", () => {
    /* the old player map counted the opened-only 205 too, which pushed the finish to Module 11 */
    const saved = [row(101, "DONE", 3, true), row(205, "LEARN", 0)];
    const home = learnerMap(picks, saved, false);
    for (const opening of [102, 201, 320, 401]) {
      const player = learnerMap(picks, saved, false, opening);
      for (const m of home) expect(libraryModuleLabel(m.n, player)).toBe(libraryModuleLabel(m.n, home));
    }
    expect(libraryModuleLabel(401, learnerMap(picks, saved, false, 102))).toBe("Module 10");
  });

  it("the module being opened keeps the place it has once begun", () => {
    const opening = learnerMap(picks, [], false, 206);
    const begun = learnerMap(picks, [row(206, "PRACTISE", 0)], false);
    expect(libraryModuleLabel(206, opening)).toBe(libraryModuleLabel(206, begun));
  });
});
