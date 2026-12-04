import { auth } from "@/app/lib/auth";
import { isSchoolPupil } from "@/app/lib/pupilAuth";
import { leaveSchoolPortal } from "@/app/schools/signOut.actions";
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
 * Fixed rather than placed in each page's header, because the pupil pages
 * have completely different chromes (a cosmic hub, a matrix terminal, a
 * mono operations desk) and one small pill that carries its own contrast
 * works on all of them without touching any of their layouts.
 *
 * Top right, where Sign out is on every other page (owner, 2026-12-03: the
 * bottom-right "Finished?" card went). A hub whose own header already has
 * Sign out hides this one (pupil-sign-out.css, :has), so there are never
 * two.
 */
export default async function PupilSignOut() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return null;
  if (!(await isSchoolPupil(userId))) return null;

  return (
    <form action={leaveSchoolPortal} className="psout">
      <button type="submit">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="M16 17l5-5-5-5" /><path d="M21 12H9" /></svg>
        <span>Sign out</span>
      </button>
    </form>
  );
}
