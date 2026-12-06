import { describe, expect, it } from "vitest";
import { mergeDone } from "./progress";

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
