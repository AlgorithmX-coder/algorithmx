import { describe, expect, it, vi } from "vitest";
import {
  classifyStatus,
  cleanPos,
  emptyOutbox,
  foldOutbox,
  mergeLast,
  mergePos,
  outboxBody,
  outboxEmpty,
  parseServerPlaces,
  planPlaces,
  sendWithRetry,
  type Places,
} from "./deskSync";

/* Desk Ready's account save: how this browser's copy and the account's
 * become one, and how a save that fails is tried again. */

const ORDER = ["m0", "m1", "m2", "m3", "m4", "m5", "m6", "m7", "m8", "m9", "m10", "m11", "m12", "m13"];
const none: Places = { positions: {}, last: null };

describe("one module's place from both copies", () => {
  it("only this browser has it: kept as it is", () => {
    expect(mergePos({ beat: 4, reached: 6, at: 0 }, null)).toEqual({ beat: 4, reached: 6, at: 0 });
  });
  it("only the account has it: a new computer takes it", () => {
    expect(mergePos(null, { beat: 4, reached: 6, at: 50 })).toEqual({ beat: 4, reached: 6, at: 50 });
  });
  it("neither: nothing", () => {
    expect(mergePos(null, null)).toBeNull();
  });
  it("the furthest beat reached always wins, whichever copy is newer", () => {
    expect(mergePos({ beat: 2, reached: 12, at: 10 }, { beat: 5, reached: 5, at: 99 })?.reached).toBe(12);
    expect(mergePos({ beat: 5, reached: 5, at: 99 }, { beat: 2, reached: 12, at: 10 })?.reached).toBe(12);
  });
  it("conflicting positions with times: the newer beat reopens (going back to an earlier lesson sticks)", () => {
    expect(mergePos({ beat: 3, reached: 12, at: 200 }, { beat: 12, reached: 12, at: 100 })).toEqual({ beat: 3, reached: 12, at: 200 });
    expect(mergePos({ beat: 3, reached: 12, at: 100 }, { beat: 9, reached: 12, at: 200 })).toEqual({ beat: 9, reached: 12, at: 200 });
  });
  it("conflicting positions where one copy has no time (saved before this existed): the furthest beat wins", () => {
    expect(mergePos({ beat: 8, reached: 8, at: 0 }, { beat: 3, reached: 4, at: 500 })).toEqual({ beat: 8, reached: 8, at: 500 });
    expect(mergePos({ beat: 2, reached: 9, at: 0 }, { beat: 6, reached: 6, at: 500 })).toEqual({ beat: 6, reached: 9, at: 500 });
  });
  it("same time: the further beat", () => {
    expect(mergePos({ beat: 3, reached: 3, at: 7 }, { beat: 4, reached: 4, at: 7 })?.beat).toBe(4);
  });
});

describe("the module last in", () => {
  it("newer wins when both have a time", () => {
    expect(mergeLast({ id: "m2", at: 300 }, { id: "m7", at: 100 }, ORDER)).toEqual({ id: "m2", at: 300 });
    expect(mergeLast({ id: "m7", at: 100 }, { id: "m2", at: 300 }, ORDER)).toEqual({ id: "m2", at: 300 });
  });
  it("without a time to compare: the one further through the course", () => {
    expect(mergeLast({ id: "m10", at: 0 }, { id: "m9", at: 300 }, ORDER)).toEqual({ id: "m10", at: 300 });
    expect(mergeLast({ id: "m1", at: 0 }, { id: "m9", at: 300 }, ORDER)).toEqual({ id: "m9", at: 300 });
  });
  it("one side only", () => {
    expect(mergeLast(null, { id: "m3", at: 1 }, ORDER)).toEqual({ id: "m3", at: 1 });
    expect(mergeLast({ id: "m3", at: 0 }, null, ORDER)).toEqual({ id: "m3", at: 0 });
  });
});

describe("a whole sync", () => {
  it("progress only in this browser (an existing tester): kept here and all of it goes up once", () => {
    const local: Places = { positions: { m0: { beat: 0, reached: 18, at: 0 }, m1: { beat: 5, reached: 7, at: 0 } }, last: { id: "m1", at: 0 } };
    const plan = planPlaces(local, none, ORDER);
    expect(plan.here).toEqual(local);
    expect(plan.up).toEqual([
      { mod: "m0", beat: 0, reached: 18, at: 0 },
      { mod: "m1", beat: 5, reached: 7, at: 0 },
    ]);
    expect(plan.upLast).toEqual({ id: "m1", at: 0 });
  });
  it("progress only on the account (a fresh browser): brought down, nothing goes up", () => {
    const server: Places = { positions: { m0: { beat: 0, reached: 18, at: 10 }, m1: { beat: 5, reached: 7, at: 20 } }, last: { id: "m1", at: 20 } };
    const plan = planPlaces(none, server, ORDER);
    expect(plan.here).toEqual(server);
    expect(plan.up).toEqual([]);
    expect(plan.upLast).toBeNull();
  });
  it("both: each module merged, and only what the account lacks goes up", () => {
    const local: Places = { positions: { m0: { beat: 0, reached: 18, at: 0 }, m1: { beat: 3, reached: 3, at: 0 } }, last: { id: "m1", at: 0 } };
    const server: Places = { positions: { m0: { beat: 0, reached: 18, at: 5 }, m1: { beat: 6, reached: 9, at: 30 }, m2: { beat: 1, reached: 1, at: 40 } }, last: { id: "m2", at: 40 } };
    const plan = planPlaces(local, server, ORDER);
    expect(plan.here.positions).toEqual({ m0: { beat: 0, reached: 18, at: 5 }, m1: { beat: 6, reached: 9, at: 30 }, m2: { beat: 1, reached: 1, at: 40 } });
    expect(plan.up).toEqual([]);
    expect(plan.here.last).toEqual({ id: "m2", at: 40 });
    expect(plan.upLast).toBeNull();
  });
  it("this browser got further than the account: the account is brought up to it", () => {
    const local: Places = { positions: { m4: { beat: 10, reached: 10, at: 900 } }, last: { id: "m4", at: 900 } };
    const server: Places = { positions: { m4: { beat: 2, reached: 2, at: 100 } }, last: { id: "m3", at: 100 } };
    const plan = planPlaces(local, server, ORDER);
    expect(plan.up).toEqual([{ mod: "m4", beat: 10, reached: 10, at: 900 }]);
    expect(plan.upLast).toEqual({ id: "m4", at: 900 });
  });
  it("ignores anything that is not a rebuilt module", () => {
    const local: Places = { positions: { m99: { beat: 1, reached: 1, at: 0 } }, last: null };
    expect(planPlaces(local, none, ORDER).here.positions).toEqual({});
  });
});

describe("reading what the account sends", () => {
  it("keeps good places and drops bad ones", () => {
    expect(
      parseServerPlaces({
        positions: { m1: { beat: 2, reached: 4, at: 9 }, m2: { beat: -1, reached: 0 }, m3: { beat: "2", reached: 2 }, x: { beat: 1, reached: 1 } },
        last: { id: "m1", at: 9 },
      }),
    ).toEqual({ positions: { m1: { beat: 2, reached: 4, at: 9 } }, last: { id: "m1", at: 9 } });
  });
  it("no places in the answer (the account could not read them): null, so this browser's copy stands", () => {
    expect(parseServerPlaces({ done: [], signedIn: true })).toBeNull();
    expect(parseServerPlaces(null)).toBeNull();
  });
  it("a place with no time reads as time 0", () => {
    expect(cleanPos({ beat: 1, reached: 2 })).toEqual({ beat: 1, reached: 2, at: 0 });
  });
});

describe("the outbox", () => {
  it("folds a failed batch back in front of newer saves without losing either", () => {
    const failed = { ids: ["m1done"], positions: { m1: { beat: 18, reached: 18, at: 10 } }, last: { id: "m1", at: 10 } };
    const newer = { ids: ["m2t1"], positions: { m1: { beat: 2, reached: 2, at: 20 }, m2: { beat: 1, reached: 1, at: 30 } }, last: { id: "m2", at: 30 } };
    expect(foldOutbox(failed, newer)).toEqual({
      ids: ["m1done", "m2t1"],
      positions: { m1: { beat: 2, reached: 18, at: 20 }, m2: { beat: 1, reached: 1, at: 30 } },
      last: { id: "m2", at: 30 },
    });
  });
  it("sends only what it holds", () => {
    expect(outboxEmpty(emptyOutbox())).toBe(true);
    expect(outboxBody({ ids: [], positions: { m3: { beat: 1, reached: 2, at: 3 } }, last: null })).toEqual({ positions: [{ mod: "m3", beat: 1, reached: 2, at: 3 }] });
  });
});

describe("sending with retries", () => {
  const sleep = vi.fn(async () => {});

  it("which answers are worth another try", () => {
    expect(classifyStatus(200)).toBe("ok");
    expect(classifyStatus(503)).toBe("retry");
    expect(classifyStatus(500)).toBe("retry");
    expect(classifyStatus(429)).toBe("retry");
    expect(classifyStatus(408)).toBe("retry");
    expect(classifyStatus(401)).toBe("drop");
    expect(classifyStatus(400)).toBe("drop");
  });
  it("tries again after a server error and a dropped connection, then succeeds", async () => {
    const answers = ["retry", "throw", "ok"] as const;
    let n = 0;
    const send = vi.fn(async () => {
      const a = answers[n++];
      if (a === "throw") throw new TypeError("Failed to fetch");
      return a;
    });
    expect(await sendWithRetry(send, { sleep })).toBe("ok");
    expect(send).toHaveBeenCalledTimes(3);
  });
  it("waits longer each time", async () => {
    const waits: number[] = [];
    await sendWithRetry(async () => "retry", { attempts: 4, sleep: async (ms) => void waits.push(ms) });
    expect(waits).toEqual([1000, 2000, 4000]);
  });
  it("gives up after the last try and says so (never reports a save that did not happen)", async () => {
    const send = vi.fn(async () => "retry" as const);
    expect(await sendWithRetry(send, { attempts: 3, sleep })).toBe("retry");
    expect(send).toHaveBeenCalledTimes(3);
  });
  it("does not try again when the answer will not change (signed out)", async () => {
    const send = vi.fn(async () => "drop" as const);
    expect(await sendWithRetry(send, { sleep })).toBe("drop");
    expect(send).toHaveBeenCalledTimes(1);
  });
  it("stops between tries when the course is started again", async () => {
    let stopped = false;
    const send = vi.fn(async () => {
      stopped = true;
      return "retry" as const;
    });
    expect(await sendWithRetry(send, { sleep, stop: () => stopped })).toBe("drop");
    expect(send).toHaveBeenCalledTimes(1);
  });
});
