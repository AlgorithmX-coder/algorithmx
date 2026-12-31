import Link from "next/link";
import { staffPage } from "@/app/lib/staffPage";
import { auth } from "@/app/lib/auth";
import { planFreeAccessSweep, planIds, type SweepRow } from "@/app/lib/freeAccessSweep";
import { IndividualsIcon } from "../../icons";
import { displayCourseName } from "../../courseNames";
import RemoveFreeAccessButton from "./RemoveFreeAccessButton";

/* /admin/individuals/free-access: everyone who still holds a course they
 * did not pay for, from the testing period, and the one button that
 * removes it. Nothing changes until the button is pressed. Rules in
 * individualDeleteRule.ts (sweepAction), work in freeAccessSweep.ts. */
export const dynamic = "force-dynamic";

function Table({ rows, caption, showWhy }: { rows: SweepRow[]; caption: string; showWhy?: boolean }) {
  return (
    <section className="ad-card ad-table-wrap">
      <div className="ad-panel-head">
        <h2 className="ad-h2">{caption} <span className="ad-n">{rows.length}</span></h2>
      </div>
      <table className="ad-table ad-list">
        <thead>
          <tr><th>Email</th><th>Free courses</th>{showWhy && <th>Why the account stays</th>}</tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td className="ad-cell-main"><Link href={`/admin/individuals/${r.id}`}>{r.email}</Link></td>
              <td data-label="Free courses">{r.courses.map(displayCourseName).join(", ")}</td>
              {showWhy && <td data-label="Why the account stays">{r.why}</td>}
            </tr>
          ))}
          {rows.length === 0 && <tr><td colSpan={showWhy ? 3 : 2} className="ad-empty">Nobody.</td></tr>}
        </tbody>
      </table>
    </section>
  );
}

export default async function FreeAccessPage() {
  if (!(await staffPage())) return null;
  const session = await auth();
  const plan = await planFreeAccessSweep(session?.user?.id ?? "");
  const ids = planIds(plan);

  return (
    <div className="ad-page" data-section="individuals">
      <p className="ad-back"><Link href="/admin/individuals">All individuals</Link></p>
      <header className="ad-head">
        <span className="ad-eyebrow individuals"><IndividualsIcon /> Individuals</span>
        <h1 className="ad-h1">Remove free access</h1>
        <p className="ad-note">
          Everyone below was given a course free while the site was being tested. Anyone who paid by card keeps what they paid for.
          School pupils, company seats and your own account are not touched. Nothing changes until you press the button.
        </p>
      </header>

      <Table rows={plan.deleteAccounts} caption="Accounts that will be deleted" />
      <Table rows={plan.removeCourses} caption="Accounts kept, free courses removed" showWhy />
      {plan.keptStaff.length > 0 && <Table rows={plan.keptStaff} caption="Staff, kept as they are" />}

      <section className="ad-card ad-danger-zone" aria-labelledby="ad-free-h">
        <h2 className="ad-h2" id="ad-free-h">Danger zone</h2>
        <h3 className="ad-danger-title">Remove all free access</h3>
        <p className="ad-note">
          Deletes {plan.deleteAccounts.length} account{plan.deleteAccounts.length === 1 ? "" : "s"} with everything in them, and removes the free courses from {plan.removeCourses.length} more. This cannot be undone.
        </p>
        <RemoveFreeAccessButton ids={ids} />
      </section>
    </div>
  );
}
