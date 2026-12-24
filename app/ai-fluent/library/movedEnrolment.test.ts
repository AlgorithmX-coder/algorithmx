import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { courseList, editionTwoComplete, isModuleInEdition, needsPicker, passedForCertificate } from "./editions";
import { CORE_MODULES, FINISH_MODULE } from "./catalogue";
import { learnerMap } from "./learnerMap";
import { EARLIER_COURSE_TITLES } from "./earlierCourse";
import { FLUENT_MODULE_LIST } from "../manifests";
import { fluentHome, libraryStages } from "../home/model";
import { progressMarks } from "../start/limits";
import { playbookView } from "../playbook/playbookView";
import { modulesProgress } from "@/app/lib/courseProgress";
import { securedTrackView } from "@/app/lib/securedHome";
import { certCopyFor } from "@/app/lib/aiClearedCertificate";

/* A learner moved from edition 1 to the library on 2026-12-24 (the data
 * migration 20261224120000_fluent_move_unfinished_to_library): edition 2,
 * a tool chosen on the old course, no version and no modules ticked, and
 * their old rows for modules 1 to 9 still there. They must land on the
 * picker, and nothing from the nine may count as library progress. */

const at = new Date("2026-12-20T10:00:00Z");
const NINE = FLUENT_MODULE_LIST.map((m) => m.n);
const oldRows = NINE.map((module, i) => ({ module, phase: (i < 6 ? "DONE" : "PRACTISE") as "DONE" | "PRACTISE", screen: 3, completedAt: i < 6 ? at : null, updatedAt: at }));
const moved = { completedAt: null, edition: 2, tool: "copilot", toolPlan: null, picks: [] as number[], modules: oldRows };

describe("a moved enrolment goes to the picker", () => {
  it("needs the picker: tool kept, no version, no modules", () => {
    expect(needsPicker(moved)).toBe(true);
  });

  it("still needs it with no tool, or a version but no modules", () => {
    expect(needsPicker({ ...moved, tool: null })).toBe(true);
    expect(needsPicker({ ...moved, toolPlan: "company:unknown" })).toBe(true);
    expect(needsPicker({ ...moved, picks: undefined })).toBe(true);
  });

  it("once tool, version and modules are chosen, goes to the course home", () => {
    expect(needsPicker({ ...moved, toolPlan: "company:unknown", picks: [201, 202, 203, 204] })).toBe(false);
  });

  it("edition 1 has no picker", () => {
    expect(needsPicker({ ...moved, edition: 1 })).toBe(false);
    expect(needsPicker({ ...moved, edition: null })).toBe(false);
  });

  it("the course home and the Cyber Secured card use the same rule", () => {
    const src = (f: string) => readFileSync(join(process.cwd(), f), "utf8");
    expect(src("app/ai-fluent/course/page.tsx")).toMatch(/if \(needsPicker\(enrolment\)\) redirect\("\/ai-fluent\/start"\)/);
    expect(src("app/lib/securedHome.ts")).toContain("needsPicker(");
  });

  it("the Cyber Secured card says Choose your modules, at 0 of 10", () => {
    const v = securedTrackView({ slug: "ai-fluent", base: "/ai-fluent", home: "/ai-fluent/course" }, moved, false);
    expect(v.next).toEqual({ href: "/ai-fluent/course", label: "Choose your modules" });
    expect(v).toMatchObject({ done: 0, total: 10, complete: false });
  });

  it("an old module address is not theirs to open (the module page sends them home)", () => {
    for (const n of NINE) expect(isModuleInEdition(2, n, false)).toBe(false);
  });
});

describe("the nine never count as library progress", () => {
  it("0 of 10 in the register and the lookup", () => {
    expect(modulesProgress("ai-fluent", 2, oldRows)).toEqual({ done: 0, total: 10 });
  });

  it("the course home, with no modules ticked, is the core and the finish at 0 done", () => {
    const list = learnerMap([], false);
    expect(list.map((m) => m.n)).toEqual([...CORE_MODULES, FINISH_MODULE]);
    expect(courseList(2, [], [], false).map((m) => m.n)).toEqual(list.map((m) => m.n));
    /* the page drops saved rows not on the map, as course/page.tsx does */
    const model = fluentHome(list, oldRows.filter((m) => list.some((x) => x.n === m.module)), false, libraryStages(list, CORE_MODULES, FINISH_MODULE));
    expect(model.doneCount).toBe(0);
    expect(model.resume?.n).toBe(CORE_MODULES[0]);
  });

  it("the old rows never complete the course or go on a certificate", () => {
    expect(editionTwoComplete(NINE)).toBe(false);
    expect(passedForCertificate(NINE)).toEqual({ modules: [], minutes: 0 });
  });

  it("the picker shows no mark on a library module from the old rows", () => {
    const marks = progressMarks(oldRows);
    for (const n of Object.keys(marks).map(Number)) expect(NINE).toContain(n);
  });

  it("an edition 2 certificate never uses the nine-module wording", () => {
    const one = certCopyFor("ai-fluent", { edition: 1, completedAt: at, issuedAt: at, modules: [] });
    const two = certCopyFor("ai-fluent", { edition: 2, completedAt: at, issuedAt: at, modules: [...CORE_MODULES, FINISH_MODULE, 201, 202, 203, 204].map((module) => ({ module, completedAt: at })) });
    expect(one.completed).toMatch(/nine modules/);
    expect(two.completed).not.toMatch(/nine modules/);
  });
});

describe("what they saved on the nine stays, marked as the earlier course", () => {
  const v = playbookView({ edition: 2, picks: [], modules: oldRows }, false);

  it("a prompt from Module 4 is not mistaken for Module 4 of their map", () => {
    expect(v.moduleLabels[4]).toBe("Module 4 (earlier course)");
    expect(v.moduleLabels[101]).toBe("Module 1");
  });

  it("a note from Module 4 heads its group with its title", () => {
    expect(v.moduleTitles[4]).toBe("Summarise (earlier course)");
  });

  it("the earlier course's titles are the nine's own", () => {
    expect(EARLIER_COURSE_TITLES).toEqual(Object.fromEntries(FLUENT_MODULE_LIST.map((m) => [m.n, m.title])));
  });
});

describe("the migration", () => {
  const sql = readFileSync(join(process.cwd(), "prisma", "migrations", "20261224120000_fluent_move_unfinished_to_library", "migration.sql"), "utf8");
  const code = sql
    .split(/\r?\n/)
    .filter((l) => !l.trim().startsWith("--"))
    .join("\n");

  it("moves only unfinished, uncertified AI Fluent enrolments on edition 1", () => {
    expect(code).toMatch(/UPDATE "Enrolment"/);
    expect(code).toMatch(/SET "edition" = 2/);
    expect(code).toMatch(/p\."slug" = 'ai-fluent'/);
    expect(code).toMatch(/e\."edition" = 1/);
    expect(code).toMatch(/e\."completedAt" IS NULL/);
    expect(code).toMatch(/NOT EXISTS \(SELECT 1 FROM "Certificate" AS c WHERE c\."enrolmentId" = e\."id"\)/);
  });

  it("changes no table and deletes nothing", () => {
    expect(code).not.toMatch(/\b(DELETE|DROP|ALTER|TRUNCATE|INSERT)\b/i);
  });
});
