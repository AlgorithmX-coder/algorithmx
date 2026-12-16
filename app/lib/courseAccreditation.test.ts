import { describe, expect, it } from "vitest";
import { bandAccreditation, COURSE_ACCREDITATION } from "./courseAccreditation";

describe("bandAccreditation", () => {
  it("shows the CPD seal and line for cpd", () => {
    const m = bandAccreditation("cpd");
    expect(m.name).toBe("CPD accredited course");
    expect(m.copy).toBe(COURSE_ACCREDITATION["desk-ready"].line);
    expect(m.seals.map((s) => s.src)).toEqual(["/logos/cpd-accredited-course-cpd26-803.webp"]);
  });

  it("shows the YLEA seal and line for ylea", () => {
    const m = bandAccreditation("ylea");
    expect(m.name).toBe("YLEA accredited course");
    expect(m.copy).toBe(COURSE_ACCREDITATION["cyber-heroes"].line);
    expect(m.seals.map((s) => s.src)).toEqual(["/logos/ylea-accredited-course-cpd26-126.webp"]);
  });

  it("shows both seals, YLEA first, for both", () => {
    const m = bandAccreditation("both");
    expect(m.name).toBe("Accredited courses");
    expect(m.copy).toContain("YLEA for young learners, CPD for adults");
    expect(m.seals.map((s) => s.src)).toEqual([
      "/logos/ylea-accredited-course-cpd26-126.webp",
      "/logos/cpd-accredited-course-cpd26-803.webp",
    ]);
    for (const s of m.seals) expect(s.alt.length).toBeGreaterThan(0);
  });

  it("every workplace course landing maps to cpd", () => {
    for (const slug of ["ai-cleared", "ai-fluent", "cyber-awareness"] as const) {
      expect(COURSE_ACCREDITATION[slug].scheme).toBe("cpd");
    }
  });
});
