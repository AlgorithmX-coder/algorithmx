import Link from "next/link";
import { SP_GO } from "@/app/components/school-portal/PortalShell";
import { packCourseFor, packHref, packsFor } from "@/app/lib/teacherPacks";
import { EXTENSIONS as OPS_EXTENSIONS } from "@/app/operators/range/extensions";
import { EXTENSIONS as PRO_EXTENSIONS } from "@/app/pro/extensions";
import { EXTENSION_CASES as EXPLORERS_EXTENSION_CASES, caseLabel, extensionForCase } from "@/app/explorers/extensions";
import { EXTENSION_WEEKS as HEROES_EXTENSION_WEEKS, extensionStaffName as heroesExtensionName } from "@/app/lesson/extensions";
import "../../packs/packs.css";

/**
 * Teaching help on the class page, by the shape of the course.
 *
 * Cyber Heroes and Cyber Explorers are teacher led, so their classes get
 * the lesson plans: every pack that exists for the course, nothing promised.
 * Cyber Ops and Cyber Pro are worked through by the learners themselves, so
 * their classes get one line about the optional module Extensions instead,
 * named from the same registries the courses play from.
 */

/** Above this many packs the list folds away behind one line, so a class
 * page with a whole course of packs stays short. */
const FOLD_AFTER = 3;

/** The teacher pack panel, or nothing for a course without packs. */
export function TeacherPackPanel({ courseSlug }: { courseSlug: string }) {
  const course = packCourseFor(courseSlug);
  const packs = course ? packsFor(course) : [];
  if (packs.length === 0) return null;
  /* When every pack is described the same way, say it once, not on every row. */
  const shared = packs.every((p) => p.summary === packs[0].summary) ? packs[0].summary : null;
  const many = packs.length > FOLD_AFTER;
  const rows = (
    <ol className="sp-pk-list" data-many={many ? "" : undefined}>
      {packs.map((p) => (
        <li key={`${p.course}-${p.n}`} className="sp-pk-row">
          <div className="t">
            <b>{p.title}</b>
            {!shared && <small>{p.summary}</small>}
          </div>
          <div className="sp-pk-acts">
            <Link href={packHref(p)} className="sp-btn" data-kind="ghost">
              {many ? "Teacher pack" : "Open the pack"}
              {SP_GO}
            </Link>
            {p.resources && (
              <Link href={`${packHref(p)}?doc=resources`} className="sp-btn" data-kind="ghost">
                Resource pack{SP_GO}
              </Link>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
  return (
    <section className="sp-panel sp-pk" aria-labelledby="sp-pk-h">
      <h2 id="sp-pk-h">{packs.length === 1 ? "Teacher pack" : "Teacher packs"}</h2>
      <p className="lede">
        Everything you need to run the lesson, ready to read on screen or print.
        {shared && <> {shared}</>}
      </p>
      {many ? (
        <details className="sp-pk-fold">
          <summary>
            Show all {packs.length} packs, one for every {course === "heroes" ? "week" : "case"}
          </summary>
          {rows}
        </details>
      ) : (
        rows
      )}
    </section>
  );
}

/** The Extensions that exist for a Cyber Ops, Cyber Pro, Cyber Explorers or Cyber Heroes class, by name. */
export function extensionNames(courseSlug: string): string[] {
  if (courseSlug === "cyberstart") {
    return Object.keys(OPS_EXTENSIONS)
      .map(Number)
      .sort((a, b) => a - b)
      .map((m) => `Module ${m}: ${OPS_EXTENSIONS[m].title}`);
  }
  if (courseSlug === "cyberstart-pro") {
    return [...PRO_EXTENSIONS.values()].sort((a, b) => a.module - b.module).map((e) => `Module ${e.module}: ${e.title}`);
  }
  if (courseSlug === "cyberexplorers") {
    return EXPLORERS_EXTENSION_CASES.map((n) => `${caseLabel(n)}: ${extensionForCase(n)?.title ?? ""}`);
  }
  if (courseSlug === "cyber-heroes") return HEROES_EXTENSION_WEEKS.map(heroesExtensionName);
  return [];
}

/** One staff line about the Extensions, beside the per-learner Extensions line. */
export function ExtensionsNote({ courseSlug, people }: { courseSlug: string; people: string }) {
  const names = extensionNames(courseSlug);
  if (names.length === 0) return null;
  const counts = courseSlug === "cyberstart-pro" ? "their certificate" : courseSlug === "cyber-heroes" ? "their badges" : "their rank";
  return (
    <p className="sp-xn">
      <b>{names.length === 1 ? "Extension" : "Extensions"}</b>
      <span className="names">{names.join(" · ")}</span>
      <span className="why">
        {people.charAt(0).toUpperCase() + people.slice(1)} are offered it when they {courseSlug === "cyberexplorers" ? "close the case" : courseSlug === "cyber-heroes" ? "finish the week" : "finish the module"}. It is
        optional, and it never counts towards {counts}.
      </span>
    </p>
  );
}
