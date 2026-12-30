import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/app/lib/auth";
import { packAccess } from "@/app/lib/teacherPackAccess";
import { PACK_COURSE_SLUG, packDocFrom, packDocument, packDocumentHref, packHref } from "@/app/lib/teacherPacks";
import PortalShell, { SP_BACK } from "@/app/components/school-portal/PortalShell";
import { courseLook } from "@/app/components/school-house/courseArt";
import CourseLockup from "@/app/components/CourseLockup";
import SchoolNav from "../../../SchoolNav";
import Locked from "../../../Locked";
import { closedScreen } from "../../../closedScreen";
import { wordsFor } from "../../../words";
import PackViewer, { PrintPackButton } from "./PackViewer";
import "../../packs.css";

/**
 * One teacher pack: the lesson plan for a Cyber Heroes week or a Cyber
 * Explorers case, read on screen and printed from here. A pack with a
 * resource pack (worksheet, group activity, answers) shows two tabs, one per
 * document; ?doc=resources opens the second.
 *
 * Gated exactly as the class page is (signed in, staff of a school, school
 * open), plus the school must run the pack's course. The pack itself comes
 * from the document route beside this page, which asks the same question.
 */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Teacher pack | AlgorithmX",
  robots: { index: false, follow: false, nocache: true },
};

export default async function PackPage({
  params,
  searchParams,
}: {
  params: Promise<{ course: string; n: string }>;
  searchParams: Promise<{ doc?: string }>;
}) {
  const { course, n } = await params;
  const { doc: docParam } = await searchParams;

  // ── GATE ─────────────────────────────────────────────────────────
  const session = await auth();
  const access = await packAccess(session?.user?.id, course, n);
  if (access.state === "signed-out") {
    redirect(`/schools/login?callbackUrl=${encodeURIComponent(`/schools/packs/${course}/${n}`)}`);
  }
  if (access.state === "no-school") return <Locked email={session?.user?.email} />;
  if (access.state === "closed") return closedScreen(access.school);
  if (access.state === "missing") notFound();

  const { school, pack } = access;
  const w = wordsFor(school.kind);
  const look = courseLook(PACK_COURSE_SLUG[pack.course]);
  /* An address asking for a resource pack this lesson does not have shows the teacher pack. */
  const asked = packDocFrom(docParam);
  const which = packDocument(pack, asked) ? asked : "teacher";
  const doc = packDocument(pack, which) ?? pack;
  const src = packDocumentHref(pack, which);
  const docName = which === "resources" ? "resource pack" : "teacher pack";

  return (
    <PortalShell nav={<SchoolNav school={school} current="classes" />}>
      <header className="sp-head spk-head" data-art="" style={{ "--a": look.accent, "--a2": look.accent2 } as CSSProperties}>
        <div className="art" aria-hidden="true"><Image src={look.art} alt="" fill sizes="520px" priority style={{ objectPosition: look.pos }} /></div>
        <div className="copy">
          <Link href="/schools/classes" className="sp-back">
            {SP_BACK}
            <span>All {w.groups}</span>
          </Link>
          <span className="sp-eyebrow">
            <i />
            <span>Teacher pack</span>
          </span>
          <span className="sp-lockline" role="img" aria-label={pack.course === "heroes" ? "Cyber Heroes" : "Cyber Explorers"}>
            <CourseLockup id={look.lockup} tone="sand" size={0.92} />
          </span>
          <h1>{pack.title}</h1>
          <p className="spk-sum">{pack.summary}</p>
          <div className="sp-chips">
            <span className="sp-chip">{doc.pages} A4 pages</span>
          </div>
        </div>
        <div className="sp-acts">
          <PrintPackButton src={src} label={which === "resources" ? "Print the resource pack" : "Print the pack"} />
          <a href={src} target="_blank" rel="noopener" className="sp-btn" data-kind="ghost">
            Open in a new tab
          </a>
        </div>
      </header>

      {pack.resources && (
        <nav className="spk-tabs" aria-label="Documents in this pack">
          <Link href={packHref(pack)} className="spk-tab" aria-current={which === "teacher" ? "page" : undefined} scroll={false}>
            <b>Teacher pack</b>
            <small>Run the hour, {pack.pages} pages</small>
          </Link>
          <Link href={`${packHref(pack)}?doc=resources`} className="spk-tab" aria-current={which === "resources" ? "page" : undefined} scroll={false}>
            <b>Resource pack</b>
            <small>Worksheet, group activity and answers, {pack.resources.pages} pages</small>
          </Link>
        </nav>
      )}

      {/* Keyed by document, so switching tabs measures the new one afresh. */}
      <PackViewer key={src} src={src} title={`${pack.title}, ${docName}`} pages={doc.pages} />
    </PortalShell>
  );
}
