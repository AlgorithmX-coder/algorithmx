import { readFileSync } from "fs";
import { join } from "path";
import { describe, expect, it } from "vitest";
import { MODULE_LIST } from "./manifests";
import { CLEARED_SALES, ClearedCountWord, clearedCountWord, clearedLength, clearedModuleCount, clearedModuleRange, clearedSalesModules } from "./salesFacts";
import { getModule } from "./manifests";
import { SECURED_TRACKS } from "@/app/lib/cyberSecured";
import { LANDING } from "@/app/components/course-landing/landingContent";
import { aboutLength } from "./engine/courseLength";
import { landingModules } from "@/app/components/course-landing/landingModules";
import { COURSE_BLURB } from "@/app/lib/corporateProducts";
import { SECURED_SIDE } from "@/app/components/course-auth/doorContent";
import { AX } from "@/app/components/home-holo/content";

/* BUILD-SPEC section 11: course length and module counts on sales pages
 * change only at go-live, and are set in one place. These keep every sales
 * page reading from salesFacts.ts, and keep its list in step with the course. */

/* Every string in a value, however deep. */
function strings(v: unknown): string[] {
  if (typeof v === "string") return [v];
  if (Array.isArray(v)) return v.flatMap(strings);
  if (v && typeof v === "object") return Object.values(v).flatMap(strings);
  return [];
}

const COUNT_WORDS = "one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\\d+";

/* The source files of every page that quotes AI Cleared's count or length. */
const SALES_SOURCES = [
  "app/components/course-landing/landingContent.ts",
  "app/corporate/CorporateLanding.tsx",
  "app/corporate/holo/content.ts",
  "app/lib/corporateProducts.ts",
  "app/corporate/eu-ai-act/page.tsx",
  "app/corporate/uk-gdpr/page.tsx",
  "app/components/course-auth/doorContent.ts",
  "app/components/home-holo/content.ts",
];

describe("AI Cleared sales facts", () => {
  it("list real modules, each once", () => {
    expect(CLEARED_SALES.shown.length).toBeGreaterThan(0);
    expect(new Set(CLEARED_SALES.shown).size).toBe(CLEARED_SALES.shown.length);
    for (const n of CLEARED_SALES.shown) expect(MODULE_LIST.some((m) => m.n === n)).toBe(true);
  });

  it("quote the modules' own total once every module is on sale", () => {
    if (CLEARED_SALES.shown.length !== MODULE_LIST.length) return;
    expect([...CLEARED_SALES.shown]).toEqual(MODULE_LIST.map((m) => m.n));
    expect(CLEARED_SALES.minutes).toBe(MODULE_LIST.reduce((a, m) => a + m.minutes, 0));
    expect(CLEARED_SALES.shortest).toBe(Math.min(...MODULE_LIST.map((m) => m.minutes)));
    expect(CLEARED_SALES.longest).toBe(Math.max(...MODULE_LIST.map((m) => m.minutes)));
    expect(clearedLength).toBe("about two hours");
    expect(clearedModuleRange).toBe("10 to 30");
  });

  it("put the landing's module list in the order given", () => {
    expect(landingModules("ai-cleared").map((m) => m.n)).toEqual([...CLEARED_SALES.shown]);
  });

  it("give the count and length in words that read", () => {
    expect(clearedModuleCount).toBe(CLEARED_SALES.shown.length);
    expect(clearedCountWord).toMatch(/^[a-z]+$/);
    expect(ClearedCountWord.toLowerCase()).toBe(clearedCountWord);
    expect(clearedLength).toBe(aboutLength(CLEARED_SALES.minutes));
    expect(clearedModuleRange).toMatch(/^\d+( to \d+)?$/);
  });

  it("are the only count and length on the AI Cleared landing", () => {
    const text = strings(LANDING["ai-cleared"]).join("\n");
    const counts = [...text.matchAll(new RegExp(`\\b(${COUNT_WORDS})( short)? modules\\b`, "gi"))].map((m) => m[1].toLowerCase());
    expect(counts.length).toBeGreaterThan(0);
    for (const c of counts) expect([clearedCountWord, String(clearedModuleCount)]).toContain(c);
    const allowed = [CLEARED_SALES.minutes, CLEARED_SALES.shortest, CLEARED_SALES.longest];
    for (const m of text.matchAll(/\b(\d+) minutes\b/g)) expect(allowed).toContain(Number(m[1]));
    for (const m of text.matchAll(/\b(\d+) to (\d+) minutes\b/g)) expect(`${m[1]} to ${m[2]}`).toBe(clearedModuleRange);
    /* The module length is never said as one number of minutes a module. */
    expect(text).not.toMatch(/\b(twenty|fifteen|thirty)[ -]minute|\b(about|around) (twenty|fifteen|thirty) minutes/i);
    /* Module ids never change, so the landing may name a module, but only one on sale. */
    for (const m of text.matchAll(/\bModule (\d+)/g)) expect(CLEARED_SALES.shown).toContain(Number(m[1]));
  });

  it("set the corporate line and the sign-in panel", () => {
    expect(COURSE_BLURB["ai-cleared"]).toContain(`${clearedLength.charAt(0).toUpperCase()}${clearedLength.slice(1)}, in sittings of ${clearedModuleRange} minutes`);
    expect(SECURED_TRACKS.find((t) => t.slug === "ai-cleared")?.line).toBe(`using AI tools safely at work, ${clearedLength}`);
    expect(SECURED_SIDE.tracks.find((t) => t.key === "cleared")?.count).toBe(`${clearedModuleCount} modules`);
  });

  it("set the AI Cleared tag and module list on the homepage", () => {
    const card = AX.streams.workplace.firm.find((t) => t.label === "Cleared");
    expect(card?.ages).toBe(`FIRMS · ${clearedModuleCount} MODULES`);
    /* every module, in the order and with the place the course gives it, so no "plus many more" */
    expect(card?.items).toEqual(CLEARED_SALES.shown.map((n, i) => [`MODULE ${i + 1}`, MODULE_LIST.find((m) => m.n === n)?.title]));
    expect(card?.items).toHaveLength(clearedModuleCount);
    expect(card && "all" in card && card.all).toBe(true);
  });

  it("name the listed modules by their place and the course's own title", () => {
    expect(clearedSalesModules.map((m) => m.place)).toEqual(CLEARED_SALES.shown.map((_, i) => i + 1));
    for (const [i, n] of CLEARED_SALES.shown.entries()) expect(clearedSalesModules[i].title).toBe(MODULE_LIST.find((m) => m.n === n)?.title);
    expect(clearedSalesModules.every((m) => m.title.length > 0)).toBe(true);
  });

  it("say what the questions are: five a module, four to pass; the final ten, eight to pass", () => {
    const lede = LANDING["ai-cleared"].learn.lede;
    expect(lede).toContain("Every module but the last ends with five questions, and four right completes it. The last ends with ten, and eight right completes the course.");
    const last = MODULE_LIST[MODULE_LIST.length - 1];
    for (const m of MODULE_LIST) {
      const man = getModule(m.n)!;
      if (m.n === last.n) {
        expect(man.final?.draw).toBe(10);
        expect(man.passMark).toBe(8);
      } else {
        expect(man.final).toBeUndefined();
        expect(man.passMark).toBe(4);
        for (const block of Object.values(man.tracks)) expect(block!.prove.length).toBe(5);
      }
    }
  });

  it.each(SALES_SOURCES)("%s quotes no AI Cleared count or length of its own", (file) => {
    const src = readFileSync(join(process.cwd(), file), "utf8");
    const cleared = file.endsWith("landingContent.ts") ? src.slice(src.indexOf('"ai-cleared": {'), src.indexOf('"ai-fluent": {')) : src;
    expect(cleared).not.toMatch(/\b(five|six|seven|5|6|7) (short )?modules\b/i);
    expect(cleared).not.toMatch(/AI Cleared'?s? (five|six|seven) modules/i);
    expect(cleared).not.toMatch(/\b90 minutes\b|about ninety minutes/i);
  });
});
