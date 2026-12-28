import { staffPage } from "@/app/lib/staffPage";
import { listLearnerOrgs, platformLearnerOrgTotals } from "@/app/lib/schoolOps";
import { countUnhandledEnquiries } from "@/app/lib/schoolEnquiries";
import { SchoolIcon } from "../icons";
import { Kpis } from "../bits";
import SchoolsTable from "./SchoolsTable";
import AdminSchoolsPanel from "./AdminSchoolsPanel";
import { parseKindFilter } from "./kindFilter";

/* /admin/schools: every school and every other learning group, staff-wide.
 * Rolled up from Class/ChildProfile/Progress rather than Seat/Enrolment.
 *
 * One tab since 2026-12-04 (owner): there is one school package, sold to
 * everyone who teaches children, so youth clubs, scout groups, home-ed
 * co-ops, online schools, charities and councils sit in this list beside
 * the schools. SchoolProfile.kind still tells them apart: each row is
 * marked, the table filters by it, and `?type=groups` opens on the groups
 * (the old /admin/organisations address lands there). Search/filter/sort
 * lives in SchoolsTable.tsx; styling in ../admin.css. */
export const dynamic = "force-dynamic";

export default async function AdminSchoolsPage({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  if (!(await staffPage())) return null;
  const initialKind = parseKindFilter((await searchParams).type);
  const rows = await listLearnerOrgs();
  const t = platformLearnerOrgTotals(rows);
  const groups = rows.filter((r) => r.kind === "ORGANISATION").length;
  /* School enquiries waiting. The list itself lives on /admin/enquiries
     since 2026-12-28, beside the company ones. */
  const waiting = await countUnhandledEnquiries("school");

  return (
    <div className="ad-page" data-section="schools">
      <header className="ad-head ad-head-split">
        <span className="ad-eyebrow schools"><SchoolIcon /> Schools</span>
        <h1 className="ad-h1"><span className="ad-h1-num">{t.schools}</span> school{t.schools === 1 ? "" : "s"}</h1>
        <p className="ad-note">
          {/* Two short lines, so the readouts beside the title keep one row. */}
          {groups > 0 && <>{groups === 1 ? "One of them is a learning group." : `${groups} of them are learning groups.`}<br /></>}
          Each runs the courses its stages of education open.
        </p>
        <Kpis
          items={[
            { label: "Pupil places licensed", value: t.seatsLicensed },
            { label: "Pupils added", value: t.pupilsUsed, sub: `of ${t.seatsLicensed} places`, meter: t.seatsLicensed ? t.pupilsUsed / t.seatsLicensed : 0 },
            { label: "Classes", value: t.classes },
            { label: "Enquiries waiting", value: waiting, sub: waiting > 0 ? "on the Enquiries tab" : undefined, tone: waiting > 0 ? "warn" : undefined },
          ]}
        />
      </header>

      <SchoolsTable rows={rows} basePath="/admin/schools" initialKind={initialKind} />

      <AdminSchoolsPanel />
    </div>
  );
}
