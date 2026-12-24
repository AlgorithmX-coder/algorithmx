import { describe, expect, it } from "vitest";
import { DESK_H, SCREEN_W, emptyWm, wmReducer, type WmAction, type WmState } from "./wm";
import { createController, freshState } from "./controller";
import { northfieldFs } from "./seed";
import { applyFs, findByPath } from "./fs";
import { screenOf } from "./screen";
import { writePaper } from "./edge/paper";
import type { EventInput, SimState } from "./types";

const run = (...actions: WmAction[]): WmState => actions.reduce(wmReducer, emptyWm());
const open = (id: string): WmAction => ({ type: "open", id, app: "edge", title: id, bounds: { x: 100, y: 50, w: 900, h: 560 } });

describe("snapping windows", () => {
  it("fills the left or right half and remembers its size", () => {
    const s = run(open("a"), { type: "snap", id: "a", side: "left" });
    const a = s.wins[0];
    expect(a.snap).toBe("left");
    expect(a.bounds).toEqual({ x: 0, y: 0, w: SCREEN_W / 2, h: DESK_H });
    expect(a.unsnapped).toEqual({ x: 100, y: 50, w: 900, h: 560 });
    const r = wmReducer(s, { type: "snap", id: "a", side: "right" }).wins[0];
    expect(r.bounds.x).toBe(SCREEN_W / 2);
    expect(r.unsnapped).toEqual({ x: 100, y: 50, w: 900, h: 560 });
  });

  it("goes back to its own size when put back or dragged away", () => {
    const s = run(open("a"), { type: "snap", id: "a", side: "left" });
    expect(wmReducer(s, { type: "snap", id: "a", side: "none" }).wins[0]).toMatchObject({ snap: undefined, bounds: { x: 100, y: 50, w: 900, h: 560 } });
    const moved = wmReducer(s, { type: "move", id: "a", x: 300, y: 80 }).wins[0];
    expect(moved.snap).toBeUndefined();
    expect(moved.bounds).toEqual({ x: 300, y: 80, w: 900, h: 560 });
  });

  it("maximising forgets the snap", () => {
    const s = run(open("a"), { type: "snap", id: "a", side: "left" }, { type: "maximise", id: "a" });
    expect(s.wins[0].snap).toBeUndefined();
    expect(s.wins[0].maximised).toBe(true);
  });
});

function sim() {
  let fs = northfieldFs();
  const docs = findByPath(fs, "Documents")!;
  for (const name of ["Invoice A.pdf", "Order B.pdf"]) {
    const r = applyFs(fs, { type: "createFile", parent: docs.id, name, content: writePaper({ kind: "ticket", operator: "Rail", type: "Return", from: "Leicester", to: "Derby", date: "24 Nov 2026", price: 23.4, no: "T1" }), now: 1 });
    if (r.ok) fs = r.fs;
  }
  let s: SimState = freshState({ fs, open: [], desktopIcons: [] });
  const log: { type: string; [k: string]: unknown }[] = [];
  const ctl = createController(
    () => s,
    (fn) => {
      s = fn(s);
    },
    (e: EventInput) => log.push(e as never),
    () => new Date(2026, 11, 1, 10, 0).getTime(),
  );
  return { ctl, log, get: () => s };
}

describe("two documents side by side", () => {
  it("moves an Edge tab to its own window, then snaps both halves with Snap Assist", () => {
    const k = sim();
    k.ctl.edge.openFile(findByPath(k.get().fs, "Documents/Invoice A.pdf")!.id);
    k.ctl.edge.openFile(findByPath(k.get().fs, "Documents/Order B.pdf")!.id);
    const edges = () => screenOf(k.get()).filter((w) => w.app === "edge");
    expect(edges()).toHaveLength(1);
    expect(edges()[0].urls).toHaveLength(2);

    const id = edges()[0].id;
    const nid = k.ctl.edge.moveTabToNewWindow(id, 1)!;
    expect(edges()).toHaveLength(2);
    expect(k.log.some((e) => e.type === "tabMovedToWindow" && String(e.path).endsWith("Order B.pdf"))).toBe(true);

    k.ctl.snapWin(id, "left", "keycap");
    expect(k.get().snapAssist).toEqual({ side: "right", from: id });
    k.ctl.snapAssistPick(nid);
    expect(k.get().snapAssist).toBeNull();
    const sides = Object.fromEntries(edges().map((w) => [w.url!.split("/").pop(), w.snap]));
    expect(sides).toEqual({ "Invoice%20A.pdf": "left", "Order%20B.pdf": "right" });
    expect(k.log.filter((e) => e.type === "windowSnapped").map((e) => `${e.side}:${e.via}`)).toEqual(["left:keycap", "right:assist"]);
  });

  it("a window pressed back the other way returns to its size and offers nothing", () => {
    const k = sim();
    const id = k.ctl.edge.open();
    k.ctl.snapWin(id, "right", "keycap");
    expect(k.get().snapAssist).toBeNull();
    k.ctl.snapWin(id, "left", "keycap");
    expect(screenOf(k.get())[0].snap).toBeUndefined();
  });
});

describe("snapping beside a window already on the other half (UAT 24 Dec)", () => {
  const top = (s: WmState) => [...s.wins].sort((a, b) => b.z - a.z).map((w) => w.id);
  it("brings the pair to the front together, above a window opened in between", () => {
    /* Copilot left, File Explorer opened over it, Word snapped right */
    const s = run(open("copilot"), { type: "snap", id: "copilot", side: "left" }, open("explorer"), open("word"), { type: "snap", id: "word", side: "right" });
    expect(top(s).slice(0, 2)).toEqual(["word", "copilot"]);
    expect(s.focus).toBe("word");
  });
  it("leaves the others alone when nothing is on the other half", () => {
    const s = run(open("a"), open("b"), { type: "snap", id: "b", side: "right" });
    expect(top(s)).toEqual(["b", "a"]);
    const m = run(open("a"), { type: "snap", id: "a", side: "left" }, { type: "minimise", id: "a" }, open("x"), open("b"), { type: "snap", id: "b", side: "right" });
    expect(m.wins.find((w) => w.id === "a")!.minimised).toBe(true);
    expect(top(m)[0]).toBe("b");
  });
});
