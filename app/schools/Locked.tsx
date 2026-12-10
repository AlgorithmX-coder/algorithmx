import Link from "next/link";
import { cookies } from "next/headers";
import { INVITE_COOKIE, findPendingSchoolInvite } from "@/app/lib/pendingSchoolInvite";
import DeadEnd, { R8_ICON } from "@/app/components/dead-end/DeadEnd";
import SignOut from "./SignOut";

/**
 * What somebody sees when they are signed in but their school has no licence.
 *
 * Deliberately a page and not a redirect. A teacher who has just been sent this
 * link by their head of computing needs to know what happened and what to do
 * about it; bouncing them to a marketing page tells them neither and looks
 * broken. The same choice the AI Cleared admin page makes for a firm.
 *
 * Names no course. This screen is the gate for the classes page and the
 * overview, and a licence buys places that a school
 * spends on whichever of the school courses it likes. Saying "a Cyber Heroes
 * licence" here was wrong for every school that bought something else.
 *
 * The look is the round 8 dead end (landing lab r8-state.html?s=not-teacher):
 * the light house, a lock, and a "Signed in as" strip with the school
 * portal's own Sign out, so somebody on the wrong account can switch.
 *
 * UNLESS THEY HAVE AN INVITATION WAITING (UAT 2026-12-10). A new teacher who
 * made their account from a school's invitation and then signed in by any
 * route but the invitation itself landed here, on a page telling them their
 * school needs a licence it already has. If an invitation is waiting for
 * this address, or was opened in this browser, the page says so instead and
 * its one button goes back to it. The join is still decided there.
 */
export default async function Locked({ email }: { email?: string | null }) {
  const waiting = await findPendingSchoolInvite(email, (await cookies()).get(INVITE_COOKIE)?.value);
  if (waiting) {
    return (
      <DeadEnd
        tone="school"
        lockup="school"
        back={{ href: "/schools", label: "AlgorithmX for Schools" }}
        eyebrow="One more step"
        title={`Finish joining ${waiting.orgName}`}
        glyph="wave"
        pass={{ org: waiting.orgName, role: "Teacher" }}
        actions={
          <Link className="r8-btn" data-case="keep" href={`/schools/join/${encodeURIComponent(waiting.token)}`}>
            Finish joining {waiting.orgName}{R8_ICON.arrow}
          </Link>
        }
        who={{
          label: email ? <>Signed in as <b>{email}</b></> : "Signed in",
          signOut: <SignOut className="r8-signout" />,
        }}
      >
        <p>
          Your account is ready and your invitation is still waiting. One more press adds you to{" "}
          {waiting.orgName}, then you land on your classes.
        </p>
      </DeadEnd>
    );
  }
  return (
    <DeadEnd
      tone="school"
      lockup="school"
      back={{ href: "/schools", label: "AlgorithmX for Schools" }}
      eyebrow="For schools"
      title="This is for schools with a licence"
      glyph="lock"
      actions={
        <Link className="r8-btn" href="/schools">
          See what a school licence includes{R8_ICON.arrow}
        </Link>
      }
      who={{
        label: email ? <>Signed in as <b>{email}</b></> : "Signed in",
        signOut: <SignOut className="r8-signout" />,
      }}
    >
      <p>
        Behind here are your classes, your pupils&rsquo; progress, and the teacher packs that
        carry the whole lesson: the script, the answers, and on some weeks a safeguarding
        briefing written for an adult. They open for staff at a school that holds a licence.
      </p>
      <p>
        If your school has one and you cannot get in, your account is not on it yet. Ask
        whoever set the licence up to add you, or email{" "}
        <a href="mailto:admissions@algorithmx.co.uk">admissions@algorithmx.co.uk</a> and we will sort
        it out.
      </p>
    </DeadEnd>
  );
}
