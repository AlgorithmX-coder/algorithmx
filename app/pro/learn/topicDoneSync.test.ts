import { describe, expect, it, vi } from "vitest";
import { createTopicDoneSync, mergeBatches, PENDING_KEY, readPending, type PostDone } from "./topicDoneSync";

/* Cyber Pro's finished topics must reach the account even when a request
 * fails: kept in the browser until the server confirms, retried, never
 * marked sent early, and harmless to repeat. */

function memStore() {
  const m = new Map<string, string>();
  return {
    m,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  };
}

/** A fake /api/pro/progress: a set of recorded topics, idempotent like the real one. */
function fakeServer(account = "acct-a") {
  const recorded = new Set<string>();
  const calls: { moduleId: string; topicIds: string[]; keepalive: boolean }[] = [];
  let failNext = 0;
  let mode: "ok" | "offline" | "500" | "401" = "ok";
  const post: PostDone = async (moduleId, topicIds, opts) => {
    calls.push({ moduleId, topicIds, keepalive: !!opts?.keepalive });
    if (failNext > 0) {
      failNext -= 1;
      return { status: 500, account };
    }
    if (mode === "offline") throw new TypeError("Failed to fetch");
    if (mode === "500") return { status: 500, account };
    if (mode === "401") return { status: 401 };
    for (const t of topicIds) recorded.add(t);
    return { status: 200, account };
  };
  return {
    post,
    recorded,
    calls,
    failTimes: (n: number) => void (failNext = n),
    setMode: (m: typeof mode) => void (mode = m),
  };
}

const noWait = () => Promise.resolve();

describe("Pro topic-done sync", () => {
  it("does not mark a topic sent until the server confirms; a failed POST is retried and recorded once", async () => {
    const store = memStore();
    const server = fakeServer();
    const sync = createTopicDoneSync({ store, post: server.post, wait: noWait, delays: [10, 10, 10] });
    sync.setAccount("acct-a");
    server.failTimes(2);
    sync.markDone("module-04", "m4t1");
    // Waiting in the browser queue straight away, before any answer.
    expect(readPending(store, Date.now()).map((e) => e.t)).toEqual(["m4t1"]);
    await sync.idle();
    expect(server.calls.length).toBe(3);
    expect([...server.recorded]).toEqual(["m4t1"]);
    expect(store.m.has(PENDING_KEY)).toBe(false);
    expect(sync.pending()).toEqual([]);
    expect(sync.status()).toBe("ok");
  });

  it("keeps a topic waiting when every try fails, and sends it once the browser is back", async () => {
    const store = memStore();
    const server = fakeServer();
    const sync = createTopicDoneSync({ store, post: server.post, wait: noWait, delays: [10, 10] });
    sync.setAccount("acct-a");
    server.setMode("offline");
    sync.markDone("module-04", "m4t2");
    await sync.idle();
    expect(sync.status()).toBe("failing");
    expect(server.recorded.size).toBe(0);
    expect(sync.pending("module-04")).toEqual(["m4t2"]);
    server.setMode("ok");
    sync.retry();
    await sync.idle();
    expect([...server.recorded]).toEqual(["m4t2"]);
    expect(sync.pending()).toEqual([]);
  });

  it("survives a reload: a new page sends what the last one could not, for the same account", async () => {
    const store = memStore();
    const down = fakeServer();
    down.setMode("500");
    const first = createTopicDoneSync({ store, post: down.post, wait: noWait, delays: [] });
    first.setAccount("acct-a");
    first.markDone("module-05", "m5t3");
    await first.idle();
    expect(down.recorded.size).toBe(0);

    const up = fakeServer();
    const second = createTopicDoneSync({ store, post: up.post, wait: noWait, delays: [] });
    expect(second.pending()).toEqual([]); // account not known yet: nothing is claimed
    second.setAccount("acct-a");
    await second.idle();
    expect([...up.recorded]).toEqual(["m5t3"]);
    expect(store.m.has(PENDING_KEY)).toBe(false);
  });

  it("never sends another account's waiting topics on a shared computer", async () => {
    const store = memStore();
    const down = fakeServer("acct-a");
    down.setMode("500");
    const a = createTopicDoneSync({ store, post: down.post, wait: noWait, delays: [] });
    a.setAccount("acct-a");
    a.markDone("module-06", "m6t1");
    await a.idle();

    const serverB = fakeServer("acct-b");
    const b = createTopicDoneSync({ store, post: serverB.post, wait: noWait, delays: [] });
    b.setAccount("acct-b");
    await b.idle();
    expect(serverB.calls).toEqual([]);
    expect(b.pending()).toEqual([]);
    expect(readPending(store, Date.now()).map((e) => [e.a, e.t])).toEqual([["acct-a", "m6t1"]]);
  });

  it("stamps a topic finished before the account was known with the account the server names", async () => {
    const store = memStore();
    const server = fakeServer("acct-a");
    server.setMode("500");
    const sync = createTopicDoneSync({ store, post: server.post, wait: noWait, delays: [] });
    sync.markDone("module-07", "m7t1");
    await sync.idle();
    expect(readPending(store, Date.now())).toMatchObject([{ t: "m7t1", a: "acct-a" }]);
    expect(sync.pending()).toEqual(["m7t1"]);
  });

  it("a duplicate is harmless: marking the same topic twice records it once and sends nothing new once confirmed", async () => {
    const store = memStore();
    const server = fakeServer();
    const sync = createTopicDoneSync({ store, post: server.post, wait: noWait, delays: [] });
    sync.setAccount("acct-a");
    sync.markDone("module-04", "m4t1");
    sync.markDone("module-04", "m4t1");
    await sync.idle();
    const sent = server.calls.length;
    sync.markDone("module-04", "m4t1");
    await sync.idle();
    expect(server.calls.length).toBe(sent);
    expect([...server.recorded]).toEqual(["m4t1"]);
    expect(readPending(store, Date.now())).toEqual([]);
  });

  it("signed out: stops trying for now but keeps the topic for the next visit", async () => {
    const store = memStore();
    const server = fakeServer();
    server.setMode("401");
    const sync = createTopicDoneSync({ store, post: server.post, wait: noWait, delays: [10, 10] });
    sync.setAccount("acct-a");
    sync.markDone("module-04", "m4t4");
    await sync.idle();
    expect(server.calls.length).toBe(1);
    expect(sync.pending()).toEqual(["m4t4"]);
  });

  it("sends what is waiting with keepalive as the page closes", async () => {
    const store = memStore();
    const server = fakeServer();
    server.setMode("offline");
    const sync = createTopicDoneSync({ store, post: server.post, wait: noWait, delays: [] });
    sync.setAccount("acct-a");
    sync.markDone("module-04", "m4t5");
    await sync.idle();
    server.setMode("ok");
    sync.flushOnHide();
    await vi.waitFor(() => expect(server.recorded.has("m4t5")).toBe(true));
    expect(server.calls.at(-1)).toMatchObject({ moduleId: "module-04", topicIds: ["m4t5"], keepalive: true });
  });

  it("ignores a malformed or stale browser queue", () => {
    const store = memStore();
    store.setItem(PENDING_KEY, "not json");
    expect(readPending(store, 0)).toEqual([]);
    store.setItem(PENDING_KEY, JSON.stringify([{ m: "module-04", t: "m4t1", a: "x", at: 0 }, { m: "../x", t: "m4t1", a: null, at: 5 }, 7]));
    expect(readPending(store, 1000)).toEqual([{ m: "module-04", t: "m4t1", a: "x", at: 0 }]);
    expect(readPending(store, 1000 * 60 * 60 * 24 * 365)).toEqual([]);
  });

  it("merges batches without repeats", () => {
    expect(mergeBatches({ a: ["1", "2"] }, { a: ["2", "3"], b: ["9"] })).toEqual({ a: ["1", "2", "3"], b: ["9"] });
  });
});
