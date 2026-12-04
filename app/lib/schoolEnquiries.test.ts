import { describe, expect, it, vi } from "vitest";

vi.mock("@/app/lib/prisma", () => ({ prisma: {} }));

import { roleLabel, ROLE_LABELS } from "./schoolEnquiries";

/* The enquiry form is for everyone who teaches children, so a youth club or
   home-ed leader has a role of their own. Older enquiries keep their words. */
describe("enquiry roles", () => {
  it("names the new leader role for staff and the email", () => {
    expect(roleLabel("leader")).toBe("Group leader, tutor or organiser");
  });
  it("still reads every role stored before it", () => {
    expect(roleLabel("head")).toBe("Headteacher or principal");
    expect(roleLabel("computing")).toBe("Computing or online-safety lead");
    expect(roleLabel("other")).toBe("Other");
    expect(roleLabel("")).toBe("Not given");
    expect(Object.keys(ROLE_LABELS)).toEqual(["head", "slt", "computing", "teacher", "it", "leader", "other"]);
  });
});
