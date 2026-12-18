import { describe, expect, it } from "vitest";
import { opensAbove } from "./pickPlace";

describe("a form's calendar opens where it can be seen", () => {
  it("opens under the box when there is room", () => {
    expect(opensAbove({ boxTop: 300, boxBottom: 314, h: 186, viewTop: 100, viewBottom: 667 })).toBe(false);
  });
  it("opens above the box when the bottom of the page area would cut it off (UAT 12-18 at 1280x800)", () => {
    expect(opensAbove({ boxTop: 596, boxBottom: 610, h: 186, viewTop: 311, viewBottom: 667 })).toBe(true);
  });
  it("with no full room either way, takes the side with more room", () => {
    expect(opensAbove({ boxTop: 200, boxBottom: 214, h: 300, viewTop: 100, viewBottom: 400 })).toBe(false);
    expect(opensAbove({ boxTop: 300, boxBottom: 314, h: 300, viewTop: 100, viewBottom: 400 })).toBe(true);
  });
});
