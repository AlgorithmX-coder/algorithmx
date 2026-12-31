import Link from "next/link";
import { staffPage } from "@/app/lib/staffPage";
import { listIndividuals, platformIndividualTotals } from "@/app/lib/individualOps";
import { IndividualsIcon } from "../icons";
import { Kpis, freshness } from "../bits";
import { displayCourseName } from "../courseNames";
import IndividualsTable from "./IndividualsTable";

/* /admin/individuals: everyone who signed up for a course directly,
 * staff-wide. Read-only - individuals sign themselves up, staff don't
 * create them, so there's no "add" form here like the other two tabs.
 * Search/filter/sort lives in IndividualsTable.tsx; styling in
 * ../admin.css. */
export const dynamic = "force-dynamic";

export default async function AdminIndividualsPage({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  if (!(await staffPage())) return null;
  /* Set by the Delete account button on a person's page after it succeeds. */
  const deleted = (await searchParams).deleted === "1";
  const rows = await listIndividuals();
  const t = platformIndividualTotals(rows);
  /* Counted from the rows already loaded for the table, not a new query. */
  const courses = new Set(rows.flatMap((r) => r.products.map((p) => displayCourseName(p.name)))).size;
  const activeWeek = rows.filter((r) => freshness(r.lastActive) === "week").length;

  return (
    <div className="ad-page" data-section="individuals">
      <header className="ad-head ad-head-split">
        <span className="ad-eyebrow individuals"><IndividualsIcon /> Individuals</span>
        <h1 className="ad-h1"><span className="ad-h1-num">{t.individuals}</span> individual{t.individuals === 1 ? "" : "s"}</h1>
        <Kpis
          items={[
            { label: "With a child profile", value: t.withChildren, meter: t.individuals ? t.withChildren / t.individuals : 0 },
            { label: "Course entitlements", value: t.entitlements, sub: "across them all" },
            { label: "Courses held", value: courses, sub: "different courses" },
            { label: "Active this week", value: activeWeek, meter: t.individuals ? activeWeek / t.individuals : 0 },
          ]}
        />
        <p className="ad-callout">
          Worth knowing: today every consumer course is free on signup or a zero-payment click-through (real card payment for Cyber Pro is still pending) - &ldquo;Bought&rdquo; below records how they got access, not that money changed hands yet.
        </p>
      </header>

      <p className="ad-note"><Link href="/admin/individuals/free-access">Remove free access from the testing period</Link></p>
      {deleted && <p className="ad-made" role="status">The account has been deleted.</p>}
      <IndividualsTable rows={rows} />
    </div>
  );
}
