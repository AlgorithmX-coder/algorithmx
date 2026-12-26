import { describe, expect, it } from "vitest";
import { MENU_EDGE, MENU_GAP, placeMenu } from "./menuPlace";
import { SCREEN_H, SCREEN_W } from "./wm";

/* The Share box: 560 wide, centred on the 1280 x 720 screen, taskbar 48 high. */
const BOX = { left: (SCREEN_W - 560) / 2, right: (SCREEN_W + 560) / 2 };
const FLOOR = SCREEN_H - 48;
const at = (left: number, top: number, w: number, h = 30) => ({ left, right: left + w, top, bottom: top + h });

describe("Share box menu placement (UAT 26 Dec: access menus cut off and dropping to the right)", () => {
  it("opens the Add people role menu under its button, inside the box, when the button has wrapped to the left", () => {
    /* two chips in the box push Can view to a new line at the box's left */
    const anchor = at(BOX.left + 34, 190, 100);
    const p = placeMenu({ anchor, box: BOX, w: 250, h: 160, screenW: SCREEN_W, floor: FLOOR });
    expect(p.left).toBe(anchor.left);
    expect(p.left).toBeGreaterThanOrEqual(BOX.left);
    expect(p.top).toBe(anchor.bottom + MENU_GAP);
  });

  it("right-aligns to the control when left-aligned would pass the box's right edge", () => {
    const anchor = at(BOX.right - 24 - 60, 330, 60);
    const p = placeMenu({ anchor, box: BOX, w: 320, h: 220, screenW: SCREEN_W, floor: FLOOR });
    expect(p.left + 320).toBe(anchor.right);
    expect(p.left).toBeGreaterThanOrEqual(BOX.left);
  });

  it("opens above the control when below would run into the taskbar", () => {
    const anchor = at(BOX.right - 130, FLOOR - 60, 100);
    const p = placeMenu({ anchor, box: BOX, w: 250, h: 200, screenW: SCREEN_W, floor: FLOOR });
    expect(p.top + 200).toBe(anchor.top - MENU_GAP);
  });

  it("stays on the screen when it fits neither below nor above", () => {
    const anchor = at(BOX.left + 40, 150, 100);
    const p = placeMenu({ anchor, box: BOX, w: 250, h: 600, screenW: SCREEN_W, floor: FLOOR });
    expect(p.top).toBeGreaterThanOrEqual(MENU_EDGE);
  });

  it("never passes the box's sides, even for a control near the left edge", () => {
    const anchor = at(BOX.left - 20, 200, 40);
    const p = placeMenu({ anchor, box: BOX, w: 250, h: 100, screenW: SCREEN_W, floor: FLOOR });
    expect(p.left).toBe(BOX.left);
    expect(p.left + 250).toBeLessThanOrEqual(BOX.right);
  });
});
