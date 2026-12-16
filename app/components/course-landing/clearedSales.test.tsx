import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({
  usePathname: () => "/ai-cleared",
  useRouter: () => ({ push: () => {}, replace: () => {}, prefetch: () => {} }),
  useSearchParams: () => new URLSearchParams(),
}));

import CourseLanding from "./CourseLanding";
import { landingModules } from "./landingModules";
import { CLEARED_SALES, clearedLength, clearedModuleCount } from "@/app/ai-cleared/salesFacts";

/* The AI Cleared landing as a visitor sees it: every count and length on it
 * is the one in salesFacts.ts, the line above the module grid included. */
describe("AI Cleared landing", () => {
  const html = renderToStaticMarkup(<CourseLanding slug="ai-cleared" modules={landingModules("ai-cleared")} />);
  const text = html.replace(/<[^>]+>/g, " ").replace(/&#x27;|&rsquo;/g, "'").replace(/\s+/g, " ");

  it("says the length from salesFacts above the module grid", () => {
    expect(text).toContain(`${clearedModuleCount} modules`);
    expect(text.toLowerCase()).toContain(`${clearedLength} in all`);
  });

  it("lists only the modules on sale", () => {
    for (const m of landingModules("ai-cleared")) expect(CLEARED_SALES.shown).toContain(m.n);
  });
});
