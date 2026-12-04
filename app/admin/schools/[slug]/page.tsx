import { staffPage } from "@/app/lib/staffPage";
import LearnerOrgDetail from "../../LearnerOrgDetail";

/* /admin/schools/[slug]: one school or other learning group, staff-wide.
 * Either kind opens here (one tab since 2026-12-04); the screen reads the
 * kind from the record and words itself to suit. It lives in
 * ../../LearnerOrgDetail.tsx. */
export const dynamic = "force-dynamic";

export default async function AdminSchoolPage({ params }: { params: Promise<{ slug: string }> }) {
  if (!(await staffPage())) return null;
  const { slug } = await params;
  return <LearnerOrgDetail slug={slug} />;
}
