import { describe, expect, it } from "vitest";
import { CHOOSABLE, LIBRARY, WORK_GROUPS, libraryFor, libraryModule, type WorkGroup } from "./catalogue";
import { JOB_MAP } from "./jobs";
import { CORE_SEARCH_WORDS, SEARCH_WORDS, WHOLE_WORDS, coreMatches, groupsOf, searchModules } from "./work";

/* The picker's "What do you do at work?" list (BUILD-SPEC section 9): by
 * kind of work, never by job role. */

const ALL = libraryFor(true).filter((m) => m.group === "skill" || m.group === "job");

/* Section 9's groups, as the owner ruled them. */
const SECTION_9: Record<WorkGroup, number[]> = {
  write: [201, 202, 204, 302, 318, 319, 336],
  meetings: [205, 301, 313, 315, 316],
  numbers: [203, 303, 304, 305, 306, 314, 322, 350],
  research: [206, 307, 308, 309, 317, 344],
  drawings: [320, 321, 323, 324, 325, 330],
  fix: [328, 329, 331, 346],
  computers: [337, 354, 355],
  customers: [332, 333, 334, 335, 345, 352],
  shifts: [326, 327, 338, 339, 347, 348, 351],
  care: [310, 311, 312, 340, 341, 342, 343, 349],
  more: [207, 208, 209, 210, 211, 212, 353],
};

const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const norm = (s: string) => ` ${s.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim()} `;

describe("the groups", () => {
  it("has section 9's eleven groups, in its order, with its titles", () => {
    expect(WORK_GROUPS.map((g) => g.title)).toEqual([
      "Write, read and reply",
      "Meetings, plans and reports",
      "Numbers, money and buying",
      "Research, rules and contracts",
      "Drawings, sites and buildings",
      "Fix, make and maintain",
      "Computers, code and data",
      "Customers, sales and publicity",
      "Shifts, stock and small business",
      "Care, teaching and people",
      "Get more from your AI",
    ]);
  });

  it("puts every skill and job in exactly the group section 9 gives it", () => {
    for (const g of WORK_GROUPS) {
      expect(LIBRARY.filter((m) => m.work === g.id).map((m) => m.n), g.id).toEqual(SECTION_9[g.id]);
    }
  });

  it("puts every available module in exactly one group, and the core and the finish in none", () => {
    const grouped = groupsOf(ALL).flatMap((g) => g.modules.map((m) => m.n));
    expect(grouped.length).toBe(CHOOSABLE.length);
    expect(new Set(grouped).size).toBe(grouped.length);
    expect([...grouped].sort()).toEqual([...CHOOSABLE].sort());
    for (const m of LIBRARY.filter((x) => x.group === "core" || x.group === "finish")) expect(m.work, `${m.n}`).toBeUndefined();
  });

  it("leaves out a group with nothing available in it", () => {
    const some = ALL.filter((m) => m.n === 320 || m.n === 326);
    expect(groupsOf(some).map((g) => g.id)).toEqual(["drawings", "shifts"]);
    expect(groupsOf([])).toEqual([]);
  });
});

describe("the I lines", () => {
  const lines = ALL.map((m) => m.does!);

  it("gives all 67 a line of their own, starting with I, in about eight words", () => {
    expect(lines).toHaveLength(67);
    expect(new Set(lines.map((l) => l.toLowerCase())).size).toBe(67);
    for (const l of lines) {
      expect(l, l).toMatch(/^I /);
      expect(words(l), l).toBeLessThanOrEqual(8);
      expect(l, l).not.toMatch(/[.!?]$/);
      expect(l, l).not.toMatch(/—|–|\bfirm\b/i);
    }
  });

  /* 20 s, not the 5 s default: this reads every module in the library, which runs past 5 s when the
     whole suite loads a slow machine at once. Only this test is given more. */
  it("names no job in any card or module title", () => {
    const titles = JOB_MAP.map((j) => j.title.toLowerCase());
    for (const m of libraryFor(true)) {
      for (const text of [m.title, m.does ?? ""]) {
        const t = norm(text);
        for (const job of titles) expect(t.includes(norm(job)), `${m.n} "${text}" names "${job}"`).toBe(false);
      }
    }
  }, 20_000);
});

describe("search", () => {
  const find = (q: string) => [...searchModules(q, ALL)];

  it("finds a task, a file or a tool by what people type", () => {
    expect(find("invoice")).toEqual(expect.arrayContaining([303, 305, 327]));
    expect(find("rota")).toContain(339);
    expect(find("spreadsheet")).toContain(203);
    expect(find("excel")).toContain(203);
    expect(find("Revit")).toContain(320);
    expect(find("error message")).toContain(337);
    expect(find("python")).toContain(354);
    expect(find("sql")).toContain(355);
  });

  it("finds the agent modules by every name people use for them", () => {
    const has = (q: string, ns: number[]) => expect(find(q), q).toEqual(expect.arrayContaining(ns));
    for (const q of ["agent", "agents", "AI agent", "Agents"]) {
      has(q, [208, 209, 210]);
      /* not estate agents or customer service agents */
      expect(find(q).filter((n) => ![208, 209, 210].includes(n)), q).toEqual([]);
    }
    has("cowork", [209, 210]);
    has("copilot studio", [208]);
    has("agent builder", [208]);
    has("gpt", [208]);
    has("custom GPT", [208]);
    has("gem", [208]);
    has("automation", [209]);
    has("dot", [209, 210]);
    has("dots", [209, 210]);
    has("Dots", [209, 210]);
    has("agent mode", [210]);
    /* and not the wrong one */
    expect(find("copilot studio")).not.toContain(210);
    expect(find("gem")).not.toContain(210);
  });

  it("says the core already has Hand over a whole job when someone looks for agents", () => {
    const core = libraryFor(true).filter((m) => m.group === "core");
    for (const q of ["agent", "agents", "AI agent", "cowork", "delegate", "dot", "dots"]) expect(coreMatches(q, core).map((m) => m.title), q).toEqual(["Hand over a whole job"]);
    for (const q of ["invoice", "nurse", "zzqx", "a", ""]) expect(coreMatches(q, core), q).toEqual([]);
    for (const k of Object.keys(CORE_SEARCH_WORDS)) expect(libraryModule(Number(k))?.group, k).toBe("core");
  });

  it("matches dot and dots as whole words only", () => {
    const core = libraryFor(true).filter((m) => m.group === "core");
    for (const q of ["dott", "dotted"]) {
      expect(find(q), q).toEqual([]);
      expect(coreMatches(q, core), q).toEqual([]);
    }
    /* "do" finds what it always found, and nothing only because of "dots" */
    const viaDots = find("do").filter((n) => !norm(`${libraryModule(n)!.does} ${libraryModule(n)!.title} ${libraryModule(n)!.promise} ${SEARCH_WORDS[n]}`).match(/ do/));
    expect(viaDots).toEqual([]);
    for (const k of Object.keys(WHOLE_WORDS)) expect(["core", "skill", "job"], k).toContain(libraryModule(Number(k))?.group);
  });

  it("keeps every hidden word plain: lower case and plain characters", () => {
    for (const [k, v] of Object.entries({ ...SEARCH_WORDS, ...CORE_SEARCH_WORDS })) {
      expect(v, k).toBe(v.toLowerCase());
      expect(v, k).toMatch(/^[a-z0-9 &+-]+$/);
    }
  });

  it("still finds sensible modules for a job typed in, without a job on screen", () => {
    expect(find("nurse")).toEqual(expect.arrayContaining([349, 341]));
    expect(find("electrician")).toContain(326);
    expect(find("structural engineer")).toEqual(expect.arrayContaining([320, 321]));
    expect(find("chef")).toContain(347);
    expect(find("security officer")).toContain(348);
    expect(find("bookkeeper")).toContain(305);
  });

  it("finds nothing for nonsense or a single letter", () => {
    expect(find("zzqx")).toEqual([]);
    expect(find("a")).toEqual([]);
    expect(find("")).toEqual([]);
  });

  it("only returns modules it was offered", () => {
    const some = ALL.filter((m) => m.n === 320);
    expect([...searchModules("nurse", some)]).toEqual([]);
    expect([...searchModules("drawing", some)]).toEqual([320]);
  });

  it("has hidden words only for real skills and jobs", () => {
    for (const k of Object.keys(SEARCH_WORDS)) {
      const g = libraryModule(Number(k))?.group;
      expect(g === "skill" || g === "job", k).toBe(true);
    }
    for (const n of CHOOSABLE) expect(SEARCH_WORDS[n], `${n}`).toBeTruthy();
  });
});
