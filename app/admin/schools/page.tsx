import { staffPage } from "@/app/lib/staffPage";
import { listLearnerOrgs, platformLearnerOrgTotals } from "@/app/lib/schoolOps";
import { listSchoolEnquiries } from "@/app/lib/schoolEnquiries";
import { SchoolIcon } from "../icons";
import { Kpis } from "../bits";
import SchoolsTable from "./SchoolsTable";
import AdminSchoolsPanel from "./AdminSchoolsPanel";
import EnquiriesPanel from "./EnquiriesPanel";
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
  /* The schools asking to be sold to, which until now existed only as an
     email. Unanswered ones only: this is a list of work. */
  const enquiries = await listSchoolEnquiries({ handled: false });
  const day = (d: Date) =>
    new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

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
            { label: "Enquiries waiting", value: enquiries.length, tone: enquiries.length > 0 ? "warn" : undefined },
          ]}
        />
      </header>

      {/* Above the list of schools we already have, because an unanswered
          enquiry is the only thing on this page with somebody waiting at the
          other end of it. */}
      {enquiries.length > 0 && (
        <EnquiriesPanel
          enquiries={enquiries.map((e) => ({
            id: e.id,
            name: e.name,
            email: e.email,
            phone: e.phone,
            school: e.school,
            role: e.role,
            phase: e.phase,
            size: e.size,
            message: e.message,
            emailed: e.emailed,
            came: day(e.createdAt),
          }))}
        />
      )}

      <SchoolsTable rows={rows} basePath="/admin/schools" initialKind={initialKind} />

      <AdminSchoolsPanel />
    </div>
  );
}
