import { staffPage } from "@/app/lib/staffPage";
import { listFirms, platformTotals } from "@/app/lib/aiClearedOps";
import { FirmIcon } from "../icons";
import { Kpis } from "../bits";
import FirmsTable from "./FirmsTable";
import AdminFirmsPanel from "./AdminFirmsPanel";

/* /admin/firms: every AI Cleared / AI Fluent firm, staff-wide. A thin
 * port of /ai-cleared/ops's table (same listFirms()/platformTotals()),
 * without that console's course-tab chrome or model-call allowance line
 * - those are specific to running the course, not to managing customers.
 * Search/filter/sort lives in FirmsTable.tsx; styling in ../admin.css. */
export const dynamic = "force-dynamic";

export default async function AdminFirmsPage() {
  if (!(await staffPage())) return null;
  const rows = await listFirms();
  const t = platformTotals(rows);
  const of = (n: number, d: number) => (d > 0 ? n / d : 0);

  return (
    <div className="ad-page" data-section="firms">
      <header className="ad-head">
        <span className="ad-eyebrow firms"><FirmIcon /> Firms</span>
        <h1 className="ad-h1"><span className="ad-h1-num">{t.firms}</span> firm{t.firms === 1 ? "" : "s"}</h1>
        <Kpis
          items={[
            { label: "Cyber Secured seats licensed", value: t.seatsLicensed },
            { label: "People invited", value: t.seatsInvited, meter: of(t.seatsInvited, t.seatsLicensed) },
            { label: "Claimed", value: t.seatsClaimed, meter: of(t.seatsClaimed, t.seatsInvited) },
            { label: "Finished AI Cleared", value: t.cleared, meter: of(t.cleared, t.seatsClaimed) },
            { label: "Finished AI Fluent", value: t.fluentDone, meter: of(t.fluentDone, t.seatsClaimed) },
            { label: "Certificates live", value: t.certificates },
          ]}
        />
      </header>

      <FirmsTable rows={rows} />

      <AdminFirmsPanel />
    </div>
  );
}
