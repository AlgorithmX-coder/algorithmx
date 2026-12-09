import { MODULE_LIST, getModule } from "@/app/ai-cleared/manifests";
import type { ModuleSummary } from "@/app/ai-cleared/manifests";
import type { ModuleManifest } from "@/app/ai-cleared/engine/types";
import { FLUENT_MODULE_LIST, getFluentModule } from "@/app/ai-fluent/manifests";
import { AWARENESS_MODULE_LIST, getAwarenessModule } from "@/app/cyber-awareness/manifests";
import { INDIVIDUAL_LEARNERS_ORG_NAME } from "@/app/lib/cyberSecured";
import type { LandingSlug } from "./landingContent";

/**
 * "What you learn" on the individual course landings, read from each
 * course's own manifests: the same titles, minutes and promises the course
 * shows, and whether each module is released. Server side: the page passes
 * the result to the client component, so the manifests never ship to the
 * browser.
 */

export interface LandingModule {
  n: number;
  title: string;
  minutes: number;
  promise: string;
  available: boolean;
}

const SOURCES: Record<LandingSlug, { list: ModuleSummary[]; get: (n: number) => ModuleManifest | null }> = {
  "ai-cleared": { list: MODULE_LIST, get: getModule },
  "ai-fluent": { list: FLUENT_MODULE_LIST, get: getFluentModule },
  "cyber-awareness": { list: AWARENESS_MODULE_LIST, get: getAwarenessModule },
};

/**
 * The manifests' slots, filled for someone who is not at a firm: they
 * resolve per firm in the course, so on the landing they read as the
 * individual's own workplace and whichever AI tool they use. Any slot not
 * named here is dropped rather than shown raw.
 */
export function fillForLanding(text: string): string {
  return text
    .replaceAll("{{tool}}", "an AI tool")
    .replaceAll("{{firm.name}}", INDIVIDUAL_LEARNERS_ORG_NAME)
    .replaceAll("{{firm.approved}}", "the AI tool you use")
    .replaceAll("{{firm.contact}}", "your manager or IT team")
    .replace(/\{\{[^}]*\}\}/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

export function landingModules(slug: LandingSlug): LandingModule[] {
  const { list, get } = SOURCES[slug];
  return list.map((m) => ({
    n: m.n,
    title: m.title,
    minutes: m.minutes,
    promise: fillForLanding(get(m.n)?.promise ?? ""),
    available: m.available,
  }));
}
