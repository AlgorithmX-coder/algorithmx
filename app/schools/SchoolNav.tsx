import Link from "next/link";
import type { LearnerOrgKind } from "@prisma/client";
import type { ClassScope } from "@/app/lib/classScope";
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
  school: { kind: LearnerOrgKind; scope: ClassScope };
  current?: "overview" | "classes" | "teach";
}) {
  const w = wordsFor(school.kind);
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
      <SignOut className="sp-out" />
    </>
  );
}
