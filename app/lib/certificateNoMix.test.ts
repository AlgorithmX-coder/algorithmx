import { describe, expect, it } from "vitest";
import { CERT_COPY, CLEARED_FIVE, certCopyFor, enrolmentCertificateSheet, fluentLibraryCertCopy } from "@/app/lib/aiClearedCertificate";
import { CORE_MODULES, FINISH_MODULE } from "@/app/ai-fluent/library/catalogue";

/* AI Cleared and AI Fluent each have their own certificate rule, and no
 * rule reaches the other course: AI Cleared's editions (five topics and
 * "1.5 hours", or seven and "2 hours") never touch an AI Fluent
 * certificate, and AI Fluent's edition 2 list never touches an AI Cleared
 * one. Both run through certCopyFor, on the screen and on the PDF. */

const at = new Date("2026-12-16T09:00:00Z");
const rows = (ns: number[], when: Date | null = at) => ns.map((module) => ({ module, completedAt: when }));
const CLEARED_SEVEN = [1, 2, 3, 4, 5, 6, 7];
const LIBRARY_DONE = [...CORE_MODULES, FINISH_MODULE, 201, 303, 320, 336];

const sheet = (course: "ai-cleared" | "ai-fluent", edition: number | null, modules: { module: number; completedAt: Date | null }[]) =>
  enrolmentCertificateSheet({ course, holder: "Sam Example", firm: null, track: null, completedAt: at, issuedAt: at, expiresAt: at, serial: "AXF-TEST-0000", edition, modules });

describe("an AI Fluent certificate never carries AI Cleared's words", () => {
  it("edition 1 keeps its own words and hours, whatever module rows it has", () => {
    for (const ns of [CLEARED_SEVEN, [1, 2, 3, 4, 5], [1, 2, 3, 4, 5, 6, 7, 8, 9]]) {
      const c = certCopyFor("ai-fluent", { edition: 1, completedAt: at, issuedAt: at, modules: rows(ns) });
      expect(c).toBe(CERT_COPY["ai-fluent"]);
      expect(c.length).toBe("3 hours");
    }
  });

  it("edition 2 lists its modules and its study time, never AI Cleared's", () => {
    const c = certCopyFor("ai-fluent", { edition: 2, completedAt: at, issuedAt: at, modules: rows(LIBRARY_DONE) });
    expect(c).toEqual(fluentLibraryCertCopy(LIBRARY_DONE));
    expect(c.completed).toMatch(/^has completed AI Fluent/);
    for (const cleared of [CERT_COPY["ai-cleared"], CLEARED_FIVE]) {
      expect(c.summary).not.toBe(cleared.summary);
      expect(c.pdfBody).not.toBe(cleared.pdfBody);
      expect(c.tagline).not.toBe(cleared.tagline);
      expect(c.chips).not.toEqual(cleared.chips);
    }
  });

  it("on the PDF too", () => {
    const one = sheet("ai-fluent", 1, rows(CLEARED_SEVEN));
    expect(one.summary).toBe(CERT_COPY["ai-fluent"].summary);
    expect(one.facts.find((f) => f.label === "Course length")?.value).toBe("3 hours");
    const two = sheet("ai-fluent", 2, rows(LIBRARY_DONE));
    expect(two.summary).toBe(fluentLibraryCertCopy(LIBRARY_DONE).summary);
  });
});

describe("an AI Cleared certificate never carries AI Fluent's words", () => {
  it("keeps the five or seven rule even when the row says edition 2", () => {
    expect(certCopyFor("ai-cleared", { edition: 2, completedAt: at, issuedAt: at, modules: rows(CLEARED_SEVEN) })).toBe(CERT_COPY["ai-cleared"]);
    expect(certCopyFor("ai-cleared", { edition: 2, completedAt: at, issuedAt: at, modules: rows([1, 2, 3, 4, 5]) })).toBe(CLEARED_FIVE);
    expect(certCopyFor("ai-cleared", { edition: 2, completedAt: at, issuedAt: at, modules: rows(LIBRARY_DONE) })).toBe(CLEARED_FIVE);
  });

  it("says its own hours", () => {
    expect(CERT_COPY["ai-cleared"].length).toBe("2 hours");
    expect(CLEARED_FIVE.length).toBe("1.5 hours");
  });

  it("on the PDF too", () => {
    const seven = sheet("ai-cleared", 2, rows(CLEARED_SEVEN));
    expect(seven.summary).toBe(CERT_COPY["ai-cleared"].summary);
    expect(seven.facts.find((f) => f.label === "Course length")?.value).toBe("2 hours");
    const five = sheet("ai-cleared", null, rows([1, 2, 3, 4, 5]));
    expect(five.summary).toBe(CLEARED_FIVE.summary);
    expect(five.facts.find((f) => f.label === "Course length")?.value).toBe("1.5 hours");
    expect(five.listed).toBeUndefined();
  });

  it("a module finished after the completion date never changes the words", () => {
    const later = new Date("2026-12-30T09:00:00Z");
    const modules = [...rows([1, 2, 3, 4, 5]), ...rows([6, 7], later)];
    expect(certCopyFor("ai-cleared", { completedAt: at, issuedAt: at, modules })).toBe(CLEARED_FIVE);
  });
});
