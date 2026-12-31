import { describe, expect, it } from "vitest";
import { freeCourses, sweepAction, type SweepFacts } from "./individualDeleteRule";

const base: SweepFacts = {
  isSelf: false,
  isStaff: false,
  role: "user",
  pupilAt: [],
  teachesAt: [],
  teacherInvites: 0,
  memberships: [],
  seatsAt: [],
  firmEnrolmentsAt: [],
  sources: ["MANUAL"],
  purchases: [],
  courses: [{ slug: "cyberstart", name: "Cyber Ops", source: "MANUAL" }],
  paidSlugs: [],
};
const ops = { slug: "cyberstart", name: "Cyber Ops" };

describe("freeCourses", () => {
  it("counts MANUAL and unpaid PURCHASE rows as free, never BUNDLE or a card-paid course", () => {
    const f = freeCourses({
      courses: [
        { slug: "a", name: "A", source: "MANUAL" },
        { slug: "b", name: "B", source: "PURCHASE" },
        { slug: "c", name: "C", source: "PURCHASE" },
        { slug: "d", name: "D", source: "BUNDLE" },
      ],
      paidSlugs: ["c"],
    });
    expect(f.map((c) => c.slug)).toEqual(["a", "b"]);
  });
});

describe("sweepAction", () => {
  it("deletes the account of someone who only ever had free access", () => {
    expect(sweepAction(base)).toEqual({ kind: "delete-account", free: [ops] });
  });

  it("treats the old zero-payment click-through (PURCHASE, no card payment) as free", () => {
    const f = { ...base, sources: ["PURCHASE"], courses: [{ ...ops, source: "PURCHASE" }] };
    expect(sweepAction(f).kind).toBe("delete-account");
  });

  it("does nothing to someone with no free course", () => {
    const f = { ...base, sources: ["PURCHASE"], courses: [{ ...ops, source: "PURCHASE" }], paidSlugs: ["cyberstart"], purchases: [{ refunded: false }] };
    expect(sweepAction(f)).toEqual({ kind: "none" });
  });

  it("keeps staff and the person pressing the button", () => {
    expect(sweepAction({ ...base, isStaff: true }).kind).toBe("keep-staff");
    expect(sweepAction({ ...base, isSelf: true }).kind).toBe("keep-staff");
  });

  it("never touches a school pupil", () => {
    expect(sweepAction({ ...base, role: "pupil" }).kind).toBe("none");
    expect(sweepAction({ ...base, pupilAt: ["Oak School"] }).kind).toBe("none");
  });

  it("keeps a paying customer's account and removes only the free courses", () => {
    const f: SweepFacts = {
      ...base,
      sources: ["PURCHASE", "MANUAL"],
      purchases: [{ refunded: false }],
      paidSlugs: ["desk-ready"],
      courses: [{ slug: "desk-ready", name: "Desk Ready", source: "PURCHASE" }, { ...ops, source: "MANUAL" }],
    };
    expect(sweepAction(f)).toEqual({ kind: "remove-courses", free: [ops], why: "Has paid by card, so the account stays" });
  });

  it("keeps the account of someone who paid and was refunded", () => {
    expect(sweepAction({ ...base, purchases: [{ refunded: true }] }).kind).toBe("remove-courses");
  });

  it("keeps the account of a teacher or company person, removing only their free courses", () => {
    expect(sweepAction({ ...base, teachesAt: ["Oak School"] })).toMatchObject({ kind: "remove-courses", why: "Belongs to a school or company, so the account stays" });
    expect(sweepAction({ ...base, seatsAt: ["Acme Ltd"] }).kind).toBe("remove-courses");
  });
});
