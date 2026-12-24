import { describe, expect, it } from "vitest";
import { ACCREDITATION, ACCREDITATION_LIVE, MAX_ACCREDITATIONS, accreditationLine, accreditationsFor, type CertificateCourse } from "./accreditation";
import { renderCertificatePdf, type CertificateSheet } from "./certificateSheet";
import { NIGHT_LOOKS, NIGHT_SIGNATORY, sheetAccreditation, type HeroesWeek } from "./nightCertificate";
import { pdfText } from "./pdfText";

/* The certificate PDF, the Night foil design (owner approved, 2026-12-23),
 * for every course, and its accreditation slot. The slot is behind one
 * switch, on since 2026-12-16: off, the paper carries no accreditation
 * words at all; on, the course's seal on its disc with its line. */

const sheet = (holder = "Priya Shah", over: Partial<CertificateSheet> = {}): CertificateSheet => ({
  course: "cyber-pro",
  holder,
  courseName: "Cyber Pro",
  summary: "All 22 modules.",
  chips: ["FOUNDATIONS", "ATTACKS"],
  facts: [
    { label: "Completed", value: "1 December 2026" },
    { label: "Modules", value: "22 of 22" },
    { label: "Serial", value: "AXP-BCDF-GHJK" },
  ],
  ...over,
});
const heroes = (week: HeroesWeek): CertificateSheet => ({
  course: "cyber-heroes",
  holder: "Amira",
  courseName: "Cyber Heroes",
  heroes: { week, rank: "Cyber Cadet" },
  summary: "Completed the first 5 missions.",
  facts: [
    { label: "Completed", value: "1 December 2026" },
    { label: "Weeks", value: `${week} of 20` },
  ],
});
const raw = (bytes: ArrayBuffer) => Buffer.from(bytes).toString("latin1");
/* pictures drawn on the pages (a see-through PNG is two image objects, but one draw) */
const images = (bytes: ArrayBuffer) => raw(bytes).match(/\/I\d+ Do/g)?.length ?? 0;
const COURSES: CertificateCourse[] = ["cyber-heroes", "cyber-explorers", "cyber-ops", "cyber-pro", "desk-ready", "ai-cleared", "ai-fluent", "cyber-awareness"];

describe("the accreditation slot", () => {
  it("is switched on (owner, 2026-12-16): every course prints its scheme, with the seal", () => {
    expect(ACCREDITATION_LIVE).toBe(true);
    for (const c of COURSES) {
      expect(accreditationsFor(c), c).toHaveLength(1);
      expect(accreditationsFor(c)[0].logo?.png, c).toMatch(/^data:image\/png;base64,/);
    }
  });

  it("names the owner's schemes per course once switched on", () => {
    for (const c of ["cyber-heroes", "cyber-explorers", "cyber-ops"] as const) {
      expect(accreditationsFor(c, true).map(accreditationLine)).toEqual(["Youth Learning Excellence Accreditation · CPD26-126"]);
      expect(sheetAccreditation(accreditationsFor(c, true))?.seal).toBe("ylea");
    }
    for (const c of ["cyber-pro", "desk-ready", "ai-cleared", "ai-fluent", "cyber-awareness"] as const) {
      expect(accreditationsFor(c, true).map(accreditationLine)).toEqual(["CPD accredited · CPD26-803"]);
      expect(sheetAccreditation(accreditationsFor(c, true))?.seal).toBe("cpd");
    }
    for (const c of COURSES) for (const a of ACCREDITATION[c]) expect(a.awardedBy).toBe("CPD");
  });

  it("never prints more than two", () => {
    const three = { "cyber-pro": [...ACCREDITATION["cyber-pro"], ...ACCREDITATION["cyber-ops"], ...ACCREDITATION["cyber-pro"]] };
    expect(accreditationsFor("cyber-pro", true, three)).toHaveLength(MAX_ACCREDITATIONS);
  });

  it("the screen is told nothing while the switch is off", () => {
    expect(sheetAccreditation(accreditationsFor("cyber-pro", false))).toBeNull();
  });
});

/* every render embeds its faces and pictures: a few hundred milliseconds each, more on a busy machine */
describe("the certificate PDF", { timeout: 120_000 }, () => {
  it("switch off: no accreditation words anywhere in the PDF", () => {
    const t = pdfText(renderCertificatePdf(sheet(), accreditationsFor("cyber-pro", false)));
    expect(t).toContain("Priya Shah");
    expect(t).toContain("AXP-BCDF-GHJK");
    expect(t).not.toMatch(/accredit|CPD|YLEA|Youth Learning/i);
  });

  it("an empty slot draws nothing: the same paper as the switch off", () => {
    const clean = (b: ArrayBuffer) => raw(b).replace(/\/CreationDate \([^)]*\)/, "").replace(/\/ID \[[^\]]*\]/, "");
    expect(clean(renderCertificatePdf(sheet(), []))).toBe(clean(renderCertificatePdf(sheet(), accreditationsFor("cyber-pro", false))));
  });

  it("switch on: the course's seal and its line", () => {
    const on = renderCertificatePdf(sheet(), accreditationsFor("cyber-pro", true));
    expect(pdfText(on)).toContain("CPD accredited · CPD26-803");
    expect(images(on)).toBe(images(renderCertificatePdf(sheet(), [])) + 1);
  });

  it("by default (switch on) the PDF carries the accreditation", () => {
    expect(pdfText(renderCertificatePdf(sheet()))).toContain("CPD26-803");
  });

  it("says what was done: the holder, the course, the chips, every fact and the serial", () => {
    const t = pdfText(renderCertificatePdf(sheet("Priya Shah", { of: "Northfield Supplies" })));
    for (const s of ["CERTIFICATE OF COMPLETION", "This certifies that", "Priya Shah", "of Northfield Supplies", "has completed", "Cyber Pro", "All 22 modules.", "FOUNDATIONS", "ATTACKS", "COMPLETED", "1 December 2026", "MODULES", "22 of 22", "SERIAL", "AXP-BCDF-GHJK"]) {
      expect(t).toContain(s);
    }
  });

  it("is signed by the Programme Director on every course", () => {
    for (const c of COURSES) {
      const s = c === "cyber-heroes" ? heroes(5) : sheet("Priya Shah", { course: c });
      const t = pdfText(renderCertificatePdf(s));
      expect(t, c).toContain(NIGHT_SIGNATORY.name);
      expect(t, c).toContain(NIGHT_SIGNATORY.title);
    }
  });

  it("is the Night foil ground on every course, never the old paper", () => {
    for (const c of COURSES) {
      const s = c === "cyber-heroes" ? heroes(20) : sheet("Priya Shah", { course: c });
      const pdf = raw(renderCertificatePdf(s));
      /* the ground is the page's one JPEG; the old paper had none on most courses */
      expect(pdf.match(/\/Filter \/DCTDecode/g)?.length, c).toBe(1);
      expect(pdf, c).toContain("/BaseFont /SpaceGrotesk");
    }
  });

  it("the CPD Provider Member badge goes on the three company courses only", () => {
    const count = (c: CertificateCourse) => images(renderCertificatePdf(sheet("Priya Shah", { course: c })));
    for (const c of ["ai-cleared", "ai-fluent", "cyber-awareness"] as const) {
      expect(NIGHT_LOOKS[c].providerMember).toBe(true);
      expect(count(c), c).toBe(count("cyber-pro") + 1);
    }
    for (const c of ["cyber-explorers", "cyber-ops", "desk-ready"] as const) {
      expect(NIGHT_LOOKS[c].providerMember).toBe(false);
      expect(count(c), c).toBe(count("cyber-pro"));
    }
  });

  it("Cyber Heroes: every milestone names the rank and carries the YLEA seal", () => {
    for (const w of [5, 10, 15, 20] as const) {
      const t = pdfText(renderCertificatePdf(heroes(w)));
      expect(t).toContain("CERTIFICATE OF ACHIEVEMENT");
      expect(t).toContain("for achieving the rank of");
      expect(t).toContain("Cyber Cadet");
      expect(t).toContain(`${w} of 20`);
      expect(t).toContain("Youth Learning Excellence Accreditation · CPD26-126");
      expect(raw(renderCertificatePdf(heroes(w)))).toContain("/BaseFont /Fredoka");
    }
  });

  it("a Cyber Heroes sheet needs its week, and only Cyber Heroes has one", () => {
    expect(() => renderCertificatePdf({ ...heroes(5), heroes: undefined })).toThrow();
    expect(() => renderCertificatePdf(sheet("Priya Shah", { heroes: { week: 5, rank: "Cyber Cadet" } }))).toThrow();
  });

  it("a long name goes onto two lines rather than under the seal", () => {
    const name = "Maximilian Alexander Fotheringham-Wolstenholme";
    const t = pdfText(renderCertificatePdf(sheet(name, { of: "The Very Long Name Partnership of Chartered Accountants LLP" }))).split("\n");
    expect(t).toContain("Maximilian Alexander");
    expect(t).toContain("Fotheringham-Wolstenholme");
    expect(t).toContain("of The Very Long Name Partnership of Chartered Accountants LLP");
  });

  it("a short name stays on one line", () => {
    expect(pdfText(renderCertificatePdf(sheet("Sam Rowe"))).split("\n")).toContain("Sam Rowe");
  });

  it("a name in any Latin script prints as typed", () => {
    expect(pdfText(renderCertificatePdf(sheet("Łukasz Żółć")))).toContain("Łukasz Żółć");
  });

  it("more modules than the paper names: a second page in the same look", () => {
    const items = Array.from({ length: 16 }, (_, i) => `Module ${i + 1}`);
    const pdf = renderCertificatePdf(sheet("Priya Shah", { course: "ai-fluent", listed: { heading: "Every module passed (16)", items } }));
    expect(raw(pdf).match(/\/Type \/Page\b/g)).toHaveLength(2);
    const t = pdfText(pdf);
    expect(t).toContain("EVERY MODULE PASSED (16)");
    expect(t).toContain("Module 16");
    expect(t).toContain("The modules on certificate AXP-BCDF-GHJK, as passed when the course was completed.");
  });
});
