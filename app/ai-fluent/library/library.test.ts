import { describe, expect, it } from "vitest";
import { FLUENT_MODULE_LIST, getFluentModule } from "../manifests";
import { LIBRARY_MANIFESTS } from "../manifests/library";
import { CHOOSABLE, CORE_MODULES, FINAL_DRAWS_FROM, FINISH_MODULE, LIBRARY, MIN_CHOSEN_PASSED, libraryFor, libraryModule } from "./catalogue";
import { cleanPicks, courseList, editionModules, editionOf, editionTwoComplete, finalModuleFor, isModuleInEdition, passedForCertificate } from "./editions";
import { FLUENT_LIBRARY_FOR_NEW_ENROLMENTS } from "./switch";
import { moduleAllowed, newEnrolmentEdition } from "@/app/lib/fluentLibrary";

/* The AI Fluent library engine (BUILD-SPEC section 4): the catalogue, the
 * two editions, the completion rule and the server's module check. */

const n = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

describe("the catalogue", () => {
  it("numbers core 101 to 105, skills 201 to 212, jobs 301 to 355 and the finish 401, each once: 73 in all", () => {
    const by = (g: string) => LIBRARY.filter((m) => m.group === g).map((m) => m.n);
    expect(by("core")).toEqual(n(101, 105));
    expect(by("skill")).toEqual(n(201, 212));
    expect(by("job")).toEqual(n(301, 355));
    expect(by("finish")).toEqual([401]);
    expect(new Set(LIBRARY.map((m) => m.n)).size).toBe(LIBRARY.length);
    expect(LIBRARY.length).toBe(73);
    expect(CHOOSABLE.length).toBe(67);
  });

  it("never reuses edition 1's numbers 1 to 9", () => {
    for (const m of FLUENT_MODULE_LIST) expect(libraryModule(m.n)).toBeNull();
  });

  it("has the titles in the build spec", () => {
    expect(libraryModule(101)?.title).toBe("What your AI can do now");
    expect(libraryModule(212)?.title).toBe("On your phone");
    expect(libraryModule(320)?.title).toBe("Drawings and CAD files");
    expect(libraryModule(326)?.title).toBe("Quote, message, done");
    expect(libraryModule(345)?.title).toBe("Raise it right");
    expect(libraryModule(346)?.title).toBe("Read it, say it, report it");
    expect(libraryModule(349)?.title).toBe("Between patients");
    expect(libraryModule(353)?.title).toBe("New to the job");
    expect(libraryModule(301)?.title).toBe("Sort out a messy week");
    expect(libraryModule(337)?.title).toBe("Find the fault and explain it");
    expect(libraryModule(354)?.title).toBe("Write a script and check it");
    expect(libraryModule(355)?.title).toBe("Ask your data a question");
    for (const x of [346, 347, 348, 351, 352]) expect(libraryModule(x)?.phoneFirst, String(x)).toBe(true);
    /* the later modules show only once their manifest is built */
    for (const x of n(346, 355)) expect(libraryModule(x)?.available, String(x)).toBe(LIBRARY_MANIFESTS[x] !== undefined);
    expect(libraryModule(350)?.available).toBe(true);
    expect(libraryModule(401)?.title).toBe("Your own job");
  });

  it("gives every module a promise, minutes and the date it was checked, and every skill and job a kind of work and an I line", () => {
    for (const m of LIBRARY) {
      expect(m.promise.length, `${m.n}`).toBeGreaterThan(10);
      expect(m.minutes).toBeGreaterThan(0);
      expect(m.lastChecked).toBe("December 2026");
      const choosable = m.group === "skill" || m.group === "job";
      expect(!!m.work, `${m.n}`).toBe(choosable);
      expect(!!m.does, `${m.n}`).toBe(choosable);
    }
  });

  it("marks 326 and the phone skill phone-first", () => {
    expect(libraryModule(326)?.phoneFirst).toBe(true);
    expect(libraryModule(212)?.phoneFirst).toBe(true);
    expect(libraryModule(320)?.phoneFirst).toBe(false);
  });

  it("uses no em-dashes and never says firm", () => {
    for (const m of LIBRARY) {
      const words = [m.title, m.promise, m.nations ?? "", m.needs ?? ""].join(" ");
      expect(words, `${m.n}`).not.toMatch(/—|–/);
      expect(words, `${m.n}`).not.toMatch(/\bfirm\b/i);
    }
  });

  it("marks a module available exactly when its manifest exists, under its own number and title", () => {
    for (const m of LIBRARY) {
      const man = getFluentModule(m.n);
      expect(!!man, String(m.n)).toBe(m.available);
      if (man) {
        expect(man.n).toBe(m.n);
        expect(man.title, String(m.n)).toBe(m.title);
        expect(man.course).toBe("ai-fluent");
      }
    }
    /* the nine of edition 1 are still found under their own numbers */
    for (const x of FLUENT_MODULE_LIST) expect(getFluentModule(x.n)?.n).toBe(x.n);
  });

  it("shows only what is available, and every module only in the developer preview", () => {
    expect(libraryFor(true).every((m) => m.available)).toBe(true);
    expect(libraryFor(false).map((m) => m.available)).toEqual(LIBRARY.map((m) => m.available));
  });
});

describe("the two editions", () => {
  it("reads 2 and 3 (the library, with an earlier certificate) as 2, anything else as edition 1", () => {
    expect(editionOf(2)).toBe(2);
    expect(editionOf(3)).toBe(2);
    for (const v of [1, 0, 4, null, undefined, NaN]) expect(editionOf(v as number)).toBe(1);
  });

  it("keeps edition 1 exactly the nine modules, its final on Module 9", () => {
    expect(editionModules(1, true)).toBe(FLUENT_MODULE_LIST);
    expect(editionModules(1, false)).toBe(FLUENT_MODULE_LIST);
    expect(courseList(1, [301, 320], [101], true)).toBe(FLUENT_MODULE_LIST);
    expect(finalModuleFor(1)).toBe(9);
    for (const m of FLUENT_MODULE_LIST) expect(isModuleInEdition(1, m.n, true)).toBe(true);
  });

  it("refuses an edition 1 learner every library module, and an edition 2 learner the old nine", () => {
    for (const x of [101, 212, 320, 401]) expect(isModuleInEdition(1, x, true)).toBe(false);
    for (const x of n(1, 9)) expect(isModuleInEdition(2, x, true)).toBe(false);
  });

  it("refuses an unknown module number on either edition", () => {
    for (const x of [0, 10, 100, 106, 213, 356, 400, 402, 999, 1.5, -1]) {
      expect(isModuleInEdition(1, x, true), `${x}`).toBe(false);
      expect(isModuleInEdition(2, x, true), `${x}`).toBe(false);
    }
  });

  it("opens an edition 2 module only once it is available", () => {
    const marked = LIBRARY.filter((m) => m.available).map((m) => m.n);
    for (const m of LIBRARY) expect(isModuleInEdition(2, m.n, false)).toBe(marked.includes(m.n));
    expect(isModuleInEdition(2, 320, true)).toBe(true);
  });

  it("puts the final on the finish, drawn from the core only", () => {
    expect(finalModuleFor(2)).toBe(FINISH_MODULE);
    expect(FINAL_DRAWS_FROM).toEqual(CORE_MODULES);
    /* once the finish's manifest exists, its final may only draw from the core */
    const fin = getFluentModule(FINISH_MODULE);
    for (const item of fin?.final?.bank ?? []) expect(CORE_MODULES, JSON.stringify(item)).toContain(item.from);
  });
});

describe("edition 2's completion rule", () => {
  const core = [...CORE_MODULES];
  it("needs all five core, the finish and four skills or jobs", () => {
    expect(MIN_CHOSEN_PASSED).toBe(4);
    expect(editionTwoComplete([...core, 401, 201, 203, 320, 326])).toBe(true);
  });
  it("is not complete with three chosen, without the finish, or with a core module missing", () => {
    expect(editionTwoComplete([...core, 401, 201, 203, 320])).toBe(false);
    expect(editionTwoComplete([...core, 201, 203, 320, 326])).toBe(false);
    expect(editionTwoComplete([101, 102, 103, 104, 401, 201, 203, 320, 326])).toBe(false);
  });
  it("does not count edition 1 modules or unknown numbers as chosen", () => {
    expect(editionTwoComplete([...core, 401, 1, 2, 3, 4])).toBe(false);
    expect(editionTwoComplete([...core, 401, 201, 203, 320, 999])).toBe(false);
  });
  it("counts extra modules past four and still completes", () => {
    expect(editionTwoComplete([...core, 401, ...CHOOSABLE])).toBe(true);
  });
});

describe("picks", () => {
  it("keeps only available skills and jobs, once each, in catalogue order", () => {
    expect(cleanPicks([326, 320, 320, 101, 401, 9, 999, "320", 1.5, null, 201], true)).toEqual([201, 320, 326]);
  });
  it("keeps nothing that is not available yet", () => {
    const open = new Set(LIBRARY.filter((m) => m.available).map((m) => m.n));
    expect(cleanPicks([201, 320, 326], false)).toEqual([201, 320, 326].filter((x) => open.has(x)));
  });
  it("lays out the course home: core, what they ticked by kind of work, then the finish", () => {
    expect(courseList(2, [320, 201], [], true).map((m) => m.n)).toEqual([...CORE_MODULES, 201, 320, 401]);
  });
  it("adds the module being opened in its place, ticked or not", () => {
    expect(courseList(2, [320, 201], [326], true).map((m) => m.n)).toEqual([...CORE_MODULES, 201, 320, 326, 401]);
    expect(courseList(2, [320, 201], [101], true).map((m) => m.n)).toEqual([...CORE_MODULES, 201, 320, 401]);
  });
  it("unticking takes a module off the course home, begun or passed: nothing else joins it", () => {
    const after = courseList(2, [201, 205], [], true).map((m) => m.n);
    for (const x of [203, 320, 326]) expect(after).not.toContain(x);
    expect(after).toEqual([...CORE_MODULES, 201, 205, 401]);
  });
  it("unticking a passed module never un-completes the course or drops it from the certificate", () => {
    /* passed: the core, the finish and four chosen; then three of the four are unticked */
    const passed = [...CORE_MODULES, 401, 201, 203, 320, 326];
    const ticked = [201, 205, 206, 207];
    expect(courseList(2, ticked, [], true).map((m) => m.n)).not.toContain(320);
    /* completion and the certificate count every pass, ticked or not */
    expect(editionTwoComplete(passed)).toBe(true);
    const cert = passedForCertificate(passed).modules.map((m) => m.n);
    for (const x of [201, 203, 320, 326]) expect(cert).toContain(x);
  });
});

describe("the server's module check", () => {
  it("AI Cleared and Cyber Awareness take their own module numbers only", () => {
    /* AI Cleared: its seven modules and its add-ons (21 to 28), nothing else */
    expect(n(1, 7).every((x) => moduleAllowed("ai-cleared", 1, x, false))).toBe(true);
    expect(n(21, 28).every((x) => moduleAllowed("ai-cleared", 1, x, false))).toBe(true);
    expect(moduleAllowed("ai-cleared", 1, 8, false)).toBe(false);
    expect(moduleAllowed("ai-cleared", 1, 29, false)).toBe(false);
    expect(moduleAllowed("cyber-awareness", 1, 21, false)).toBe(false);
    expect(moduleAllowed("ai-fluent", 1, 21, true)).toBe(false);
    expect(moduleAllowed("ai-cleared", 2, 101, true)).toBe(false);
    expect(n(1, 8).every((x) => moduleAllowed("cyber-awareness", 1, x, false))).toBe(true);
    expect(moduleAllowed("cyber-awareness", 1, 9, false)).toBe(false);
  });
  it("AI Fluent takes the numbers of the enrolment's edition", () => {
    expect(moduleAllowed("ai-fluent", 1, 9, true)).toBe(true);
    expect(moduleAllowed("ai-fluent", 1, 101, true)).toBe(false);
    expect(moduleAllowed("ai-fluent", null, 3, true)).toBe(true);
    expect(moduleAllowed("ai-fluent", 2, 101, true)).toBe(true);
    expect(moduleAllowed("ai-fluent", 2, 9, true)).toBe(false);
  });
  it("never turns the preview on in a production build", () => {
    const env = process.env as Record<string, string | undefined>;
    const before = { node: env.NODE_ENV, flag: env.FLUENT_LIBRARY_PREVIEW };
    env.NODE_ENV = "production";
    env.FLUENT_LIBRARY_PREVIEW = "1";
    try {
      expect(moduleAllowed("ai-fluent", 2, 320)).toBe(LIBRARY.find((m) => m.n === 320)!.available);
    } finally {
      env.NODE_ENV = before.node;
      env.FLUENT_LIBRARY_PREVIEW = before.flag;
    }
  });
});

describe("new enrolments", () => {
  it("are edition 2 on AI Fluent now the switch is on", () => {
    expect(FLUENT_LIBRARY_FOR_NEW_ENROLMENTS).toBe(true);
    expect(newEnrolmentEdition("ai-fluent")).toBe(2);
  });
  it("would be edition 1 with the switch off", () => {
    expect(newEnrolmentEdition("ai-fluent", false)).toBe(1);
  });
  it("are edition 2 on AI Fluent only once it is on", () => {
    expect(newEnrolmentEdition("ai-fluent", true)).toBe(2);
    expect(newEnrolmentEdition("ai-cleared", true)).toBe(1);
    expect(newEnrolmentEdition("cyber-awareness", true)).toBe(1);
  });
});

describe("the certificate list", () => {
  it("names each library module passed, in order, with their minutes together", () => {
    const { modules, minutes } = passedForCertificate([326, 101, 9, 401]);
    expect(modules.map((m) => m.n)).toEqual([101, 326, 401]);
    expect(minutes).toBe(libraryModule(101)!.minutes + libraryModule(326)!.minutes + libraryModule(401)!.minutes);
  });
});
