import { describe, expect, it } from "vitest";
import { libraryModule } from "./catalogue";
import { CLEARED_TITLES_COVERED, JOB_MAP, PROFILES, jobByTitle, searchJobs } from "./jobs";

/* The job map behind the picker's search (BUILD-SPEC sections 4 and 9):
 * hidden search words, never shown and never asked for. */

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

});

/* BUILD-SPEC section 8: the eight modules added so every job has one, and who they are for. */
const SECTION_8: Record<number, string[]> = {
  346: ["Factory operative", "Machine operator", "Food production operative", "Packer", "Labourer", "Cleaner", "Refuse collector", "Postal worker", "Car valeter", "Kitchen porter"],
  347: ["Chef", "Cook", "Baker", "Butcher", "Catering manager", "Restaurant manager", "Pub landlord", "Waiter", "Bar staff"],
  348: ["Security officer", "Security supervisor", "Civil enforcement officer", "Community warden"],
  349: ["Nurse", "District nurse", "Practice nurse", "Midwife", "Doctor", "Pharmacist", "Physiotherapist", "Occupational therapist", "Speech and language therapist", "Paramedic", "Dentist", "Dental nurse", "Optometrist", "Radiographer", "Dietitian", "Vet"],
  350: ["Mortgage adviser", "Bank adviser", "Underwriter", "Claims handler", "Actuary"],
  351: ["Farmer", "Farm manager", "Farm worker", "Gardener"],
  352: ["Hairdresser", "Beautician", "Fitness instructor", "Private tutor", "Dog groomer", "Florist", "Tailor"],
  353: ["Apprentice", "Intern", "Graduate trainee"],
};

describe("every job has a module of its own", () => {
  it("leaves no title without a job module", () => {
    for (const j of JOB_MAP) {
      const jobs = PROFILES[j.profile].jobs as readonly number[];
      expect(jobs.length, j.title).toBeGreaterThan(0);
      for (const n of jobs) expect(libraryModule(n)?.group, `${j.title} ${n}`).toBe("job");
    }
  });

  it("puts the section 8 module first for every title it was written for", () => {
    for (const [n, titles] of Object.entries(SECTION_8)) {
      for (const t of titles) {
        const j = jobByTitle(t);
        expect(j, t).not.toBeNull();
        expect(PROFILES[j!.profile].jobs[0], t).toBe(Number(n));
      }
    }
  });

  it("splits computer work by task: scripts, faults and data", () => {
    expect(PROFILES[jobByTitle("Software developer")!.profile].jobs[0]).toBe(354);
    expect(PROFILES[jobByTitle("IT support")!.profile].jobs[0]).toBe(337);
    expect(PROFILES[jobByTitle("Data analyst")!.profile].jobs[0]).toBe(355);
  });

  it("keeps chefs and cooks apart from shop staff, and clinic letters second only for clinicians who write them", () => {
    expect(jobByTitle("Chef")!.profile).not.toBe(jobByTitle("Shop assistant")!.profile);
    expect(jobByTitle("Cook")!.profile).not.toBe(jobByTitle("Shop assistant")!.profile);
    const with340 = JOB_MAP.filter((j) => (PROFILES[j.profile].jobs as readonly number[]).includes(349) && (PROFILES[j.profile].jobs as readonly number[]).includes(340)).map((j) => j.title).sort();
    expect(with340).toEqual(["Dentist", "Doctor", "Optometrist"]);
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
