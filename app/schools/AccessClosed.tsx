import DeadEnd from "@/app/components/dead-end/DeadEnd";
import SchoolSwitcher from "./SchoolSwitcher";
import SignOut from "./SignOut";
import type { SchoolChoice } from "@/app/lib/schoolChoice";

/**
 * What a teacher sees once staff close their school's access via the
 * admin portal's "Revoke" action. Distinct from TrialEnded: this is a
 * deliberate staff action, not a trial running its natural course.
 *
 * The same dead end as Locked, so every page that turns a teacher away looks
 * like one product.
 */
export default function AccessClosed({
  orgName,
  schools = [],
  currentOrgId = "",
}: {
  orgName: string;
  schools?: SchoolChoice[];
  currentOrgId?: string;
}) {
  return (
    <DeadEnd
      tone="school"
      lockup="school"
      eyebrow="Access closed"
      title="This account’s access has been closed"
      glyph="lock"
      who={{ label: <b>{orgName}</b>, signOut: <SignOut className="r8-signout" /> }}
    >
      <p>
        {orgName}&rsquo;s access to AlgorithmX has been closed. If you believe this
        is a mistake, email{" "}
        <a href="mailto:admissions@algorithmx.co.uk">admissions@algorithmx.co.uk</a>.
      </p>
      {/* A closed account takes over the screen, so anybody who also
          belongs to a working school needs the way out right here. */}
      <SchoolSwitcher schools={schools} currentOrgId={currentOrgId} />
    </DeadEnd>
  );
}
