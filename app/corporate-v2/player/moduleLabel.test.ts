import { describe, expect, it } from "vitest";
import { libraryModuleLabel } from "./moduleLabel";

describe("the module label a learner sees", () => {
  it("keeps edition 1 exactly as it was", () => {
    expect(libraryModuleLabel(4, [{ n: 1 }, { n: 4 }])).toBe("Module 4");
  });
  it("shows a library module's place in the learner's own course, never its number", () => {
    expect(libraryModuleLabel(105, [{ n: 101 }, { n: 104 }, { n: 105 }])).toBe("Module 3");
  });
  it("shows nothing when the course map does not hold it, so the title stands alone", () => {
    expect(libraryModuleLabel(320, [{ n: 101 }])).toBeNull();
  });
});
