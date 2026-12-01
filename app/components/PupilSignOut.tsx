import { auth } from "@/app/lib/auth";
import { isSchoolPupil } from "@/app/lib/pupilAuth";
import { leaveSchoolPortal } from "@/app/schools/signOut.actions";
import { SchoolAtom } from "@/app/schools/SchoolBrand";
import "./pupil-sign-out.css";

/**
 * How a child gets out, on a machine the next child is about to use.
 *
 * There was no way out. A school pupil signs in on a shared classroom
 * machine, and nothing on any screen they can reach signed them out again:
 * /cyberhq had no control, Cyber Explorers had none, the Ops portfolio had
 * none. So the session simply stayed, and the next child to sit down was
 * signed in as the last one. Everything they then played was written into
 * somebody else's progress, and the teacher's dashboard recorded it against
 * the wrong name.
 *
 * Renders for nobody else. A parent's child reaches the same pages, and
 * dropping that family on the school login page would be worse than leaving
 * them alone, so the check is "does this account sit in a class".
 *
 * Fixed rather than placed in each page's header, because the three pupil
 * hubs have three completely different chromes (a cosmic hub, a matrix
 * terminal, a mono operations desk) and one pill that carries its own
 * contrast works on all of them without touching any of their layouts.
 * Bottom right: the top of these pages is already busy, and a child's hand
 * is nearer the bottom of a tablet.
 */
export default async function PupilSignOut() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return null;
  if (!(await isSchoolPupil(userId))) return null;

  return (
    <form action={leaveSchoolPortal} className="psout">
      <SchoolAtom size={44} idPrefix="psout" />
      <span className="psout-t">
        <b>Finished?</b>
        <span>Sign out so the next person can sign in.</span>
      </span>
      <button type="submit">Sign out</button>
    </form>
  );
}
