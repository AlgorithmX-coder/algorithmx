import { describe, expect, it, vi } from "vitest";

vi.mock("@/app/lib/prisma", () => ({ prisma: {} }));

import { heroesSavedScreen, heroesWeekChangedSince } from "./heroesContentChanged";
import { mergeScreen } from "./progressService";
import heroesStamps from "@/app/lib/contentStamps/cyber-heroes.json";
import type { StampFile } from "@/app/lib/contentStamps/stamps";

/* Cyber Heroes' restart rule: a week whose content changed after the
 * child's Progress row was last saved starts again from the top, with its
 * stars, XP and completion kept. */

const stamps = heroesStamps as StampFile;
const changedAt = (week: number) => new Date(stamps[String(week)].changedAt).getTime();
const before = (week: number) => new Date(changedAt(week) - 60_000);
const after = (week: number) => new Date(changedAt(week) + 60_000);

describe("heroesWeekChangedSince", () => {
  it("has a stamp for every week", () => {
    for (let w = 1; w <= 20; w++) expect(stamps[String(w)], `week ${w}`).toBeDefined();
  });

  it("is true for a place saved before the week changed", () => {
    expect(heroesWeekChangedSince(4, before(4))).toBe(true);
  });

  it("is false for a place saved after the week changed", () => {
    expect(heroesWeekChangedSince(4, after(4))).toBe(false);
  });

  it("is false for a week with no stamp, or a row with no time", () => {
    expect(heroesWeekChangedSince(99, new Date("2020-01-01"))).toBe(false);
    expect(heroesWeekChangedSince(4, null)).toBe(false);
  });
});

describe("heroesSavedScreen: what the dashboards offer", () => {
  it("drops the place of a week changed since it was saved", () => {
    expect(heroesSavedScreen({ week: 7, screen: 14, updatedAt: before(7) })).toBe(0);
  });

  it("keeps the place of a week not changed since", () => {
    expect(heroesSavedScreen({ week: 7, screen: 14, updatedAt: after(7) })).toBe(14);
  });
});

describe("mergeScreen: the save route's screen merge", () => {
  const outdated = (week: number) => (savedAt: Date) => heroesWeekChangedSince(week, savedAt);

  it("never lowers a current place (max-merge, as before)", () => {
    expect(mergeScreen({ screen: 14, updatedAt: after(3) }, 0, outdated(3))).toBe(14);
    expect(mergeScreen({ screen: 14, updatedAt: after(3) }, 16, outdated(3))).toBe(16);
  });

  it("replaces an out-of-date place, so the opening call answers screen 0", () => {
    expect(mergeScreen({ screen: 14, updatedAt: before(3) }, 0, outdated(3))).toBe(0);
    expect(mergeScreen({ screen: 14, updatedAt: before(3) }, 2, outdated(3))).toBe(2);
  });

  it("takes the incoming screen for a new row, and max-merges with no rule given", () => {
    expect(mergeScreen(null, 5)).toBe(5);
    expect(mergeScreen({ screen: 14, updatedAt: before(3) }, 0)).toBe(14);
  });
});
