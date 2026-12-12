import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearDone, mergeDone, newestReset, parseDone, planSync } from "./progress";

/* The decision behind keeping Desk Ready on the learner's account: which
 * finished ids come down and which go up. */

describe("syncing finished lessons and jobs", () => {
  it("keeps everything finished anywhere, and sends up only what the account lacks", () => {
    expect(mergeDone(["m0t1", "m2t1"], ["m2t1", "m5j1"])).toEqual({ here: ["m0t1", "m2t1", "m5j1"], up: ["m0t1"] });
  });
  it("does nothing when they already agree", () => {
    expect(mergeDone(["m1t1"], ["m1t1"])).toEqual({ here: ["m1t1"], up: [] });
  });
  it("brings a new computer up to date", () => {
    expect(mergeDone([], ["m1t1", "m1t2"])).toEqual({ here: ["m1t1", "m1t2"], up: [] });
  });
});

/* "Start the whole course again" leaves a "reset:<time>" marker on the
 * account. A browser that has not seen it yet is out of date. */
const OLD = "reset:2026-12-01T09:00:00.000Z";
const NEW = "reset:2026-12-06T10:30:00.000Z";

describe("syncing after starting again", () => {
  it("no marker on the account: merges as ever", () => {
    expect(planSync(["m0t1"], ["m2t1"], null)).toEqual({ stale: false, marker: null, here: ["m0t1", "m2t1"], up: ["m0t1"] });
  });
  it("the marker this browser already knows: merges as ever, marker kept out of the lists", () => {
    expect(planSync(["m0t1"], [NEW, "m2t1"], NEW)).toEqual({ stale: false, marker: NEW, here: ["m0t1", "m2t1"], up: ["m0t1"] });
  });
  it("a newer marker on the account: this browser's list goes and nothing is sent up", () => {
    const plan = planSync(["m0t1", "m2t1", "finalj1"], [NEW, "m3t1"], OLD);
    expect(plan).toEqual({ stale: true, marker: NEW, here: ["m3t1"], up: [] });
  });
  it("a browser that never saw any marker meets one: also out of date", () => {
    expect(planSync(["m0t1", "finalj1"], [NEW], null)).toEqual({ stale: true, marker: NEW, here: [], up: [] });
  });
  it("never sends a marker up, even one stuck in an old local list", () => {
    const plan = planSync(["m0t1", OLD], ["m2t1"], null);
    expect(plan.up).toEqual(["m0t1"]);
    expect(plan.here).not.toContain(OLD);
  });
  it("picks the newest of several markers", () => {
    expect(newestReset(["m1t1", OLD, NEW])).toBe(NEW);
    expect(newestReset(["m1t1"])).toBeNull();
  });
  it("a marker is never a finished lesson to the rest of the app", () => {
    expect(parseDone(JSON.stringify(["m1t1", NEW]))).toEqual(["m1t1"]);
  });
});

/* clearDone: the account forgets first; this browser only follows once it has. */
describe("clearDone", () => {
  let store: Map<string, string>;
  beforeEach(() => {
    store = new Map([
      ["desk:done", JSON.stringify(["m0t1", "finalj1"])],
      ["desk:reset", OLD],
    ]);
    const localStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
      key: (i: number) => [...store.keys()][i] ?? null,
      get length() {
        return store.size;
      },
    };
    vi.stubGlobal("window", { localStorage, dispatchEvent: () => true });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });
  const answer = (status: number, body: unknown) => vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(body), { status })));

  it("signed in: asks the account with DELETE, then clears here and keeps the new marker", async () => {
    answer(200, { ok: true, reset: NEW });
    expect(await clearDone()).toBe(true);
    expect(vi.mocked(fetch).mock.calls[0][1]).toMatchObject({ method: "DELETE" });
    expect(store.get("desk:done")).toBe("[]");
    expect(store.get("desk:reset")).toBe(NEW);
  });
  it("the account fails: nothing here changes", async () => {
    answer(503, { ok: false });
    expect(await clearDone()).toBe(false);
    expect(store.get("desk:done")).toBe(JSON.stringify(["m0t1", "finalj1"]));
    expect(store.get("desk:reset")).toBe(OLD);
  });
  it("offline: nothing here changes", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("Failed to fetch"))));
    expect(await clearDone()).toBe(false);
    expect(store.get("desk:done")).toBe(JSON.stringify(["m0t1", "finalj1"]));
  });
  it("not signed in: this browser is cleared on its own", async () => {
    answer(401, { ok: false });
    expect(await clearDone()).toBe(true);
    expect(store.get("desk:done")).toBe("[]");
    expect(store.get("desk:reset")).toBe(OLD);
  });
});

/* Starting again must not let the course home see a finished module with
 * its "m5done" gone, or it would send the module back up to the account. */
describe("clearDone and the places", () => {
  let store: Map<string, string>;
  let seenAtEvent: string[] | null;
  beforeEach(() => {
    seenAtEvent = null;
    store = new Map([
      ["desk:done", JSON.stringify(["m0done"])],
      ["desk2:m0:reached", "20"],
      ["desk2:m0:beat", "0"],
    ]);
    const localStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
      key: (i: number) => [...store.keys()][i] ?? null,
      get length() {
        return store.size;
      },
    };
    vi.stubGlobal("window", {
      localStorage,
      dispatchEvent: () => {
        seenAtEvent ??= [...store.keys()].filter((k) => k.startsWith("desk2:"));
        return true;
      },
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("clears the places before the finished list changes", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ ok: true, reset: NEW }), { status: 200 })));
    expect(await clearDone()).toBe(true);
    expect(seenAtEvent).toEqual([]);
    expect(store.has("desk2:m0:reached")).toBe(false);
  });
  it("the account fails: the places stay", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ ok: false }), { status: 503 })));
    expect(await clearDone()).toBe(false);
    expect(store.get("desk2:m0:reached")).toBe("20");
  });
});
