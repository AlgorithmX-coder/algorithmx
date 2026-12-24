import { manifestFor } from "@/app/lib/courseModules";
import type { CourseSlug } from "@/app/ai-cleared/engine/courses";
import { resumeUnit } from "@/app/corporate-v2/player/resume";
import { contentHash } from "../hash";
import type { StampSource } from "../stamps";

/* AI Cleared, AI Fluent and Cyber Awareness: one stamp per module, keyed
 * by the module's resume unit ("m3"), hashed over its manifest exactly as
 * the live module page gets it (manifestFor). Manifests are plain data. */

/* Module numbers run 1-9 for the cores, 21-28 for Cleared's add-ons and
 * 101-3xx for Fluent's library; every number a manifest answers to. */
const HIGHEST_MODULE = 999;

function moduleHashes(course: CourseSlug): Record<string, string> {
  const out: Record<string, string> = {};
  for (let n = 1; n <= HIGHEST_MODULE; n++) {
    const m = manifestFor(course, n);
    if (m) out[resumeUnit(n)] = contentHash(m);
  }
  return out;
}

export const STAMP_SOURCES: StampSource[] = [
  { file: "ai-cleared", hashes: () => moduleHashes("ai-cleared") },
  { file: "ai-fluent", hashes: () => moduleHashes("ai-fluent") },
  { file: "cyber-awareness", hashes: () => moduleHashes("cyber-awareness") },
];
