import Link from "next/link";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/app/lib/auth";
import { getSchoolContext } from "@/app/lib/schoolClasses";
import { getClassProgress } from "@/app/lib/classProgress";
import PortalShell, { SP_BACK } from "@/app/components/school-portal/PortalShell";
import SchoolNav from "../../../../SchoolNav";
import Locked from "../../../../Locked";
import { closedScreen } from "../../../../closedScreen";
import { wordsFor } from "../../../../words";
import PrintReport from "../PrintReport";
import PupilSheet from "../PupilSheet";
import TeacherNotes from "../TeacherNotes";
import "../report.css";

/**
 * One pupil's report (UAT 2026-12-10): the class report, for a single child,
 * on a sheet of their own.
 *
 * The same gate and the same query as the class report, re-checked here
 * rather than assumed: the class is read scoped to this teacher's own
 * school, and the pupil is then found INSIDE that class, so a pupil id from
 * anywhere else comes back as not found.
 */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pupil report | AlgorithmX",
  robots: { index: false, follow: false, nocache: true },
};

export default async function PupilReportPage({ params }: { params: Promise<{ id: string; pupil: string }> }) {
  const { id, pupil: pupilId } = await params;

  // GATE
  const session = await auth();
  if (!session?.user?.id) {
    redirect(`/schools/login?callbackUrl=${encodeURIComponent(`/schools/classes/${id}/report/${pupilId}`)}`);
  }
  const school = await getSchoolContext(session.user.id);
  if (!school) return <Locked email={session.user.email} />;
  const closed = closedScreen(school);
  if (closed) return closed;

  const klass = await getClassProgress(school.scope, id);
  if (!klass) notFound();
  const pupil = klass.pupils.find((p) => p.id === pupilId);
  if (!pupil) notFound();

  const w = wordsFor(school.kind);

  return (
    <PortalShell nav={<SchoolNav school={school} current="classes" />}>
      <style>{"@page{size:A4 portrait;margin:14mm}"}</style>
      <header className="sp-head" data-noprint="">
        <div className="copy">
          <Link href={`/schools/classes/${id}/report`} className="sp-back">
            {SP_BACK}
            <span>Back to the {w.group} report</span>
          </Link>
          <span className="sp-eyebrow">
            <i />
            <span>{school.orgName}</span> &middot; <b>Report</b>
          </span>
          <h1>{pupil.fullName}</h1>
          <div className="sp-chips">
            <span className="sp-chip">{klass.className}</span>
            <span className="sp-chip">{klass.courseName}</span>
          </div>
        </div>
        <PrintReport />
      </header>

      <div className="axrep">
        <PupilSheet
          klass={klass}
          pupil={pupil}
          orgName={school.orgName}
          w={w}
          printedOn={new Date()}
          notes={<TeacherNotes storageKey={`${id}:${pupil.id}`} about={pupil.fullName} />}
        />
      </div>
    </PortalShell>
  );
}
