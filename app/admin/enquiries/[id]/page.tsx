import Link from "next/link";
import { notFound } from "next/navigation";
import { staffPage } from "@/app/lib/staffPage";
import { defaultSubject, getEnquiry, stageLabel } from "@/app/lib/enquiryThread";
import { EnquiriesIcon } from "../../icons";
import EnquiryThread from "../EnquiryThread";
import InvoicePanel from "../InvoicePanel";
import { invoicesReady, londonToday, paidViaLabel, syncOpenInvoices } from "@/app/lib/enquiryInvoices";
import { orgsByIds } from "@/app/lib/enquiryOnboard";

/* /admin/enquiries/[id]: one enquiry. Who they are, what they asked, and
 * the conversation with them: staff reply from here, and paste the
 * enquirer's emailed answers in so it all reads in one place (owner,
 * 2026-12-28). Invoices are sent from here too; onboarding will follow.
 * Styling in ../../admin.css. */
export const dynamic = "force-dynamic";

const KIND_WORD = { school: "School", company: "Company" } as const;

export default async function AdminEnquiryPage({ params }: { params: Promise<{ id: string }> }) {
  if (!(await staffPage())) return null;
  const { id } = await params;
  /* Catch up on any invoice paid or cancelled in Stripe since this page
     last opened, in case a webhook went missing. */
  await syncOpenInvoices(id);
  const e = await getEnquiry(id);
  if (!e) notFound();
  const orgs = await orgsByIds(e.invoices.map((i) => i.orgId));

  const when = (d: Date) =>
    new Date(d).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" });
  const day = (d: Date) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/London" });
  const lastOut = [...e.messages].reverse().find((m) => m.direction === "out");

  return (
    <div className="ad-page" data-section="enquiries">
      <p className="ad-back"><Link href="/admin/enquiries">All enquiries</Link></p>
      <header className="ad-head">
        <span className="ad-eyebrow enquiries"><EnquiriesIcon /> {KIND_WORD[e.kind]} enquiry</span>
        <h1 className="ad-h1">{e.org}</h1>
        <div className="ad-head-chips">
          <span className={`ad-chip ${e.handledAt ? "neutral" : e.stage === "new" ? "trial" : "paid"}`}>{e.handledAt ? "Done" : stageLabel(e.stage)}</span>
        </div>
        <dl className="ad-facts">
          <div className="ad-fact"><dt>Who</dt><dd>{e.name}<small>{e.role}</small></dd></div>
          <div className="ad-fact"><dt>Email</dt><dd><a href={`mailto:${e.email}`}>{e.email}</a></dd></div>
          {e.phone && <div className="ad-fact"><dt>Phone</dt><dd><a href={`tel:${e.phone.replace(/[^\d+]/g, "")}`}>{e.phone}</a></dd></div>}
          <div className="ad-fact"><dt>{e.kind === "company" ? "Size" : "Stage and size"}</dt><dd>{[e.phase, e.size].filter(Boolean).join(" · ")}</dd></div>
          <div className="ad-fact"><dt>Came</dt><dd>{when(e.createdAt)}</dd></div>
        </dl>
      </header>

      <EnquiryThread
        enquiryId={e.id}
        name={e.name}
        email={e.email}
        firstMessage={e.message}
        firstWhen={when(e.createdAt)}
        defaultSubject={lastOut?.subject || defaultSubject(e.org)}
        items={e.messages.map((m) => ({ id: m.id, direction: m.direction, subject: m.subject, body: m.body, when: when(m.createdAt) }))}
      />

      <InvoicePanel
        enquiryId={e.id}
        kind={e.kind}
        org={e.org}
        email={e.email}
        ready={invoicesReady()}
        today={londonToday()}
        invoices={e.invoices.map((i) => ({
          id: i.id,
          number: i.number,
          status: i.status,
          totalPence: i.totalPence,
          units: i.units,
          sentTo: i.sentTo,
          hostedUrl: i.hostedUrl,
          pdfUrl: i.pdfUrl,
          sent: day(i.createdAt),
          due: i.dueAt ? day(i.dueAt) : "",
          paid: i.paidAt ? day(i.paidAt) : "",
          paidVia: paidViaLabel(i.paidVia),
          onboarded: i.onboardedAt ? day(i.onboardedAt) : "",
          orgSlug: orgs.get(i.orgId)?.slug ?? "",
          orgName: orgs.get(i.orgId)?.name ?? "",
        }))}
      />
    </div>
  );
}
