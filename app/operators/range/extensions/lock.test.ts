import { describe, expect, it } from "vitest";
import { extensionOpen, extensionState, latestReadyExtension } from "./lock";

/* An extension opens once its module is cleared, is ticked once done, and is
 * offered on the "Start here" card only while it is open and not done. */

const built = [1, 3, 5];

describe("extensionState", () => {
  it("has no clip for a module without an extension", () => {
    expect(extensionState(2, built, new Set([2]), new Set())).toBe("none");
  });
  it("opens after the module is cleared", () => {
    expect(extensionState(1, built, new Set(), new Set())).toBe("after");
    expect(extensionState(1, built, new Set([1]), new Set())).toBe("ready");
  });
  it("is ticked once done", () => {
    expect(extensionState(1, built, new Set([1]), new Set([1]))).toBe("done");
  });
});

describe("latestReadyExtension", () => {
  it("offers the newest open extension that is not done", () => {
    expect(latestReadyExtension(built, new Set([1, 2, 3]), new Set())).toBe(3);
    expect(latestReadyExtension(built, new Set([1, 2, 3]), new Set([3]))).toBe(1);
  });
  it("offers nothing before any module with an extension is cleared, or once all are done", () => {
    expect(latestReadyExtension(built, new Set([2]), new Set())).toBeNull();
    expect(latestReadyExtension(built, new Set([1, 3, 5]), new Set([1, 3, 5]))).toBeNull();
  });
});

describe("extensionOpen", () => {
  it("lets a learner in only once the module is cleared, and only to a built extension", () => {
    expect(extensionOpen(1, built, new Set())).toBe(false);
    expect(extensionOpen(1, built, new Set([1]))).toBe(true);
    expect(extensionOpen(2, built, new Set([2]))).toBe(false);
  });
});
