import { describe, expect, it } from "vitest";
import { EXTENSION_WEEKS, extensionFor } from "./index";
import type { ChallengeScreen } from "./types";

/* Teaching checks for the Week 14 engines (Little Glass Eyes and the house
 * Settings Switch), for every extension that plays them: every answer has its
 * own spoken reason on both sides. Kept beside content.test.ts so the shared
 * test file stays untouched while weeks are built in parallel. */

const screens: [number, ChallengeScreen][] = EXTENSION_WEEKS.flatMap((w) =>
  (extensionFor(w)?.challenges ?? []).map((c) => [w, c.screen] as [number, ChallengeScreen]),
);

describe("Week 14 engines in extensions", () => {
  it("Glass Eyes: exactly one thing wakes per corner, and every tap is taught", () => {
    for (const [, screen] of screens) {
      if (screen.type !== "lensCheck") continue;
      expect(screen.rounds.length).toBeGreaterThanOrEqual(3);
      for (const r of screen.rounds) {
        expect(r.readAloud.trim()).not.toBe("");
        expect(r.teach.trim()).not.toBe("");
        expect(r.spots.filter((s) => s.woke)).toHaveLength(1);
        expect(r.spots.length).toBeGreaterThanOrEqual(3);
        expect(new Set(r.spots.map((s) => s.id)).size).toBe(r.spots.length);
        expect(new Set(r.spots.map((s) => s.label)).size).toBe(r.spots.length);
        for (const s of r.spots) {
          // A spot label sits under its icon.
          expect(s.label.length).toBeLessThanOrEqual(20);
          if (s.woke) expect(s.why.trim()).not.toBe("");
          else expect(s.explanation.trim()).not.toBe("");
        }
      }
    }
  });

  it("Settings Switch: some rows to flip and some to leave, each with its own spoken reason", () => {
    // No row read-alouds, as in the week (UAT W14 3a): the verdict is the voice.
    for (const [, screen] of screens) {
      if (screen.type !== "settingsSwitch") continue;
      expect(new Set(screen.rows.map((r) => r.id)).size).toBe(screen.rows.length);
      expect(screen.rows.some((r) => r.isRisky)).toBe(true);
      expect(screen.rows.some((r) => !r.isRisky)).toBe(true);
      for (const r of screen.rows) {
        if (r.isRisky) {
          expect(r.why?.trim()).toBeTruthy();
          expect(r.safeValue?.trim()).toBeTruthy();
        } else expect(r.explanation?.trim()).toBeTruthy();
      }
    }
  });
});
