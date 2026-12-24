import { moduleListFor } from "@/app/lib/courseModules";
import { modulesProgress } from "@/app/lib/courseProgress";
import { editionOf, needsPicker } from "@/app/ai-fluent/library/editions";
import { learnerMap } from "@/app/ai-fluent/library/learnerMap";
import { fluentHome, type SavedModule } from "@/app/ai-fluent/home/model";
import { libraryModuleLabel } from "@/app/corporate-v2/player/moduleLabel";
import type { CourseSlug } from "@/app/ai-cleared/engine/courses";

/* One course card on /cyber-secured, the page a company's staff land on:
 * how far the learner has got and where "Continue" goes.
 *
 * AI Fluent's edition 2 (the module library) follows its own course home:
 * the count is the core, the finish and four chosen (modulesProgress), and
 * Continue goes where the course home's Resume goes (fluentHome, over the
 * core, their picks and the finish), named by its place in their map.
 * Before they have chosen their tool and modules, Continue goes to the
 * course home, where the picker is. Every other enrolment, AI Fluent
 * edition 1 included, is worked out exactly as it always was.
 * AI Fluent edition 3 (moved to the library after finishing the earlier
 * course) is the library here too, and stays Finished by its earlier
 * completion date; its course home keeps the certificate in reach. */

export type HomeEnrolment = {
  completedAt: Date | null;
  edition?: number | null;
  tool?: string | null;
  toolPlan?: string | null;
  picks?: readonly number[];
  modules: readonly (SavedModule & { updatedAt: Date })[];
  /* AI Fluent: an edition 1 row never begun, which moves to the library
   * when they open the course (app/lib/fluentUpgrade.ts). Shown as the
   * library already, so the card never reads "0 of 9" first. */
  untouched?: boolean;
};

export type TrackView = { total: number; done: number; complete: boolean; next: { href: string; label: string } | null; last: number };

export function securedTrackView(t: { slug: CourseSlug; base: string; home: string }, e: HomeEnrolment, preview: boolean): TrackView {
  const last = Math.max(0, ...e.modules.map((m) => m.updatedAt.getTime()));
  if (t.slug === "ai-fluent" && (editionOf(e.edition) === 2 || e.untouched)) {
    const { done, total } = modulesProgress("ai-fluent", 2, e.modules);
    const complete = !!e.completedAt;
    if (needsPicker({ ...e, edition: 2 })) return { total, done, complete, next: complete ? null : { href: t.home, label: "Choose your modules" }, last };
    const saved = e.modules.map((m) => ({ module: m.module, phase: m.phase, screen: m.screen, completedAt: m.completedAt }));
    const list = learnerMap(e.picks ?? [], preview);
    const resume = fluentHome(list, saved.filter((m) => list.some((x) => x.n === m.module)), complete).resume;
    return { total, done, complete, next: resume ? { href: `${t.base}/m/${resume.n}`, label: `${libraryModuleLabel(resume.n, list) ?? "Module"}: ${resume.title}` } : null, last };
  }
  const list = moduleListFor(t.slug).filter((m) => m.available);
  const doneSet = new Set(e.modules.filter((m) => m.completedAt).map((m) => m.module));
  const touched = new Set(e.modules.map((m) => m.module));
  const done = list.filter((m) => doneSet.has(m.n)).length;
  const next = list.find((m) => !doneSet.has(m.n) && touched.has(m.n)) ?? list.find((m) => !doneSet.has(m.n)) ?? null;
  return { total: list.length, done, complete: !!e.completedAt || (list.length > 0 && done === list.length), next: next ? { href: `${t.base}/m/${next.n}`, label: `Module ${next.n}: ${next.title}` } : null, last };
}
