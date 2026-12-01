import Link from "next/link";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { headers } from "next/headers";
import { auth } from "@/app/lib/auth";
import { getSchoolContext } from "@/app/lib/schoolClasses";
import { getClassProgress } from "@/app/lib/classProgress";
import { shownNames } from "@/app/lib/pupilName";
import PortalShell, { SP_BACK } from "@/app/components/school-portal/PortalShell";
import SchoolNav from "../../../SchoolNav";
import Locked from "../../../teach/Locked";
import { closedScreen } from "../../../closedScreen";
import { wordsFor } from "../../../words";
import { courseLook } from "@/app/components/school-house/courseArt";
import CardSheet from "./CardSheet";
import PrintButton from "./PrintButton";
import "./cards.css";

/**
 * Login cards: a sheet to print, cut up and hand out.
 *
 * THE PROBLEM THIS SOLVES. A teacher reads a seven character code off a
 * screen to thirty children, spelling it twice, while the ones who typed it
 * wrong put their hands up. The class link removed the typing for anyone on
 * a class machine, and this removes it for everybody else: the address is on
 * the card, in the child's hand, with their own name at the top of it.
 *
 * NOTHING SECRET IS PRINTED. A card carries a first name, plus the start of
 * the family name (a letter, or as few as tell them apart) only when two
 * children in the class share that first name, so the two Toms get two
 * different cards. Then the class address and what to tap. It does not carry the picture password,
 * cannot be made to carry it, and does not hint at it: the pictures are
 * stored hashed and the child chooses them on first sign-in. A sheet of these
 * left on a desk gives away a first name and a code that was on the board
 * all lesson.
 *
 * It is a page rather than a PDF on purpose. Every school machine can print
 * a web page, the browser's own dialog is the one teachers already know, and
 * nothing has to be generated, stored or cleaned up afterwards. The print
 * rules live in cards.css.
 */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Login cards | AlgorithmX",
  robots: { index: false, follow: false, nocache: true },
};

export default async function LoginCardsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ who?: string }>;
}) {
  const { id } = await params;
  /* Mid-year, a teacher wants the three children who joined in January, not
     another thirty cards for the ones who are already in. */
  const { who } = await searchParams;
  const onlyNew = who === "new";

  // GATE
  /* The same gate as the class page itself, re-checked here rather than
     assumed. This is a list of children's names: the page that drew the
     link to it is not a gate on it. */
  const session = await auth();
  if (!session?.user?.id) {
    redirect(`/schools/login?callbackUrl=${encodeURIComponent(`/schools/classes/${id}/cards`)}`);
  }
  const school = await getSchoolContext(session.user.id);
  if (!school) return <Locked email={session.user.email} />;
  const closed = closedScreen(school);
  if (closed) return closed;

  /* Scoped to this teacher's own school inside the query, so a class id from
     another school comes back as not found. */
  const klass = await getClassProgress(school.scope, id);
  if (!klass) notFound();

  const w = wordsFor(school.kind);
  const host =
    (await headers()).get("x-forwarded-host") ?? (await headers()).get("host") ?? "algorithmx.io";
  const archived = klass.archivedAt !== null;

  const everyone = klass.pupils;
  /* What each child is called on their card, worked out over the WHOLE
     class even when only the new cards are printed: the Tom who joined in
     January still has to be told apart from the Tom already there. */
  const label = shownNames(everyone);
  /* Alphabetical here, unlike the class page. That page is a list of who to
     go and stand next to; this is a stack of cards to hand out down a
     register, and a register is in name order. */
  const shown = [...(onlyNew ? everyone.filter((p) => !p.signedIn) : everyone)].sort(
    (a, b) =>
      a.fullName.localeCompare(b.fullName) ||
      /* two of one name: (1) before (2) */
      (label.get(a.id) ?? "").localeCompare(label.get(b.id) ?? "", undefined, { numeric: true }),
  );
  const waiting = everyone.filter((p) => !p.signedIn).length;
  const link = `${host}/c/${klass.code}`;

  return (
    <PortalShell nav={<SchoolNav school={school} current="classes" />}>
      {/* Ten cards to a sheet: the margin belongs to this page alone. Written
          here and not in cards.css, because a stylesheet stays loaded after
          you navigate away and @page cannot be scoped to a class. */}
      <style>{"@page{size:A4 portrait;margin:8mm}"}</style>
      <header className="sp-head" data-noprint="">
        <div className="copy">
          <Link href={`/schools/classes/${id}`} className="sp-back">
            {SP_BACK}
            <span>Back to the {w.group}</span>
          </Link>
          <span className="sp-eyebrow">
            <i />
            <span>{school.orgName}</span> &middot; <b>Login cards</b>
          </span>
          <h1>{klass.className}</h1>
          <div className="sp-chips">
            <span className="sp-chip">{klass.courseName}</span>
            {klass.yearGroup ? <span className="sp-chip">{w.yearLabel} {klass.yearGroup}</span> : null}
          </div>
        </div>
        {!archived && shown.length > 0 && <PrintButton />}
      </header>

      <div className="axcards">

        {archived ? (
          /* An archived class's code is refused at both pupil gates, so a
             card printed from one would send a child to a page that turns
             them away. Better to print nothing than to hand out thirty
             dead cards. */
          <p className="sp-panel none">
            <b>This {w.group}&rsquo;s year has ended, so there are no cards to print.</b>
            The {w.group} code has stopped working and nobody in it can sign in, which is what
            ending a year means. Put the {w.group} back from its own page and the cards work
            again.
          </p>
        ) : everyone.length === 0 ? (
          <p className="sp-panel none">
            <b>Nobody is in this {w.group} yet.</b>
            Paste your register into the {w.group} page and the cards appear here.
          </p>
        ) : (
          <>
            <div className="sp-panel how" data-seam="">
              <h3>Print, cut along the dashed lines, hand them out</h3>
              <p>
                Ten cards to a sheet. Each one has the {w.person}&rsquo;s name on it and the
                address that opens straight on the list of names, so nothing has to be typed and
                nobody has to remember the code.
              </p>
              <p>
                <b>There is no password on a card.</b> The first time a {w.person} signs in they
                choose three pictures themselves, and only they know them. If one forgets, clear
                their pictures from the {w.group} page and they choose again.
              </p>
              <p>
                The {w.group} code is <code>{klass.code}</code>, for anyone who arrives the long
                way round.
              </p>
            </div>

            <div className="sp-tabs" data-noprint="" role="group" aria-label="Which cards">
              <Link
                href={`/schools/classes/${id}/cards`}
                aria-current={onlyNew ? undefined : "true"}
              >
                All {everyone.length}
              </Link>
              <Link
                href={`/schools/classes/${id}/cards?who=new`}
                aria-current={onlyNew ? "true" : undefined}
              >
                Not signed in yet ({waiting})
              </Link>
            </div>

            {shown.length === 0 ? (
              <p className="sp-panel none">
                <b>Everybody in this {w.group} has signed in already.</b>
                There are no new cards to print. Switch to all {everyone.length} if somebody has
                lost theirs.
              </p>
            ) : (
              <CardSheet
                pupils={shown.map((p) => ({ id: p.id, name: label.get(p.id) ?? p.name }))}
                link={link}
                className={klass.className}
                courseName={klass.courseName}
                lockup={courseLook(klass.courseSlug).lockup}
                code={klass.code}
                groupWord={w.Group}
              />
            )}
          </>
        )}
      </div>
    </PortalShell>
  );
}
