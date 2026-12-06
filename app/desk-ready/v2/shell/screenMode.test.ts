import { describe, expect, it } from "vitest";
import { screenMode } from "./screenMode";

describe("how big a screen the practice computer has", () => {
  it("calls anything under 600px a phone, either way up", () => {
    expect(screenMode(374, 390, 844)).toBe("phone");
    expect(screenMode(599, 615, 900)).toBe("phone");
    expect(screenMode(374, 844, 390)).toBe("phone");
  });
  it("calls 600px to 899px on an upright window a tablet held upright", () => {
    expect(screenMode(600, 620, 1000)).toBe("tabletPortrait");
    expect(screenMode(788, 820, 1180)).toBe("tabletPortrait");
  });
  it("leaves a tablet on its side, and laptops, alone", () => {
    expect(screenMode(600, 1000, 620)).toBe("normal");
    expect(screenMode(898, 1180, 820)).toBe("normal");
    expect(screenMode(1280, 1366, 768)).toBe("normal");
    expect(screenMode(1280, 1080, 1920)).toBe("normal");
  });
  it("leaves the slot alone before it has been measured", () => {
    expect(screenMode(0, 390, 844)).toBe("normal");
  });
});
