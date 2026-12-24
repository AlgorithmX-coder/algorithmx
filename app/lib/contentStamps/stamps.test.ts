import { describe, expect, it } from "vitest";
import { FIRST_STAMP_AT, changedSince, outOfDate, stableStringify, toMs, updateStamps } from "./stamps";
import { contentHash, sourceHash } from "./hash";

const stamp = (changedAt: string) => ({ hash: "abc", changedAt });

describe("changedSince: the restart rule", () => {
  it("restarts a place saved before the lesson changed", () => {
    expect(changedSince(stamp("2026-12-24T10:00:00.000Z"), new Date("2026-12-24T09:59:59.000Z"))).toBe(true);
  });

  it("keeps a place saved after the lesson changed", () => {
    expect(changedSince(stamp("2026-12-24T10:00:00.000Z"), new Date("2026-12-24T10:00:01.000Z"))).toBe(false);
  });

  it("keeps a place saved at the very moment of the change", () => {
    expect(changedSince(stamp("2026-12-24T10:00:00.000Z"), Date.parse("2026-12-24T10:00:00.000Z"))).toBe(false);
  });

  it("takes a Date, milliseconds or an ISO string", () => {
    const s = stamp("2026-12-24T10:00:00.000Z");
    const before = Date.parse("2026-12-20T00:00:00.000Z");
    expect(changedSince(s, new Date(before))).toBe(true);
    expect(changedSince(s, before)).toBe(true);
    expect(changedSince(s, new Date(before).toISOString())).toBe(true);
  });

  it("keeps today's behaviour when the save has no time", () => {
    const s = stamp("2026-12-24T10:00:00.000Z");
    expect(changedSince(s, null)).toBe(false);
    expect(changedSince(s, undefined)).toBe(false);
    expect(changedSince(s, 0)).toBe(false);
    expect(changedSince(s, "not a date")).toBe(false);
  });

  it("keeps the place for a lesson with no stamp", () => {
    expect(changedSince(undefined, new Date("2020-01-01"))).toBe(false);
  });

  it("restarts nobody on the deploy that brings stamps in", () => {
    // every lesson starts stamped in the past, before anyone's current save
    expect(changedSince(stamp(FIRST_STAMP_AT), new Date("2026-12-24T12:00:00.000Z"))).toBe(false);
  });
});

describe("toMs", () => {
  it("rejects nothing-like values", () => {
    expect(toMs(null)).toBeNull();
    expect(toMs(Number.NaN)).toBeNull();
    expect(toMs(-5)).toBeNull();
    expect(toMs("2026-12-01T00:00:00.000Z")).toBe(Date.UTC(2026, 11, 1));
  });
});

describe("stableStringify", () => {
  it("is the same text whatever order the keys were written in", () => {
    expect(stableStringify({ b: 1, a: { d: [1, 2], c: "x" } })).toBe(stableStringify({ a: { c: "x", d: [1, 2] }, b: 1 }));
    expect(stableStringify({ b: 1, a: 2 })).toBe('{"a":2,"b":1}');
  });

  it("leaves out undefined keys, like JSON", () => {
    expect(stableStringify({ a: 1, b: undefined })).toBe('{"a":1}');
  });

  it("keeps array order: a reorder is a change", () => {
    expect(stableStringify([1, 2])).not.toBe(stableStringify([2, 1]));
  });

  it("refuses functions and React nodes", () => {
    expect(() => stableStringify({ a: () => 1 })).toThrow(/\$\.a/);
    expect(() => stableStringify({ el: { $$typeof: Symbol.for("react.element"), props: {} } })).toThrow(/not plain data/);
    expect(() => stableStringify({ d: new Date(0) })).toThrow(/not plain data/);
  });
});

describe("hashes", () => {
  it("contentHash follows the content, not key order", () => {
    expect(contentHash({ a: 1, b: [1, 2] })).toBe(contentHash({ b: [1, 2], a: 1 }));
    expect(contentHash({ a: 1 })).not.toBe(contentHash({ a: 2 }));
    expect(contentHash({ a: 1 })).toMatch(/^[0-9a-f]{16}$/);
  });

  it("sourceHash ignores Windows line endings", () => {
    expect(sourceHash("a\r\nb\r\n")).toBe(sourceHash("a\nb\n"));
    expect(sourceHash("a\nb")).not.toBe(sourceHash("a\nc"));
  });
});

describe("updateStamps", () => {
  const old = {
    m1: { hash: "h1", changedAt: FIRST_STAMP_AT },
    m2: { hash: "h2", changedAt: FIRST_STAMP_AT },
    m9: { hash: "h9", changedAt: FIRST_STAMP_AT },
  };
  const now = "2026-12-24T12:00:00.000Z";

  it("moves changedAt only for a lesson whose hash moved", () => {
    const { next, changed, added, removed } = updateStamps(old, { m1: "h1", m2: "h2b", m3: "h3" }, now);
    expect(next.m1).toEqual({ hash: "h1", changedAt: FIRST_STAMP_AT });
    expect(next.m2).toEqual({ hash: "h2b", changedAt: now });
    expect(next.m3).toEqual({ hash: "h3", changedAt: now });
    expect(next.m9).toBeUndefined();
    expect(changed).toEqual(["m2"]);
    expect(added).toEqual(["m3"]);
    expect(removed).toEqual(["m9"]);
  });

  it("keepTimes takes the new hash but keeps changedAt, so nobody restarts", () => {
    const { next, changed } = updateStamps(old, { m1: "h1", m2: "h2b", m9: "h9" }, now, true);
    expect(next.m2).toEqual({ hash: "h2b", changedAt: FIRST_STAMP_AT });
    expect(changed).toEqual(["m2"]);
  });

  it("against main: a re-run just before merging moves a changed lesson's time up to now, and only that lesson's", () => {
    const main = old;
    const branch = { ...old, m2: { hash: "h2b", changedAt: "2026-12-20T09:00:00.000Z" } };
    const { next, changed } = updateStamps(main, { m1: "h1", m2: "h2b", m9: "h9" }, now, false, branch);
    expect(next.m2).toEqual({ hash: "h2b", changedAt: now });
    expect(next.m1).toEqual(main.m1);
    expect(next.m9).toEqual(main.m9);
    expect(changed).toEqual(["m2"]);
  });

  it("against main: a lesson changed back to main's content takes main's stamp again", () => {
    const branch = { ...old, m2: { hash: "h2b", changedAt: "2026-12-20T09:00:00.000Z" } };
    const { next, changed } = updateStamps(old, { m1: "h1", m2: "h2", m9: "h9" }, now, false, branch);
    expect(next).toEqual(old);
    expect(changed).toEqual([]);
  });

  it("against main with keepTimes: the branch's time is kept", () => {
    const branch = { ...old, m2: { hash: "h2b", changedAt: "2026-12-20T09:00:00.000Z" } };
    const { next } = updateStamps(old, { m1: "h1", m2: "h2c", m9: "h9" }, now, true, branch);
    expect(next.m2).toEqual({ hash: "h2c", changedAt: "2026-12-20T09:00:00.000Z" });
  });

  it("changes nothing when nothing changed", () => {
    const { next, changed, added, removed } = updateStamps(old, { m1: "h1", m2: "h2", m9: "h9" }, now);
    expect(next).toEqual(old);
    expect([...changed, ...added, ...removed]).toEqual([]);
  });

  it("outOfDate names every lesson the file has wrong", () => {
    expect(outOfDate(old, { m1: "h1", m2: "x", m3: "h3" })).toEqual(["m2", "m3", "m9"]);
    expect(outOfDate(old, { m1: "h1", m2: "h2", m9: "h9" })).toEqual([]);
  });
});
