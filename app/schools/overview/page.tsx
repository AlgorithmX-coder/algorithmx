import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { auth } from "@/app/lib/auth";
import { getHeadContext, listClassRollUps, listStaff, listPendingInvites, placesSplit } from "@/app/lib/schoolHead";
import { ensureStaffLink } from "@/app/lib/staffLink";
import { getSchoolContext } from "@/app/lib/schoolClasses";
import { placesSummary } from "@/app/lib/schoolPlaces";
import { trialStatus } from "@/app/lib/orgTrial";
import { wordsFor } from "../words";
import PortalShell, { SP_CORNERS, SP_GO } from "@/app/components/school-portal/PortalShell";
import { UsedRing } from "@/app/components/school-house/SchoolHouse";
import { courseLook } from "@/app/components/school-house/courseArt";
import CourseLockup from "@/app/components/CourseLockup";
import { initials } from "../initials";
import Locked from "../Locked";
import { closedScreen } from "../closedScreen";
import StaffLink from "./StaffLink";
import RemoveStaff from "./RemoveStaff";
import SchoolNav from "../SchoolNav";
import { SCHOOLS_EMAIL } from "@/app/lib/schoolOps";
import "./head.css";

/**
 * The head's portal.
 *
 * Whoever signed the licence had nowhere to go. They were sent to
 * `/schools/classes`, which is a teacher's screen: it answers "who in my
 * class is stuck" and answers none of the four questions the person paying
 * actually has.
 *
 *   1. How many places did I buy, and how many are left?
 *   2. Where did the ones I spent go?
 *   3. Who on my staff has access, and what are they running?
 *   4. Is this being used at all?
 *
 * In that order, because that is the order they are asked in, and because
 * question four is the one that decides whether they renew. It has to be
 * answerable in a glance in week three, not discovered in July.
 *
 * It is READ ONLY but for adding staff: the one staff join link (copy it,
 * replace it, lock it to the school domain) and per-email invites. A head
 * cannot see more about a child than that child's own teacher can, cannot
 * change anybody's progress, and cannot buy places from here. Buying more
 * is a conversation with us, so it is an email address, not a button that
 * would have to pretend to be a checkout.
 */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Overview | AlgorithmX for schools",
  /* names of children, and of staff, are never indexed */
  robots: { index: false, follow: false, nocache: true },
};

/** One hue per course, carried through the bar and the class rows, so a
 *  head learns the colour once and then reads the bar without the key. */
const COURSE_HUE: Record<string, string> = {
  "cyber-heroes": "var(--c-heroes)",
  cyberexplorers: "var(--c-explorers)",
  cyberstart: "var(--c-ops)",
  "cyberstart-pro": "var(--c-pro)",
};

/* The same hues as head.css gives the key, for the dial (drawn, not styled). */
const RING_HUE: Record<string, string> = {
  "cyber-heroes": "#e09a1f",
  cyberexplorers: "#0a9cc0",
  cyberstart: "#7c5cff",
  "cyberstart-pro": "#e2571b",
};

function day(d: Date | string) {
  return new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "long" });
}

/** "today", "yesterday", "3 days ago", then a date. A head reading a staleness
 *  column wants the gap, not an almanac. */
function ago(d: Date | null) {
  if (!d) return null;
  const days = Math.floor((Date.now() - new Date(d).getTime()) / 86_400_000);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 14) return `${days} days ago`;
  return day(d);
}

export default async function SchoolOverviewPage() {
  // ── GATE ─────────────────────────────────────────────────────────
  const session = await auth();
  if (!session?.user?.id) redirect("/schools/login?callbackUrl=%2Fschools%2Foverview");

  const head = await getHeadContext(session.user.id);
  if (!head) {
    /* A teacher rather than a head: send them to their own work. This is
       also what makes this route safe to use as the sign-in landing for
       everybody, so nobody has to know which URL is theirs. */
    const teacher = await getSchoolContext(session.user.id);
    if (teacher) redirect("/schools/classes");
    return <Locked email={session.user.email} />;
  }
  const closed = closedScreen(head);
  if (closed) return closed;

  const [places, classes, staff, invites, split, staffLink] = await Promise.all([
    placesSummary(head.orgId, head.stages),
    listClassRollUps(head.orgId),
    listStaff(head.orgId),
    listPendingInvites(head.orgId),
    placesSplit(head.orgId),
    /* Made the first time a lead opens this page, so every school that
       already exists gets one without a backfill. */
    ensureStaffLink(head.orgId),
  ]);

  /* The host as the browser asked for it, so the link the lead copies is
     the one the school actually uses rather than a domain in a config. */
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "algorithmx.io";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const staffLinkUrl = staffLink ? `${proto}://${host}/schools/join/${staffLink.token}` : null;

  const w = wordsFor(head.kind);
  const onTrial = trialStatus(head.trialExpiresAt) === "active";
  const pupilsNow = places.byCourse.reduce((n, c) => n + c.pupils, 0);
  /* A course belongs on the breakdown if places were spent on it OR a class
     is running it. Those differ now: a year group that has moved up still
     holds the places it spent on the course it came from, and that money
     should not vanish off the chart the day the last class on it is
     archived. */
  const running = places.byCourse.filter((c) => c.places > 0 || c.classes > 0);
  const anyActivity = classes.some((k) => k.lastSeen !== null);
  const lastSeen = classes.reduce<Date | null>(
    (best, k) => (k.lastSeen && (!best || k.lastSeen > best) ? k.lastSeen : best),
    null,
  );
  const weeksDone = classes.reduce((n, k) => n + k.weeksDone, 0);

  return (
    <PortalShell nav={<SchoolNav school={{ kind: head.kind, scope: { orgId: head.orgId }, orgId: head.orgId, schools: head.schools }} current="overview" />}>
      <header className="sp-head">
        <div className="copy">
          {/* The stored name exactly as the school gave it. */}
          <span className="sp-eyebrow">
            <i />
            <span>{head.orgName}</span> &middot; <b>Overview</b>
          </span>
          <h1>Your <span className="acc">{w.noun}</span></h1>
          <div className="sp-chips">
            <span className="sp-chip" data-kind={onTrial ? "trial" : undefined}>
              {onTrial
                ? `Trial, ends ${day(head.trialExpiresAt!)}`
                : `Licence, ${places.bought} place${places.bought === 1 ? "" : "s"}`}
            </span>
          </div>
        </div>
      </header>

      <div className="sxh">
        {/* ── 1. THE PLACES ──────────────────────────────────────── */}
        <section className="sp-panel sxh-sec" data-seam="" aria-labelledby="sxh-places-h">
          {SP_CORNERS}
          <h2 id="sxh-places-h" className="sxh-h2">Your places</h2>
          <p className="sxh-lede">
            A place is one {w.person} on one course. It is spent the moment a {w.staff} adds them,
            and it stays spent, unless they are removed before ever signing in. It follows the {w.person}, so moving them between {w.groups} on the
            same course costs nothing more. Starting them on a different course next year uses
            another place.
          </p>

          <div className="sxh-dial">
          <UsedRing
            used={places.redeemed}
            total={places.bought}
            size={168}
            label="spent"
            parts={[
              ...running.map((c) => ({ n: c.places, colour: RING_HUE[c.slug] ?? RING_HUE["cyber-heroes"] })),
              { n: places.inArchivedClasses, colour: "#9aa6b8" },
              { n: places.leftTheSchool, colour: "#d99a2b" },
              { n: places.courseNotRecorded, colour: "#9aa6b8" },
            ]}
          />
          <div className="sxh-figures">
            <div className="sxh-fig">
              <span className="sxh-fignum">{places.bought}</span>
              <span className="sxh-figlab">{onTrial ? "Places on trial" : "Places bought"}</span>
            </div>
            <div className="sxh-fig">
              <span className="sxh-fignum">{places.redeemed}</span>
              <span className="sxh-figlab">Spent</span>
            </div>
            <div className={`sxh-fig${places.available === 0 ? " warn" : ""}`}>
              <span className="sxh-fignum">{places.available}</span>
              <span className="sxh-figlab">Available</span>
            </div>
          </div>
          </div>

          {places.redeemed === 0 ? (
            <p className="sxh-note">
              Nothing spent yet. A place goes when a {w.staff} adds a child to a {w.group}.
            </p>
          ) : (
            <ul className="sxh-key">
              {running.map((c) => (
                <li key={c.slug}>
                  <i style={{ background: COURSE_HUE[c.slug] ?? "var(--c-heroes)" }} />
                  <b>{c.places}</b> on {c.name}
                  <span className="sxh-keysub">
                    {c.classes} {c.classes === 1 ? w.group : w.groups}
                    {c.pupils !== c.places ? `, ${c.pupils} there now` : ""}
                  </span>
                </li>
              ))}
              {places.inArchivedClasses > 0 && (
                <li>
                  <i className="archived" />
                  <b>{places.inArchivedClasses}</b> in archived {w.groups}
                  <span className="sxh-keysub">last year, still theirs</span>
                </li>
              )}
              {places.leftTheSchool > 0 && (
                <li>
                  <i className="left" />
                  <b>{places.leftTheSchool}</b> spent on {w.people} who have left
                  <span className="sxh-keysub">
                    a mistake we can put right, email us
                  </span>
                </li>
              )}
              {/* Only ever non-zero for a school that was already running
                  before a place recorded which course it was for. Shown
                  rather than folded into another figure, because a number
                  that cannot be explained is worse than no number. */}
              {places.courseNotRecorded > 0 && (
                <li>
                  <i className="archived" />
                  <b>{places.courseNotRecorded}</b> spent before we recorded the course
                  <span className="sxh-keysub">still theirs, nothing to do</span>
                </li>
              )}
            </ul>
          )}

          {places.available === 0 && places.bought > 0 && (
            <div className="sxh-ask">
              <p>
                <b>Every place is spent.</b> Your {w.staffs} can still see everything they run, and
                cannot add another child until there are more.
              </p>
              <a className="sp-btn" href={`mailto:${SCHOOLS_EMAIL}?subject=${encodeURIComponent(`More places for ${head.orgName}`)}`}>
                Ask about more places
              </a>
            </div>
          )}
        </section>

        {/* ── 1b. WHO USED THEM ──────────────────────────────────────
            One shared pool, so this is reporting, not an allocation:
            nothing is set aside for a class or a teacher, and the split a
            lead can see is the only split there is. */}
        {places.redeemed > 0 && (
          <section className="sp-panel sxh-sec" aria-labelledby="sxh-split-h">
            <div className="sxh-sechead">
              <h2 id="sxh-split-h" className="sxh-h2">Who used them</h2>
              <p className="sxh-sechint">
                {places.redeemed} used &middot; {places.available} left in one shared pool
              </p>
            </div>
            <p className="sxh-lede">
              Every {w.staff} draws on the same places. Nothing is set aside for a {w.group} or a{" "}
              {w.staff}, so when the pool is empty nobody can add a {w.person} until there are more.
            </p>
            <div className="sxh-split">
              <div className="sxh-splitcol">
                <h3 className="sxh-h3">By {w.group}</h3>
                <ul className="sxh-splitlist">
                  {split.byClass.map((k) => (
                    <li key={k.classId}>
                      <span className="sxh-splitname">
                        {k.archived ? k.name : <Link href={`/schools/classes/${k.classId}`}>{k.name}</Link>}
                        <span className="sxh-sub">
                          {k.teacherName}
                          {k.archived ? " · archived" : ""}
                        </span>
                      </span>
                      <b className="sxh-splitnum">{k.places} <small>{k.places === 1 ? w.person : w.people}</small></b>
                    </li>
                  ))}
                  {split.unattributed > 0 && (
                    <li>
                      <span className="sxh-splitname">
                        <span className="sxh-dim">{w.people.charAt(0).toUpperCase() + w.people.slice(1)} who have left</span>
                      </span>
                      <b className="sxh-splitnum">{split.unattributed} <small>{split.unattributed === 1 ? w.person : w.people}</small></b>
                    </li>
                  )}
                </ul>
              </div>
              <div className="sxh-splitcol">
                <h3 className="sxh-h3">By {w.staff}</h3>
                <ul className="sxh-splitlist">
                  {split.byTeacher.map((t) => (
                    <li key={t.userId}>
                      <span className="sxh-splitname">
                        {t.name}
                        <span className="sxh-sub">
                          {t.classes} {t.classes === 1 ? w.group : w.groups}
                        </span>
                      </span>
                      <b className="sxh-splitnum">{t.places} <small>{t.places === 1 ? w.person : w.people}</small></b>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        )}

        {/* ── 2. IS IT BEING USED ────────────────────────────────── */}
        <section className="sp-panel sxh-sec" aria-labelledby="sxh-use-h">
          <div className="sxh-sechead">
            <h2 id="sxh-use-h" className="sxh-h2">
              {w.Group === "Class" ? "Classes" : "Groups"}
            </h2>
            {anyActivity && (
              <p className="sxh-sechint">
                {weeksDone} week{weeksDone === 1 ? "" : "s"} finished across {pupilsNow}{" "}
                {w.people} &middot; last played {ago(lastSeen)}
              </p>
            )}
          </div>

          {classes.length === 0 ? (
            <div className="sxh-empty">
              <h3>No {w.groups} yet</h3>
              <p>
                Nothing has started, which at this stage is normal. One of your {w.staffs} makes a{" "}
                {w.group}, picks its course, and types in names. Each child gets a login card
                with the {w.group} code on it.
              </p>
              <p className="sxh-emptyrow">
                <Link href="/schools/classes" className="sp-btn">
                  Make the first {w.group}{SP_GO}
                </Link>
                <span className="sxh-note">
                  You can do it yourself, or add a {w.staff} below and let them.
                </span>
              </p>
            </div>
          ) : (
            <div className="sxh-tablewrap">
              <table className="sxh-table">
                <thead>
                  <tr>
                    <th scope="col">{w.Group}</th>
                    <th scope="col">Course</th>
                    <th scope="col">{w.Staff}</th>
                    <th scope="col" className="num">{w.people === "pupils" ? "Pupils" : "People"}</th>
                    <th scope="col">Getting on</th>
                    <th scope="col">Last played</th>
                  </tr>
                </thead>
                <tbody>
                  {classes.map((k) => {
                    const share = k.weeksPossible > 0 ? k.weeksDone / k.weeksPossible : 0;
                    const notStarted = k.pupils - k.started;
                    return (
                      <tr key={k.id}>
                        <th scope="row">
                          <span className="sxh-thumb"><Image src={courseLook(k.courseSlug).art} alt="" fill sizes="92px" style={{ objectPosition: courseLook(k.courseSlug).pos }} /></span>
                          <span className="sxh-named">
                            <Link href={`/schools/classes/${k.id}`}>{k.name}</Link>
                            {k.yearGroup !== null && (
                              <span className="sxh-sub">
                                {w.yearLabel} {k.yearGroup}
                              </span>
                            )}
                          </span>
                        </th>
                        <td data-label="Course">
                          <span className="sxh-lockup" role="img" aria-label={k.courseName}><CourseLockup id={courseLook(k.courseSlug).lockup} tone="sand" size={0.72} /></span>
                        </td>
                        <td data-label={w.Staff}>{k.teacherName}</td>
                        <td data-label={w.people === "pupils" ? "Pupils" : "People"} className="num">{k.pupils}</td>
                        <td data-label="Getting on">
                          {k.pupils === 0 ? (
                            <span className="sxh-pill flat">Nobody added yet</span>
                          ) : k.started === 0 ? (
                            <span className="sxh-pill warn">Not started</span>
                          ) : (
                            <div className="sxh-prog">
                              <span className="sxh-progbar">
                                <span style={{ width: `${Math.min(100, share * 100)}%`, background: COURSE_HUE[k.courseSlug] ?? "var(--c-heroes)" }} />
                              </span>
                              <span className="sxh-progtext">
                                {k.weeksDone} of {k.weeksPossible} weeks
                                {notStarted > 0 && (
                                  <i className="sxh-progwarn">
                                    {notStarted} not started
                                  </i>
                                )}
                                {k.finished > 0 && (
                                  <i className="sxh-proggood">
                                    {k.finished} finished the course
                                  </i>
                                )}
                              </span>
                            </div>
                          )}
                        </td>
                        <td data-label="Last played">{ago(k.lastSeen) ?? <span className="sxh-dim">never</span>}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* ── 3. WHO HAS ACCESS ──────────────────────────────────── */}
        <section className="sp-panel sxh-sec" aria-labelledby="sxh-staff-h">
          <div className="sxh-sechead">
            <h2 id="sxh-staff-h" className="sxh-h2">Who has access</h2>
            <p className="sxh-sechint">
              {staff.length} {staff.length === 1 ? "person" : "people"}
              {invites.length > 0 && ` · ${invites.length} invite${invites.length === 1 ? "" : "s"} open`}
            </p>
          </div>

          <div className="sxh-tablewrap">
            <table className="sxh-table">
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col" className="num">{w.Group === "Class" ? "Classes" : "Groups"}</th>
                  <th scope="col" className="num">{w.people === "pupils" ? "Pupils" : "People"}</th>
                  <th scope="col">Since</th>
                  <th scope="col"><span className="sxh-vh">Remove</span></th>
                </tr>
              </thead>
              <tbody>
                {staff.map((p) => (
                  <tr key={p.userId}>
                    <th scope="row">
                      <span className="sxh-av" aria-hidden="true" data-head={p.isHead ? "" : undefined}>{initials(p.name)}</span>
                      <span className="sxh-named">
                        <span className="sxh-who">
                          {p.name}
                          {p.isHead && <span className="sxh-pill head">Holds the licence</span>}
                        </span>
                        {p.email && <span className="sxh-mail">{p.email}</span>}
                      </span>
                    </th>
                    <td data-label={w.Groups} className="num">{p.classes}</td>
                    <td data-label={w.people === "pupils" ? "Pupils" : "People"} className="num">{p.pupils}</td>
                    <td data-label="Since">{day(p.joinedAt)}</td>
                    <td className="act">
                      {!p.isHead && (
                        <RemoveStaff userId={p.userId} name={p.name} classes={p.classes} group={w.group} groups={w.groups} />
                      )}
                    </td>
                  </tr>
                ))}
                {invites.map((i) => (
                  <tr key={i.id} className="sxh-pending">
                    <th scope="row">
                      <span className="sxh-av" aria-hidden="true" data-wait="" />
                      <span className="sxh-named">
                        <span className="sxh-who">
                          <span className="sxh-dim">Not set up yet</span>
                          <span className="sxh-pill flat">Invited</span>
                        </span>
                        <span className="sxh-mail">{i.email}</span>
                      </span>
                    </th>
                    <td className="num none" />
                    <td className="num none" />
                    <td data-label="Invited">{day(i.invitedAt)}</td>
                    <td className="none" />
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* One way in for another teacher: the school's link. The
              invite-by-email box beside it went (owner, 2026-12-03): the
              head makes the classes and hands each one its code, and a
              teacher who needs their own view of a class joins by the
              link, on the same pool of places. */}
          <div className="sxh-adds" data-one="">
          {staffLink && staffLinkUrl && (
            <div className="sxh-add" data-link="">
              <h3 className="sxh-h3">Add {w.staffs} with one link</h3>
              <StaffLink
                link={staffLinkUrl}
                lockedTo={staffLink.lockedTo}
                leadDomain={staffLink.leadDomain}
                staff={w.staff}
                staffs={w.staffs}
                noun={w.noun}
                groups={w.groups}
              />
            </div>
          )}
          </div>
        </section>

        <footer className="sxh-foot">
          <p>
            Anything at all, write to{" "}
            <a href={`mailto:${SCHOOLS_EMAIL}`}>{SCHOOLS_EMAIL}</a>. A real person reads it.
          </p>
        </footer>
      </div>
    </PortalShell>
  );
}
