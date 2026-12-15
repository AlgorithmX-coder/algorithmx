import { describe, expect, it } from "vitest";
import { CHOOSABLE, LIBRARY, libraryModule } from "./catalogue";
import { CLEARED_TITLES_COVERED, JOB_MAP, MIN_SUGGESTED, PROFILES, generalSkillsNote, jobByTitle, searchJobs, suggest, withArticle, type ProfileKey } from "./jobs";
import { GROUPED_PROFILES, everyReason } from "./reasons";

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

  it("arrives with at least four valid, unique ticks for every title and a typed job, at a desk and on their feet", () => {
    const typed = jobByTitle("Lighthouse keeper");
    expect(typed).toBeNull();
    for (const j of [...JOB_MAP, typed]) {
      for (const onFeet of [false, true, null]) {
        const label = `${j?.title ?? "typed"} ${onFeet}`;
        const { picks } = suggest(j, onFeet, ALL_OPEN);
        const ns = picks.map((p) => p.n);
        expect(ns.length, label).toBeGreaterThanOrEqual(MIN_SUGGESTED);
        expect(ns.length, label).toBeLessThanOrEqual(5);
        expect(new Set(ns).size, label).toBe(ns.length);
        for (const n of ns) expect(CHOOSABLE, label).toContain(n);
      }
    }
  });

  it("gives every module a profile suggests its own reason, except the desk and none profiles", () => {
    const missing: string[] = [];
    for (const j of JOB_MAP) {
      if (j.profile === "desk" || j.profile === "none") continue;
      const p = PROFILES[j.profile as ProfileKey];
      for (const onFeet of [false, true]) {
        for (const s of suggest(j, onFeet, ALL_OPEN).picks) {
          const fromProfile = (p.jobs as readonly number[]).includes(s.n) || (p.skills as readonly number[]).includes(s.n) || onFeet;
          if (fromProfile && !s.why) missing.push(`${j.title} ${s.n}`);
        }
      }
    }
    expect(missing).toEqual([]);
  });

  it("never shows the same reason twice for one job", () => {
    for (const j of JOB_MAP) {
      for (const onFeet of [false, true]) {
        const lines = suggest(j, onFeet, ALL_OPEN).picks.map((p) => p.why).filter(Boolean);
        expect(new Set(lines).size, `${j.title} ${onFeet}`).toBe(lines.length);
      }
    }
  });

  it("puts every job profile in a group of reasons", () => {
    const grouped = new Set(GROUPED_PROFILES);
    const loose = (Object.keys(PROFILES) as ProfileKey[]).filter((k) => k !== "desk" && k !== "none" && !grouped.has(k));
    expect(loose).toEqual([]);
  });

  it("keeps every reason short, plain and about the job", () => {
    for (const r of everyReason()) {
      expect(r.split(/\s+/).length, r).toBeLessThanOrEqual(8);
      expect(r, r).not.toMatch(/\u2014|\bfirm\b|^Because/);
      expect(r, r).not.toMatch(/\.$/);
    }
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
    expect(picks.map((p) => p.why)).toEqual([
      "You work from drawings",
      "You work with calculations",
      "Specs, codes and reports run long",
      "Your schedules and loads live in spreadsheets",
      "Site photos and marked-up sketches",
    ]);
    expect(new Set(picks.map((p) => p.why)).size).toBe(picks.length);
  });

  it("a self-employed electrician gets the phone-first trades modules", () => {
    const { picks } = suggest(jobByTitle("Self-employed electrician"), true, ALL_OPEN);
    expect(picks.map((p) => p.n)).toEqual(expect.arrayContaining([326, 327, 212]));
    expect(picks.find((p) => p.n === 212)?.why).toBe("Quotes and messages happen on the move");
    expect(picks.find((p) => p.n === 326)?.why).toBe("You quote for jobs");
  });

  it("a finance assistant gets invoices and the spreadsheet skill", () => {
    const { picks } = suggest(jobByTitle("Finance assistant"), false, ALL_OPEN);
    expect(picks.map((p) => p.n)).toEqual(expect.arrayContaining([303, 203]));
  });

  it("a job with nothing suitable gets four skills by how they work, and says so", () => {
    const apprentice = suggest(jobByTitle("Apprentice"), true, ALL_OPEN);
    expect(apprentice.nothingForJob).toBe(true);
    expect(apprentice.picks.length).toBeGreaterThanOrEqual(4);
    for (const j of [jobByTitle("Cleaner"), null]) {
      const feet = suggest(j, true, ALL_OPEN);
      expect(feet.nothingForJob).toBe(true);
      expect(feet.picks.map((p) => p.n)).toEqual([212, 211, 201, 207]);
      expect(feet.picks[0].why).toBe("You work away from a desk");
      const desk = suggest(j, false, ALL_OPEN);
      expect(desk.nothingForJob).toBe(true);
      expect(desk.picks.map((p) => p.n)).toEqual([201, 202, 203, 204]);
    }
    expect(suggest(jobByTitle("Structural engineer"), false, ALL_OPEN).nothingForJob).toBe(false);
  });

  it("reads right: a and an", () => {
    expect(withArticle("Electrician")).toBe("an electrician");
    expect(withArticle("HR manager")).toBe("an HR manager");
    expect(withArticle("QA tester")).toBe("a QA tester");
    expect(withArticle("Site manager")).toBe("a site manager");
  });

  it("says what the general skills do, with the count right, and never what is missing", () => {
    expect(generalSkillsNote(4)).toBe("These four skills help in almost any job. Add any others below.");
    expect(generalSkillsNote(5)).toBe("These five skills help in almost any job. Add any others below.");
    expect(generalSkillsNote(1)).toBe("This skill helps in almost any job. Add any others below.");
    for (const j of [jobByTitle("Cleaner"), null]) {
      for (const onFeet of [false, true]) {
        const { picks } = suggest(j, onFeet, ALL_OPEN);
        const note = generalSkillsNote(picks.length);
        expect(note).toMatch(new RegExp(`^These ${["", "one", "two", "three", "four", "five"][picks.length]} skills`));
        expect(note).not.toMatch(/nothing|not written|yet|cleaner|\u2014/i);
      }
    }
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
