import { existsSync } from "fs";
import { join } from "path";
import { describe, expect, it } from "vitest";
import { MODULE_LIST } from "@/app/ai-cleared/manifests";
import { AWARENESS_MODULE_LIST } from "@/app/cyber-awareness/manifests";
import { consumerCourse } from "@/app/lib/consumerCatalogue";
import { LANDING, LANDING_SLUGS, withPrice } from "./landingContent";
import { fillForLanding, landingModules } from "./landingModules";
import { CLEARED_SALES } from "@/app/ai-cleared/salesFacts";
import { fluentCoreModules } from "@/app/ai-fluent/salesFacts";

/* AI Cleared's landing lists the modules its sales pages quote
 * (salesFacts.ts), which can trail the course until new modules go live. */
const CLEARED_SHOWN = CLEARED_SALES.shown.map((n) => MODULE_LIST.find((m) => m.n === n)!);
/* AI Fluent's landing lists the core everyone takes (salesFacts.ts) */
const FLUENT_CORE = fluentCoreModules.map((m) => ({ n: m.n, title: m.title, minutes: m.minutes, available: true }));
const LISTS = { "ai-cleared": CLEARED_SHOWN, "ai-fluent": FLUENT_CORE, "cyber-awareness": AWARENESS_MODULE_LIST } as const;

/* Every string in a value, however deep. */
function strings(v: unknown): string[] {
  if (typeof v === "string") return [v];
  if (Array.isArray(v)) return v.flatMap(strings);
  if (v && typeof v === "object") return Object.values(v).flatMap(strings);
  return [];
}

describe("landing modules", () => {
  it.each(LANDING_SLUGS)("%s lists exactly the course's own modules (for AI Cleared, the ones on sale), in order", (slug) => {
    const mods = landingModules(slug);
    expect(mods.map((m) => [m.n, m.title, m.minutes, m.available])).toEqual(LISTS[slug].map((m) => [m.n, m.title, m.minutes, m.available]));
  });

  it.each(LANDING_SLUGS)("%s has a promise for every module with no slot left showing", (slug) => {
    for (const m of landingModules(slug)) {
      expect(m.promise.length).toBeGreaterThan(20);
      expect(m.promise).not.toMatch(/\{\{|\}\}/);
    }
  });

  it("fills the firm slots for someone not at a firm", () => {
    expect(fillForLanding("Paste into {{tool}} safely.")).toBe("Paste into an AI tool safely.");
    expect(fillForLanding("Know {{firm.name}}'s own list.")).toBe("Know your workplace's own list.");
    expect(fillForLanding("Ask {{firm.unknown}} first.")).toBe("Ask first.");
  });
});

describe("landing content", () => {
  it("covers the three individual workplace courses, each in the consumer catalogue", () => {
    expect([...LANDING_SLUGS].sort()).toEqual(["ai-cleared", "ai-fluent", "cyber-awareness"]);
    for (const slug of LANDING_SLUGS) {
      const c = consumerCourse(slug);
      expect(c?.workplace).toBe(true);
      expect(c?.landing).toBe(`/${slug}`);
    }
  });

  it.each(LANDING_SLUGS)("%s shows only real captures that are in public/", (slug) => {
    const L = LANDING[slug];
    const files = [...L.hero.shots, ...L.how.steps].map((s) => s.file);
    for (const f of files) {
      for (const name of [`${f}.webp`, `${f}-960.webp`]) {
        expect(existsSync(join(process.cwd(), "public", "course-landings", slug, name)), `${slug}/${name}`).toBe(true);
      }
    }
    for (const p of [L.photo.jpg, L.photo.webp].filter(Boolean) as string[]) {
      expect(existsSync(join(process.cwd(), "public", p)), p).toBe(true);
    }
  });

  it.each(LANDING_SLUGS)("%s keeps the copy rules: no dashes as punctuation, nothing free, no hard-coded price", (slug) => {
    for (const s of strings(LANDING[slug])) {
      expect(s, s).not.toMatch(/[–—]/);
      expect(s, s).not.toMatch(/\bfree\b|\btrial\b/i);
      expect(s, s).not.toMatch(/£\d/);
      expect(s, s).not.toMatch(/\bVAT\b/i);
    }
  });

  it("puts the catalogue price into a line", () => {
    expect(withPrice("One payment of {price}, yours for life.", "£29")).toBe("One payment of £29, yours for life.");
  });
});
