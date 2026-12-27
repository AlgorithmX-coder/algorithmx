import Link from "next/link";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { headers } from "next/headers";
import { auth } from "@/app/lib/auth";
import { getSchoolContext, listClasses, planWholeClassMove } from "@/app/lib/schoolClasses";
import { listStaff, whoAddsPlaces } from "@/app/lib/schoolHead";
import { getClassProgress } from "@/app/lib/classProgress";
import PortalShell, { SP_BACK, SP_CORNERS, SP_GO } from "@/app/components/school-portal/PortalShell";
import { CodeKeys } from "@/app/components/school-house/SchoolHouse";
import { courseLook } from "@/app/components/school-house/courseArt";
import { SchoolAtom } from "@/app/schools/SchoolBrand";
import CourseLockup from "@/app/components/CourseLockup";
import { initials } from "../../initials";
import Image from "next/image";
import type { CSSProperties } from "react";
import MoveWholeClass from "./MoveWholeClass";
import ReviewForm from "./ReviewForm";
import Locked from "../../Locked";
import { closedScreen } from "../../closedScreen";
import AddPupils from "./AddPupils";
import ClassStrip from "./ClassStrip";
import RemovePupil from "./RemovePupil";
import EditPupil from "./EditPupil";
import EditClass from "./EditClass";
import { shownNames } from "@/app/lib/pupilName";
import ClassLink from "./ClassLink";
import SchoolNav from "../../SchoolNav";
import { wordsFor } from "../../words";
import { MILESTONES, getCertificateUrl } from "@/app/lib/certificates";
import { courseSlugsFor } from "@/app/lib/schoolStages";
import { ExtensionsNote, TeacherPackPanel } from "./TeacherPacks";
import { archiveClassAction, handOverClassAction, movePupilAction, resetPicturesAction, unarchiveClassAction } from "../class.actions";

/**
 * One class: who is in it, how they are getting on, and the jobs a teacher
 * does mid-lesson.
 *
 * Ordered by who needs the teacher rather than alphabetically. A register is
 * in name order; this is a list of who to go and stand next to.
 *
 * Drawn in the light house (PortalShell, school-portal.css). How children
 * get in is said ONCE, in the Getting in panel: it used to be said four
 * times, by the board card, the code slab, the Add pupils lede and the
 * empty state.
 */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Class | AlgorithmX",
  robots: { index: false, follow: false, nocache: true },
};

/* The highest milestone a pupil has reached, or null. Same arithmetic as
   getAchievedMilestones: completed weeks counted against the milestone,
   not the furthest week touched. */
const CERT_WEEKS = [...MILESTONES].map((m) => m.week).sort((a, b) => b - a);

const WHEN = (d: Date | null) =>
  !d ? "" : new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

export default async function ClassPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    move?: string;
    left?: string;
    bulk?: string;
    moved?: string;
    spent?: string;
    sent?: string;
    handed?: string;
  }>;
}) {
  const { id } = await params;
  /* How the last move went, handed back by movePupilAction. A plain form
     post has nowhere else to put an outcome, and a refused move that said
     nothing would read as the product being broken. The bulk move uses the
     same trick: `bulk` lands back on the class that did not move, `moved`
     and `spent` land on the one the children arrived in. */
  const {
    move,
    left: placesLeftAfterRefusal,
    bulk,
    moved: movedHere,
    spent: placesSpentMoving,
    sent: sentAway,
    handed,
  } = await searchParams;

  // ── GATE ─────────────────────────────────────────────────────────
  const session = await auth();
  if (!session?.user?.id) {
    redirect(`/schools/login?callbackUrl=${encodeURIComponent(`/schools/classes/${id}`)}`);
  }
  const school = await getSchoolContext(session.user.id);
  if (!school) return <Locked email={session.user.email} />;
  const closed = closedScreen(school);
  if (closed) return closed;

  /* Scoped to this teacher's own school inside the query. A class id from
     another school comes back as not found, which is safer and also true. */
  const klass = await getClassProgress(school.scope, id);
  if (!klass) notFound();

  /* Somewhere to move a child TO. Every live class in the school counts,
     including another teacher's, because that is what September is: a
     whole year group moving up at once. */
  const others = (await listClasses({ orgId: school.orgId })).filter((c) => c.id !== id);

  /* The same September move, priced for the whole class at once. Worked out
     before anything is pressed, because a teacher finding out the cost of
     the twenty-ninth child after twenty-eight moves is how the one-at-a-time
     version failed. */
  const plan = await planWholeClassMove({ scope: school.scope, fromClassId: id });

  /* Who this class could be handed to: everybody on the staff but the person
     who has it. Names only, and nobody to offer at a school of one. */
  const colleagues = (await listStaff(school.orgId)).filter((p) => p.userId !== klass.teacherId);

  const w = wordsFor(school.kind);
  /* The host as the browser asked for it, so the link on the board is the
     one the school actually uses rather than a domain in a config file. */
  const host = (await headers()).get("x-forwarded-host") ?? (await headers()).get("host") ?? "algorithmx.io";
  const left = school.seatsPurchased - school.seatsUsed;
  /* Who to ask when the shared pool runs dry: the lead, for a teacher; us,
     for the lead. Fetched only when it could be needed. */
  const asker = left <= 5 ? await whoAddsPlaces(school.orgId, session.user.id, wordsFor(school.kind).noun) : null;
  /* An archived class is last year's. Both pupil sign-in gates filter it
     out, so the code on the cards no longer works and nobody in it can get
     in. Everything below that depends on the class being live is hidden
     rather than left to fail quietly. */
  const archived = klass.archivedAt !== null;
  const endedOn = klass.archivedAt
    ? new Date(klass.archivedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })
    : null;
  const waiting = klass.pupils.filter((p) => !p.signedIn).length;
  const someone = klass.pupils.length > 0;
  /* What each child is called on the pick list and their card. Two of one
     name are told apart there by a number, and the teacher has to know which
     is which. */
  const shown = shownNames(klass.pupils);
  /* Who picks their name, in this organisation's words: "Children" for a
     school, as the brief wrote it, "Young people" for a youth project. */
  const Who = school.kind === "SCHOOL" ? "Children" : w.people.charAt(0).toUpperCase() + w.people.slice(1);
  /* Cyber Heroes only: the milestones are its weeks, and a certificate
     saying "of 20 weeks" on an Explorers class would be a lie. */
  const certificateWeekFor = (done: number): number | null =>
    klass.courseSlug === "cyber-heroes" ? CERT_WEEKS.find((wk) => done >= wk) ?? null : null;

  /* The sentence each review frame says (ReviewForm.tsx), in this
     customer's own words. */
  const headcount = `${klass.pupils.length} ${klass.pupils.length === 1 ? w.person : w.people}`;
  const look = courseLook(klass.courseSlug);
  const share = klass.weeksCount > 0 ? (n: number) => `${Math.round((n / Math.max(klass.pupils.length, 1)) * 100)}%` : () => "0%";
  const anyBanner = Boolean(sentAway || handed || move === "full" || move === "spent" || movedHere || bulk === "full" || bulk === "failed" || move === "failed");

  return (
    <PortalShell
      nav={<SchoolNav school={school} current="classes" />}
    >
      <header className="sp-head" data-art="" style={{ "--a": look.accent, "--a2": look.accent2 } as CSSProperties}>
        <div className="art" aria-hidden="true"><Image src={look.art} alt="" fill sizes="520px" priority style={{ objectPosition: look.pos }} /></div>
        <div className="copy">
          <Link href="/schools/classes" className="sp-back">
            {SP_BACK}
            <span>All {w.groups}</span>
          </Link>
          <span className="sp-eyebrow">
            <i />
            <span>{school.orgName}</span>
          </span>
          <span className="sp-lockline" role="img" aria-label={klass.courseName}><CourseLockup id={look.lockup} tone="sand" size={0.92} /></span>
          <h1>{klass.className}</h1>
          <div className="sp-chips">
            {klass.yearGroup ? <span className="sp-chip">{w.yearLabel} {klass.yearGroup}</span> : null}
            <span className="sp-chip">
              {klass.pupils.length} {klass.pupils.length === 1 ? w.person : w.people}
            </span>
            {archived && <span className="sp-chip" data-kind="ended">Year ended</span>}
          </div>
        </div>
        {/* The sheet to hand upwards. Offered even on an empty class,
            because the page it leads to says so itself, and offered on
            an archived one on purpose: the week after a year ends is
            exactly when somebody asks what the children did. */}
        <div className="sp-acts">
          {someone && !archived && (
            <Link href={`/schools/classes/${id}/cards`} className="sp-btn" data-kind="ghost">Login cards</Link>
          )}
          <Link href={`/schools/classes/${id}/report`} className="sp-btn" data-kind="ghost">Report</Link>
          {/* UAT 12-21: the handover panel sits under the whole roster, so a
              teacher with thirty pupils never scrolled far enough to see it.
              This is the way to it from the top of the page. */}
          <a href="#hand-over" className="sp-btn" data-kind="ghost">Hand over</a>
        </div>
      </header>

      {anyBanner && (
        <div className="sp-banners">
          {handed === "yes" && (
            <p className="sp-banner" data-tone="ok" role="status">
              <b>Handed over.</b> This {w.group} now belongs to somebody else, and the codes and cards still work.
            </p>
          )}
          {handed === "no" && (
            <p className="sp-banner" data-tone="err" role="alert">
              <b>That {w.group} could not be handed over.</b> They may no longer be on the staff. Try again.
            </p>
          )}
          {sentAway && (
            <p className="sp-banner" data-tone="ok" role="status">
              <b>
                {sentAway} {Number(sentAway) === 1 ? w.person : w.people} moved to a colleague&rsquo;s {w.group}.
              </b>{" "}
              {Number(placesSpentMoving) > 0
                ? `That used ${placesSpentMoving} more place${placesSpentMoving === "1" ? "" : "s"}.`
                : "No extra places were used."}
            </p>
          )}
          {move === "full" && (
            <p className="sp-banner" data-tone="err" role="alert">
              <b>That move needs another place and you have {placesLeftAfterRefusal ?? 0} left.</b>{" "}
              Moving a {w.person}{" "}
              to a {w.group} on a different course spends a place, because a place is one {w.person}{" "}
              on one course. Moving between {w.groups} on the same course is still free. To buy more,
              write to <a href="mailto:admissions@algorithmx.co.uk">admissions@algorithmx.co.uk</a>.
            </p>
          )}
          {move === "spent" && (
            <p className="sp-banner" data-tone="ok" role="status">
              <b>Moved, and that used another place.</b> The new {w.group} runs a different course,
              and a place is one {w.person} on one course. They keep the course they were on as well.
            </p>
          )}

          {/* The whole-class move, landing on the class the children arrived
              in. Nothing else on this screen proves thirty moves happened, and
              a teacher who has just spent thirty places should be told so in
              the same breath. */}
          {movedHere && (
            <p className="sp-banner" data-tone="ok" role="status">
              <b>
                {movedHere} {Number(movedHere) === 1 ? w.person : w.people} moved into this {w.group}.
              </b>{" "}
              {Number(placesSpentMoving) > 0
                ? `That used ${placesSpentMoving} more place${placesSpentMoving === "1" ? "" : "s"}, because this ${w.group} runs a different course and a place is one ${w.person} on one course. They keep the course they were on as well.`
                : `No extra places: this ${w.group} runs the same course they were already on.`}{" "}
              Their old {w.group} is empty now, so end its year when you are ready.
            </p>
          )}
          {bulk === "full" && (
            <p className="sp-banner" data-tone="err" role="alert">
              <b>
                Moving this whole {w.group} needs more places than you have left (
                {placesLeftAfterRefusal ?? 0}).
              </b>{" "}
              Nobody was moved: it is all or nothing, so you cannot end up with half the {w.group} on
              a course you have not paid for. To buy more places, write to{" "}
              <a href="mailto:admissions@algorithmx.co.uk">admissions@algorithmx.co.uk</a>.
            </p>
          )}
          {bulk === "failed" && (
            <p className="sp-banner" data-tone="err" role="alert">
              <b>That {w.group} could not be moved.</b> The {w.group} you picked may have had its year
              ended since this page loaded. Try again.
            </p>
          )}
          {move === "failed" && (
            <p className="sp-banner" data-tone="err" role="alert">
              <b>That {w.person} could not be moved.</b> The {w.group} you picked may have had its
              year ended since this page loaded. Try again.
            </p>
          )}
        </div>
      )}

      {archived ? (
        /* The board link and the code are hidden rather than greyed out,
           because neither works any more: both pupil gates filter an
           archived class, so the link opens on nothing and the code is
           refused. A dead link on a classroom board is worse than no
           link. */
        <section className="sp-panel">
          <p style={{ margin: "0 0 14px" }}>
            <b>This {w.group}&rsquo;s year ended on {endedOn}.</b> Nobody in it can sign in any
            more and the {w.group} code has stopped working, which is what ending a year means.
            Nothing has been deleted: the names, the pictures they chose and every week they
            finished are all still here, and the places stay spent. You can still move a{" "}
            {w.person} into a live {w.group} below.
          </p>
          <form action={unarchiveClassAction}>
            <input type="hidden" name="classId" value={id} />
            <button type="submit" className="axbtn">Put this {w.group} back</button>
          </form>
        </section>
      ) : (
        <section className="sp-board" aria-labelledby="sp-in-h">
          <h2 id="sp-in-h" className="sp-section-h"><SchoolAtom size={30} idPrefix="spBoard" />Getting in</h2>
          <div className="sp-in">
            <div>
              <h3>Put this on the board</h3>
              <p className="lede">
                It opens straight on the list of names, so nobody has to type the {w.group} code.
                Write it up, bookmark it once on the {w.group} machines, or send it home.
              </p>
              <ClassLink host={host} code={klass.code} />
            </div>
            <div>
              <h3>Or they type the code</h3>
              <CodeKeys code={klass.code} className="bigcode" />
            </div>
          </div>
          <div className="sp-in-foot">
            <p>
              {Who} pick their name and tap their three pictures. The first time in they choose
              the pictures, so there is nothing to set up. Forgotten them? Press Reset pictures
              next to their name below and they choose new ones next time.
            </p>
            {/* The way out of reading a seven character code aloud to
                thirty children. */}
            {someone && (
              <Link href={`/schools/classes/${id}/cards`} className="sp-btn" data-kind="ghost">
                Print login cards{SP_GO}
              </Link>
            )}
          </div>
        </section>
      )}

      {someone && (
        <div className="sp-stats" data-two={klass.tracksWeeks ? undefined : ""}>
          <div className="sp-stat" data-now={klass.notStarted ? "" : undefined}>
            <h4>Not started</h4>
            <div className="n">{klass.notStarted}</div>
            <i className="meter" aria-hidden="true"><i style={{ width: share(klass.notStarted) }} /></i>
          </div>
          <div className="sp-stat">
            <h4>Part way through</h4>
            <div className="n">{klass.inProgress}</div>
            <i className="meter" aria-hidden="true"><i style={{ width: share(klass.inProgress) }} /></i>
            <small>
              Sorted below by who needs you, not by name.{" "}
              {waiting > 0
                ? `${waiting} have not signed in yet.`
                : "Everybody has signed in."}
            </small>
          </div>
          {/* Cyber Pro cannot say who has finished. Working that out needs
              the list of topics in each module, which lives in the Pro
              lesson manifests, and those import client components so a
              server page cannot read them. A box reading 0 for ever is
              worse than no box. */}
          {klass.tracksWeeks && (
            <div className="sp-stat">
              <h4>All {klass.weeksCount} weeks</h4>
              <div className="n">{klass.finished}</div>
              <i className="meter" aria-hidden="true"><i style={{ width: share(klass.finished) }} /></i>
            </div>
          )}
        </div>
      )}

      {/* Teacher led courses: the lesson plans. Only while the school still
          runs the course, because the pack itself asks the same question. */}
      {courseSlugsFor(school.stages).includes(klass.courseSlug) && <TeacherPackPanel courseSlug={klass.courseSlug} />}

      {!archived && (
        <section className="sp-panel" id="add" data-seam="">
          {SP_CORNERS}
          <AddPupils classId={id} placesLeft={left} w={w} askLine={asker?.ask} />
        </section>
      )}

      <section className="sp-panel sp-list" aria-labelledby="sp-list-h">
        <h2 id="sp-list-h">
          The {w.group} &middot; {klass.pupils.length}{" "}
          {klass.pupils.length === 1 ? w.person : w.people}
        </h2>
        {/* Cyber Ops and Cyber Pro: which optional Extensions exist, said
            once, beside the per-learner Extensions line in each row. */}
        {klass.extensionModules.length > 0 && <ExtensionsNote courseSlug={klass.courseSlug} people={w.people} />}
        {!someone ? (
          <p className="sp-none">Nobody here yet.{archived ? "" : " Paste your register above."}</p>
        ) : (
          <>
            {klass.pupils.map((p) => (
              <div key={p.id} className="sp-row">
                <div className="who">
                  <span className="sp-av" aria-hidden="true" data-wait={p.signedIn ? undefined : ""}>{initials(p.fullName)}</span>
                  <span className="txt">
                  <b>{p.fullName}</b>
                  {/\(\d+\)$/.test(shown.get(p.id) ?? "") && <small>signs in as {shown.get(p.id)}</small>}
                  <small data-tone={p.signedIn ? "say" : "ask"}>
                    {!p.signedIn
                      ? "not signed in yet"
                      : p.pro
                        ? p.pro.topics === 0
                          ? "signed in, not started"
                          : `${p.pro.topics} topic${p.pro.topics === 1 ? "" : "s"} done · ${p.pro.modules} module${p.pro.modules === 1 ? "" : "s"}`
                        : p.currentWeek === null
                          ? "signed in, not started"
                          : `${p.weeksComplete} of ${klass.weeksCount} weeks · ${p.totalStars} stars`}
                  </small>
                  </span>
                </div>
                <div className="where">
                  {/* Pips are weeks, and Cyber Pro has none: it records a row
                      per topic completed instead. Drawing the strip for a Pro
                      group gave twenty empty pips that never filled, which
                      read as a broken product rather than as a different
                      shape of course. */}
                  {klass.tracksWeeks && <ClassStrip pupil={p} weeksCount={klass.weeksCount} />}
                  <small>
                    {klass.tracksWeeks && p.currentWeek !== null ? `Week ${p.currentWeek}` : ""}
                    {p.lastSeen ? `${klass.tracksWeeks && p.currentWeek !== null ? " · " : ""}last worked ${WHEN(p.lastSeen)}` : ""}
                  </small>
                  {/* The optional Extensions this one finished, for Cyber Ops
                      and Cyber Pro alike: extra practice after a module,
                      shown on its own line and never counted in the weeks,
                      topics or certificate. */}
                  {p.extensions && klass.extensionModules.length > 0 && (
                    <small className="sp-ext" data-none={p.extensions.length === 0 ? "" : undefined}>
                      <b>Extensions</b>
                      {p.extensions.length === 0
                        ? "none yet · optional"
                        : p.extensions.map((m) => (
                            <span key={m} className="x">
                              <i aria-hidden="true">✓</i>{klass.extensionLabels?.[m] ?? `Module ${m}`} extension
                            </span>
                          ))}
                    </small>
                  )}
                </div>
                <div className="acts">
                  {/* The certificate this one has actually earned, if any.
                      /schools promises a school "certificates for every
                      pupil" and until now there was no way for a teacher to
                      get one at all: the only route to it was inside the
                      lesson player, at the moment a child finished a
                      milestone week, on the child's own screen. Cyber
                      Heroes only, because the milestones are its weeks.

                      It stays on an archived class on purpose: printing
                      last year's certificates in September is exactly when
                      a teacher wants them, and reading one changes
                      nothing. */}
                  {/* Cyber Pro: one certificate, once every module is done,
                      printed the same way (app/api/course-certificate). */}
                  {p.pro?.finished && (
                    <a
                      className="axbtn"
                      href={`/api/course-certificate?course=pro&childProfileId=${encodeURIComponent(p.id)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Certificate
                    </a>
                  )}
                  {certificateWeekFor(p.weeksComplete) !== null && (
                    <a
                      className="axbtn"
                      href={getCertificateUrl(certificateWeekFor(p.weeksComplete)!, p.id)}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Certificate
                    </a>
                  )}
                  {/* Mid-lesson jobs, so they go once the year has ended:
                      resetting pictures for a child who cannot sign in is
                      nothing, and Remove on last year's class is a way to
                      destroy the progress this class was kept for. Move
                      stays, because a teacher who archived before moving
                      the year group up still has to be able to. */}
                  {!archived && p.signedIn && (
                    <form action={resetPicturesAction}>
                      <input type="hidden" name="childProfileId" value={p.id} />
                      <input type="hidden" name="classId" value={id} />
                      <button type="submit" className="axbtn">Reset pictures</button>
                    </form>
                  )}
                  {others.length > 0 && (
                    /* Reviewed before it happens (UAT 2026-12-10): a move
                       onto a different course spends a place, and that was
                       only said in the list and in the small print. */
                    <ReviewForm
                      action={movePupilAction}
                      className="movebox"
                      fields={{ childProfileId: p.id, classId: id }}
                      pick={{
                        name: "toClassId",
                        ariaLabel: `Move ${p.fullName} to another ${w.group}`,
                        placeholder: "Move to…",
                        /* A different course costs a place, so the option
                           says so before it is chosen rather than after. */
                        choices: others.map((c) => {
                          const same = c.product.slug === klass.courseSlug;
                          return {
                            value: c.id,
                            label: `${c.name}${same ? "" : ` · ${c.product.name}, uses a place`}`,
                            title: `Move ${p.fullName} to ${c.name}?`,
                            detail: same
                              ? `${c.name} is on the same course, so this is free. They keep their pictures and everything they have finished.`
                              : `${c.name} runs ${c.product.name}, a different course, so this uses another place. You have ${left} left. They keep the course they were on as well.`,
                          };
                        }),
                      }}
                      cta="Move"
                      yes="Yes, move"
                      busy="Moving…"
                    />
                  )}
                  {!archived && (
                    <EditPupil childProfileId={p.id} classId={id} name={p.name} familyName={p.familyName} />
                  )}
                  {!archived && (
                    <RemovePupil childProfileId={p.id} classId={id} name={p.fullName} hasBeenIn={p.hasBeenIn} />
                  )}
                </div>
              </div>
            ))}
            {klass.tracksWeeks ? (
              <p className="legend">
                <span className="pip done" /> finished
                <span className="pip in_progress" /> started
                <span className="pip not_started" /> not started
              </p>
            ) : (
              <p className="legend">
                {klass.courseName} records each topic finished rather than a week at a time, so
                this {w.group} shows topics and modules instead of a row of weeks.
              </p>
            )}
          </>
        )}
      </section>

      {/* SEPTEMBER. One decision about a whole year group, priced before
          it is made. Offered on an archived {w.group} too, because the
          ordinary case is a {w.group} whose year was ended in July and
          whose children are moving up now. */}
      <div className="sp-manage">
      {plan && plan.pupils > 0 && plan.options.length > 0 && (
        <section className="sp-panel" data-span="">
          <MoveWholeClass classId={id} plan={plan} w={w} />
        </section>
      )}

      {!archived && (
        <section className="sp-panel">
          <EditClass key={`${klass.className}-${klass.yearGroup ?? ""}`} classId={id} name={klass.className} yearGroup={klass.yearGroup} w={w} />
        </section>
      )}

      {/* Always shown, so a teacher can find it before they need it. With
          nobody else on the staff yet it says how to add someone instead of
          vanishing, which is what read as "there is no handover" in UAT. */}
      <section className="sp-panel" id="hand-over">
        <div className="moveall">
          <h4>Hand this {w.group} to a colleague</h4>
          {colleagues.length > 0 ? (
            <p>
              The {w.people}, their work and the {w.group} code stay exactly as they are. Only who
              runs it changes{school.isHead ? "" : `, and you will no longer be able to open it`}.
            </p>
          ) : (
            <p>
              Once a colleague has their own account at {school.orgName}, choose them here and they
              run this {w.group} from then on. The {w.people}, their work and the {w.group} code stay
              exactly as they are.{" "}
              {school.isHead ? (
                <Link href="/schools/overview#sxh-staff-h">Add a colleague with your staff link</Link>
              ) : (
                <>Ask whoever holds your licence to add them.</>
              )}
            </p>
          )}
          {colleagues.length > 0 && (
            <ReviewForm
              action={handOverClassAction}
              fields={{ classId: id }}
              pick={{
                name: "toUserId",
                ariaLabel: `Hand this ${w.group} to`,
                placeholder: "Choose who takes it…",
                choices: colleagues.map((c) => ({
                  value: c.userId,
                  label: c.name,
                  title: `Hand ${klass.className} to ${c.name}?`,
                  detail: `${klass.className}, ${klass.courseName}, ${headcount}. ${c.name} will run it from now on. The ${w.people}, their work, the ${w.group} code and your places all stay exactly as they are.${
                    school.isHead ? "" : " You will no longer be able to open it."
                  }`,
                })),
              }}
              cta="Hand over"
              yes="Yes, hand it over"
              busy="Handing over…"
            />
          )}
        </div>
      </section>

      {!archived && (
        <section className="sp-panel" data-tone="err" data-span="">
          <h2>End this {w.group}&rsquo;s year</h2>
          <p className="lede" style={{ marginBottom: 16 }}>
            Do this in July, once the {w.people} have moved up. It stops everybody in this{" "}
            {w.group} signing in and retires the {w.group} code, so move anyone carrying on into
            their new {w.group} first. Nothing is deleted and no place comes back: the work stays
            here to look at, and you can put the {w.group} back if you do it by mistake.
          </p>
          <ReviewForm
            action={archiveClassAction}
            fields={{ classId: id }}
            review={{
              title: `End the year for ${klass.className}?`,
              detail: `${someone ? `${headcount} in this ${w.group}` : `This ${w.group}`} will stop being able to sign in, and the ${w.group} code ${klass.code} stops working. Nothing is deleted and no place comes back. You can put the ${w.group} back afterwards.`,
            }}
            cta={`End the year for this ${w.group}`}
            yes="Yes, end the year"
            busy="Ending…"
            tone="err"
          />
        </section>
      )}
      </div>

      <footer className="sp-small" data-foot="">
        <p>
          You can see how a {w.person} is getting on. You cannot change it: progress is written by
          them playing the week. Removing a {w.person} deletes their account and their progress
          with it, and <b>the place stays used</b> unless they have never signed in, so do it when somebody leaves the {w.noun}, not
          when they change {w.group} or when a name is spelled wrong.
        </p>
        <p style={{ marginTop: 6 }}>
          A place is one {w.person} on one course. Moving them to another {w.group} on{" "}
          <b>this</b> course is free. Moving them to a {w.group} on a <b>different</b> course uses
          another place, and they keep the course they were on as well.
        </p>
      </footer>
    </PortalShell>
  );
}
