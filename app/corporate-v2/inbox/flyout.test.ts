import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { placeFlyout } from "./flyout";

/* Tester, 22 Dec: in the inbox practice, More actions (...) then Report
 * opened its submenu to the left, where the reading pane cut it off behind
 * the email list. The submenu is now placed in the Outlook window, whole. */
const W = { left: 19, top: 67, right: 623, bottom: 733 }; // the Outlook window at 1280x800
const SIZE = { w: 200, h: 72 };

describe("where Report's submenu goes", () => {
  it("opens to the right when it fits inside the window", () => {
    const row = { left: 120, top: 400, right: 312, bottom: 432 };
    expect(placeFlyout(row, SIZE, W)).toEqual({ x: 310, y: 396 });
  });
  it("opens to the left, whole and inside the window, when the menu sits at the right edge (the tester's case)", () => {
    const row = { left: 390, top: 516, right: 582, bottom: 548 };
    const { x, y } = placeFlyout(row, SIZE, W);
    expect(x).toBe(192);
    expect(x).toBeGreaterThanOrEqual(W.left);
    expect(x + SIZE.w, "it overlaps the Report row, so there is no gap to cross").toBeGreaterThan(row.left);
    expect(y).toBe(512);
  });
  it("drops under the row, inside the window, when neither side fits (a narrow window)", () => {
    const narrow = { left: 10, top: 60, right: 380, bottom: 760 };
    const row = { left: 170, top: 400, right: 362, bottom: 432 };
    const { x, y } = placeFlyout(row, SIZE, narrow);
    expect(x).toBeGreaterThanOrEqual(narrow.left);
    expect(x + SIZE.w).toBeLessThanOrEqual(narrow.right);
    expect(y).toBe(430);
  });
  it("goes above the row when there is no room below either", () => {
    const narrow = { left: 10, top: 60, right: 380, bottom: 480 };
    const row = { left: 170, top: 420, right: 362, bottom: 452 };
    expect(placeFlyout(row, SIZE, narrow).y).toBe(350);
  });
  it("never runs off the bottom of the window", () => {
    const row = { left: 390, top: 700, right: 582, bottom: 732 };
    const { y } = placeFlyout(row, SIZE, W);
    expect(y + SIZE.h).toBeLessThanOrEqual(W.bottom);
  });
});

describe("both Outlooks use it", () => {
  it.each(["app/corporate-v2/inbox/Outlook.tsx", "app/corporate-v2/surfaces/outlook/Reading.tsx"])("%s places its Report submenu with useFlyout", (f) => {
    const s = readFileSync(f, "utf8");
    expect(s).toContain("const flyout = useFlyout(sub);");
    expect(s).toMatch(/className="ibo-menu ibo-submenu" role="menu" ref=\{flyout\.fly\} style=\{flyout\.style\}/);
    expect(s).toMatch(/className="ibo-mi-wrap" ref=\{flyout\.row\}/);
  });
});
