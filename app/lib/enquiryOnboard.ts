import { prisma } from "@/app/lib/prisma";
import { opsAlert } from "@/app/lib/opsAlert";
import { enquiryKind, roleLabel } from "@/app/lib/schoolEnquiries";
import { teamInbox } from "@/app/lib/enquiryThread";
import { createFirm } from "@/app/lib/aiClearedOps";
import { sendSeatsAdded } from "@/app/lib/aiClearedAdmin";
import { ensureTeamLink, teamJoinUrl } from "@/app/lib/firmTeamLink";
import { normaliseEmail } from "@/app/lib/emailIdentity";
import { planForSeats } from "@/app/lib/stripe";
import { seatsAfterTopUp } from "@/app/lib/cyberSecuredPricing";
import { gbp } from "@/app/lib/invoiceLines";
import { FIRM_ORG } from "@/app/lib/aiCleared";

/**
 * Step 5 of the organisation path (owner, 2026-12-28: "once they have paid
 * it, we can confirm it, and then we'll onboard them"): staff press Onboard
 * on a PAID company invoice in /admin/enquiries/<id>.
 *
 * It does what staff used to do by hand on the Firms page, from the
 * invoice: the company is made with the seats the invoice paid for, its
 * lead gets the welcome email (their sign-in link and the team link), and
 * the company is ticked paid on the day the money arrived. If the lead
 * already runs a company here (a second invoice, more seats), the seats
 * are added to that company instead and the lead gets the seats-added
 * email.
 *
 * Once only: onboardedAt is claimed before anything is made, so a double
 * press or two staff at once cannot add the seats twice. It is handed back
 * only if the company could not be made or topped up at all.
 *
 * Companies only for now. Schools are set up from the Schools tab.
 * Server only.
 */

export type OnboardResult =
  | { ok: true; created: boolean; slug: string; name: string; seats: number; total: number; emailed: boolean }
  | { ok: false; error: string; status: number };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** What is wrong with the Onboard form, or null. */
export function checkOnboard(firmName: string, adminEmail: string): string | null {
  const n = firmName.trim();
  if (n.length < 2) return "Give the company's name.";
  if (n.length > 120) return "Keep the company name under 120 characters.";
  if (!EMAIL.test(adminEmail.trim())) return "Check the email address of the person who runs it.";
  return null;
}

export async function onboardFromInvoice(args: {
  invoiceId: string;
  firmName: string;
  adminEmail: string;
  staffId: string;
  staffName: string;
  origin: string;
}): Promise<OnboardResult> {
  const bad = checkOnboard(args.firmName, args.adminEmail);
  if (bad) return { ok: false, error: bad, status: 400 };
  const inv = await prisma.enquiryInvoice.findUnique({ where: { id: args.invoiceId }, include: { enquiry: { select: { id: true, kind: true, role: true, name: true } } } });
  if (!inv) return { ok: false, error: "That invoice does not exist.", status: 404 };
  if (enquiryKind(inv.enquiry.kind) !== "company") return { ok: false, error: "Schools are set up from the Schools tab for now.", status: 409 };
  if (inv.onboardedAt) return { ok: false, error: "This invoice has already set up their seats.", status: 409 };
  if (inv.status !== "paid") return { ok: false, error: "Mark the invoice paid first. Seats are set up once the money is in.", status: 409 };

  const claimed = await prisma.enquiryInvoice.updateMany({ where: { id: inv.id, status: "paid", onboardedAt: null }, data: { onboardedAt: new Date() } });
  if (!claimed.count) return { ok: false, error: "This invoice has already set up their seats.", status: 409 };

  const firmName = args.firmName.trim();
  const adminEmail = normaliseEmail(args.adminEmail);
  const staffEmail = teamInbox("company");
  const units = inv.units;
  const paid = { paidAt: inv.paidAt ?? new Date(), paidById: args.staffId };

  /* The company to top up: one an earlier invoice on this enquiry set up,
     or one this person already runs. */
  const earlier = await prisma.enquiryInvoice.findFirst({ where: { enquiryId: inv.enquiryId, orgId: { not: null }, id: { not: inv.id } }, orderBy: { onboardedAt: "desc" }, select: { orgId: true } });
  const existing = earlier?.orgId
    ? await prisma.organisation.findFirst({ where: { id: earlier.orgId, ...FIRM_ORG }, select: { id: true, name: true, slug: true, seatsPurchased: true } })
    : (await prisma.seat.findFirst({ where: { email: adminEmail, role: "ADMIN", org: FIRM_ORG }, orderBy: { invitedAt: "asc" }, select: { org: { select: { id: true, name: true, slug: true, seatsPurchased: true } } } }))?.org ?? null;

  let result: { created: boolean; orgId: string; slug: string; name: string; total: number; emailed: boolean };
  try {
    if (existing) {
      await prisma.$transaction([
        prisma.organisation.update({ where: { id: existing.id }, data: { seatsPurchased: { increment: units }, ...paid } }),
        prisma.enquiryInvoice.update({ where: { id: inv.id }, data: { orgId: existing.id } }),
      ]);
      result = { created: false, orgId: existing.id, slug: existing.slug, name: existing.name, total: seatsAfterTopUp(existing.seatsPurchased, units), emailed: true };
    } else {
      const made = await createFirm({
        name: firmName,
        contactName: inv.enquiry.name,
        contactRole: inv.enquiry.role ? roleLabel(inv.enquiry.role, "company") : null,
        plan: planForSeats(units),
        seatsPurchased: units,
        adminEmail,
        origin: args.origin,
        staffName: args.staffName,
        staffEmail,
      });
      result = { created: true, orgId: made.org.id, slug: made.org.slug, name: made.org.name, total: units, emailed: made.emailed };
      /* The company exists from here on, so the claim is never handed back:
         a retry would make a second one. */
      try {
        await prisma.$transaction([
          prisma.organisation.update({ where: { id: made.org.id }, data: paid }),
          prisma.enquiryInvoice.update({ where: { id: inv.id }, data: { orgId: made.org.id } }),
        ]);
      } catch (err) {
        await opsAlert({ what: "A company was set up from an invoice but not linked back to it", detail: { invoiceId: inv.id, orgId: made.org.id, slug: made.org.slug }, error: err });
      }
    }
  } catch (err) {
    console.error("[enquiry-onboard] setup failed", err);
    await prisma.enquiryInvoice.update({ where: { id: inv.id }, data: { onboardedAt: null } }).catch(() => {});
    return { ok: false, error: "The company could not be set up, so nothing was changed. Try again in a moment.", status: 502 };
  }

  if (!result.created) {
    const team = await ensureTeamLink(result.orgId).catch(() => null);
    try {
      await sendSeatsAdded({ to: adminEmail, firmName: result.name, seats: units, total: result.total, origin: args.origin, staffName: args.staffName, staffEmail, teamLink: team ? teamJoinUrl(args.origin, team.token) : null });
    } catch (err) {
      result.emailed = false;
      await opsAlert({ what: "A seats-added email did not send", detail: { firm: result.name, slug: result.slug, adminEmail, seats: units, invoiceId: inv.id }, error: err });
    }
  }

  const seatWord = (n: number) => `${n} Cyber Secured ${n === 1 ? "seat" : "seats"}`;
  const invName = inv.number ? `invoice ${inv.number}` : "the invoice";
  const what = result.created
    ? `Set up ${result.name} with ${seatWord(units)}, from ${invName} (${gbp(inv.totalPence)}).`
    : `Added ${seatWord(units)} to ${result.name} (now ${result.total} in all), from ${invName} (${gbp(inv.totalPence)}).`;
  const mail = result.emailed
    ? result.created
      ? ` The welcome email went to ${adminEmail}, with their sign-in link and the team link for their staff.`
      : ` ${adminEmail} was emailed that the seats are in.`
    : ` The email to ${adminEmail} did not send; open the company page to copy their link.`;
  await prisma.$transaction([
    prisma.enquiryMessage.create({ data: { enquiryId: inv.enquiryId, direction: "note", subject: result.created ? `${result.name} set up` : `Seats added to ${result.name}`, body: what + mail, staffId: args.staffId } }),
    prisma.schoolEnquiry.update({ where: { id: inv.enquiryId }, data: { stage: "onboarded" } }),
  ]).catch((err) => console.error("[enquiry-onboard] note failed", err));

  return { ok: true, created: result.created, slug: result.slug, name: result.name, seats: units, total: result.total, emailed: result.emailed };
}

/** Slugs and names of the companies invoices set up, for the invoice list. */
export async function orgsByIds(ids: string[]): Promise<Map<string, { slug: string; name: string }>> {
  const want = [...new Set(ids.filter(Boolean))];
  if (!want.length) return new Map();
  const rows = await prisma.organisation.findMany({ where: { id: { in: want } }, select: { id: true, slug: true, name: true } });
  return new Map(rows.map((r) => [r.id, { slug: r.slug, name: r.name }]));
}
