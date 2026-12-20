import type { ModuleSummary } from "@/app/ai-cleared/manifests";
import { courseList } from "./editions";

/* An edition 2 learner's course map: the core, what they ticked, then the
 * finish. The one rule behind every "Module n" they see (the course home,
 * the module player, the Cyber Secured home and the playbook), so a
 * module's number is the same everywhere. A module they unticked leaves the
 * map, begun or passed; its progress stays saved and comes back with it if
 * they tick it again.
 *
 * `opening`: the module the player is opening. It joins the map while it is
 * open, in the place it would take if ticked, so the player can number it
 * and count it on the result screen. That is also how a module they have
 * not ticked opens by its address: it still opens, and numbers itself. */
export function learnerMap(picks: readonly number[], preview: boolean, opening?: number): ModuleSummary[] {
  return courseList(2, picks, opening === undefined ? [] : [opening], preview);
}
