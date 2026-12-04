import { describe, expect, it } from "vitest";
import { emptyWeb, ensureWeb, mergeWebNeeds, readWeb, restoreWeb, resumeWeb, type CourierBooking, type LeaveRequest } from "./webState";

const addr = { name: "Northfield Supplies", lines: ["Unit 2, Abbey Trade Park"], town: "Leicester", postcode: "LE4 5AA" };
const booking = (ref: string, over: Partial<CourierBooking> = {}): CourierBooking => ({
  ref,
  tracking: `HWP ${ref}`,
  status: "booked",
  bookedAt: 1,
  by: "Jordan Reed",
  collect: addr,
  deliver: addr,
  parcels: 1,
  weightKg: 4,
  size: "small",
  service: "nextDay",
  date: "2026-12-08",
  reference: "PO 3318",
  price: 9.6,
  ...over,
});
const leave = (id: string): LeaveRequest => ({ id, from: "2026-12-21", to: "2026-12-22", days: 2, note: "", status: "pending", sentAt: 1 });

describe("web state", () => {
  it("reads only a remembered state of the right version", () => {
    expect(readWeb(undefined)).toEqual(emptyWeb());
    expect(readWeb({ v: 2, bookings: [booking("A")] })).toEqual(emptyWeb());
    expect(readWeb({ v: 1, bookings: [booking("A")], balance: 9 }).bookings).toHaveLength(1);
    expect(readWeb({ v: 1, bookings: "x", balance: "9" })).toEqual(emptyWeb());
  });

  it("adds missing bookings and keeps the learner's own", () => {
    const mine = { ...emptyWeb(), bookings: [booking("MINE")] };
    const out = ensureWeb(mine, { bookings: [booking("A"), booking("MINE", { price: 99 })] });
    expect(out.bookings.map((b) => b.ref)).toEqual(["MINE", "A"]);
    expect(out.bookings[0].price).toBe(9.6);
  });

  it("starts on exactly the step's bookings with the fresh flag", () => {
    const mine = { ...emptyWeb(), bookings: [booking("MINE")] };
    expect(ensureWeb(mine, { bookings: [booking("A")], freshBookings: true }).bookings.map((b) => b.ref)).toEqual(["A"]);
    expect(ensureWeb(mine, { freshBookings: true }).bookings).toEqual([]);
  });

  it("returns the same object when nothing is needed", () => {
    const w = { ...emptyWeb(), balance: 12, bookings: [booking("A")] };
    expect(ensureWeb(w, undefined)).toBe(w);
    expect(ensureWeb(w, { balance: 12, bookings: [booking("A")] })).toBe(w);
  });

  it("sets the balance and the team calendar", () => {
    const out = ensureWeb(emptyWeb(), { balance: 6, teamLeave: [{ who: "Kai", from: "2026-12-15", to: "2026-12-17", status: "approved" }] });
    expect(out.balance).toBe(6);
    expect(out.teamLeave[0].who).toBe("Kai");
  });

  it("putting a step back with the fresh flag drops the learner's bookings and requests", () => {
    const w = { ...emptyWeb(), bookings: [booking("MINE")], leave: [leave("MY")] };
    const out = restoreWeb(w, { bookings: [booking("A")], freshBookings: true, balance: 6, freshLeave: true });
    expect(out.bookings.map((b) => b.ref)).toEqual(["A"]);
    expect(out.leave).toEqual([]);
  });

  it("putting a step back without it books the step's own again and keeps the learner's", () => {
    const w = { ...emptyWeb(), bookings: [booking("A", { status: "cancelled" }), booking("MINE", { reference: "RMA 5561" })] };
    const out = restoreWeb(w, { bookings: [booking("A")] });
    expect(out.bookings.map((b) => `${b.ref}:${b.status}`)).toEqual(["A:booked", "MINE:booked"]);
  });

  it("putting a step back drops the learner's booking again of one the step lays out", () => {
    const w = { ...emptyWeb(), bookings: [booking("A", { status: "cancelled" }), booking("AGAIN", { date: "2026-12-09" }), booking("MINE", { reference: "RMA 5561" })] };
    const out = restoreWeb(w, { bookings: [booking("A")] });
    expect(out.bookings.map((b) => `${b.ref}:${b.status}`)).toEqual(["A:booked", "MINE:booked"]);
  });

  it("merges needs, later steps winning", () => {
    const m = mergeWebNeeds({ bookings: [booking("A")], balance: 6 }, { bookings: [booking("A", { status: "cancelled" }), booking("B")], balance: 4, freshLeave: true });
    expect(m?.bookings?.map((b) => `${b.ref}:${b.status}`)).toEqual(["A:cancelled", "B:booked"]);
    expect(m?.balance).toBe(4);
    expect(m?.freshLeave).toBe(true);
    expect(mergeWebNeeds(undefined, { balance: 1 })).toEqual({ balance: 1 });
  });

  it("carries a step's needs on without the fresh flags", () => {
    expect(resumeWeb({ bookings: [booking("A")], freshBookings: true, freshLeave: true })).toMatchObject({ freshBookings: false, freshLeave: false });
    expect(resumeWeb(undefined)).toBeUndefined();
  });
});
