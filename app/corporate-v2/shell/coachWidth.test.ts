import { describe, expect, it } from "vitest";
import {
  clampCoach,
  coachDragWidth,
  coachKeyStep,
  coachMaxFor,
  COACH_DEFAULT,
  COACH_MAX,
  COACH_MIN,
  COACH_WIDTH_KEY,
  readCoachWidth,
  writeCoachWidth,
} from "./coachWidth";

/* The coach strip's drag-to-resize width: the limits, the keys, the drag
 * and the value kept in the browser. */

function memoryStore(init: Record<string, string> = {}) {
  const m = new Map(Object.entries(init));
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
    m,
  };
}

describe("coach width limits", () => {
  it("never exceeds 560px or 45% of the window", () => {
    expect(coachMaxFor(1920)).toBe(COACH_MAX);
    expect(coachMaxFor(1366)).toBe(COACH_MAX);
    expect(coachMaxFor(1200)).toBe(540);
    expect(coachMaxFor(1100)).toBe(495);
  });

  it("never goes below 300px, even in a narrow window", () => {
    expect(coachMaxFor(600)).toBe(COACH_MIN);
    expect(clampCoach(120, 1366)).toBe(COACH_MIN);
  });

  it("holds a width inside the limits and rounds it", () => {
    expect(clampCoach(400.6, 1920)).toBe(401);
    expect(clampCoach(900, 1920)).toBe(COACH_MAX);
    expect(clampCoach(900, 1100)).toBe(495);
    expect(clampCoach(Number.NaN, 1920)).toBe(COACH_DEFAULT);
  });
});

describe("coach width keys", () => {
  it("Left widens and Right narrows by 16px", () => {
    expect(coachKeyStep("ArrowLeft", 348, 1920)).toBe(364);
    expect(coachKeyStep("ArrowRight", 348, 1920)).toBe(332);
  });

  it("stops at the limits", () => {
    expect(coachKeyStep("ArrowRight", 305, 1920)).toBe(COACH_MIN);
    expect(coachKeyStep("ArrowLeft", 555, 1920)).toBe(COACH_MAX);
    expect(coachKeyStep("ArrowLeft", 490, 1100)).toBe(495);
  });

  it("Home and End jump to the minimum and the maximum", () => {
    expect(coachKeyStep("Home", 420, 1920)).toBe(COACH_MIN);
    expect(coachKeyStep("End", 420, 1920)).toBe(COACH_MAX);
    expect(coachKeyStep("End", 420, 1200)).toBe(540);
  });

  it("ignores every other key", () => {
    expect(coachKeyStep("Enter", 348, 1920)).toBeNull();
    expect(coachKeyStep("ArrowUp", 348, 1920)).toBeNull();
  });
});

describe("coach width drag", () => {
  it("moving the pointer left widens the coach by the same distance", () => {
    expect(coachDragWidth(348, 1000, 900, 1920)).toBe(448);
    expect(coachDragWidth(348, 1000, 1030, 1920)).toBe(318);
  });

  it("is clamped while dragging", () => {
    expect(coachDragWidth(348, 1000, 1400, 1920)).toBe(COACH_MIN);
    expect(coachDragWidth(348, 1000, 200, 1920)).toBe(COACH_MAX);
  });
});

describe("coach width storage", () => {
  it("reads back a stored width", () => {
    expect(readCoachWidth(memoryStore({ [COACH_WIDTH_KEY]: "420" }))).toBe(420);
  });

  it("ignores nothing stored, junk and out-of-range values", () => {
    expect(readCoachWidth(memoryStore())).toBeNull();
    expect(readCoachWidth(memoryStore({ [COACH_WIDTH_KEY]: "wide" }))).toBeNull();
    expect(readCoachWidth(memoryStore({ [COACH_WIDTH_KEY]: "20" }))).toBeNull();
    expect(readCoachWidth(memoryStore({ [COACH_WIDTH_KEY]: "4000" }))).toBeNull();
    expect(readCoachWidth(null)).toBeNull();
  });

  it("survives a browser that blocks storage", () => {
    const blocked = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
      removeItem: () => {
        throw new Error("blocked");
      },
    };
    expect(readCoachWidth(blocked)).toBeNull();
    expect(() => writeCoachWidth(blocked, 400)).not.toThrow();
  });

  it("keeps a width under one key and clears it for the default", () => {
    const s = memoryStore();
    writeCoachWidth(s, 452.4);
    expect(s.m.get(COACH_WIDTH_KEY)).toBe("452");
    writeCoachWidth(s, COACH_DEFAULT);
    expect(s.m.has(COACH_WIDTH_KEY)).toBe(false);
    writeCoachWidth(s, 400);
    writeCoachWidth(s, null);
    expect(s.m.has(COACH_WIDTH_KEY)).toBe(false);
  });
});
