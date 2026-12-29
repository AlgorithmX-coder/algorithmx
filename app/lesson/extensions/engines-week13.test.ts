import { describe, expect, it } from "vitest";
import { EXTENSION_WEEKS, extensionFor } from "./index";
import type { ChallengeScreen } from "./types";

/* Teaching checks for the Week 13 engines (Night Fall, the Plan Desk and the
 * Power Panel), for every extension that plays them: every answer has its own
 * spoken reason on both sides. Kept beside content.test.ts so the shared test
 * file stays untouched while weeks are built in parallel. */

const screens: [number, ChallengeScreen][] = EXTENSION_WEEKS.flatMap((w) =>
  (extensionFor(w)?.challenges ?? []).map((c) => [w, c.screen] as [number, ChallengeScreen]),
);

describe("Week 13 engines in extensions", () => {
  it("Night Fall: some things go out and some stay, each with its own spoken reason", () => {
    for (const [, screen] of screens) {
      if (screen.type !== "nightFall") continue;
      expect(new Set(screen.things.map((t) => t.id)).size).toBe(screen.things.length);
      expect(screen.things.length).toBeGreaterThanOrEqual(5);
      expect(screen.things.length).toBeLessThanOrEqual(7);
      const stays = screen.things.filter((t) => !t.moveOut).length;
      expect(stays).toBeGreaterThanOrEqual(2);
      expect(stays).toBeLessThanOrEqual(3);
      for (const t of screen.things) {
        expect(t.readAloud.trim()).not.toBe("");
        // A tile label sits under its icon.
        expect(t.label.length).toBeLessThanOrEqual(20);
        if (t.moveOut) expect(t.why.trim()).not.toBe("");
        else expect(t.explanation.trim()).not.toBe("");
      }
    }
  });

  it("Plan Desk: three choices per dial, exactly one good, and a spoken reason both ways", () => {
    for (const [, screen] of screens) {
      if (screen.type !== "setTheDial") continue;
      for (const r of screen.rounds) {
        expect(r.readAloud.trim()).not.toBe("");
        expect(r.why.trim()).not.toBe("");
        expect(r.explanation.trim()).not.toBe("");
        expect(r.why).not.toBe(r.explanation);
        for (const dial of [r.dials.howLong, r.dials.whatAfter, r.dials.whoKnows]) {
          expect(dial).toHaveLength(3);
          expect(dial.filter((c) => c.isGood)).toHaveLength(1);
          expect(new Set(dial.map((c) => c.id)).size).toBe(3);
          for (const c of dial) expect(c.label.length).toBeLessThanOrEqual(26);
        }
      }
    }
  });

  it("Power Panel: three steps found once each, every decoy and every skipped step taught", () => {
    for (const [, screen] of screens) {
      if (screen.type !== "powerPanel") continue;
      for (const r of screen.rounds) {
        expect(r.readAloud.trim()).not.toBe("");
        expect(r.why.trim()).not.toBe("");
        expect(r.buttons.filter((b) => b.step).map((b) => b.step).sort()).toEqual([1, 2, 3]);
        expect(new Set(r.buttons.map((b) => b.id)).size).toBe(r.buttons.length);
        expect(new Set(r.buttons.map((b) => b.label)).size).toBe(r.buttons.length);
        for (const b of r.buttons) if (!b.step) expect(b.note?.trim()).toBeTruthy();
        expect(r.buttons.some((b) => !b.step)).toBe(true);
        for (const t of r.stepTeach) expect(t.trim()).not.toBe("");
      }
    }
  });
});
