import { staffPage } from "@/app/lib/staffPage";
import { listEnquiries } from "@/app/lib/schoolEnquiries";
import { EnquiriesIcon } from "../icons";
import { Kpis } from "../bits";
import EnquiriesPanel from "./EnquiriesPanel";

/* /admin/enquiries: everyone who has asked to buy and is not an
 * individual. Schools (and the clubs, groups and providers that come in
 * through the schools form) and companies from the /corporate form, in one
 * working list (owner, 2026-12-28). Every one of them goes the same way:
 * enquiry, conversation, invoice, paid, onboard. Until 2026-12-28 school
 * enquiries sat on /admin/schools and company ones were only ever emailed.
 * The red number on the nav is the enquiries nobody has ticked off. */
export const dynamic = "force-dynamic";

export default async function AdminEnquiriesPage() {
  if (!(await staffPage())) return null;
  const enquiries = await listEnquiries({ handled: false });
  const schools = enquiries.filter((e) => e.kind === "school").length;
  const companies = enquiries.length - schools;
  const day = (d: Date) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

  return (
    <div className="ad-page" data-section="enquiries">
      <header className="ad-head ad-head-split">
        <span className="ad-eyebrow enquiries"><EnquiriesIcon /> Enquiries</span>
        <h1 className="ad-h1">
          <span className="ad-h1-num">{enquiries.length}</span> enquir{enquiries.length === 1 ? "y" : "ies"} waiting
        </h1>
        <Kpis
          items={[
            { label: "From schools", value: schools, sub: "schools, clubs and groups", tone: schools > 0 ? "warn" : undefined },
            { label: "From companies", value: companies, sub: "the companies page", tone: companies > 0 ? "warn" : undefined },
          ]}
        />
      </header>

      <EnquiriesPanel
        enquiries={enquiries.map((e) => ({
          id: e.id,
          kind: e.kind,
          name: e.name,
          email: e.email,
          phone: e.phone,
          school: e.school,
          role: e.role,
          phase: e.phase,
          size: e.size,
          message: e.message,
          emailed: e.emailed,
          stage: e.stage,
          came: day(e.createdAt),
        }))}
      />
    </div>
  );
}
