import { describe, expect, it } from "vitest";
import { deletePaidNotice, deleteRefusal, type DeleteFacts } from "./individualDeleteRule";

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

  it("lets a paying customer go, refunded or not", () => {
    expect(deleteRefusal(facts({ sources: ["MANUAL", "PURCHASE"] }))).toBeNull();
    expect(deleteRefusal(facts({ purchases: [{ refunded: false }] }))).toBeNull();
    expect(deleteRefusal(facts({ purchases: [{ refunded: true }] }))).toBeNull();
  });

  it("still refuses a paying customer who is staff, a pupil, or in a company", () => {
    expect(deleteRefusal(facts({ sources: ["PURCHASE"], isStaff: true }))).toMatch(/staff account/);
    expect(deleteRefusal(facts({ sources: ["PURCHASE"], role: "pupil" }))).toMatch(/pupil/);
    expect(deleteRefusal(facts({ sources: ["PURCHASE"], seatsAt: ["Kestrel Legal"] }))).toMatch(/Kestrel Legal/);
  });

  it("refuses any access that was not given free", () => {
    expect(deleteRefusal(facts({ sources: ["MANUAL", "BUNDLE"] }))).toMatch(/Only free accounts/);
    expect(deleteRefusal(facts({ sources: ["PURCHASE", "SOMETHING_NEW"] }))).toMatch(/Only free accounts/);
  });
});

describe("deletePaidNotice", () => {
  it("says nothing about a free account", () => {
    expect(deletePaidNotice(free)).toEqual({ paid: false, unrefunded: false });
  });

  it("knows a paying customer by a bought course or a payment", () => {
    expect(deletePaidNotice(facts({ sources: ["MANUAL", "PURCHASE"] }))).toEqual({ paid: true, unrefunded: true });
    expect(deletePaidNotice(facts({ purchases: [{ refunded: false }] }))).toEqual({ paid: true, unrefunded: true });
  });

  it("tells a fully refunded customer from one who is not", () => {
    expect(deletePaidNotice(facts({ purchases: [{ refunded: true }] }))).toEqual({ paid: true, unrefunded: false });
    expect(deletePaidNotice(facts({ purchases: [{ refunded: true }, { refunded: false }] }))).toEqual({ paid: true, unrefunded: true });
  });
});
