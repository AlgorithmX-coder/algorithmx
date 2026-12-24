import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { certificateEditionOf, courseList, editionModules, editionOf, hasEarlierCourseCertificate, isModuleInEdition, needsPicker } from "./editions";
import { CORE_MODULES, FINISH_MODULE } from "./catalogue";
import { FLUENT_MODULE_LIST } from "../manifests";
import { playbookView } from "../playbook/playbookView";
import { modulesProgress } from "@/app/lib/courseProgress";
import { securedTrackView } from "@/app/lib/securedHome";
import { CERT_COPY, certCopyFor, enrolmentCertificateSheet } from "@/app/lib/aiClearedCertificate";
import { moduleAllowed } from "@/app/lib/fluentLibrary";
import { untouchedEditionOne } from "@/app/lib/fluentUpgrade";

/* A learner who finished (or was certified on) the nine-module course and
 * was moved to the library on 2026-12-24 by the data migration
 * 20261224170000_fluent_move_finished_to_library: edition 3. Everything
 * about the course is the library's (edition 2); only the certificate keeps
 * the nine modules' words, and their completion date and score stand. */

const at = new Date("2026-12-20T10:00:00Z");
const NINE = FLUENT_MODULE_LIST.map((m) => m.n);
const nineDone = NINE.map((module) => ({ module, phase: "DONE" as const, screen: 3, completedAt: at, updatedAt: at }));
const libraryRows = [...CORE_MODULES, FINISH_MODULE, 201, 202, 203, 204].map((module) => ({ module, completedAt: at }));
const finished = { completedAt: at, edition: 3, tool: "copilot", toolPlan: null, picks: [] as number[], modules: nineDone };

describe("edition 3 is the library", () => {
  it("editionOf(3) is 2", () => {
    expect(editionOf(3)).toBe(2);
    expect(editionOf(2)).toBe(2);
    expect(editionOf(1)).toBe(1);
    expect(editionOf(null)).toBe(1);
    expect(editionOf(undefined)).toBe(1);
    expect(editionOf(4)).toBe(1);
  });

  it("opens exactly what edition 2 opens, and none of the nine", () => {
    for (const preview of [false, true]) {
      expect(editionModules(editionOf(3), preview)).toEqual(editionModules(2, preview));
      for (const n of [...NINE, ...CORE_MODULES, FINISH_MODULE, 201, 320]) {
        expect(isModuleInEdition(editionOf(3), n, preview)).toBe(isModuleInEdition(2, n, preview));
        expect(moduleAllowed("ai-fluent", 3, n, preview)).toBe(moduleAllowed("ai-fluent", 2, n, preview));
      }
    }
    for (const n of NINE) expect(moduleAllowed("ai-fluent", 3, n, false)).toBe(false);
  });

  it("its course list is edition 2's", () => {
    for (const picks of [[], [201, 202, 203, 204]]) {
      expect(courseList(editionOf(3), picks, [], false)).toEqual(courseList(2, picks, [], false));
    }
  });

  it("goes to the picker first: a tool, but no version and no modules", () => {
    expect(needsPicker(finished)).toBe(true);
    expect(needsPicker({ ...finished, toolPlan: "company:unknown", picks: [201, 202, 203, 204] })).toBe(false);
  });

  it("counts library progress only: the nine never count", () => {
    expect(modulesProgress("ai-fluent", 3, nineDone)).toEqual(modulesProgress("ai-fluent", 2, nineDone));
    expect(modulesProgress("ai-fluent", 3, nineDone).done).toBe(0);
  });

  it("is never treated as an untouched edition 1 row", () => {
    expect(untouchedEditionOne({ edition: 3, completedAt: null, finalScore: null, modules: 0, attempts: 0, certificate: false, playbook: 0, notes: 0, resumePoints: 0 }, true)).toBe(false);
  });

  it("the Cyber Secured card stays Finished by the earlier completion date", () => {
    const v = securedTrackView({ slug: "ai-fluent", base: "/ai-fluent", home: "/ai-fluent/course" }, finished, false);
    expect(v).toMatchObject({ complete: true, total: modulesProgress("ai-fluent", 2, []).total, done: 0 });
  });

  it("saved prompts from the nine are labelled as the earlier course, as on 2", () => {
    const v = playbookView({ edition: 3, picks: [], modules: nineDone }, false);
    expect(v).toEqual(playbookView({ edition: 2, picks: [], modules: nineDone }, false));
    expect(v.moduleLabels[4]).toBe("Module 4 (earlier course)");
  });
});

describe("the certificate keeps the earlier course's words", () => {
  it("certificateEditionOf: 3 is 1, 2 is 2, anything else 1", () => {
    expect(certificateEditionOf(3)).toBe(1);
    expect(certificateEditionOf(2)).toBe(2);
    expect(certificateEditionOf(1)).toBe(1);
    expect(certificateEditionOf(null)).toBe(1);
    expect(certificateEditionOf(undefined)).toBe(1);
  });

  it("only 3 has an earlier course certificate", () => {
    expect(hasEarlierCourseCertificate(3)).toBe(true);
    for (const v of [1, 2, null, undefined]) expect(hasEarlierCourseCertificate(v)).toBe(false);
  });

  it("certCopyFor gives the nine-module words, even with library modules passed", () => {
    expect(certCopyFor("ai-fluent", { edition: 3, completedAt: at, issuedAt: at, modules: libraryRows })).toBe(CERT_COPY["ai-fluent"]);
    expect(certCopyFor("ai-fluent", { edition: 3, completedAt: at, issuedAt: at, modules: nineDone })).toBe(CERT_COPY["ai-fluent"]);
    expect(certCopyFor("ai-fluent", { edition: 3, modules: [] })).toBe(CERT_COPY["ai-fluent"]);
    expect(certCopyFor("ai-fluent", { edition: 2, completedAt: at, issuedAt: at, modules: libraryRows })).not.toBe(CERT_COPY["ai-fluent"]);
  });

  it("the sheet (paper and screen) says the same as edition 1, serial and all", () => {
    const base = { course: "ai-fluent" as const, holder: "Sam Example", firm: "Example Ltd", track: null, completedAt: at, issuedAt: at, expiresAt: at, serial: "FLU-TEST-0001" };
    const three = enrolmentCertificateSheet({ ...base, edition: 3, modules: libraryRows });
    const one = enrolmentCertificateSheet({ ...base, edition: 1, modules: nineDone });
    expect(three).toEqual(one);
    expect(three.facts.find((f) => f.label === "Serial")?.value).toBe("FLU-TEST-0001");
  });
});

describe("the code", () => {
  const src = (f: string) => readFileSync(join(process.cwd(), f), "utf8");

  it("the certificate screen and the sheet pick their words by certificateEditionOf", () => {
    expect(src("app/ai-cleared/certificate/CertificateView.tsx")).toMatch(/certificateEditionOf\(enrolment\.edition\) === 2/);
    expect(src("app/lib/enrolmentCertificate.ts")).toMatch(/certificateEditionOf\(enrolment\.edition\) === 2/);
    expect(src("app/lib/aiClearedCertificate.ts")).not.toMatch(/\beditionOf\(/);
  });

  it("nothing but the migration writes edition 3", () => {
    for (const f of ["app/lib/aiCleared.ts", "app/lib/consumerCheckout.ts", "app/lib/fluentUpgrade.ts", "app/lib/fluentLibrary.ts"]) {
      expect(src(f)).not.toMatch(/edition:\s*3/);
    }
  });
});

describe("the migration", () => {
  const sql = readFileSync(join(process.cwd(), "prisma", "migrations", "20261224170000_fluent_move_finished_to_library", "migration.sql"), "utf8");
  const code = sql
    .split(/\r?\n/)
    .filter((l) => !l.trim().startsWith("--"))
    .join("\n");

  it("moves every AI Fluent enrolment still on edition 1 to 3", () => {
    expect(code).toMatch(/UPDATE "Enrolment"/);
    expect(code).toMatch(/SET "edition" = 3/);
    expect(code).toMatch(/p\."slug" = 'ai-fluent'/);
    expect(code).toMatch(/e\."edition" = 1/);
  });

  it("leaves the result, the certificate and progress alone, and deletes nothing", () => {
    expect(code).not.toMatch(/completedAt|finalScore|"Certificate"|"ModuleProgress"/);
    expect(code).not.toMatch(/\b(DELETE|DROP|ALTER|TRUNCATE|INSERT)\b/i);
  });
});
