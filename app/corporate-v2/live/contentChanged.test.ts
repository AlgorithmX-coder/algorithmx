import { describe, expect, it } from "vitest";
import { moduleChangedSince } from "./contentChanged";
import clearedStamps from "@/app/lib/contentStamps/ai-cleared.json";
import fluentStamps from "@/app/lib/contentStamps/ai-fluent.json";
import awarenessStamps from "@/app/lib/contentStamps/cyber-awareness.json";
import type { StampFile } from "@/app/lib/contentStamps/stamps";

/* The workplace courses' restart rule: a module whose manifest changed
 * after the learner's ModuleProgress row was last written opens at its
 * first screen; otherwise the saved place is used, as before. */

const files: [string, StampFile][] = [
  ["ai-cleared", clearedStamps as StampFile],
  ["ai-fluent", fluentStamps as StampFile],
  ["cyber-awareness", awarenessStamps as StampFile],
];

describe("moduleChangedSince", () => {
  for (const [course, stamps] of files) {
    const changedAt = new Date(stamps.m1.changedAt);
    it(`${course}: a place saved before Module 1 changed restarts it`, () => {
      expect(moduleChangedSince(course as never, 1, new Date(changedAt.getTime() - 1000))).toBe(true);
    });
    it(`${course}: a place saved after Module 1 changed is kept`, () => {
      expect(moduleChangedSince(course as never, 1, new Date(changedAt.getTime() + 1000))).toBe(false);
    });
  }

  it("keeps the place of a module with no stamp", () => {
    expect(moduleChangedSince("ai-cleared", 900, new Date("2020-01-01"))).toBe(false);
  });

  it("keeps the place when the row has no time", () => {
    expect(moduleChangedSince("ai-cleared", 1, null)).toBe(false);
  });
});
