import { describe, expect, it } from "vitest";
import { CHOOSABLE, LIBRARY, libraryModule } from "./catalogue";
import { CLEARED_TITLES_COVERED, FALLBACK_SKILLS, JOB_MAP, PROFILES, becauseOf, jobByTitle, searchJobs, suggest, withArticle } from "./jobs";

/* The job map behind the picker (BUILD-SPEC section 4). */

const ALL_OPEN = new Set(LIBRARY.map((m) => m.n));

/* Every SOC 2020 sub-major group (research note 09, section 1). */
const SOC_SUB_MAJOR = [11, 12, 21, 22, 23, 24, 31, 32, 33, 34, 35, 41, 42, 51, 52, 53, 54, 61, 62, 63, 71, 72, 81, 82, 91, 92];

describe("the job map", () => {
  it("has at least 250 everyday titles, each once", () => {
    expect(JOB_MAP.length).toBeGreaterThanOrEqual(250);
    const seen = new Set<string>();
    for (const j of JOB_MAP) {
      const k = j.title.toLowerCase();
      expect(seen.has(k), j.title).toBe(false);
      seen.add(k);
    }
  });

  it("covers every SOC sub-major group, so no part of the workforce is missed", () => {
    const socs = new Set(JOB_MAP.map((j) => j.soc));
    for (const s of SOC_SUB_MAJOR) expect(socs.has(s), `SOC ${s}`).toBe(true);
    for (const j of JOB_MAP) expect(SOC_SUB_MAJOR, j.title).toContain(j.soc);
  });

  it("has the jobs the old picker sent to Other", () => {
    for (const t of ["Structural engineer", "Nurse", "Care worker", "Electrician", "Plumber", "Teacher", "Teaching assistant", "Site manager", "Driver", "Chef", "Shop assistant", "Estate agent", "Mechanic", "Social worker", "Pharmacist", "Police staff", "Civil engineer", "Builder", "Graphic designer"]) {
      expect(jobByTitle(t), t).not.toBeNull();
    }
  });

  it("has every title in AI Cleared's job list", () => {
    for (const t of CLEARED_TITLES_COVERED) expect(jobByTitle(t), t).not.toBeNull();
  });

  it("points every profile at real skills (2xx) and jobs (3xx) only", () => {
    for (const [k, p] of Object.entries(PROFILES)) {
      for (const x of p.jobs) expect(libraryModule(x)?.group, `${k} ${x}`).toBe("job");
      for (const x of p.skills) expect(libraryModule(x)?.group, `${k} ${x}`).toBe("skill");
    }
  });

  it("maps every job to available modules: something to tick for every title, all of it choosable", () => {
    for (const j of JOB_MAP) {
      for (const onFeet of [false, true, null]) {
        const { picks } = suggest(j, onFeet, ALL_OPEN);
        expect(picks.length, j.title).toBeGreaterThanOrEqual(2);
        expect(picks.length, j.title).toBeLessThanOrEqual(5);
        for (const p of picks) {
          expect(CHOOSABLE, j.title).toContain(p.n);
          expect(p.why.length).toBeGreaterThan(5);
        }
      }
    }
  });

  it("gives most jobs at least four suggestions, enough to finish", () => {
    const short = JOB_MAP.filter((j) => j.profile !== "none" && suggest(j, false, ALL_OPEN).picks.length < 4).map((j) => j.title);
    expect(short).toEqual([]);
  });

  it("suggests only modules that are open", () => {
    const open = new Set([212, 320]);
    const { picks } = suggest(jobByTitle("Structural engineer"), true, open);
    expect(picks.map((p) => p.n).sort()).toEqual([212, 320]);
  });
});

describe("suggestions", () => {
  it("a structural engineer gets drawings and calculations first, said in a few words", () => {
    const { picks, nothingForJob } = suggest(jobByTitle("Structural engineer"), false, ALL_OPEN);
    expect(nothingForJob).toBe(false);
    expect(picks.slice(0, 2).map((p) => p.n)).toEqual([320, 321]);
    expect(picks[0].why).toBe("Because you are a structural engineer");
  });

  it("a self-employed electrician gets the phone-first trades modules", () => {
    const { picks } = suggest(jobByTitle("Self-employed electrician"), true, ALL_OPEN);
    expect(picks.map((p) => p.n)).toEqual(expect.arrayContaining([326, 327, 212]));
    expect(picks.find((p) => p.n === 212)?.why).toBe("Because you work on your feet");
  });

  it("a finance assistant gets invoices and the spreadsheet skill", () => {
    const { picks } = suggest(jobByTitle("Finance assistant"), false, ALL_OPEN);
    expect(picks.map((p) => p.n)).toEqual(expect.arrayContaining([303, 203]));
  });

  it("a job with nothing suitable gets the phone and photo skills, and says so", () => {
    for (const j of [jobByTitle("Cleaner"), null]) {
      const { picks, nothingForJob } = suggest(j, null, ALL_OPEN);
      expect(nothingForJob).toBe(true);
      expect(picks.map((p) => p.n)).toEqual([...FALLBACK_SKILLS]);
    }
  });

  it("reads right: a, an, and work in", () => {
    expect(withArticle("Electrician")).toBe("an electrician");
    expect(withArticle("HR manager")).toBe("an HR manager");
    expect(withArticle("QA tester")).toBe("a QA tester");
    expect(withArticle("Site manager")).toBe("a site manager");
    expect(becauseOf(jobByTitle("Procurement")!)).toBe("Because you work in procurement");
    expect(becauseOf(jobByTitle("IT support")!)).toBe("Because you work in IT support");
  });
});

describe("search", () => {
  it("finds titles and the words people also type", () => {
    expect(searchJobs("sparky")[0].title).toBe("Electrician");
    expect(searchJobs("carer")[0].title).toBe("Care worker");
    expect(searchJobs("structural")[0].title).toBe("Structural engineer");
    expect(searchJobs("engineer", 40).map((j) => j.title)).toContain("Structural engineer");
    expect(searchJobs("finance ass")[0].title).toBe("Finance assistant");
  });
  it("needs two letters and returns at most the limit", () => {
    expect(searchJobs("a")).toEqual([]);
    expect(searchJobs("manager", 5).length).toBe(5);
  });
});
