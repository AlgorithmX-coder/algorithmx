import { beforeEach, describe, expect, it, vi } from "vitest";

/* The old Organisations tab is retired: both its addresses send staff to
   the one Schools tab, and send nobody else anywhere. */
const h = vi.hoisted(() => ({ staff: true }));
vi.mock("@/app/lib/staffPage", () => ({ staffPage: async () => h.staff }));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`redirect ${to}`);
  },
}));

import AdminOrganisationsPage from "./page";
import AdminOrganisationPage from "./[slug]/page";

beforeEach(() => {
  h.staff = true;
});

describe("/admin/organisations", () => {
  it("opens the Schools tab on the other learning groups", async () => {
    await expect(AdminOrganisationsPage()).rejects.toThrow("redirect /admin/schools?type=groups");
  });
  it("sends a group's old page to its page under /admin/schools", async () => {
    await expect(AdminOrganisationPage({ params: Promise.resolve({ slug: "local-northfield-scouts" }) })).rejects.toThrow(
      "redirect /admin/schools/local-northfield-scouts",
    );
  });
  it("tells somebody who is not staff nothing", async () => {
    h.staff = false;
    expect(await AdminOrganisationsPage()).toBeNull();
    expect(await AdminOrganisationPage({ params: Promise.resolve({ slug: "x" }) })).toBeNull();
  });
});
