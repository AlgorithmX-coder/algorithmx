import { describe, expect, it } from "vitest";
import { clashesFor, dayList, isWorkingDay, leftToBook, mondayOf, monthGrid, workingDays } from "./leave";
import { createController, freshState } from "../controller";
import { northfieldFs } from "../seed";
import { ensureWeb } from "./webState";
import type { EventInput, SimState } from "../types";

describe("holiday sums", () => {
  it("counts working days, without weekends or bank holidays", () => {
    expect(workingDays("2026-12-16", "2026-12-18")).toHaveLength(3);
    expect(workingDays("2026-12-18", "2026-12-21")).toEqual(["2026-12-18", "2026-12-21"]);
    expect(workingDays("2026-12-24", "2026-12-29")).toEqual(["2026-12-24", "2026-12-29"]);
    expect(isWorkingDay("2026-12-28")).toBe(false);
  });

  it("finds who else is off, on working days only", () => {
    const team = [
      { who: "Kai Morgan", from: "2026-12-14", to: "2026-12-15", status: "approved" as const },
      { who: "Priya Shah", from: "2026-12-19", to: "2026-12-20", status: "approved" as const },
    ];
    expect(clashesFor("2026-12-15", "2026-12-17", team)).toEqual([{ who: "Kai Morgan", days: ["2026-12-15"] }]);
    expect(clashesFor("2026-12-16", "2026-12-18", team)).toEqual([]);
    expect(dayList(["2026-12-14", "2026-12-15", "2026-12-16"])).toBe("14, 15 and 16 December");
  });

  it("takes requests not cancelled off what is left", () => {
    expect(leftToBook(5, [{ id: "a", from: "", to: "", days: 3, note: "", status: "pending", sentAt: 0 }, { id: "b", from: "", to: "", days: 2, note: "", status: "cancelled", sentAt: 0 }])).toBe(2);
  });

  it("lays a month out Monday to Sunday", () => {
    const g = monthGrid("2026-12");
    expect(g[0]).toEqual([null, "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06"]);
    expect(g[g.length - 1].filter(Boolean).pop()).toBe("2026-12-31");
    expect(g.every((w) => w.length === 7)).toBe(true);
    expect(mondayOf("2026-12-06")).toBe("2026-11-30");
  });
});

describe("the Book time off page", () => {
  it("picks a range, sends it, and cancels it", () => {
    let s: SimState = freshState({ fs: northfieldFs(), open: [], desktopIcons: [] });
    s = { ...s, web: ensureWeb(s.web, { balance: 3, teamLeave: [{ who: "Kai Morgan", from: "2026-12-14", to: "2026-12-15", status: "approved" }] }) };
    const log: { type: string; [k: string]: unknown }[] = [];
    const ctl = createController(
      () => s,
      (fn) => {
        s = fn(s);
      },
      (e: EventInput) => log.push(e as never),
      () => new Date(2026, 11, 4, 10, 0).getTime(),
    );
    const id = ctl.edge.open("https://hr.northfieldsupplies.example/time-off");
    ctl.edge.leave.pick(id, "2026-12-05");
    expect(ctl.edge.leave.of(ctl.edge.tabOf(ctl.edge.edOf(id)!)).error).toMatch(/weekend/);
    ctl.edge.leave.pick(id, "2026-12-16");
    ctl.edge.leave.pick(id, "2026-12-18");
    ctl.edge.leave.submit(id);
    const req = log.find((e) => e.type === "leaveRequested")?.request as { id: string; days: number; from: string; to: string };
    expect(req).toMatchObject({ from: "2026-12-16", to: "2026-12-18", days: 3 });
    expect(leftToBook(s.web.balance, s.web.leave)).toBe(0);
    ctl.edge.leave.cancel(id, req.id);
    expect(s.web.leave[0].status).toBe("cancelled");
    expect(log.some((e) => e.type === "leaveCancelled")).toBe(true);
  });

  it("asks for a first day before sending", () => {
    let s: SimState = freshState({ fs: northfieldFs(), open: [], desktopIcons: [] });
    const log: { type: string; [k: string]: unknown }[] = [];
    const ctl = createController(
      () => s,
      (fn) => {
        s = fn(s);
      },
      (e: EventInput) => log.push(e as never),
      () => new Date(2026, 11, 4, 10, 0).getTime(),
    );
    const id = ctl.edge.open("https://hr.northfieldsupplies.example/time-off");
    ctl.edge.leave.submit(id);
    expect(log.find((e) => e.type === "leaveFormError")?.message).toMatch(/first day/);
  });
});
