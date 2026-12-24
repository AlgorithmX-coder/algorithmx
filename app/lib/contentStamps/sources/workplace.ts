import { manifestFor } from "@/app/lib/courseModules";
import type { CourseSlug } from "@/app/ai-cleared/engine/courses";
import type { ModuleManifest } from "@/app/ai-cleared/engine/types";
import { resumeUnit } from "@/app/corporate-v2/player/resume";
import { contentHash } from "../hash";
import type { StampSource } from "../stamps";

/* AI Cleared, AI Fluent and Cyber Awareness: one stamp per module, keyed
 * by the module's resume unit ("m3"), hashed over the module's OWN content
 * (manifests are plain data).
 *
 * What the course list adds is left out, so adding, removing or reordering
 * a module in a course's list never restarts anyone part way through
 * another module. manifestFor() derives exactly two things from the list:
 *  - `place`, the module's number in its course's running order (AI
 *    Cleared's placed(); a Fluent library module may carry one too);
 *  - on an AI Cleared core module (1-7, not the add-ons 21-28), the intro
 *    screen's eyebrow, rewritten to "Module N of M · about X minutes".
 * AI Fluent (core and library) and Cyber Awareness return their manifests
 * as written; their lists only feed the course map, never a manifest. */

/* Module numbers run 1-9 for the cores, 21-28 for Cleared's add-ons and
 * 101-4xx for Fluent's library; every number a manifest answers to. */
const HIGHEST_MODULE = 999;

/* A module's manifest without what the course list puts into it. */
export function ownContent(course: CourseSlug, m: ModuleManifest): unknown {
  const { place: _place, ...rest } = m as ModuleManifest & { place?: unknown };
  void _place;
  const listEyebrow = course === "ai-cleared" && !m.addon;
  if (!listEyebrow || m.learn[0]?.kind !== "intro") return rest;
  const [intro, ...others] = m.learn;
  const { eyebrow: _eyebrow, ...introOwn } = intro as typeof intro & { eyebrow?: string };
  void _eyebrow;
  return { ...rest, learn: [introOwn, ...others] };
}

export function moduleHashes(course: CourseSlug): Record<string, string> {
  const out: Record<string, string> = {};
  for (let n = 1; n <= HIGHEST_MODULE; n++) {
    const m = manifestFor(course, n);
    if (m) out[resumeUnit(n)] = contentHash(ownContent(course, m));
  }
  return out;
}

export const STAMP_SOURCES: StampSource[] = [
  { file: "ai-cleared", hashes: () => moduleHashes("ai-cleared") },
  { file: "ai-fluent", hashes: () => moduleHashes("ai-fluent") },
  { file: "cyber-awareness", hashes: () => moduleHashes("cyber-awareness") },
];
