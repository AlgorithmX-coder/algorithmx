import Link from "next/link";
import Image from "next/image";
import type { CSSProperties } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/app/lib/auth";
import { getSchoolContext, listArchivedClasses, listClasses } from "@/app/lib/schoolClasses";
import { courseName, listSchoolCourses } from "@/app/lib/schoolPlaces";
import { trialStatus } from "@/app/lib/orgTrial";
import PortalShell, { SP_CORNERS, SP_GO } from "@/app/components/school-portal/PortalShell";
import { UsedRing } from "@/app/components/school-house/SchoolHouse";
import { courseLook } from "@/app/components/school-house/courseArt";
import CourseLockup from "@/app/components/CourseLockup";
import Locked from "../Locked";
import { closedScreen } from "../closedScreen";
import NewClass from "./NewClass";
import { AccreditedStrip } from "@/app/components/accreditation/AccreditedStrip";
import SchoolNav from "../SchoolNav";
import { wordsFor } from "../words";
import SchoolTour from "./SchoolTour";
import { schoolTourAccount } from "./tourAccount";
import { classesTourAutoStarts } from "./tours";

/**
 * A teacher's classes.
 *
 * The first screen of the school platform. The list comes first, because
 * going into a class is what a teacher does here nearly every time; making
 * one is a once-a-year job and sits underneath. A class with nobody in it
 * says so on its card, because adding pupils is the next job.
 *
 * Drawn in the light house (PortalShell, school-portal.css).
 */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  /* Not "for schools": metadata runs before we know whether this is a
     school or a youth organisation, and two queries for a browser tab is
     not a trade worth making. Saying neither is true for both. */
  title: "Classes | AlgorithmX",
  /* a list of children's names is never indexed */
  robots: { index: false, follow: false, nocache: true },
};

export default async function ClassesPage({ searchParams }: { searchParams: Promise<{ handed?: string }> }) {
  /* A teacher who hands a class over can no longer open it, so they land
     here, and here is where they are told it worked. */
  const { handed } = await searchParams;
  // ── GATE ─────────────────────────────────────────────────────────
  const session = await auth();
  if (!session?.user?.id) redirect("/schools/login?callbackUrl=%2Fschools%2Fclasses");
  const school = await getSchoolContext(session.user.id);
  if (!school) return <Locked email={session.user.email} />;
  const closed = closedScreen(school);
  if (closed) return closed;

  const [classes, archived, courses] = await Promise.all([
    listClasses(school.scope),
    /* Last year's. Listed quietly underneath rather than hidden, so a class
       archived by mistake can be found again, and so last year's work can
       still be read: that is the whole reason a class is archived rather
       than deleted. */
    listArchivedClasses(school.scope),
    listSchoolCourses(school.stages),
  ]);
  const w = wordsFor(school.kind);
  const left = school.seatsPurchased - school.seatsUsed;
  /* A trial is not a small licence, and must never be described as one. */
  const onTrial = trialStatus(school.trialExpiresAt) === "active";
  const trialEnds = school.trialExpiresAt
    ? new Date(school.trialExpiresAt).toLocaleDateString("en-GB", { day: "numeric", month: "long" })
    : null;
  const full = left <= 0;
  /* Nothing at all yet: the make-a-class panel is the page. */
  const first = classes.length === 0 && archived.length === 0;
  const count = (n: number) => `${n} ${n === 1 ? w.person : w.people}`;

  return (
    <PortalShell
      nav={<SchoolNav school={school} current="classes" />}
    >
      <header className="sp-head">
        <div className="copy">
          {/* The stored name exactly as the school gave it: never
              title-cased, never upper-cased. */}
          <span className="sp-eyebrow">
            <i />
            <span>{school.orgName},</span> <b>{w.Groups}{onTrial ? "," : ""}</b>
            {onTrial && <b>Trial ends {trialEnds}</b>}
          </span>
          <h1>Your <span className="acc">{w.groups}</span></h1>
          {/* The first-visit tour, and the button that replays it. */}
          <SchoolTour account={schoolTourAccount(session.user.id)} w={w} autoStart={classesTourAutoStarts(classes.length, archived.length)} />
        </div>
        <div className="sp-licence">
          {SP_CORNERS}
          <UsedRing used={school.seatsUsed} total={school.seatsPurchased} size={92} label="used" />
          <div>
            <div className="lab">{onTrial ? "Trial places" : "Places used"}</div>
            <div className="big">
              {school.seatsUsed} of {school.seatsPurchased}
            </div>
            <small data-full={full ? "" : undefined}>
              {full ? (onTrial ? "no places left" : "your licence is full") : `${left} left`}
            </small>
          </div>
        </div>
      </header>

      {handed === "yes" && (
        <p className="sp-banner" data-tone="ok" role="status">
          <b>Handed over.</b> That {w.group} now belongs to your colleague, so it is no longer on this page. The codes and cards still work.
        </p>
      )}

      {classes.length > 0 && (
        <section className="sp-grid" aria-label={`Your ${w.groups}`}>
          {classes.map((c) => {
            const n = c._count.pupils;
            const look = courseLook(c.product.slug);
            return (
              <article key={c.id} className="sp-card" data-empty={n === 0 ? "" : undefined} style={{ "--a": look.accent, "--a2": look.accent2 } as CSSProperties}>
                <div className="bd">
                  <span className="lock"><CourseLockup id={look.lockup} tone="sand" size={0.78} /></span>
                  <Link href={`/schools/classes/${c.id}`} className="cname" aria-label={`${c.name}, ${courseName(c.product.slug, c.product.name)}`}>
                    {c.name}
                  </Link>
                  <p className="yrs">
                    {c.yearGroup ? `${w.yearLabel} ${c.yearGroup}, ` : ""}{n === 0 ? `${c.yearGroup ? "no" : "No"} ${w.people} yet` : count(n)}
                  </p>
                  <div className="low">
                    {n === 0 ? (
                      <Link href={`/schools/classes/${c.id}#add`} className="sp-pill">
                        Add {w.people}{SP_GO}
                      </Link>
                    ) : (
                      /* A real link. It was a picture of a button: a span drawn
                         above the card's own click area, so pressing it did
                         nothing (UAT 2026-12-10). The name link above already
                         says where this goes, so this one stays out of the
                         tab order and the reading order rather than saying
                         it twice. */
                      <Link href={`/schools/classes/${c.id}`} className="sp-pill" data-kind="open" aria-hidden="true" tabIndex={-1}>
                        Open {w.group}{SP_GO}
                      </Link>
                    )}
                  </div>
                </div>
                <div className="win">
                  <Image src={look.art} alt="" fill sizes="(max-width: 700px) 100vw, 300px" style={{ objectPosition: look.pos }} />
                  <span className="code">{c.code}</span>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {archived.length > 0 && (
        <>
          <h2 className="sp-section-h">Last year</h2>
          <section className="sp-grid" aria-label="Last year">
            {archived.map((c) => (
              <article key={c.id} className="sp-card" data-ended="">
                <div className="bd">
                <span className="lock"><CourseLockup id={courseLook(c.product.slug).lockup} tone="sand" size={0.78} /></span>
                <Link href={`/schools/classes/${c.id}`} className="cname" aria-label={`${c.name}, ${courseName(c.product.slug, c.product.name)}`}>
                  {c.name}
                </Link>
                <p className="yrs">
                  {c.yearGroup ? `${w.yearLabel} ${c.yearGroup}, ` : ""}{count(c._count.pupils)}
                </p>
                <span className="meta">
                  Year ended{" "}
                  {c.archivedAt
                    ? new Date(c.archivedAt).toLocaleDateString("en-GB", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })
                    : ""}
                </span>
                </div>
                <div className="win">
                  <Image src={courseLook(c.product.slug).art} alt="" fill sizes="300px" style={{ objectPosition: courseLook(c.product.slug).pos }} />
                </div>
              </article>
            ))}
          </section>
          <p className="sp-small">
            Nobody in these can sign in. Open one to read the work, to move a {w.person} into a
            live {w.group}, or to put the {w.group} back.
          </p>
        </>
      )}

      <section className="sp-panel" data-seam="">
        {SP_CORNERS}
        <NewClass
          placesLeft={left}
          courses={courses}
          onTrial={onTrial}
          trialEnds={trialEnds}
          w={w}
          first={first}
          foot={
            <>
              Each {w.person} gets their own login card with the {w.group} code on it. They pick
              their name from the list and tap a picture password, so nobody has to remember an
              email address or type one.
            </>
          }
        />
      </section>

      <AccreditedStrip seals={["ylea", "cpd"]} title="YLEA and CPD accredited courses" style={{ margin: "22px 0 18px" }}>
        Every {w.person} who completes Cyber Heroes, Cyber Explorers or Cyber Ops receives a YLEA
        accredited certificate. Cyber Pro carries a CPD accredited certificate.
      </AccreditedStrip>

      <p className="sp-small">
        An account holds a {w.person}&rsquo;s name, a colour and a {w.group}. No date of birth, no
        email address, no photo, and nothing they have to remember except which picture comes
        first.
      </p>
    </PortalShell>
  );
}
