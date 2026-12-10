import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  LEGACY_OWNER_KEY,
  accountView,
  cacheAccountFinishes,
  claimLegacy,
  ownedBy,
  readLocalCases,
  toUpload,
  type LocalCase,
} from "./accountProgress";

/* The map shows the signed-in ACCOUNT's finished cases. This browser's copy
 * is a cache: on a shared computer another account's copy never counts, and
 * copies from before the account kept finished cases go to one account only. */

const ids = ["explorers-m01", "explorers-m02", "explorers-m03", "explorers-m04"];
const caseNumberOf = (id: string) => Number(id.slice(-2));
const lc = (id: string, closed: boolean, by: string | null, xp = 300): LocalCase => ({ id, closed, started: true, xp, by });

describe("whose browser copy counts", () => {
  it("a stamped copy counts only for its own account", () => {
    const local = [lc("explorers-m01", true, "acctA"), lc("explorers-m02", true, "acctB")];
    expect(ownedBy(local, "acctA", "acctA").map((c) => c.id)).toEqual(["explorers-m01"]);
    expect(ownedBy(local, "acctB", "acctA").map((c) => c.id)).toEqual(["explorers-m02"]);
  });

  it("an unstamped (older) copy belongs to the first account here, then to nobody else", () => {
    const local = [lc("explorers-m01", true, null)];
    expect(ownedBy(local, "acctA", null)).toHaveLength(1); // not claimed yet
    expect(ownedBy(local, "acctA", "acctA")).toHaveLength(1);
    expect(ownedBy(local, "acctB", "acctA")).toHaveLength(0);
  });
});

describe("the map for a signed-in account", () => {
  it("shows the account's finished cases on a fresh device with nothing in the browser", () => {
    const v = accountView({ ids, caseNumberOf, account: { byCase: { 1: { completed: true }, 2: { completed: true } }, totalXp: 700 }, mine: [], inProgress: ["explorers-m03"] });
    expect(v.status).toEqual({ "explorers-m01": "CLOSED", "explorers-m02": "CLOSED", "explorers-m03": "IN PROGRESS" });
    expect(v.xp).toBe(700);
  });

  it("never shows another account's browser progress (shared computer)", () => {
    const someoneElse = [lc("explorers-m01", true, "acctB"), lc("explorers-m02", true, "acctB")];
    const mine = ownedBy(someoneElse, "acctA", "acctB");
    const v = accountView({ ids, caseNumberOf, account: { byCase: {}, totalXp: 0 }, mine, inProgress: [] });
    expect(v.status).toEqual({});
    expect(v.xp).toBe(0);
  });

  it("counts this account's own finish that has not reached the server yet", () => {
    const v = accountView({ ids, caseNumberOf, account: { byCase: {}, totalXp: 0 }, mine: [lc("explorers-m01", true, "acctA", 410)], inProgress: [] });
    expect(v.status["explorers-m01"]).toBe("CLOSED");
    expect(v.xp).toBe(410);
  });
});

describe("what gets uploaded", () => {
  it("only this account's finished cases the account does not have yet", () => {
    const mine = [lc("explorers-m01", true, null, 300), lc("explorers-m02", true, "acctA", 350), lc("explorers-m03", false, "acctA")];
    expect(toUpload(mine, { byCase: { 1: { completed: true } } }, caseNumberOf)).toEqual([{ caseNumber: 2, xp: 350 }]);
  });
});

describe("the browser cache", () => {
  const m = new Map<string, string>();
  beforeEach(() => {
    m.clear();
    (globalThis as { localStorage?: unknown }).localStorage = {
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => void m.set(k, v),
      removeItem: (k: string) => void m.delete(k),
    };
  });
  afterEach(() => {
    delete (globalThis as { localStorage?: unknown }).localStorage;
  });

  it("reads checkpoints with their XP and owner", () => {
    m.set("explorers:checkpoint:explorers-m01", JSON.stringify({ pos: { beat: "closed" }, events: [{ type: "CASE_CLOSED" }], by: "acctA" }));
    m.set("explorers:checkpoint:explorers-m02", JSON.stringify({ pos: { beat: "cycle" }, events: [] }));
    expect(readLocalCases(ids)).toEqual([
      { id: "explorers-m01", closed: true, started: true, xp: 50, by: "acctA" },
      { id: "explorers-m02", closed: false, started: true, xp: 0, by: null },
    ]);
  });

  it("writes the account's finished cases, but never over another account's copy", () => {
    m.set("explorers:checkpoint:explorers-m02", JSON.stringify({ pos: { beat: "cycle" }, events: [], by: "acctB" }));
    cacheAccountFinishes(ids, new Set(["explorers-m01", "explorers-m02"]), "acctA", "acctA");
    expect(JSON.parse(m.get("explorers:checkpoint:explorers-m01")!)).toMatchObject({ pos: { beat: "closed" }, by: "acctA" });
    expect(JSON.parse(m.get("explorers:checkpoint:explorers-m02")!)).toMatchObject({ by: "acctB", pos: { beat: "cycle" } });
  });

  it("older copies are claimed once, by the first account", () => {
    claimLegacy("acctA");
    claimLegacy("acctB");
    expect(m.get(LEGACY_OWNER_KEY)).toBe("acctA");
  });
});
