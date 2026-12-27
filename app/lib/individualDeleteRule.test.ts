import { describe, expect, it } from "vitest";
import { deleteRefusal, type DeleteFacts } from "./individualDeleteRule";

const free: DeleteFacts = {
  isSelf: false,
  isStaff: false,
  role: "learner",
  pupilAt: [],
  teachesAt: [],
  teacherInvites: 0,
  memberships: [],
  seatsAt: [],
  firmEnrolmentsAt: [],
  sources: ["MANUAL", "MANUAL"],
  purchases: [],
};
const facts = (over: Partial<DeleteFacts>): DeleteFacts => ({ ...free, ...over });

describe("deleteRefusal", () => {
  it("lets a free individual go, with or without courses", () => {
    expect(deleteRefusal(free)).toBeNull();
    expect(deleteRefusal(facts({ sources: [] }))).toBeNull();
  });

  it("never deletes yourself or staff", () => {
    expect(deleteRefusal(facts({ isSelf: true }))).toBe("You cannot delete your own account.");
    expect(deleteRefusal(facts({ isStaff: true }))).toMatch(/staff account/);
    /* Self wins over staff: a staff member on their own page. */
    expect(deleteRefusal(facts({ isSelf: true, isStaff: true }))).toBe("You cannot delete your own account.");
  });

  it("sends school pupils and teachers to Schools, naming the school", () => {
    expect(deleteRefusal(facts({ pupilAt: ["Oakwood Primary"] }))).toBe("This person is a pupil at Oakwood Primary. Remove them from that school's page in Schools.");
    expect(deleteRefusal(facts({ role: "pupil" }))).toBe("This person is a pupil. Remove them from that school's page in Schools.");
    expect(deleteRefusal(facts({ teachesAt: ["Oakwood Primary"] }))).toBe("This person is a teacher at Oakwood Primary. Remove them from that school's page in Schools.");
    expect(deleteRefusal(facts({ memberships: [{ orgName: "Oakwood Primary", school: true }] }))).toMatch(/teacher at Oakwood Primary.*Schools/);
    expect(deleteRefusal(facts({ teacherInvites: 1 }))).toMatch(/teacher at a school.*Schools/);
  });

  it("sends a firm's people to Firms, naming the firm", () => {
    const msg = "This person belongs to Kestrel Legal. Remove them from that firm's page in Firms.";
    expect(deleteRefusal(facts({ memberships: [{ orgName: "Kestrel Legal", school: false }] }))).toBe(msg);
    expect(deleteRefusal(facts({ seatsAt: ["Kestrel Legal"] }))).toBe(msg);
    expect(deleteRefusal(facts({ firmEnrolmentsAt: ["Kestrel Legal"] }))).toBe(msg);
  });

  it("never deletes a paying customer", () => {
    expect(deleteRefusal(facts({ sources: ["MANUAL", "PURCHASE"] }))).toBe("This person has paid. Refund first.");
    expect(deleteRefusal(facts({ purchases: [{ refunded: false }] }))).toBe("This person has paid. Refund first.");
    expect(deleteRefusal(facts({ purchases: [{ refunded: true }] }))).toMatch(/refunded payment on record/);
  });

  it("refuses any access that was not given free", () => {
    expect(deleteRefusal(facts({ sources: ["MANUAL", "BUNDLE"] }))).toMatch(/Only free accounts/);
  });
});
