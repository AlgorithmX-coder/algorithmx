import { describe, expect, it } from "vitest";
import { UNIT_FILES } from "./resumePoint";

/* Explorers, Ops, Pro and Desk Ready are hashed over source files. A file
 * shared by several units, or a course list, would move every unit's
 * stamp on a change that touched none of them: neither is ever hashed. */

describe("source-hashed stamps cover one unit each", () => {
  for (const [file, filesOf] of Object.entries(UNIT_FILES)) {
    it(`${file}: no file is hashed into two units`, () => {
      const owner = new Map<string, string>();
      for (const [unit, paths] of Object.entries(filesOf())) {
        expect(paths.length, unit).toBeGreaterThan(0);
        for (const p of paths) {
          expect(owner.get(p), `${p} is in ${owner.get(p)} and ${unit}`).toBeUndefined();
          owner.set(p, unit);
        }
      }
    });

    it(`${file}: no course list or registry is hashed`, () => {
      const all = Object.values(filesOf()).flat();
      expect(all.filter((p) => /(^|\/)(page|modules|catalogue|curriculum|missionIntroData|blockIntroData)\.tsx?$/.test(p) || /desk-ready\/v2\/modules\/index\.ts$/.test(p))).toEqual([]);
    });
  }
});
