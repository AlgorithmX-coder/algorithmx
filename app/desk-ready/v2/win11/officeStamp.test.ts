import { afterEach, describe, expect, it, vi } from "vitest";
import { nextStamp, officeVerdict, readStamp, stableText, stampOf, stepsStamp, type OfficeContent } from "./officeStamp";

const content = (at: string, scopes: Record<string, string>): OfficeContent => ({ at, scopes });

describe("the stamp of a practice computer's content", () => {
  it("is the same for the same content, whatever order its keys are in", () => {
    expect(stableText({ b: 1, a: [1, { d: 2, c: "x" }] })).toBe(stableText({ a: [1, { c: "x", d: 2 }], b: 1 }));
    expect(stampOf({ b: 1, a: 2 })).toBe(stampOf({ a: 2, b: 1 }));
  });
  it("leaves out moments in time, so a seed dated from today stamps the same tomorrow", () => {
    const day = 86_400_000;
    const seed = (now: number) => ({ files: [{ path: "Documents/a.txt", content: "hello", modified: now - 3 * day, bytes: 1200 }] });
    expect(stampOf(seed(Date.UTC(2026, 11, 24)))).toBe(stampOf(seed(Date.UTC(2027, 0, 5))));
  });
  it("leaves out which day the words name, but not the words around it", () => {
    expect(stampOf({ body: "Bright Cafe are closed on Thursday 24 December for a refit." })).toBe(stampOf({ body: "Bright Cafe are closed on Tuesday 29 December for a refit." }));
    expect(stampOf({ date: "2026-12-24" })).toBe(stampOf({ date: "2027-01-05" }));
    expect(stampOf({ body: "closed on Thursday 24 December for a refit." })).not.toBe(stampOf({ body: "closed on Thursday 24 December for repairs." }));
  });
  it("changes when the content changes", () => {
    expect(stampOf({ content: "hello" })).not.toBe(stampOf({ content: "hello." }));
    expect(stampOf({ bytes: 1200 })).not.toBe(stampOf({ bytes: 1201 }));
  });
  it("drops functions and undefined as JSON does", () => {
    expect(stableText({ a: 1, f: () => 1, u: undefined })).toBe('{"a":1}');
    expect(stableText([undefined, () => 1])).toBe("[null,null]");
  });
  it("counts only what steps lay out, in order", () => {
    const lesson = (text: string) => ({ doIt: { steps: [{ kind: "sim", seed: { needs: { files: [{ path: "a.txt", content: text }] } } }, { kind: "order" }] } });
    expect(stepsStamp([lesson("one")])).toBe(stepsStamp([lesson("one")]));
    expect(stepsStamp([lesson("one")])).not.toBe(stepsStamp([lesson("two")]));
  });
});

describe("bring a saved practice computer back, or start fresh", () => {
  const base = "b1";
  const now = content("m5", { m4: "h4", m5: "h5", m6: "h6" });

  it("brings it back when nothing it holds has changed", () => {
    const saved = { v: 1, stamp: { base, scopes: { m4: "h4", m5: "h5" } } };
    expect(officeVerdict(saved, base, now)).toBe("restore");
  });
  it("starts fresh when a module it holds content from has changed, this one or another", () => {
    expect(officeVerdict({ v: 1, stamp: { base, scopes: { m5: "old" } } }, base, now)).toBe("fresh");
    expect(officeVerdict({ v: 1, stamp: { base, scopes: { m4: "old", m5: "h5" } } }, base, now)).toBe("fresh");
  });
  it("starts fresh when the seeded computer underneath has changed", () => {
    expect(officeVerdict({ v: 1, stamp: { base: "b0", scopes: { m5: "h5" } } }, base, now)).toBe("fresh");
  });
  it("starts fresh, once, when it was saved before stamps", () => {
    expect(officeVerdict({ v: 1, fs: {} }, base, now)).toBe("fresh");
    expect(officeVerdict({ v: 1, stamp: "nonsense" }, base, now)).toBe("fresh");
    expect(readStamp({ v: 1 })).toBeNull();
  });
  it("a module the computer holds nothing from yet is no reason to start fresh", () => {
    const saved = { v: 1, stamp: { base, scopes: { m4: "h4" } } };
    expect(officeVerdict(saved, base, now)).toBe("restore");
    expect(nextStamp(readStamp(saved), base, now)).toEqual({ base, scopes: { m4: "h4", m5: "h5" } });
  });
  it("a module no longer in the course is no reason either", () => {
    expect(officeVerdict({ v: 1, stamp: { base, scopes: { gone: "x", m5: "h5" } } }, base, now)).toBe("restore");
  });
  it("a fresh computer remembers only the module it started in", () => {
    expect(nextStamp(null, base, now)).toEqual({ base, scopes: { m5: "h5" } });
    expect(nextStamp({ base: "b0", scopes: { m4: "h4" } }, base, now)).toEqual({ base, scopes: { m5: "h5" } });
    expect(nextStamp(null, base)).toEqual({ base, scopes: {} });
  });
});

describe("the course's real content stamps the same on any day", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.resetModules();
  });
  const at = async (when: number) => {
    vi.resetModules();
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(when);
    const { MODULES } = await import("../modules");
    const { finalSeed } = await import("../final/finalData");
    const { buildSeed, baseStampOf } = await import("./office");
    const { freshState } = await import("./controller");
    const mods = Object.fromEntries(Object.values(MODULES).map((m) => [m.id, stepsStamp(m.lessons)]));
    return { base: baseStampOf(freshState(buildSeed())), mods, final: stampOf(finalSeed(true).needs) };
  };
  it("a Wednesday, a weekend, a month end, a leap day and a summer night give the same stamps", async () => {
    const a = await at(new Date(2026, 11, 23, 9, 15).getTime());
    expect(Object.keys(a.mods).length).toBe(14);
    for (const d of [new Date(2026, 11, 28, 16, 40), new Date(2027, 1, 27, 23, 50), new Date(2027, 2, 6, 8, 0), new Date(2028, 1, 29, 12, 0), new Date(2027, 6, 4, 0, 30)]) {
      const b = await at(d.getTime());
      expect(b.base).toBe(a.base);
      expect(b.final).toBe(a.final);
      expect(b.mods).toEqual(a.mods);
    }
  }, 120_000);
});
