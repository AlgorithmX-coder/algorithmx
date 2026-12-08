import { describe, expect, it } from "vitest";
import { ACCREDITATION, ACCREDITATION_LIVE, MAX_ACCREDITATIONS, accreditationLine, accreditationsFor, type CertificateCourse } from "./accreditation";
import { renderCertificatePdf, type CertificateSheet } from "./certificateSheet";

/* The shared certificate template and its accreditation slot. The slot is
 * behind one switch that is off: off, the paper carries no accreditation
 * words at all; on, one line per scheme, with its reference. */

const sheet = (holder = "Priya Shah"): CertificateSheet => ({
  course: "cyber-pro",
  holder,
  courseName: "Cyber Pro",
  summary: "All 22 modules.",
  facts: [
    { label: "Completed", value: "1 December 2026" },
    { label: "Serial", value: "AXP-BCDF-GHJK" },
  ],
  fine: ["Fine print.", "AlgorithmX"],
});
const text = (bytes: ArrayBuffer) => Buffer.from(bytes).toString("latin1");
const COURSES: CertificateCourse[] = ["cyber-heroes", "cyber-explorers", "cyber-ops", "cyber-pro", "desk-ready", "ai-cleared", "ai-fluent", "cyber-awareness"];

describe("the accreditation slot", () => {
  it("ships switched off", () => {
    expect(ACCREDITATION_LIVE).toBe(false);
    for (const c of COURSES) expect(accreditationsFor(c), c).toEqual([]);
  });

  it("names the owner's schemes per course once switched on", () => {
    for (const c of ["cyber-heroes", "cyber-explorers", "cyber-ops"] as const) {
      expect(accreditationsFor(c, true).map(accreditationLine)).toEqual(["Youth Learning Excellence Accreditation · YLEA1"]);
    }
    for (const c of ["cyber-pro", "desk-ready", "ai-cleared", "ai-fluent", "cyber-awareness"] as const) {
      expect(accreditationsFor(c, true).map(accreditationLine)).toEqual(["CPD accredited · CPD 26-000"]);
    }
    for (const c of COURSES) for (const a of ACCREDITATION[c]) expect(a.awardedBy).toBe("CPD");
  });

  it("never prints more than two", () => {
    const three = { "cyber-pro": [...ACCREDITATION["cyber-pro"], ...ACCREDITATION["cyber-ops"], ...ACCREDITATION["cyber-pro"]] };
    expect(accreditationsFor("cyber-pro", true, three)).toHaveLength(MAX_ACCREDITATIONS);
  });
});

describe("the certificate template", () => {
  it("switch off: no accreditation words anywhere in the PDF", () => {
    const t = text(renderCertificatePdf(sheet()));
    expect(t).toContain("Priya Shah");
    expect(t).toContain("AXP-BCDF-GHJK");
    expect(t).not.toMatch(/accredit|CPD|YLEA|Youth Learning/i);
  });

  it("an empty slot draws nothing: the same paper as no slot at all", () => {
    const a = text(renderCertificatePdf(sheet(), [])).replace(/\/CreationDate \([^)]*\)/, "").replace(/\/ID \[[^\]]*\]/, "");
    const b = text(renderCertificatePdf(sheet())).replace(/\/CreationDate \([^)]*\)/, "").replace(/\/ID \[[^\]]*\]/, "");
    expect(a).toBe(b);
  });

  it("switch on: the course's line and reference near the serial", () => {
    const t = text(renderCertificatePdf(sheet(), accreditationsFor("cyber-pro", true)));
    expect(t).toContain("CPD accredited");
    expect(t).toContain("CPD 26-000");
  });

  it("a scheme with a logo draws it with its reference", () => {
    /* a one-pixel PNG */
    const png = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";
    const t = text(renderCertificatePdf(sheet(), [{ scheme: "Scheme", reference: "REF-1", awardedBy: "CPD", logo: { png, w: 1, h: 1 } }]));
    expect(t).toContain("/Subtype /Image");
    expect(t.match(/REF-1/g)?.length).toBeGreaterThanOrEqual(2);
  });

  it("takes a very long name without failing", () => {
    const t = text(renderCertificatePdf(sheet("Maximilian Alexander Fotheringham-Wolstenholme")));
    expect(t).toContain("Fotheringham-Wolstenholme");
  });
});
