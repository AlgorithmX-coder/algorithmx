import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import { prisma } from "@/app/lib/prisma";
import { listClasses } from "@/app/lib/schoolClasses";
import { trialStatus } from "@/app/lib/orgTrial";
import { courseName, listCreditablePlaces, placesUsed } from "@/app/lib/schoolPlaces";
import { getOrgStats } from "@/app/lib/orgStats";
import { paidState, paidLabel } from "@/app/lib/paidState";
import { SchoolIcon, OrganisationIcon } from "./icons";
import { Kpis, type Kpi } from "./bits";
import { displayCourseName } from "./courseNames";
import { courseColor } from "./courseColors";
import RevokeButton from "./schools/[slug]/RevokeButton";
import DeleteOrgButton from "./DeleteOrgButton";
import PlacesControl from "./PlacesControl";
import StagesControl from "./StagesControl";
import { parseStages, stagesLabel } from "@/app/lib/schoolStages";
import TrialControl from "./TrialControl";
import CreditPlaces from "./CreditPlaces";
import StaffLinkCard from "./StaffLinkCard";
import PeopleCard from "./PeopleCard";
import { listOrgPeople } from "@/app/lib/orgPeople";
import { ensureStaffLink } from "@/app/lib/staffLink";

/**
 * One school, or one other learning group: its classes, pupil counts and
 * status.
 *
 * Both kinds open here, under /admin/schools (one tab since 2026-12-04).
 * They are the same record with the same machinery; only the words and the
 * eyebrow differ, and those follow the record's own SchoolProfile.kind, so
 * a youth club's page says "leader" and "groups" without the address
 * having to say which kind it is.
 *
 * Staff see counts and classes. There is deliberately no way from here to a
 * named child's progress: that belongs to their own teacher.
 *
 * Laid out as a record: who they are and where they stand across the top,
 * then the people, every control that changes the account side by side,
 * the classes, and last of all the danger zone.
 */
export default async function LearnerOrgDetail({ slug }: { slug: string }) {
  /* Only an organisation with a SchoolProfile: a firm's slug typed under
     /admin/schools is a 404 rather than a school page about a firm. */
  const org = await prisma.organisation.findFirst({
    where: { slug, school: { isNot: null } },
    include: { school: true },
  });
  if (!org) notFound();

  const isSchool = org.school?.kind !== "ORGANISATION";
  /* `section` is the console colour (one tab, so always the schools one);
     `eyebrow` marks the kind, emerald for a group as it is on the list. */
  const w = isSchool
    ? { back: "/admin/schools", backLabel: "All schools", section: "schools", eyebrow: "schools", Noun: "School", learners: "pupil", group: "Class", groups: "classes", lead: "teacher" }
    : { back: "/admin/schools", backLabel: "All schools", section: "schools", eyebrow: "organisations", Noun: "Learning group", learners: "", group: "Group", groups: "groups", lead: "leader" };

  const classes = await listClasses({ orgId: org.id });
  /* The ledger, not a count of pupils sitting in live classes. Those are
     different numbers the moment a class is archived or a pupil leaves,
     and the licence is counted against this one. */
  const spent = await placesUsed(org.id);
  /* Places spent on pupils who have since been removed. Nothing frees one
     automatically, on purpose: a place follows the child, which is what
     stops a hundred children being taught on fifty places. Staff put one
     back when it was a mistake, and until now that meant editing the
     database by hand. */
  const creditable = await listCreditablePlaces(org.id);
  const pupilsUsed = classes.reduce((a, c) => a + c._count.pupils, 0);
  const status = trialStatus(org.trialExpiresAt);
  const day = (d: Date | null) => (d ? d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—");

  /* Counts only. Nothing here reaches a named child or their progress:
     see the note on getOrgStats. */
  const stats = await getOrgStats(org.id);

  /* The school's one staff join link, so staff can hand it over when a
     lead asks how colleagues get in. Made here if the lead has not opened
     their overview yet, exactly as it would be there. */
  const staffLink = await ensureStaffLink(org.id);
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "algorithmx.io";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const people = await listOrgPeople(org.id);
  const paid = paidState(org);
  const term = org.revokedAt
    ? "Access closed"
    : status === "active"
      ? `Trial, to ${day(org.trialExpiresAt)}`
      : status === "expired"
        ? `Trial ended ${day(org.trialExpiresAt)}`
        : "Licence";
  const termTone = org.revokedAt || status === "expired" ? "danger" : status === "active" ? "warn" : "ok";
  const usedCourses = stats.courses.map(displayCourseName);
  /* The stages of education it teaches, which decide the courses a new
     class can go on. Cleaned through parseStages so the control below gets
     a plain, ordered list. */
  const stages = parseStages(org.school?.stages ?? []) ?? [];

  const tiles: Kpi[] = [
    {
      label: "Places licensed",
      value: String(stats.placesLicensed),
      sub: `${stats.placesSpent} spent · ${stats.placesLeft} left`,
      meter: stats.placesLicensed > 0 ? stats.placesSpent / stats.placesLicensed : 0,
    },
    {
      label: `${w.learners ? "Pupils" : "Learners"} added`,
      value: String(stats.pupilsInLiveClasses),
      sub: `${stats.pupilsStarted} have started a lesson`,
      meter: stats.pupilsInLiveClasses > 0 ? stats.pupilsStarted / stats.pupilsInLiveClasses : 0,
    },
    {
      label: w.groups.charAt(0).toUpperCase() + w.groups.slice(1),
      value: String(stats.classesLive),
      sub: stats.classesArchived > 0 ? `${stats.classesArchived} archived` : "none archived",
    },
    {
      label: "Courses in use",
      value: String(usedCourses.length),
      sub: usedCourses.length ? usedCourses.join(", ") : "none yet",
    },
    { label: "Term", value: term, sub: paidLabel(paid), tone: termTone },
    {
      label: "Last activity",
      value: stats.lastActivity ? day(stats.lastActivity) : "None",
      sub: stats.lastActivity ? "a pupil was in a lesson" : "nobody has started yet",
    },
  ];
  if (stats.placesHeldByLeavers > 0) {
    tiles.splice(1, 0, {
      label: "Held by leavers",
      value: String(stats.placesHeldByLeavers),
      sub: "places spent on pupils since removed",
      tone: "warn",
    });
  }

  return (
    <div className="ad-page" data-section={w.section}>
      <p className="ad-back"><Link href={w.back}>{w.backLabel}</Link></p>

      <header className="ad-head">
        <span className={`ad-eyebrow ${w.eyebrow}`}>{isSchool ? <SchoolIcon /> : <OrganisationIcon />} {w.Noun}</span>
        <h1 className="ad-h1">{org.name}</h1>
        <div className="ad-head-chips">
          <span className={`ad-chip ${termTone === "ok" ? "paid" : termTone === "warn" ? "trial" : "expired"}`}>{term}</span>
          <span className={`ad-chip ${paid === "unpaid" ? "neutral" : "paid"}`}>{paidLabel(paid)}</span>
        </div>
        {/* Who they are, as labelled facts. Every number is a readout below,
            where it can be read at a glance instead of picked out of a
            sentence. */}
        <dl className="ad-facts">
          <div className="ad-fact"><dt>Sector</dt><dd>{org.sector ?? "sector not set"}</dd></div>
          {(org.city || org.country) && (
            <div className="ad-fact"><dt>Where</dt><dd>{[org.city, org.country].filter(Boolean).join(", ")}</dd></div>
          )}
          <div className="ad-fact">
            <dt>Contact</dt>
            <dd>
              {org.contactName ?? "not set"}
              {org.contactRole && <small>{org.contactRole}</small>}
              {org.contactPhone && <small>{org.contactPhone}</small>}
            </dd>
          </div>
          <div className="ad-fact"><dt>Stages</dt><dd>{stagesLabel(stages)}</dd></div>
          <div className="ad-fact"><dt>Created</dt><dd>{day(org.createdAt)}</dd></div>
          {org.school?.safeguardingContact && (
            <div className="ad-fact">
              <dt>Safeguarding contact</dt>
              <dd>{org.school.safeguardingContact}{org.school.childLineNumber && <small>{org.school.childLineNumber}</small>}</dd>
            </div>
          )}
        </dl>
        <Kpis items={tiles} />
      </header>

      {/* Who they are and how to reach them. Adults only. */}
      <PeopleCard
        lead={isSchool ? "Teacher" : "Leader"}
        people={people.map((p) => ({
          id: p.id,
          name: p.name,
          email: p.email,
          isHead: p.isHead,
          joined: p.joinedAt ? day(p.joinedAt) : null,
          invited: p.invitedAt ? day(p.invitedAt) : null,
          lastSignIn: p.lastSignInAt ? day(p.lastSignInAt) : null,
          inviteLink: p.inviteToken ? `${proto}://${host}/schools/join/${p.inviteToken}` : null,
        }))}
      />

      {/* Every control that changes the account, side by side, so none of
          them has to be scrolled to. */}
      <div className="ad-ctl-grid" aria-label="Account controls">
        {staffLink && (
          <StaffLinkCard
            link={`${proto}://${host}/schools/join/${staffLink.token}`}
            lockedTo={staffLink.lockedTo}
            staffs={isSchool ? "teachers" : "leaders"}
          />
        )}

        {org.trialExpiresAt && (
          <TrialControl
            orgId={org.id}
            noun={isSchool ? "school" : "group"}
            ended={status === "expired"}
            endsOn={day(org.trialExpiresAt)}
            places={org.seatsPurchased}
          />
        )}

        <PlacesControl orgId={org.id} places={org.seatsPurchased} spent={spent} learners={w.learners} />

        <StagesControl orgId={org.id} stages={stages} noun={isSchool ? "school" : "group"} group={w.group.toLowerCase()} />

        {/* Dates formatted here rather than in the browser, so staff and the
            server never disagree about which day a place was spent. */}
        <CreditPlaces
          orgId={org.id}
          learners={w.learners}
          places={creditable.map((p) => ({ id: p.id, spentOn: day(p.redeemedAt) }))}
        />
      </div>

      <section className="ad-card ad-table-wrap">
        <div className="ad-panel-head">
          <h2 className="ad-h2">{w.groups.charAt(0).toUpperCase() + w.groups.slice(1)} <span className="ad-n">{classes.length}</span></h2>
        </div>
        <table className="ad-table ad-list">
          <thead>
            <tr><th>{w.group}</th><th>Course</th><th>Year</th><th className="ad-num">Pupils</th><th>Code</th><th>{w.lead === "teacher" ? "Teacher" : "Leader"}</th></tr>
          </thead>
          <tbody>
            {classes.map((c) => {
              const course = displayCourseName(courseName(c.product.slug, c.product.name));
              return (
                <tr key={c.id}>
                  <td className="ad-cell-main"><b>{c.name}</b></td>
                  <td data-label="Course"><span className="ad-course" style={{ "--c": courseColor(course) } as CSSProperties}>{course}</span></td>
                  <td data-label="Year">{c.yearGroup ?? "—"}</td>
                  <td data-label="Pupils" className="ad-num"><span className="ad-numcell">{c._count.pupils}</span></td>
                  <td data-label="Code"><code>{c.code}</code></td>
                  <td data-label={w.lead === "teacher" ? "Teacher" : "Leader"}>{c.teacher.name ?? c.teacher.email}</td>
                </tr>
              );
            })}
            {classes.length === 0 && (
              <tr><td colSpan={6} className="ad-empty">No {w.groups} yet - the first {w.lead} hasn&rsquo;t claimed their invite.</td></tr>
            )}
          </tbody>
        </table>
      </section>

      {/* Both account-ending controls in one place, last, so neither
          sits next to everyday buttons. Delete is always visible but
          only works once access is closed: the gate is the closed state
          itself, not a dialog, and the server checks it again. See
          DeleteOrgButton. */}
      <section className="ad-card ad-danger-zone" aria-labelledby="ad-danger-zone-h">
        <h2 className="ad-h2" id="ad-danger-zone-h">Danger zone</h2>
        <p className="ad-note">Revoking access locks every teacher and pupil out and can be undone. Deleting cannot.</p>
        <div className="ad-danger-controls">
          <RevokeButton orgId={org.id} revoked={!!org.revokedAt} />
          <DeleteOrgButton
            orgId={org.id}
            name={org.name}
            noun={isSchool ? "school" : "group"}
            backTo="/admin/schools"
            closed={!!org.revokedAt}
            pupils={pupilsUsed}
            classes={classes.length}
          />
        </div>
      </section>
    </div>
  );
}
