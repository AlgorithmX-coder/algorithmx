import Link from "next/link";
import DeadEnd, { R8_ICON } from "@/app/components/dead-end/DeadEnd";
import SchoolSwitcher from "./SchoolSwitcher";
import SignOut from "./SignOut";
import type { SchoolChoice } from "@/app/lib/schoolChoice";

/**
 * What a trial teacher sees once their staff-granted trial window closes.
 *
 * Deliberately a page and not a redirect, same reasoning as Locked: a
 * teacher who was shown this during a sales trial needs to know what
 * happened and what to do next, not land somewhere that looks broken.
 *
 * IT TAKES OVER THE WHOLE SCREEN, which is why the switcher is on it. This
 * notice is where the wrong-school bug surfaced: a lapsed school&rsquo;s
 * trial notice shown while a working school sat behind it, with no way to
 * reach the working one. The choice now prefers a live school, and if
 * somebody still lands here with another school available, the way out is
 * on the page rather than in a support email.
 */
export default function TrialEnded({
  orgName,
  trialExpiresAt,
  schools = [],
  currentOrgId = "",
}: {
  orgName: string;
  trialExpiresAt: Date;
  schools?: SchoolChoice[];
  currentOrgId?: string;
}) {
  const day = trialExpiresAt.toLocaleDateString("en-GB", { day: "numeric", month: "long" });
  return (
    <DeadEnd
      tone="school"
      lockup="school"
      eyebrow="Trial"
      title="Your trial has ended"
      glyph="lock"
      actions={
        <Link className="r8-btn" href="/schools">
          See what a licence includes{R8_ICON.arrow}
        </Link>
      }
      who={{ label: <b>{orgName}</b>, signOut: <SignOut className="r8-signout" /> }}
    >
      <p>
        {orgName}&rsquo;s trial ended on {day}. Everything you tried stays
        exactly as it was; a licence picks straight back up from here.
      </p>
      <p>
        To carry on, email{" "}
        <a href="mailto:admissions@algorithmx.co.uk">admissions@algorithmx.co.uk</a> and we will set
        up a licence for {orgName}.
      </p>
      <SchoolSwitcher schools={schools} currentOrgId={currentOrgId} />
    </DeadEnd>
  );
}
