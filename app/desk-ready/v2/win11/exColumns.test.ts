import { describe, expect, it } from "vitest";
import { NAME_CHROME, NAME_MAX, NAME_MIN, dragNameWidth, fitNameWidth, withNameWidth } from "./exColumns";

const COLS = "minmax(220px, 1fr) 148px 170px 84px";
const BIN_COLS = "minmax(180px, 1fr) 150px 128px 70px 140px";

describe("File Explorer's Name column (UAT 24 Dec)", () => {
  it("leaves the columns alone until the Name column is resized", () => {
    expect(withNameWidth(COLS, null)).toBe(COLS);
  });

  it("puts a set width on the Name column only", () => {
    expect(withNameWidth(COLS, 360)).toBe("360px 148px 170px 84px");
    expect(withNameWidth(BIN_COLS, 300)).toBe("300px 150px 128px 70px 140px");
    expect(withNameWidth("minmax(200px,1fr) 150px 220px", 250)).toBe("250px 150px 220px");
  });

  it("drags wider and narrower, within limits", () => {
    expect(dragNameWidth(240, 120)).toBe(360);
    expect(dragNameWidth(240, -60)).toBe(180);
    expect(dragNameWidth(240, -500)).toBe(NAME_MIN);
    expect(dragNameWidth(240, 5000)).toBe(NAME_MAX);
  });

  it("double-click fits the longest name, so a purchase order number shows whole", () => {
    expect(fitNameWidth([150, 296, 210])).toBe(296 + NAME_CHROME);
    expect(fitNameWidth([])).toBe(NAME_MIN);
    expect(fitNameWidth([4000])).toBe(NAME_MAX);
  });
});
