import { describe, expect, it } from "vitest";
import { difmEnd, showNext } from "./difm";

describe("Do it for me finishing", () => {
  it("says Done for you when it ends on the step it began on and the check passes", () => {
    expect(difmEnd(2, 2, "pass")).toBe("did");
  });
  it("nudges when it ends on the same step and the check does not pass", () => {
    expect(difmEnd(2, 2, "pending")).toBe("nudge");
    expect(difmEnd(2, 2, "fail")).toBe("nudge");
  });
  it("says nothing once the learner has moved to another step", () => {
    expect(difmEnd(2, 3, "pass")).toBe("skip");
    expect(difmEnd(2, 3, "fail")).toBe("skip");
    expect(difmEnd(2, 0, "pass")).toBe("skip");
  });
});

describe("Next step button", () => {
  it("waits until Do it for me has finished", () => {
    expect(showNext(true, true, 0, 3)).toBe(false);
    expect(showNext(true, false, 0, 3)).toBe(true);
  });
  it("shows only once the step is done and there is a next step", () => {
    expect(showNext(false, false, 0, 3)).toBe(false);
    expect(showNext(true, false, 2, 3)).toBe(false);
  });
});
