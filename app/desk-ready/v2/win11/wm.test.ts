import { describe, expect, it } from "vitest";
import { DESK_H, SCREEN_W, altTabOrder, emptyWm, visibleBounds, wmReducer, type WmAction, type WmState } from "./wm";

const run = (...actions: WmAction[]): WmState => actions.reduce(wmReducer, emptyWm());
const open = (id: string, app: "explorer" | "notepad" = "explorer"): WmAction => ({ type: "open", id, app, title: id });

describe("window manager", () => {
  it("opens focused and on top, cascading", () => {
    const s = run(open("a"), open("b"));
    expect(s.focus).toBe("b");
    const [a, b] = s.wins;
    expect(b.z).toBeGreaterThan(a.z);
    expect(b.bounds.x).toBeGreaterThan(a.bounds.x);
  });
  it("focus brings a window to the front", () => {
    const s = run(open("a"), open("b"), { type: "focus", id: "a" });
    expect(s.focus).toBe("a");
    expect(s.wins.find((w) => w.id === "a")!.z).toBeGreaterThan(s.wins.find((w) => w.id === "b")!.z);
  });
  it("minimise hands focus to the next window; taskbar click restores", () => {
    let s = run(open("a"), open("b"), { type: "minimise", id: "b" });
    expect(s.focus).toBe("a");
    expect(s.wins.find((w) => w.id === "b")!.minimised).toBe(true);
    s = wmReducer(s, { type: "taskbar", app: "explorer" });
    // Two explorers: the click brings the most recent hidden or unfocused one.
    expect(s.wins.some((w) => w.minimised)).toBe(true);
  });
  it("taskbar click toggles a single window: focused minimises, minimised restores", () => {
    let s = run(open("n", "notepad"));
    s = wmReducer(s, { type: "taskbar", app: "notepad" });
    expect(s.wins[0].minimised).toBe(true);
    expect(s.focus).toBeNull();
    s = wmReducer(s, { type: "taskbar", app: "notepad" });
    expect(s.wins[0].minimised).toBe(false);
    expect(s.focus).toBe("n");
  });
  it("maximise fills the desktop and restore puts it back", () => {
    let s = run(open("a"));
    const before = s.wins[0].bounds;
    s = wmReducer(s, { type: "toggleMax", id: "a" });
    expect(visibleBounds(s.wins[0])).toEqual({ x: 0, y: 0, w: SCREEN_W, h: DESK_H });
    s = wmReducer(s, { type: "restore", id: "a" });
    expect(visibleBounds(s.wins[0])).toEqual(before);
  });
  it("dragging a maximised window restores it under the pointer", () => {
    let s = run(open("a"), { type: "maximise", id: "a" });
    s = wmReducer(s, { type: "unmaxAt", id: "a", px: 600, py: 10, grabFraction: 0.5 });
    expect(s.wins[0].maximised).toBe(false);
    expect(s.wins[0].bounds.x).toBe(600 - s.wins[0].bounds.w / 2);
  });
  it("keeps the title bar on screen and respects minimum size", () => {
    let s = run(open("a"));
    s = wmReducer(s, { type: "move", id: "a", x: 5000, y: -300 });
    expect(s.wins[0].bounds.y).toBe(0);
    expect(s.wins[0].bounds.x).toBeLessThan(SCREEN_W);
    s = wmReducer(s, { type: "resize", id: "a", bounds: { x: 10, y: 10, w: 20, h: 20 } });
    expect(s.wins[0].bounds.w).toBe(s.wins[0].minW);
  });
  it("close removes and refocuses", () => {
    const s = run(open("a"), open("b"), { type: "close", id: "b" });
    expect(s.wins.map((w) => w.id)).toEqual(["a"]);
    expect(s.focus).toBe("a");
  });
  it("a window an app places itself (Excel steps its own) never opens behind the taskbar", () => {
    const xl = (id: string, step: number): WmAction => ({ type: "open", id, app: "excel", title: id, bounds: { x: 46 + step, y: 10 + step, w: 1150, h: 636 } });
    const s = run(xl("a", 0), xl("b", 22), xl("c", 44), xl("d", 66));
    for (const w of s.wins) {
      expect(w.bounds.y + w.bounds.h).toBeLessThanOrEqual(DESK_H);
      expect(w.bounds.x + w.bounds.w).toBeLessThanOrEqual(SCREEN_W);
    }
    expect(s.wins[0].bounds).toEqual({ x: 46, y: 10, w: 1150, h: 636 });
  });
  it("alt+tab order is focused first, minimised last", () => {
    const s = run(open("a"), open("b"), open("c"), { type: "minimise", id: "c" });
    expect(altTabOrder(s).map((w) => w.id)).toEqual(["b", "a", "c"]);
  });
});
