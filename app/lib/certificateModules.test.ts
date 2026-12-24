import { describe, expect, it } from "vitest";
import { CERT_COPY, CLEARED_FIVE, certCopyFor, enrolmentCertificateSheet, modulesFact } from "@/app/lib/aiClearedCertificate";
import { COURSE_CERTIFICATE_COPY, courseCertificateSheet } from "@/app/lib/courseCertificate";
import { CHOOSABLE, CORE_MODULES, FINISH_MODULE } from "@/app/ai-fluent/library/catalogue";
import { MODULE_LIST } from "@/app/ai-cleared/manifests";
import { FLUENT_MODULE_LIST } from "@/app/ai-fluent/manifests";
import { PRO_MODULE_COUNT } from "@/app/pro/learn/proCourse";
import { UNIT_COURSES } from "@/app/lib/unitCourses";
import { DESK_MODULE_COUNT } from "@/app/desk-ready/deskCourse";

/* Every certificate says exactly how many modules its holder did (owner,
 * 2026-12-23). AI Fluent's learners choose how many modules to take, so
 * theirs counts what that enrolment passed; every other course counts its
 * own list, from the course's data, never a number typed into the paper. */

const at = new Date("2026-12-16T09:00:00Z");
const rows = (ns: number[], when: Date | null = at) => ns.map((module) => ({ module, completedAt: when }));
const modulesOn = (s: { facts: { label: string; value: string }[] }) => s.facts.find((f) => f.label === "Modules")?.value;
const firm = (course: "ai-cleared" | "ai-fluent" | "cyber-awareness", edition: number | null, modules: { module: number; completedAt: Date | null }[]) =>
  enrolmentCertificateSheet({ course, holder: "Sam Rowe", firm: "Northfield Supplies", track: null, completedAt: at, issuedAt: at, expiresAt: at, serial: "AXC-TEST-0000", edition, modules });
const library = (chosen: number) => [...CORE_MODULES, FINISH_MODULE, ...CHOSEN.slice(0, chosen)];
const CHOSEN = [...CHOOSABLE];

describe("AI Fluent (edition 2): the modules that enrolment passed", () => {
  for (const chosen of [4, 5, 7, 10]) {
    it(`${chosen} chosen: the core, the ${chosen} and the finish`, () => {
      const total = CORE_MODULES.length + chosen + 1;
      const sheet = firm("ai-fluent", 2, rows(library(chosen)));
      expect(modulesOn(sheet)).toBe(`${total} passed`);
      expect(sheet.facts.map((f) => f.label)).toEqual(["Completed", "Course length", "Modules", "Valid until", "Serial"]);
      /* the chips add up to the same count: the core, the skills and jobs, and the finish */
      const counted = (sheet.chips ?? []).map((c) => Number(c.split(" ")[0])).filter((n) => !Number.isNaN(n));
      expect(counted.reduce((a, b) => a + b, 0) + 1).toBe(total);
      expect(sheet.chips).toContain("FINISH");
    });
  }

  it("the core is five and the finish is one", () => {
    expect(CORE_MODULES).toHaveLength(5);
    expect(modulesOn(firm("ai-fluent", 2, rows(library(4))))).toBe("10 passed");
    expect(modulesOn(firm("ai-fluent", 2, rows(library(10))))).toBe("16 passed");
  });

  it("names the modules they chose in the summary", () => {
    const sheet = firm("ai-fluent", 2, rows(library(4)));
    expect(sheet.summary).toMatch(/and 4 chosen for their work: /);
  });

  it("a module passed after the completion date is not counted", () => {
    const later = new Date("2026-12-30T09:00:00Z");
    expect(modulesOn(firm("ai-fluent", 2, [...rows(library(4)), ...rows([CHOSEN[20]], later), ...rows([CHOSEN[21]], null)]))).toBe("10 passed");
  });

  it("modulesFact reads the count it is given", () => {
    expect(modulesFact({ modules: { passed: 12, of: null } })).toBe("12 passed");
    expect(modulesFact({ modules: { passed: 7, of: 7 } })).toBe("7 of 7");
  });
});

describe("AI Fluent (edition 1): the nine-module course", () => {
  it("states its true count", () => {
    expect(FLUENT_MODULE_LIST).toHaveLength(9);
    for (const edition of [null, 1]) expect(modulesOn(firm("ai-fluent", edition, rows([1, 2, 3, 4, 5, 6, 7, 8, 9])))).toBe("9 of 9");
    expect(certCopyFor("ai-fluent", { edition: 1, modules: [] }).modules).toEqual({ passed: 9, of: 9 });
  });
});

describe("AI Cleared: five or seven, by what was done by the completion date", () => {
  it("seven", () => {
    expect(MODULE_LIST).toHaveLength(7);
    expect(modulesOn(firm("ai-cleared", null, rows([1, 2, 3, 4, 5, 6, 7])))).toBe("7 of 7");
    expect(CERT_COPY["ai-cleared"].modules).toEqual({ passed: MODULE_LIST.length, of: MODULE_LIST.length });
  });

  it("five", () => {
    expect(modulesOn(firm("ai-cleared", null, rows([1, 2, 3, 4, 5])))).toBe("5 of 5");
    expect(CLEARED_FIVE.modules).toEqual({ passed: 5, of: 5 });
  });

  it("Modules 6 and 7 finished after the completion date leave it at five", () => {
    expect(modulesOn(firm("ai-cleared", null, [...rows([1, 2, 3, 4, 5]), ...rows([6, 7], new Date("2026-12-30T09:00:00Z"))]))).toBe("5 of 5");
  });
});

describe("Cyber Awareness: eight", () => {
  it("states eight", () => {
    expect(modulesOn(firm("cyber-awareness", null, rows([1, 2, 3, 4, 5, 6, 7, 8])))).toBe("8 of 8");
  });
});

describe("the courses taken on a learner's own account count their own lists", () => {
  const grant = { ok: true as const, learnerId: "u", holder: "Sam Rowe", email: null, serial: "AXP-TEST-0000", completedAt: at, issuedAt: at, forPupil: false };
  it("Cyber Pro", () => {
    expect(modulesOn(courseCertificateSheet({ ...grant, course: "pro" }))).toBe(`${PRO_MODULE_COUNT} of ${PRO_MODULE_COUNT}`);
    expect(PRO_MODULE_COUNT).toBe(22);
  });
  it("Cyber Ops", () => {
    expect(modulesOn(courseCertificateSheet({ ...grant, course: "ops" }))).toBe(`${UNIT_COURSES.ops.units} of ${UNIT_COURSES.ops.units}`);
  });
  it("Cyber Explorers counts its cases", () => {
    const sheet = courseCertificateSheet({ ...grant, course: "explorers" });
    expect(sheet.facts.find((f) => f.label === "Cases closed")?.value).toBe(`${UNIT_COURSES.explorers.units} of ${UNIT_COURSES.explorers.units}`);
  });
  it("Desk Ready", () => {
    expect(modulesOn(courseCertificateSheet({ ...grant, course: "desk-ready" }))).toBe(`${DESK_MODULE_COUNT} of ${DESK_MODULE_COUNT}`);
  });
  it("the screen and the PDF read the same facts", () => {
    for (const course of ["pro", "explorers", "ops", "desk-ready"] as const) {
      expect(courseCertificateSheet({ ...grant, course }).facts).toEqual(COURSE_CERTIFICATE_COPY[course].facts(grant));
    }
  });
});
