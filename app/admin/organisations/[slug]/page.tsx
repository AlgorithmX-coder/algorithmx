import { redirect } from "next/navigation";
import { staffPage } from "@/app/lib/staffPage";

/* /admin/organisations/[slug]: retired 2026-12-04. A group's page lives at
 * /admin/schools/[slug] now, beside the schools', so an old link or
 * bookmark goes straight there. */
export const dynamic = "force-dynamic";

export default async function AdminOrganisationPage({ params }: { params: Promise<{ slug: string }> }) {
  if (!(await staffPage())) return null;
  const { slug } = await params;
  redirect(`/admin/schools/${encodeURIComponent(slug)}`);
}
