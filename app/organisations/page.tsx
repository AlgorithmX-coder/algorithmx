import { redirect } from "next/navigation";
import { ORG_CARD_CHECKOUT_OPEN } from "@/app/lib/launchSwitch";

/**
 * /organisations was a 404 while /organisations/buy existed.
 *
 * Nothing in the entire site linked to the buy page: the only references to
 * it anywhere were Stripe's own success and cancel URLs. So the one card
 * checkout we have could be reached only by somebody who had been sent the
 * full path by hand, and the obvious shorter URL, the one a person types or
 * a colleague passes on, returned not found.
 *
 * A redirect rather than a landing page of its own. A second marketing page
 * for organisations is a real piece of work with real copy decisions in it,
 * and this is not that: it is the missing front door, so the address works.
 *
 * Since 2026-12-28 (owner) clubs, providers and other learning groups are
 * treated as schools: while card buying is off they land on the schools
 * enquiry form.
 */
export default function OrganisationsPage() {
  redirect(ORG_CARD_CHECKOUT_OPEN ? "/organisations/buy" : "/schools#enquiry");
}
