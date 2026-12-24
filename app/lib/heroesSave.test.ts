import { describe, expect, it } from "vitest";
import {
  carryOnScreenNumber,
  classifyStatus,
  createSaveQueue,
  hasResumablePlace,
  isFinishedStep,
  mergeSaves,
  parseSaveBody,
  type HeroesSave,
  type SaveState,
  type SendResult,
} from "./heroesSave";

const save = (over: Partial<HeroesSave> = {}): HeroesSave => ({
  week: 1,
  screen: 0,
  stars: 0,
  xp: 0,
  completed: false,
  ...over,
});

/** Lets every pending promise callback run. */
const settle = async () => {
  for (let i = 0; i < 20; i++) await Promise.resolve();
};

describe("hasResumablePlace", () => {
  it("is false at screen 0: leaving during the opening film leaves nothing to carry on from", () => {
    expect(hasResumablePlace({ screen: 0, completed: false })).toBe(false);
  });
  it("is true once a screen past the first is finished", () => {
    expect(hasResumablePlace({ screen: 2, completed: false })).toBe(true);
  });
  it("is false for a finished week", () => {
    expect(hasResumablePlace({ screen: 24, completed: true })).toBe(false);
  });
});

describe("carryOnScreenNumber", () => {
  it("counts from 1 and lands on the screen after the last one finished", () => {
    // Finished index 1 (the second screen); Carry on opens index 2, the third.
    expect(carryOnScreenNumber(1)).toBe(3);
  });
});

describe("mergeSaves", () => {
  it("keeps the highest of every value and never un-finishes a week", () => {
    expect(
      mergeSaves(save({ screen: 5, stars: 1, xp: 90, completed: true }), save({ screen: 3, stars: 3, xp: 40 })),
    ).toEqual(save({ screen: 5, stars: 3, xp: 90, completed: true }));
  });
  it("passes either side through when the other is empty", () => {
    expect(mergeSaves(null, save({ screen: 2 }))).toEqual(save({ screen: 2 }));
    expect(mergeSaves(save({ screen: 2 }), null)).toEqual(save({ screen: 2 }));
    expect(mergeSaves(null, null)).toBeNull();
  });
});

describe("classifyStatus", () => {
  it("retries server trouble and drops refusals that will not change", () => {
    expect(classifyStatus(200)).toBe("ok");
    expect(classifyStatus(500)).toBe("retry");
    expect(classifyStatus(503)).toBe("retry");
    expect(classifyStatus(429)).toBe("retry");
    expect(classifyStatus(408)).toBe("retry");
    expect(classifyStatus(401)).toBe("drop");
    expect(classifyStatus(404)).toBe("drop");
    expect(classifyStatus(400)).toBe("drop");
  });
});

describe("isFinishedStep", () => {
  const save = (o: Partial<HeroesSave>): HeroesSave => ({ week: 1, screen: 0, stars: 0, xp: 0, completed: false, ...o });
  it("is false for the opening call, every value zero", () => {
    expect(isFinishedStep(save({}))).toBe(false);
  });
  it("is true for a finished screen (the first screen carries stars), a boss or the week", () => {
    expect(isFinishedStep(save({ stars: 3 }))).toBe(true);
    expect(isFinishedStep(save({ screen: 4 }))).toBe(true);
    expect(isFinishedStep(save({ xp: 20 }))).toBe(true);
    expect(isFinishedStep(save({ completed: true }))).toBe(true);
  });
});

describe("parseSaveBody", () => {
  it("needs a whole week number in range", () => {
    expect(parseSaveBody(null)).toBeNull();
    expect(parseSaveBody({})).toBeNull();
    expect(parseSaveBody({ week: 1.5 })).toBeNull();
    expect(parseSaveBody({ week: 0 })).toBeNull();
    expect(parseSaveBody({ week: "1" })).toBeNull();
  });
  it("clamps every number and only takes a real true for completed", () => {
    expect(parseSaveBody({ week: 3, screen: 999, stars: 9, xp: -5, completed: "yes" })).toEqual({
      week: 3,
      screen: 200,
      stars: 3,
      xp: 0,
      completed: false,
    });
  });
});

describe("createSaveQueue", () => {
  function harness(results: SendResult[]) {
    const sent: HeroesSave[] = [];
    const states: SaveState[] = [];
    const sleeps: number[] = [];
    const queue = createSaveQueue({
      send: async (s) => {
        sent.push(s);
        return results.shift() ?? "ok";
      },
      onState: (st) => states.push(st),
      sleep: async (ms) => {
        sleeps.push(ms);
      },
    });
    return { queue, sent, states, sleeps };
  }

  it("sends a save and reports it saved", async () => {
    const h = harness(["ok"]);
    h.queue.push(save({ screen: 1 }));
    await settle();
    expect(h.sent).toEqual([save({ screen: 1 })]);
    expect(h.states.at(-1)).toBe("saved");
  });

  it("retries a failed save with short waits and gets it through", async () => {
    const h = harness(["retry", "retry", "ok"]);
    h.queue.push(save({ screen: 2 }));
    await settle();
    expect(h.sent).toHaveLength(3);
    expect(h.sleeps).toEqual([1000, 3000]);
    expect(h.states).not.toContain("unsaved");
    expect(h.states.at(-1)).toBe("saved");
  });

  it("keeps the save when every try fails, says unsaved, and sends it with the next screen", async () => {
    const h = harness(["retry", "retry", "retry", "ok"]);
    h.queue.push(save({ screen: 2, xp: 50 }));
    await settle();
    expect(h.states.at(-1)).toBe("unsaved");
    expect(h.queue.unconfirmed()).toEqual(save({ screen: 2, xp: 50 }));

    // The next screen's save carries the waiting one with it.
    h.queue.push(save({ screen: 3, xp: 40 }));
    await settle();
    expect(h.sent.at(-1)).toEqual(save({ screen: 3, xp: 50 }));
    expect(h.states.at(-1)).toBe("saved");
    expect(h.queue.unconfirmed()).toBeNull();
  });

  it("tries again on retry() after running out", async () => {
    const h = harness(["retry", "retry", "retry", "ok"]);
    h.queue.push(save({ screen: 4 }));
    await settle();
    expect(h.states.at(-1)).toBe("unsaved");
    h.queue.retry();
    await settle();
    expect(h.sent).toHaveLength(4);
    expect(h.sent.at(-1)).toEqual(save({ screen: 4 }));
    expect(h.states.at(-1)).toBe("saved");
  });

  it("drops a save the server refuses outright, without saying unsaved", async () => {
    const h = harness(["drop"]);
    h.queue.push(save({ screen: 1 }));
    await settle();
    expect(h.sent).toHaveLength(1);
    expect(h.states).not.toContain("unsaved");
    expect(h.queue.unconfirmed()).toBeNull();
  });

  it("only ever has one save in flight and folds the rest into the newest", async () => {
    const releases: (() => void)[] = [];
    const sent: HeroesSave[] = [];
    const queue = createSaveQueue({
      send: (s) => {
        sent.push(s);
        return new Promise<SendResult>((r) => releases.push(() => r("ok")));
      },
      onState: () => {},
      sleep: async () => {},
    });
    queue.push(save({ screen: 1 }));
    queue.push(save({ screen: 2 }));
    queue.push(save({ screen: 3, completed: true }));
    await settle();
    expect(sent).toHaveLength(1);
    expect(queue.unconfirmed()).toEqual(save({ screen: 3, completed: true }));
    releases.shift()?.();
    await settle();
    expect(sent).toEqual([save({ screen: 1 }), save({ screen: 3, completed: true })]);
    releases.shift()?.();
    await settle();
    expect(queue.unconfirmed()).toBeNull();
  });

  it("forgets everything waiting on clear() (Start this week again)", async () => {
    const h = harness(["retry", "retry", "retry"]);
    h.queue.push(save({ screen: 6 }));
    await settle();
    expect(h.states.at(-1)).toBe("unsaved");
    h.queue.clear();
    expect(h.states.at(-1)).toBe("idle");
    expect(h.queue.unconfirmed()).toBeNull();
    h.queue.retry();
    await settle();
    expect(h.sent).toHaveLength(3);
  });
});
