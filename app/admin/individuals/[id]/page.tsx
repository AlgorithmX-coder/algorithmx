import { staffPage } from "@/app/lib/staffPage";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import { getIndividual, listPayments } from "@/app/lib/individualOps";
import { IndividualsIcon } from "../../icons";
import { courseColor } from "../../courseColors";
import { displayCourseName } from "../../courseNames";
import { Fresh, Kpis, initialOf } from "../../bits";
import { consumerCourse, formatPence } from "@/app/lib/consumerCatalogue";
import RefundCourseButton from "./RefundCourseButton";
import RevokeEntitlementButton from "./RevokeEntitlementButton";
import DeleteIndividualButton from "./DeleteIndividualButton";
import { auth } from "@/app/lib/auth";
import { individualDeleteStatus } from "@/app/lib/individualDelete";

/* /admin/individuals/[id]: one person - their courses, how they got
 * each one, and any family children on their account. Styling in
 * ../../admin.css. */
export const dynamic = "force-dynamic";

const SOURCE_LABEL: Record<string, string> = { PURCHASE: "Bought", MANUAL: "Free / staff-granted", BUNDLE: "Bundle" };

export default async function AdminIndividualPage({ params }: { params: Promise<{ id: string }> }) {
  if (!(await staffPage())) return null;
  const { id } = await params;
  const person = await getIndividual(id);
  if (!person) notFound();
  const payments = await listPayments(person.id);
  const session = await auth();
  const { refusal, notice } = await individualDeleteStatus(person.id, session?.user?.id ?? "");

  const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—");

  return (
    <div className="ad-page" data-section="individuals">
      <p className="ad-back"><Link href="/admin/individuals">All individuals</Link></p>
      <header className="ad-head">
        <span className="ad-eyebrow individuals"><IndividualsIcon /> Individual</span>
        <div className="ad-who ad-who-lg">
          <span className="ad-ava" aria-hidden="true">{initialOf(person.name ?? person.email)}</span>
          <h1 className="ad-h1">{person.name ?? person.email}</h1>
        </div>
        <dl className="ad-facts">
          <div className="ad-fact">
            <dt>{person.name ? "Email" : "Name"}</dt>
            <dd>{person.name ? <a href={`mailto:${person.email}`}>{person.email}</a> : "No name on file"}</dd>
          </div>
          <div className="ad-fact"><dt>Signed up</dt><dd>{day(person.createdAt)}</dd></div>
          <div className="ad-fact"><dt>Last active</dt><dd><Fresh at={person.lastActive}>{day(person.lastActive)}</Fresh></dd></div>
        </dl>
        <Kpis
          items={[
            { label: "Courses", value: person.products.length },
            { label: "Children", value: person.children.length },
          ]}
        />
      </header>

      <section className="ad-card ad-table-wrap">
        <div className="ad-panel-head">
          <h2 className="ad-h2">Courses <span className="ad-n">{person.products.length}</span></h2>
        </div>
        <table className="ad-table ad-list">
          <thead>
            <tr><th>Course</th><th>How they got it</th><th>Granted</th><th><span className="ad-sr">Actions</span></th></tr>
          </thead>
          <tbody>
            {person.products.map((p) => (
              <tr key={p.slug}>
                <td className="ad-cell-main"><span className="ad-course" style={{ "--c": courseColor(p.name) } as CSSProperties}>{displayCourseName(p.name)}</span></td>
                <td data-label="How they got it">{SOURCE_LABEL[p.source] ?? p.source}</td>
                <td data-label="Granted"><span className="ad-date">{day(p.grantedAt)}</span></td>
                <td className="ad-wide ad-num"><RevokeEntitlementButton userId={person.id} productSlug={p.slug} courseName={displayCourseName(p.name)} /></td>
              </tr>
            ))}
            {person.products.length === 0 && <tr><td colSpan={4} className="ad-empty">No courses.</td></tr>}
          </tbody>
        </table>
      </section>

      {payments.length > 0 && (
        <section className="ad-card ad-table-wrap">
          <div className="ad-panel-head">
            <h2 className="ad-h2">Payments <span className="ad-n">{payments.length}</span></h2>
          </div>
          <table className="ad-table ad-list">
            <thead>
              <tr><th>Course</th><th>Paid</th><th>Date</th><th><span className="ad-sr">Actions</span></th></tr>
            </thead>
            <tbody>
              {payments.map((p) => {
                const name = consumerCourse(p.slug)?.name ?? p.slug;
                return (
                  <tr key={p.id}>
                    <td className="ad-cell-main"><span className="ad-course" style={{ "--c": courseColor(name) } as CSSProperties}>{name}</span></td>
                    <td data-label="Paid">{formatPence(p.amountPence)}</td>
                    <td data-label="Date"><span className="ad-date">{day(p.purchasedAt)}</span></td>
                    <td className="ad-wide ad-num">
                      {p.refundedAt ? <>Refunded {day(p.refundedAt)}</> : <RefundCourseButton purchaseId={p.id} courseName={name} amount={formatPence(p.amountPence)} />}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      )}

      {person.children.length > 0 && (
        <section className="ad-card ad-table-wrap">
          <div className="ad-panel-head">
            <h2 className="ad-h2">Children <span className="ad-n">{person.children.length}</span></h2>
          </div>
          <table className="ad-table ad-list">
            <thead>
              <tr><th>Child</th></tr>
            </thead>
            <tbody>
              {person.children.map((c) => (
                <tr key={c.id}>
                  <td className="ad-cell-main">
                    <div className="ad-who">
                      <span className="ad-ava" aria-hidden="true">{initialOf(c.name)}</span>
                      <b>{c.name}</b>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {/* Last on the page, away from the everyday Revoke buttons. A
          paying customer needs an extra tick; anyone who cannot be deleted
          here sees the reason in place of the confirm box. See DeleteIndividualButton. */}
      <section className="ad-card ad-danger-zone" aria-labelledby="ad-danger-zone-h">
        <h2 className="ad-h2" id="ad-danger-zone-h">Danger zone</h2>
        <h3 className="ad-danger-title">Delete this account</h3>
        <p className="ad-note">Removes the account and everything in it: courses, progress and any child profiles. This cannot be undone.</p>
        <DeleteIndividualButton userId={person.id} email={person.email} refusal={refusal} notice={notice} />
      </section>
    </div>
  );
}
