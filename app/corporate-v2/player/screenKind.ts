import type { CourseDef } from "@/app/ai-cleared/engine/courses";
import type { V2Screen } from "./screens";

/* The small Theory / Interactive label in the coach, so a learner can see at
 * a glance whether a screen is for reading or for doing (in the spirit of
 * Cyber Pro's labels, app/pro/learn/stageKinds.tsx).
 *
 * Decided from the screen's kind alone: a Learn screen is Theory; a practice
 * and a Prove question are Interactive (the learner does the work or answers);
 * the result has no label. Opt-in per course (CourseDef.screenLabels): on for
 * AI Fluent only, so AI Cleared and Cyber Awareness draw exactly as before. */

export type ScreenKind = "theory" | "interactive";

export const SCREEN_KIND_LABEL: Record<ScreenKind, string> = { theory: "Theory", interactive: "Interactive" };

export function screenKind(screen: Pick<V2Screen, "kind">): ScreenKind | null {
  switch (screen.kind) {
    case "learn":
      return "theory";
    case "practise":
    case "prove":
      return "interactive";
    default:
      return null;
  }
}

/** The label a screen shows in this course, or null for none. */
export function screenLabelFor(course: Pick<CourseDef, "screenLabels">, screen: Pick<V2Screen, "kind">): ScreenKind | null {
  return course.screenLabels ? screenKind(screen) : null;
}
