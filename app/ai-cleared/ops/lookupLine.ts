import { COURSES } from "@/app/ai-cleared/engine/courses";
import type { LookupHit } from "@/app/lib/aiClearedOps";

/* A lookup row's course and where the person is on it, e.g.
 * "Cyber Awareness · 3 modules done". The course name and the finished
 * word come from the course itself (engine/courses.ts), so every course
 * reads the same way. */
export function lookupCourseLine(h: Pick<LookupHit, "course" | "status" | "modulesDone">): string {
  const c = COURSES[h.course];
  const state =
    h.status === "cleared"
      ? c.stateWord.charAt(0).toUpperCase() + c.stateWord.slice(1)
      : h.status === "started"
        ? `${h.modulesDone} modules done`
        : "Invited, not yet claimed";
  return `${c.name} · ${state}`;
}
