import Link from "next/link";
import type { LearnerOrgKind } from "@prisma/client";
import type { ClassScope } from "@/app/lib/classScope";
import type { SchoolChoice } from "@/app/lib/schoolChoice";
import { chooseSchoolFromMenu } from "./schoolChoice.actions";
import SignOut from "./SignOut";
import { wordsFor } from "./words";

/**
 * The same menu on every page behind the school sign-in, in the same order:
 * overview (only for whoever holds the licence), classes, packs, sign out.
 *
 * A teacher bouncing off a link they were shown is worse than no link, so the
 * overview is offered on the same fact that opens it: a scope with no
 * teacherId is the whole school, which is the head.
 */
export default function SchoolNav({
  school,
  current,
}: {
  school: { kind: LearnerOrgKind; scope: ClassScope; orgId?: string; schools?: readonly SchoolChoice[] };
  current?: "overview" | "classes" | "teach";
}) {
  const w = wordsFor(school.kind);
  const here = school.schools?.find((s) => s.orgId === school.orgId);
  const others = (school.schools ?? []).filter((s) => s.orgId !== school.orgId);
  const link = (key: typeof current, href: string, label: string) => (
    <Link href={href} className="sp-nav-a" aria-current={current === key ? "page" : undefined}>
      {label}
    </Link>
  );
  return (
    <>
      <span className="sp-track">
        {school.scope.teacherId === undefined && link("overview", "/schools/overview", "Overview")}
        {link("classes", "/schools/classes", w.Groups)}
        {link("teach", "/schools/teach", `${w.Staff} packs`)}
      </span>
      {/* Somebody in two schools. Native details, so it opens with no script. */}
      {others.length > 0 && (
        <details className="sp-switch">
          <summary aria-label={`You are in ${here?.name ?? "this school"}. Change school`}>
            <span>{here?.name ?? "Change school"}</span>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
          </summary>
          <form action={chooseSchoolFromMenu}>
            <b>Change to</b>
            {others.map((s) => (
              <button key={s.orgId} type="submit" name="orgId" value={s.orgId}>
                {s.name}
                {s.live ? null : <small>Closed</small>}
              </button>
            ))}
          </form>
        </details>
      )}
      <SignOut className="sp-out" />
    </>
  );
}
