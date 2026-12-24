import { describe, expect, it } from "vitest";
import { EDITION_TWO_TOTAL, modulesProgress } from "./courseProgress";
import { CORE_MODULES, FINISH_MODULE, MIN_CHOSEN_PASSED } from "@/app/ai-fluent/library/catalogue";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/* "Done of total" in the company's team register and the staff lookup:
 * each enrolment by its own course's rule. */

const at = new Date("2026-12-16T09:00:00Z");
const rows = (ns: number[], when: Date | null = at) => ns.map((module) => ({ module, completedAt: when }));

describe("an AI Fluent edition 2 learner", () => {
  it("is counted out of the core, the finish and four chosen", () => {
    expect(EDITION_TWO_TOTAL).toBe(CORE_MODULES.length + 1 + MIN_CHOSEN_PASSED);
    expect(EDITION_TWO_TOTAL).toBe(10);
    expect(modulesProgress("ai-fluent", 2, rows([101, 102, 201]))).toEqual({ done: 3, total: 10 });
  });

  it("is never counted against the edition 1 list", () => {
    /* edition 1's numbers mean nothing in edition 2 */
    expect(modulesProgress("ai-fluent", 2, rows([1, 2, 3, 4, 5]))).toEqual({ done: 0, total: 10 });
  });

  it("finishes at 10 of 10, however many were chosen and passed", () => {
    const all = [...CORE_MODULES, FINISH_MODULE, 201, 202, 303, 320, 336, 341];
    expect(modulesProgress("ai-fluent", 2, rows(all))).toEqual({ done: 10, total: 10 });
  });

  it("counts only modules with a completion date", () => {
    expect(modulesProgress("ai-fluent", 2, [...rows([101]), ...rows([102, FINISH_MODULE], null)])).toEqual({ done: 1, total: 10 });
  });
});

describe("everyone else keeps the course's own list", () => {
  it("AI Fluent edition 1: the nine", () => {
    expect(modulesProgress("ai-fluent", 1, rows([1, 2, 3]))).toEqual({ done: 3, total: 9 });
    expect(modulesProgress("ai-fluent", null, rows([1, 2, 3, 101]))).toEqual({ done: 3, total: 9 });
  });

  it("AI Cleared: the seven, add-ons never counted", () => {
    expect(modulesProgress("ai-cleared", null, rows([1, 2, 6, 21, 22]))).toEqual({ done: 3, total: 7 });
    /* a stray edition 2 mark changes nothing outside AI Fluent */
    expect(modulesProgress("ai-cleared", 2, rows([1, 2, 6]))).toEqual({ done: 3, total: 7 });
  });
});

describe("the register and the lookup use it", () => {
  const src = (f: string) => readFileSync(join(process.cwd(), "app", "lib", f), "utf8");
  it("the team register reads each enrolment's edition", () => {
    const s = src("aiClearedAdmin.ts");
    expect(s).toContain("edition: true, startedAt: true");
    expect(s).toContain("...modulesProgress(t.slug, e.edition, e.modules)");
  });
  it("the staff lookup", () => {
    const s = src("aiClearedOps.ts");
    expect(s.match(/modulesProgress\(course, e\.edition, e\.modules\)\.done/g)).toHaveLength(2);
    /* a certificate's count follows the course it was earned on (edition 3: the nine) */
    expect(s).toContain("modulesProgress(course, certificateEditionOf(c.enrolment.edition), c.enrolment.modules).total");
    expect(s).not.toMatch(/countsToCourse/);
  });
});
