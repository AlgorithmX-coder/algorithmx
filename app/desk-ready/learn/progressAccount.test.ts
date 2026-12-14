import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/* The client side of Desk Ready's account save (progress.ts), end to end
 * against a fake browser and a fake /api/desk/progress: the account's
 * progress comes down and merges, progress only in this browser goes up
 * once, every move is written through, a failed read hides nothing, and a
 * failed write is tried again. Each test loads a fresh copy of the module,
 * since it syncs once per page load. */

type Call = { method: string; body: unknown; keepalive?: boolean };

let store: Map<string, string>;
let calls: Call[];
let getAnswer: () => Response | Promise<Response>;
let postAnswers: number[];

function fakeBrowser() {
  const localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
    key: (i: number) => [...store.keys()][i] ?? null,
    get length() {
      return store.size;
    },
  };
  vi.stubGlobal("window", { localStorage, dispatchEvent: () => true, addEventListener: () => {}, removeEventListener: () => {} });
  vi.stubGlobal("document", { addEventListener: () => {}, visibilityState: "visible" });
  vi.stubGlobal(
    "fetch",
    vi.fn(async (_url: string, init?: RequestInit) => {
      const method = init?.method ?? "GET";
      calls.push({ method, body: init?.body ? JSON.parse(String(init.body)) : undefined, keepalive: init?.keepalive });
      if (method === "GET") return getAnswer();
      const status = postAnswers.length ? postAnswers.shift()! : 200;
      return new Response(JSON.stringify({ ok: status === 200 }), { status });
    }),
  );
}

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const posts = () => calls.filter((c) => c.method === "POST").map((c) => c.body as { ids?: string[]; positions?: { mod: string; beat: number; reached: number }[]; last?: { id: string } });

async function load() {
  vi.resetModules();
  return import("./progress");
}

describe("Desk Ready progress on the account", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    store = new Map();
    calls = [];
    postAnswers = [];
    getAnswer = () => json({ signedIn: true, done: [], positions: {}, last: null });
    fakeBrowser();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("a fresh browser: the account's finished module and place come down, and nothing goes back up", async () => {
    getAnswer = () =>
      json({ signedIn: true, done: ["m0done"], positions: { m0: { beat: 0, reached: 18, at: 100 }, m1: { beat: 5, reached: 5, at: 200 } }, last: { id: "m1", at: 200 } });
    const p = await load();
    await p.whenSynced();
    await vi.runAllTimersAsync();
    expect(JSON.parse(store.get("desk:done")!)).toEqual(["m0done"]);
    expect(store.get("desk2:m1:beat")).toBe("5");
    expect(store.get("desk2:m0:reached")).toBe("18");
    expect(store.get("desk2:last")).toBe("m1");
    expect(posts()).toEqual([]);
  });

  it("progress only in this browser (from before the account kept it) goes up once", async () => {
    store.set("desk:done", JSON.stringify(["m0done"]));
    store.set("desk2:m0:beat", "0");
    store.set("desk2:m0:reached", "18");
    store.set("desk2:m1:beat", "4");
    store.set("desk2:m1:reached", "6");
    store.set("desk2:last", "m1");
    const p = await load();
    await p.whenSynced();
    await vi.runAllTimersAsync();
    const sent = posts();
    expect(sent).toHaveLength(1);
    expect(sent[0].ids).toEqual(["m0done"]);
    expect(sent[0].positions?.map(({ mod, beat, reached }) => ({ mod, beat, reached }))).toEqual([
      { mod: "m0", beat: 0, reached: 18 },
      { mod: "m1", beat: 4, reached: 6 },
    ]);
    expect(sent[0].last?.id).toBe("m1");
    /* this browser keeps its own copy */
    expect(store.get("desk2:m1:beat")).toBe("4");
  });

  it("every move is saved here and written through to the account", async () => {
    const p = await load();
    await p.whenSynced();
    await vi.runAllTimersAsync();
    p.savePlace("m2", 3, 3);
    p.savePlace("m2", 4, 4);
    p.saveLast("m2");
    expect(store.get("desk2:m2:beat")).toBe("4");
    expect(store.get("desk2:m2:reached")).toBe("4");
    await vi.runAllTimersAsync();
    const sent = posts();
    /* a burst of moves goes as one save, carrying the newest place */
    expect(sent).toHaveLength(1);
    expect(sent[0].positions).toEqual([{ mod: "m2", beat: 4, reached: 4, at: expect.any(Number) }]);
    expect(sent[0].last?.id).toBe("m2");
  });

  it("going back to an earlier beat never lowers the furthest reached", async () => {
    const p = await load();
    await p.whenSynced();
    p.savePlace("m3", 9, 9);
    p.savePlace("m3", 2, 2);
    expect(store.get("desk2:m3:beat")).toBe("2");
    expect(store.get("desk2:m3:reached")).toBe("9");
    await vi.runAllTimersAsync();
    expect(posts().at(-1)?.positions).toEqual([{ mod: "m3", beat: 2, reached: 9, at: expect.any(Number) }]);
  });

  it("a failed write is tried again until the account takes it", async () => {
    const p = await load();
    await p.whenSynced();
    await vi.runAllTimersAsync();
    postAnswers = [503, 503];
    p.markDone("m4done");
    await vi.runAllTimersAsync();
    const sent = posts();
    expect(sent).toHaveLength(3);
    expect(sent.every((b) => b.ids?.includes("m4done"))).toBe(true);
  });

  it("a write that keeps failing is kept and sent again later", async () => {
    const p = await load();
    await p.whenSynced();
    await vi.runAllTimersAsync();
    postAnswers = [503, 503, 503, 503];
    p.savePlace("m5", 7, 7);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(posts()).toHaveLength(4);
    await vi.advanceTimersByTimeAsync(30_000);
    expect(posts()).toHaveLength(5);
    expect(posts()[4].positions?.[0]).toMatchObject({ mod: "m5", beat: 7 });
  });

  it("a failed read neither wipes nor hides this browser's progress, and sends nothing", async () => {
    store.set("desk2:m1:beat", "4");
    store.set("desk2:m1:reached", "6");
    store.set("desk:done", JSON.stringify(["m0done"]));
    getAnswer = () => json({ error: "down" }, 503);
    const p = await load();
    const synced = p.whenSynced(60_000);
    await vi.runAllTimersAsync();
    await synced;
    expect(store.get("desk2:m1:beat")).toBe("4");
    expect(store.get("desk2:m1:reached")).toBe("6");
    expect(JSON.parse(store.get("desk:done")!)).toEqual(["m0done"]);
    expect(posts()).toEqual([]);
    /* three tries at reading */
    expect(calls.filter((c) => c.method === "GET")).toHaveLength(3);
  });

  it("the account answers without places (it could not read them): this browser's places stand", async () => {
    store.set("desk2:m1:beat", "4");
    store.set("desk2:m1:reached", "6");
    getAnswer = () => json({ signedIn: true, done: [] });
    const p = await load();
    await p.whenSynced();
    await vi.runAllTimersAsync();
    expect(store.get("desk2:m1:beat")).toBe("4");
  });

  it("signed out: nothing is ever sent, this browser keeps its copy", async () => {
    getAnswer = () => json({ signedIn: false, done: [], positions: {}, last: null });
    const p = await load();
    await p.whenSynced();
    p.savePlace("m1", 2, 2);
    p.markDone("m1done");
    await vi.runAllTimersAsync();
    expect(posts()).toEqual([]);
    expect(store.get("desk2:m1:beat")).toBe("2");
  });

  it("the account was started again on another device: this browser's copy goes and nothing is sent up", async () => {
    store.set("desk:reset", "reset:2026-12-01T09:00:00.000Z");
    store.set("desk2:m1:beat", "4");
    store.set("desk2:m1:reached", "6");
    getAnswer = () => json({ signedIn: true, done: ["reset:2026-12-06T10:30:00.000Z"], positions: {}, last: null });
    const p = await load();
    await p.whenSynced();
    await vi.runAllTimersAsync();
    expect(store.has("desk2:m1:beat")).toBe(false);
    expect(posts()).toEqual([]);
  });
});
