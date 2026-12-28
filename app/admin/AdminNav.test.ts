import { describe, expect, it } from "vitest";
import { SECTIONS, activeSection, badgeText } from "./AdminNav";

describe("the Enquiries tab", () => {
  it("is on the console nav, right after Overview, and owns its pages", () => {
    expect(SECTIONS.map((s) => s.label).slice(0, 2)).toEqual(["Overview", "Enquiries"]);
    expect(activeSection("/admin/enquiries")?.label).toBe("Enquiries");
  });
});

describe("the Problems tab", () => {
  it("is on the console nav and owns its pages", () => {
    expect(SECTIONS.map((s) => s.label)).toContain("Problems");
    expect(activeSection("/admin/problems")?.label).toBe("Problems");
  });
  it("keeps the red number small", () => {
    expect(badgeText(3)).toBe("3");
    expect(badgeText(9)).toBe("9");
    expect(badgeText(42)).toBe("9+");
  });
});
