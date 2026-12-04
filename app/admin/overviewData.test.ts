import { describe, expect, it, vi } from "vitest";

vi.mock("@/app/lib/prisma", () => ({ prisma: {} }));
vi.mock("@/app/lib/schoolEnquiries", () => ({ listSchoolEnquiries: async () => [] }));
vi.mock("@/app/lib/cyberSecured", () => ({ INDIVIDUAL_LEARNERS_ORG_SLUG: "individual-learners" }));

import { hrefFor, sectionOf, tagOf } from "./overviewData";

/* Three segments since the Organisations tab was folded into Schools. A
   youth club is a schools customer on the overview, links to its page under
   /admin/schools, and keeps its own word on the feed. */
describe("overview segments", () => {
  it("counts a learning group as a school", () => {
    expect(sectionOf({ school: { kind: "ORGANISATION" } })).toBe("schools");
    expect(sectionOf({ school: { kind: "SCHOOL" } })).toBe("schools");
    expect(sectionOf({ school: null })).toBe("firms");
  });
  it("still names a group as a group", () => {
    expect(tagOf({ school: { kind: "ORGANISATION" } })).toBe("Group");
    expect(tagOf({ school: { kind: "SCHOOL" } })).toBe("School");
    expect(tagOf({ school: null })).toBe("Firm");
  });
  it("links a group to its page under /admin/schools", () => {
    expect(hrefFor(sectionOf({ school: { kind: "ORGANISATION" } }), "local-northfield-scouts")).toBe("/admin/schools/local-northfield-scouts");
  });
});
