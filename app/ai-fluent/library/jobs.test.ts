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

  it("gives every module a profile suggests its own reason", () => {
    const missing: string[] = [];
    for (const j of JOB_MAP) {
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
    const loose = (Object.keys(PROFILES) as ProfileKey[]).filter((k) => !grouped.has(k));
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

  it("puts the section 8 module first for every title it was written for, at a desk and on their feet", () => {
    for (const [n, titles] of Object.entries(SECTION_8)) {
      for (const t of titles) {
        const j = jobByTitle(t);
        expect(j, t).not.toBeNull();
        expect(PROFILES[j!.profile].jobs[0], t).toBe(Number(n));
        for (const onFeet of [false, true]) {
          const first = suggest(j, onFeet, ALL_OPEN).picks[0];
          expect(first.n, t).toBe(Number(n));
          expect(first.why, t).toBeTruthy();
        }
      }
    }
  });

  it("keeps chefs and cooks apart from shop staff, and clinic letters second only for clinicians who write them", () => {
    expect(jobByTitle("Chef")!.profile).not.toBe(jobByTitle("Shop assistant")!.profile);
    expect(jobByTitle("Cook")!.profile).not.toBe(jobByTitle("Shop assistant")!.profile);
    const with340 = JOB_MAP.filter((j) => (PROFILES[j.profile].jobs as readonly number[]).includes(349) && (PROFILES[j.profile].jobs as readonly number[]).includes(340)).map((j) => j.title).sort();
    expect(with340).toEqual(["Dentist", "Doctor", "Optometrist"]);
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

  it("a job typed in that is not on the list gets four skills by how they work, and the general note", () => {
    const feet = suggest(null, true, ALL_OPEN);
    expect(feet.nothingForJob).toBe(true);
    expect(feet.picks.map((p) => p.n)).toEqual([212, 211, 201, 207]);
    expect(feet.picks[0].why).toBe("You work away from a desk");
    const desk = suggest(null, false, ALL_OPEN);
    expect(desk.nothingForJob).toBe(true);
    expect(desk.picks.map((p) => p.n)).toEqual([201, 202, 203, 204]);
  });

  it("shows the general note only for a job not on the list, or while none of its job modules is available", () => {
    for (const j of JOB_MAP) expect(suggest(j, true, ALL_OPEN).nothingForJob, j.title).toBe(false);
    const skillsOnly = new Set(LIBRARY.filter((m) => m.group === "skill").map((m) => m.n));
    for (const j of JOB_MAP) {
      const r = suggest(j, true, skillsOnly);
      expect(r.nothingForJob, j.title).toBe(true);
      expect(r.picks.length, j.title).toBeGreaterThanOrEqual(MIN_SUGGESTED);
    }
    const no346 = new Set([...ALL_OPEN].filter((n) => n !== 346));
    const cleaner = suggest(jobByTitle("Cleaner"), true, no346);
    expect(cleaner.nothingForJob).toBe(true);
    expect(cleaner.picks.map((p) => p.n)).not.toContain(346);
    expect(cleaner.picks.length).toBeGreaterThanOrEqual(MIN_SUGGESTED);
  });

  it("never ticks a module that is not built yet", () => {
    const built = new Set([101, 201, 202, 203, 204, 211, 212, 320]);
    for (const j of [...JOB_MAP, null]) {
      for (const onFeet of [false, true]) for (const p of suggest(j, onFeet, built).picks) expect(built.has(p.n), j?.title).toBe(true);
    }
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
    const no346 = new Set([...ALL_OPEN].filter((n) => n !== 346));
    for (const [j, open] of [[jobByTitle("Cleaner"), no346], [null, ALL_OPEN]] as const) {
      for (const onFeet of [false, true]) {
        const { picks } = suggest(j, onFeet, open);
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
