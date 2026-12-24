import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { MSGS, listMark, type Pick } from "./data";

/* UAT 12-24, Module 2 practice: a message sorted with the wrong call still
 * showed a green tick in the list. Now a wrong call shows the cross Module 5
 * draws (cyber-m5/listMark.test.ts); a right one keeps the tick. */
const phish = MSGS.find((m) => m.phish)!;
const genuine = MSGS.find((m) => !m.phish)!;
const named = (call: Pick["call"]): Pick => ({ call, tells: [...(phish.tells ?? [])] });

describe("the inbox list's marks", () => {
  it("crosses a phish marked fine, once its tells are named", () => {
    expect(listMark(phish, named("fine"), false)).toBe("done miss");
    expect(listMark(phish, named("fine"), true)).toBe("done miss");
  });
  it("ticks a phish reported, once its tells are named", () => {
    expect(listMark(phish, named("phish"), false)).toBe("done");
  });
  it("ticks a genuine message marked fine, and crosses one reported", () => {
    expect(listMark(genuine, { call: "fine" }, false)).toBe("done");
    expect(listMark(genuine, { call: "phish" }, false)).toBe("done miss");
  });
  it("leaves a phish with its tells still to name unmarked: the ring while open, else blank", () => {
    expect(listMark(phish, { call: "fine" }, true)).toBe("now");
    expect(listMark(phish, { call: "phish", tells: [] }, false)).toBe("");
  });
  it("rings the open message and leaves the rest blank until sorted", () => {
    expect(listMark(genuine, undefined, true)).toBe("now");
    expect(listMark(genuine, undefined, false)).toBe("");
  });
  it("uses the list's marks in the inbox, so the cross is the shell's own", () => {
    expect(readFileSync("app/corporate-v2/inbox/Inbox.tsx", "utf8")).toMatch(/className=\{listMark\(x, picks\[x\.i\], focus === x\.i && !showResult\)\}/);
  });
});
