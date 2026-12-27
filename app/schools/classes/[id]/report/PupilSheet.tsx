import type { ReactNode } from "react";
import { SchoolAtom } from "@/app/schools/SchoolBrand";
import ByAlgorithmX from "@/app/components/ByAlgorithmX";
import CourseLockup from "@/app/components/CourseLockup";
import { courseLook } from "@/app/components/school-house/courseArt";
import { MILESTONES } from "@/app/lib/certificates";
import type { ClassProgress, PupilProgress } from "@/app/lib/classProgress";
import type { SchoolWords } from "../../../words";

/**
 * One pupil's report: the class report's facts for a single child, on a
 * sheet of their own (UAT 2026-12-10), for a parents' evening or a folder.
 *
 * The same rule as ReportSheet: IT CLAIMS NOTHING IT CANNOT SHOW. Weeks
 * finished, the furthest week, stars, the last day they worked and any
 * certificate reached. No grade, no level, no comparison with the class.
 *
 * Props-in, like the class sheet, so it can be looked at without a database.
 */
const DAY = (d: Date) =>
  new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

const CERTS = [...MILESTONES].sort((a, b) => b.week - a.week);

const SAID: Record<string, string> = { done: "Finished", in_progress: "Started", not_started: "Not started" };

export default function PupilSheet({
  klass,
  pupil,
  orgName,
  w,
  printedOn,
  notes,
}: {
  klass: ClassProgress;
  pupil: PupilProgress;
  orgName: string;
  w: SchoolWords;
  printedOn: Date;
  /** The teacher's notes box (TeacherNotes). */
  notes?: ReactNode;
}) {
  const isPro = !klass.tracksWeeks;
  /* The optional module Extensions, said the same way for Cyber Ops and
     Cyber Pro as on the class page and the class report. */
  const exts = klass.extensionModules.length > 0;
  const extsDone = pupil.extensions ?? [];
  /* Cyber Explorers' extensions follow a case rather than a module. */
  const byCase = klass.courseSlug === "cyberexplorers";
  const heroes = klass.courseSlug === "cyber-heroes";
  const certificate = heroes ? CERTS.find((m) => pupil.weeksComplete >= m.week)?.title ?? null : null;
  const started = isPro ? (pupil.pro?.topics ?? 0) > 0 : pupil.currentWeek !== null;

  return (
    <div className="sheet" data-one="">
      <header className="head">
        <div className="mast">
          <SchoolAtom size={40} idPrefix="pupAtom" />
          <span className="brand"><b>Cyber <em>School</em></b><span><ByAlgorithmX /></span></span>
          <span className="lock" aria-hidden="true"><CourseLockup id={courseLook(klass.courseSlug).lockup} tone="sand" size={0.95} /></span>
        </div>
        <p className="eyebrow">
          {orgName} &middot; {w.person} progress report
        </p>
        <h1>{pupil.fullName}</h1>
        <p className="meta">
          <b>{klass.className}</b>
          {klass.yearGroup ? `, ${w.yearLabel.toLowerCase()} ${klass.yearGroup}` : ""}
          {" · "}
          <b>{klass.courseName}</b>
          <br />
          {"Printed "}
          {DAY(printedOn)}
          {pupil.lastSeen ? (
            <>
              {" · Last worked on "}
              <b>{DAY(pupil.lastSeen)}</b>
            </>
          ) : null}
        </p>
      </header>

      <div className="nums">
        {isPro ? (
          <>
            <div className="num">
              <b>{pupil.pro?.topics ?? 0}</b>
              <span>topics finished</span>
            </div>
            <div className="num">
              <b>{pupil.pro?.modules ?? 0}</b>
              <span>modules started</span>
            </div>
          </>
        ) : (
          <>
            <div className="num">
              <b>
                {pupil.weeksComplete}
                <small> of {klass.weeksCount}</small>
              </b>
              <span>weeks finished</span>
            </div>
            <div className="num">
              <b>{pupil.currentWeek ?? "–"}</b>
              <span>{pupil.currentWeek === null ? "not started yet" : "furthest week opened"}</span>
            </div>
            <div className="num">
              <b>{pupil.totalStars}</b>
              <span>stars earned</span>
            </div>
          </>
        )}
        <div className="num">
          <b className="word">{!pupil.signedIn ? "Not yet" : started ? "Yes" : "Signed in"}</b>
          <span>{!pupil.signedIn ? "has not signed in" : started ? "has started the course" : "has not started a lesson"}</span>
        </div>
      </div>

      {certificate && (
        <p className="cert">
          <b>Certificate earned:</b> {certificate}
        </p>
      )}

      {exts && (
        <p className="cert" data-ext="">
          <b>Extensions finished:</b>{" "}
          {extsDone.length > 0 ? extsDone.map((m) => `${klass.extensionLabels?.[m] ?? `Module ${m}`} extension`).join(", ") : "none yet, they are optional"}
        </p>
      )}

      {!isPro && (
        <>
          <h2>Week by week</h2>
          <ol className="weeks">
            {pupil.weeks.map((wk) => (
              <li key={wk.week} data-state={wk.state}>
                <b>Week {wk.week}</b>
                <span>
                  {SAID[wk.state]}
                  {wk.state === "done" && wk.stars > 0 ? ` · ${wk.stars} star${wk.stars === 1 ? "" : "s"}` : ""}
                </span>
              </li>
            ))}
          </ol>
        </>
      )}

      {notes}

      <div className="notes">
        {isPro ? (
          <p>Cyber Pro is taught in topics rather than weeks, so this report counts topics finished and modules started.</p>
        ) : (
          <p>
            A week counts as finished when the {w.person} completes its last activity. The furthest
            week is the highest one they have opened, finished or not.
          </p>
        )}
        {exts && heroes && (
          <p>
            Extensions are optional bonus rounds on a week&rsquo;s topic, offered once that week is
            finished. They are extra practice and never count towards weeks finished, stars, badges
            or the certificate.
          </p>
        )}
        {exts && !heroes && (
          <p>
            {byCase
              ? "Extensions are optional, harder jobs on a case’s topic, offered once that case is closed. They are extra practice and never count towards cases closed, rank or the certificate."
              : <>Extensions are optional, harder jobs on a module&rsquo;s topic, opened once that module
            is finished. They are extra practice and never count towards
            {isPro ? " topics finished, readiness or the certificate" : " weeks finished or the certificate"}.</>}
          </p>
        )}
        <p>
          Every figure here is counted from work this {w.person} did in the course. This report
          carries no grade, no predicted level and no comparison with other {w.people}, because
          AlgorithmX does not hold those.
        </p>
        <p>
          {orgName} &middot; {klass.className} &middot; {klass.courseName} &middot; AlgorithmX
        </p>
      </div>
    </div>
  );
}
