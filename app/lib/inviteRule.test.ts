import { describe, expect, it } from "vitest";
import { inviteRefusal, roleAfterInvite } from "./inviteRule";

const base = {
  userId: "u1",
  userEmail: "smith@school.test",
  userRole: "learner",
  inviteEmail: "smith@school.test",
  inviteUserId: null,
  schoolClosed: false,
};

describe("inviteRefusal", () => {
  it("lets in the person it was sent to", () => expect(inviteRefusal(base)).toBeNull());
  it("ignores case and stray spaces in the address", () =>
    expect(inviteRefusal({ ...base, userEmail: " Smith@School.TEST " })).toBeNull());
  it("refuses any other account", () =>
    expect(inviteRefusal({ ...base, userEmail: "someone@else.test" })).toBe("wrong_account"));
  it("refuses an account with no address", () => expect(inviteRefusal({ ...base, userEmail: null })).toBe("wrong_account"));
  it("refuses a child's account even on a matching address", () =>
    expect(inviteRefusal({ ...base, userRole: "pupil" })).toBe("pupil"));
  it("refuses one somebody else has used", () =>
    expect(inviteRefusal({ ...base, inviteUserId: "u2" })).toBe("claimed_by_other"));
  it("still opens for the account that already used it", () =>
    expect(inviteRefusal({ ...base, userEmail: "other@address.test", inviteUserId: "u1" })).toBeNull());
  it("refuses at a closed school", () => expect(inviteRefusal({ ...base, schoolClosed: true })).toBe("closed"));
});

describe("roleAfterInvite", () => {
  it("never demotes a head", () => expect(roleAfterInvite("ADMIN", "MANAGER")).toBe("ADMIN"));
  it("gives a newcomer the invited role", () => expect(roleAfterInvite(null, "MANAGER")).toBe("MANAGER"));
  it("can promote a teacher", () => expect(roleAfterInvite("MANAGER", "ADMIN")).toBe("ADMIN"));
});
