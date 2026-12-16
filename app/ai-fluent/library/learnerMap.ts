import type { ModuleSummary } from "@/app/ai-cleared/manifests";
import { isBegun, type SavedModule } from "@/app/ai-fluent/home/model";
import { courseList } from "./editions";

/* An edition 2 learner's course map: the core, what they ticked, any other
 * module they have begun, then the finish. The one rule behind every
 * "Module n" they see (the course home, the module player, the Cyber
 * Secured home and the playbook), so a module's number is the same
 * everywhere. A module only opened (a Learn row at screen 0) is not begun
 * and does not join the map.
 *
 * `opening`: the module the player is opening. It joins the map while it is
 * open, in the place it keeps once begun, so the player can number it and
 * count it on the result screen. */
export function learnerMap(picks: readonly number[], saved: readonly SavedModule[], preview: boolean, opening?: number): ModuleSummary[] {
  const begun = saved.filter(isBegun).map((m) => m.module);
  return courseList(2, picks, opening === undefined ? begun : [...begun, opening], preview);
}
