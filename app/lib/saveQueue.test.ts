import { describe, expect, it } from "vitest";
import { classifyStatus, createSaveQueue } from "./saveQueue";

describe("shared save queue", () => {
  it("keeps the body unconfirmed until a send succeeds", async () => {
    let fails = 1;
    const sent: number[] = [];
    const q = createSaveQueue<number>({
      send: async (n) => {
        sent.push(n);
        return fails-- <= 0;
      },
      wait: () => Promise.resolve(),
    });
    q.push(1);
    expect(q.peek()).toBe(1);
    await q.idle();
    expect(sent).toEqual([1, 1]);
    expect(q.peek()).toBeNull();
    expect(q.status()).toBe("ok");
  });

  it("drop ends a pause between tries at once and forgets the body", async () => {
    let sends = 0;
    const q = createSaveQueue<number>({
      send: async () => {
        sends += 1;
        return false;
      },
      delays: [60_000],
      wait: (ms) => new Promise((r) => setTimeout(r, ms)),
    });
    q.push(1);
    await new Promise((r) => setTimeout(r, 0));
    q.drop();
    await q.idle(); // would hang for a minute if the pause were not ended
    expect(sends).toBe(1);
    expect(q.pending()).toBe(false);
  });

  it("classifies answers: try again on server errors, not on refusals", () => {
    expect(classifyStatus(200)).toBe("ok");
    expect(classifyStatus(500)).toBe("retry");
    expect(classifyStatus(429)).toBe("retry");
    expect(classifyStatus(401)).toBe("drop");
    expect(classifyStatus(400)).toBe("drop");
  });
});
