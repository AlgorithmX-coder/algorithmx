import { describe, expect, it } from "vitest";
import { learnerMap } from "./learnerMap";
import { libraryModuleLabel } from "@/app/corporate-v2/player/moduleLabel";

/* The course home and the module player number modules from one map, so a
 * module's "Module n" never differs between them. */

const row = (module: number, phase: "LEARN" | "PRACTISE" | "PROVE" | "DONE", screen: number, done = false) => ({ module, phase, screen, completedAt: done ? new Date() : null });
const picks = [201, 202, 203, 320];

describe("learnerMap", () => {
  it("a module only opened (Learn, screen 0) does not join the map", () => {
    const map = learnerMap(picks, [row(101, "DONE", 3, true), row(205, "LEARN", 0)], false);
    expect(map.map((m) => m.n)).toEqual([101, 102, 103, 104, 105, 201, 202, 203, 320, 401]);
  });

  it("a module begun but not ticked joins before the finish", () => {
    const map = learnerMap(picks, [row(205, "LEARN", 2)], false);
    expect(map.map((m) => m.n)).toEqual([101, 102, 103, 104, 105, 201, 202, 203, 320, 205, 401]);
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
