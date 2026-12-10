import type { Tool } from "@/app/ai-cleared/engine/types";
import { isTool } from "@/app/corporate-v2/player/toolChoice";

/* AI Fluent's first question: which AI tool the learner uses. The course
 * home asks it before anything else, through the picker at
 * /ai-fluent/tool, and the answer is kept on the learner's Enrolment.
 * Plain functions, so the server pages and the tests share them. */

export const FLUENT_TOOL_PICKER = "/ai-fluent/tool";
/* The top right "Change" on the course home: the picker, then back home. */
export const FLUENT_TOOL_CHANGE = "/ai-fluent/tool?back=/ai-fluent/course";

/* The tool the course home shows, or null when the learner has not
 * answered yet and must be sent to the question first. The saved account
 * value wins. `carried` is the ?tool= the picker adds when the save failed,
 * so a learner whose save did not go through still reaches the course
 * instead of being sent round to the question again. */
export function courseHomeTool(saved: string | null | undefined, carried: string | string[] | undefined): Tool | null {
  if (isTool(saved)) return saved;
  const c = Array.isArray(carried) ? carried[0] : carried;
  return isTool(c) ? c : null;
}
