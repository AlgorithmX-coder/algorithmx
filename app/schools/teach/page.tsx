import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/app/lib/auth";
import { getTeacherContext } from "@/app/lib/schoolAccess";
import { listClasses } from "@/app/lib/schoolClasses";
import { courseName } from "@/app/lib/schoolPlaces";
import { WEEK_CONTENT, getAvailableWeeks } from "@/app/lesson/weekContent";
import { isStaffUser } from "@/app/lib/aiClearedStaff";
import { listShareLinks } from "@/app/lib/packShare";
import { weekArtPosition, weekArtSrc } from "@/app/lesson/weekContent/weekArt";
import { writtenWeeks } from "./packs";
import { plain } from "./packs/text";
import PortalShell, { SP_CORNERS } from "@/app/components/school-portal/PortalShell";
import { courseLook } from "@/app/components/school-house/courseArt";
import CourseLockup from "@/app/components/CourseLockup";
import type { CSSProperties } from "react";
import { wordsFor } from "../words";
import Locked from "./Locked";
import { closedScreen } from "../closedScreen";
import SharePanel from "./SharePanel";
import SchoolNav from "../SchoolNav";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Teacher packs | Cyber Heroes",
  robots: { index: false, follow: false },
};

export default async function TeachIndexPage() {
  // ── GATE ─────────────────────────────────────────────────────────
  const session = await auth();
  if (!session?.user?.id) redirect("/schools/login?callbackUrl=%2Fschools%2Fteach");
  const ctx = await getTeacherContext(session.user.id);
  if (!ctx) return <Locked email={session.user.email} />;
  const closed = closedScreen(ctx);
  if (closed) return closed;

  const ready = new Map(writtenWeeks().map((p) => [p.n, p]));
  const unwritten = getAvailableWeeks().filter((n) => !ready.has(n));
  /* Sending a week to another school is ours to do, not a teacher's. */
  const ours = await isStaffUser(session.user.id);
  const links = ours ? await listShareLinks(ctx.orgId) : [];

  /* Which OTHER courses this school actually runs. Packs exist for Cyber
     Heroes alone, and a teacher who runs an Explorers class should be
     told that here rather than left to work it out from a page headed
     with somebody else's course. Read from their own classes so the
     line names their courses rather than disclaiming in general. */
  const otherCourses = Array.from(
    new Set(
      (await listClasses({ orgId: ctx.orgId }))
        .filter((c) => c.product.slug !== "cyber-heroes")
        .map((c) => courseName(c.product.slug, c.product.name)),
    ),
  ).sort();

  const w = wordsFor(ctx.kind);
  const look = courseLook("cyber-heroes");

  return (
    <PortalShell nav={<SchoolNav school={ctx} current="teach" />}>
      <header className="sp-head" data-art="" style={{ "--a": look.accent, "--a2": look.accent2 } as CSSProperties}>
        <div className="art" aria-hidden="true"><Image src={look.art} alt="" fill sizes="520px" priority style={{ objectPosition: look.pos }} /></div>
        <div className="copy">
          <span className="sp-eyebrow">
            <i />
            <span>{ctx.orgName}</span> &middot; <b>{w.Staff} packs</b>
          </span>
          <span className="sp-lockline" aria-hidden="true"><CourseLockup id="heroes" tone="sand" size={0.92} /></span>
          <h1><span className="sp-vh">Cyber Heroes </span>{w.Staff} <span className="acc">packs</span></h1>
          <div className="sp-chips">
            <span className="sp-chip">Ages 6&ndash;9</span>
            <span className="sp-chip">One pack per week</span>
            <span className="sp-chip">For the adult at the front of the room</span>
          </div>
        </div>
      </header>

      <section className="sp-panel" data-seam="">
        {SP_CORNERS}
        <p>
          <b>Each pack is one lesson.</b> Ten minutes with you, forty five on the computers where
          the game teaches and tests them, then ten minutes talking it through. The pack gives you
          the board to put on the screen, the script to read from, and a sheet you can print.
        </p>
      </section>

      {otherCourses.length > 0 && (
        <p className="sp-banner" data-tone="warn">
          <b>These packs are for Cyber Heroes.</b> You also run{" "}
          {otherCourses.length === 1
            ? otherCourses[0]
            : `${otherCourses.slice(0, -1).join(", ")} and ${otherCourses[otherCourses.length - 1]}`}
          , and there are no packs for{" "}
          {otherCourses.length === 1 ? "that course" : "those courses"} yet. The weeks themselves
          are live and the children can play them; it is the adult-facing pack that is still
          being written.
        </p>
      )}

      <section className="sp-packroom" aria-labelledby="sp-ready-h">
        <h2 id="sp-ready-h">Ready to <span className="acc">teach</span></h2>
        <ol className="sp-packs">
          {writtenWeeks().map((p) => (
            <li key={p.n}>
              <div className="art" aria-hidden="true">
                <Image src={weekArtSrc(p.n)} alt="" fill sizes="(max-width: 640px) 100vw, 300px" style={{ objectPosition: weekArtPosition(p.n) }} />
                <span className="n">Week {p.n}</span>
                {p.brief && <span className="flag">Read first</span>}
              </div>
              <div className="what">
                <Link href={`/schools/teach/${p.n}`}>{plain(p.title)}</Link>
                <small>{plain(p.sub)}</small>
              </div>
              <p>
                {p.slides.length} slides. {p.brief ? "Carries a briefing to read before you teach it. " : ""}
                Games: {plain(p.games)}.
              </p>
            </li>
          ))}

          {/* The remaining weeks, named from the course itself rather than from
              a second list here that could drift out of step with it. With
              every week written there are none. */}
          {unwritten.map((n) => (
            <li key={n} data-soon="">
              <div className="art" aria-hidden="true"><span className="n">Week {n}</span></div>
              <div className="what">
                <b>{WEEK_CONTENT[n].title}</b>
                <small>Being written</small>
              </div>
              <p>The week itself is live and the children can play it. The teacher pack for it is not written yet.</p>
            </li>
          ))}
        </ol>
        <p className="foot">
          Every pack mirrors the week the children actually play, so the words on your board are
          the words on their screens.
        </p>
      </section>

      {ours && (
        <section className="sp-panel">
          <SharePanel
            weeks={writtenWeeks().map((p) => ({ n: p.n, title: plain(p.title) }))}
            links={links}
          />
        </section>
      )}
    </PortalShell>
  );
}
