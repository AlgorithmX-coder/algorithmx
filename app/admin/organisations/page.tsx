import { redirect } from "next/navigation";
import { staffPage } from "@/app/lib/staffPage";

/* /admin/organisations: retired 2026-12-04. Youth clubs, scout groups,
 * home-ed co-ops and the rest are on the one Schools tab now, so this old
 * address opens that tab filtered to them. Staff are checked first, like
 * every page under /admin, so the redirect tells nobody else anything. */
export const dynamic = "force-dynamic";

export default async function AdminOrganisationsPage() {
  if (!(await staffPage())) return null;
  redirect("/admin/schools?type=groups");
}
