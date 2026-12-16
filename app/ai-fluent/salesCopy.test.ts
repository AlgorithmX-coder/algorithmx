import { readFileSync } from "fs";
import { join } from "path";
import { describe, expect, it } from "vitest";
import { CORE_MODULES } from "./library/catalogue";
import { FLUENT_SALES, fluentJoinCard, fluentLeastLength, fluentLeastShort, fluentModuleCount } from "./salesFacts";
import { LANDING } from "@/app/components/course-landing/landingContent";
import { landingModules } from "@/app/components/course-landing/landingModules";
import { COURSE_BLURB } from "@/app/lib/corporateProducts";
import { SECURED_TRACKS } from "@/app/lib/cyberSecured";
import { DOOR_SIDE, SECURED_SIDE } from "@/app/components/course-auth/doorContent";
import { AX } from "@/app/components/home-holo/content";

/* AI Fluent's sales pages describe the module library, with every number
 * from salesFacts.ts: no page still sells nine modules, eight role desks
 * or about three hours. */

function strings(v: unknown): string[] {
  if (typeof v === "string") return [v];
  if (Array.isArray(v)) return v.flatMap(strings);
  if (v && typeof v === "object") return Object.values(v).flatMap(strings);
  return [];
}

const SOURCES = [
  "app/components/course-landing/landingContent.ts",
  "app/components/course-landing/landingModules.ts",
  "app/corporate/CorporateLanding.tsx",
  "app/corporate/holo/content.ts",
  "app/lib/corporateProducts.ts",
  "app/lib/cyberSecured.ts",
  "app/corporate/eu-ai-act/page.tsx",
  "app/components/course-auth/doorContent.ts",
  "app/components/home-holo/content.ts",
  "app/ai-fluent/layout.tsx",
  "app/ai-cleared/join/[token]/parts.tsx",
];
const OLD = /nine modules|9 modules|9 MODULES|Nine modules|eight role desks|role desks?\b|role track|the five workflows|about 3 hours|about three hours|work done faster|Modules 4 to 9/i;
/* the landing's screenshot alt texts describe the pictures, which are recaptured separately */
const withoutAlts = (src: string) => src.split("\n").filter((l) => !/^\s*alt: /.test(l)).join("\n");

describe("AI Fluent sales copy", () => {
  for (const f of SOURCES) {
    it(`${f} sells the library, not the nine modules`, () => {
      expect(withoutAlts(readFileSync(join(process.cwd(), f), "utf8"))).not.toMatch(OLD);
    });
  }

  it("the landing reads its numbers from salesFacts, and lists the core", () => {
    const copy = strings(LANDING["ai-fluent"]).join("\n");
    expect(copy).toContain(`${fluentModuleCount} short modules in all`);
    expect(copy).toContain(`from ${FLUENT_SALES.choosable} by the work`);
    expect(copy).toContain(fluentLeastLength);
    expect(landingModules("ai-fluent").map((m) => m.n)).toEqual([...CORE_MODULES]);
  });

  it("the landing promises no time saved and no outcome, and has no em-dash", () => {
    const copy = strings(LANDING["ai-fluent"]).join("\n");
    expect(copy).not.toMatch(/faster|save time|saves time|hours a week|—/i);
    for (const row of LANDING["ai-fluent"].who.rows) expect(row.outcome).toMatch(/^You (practise it in|can pick) /);
  });

  it("the FAQ names every place what a learner types reaches the model, and promises only 'looks like'", () => {
    const faq = LANDING["ai-fluent"].faq.find((f) => f.q === "What happens to what I type in the practice?")!;
    expect(faq.a).toContain("Module 1");
    expect(faq.a).toContain("Module 2");
    expect(faq.a).toContain("the last module");
    expect(faq.a).toContain("where you write a request for a piece of your own work, with square brackets in place of real details, like [client name].");
    expect(faq.a).not.toMatch(/real details in square brackets/);
    expect(faq.a).toContain("looks like it holds a real email address, mobile number, National Insurance number, sort code, account number or card number");
    expect(faq.a).toContain("It cannot spot every kind of personal data");
    expect(faq.a).toContain("We do not store your practice chats");
    expect(faq.a).not.toMatch(/entirely on invented/);
  });

  it("what is included: checked as you go, as every practice kind does", () => {
    expect(LANDING["ai-fluent"].included).toContainEqual(["Checked as you go", "Each practice marks what you got right and what you missed."]);
    expect(strings(LANDING["ai-fluent"].included).join("\n")).not.toMatch(/Scored as you go|on the rubric/);
  });

  it("the corporate line, the emails, the sign-in door and the homepage card", () => {
    expect(COURSE_BLURB["ai-fluent"]).toContain(fluentLeastLength.replace(/^a/, "A"));
    expect(SECURED_TRACKS.find((t) => t.slug === "ai-fluent")!.line).toBe(`getting real work out of them, ${fluentLeastLength}`);
    expect(DOOR_SIDE.fluent.facts[0]).toEqual([String(fluentModuleCount), "short modules"]);
    expect(DOOR_SIDE.fluent.facts[1]).toEqual([fluentLeastShort, "at least, to finish"]);
    expect(SECURED_SIDE.tracks.find((s) => s.key === "fluent")!.count).toBe(`${fluentModuleCount} modules`);
    const card = AX.streams.workplace.firm.find((t) => t.label === "Fluent")!;
    expect(card.ages).toBe(`FIRMS · ${fluentModuleCount} MODULES`);
    expect(card.items.map((i) => i[0])).toEqual(["MODULE 2", "MODULE 3", "MODULE 4", "MODULE 5"]);
  });

  it("the join card: the core, the pick and the finish", () => {
    expect(fluentJoinCard.label).toBe(`${fluentModuleCount} modules · ${fluentLeastLength}`);
    expect(fluentJoinCard.rows.map((r) => r.mark)).toEqual(["1", "2", "3", "4", "5", `+${FLUENT_SALES.pick}`, "End"]);
  });
});

describe("the landing's pictures, retaken from the module library", () => {
  const L = LANDING["ai-fluent"];
  const shots = [...L.hero.shots, ...L.how.steps].map((s) => ({ file: s.file, alt: s.alt }));

  it("every picture is in public at both sizes, and its alt names no old course shape", () => {
    for (const s of shots) {
      for (const size of ["", "-960"]) expect(() => readFileSync(join(process.cwd(), "public/course-landings/ai-fluent", `${s.file}${size}.webp`)), `${s.file}${size}`).not.toThrow();
      expect(s.alt, s.file).not.toMatch(/nine modules|aged debtors|Module 1 in a copy of Excel|Module 4 in a copy of Word|Module 7/);
    }
  });

  it("the course home's alt describes the library home", () => {
    expect(L.how.steps.find((s) => s.file === "how-home")!.alt).toBe("The AI Fluent course home: Module 4 ready to resume, a progress ring at 30 per cent, the core modules with the finished ones ticked, and one prompt saved to the playbook.");
  });
});
