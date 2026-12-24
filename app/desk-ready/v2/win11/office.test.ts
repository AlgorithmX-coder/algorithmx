import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { baseStampOf, buildSeed, savedOfficeIsStale } from "./office";
import { freshState } from "./controller";
import { nextStamp, takeSaved, type OfficeContent } from "./officeStamp";
import { finalOffice, FINAL_PC, FKEY } from "../final/finalScore";
import { finalSeed } from "../final/finalData";

/* The remembered practice computer meets changed content: the saved one is
 * put away and the learner starts fresh, while every progress key (lessons
 * finished, steps done, places, the final's best result) stays exactly as
 * it was. */

class MemStorage {
  map = new Map<string, string>();
  getItem(k: string) {
    return this.map.has(k) ? this.map.get(k)! : null;
  }
  setItem(k: string, v: string) {
    this.map.set(k, String(v));
  }
  removeItem(k: string) {
    this.map.delete(k);
  }
}

const BASE = baseStampOf(freshState(buildSeed()));
const course = (m5: string): OfficeContent => ({ at: "m5", scopes: { m4: "h4", m5 } });
const PROGRESS: [string, string][] = [
  ["desk:done", JSON.stringify(["m5t1", "m5t2", "m4done"])],
  ["desk2:m5:beat", "7"],
  ["desk2:m5:reached", "9"],
  ["desk2:do:m5t2", JSON.stringify(["1", "1", "0"])],
  ["desk2:last", "m5"],
  [FKEY.best, JSON.stringify({ at: 1, attempt: 2, right: 8, passed: true, hints: 0, marks: [] })],
];
const pcSaved = (stamp: unknown) => JSON.stringify({ v: 1, ...(stamp === undefined ? {} : { stamp }), fs: { nextId: 1, nodes: { root: { id: "root" } } }, mail: { v: 1, messages: [{ id: "old-email" }] } });

let store: MemStorage;
beforeEach(() => {
  store = new MemStorage();
  for (const [k, v] of PROGRESS) store.setItem(k, v);
});
const progressNow = () => PROGRESS.map(([k]) => [k, store.getItem(k)]);

describe("the course's practice computer (desk2:pc)", () => {
  it("the same stamp brings the saved computer back, exactly", () => {
    store.setItem("desk2:pc", pcSaved(nextStamp(null, BASE, course("h5"))));
    const got = takeSaved<{ mail: { messages: { id: string }[] } }>(store, "desk2:pc", BASE, course("h5"));
    expect(got?.data.mail.messages[0].id).toBe("old-email");
    expect(got?.stamp).toEqual({ base: BASE, scopes: { m5: "h5" } });
    expect(store.getItem("desk2:pc")).not.toBeNull();
    expect(progressNow()).toEqual(PROGRESS);
  });
  it("a different stamp puts it away so nothing can bring it back, and keeps every progress tick", () => {
    store.setItem("desk2:pc", pcSaved(nextStamp(null, BASE, course("h5"))));
    expect(takeSaved(store, "desk2:pc", BASE, course("h5-changed"))).toBeNull();
    expect(store.getItem("desk2:pc")).toBeNull();
    expect(progressNow()).toEqual(PROGRESS);
  });
  it("a computer saved before stamps starts fresh once, and keeps every progress tick", () => {
    store.setItem("desk2:pc", pcSaved(undefined));
    expect(takeSaved(store, "desk2:pc", BASE, course("h5"))).toBeNull();
    expect(store.getItem("desk2:pc")).toBeNull();
    expect(progressNow()).toEqual(PROGRESS);
    /* the fresh one is then saved with a stamp, and comes back next time */
    store.setItem("desk2:pc", pcSaved(nextStamp(null, BASE, course("h5"))));
    expect(takeSaved(store, "desk2:pc", BASE, course("h5"))).not.toBeNull();
  });
  it("a change to the seeded computer underneath starts fresh too", () => {
    store.setItem("desk2:pc", pcSaved(nextStamp(null, "older-base", course("h5"))));
    expect(takeSaved(store, "desk2:pc", BASE, course("h5"))).toBeNull();
  });
  it("nothing saved, or something unreadable, is a fresh start that removes nothing", () => {
    expect(takeSaved(store, "desk2:pc", BASE, course("h5"))).toBeNull();
    store.setItem("desk2:pc", "{not json");
    expect(takeSaved(store, "desk2:pc", BASE, course("h5"))).toBeNull();
    expect(progressNow()).toEqual(PROGRESS);
  });
});

describe("the final task's practice computer (desk2:final)", () => {
  const g = globalThis as { window?: unknown };
  beforeEach(() => {
    g.window = { localStorage: store };
  });
  afterEach(() => {
    delete g.window;
  });
  it("a morning saved against today's content carries on", () => {
    store.setItem(FKEY.pc, pcSaved(nextStamp(null, BASE, finalOffice())));
    expect(savedOfficeIsStale(FINAL_PC, finalSeed(true), finalOffice())).toBe(false);
  });
  it("a morning saved against older content, or before stamps, starts fresh", () => {
    store.setItem(FKEY.pc, pcSaved(nextStamp(null, BASE, { at: FINAL_PC, scopes: { [FINAL_PC]: "older" } })));
    expect(savedOfficeIsStale(FINAL_PC, finalSeed(true), finalOffice())).toBe(true);
    store.setItem(FKEY.pc, pcSaved(undefined));
    expect(savedOfficeIsStale(FINAL_PC, finalSeed(true), finalOffice())).toBe(true);
    /* asking only reads: the best result and the rest are untouched */
    expect(progressNow()).toEqual(PROGRESS);
  });
  it("no morning saved is no reason to start fresh", () => {
    expect(savedOfficeIsStale(FINAL_PC, finalSeed(true), finalOffice())).toBe(false);
  });
});
