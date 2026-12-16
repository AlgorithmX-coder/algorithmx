import { describe, expect, it } from "vitest";
import { LIBRARY } from "./catalogue";
import { LIBRARY_MANIFESTS } from "@/app/ai-fluent/manifests/library";

/* The picker card (catalogue.ts) and the module itself (its manifest) say
 * the same title, minutes and promise, so the two cannot drift apart.
 *
 * NOT_YET: modules whose card and manifest still differ, for their own
 * builders to align. Take a number out once it matches; the last test
 * fails while a listed module already matches, so the list only shrinks. */
const NOT_YET = new Set([102, 103, 304, 305]);

const card = (n: number) => {
  const row = LIBRARY.find((x) => x.n === n);
  return row && { title: row.title, minutes: row.minutes, promise: row.promise };
};
const own = (n: number) => {
  const m = LIBRARY_MANIFESTS[n]!;
  return { title: m.title, minutes: m.minutes, promise: m.promise };
};

describe("AI Fluent library: the catalogue matches each manifest", () => {
  for (const n of Object.keys(LIBRARY_MANIFESTS).map(Number)) {
    if (NOT_YET.has(n)) continue;
    it(`module ${n}`, () => {
      expect(card(n), `catalogue row ${n}`).toBeTruthy();
      expect(card(n)).toEqual(own(n));
    });
  }

  it("lists only modules that still differ as not yet aligned", () => {
    for (const n of NOT_YET) {
      if (!LIBRARY_MANIFESTS[n]) continue;
      expect(card(n), `${n} now matches: take it out of NOT_YET`).not.toEqual(own(n));
    }
  });
});
