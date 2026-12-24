import type { ModuleSummary } from "@/app/ai-cleared/manifests";
import { practisesOf } from "@/app/ai-cleared/engine/types";
import { FLUENT_MODULE_LIST, getFluentModule } from "@/app/ai-fluent/manifests";
import { LIBRARY } from "@/app/ai-fluent/library/catalogue";
import { editionOf } from "@/app/ai-fluent/library/editions";
import { earlierNoteTitles, earlierPromptLabels } from "@/app/ai-fluent/library/earlierCourse";
import { learnerMap } from "@/app/ai-fluent/library/learnerMap";
import type { SavedModule } from "@/app/ai-fluent/home/model";
import { libraryModuleLabel } from "@/app/corporate-v2/player/moduleLabel";

/* What /ai-fluent/playbook says about the course around the learner's
 * saved prompts and notes, by their edition.
 *
 * Edition 1 is exactly as it always was: the nine modules in the aside,
 * "Module n" on each saved prompt, and the lead naming Modules 4 to 9.
 * Edition 2 (the module library) shows the learner's own map (the core,
 * their picks, the finish) in the aside, each saved prompt and note under
 * its place and title in that map, and names the first module on the map
 * whose practice saves to the playbook. */

export type PlaybookView = {
  /* the aside's module list; undefined keeps the course's own (edition 1) */
  list?: ModuleSummary[];
  moduleTitles: Record<number, string>;
  /* the line on a saved prompt, by module number */
  moduleLabels: Record<number, string>;
  lead: string;
  empty: string;
  /* the closing line on whose the page is and how long it is kept */
  footer: string;
};

const EDITION_ONE_LEAD = "At the end of each workflow practice, Modules 4 to 9, you can save your best-scoring prompt here, with one line on when to use it and the check that goes with it. It is yours: your company's admin does not see it. Print it from the browser and keep it by your desk.";
const EDITION_ONE_FOOTER = "Everything here was written about invented practice material. The prompts are stored on your enrolment and deleted with it.";
/* Edition 2 learners bring their own work in, so the page says whose it
 * is, where it is kept and what to leave out. */
const EDITION_TWO_FOOTER = "Your prompts and notes are your own. They are kept with your enrolment and deleted with it. Leave out client names, personal details and passwords.";
const EDITION_ONE_EMPTY = "Your first entry arrives at the end of Module 4, Summarise. Until then the loop, the elements and iterating are the habits; the playbook is where the workflows land.";

/* Whether a module's practice ends with "Save to my playbook". */
export function savesToPlaybook(n: number): boolean {
  const m = getFluentModule(n);
  if (!m) return false;
  return Object.values(m.tracks).some((b) => !!b && practisesOf(b).some((p) => p.kind === "loop" && !!p.playbook));
}

export function playbookView(e: { edition?: number | null; picks?: readonly number[]; modules: readonly SavedModule[] }, preview: boolean): PlaybookView {
  if (editionOf(e.edition) !== 2) {
    return {
      moduleTitles: Object.fromEntries(FLUENT_MODULE_LIST.map((m) => [m.n, m.title])),
      moduleLabels: Object.fromEntries(FLUENT_MODULE_LIST.map((m) => [m.n, `Module ${m.n}`])),
      lead: EDITION_ONE_LEAD,
      empty: EDITION_ONE_EMPTY,
      footer: EDITION_ONE_FOOTER,
    };
  }
  const list = learnerMap(e.picks ?? [], preview);
  /* a learner moved from the nine modules keeps what they saved there,
   * marked as from the earlier course (earlierCourse.ts) */
  const moduleTitles: Record<number, string> = { ...earlierNoteTitles(), ...Object.fromEntries(LIBRARY.map((m) => [m.n, m.title])) };
  /* a prompt saved in a module that is not on their map (not ticked now)
   * goes under its title alone */
  const moduleLabels: Record<number, string> = { ...earlierPromptLabels(), ...Object.fromEntries(LIBRARY.map((m) => [m.n, libraryModuleLabel(m.n, list) ?? m.title])) };
  const saver = list.find((m) => savesToPlaybook(m.n));
  const savers = saver ? `${libraryModuleLabel(saver.n, list)}, ${saver.title}` : null;
  return {
    list,
    moduleTitles,
    moduleLabels,
    lead: `At the end of a practice that offers it${savers ? `, starting with ${savers}` : ""}, you can save your best-scoring prompt here, with one line on when to use it and the check that goes with it. It is yours: your company's admin does not see it. Print it from the browser and keep it by your desk.`,
    empty: savers ? `Your first entry arrives at the end of ${savers}.` : "Your first entry arrives at the end of a practice that offers it.",
    footer: EDITION_TWO_FOOTER,
  };
}
