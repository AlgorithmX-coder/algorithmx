import { describe, expect, it } from "vitest";
import { CORE_MODULES, FINISH_MODULE } from "@/app/ai-fluent/library/catalogue";
import { existsSync, readFileSync } from "node:fs";
import { COURSES } from "@/app/ai-cleared/engine/courses";
import { getModule } from "@/app/ai-cleared/manifests";
import { getFluentModule } from "@/app/ai-fluent/manifests";
import { certificateReady, COMPLETES_LINE, endsCourse, libraryCompletion, resultStamp } from "./completion";

/* The result screen says "That completes the course" only on the pass
 * that completed it; a replay after completion says the module is on the
 * learner's record. */

const FOUR = [201, 202, 203, 204];

describe("libraryCompletion", () => {
  it("the pass that completes the course", () => {
    expect(libraryCompletion([...CORE_MODULES, FINISH_MODULE, 201, 202, 203], 204, true)).toEqual({ courseDone: true, completedNow: true });
    expect(libraryCompletion([...CORE_MODULES, ...FOUR], FINISH_MODULE, true)).toEqual({ courseDone: true, completedNow: true });
  });

  it("a module replayed after the course was complete", () => {
    const done = [...CORE_MODULES, FINISH_MODULE, ...FOUR];
    expect(libraryCompletion(done, 202, true)).toEqual({ courseDone: true, completedNow: false });
    expect(libraryCompletion(done, FINISH_MODULE, true)).toEqual({ courseDone: true, completedNow: false });
    /* an extra module passed after completion */
    expect(libraryCompletion(done, 205, true)).toEqual({ courseDone: true, completedNow: false });
  });

  it("a pass that leaves the course open, and a fail", () => {
    expect(libraryCompletion([...CORE_MODULES, 201], 202, true)).toEqual({ courseDone: false, completedNow: false });
    expect(libraryCompletion([...CORE_MODULES, FINISH_MODULE, 201, 202, 203], 204, false)).toEqual({ courseDone: false, completedNow: false });
  });
});

describe("the result screen's wording", () => {
  const base = { passed: true, library: true, completedNow: false, isFinal: false, courseDone: false, addon: false, doneWord: "done" };

  it("the stamp says Course complete on the pass that completes the library, whichever module it is", () => {
    expect(resultStamp({ ...base, completedNow: true, courseDone: true })).toBe("Course complete");
    expect(resultStamp({ ...base, completedNow: true, courseDone: true, isFinal: true })).toBe("Course complete");
  });

  it("a replay after the course is complete says the module is done, the finish included", () => {
    expect(resultStamp({ ...base, courseDone: true })).toBe("Module done");
    expect(resultStamp({ ...base, courseDone: true, isFinal: true })).toBe("Module done");
  });

  it("edition 1 and the other courses: the final module, once every module is done", () => {
    const other = { ...base, library: false };
    expect(resultStamp({ ...other, isFinal: true, courseDone: true })).toBe("Course complete");
    expect(resultStamp({ ...other, isFinal: false, courseDone: true })).toBe("Module done");
    expect(resultStamp({ ...other, doneWord: "cleared" })).toBe("Module cleared");
    expect(resultStamp({ ...other, passed: false, doneWord: "cleared" })).toBe("Not yet cleared");
  });

  it("Cyber Awareness: its last module counts as the final, so the course-complete pass says so", () => {
    const aw = COURSES["cyber-awareness"];
    const other = { ...base, library: false };
    expect(endsCourse({ isFinal: false, n: aw.finalModule, finalModule: aw.finalModule })).toBe(true);
    expect(resultStamp({ ...other, isFinal: endsCourse({ isFinal: false, n: 8, finalModule: aw.finalModule }), courseDone: true })).toBe("Course complete");
    /* Module 8 with other modules still open, and any earlier module */
    expect(resultStamp({ ...other, isFinal: endsCourse({ isFinal: false, n: 8, finalModule: aw.finalModule }), courseDone: false })).toBe("Module done");
    expect(endsCourse({ isFinal: false, n: 7, finalModule: aw.finalModule })).toBe(false);
  });

  it("AI Cleared and AI Fluent keep their finals: the course's final module is the one with the final assessment", () => {
    expect(getModule(COURSES["ai-cleared"].finalModule)?.final).toBeTruthy();
    expect(getFluentModule(COURSES["ai-fluent"].finalModule)?.final).toBeTruthy();
    expect(endsCourse({ isFinal: true, n: 401, finalModule: 9 })).toBe(true);
  });

  it("the stamp goes through endsCourse", () => {
    const src = readFileSync("app/corporate-v2/player/Player.tsx", "utf8");
    expect(src).toContain("isFinal: endsCourse({ isFinal, n: manifest.n, finalModule: courseDef.finalModule })");
  });

  it("one sentence on both paths, said only on the completing pass", () => {
    expect(COMPLETES_LINE).toBe("That completes the course, and it is on your record.");
    const src = readFileSync("app/corporate-v2/player/Player.tsx", "utf8").split(/\r?\n/);
    const uses = src.map((l, i) => [l, i] as const).filter(([l]) => l.includes("COMPLETES_LINE") && !l.includes("import"));
    expect(uses.length).toBe(2);
    for (const [l, i] of uses) expect(src.slice(Math.max(0, i - 2), i + 1).join("\n"), l).toMatch(/completedNow/);
    expect(src.filter((l) => l.includes("That completes the course"))).toEqual([]);
  });

  it("the library's progress line names no track", () => {
    const src = readFileSync("app/corporate-v2/player/Player.tsx", "utf8");
    expect(src).toContain('modules{course === "cyber-awareness" || library ? "" :');
  });
});

describe("a passed module the learner has unticked", () => {
  /* passed: the core, 201 to 204; 203 and 204 are unticked now, so they are
   * off the course map the player gets, but they still count */
  const passed = [...CORE_MODULES, ...FOUR];
  it("still counts towards completion on the finish's result screen", () => {
    const onMap = [...CORE_MODULES, 201, 202];
    expect(libraryCompletion(onMap, FINISH_MODULE, true).courseDone).toBe(false);
    expect(libraryCompletion(passed, FINISH_MODULE, true)).toEqual({ courseDone: true, completedNow: true });
  });
  it("the player judges completion from every pass, not just the map, and the live route sends every pass", () => {
    const src = readFileSync("app/corporate-v2/player/Player.tsx", "utf8").replace(/\r\n/g, "\n");
    expect(src).toContain("libraryCompletion(passedModules ?? courseMap.filter((m) => m.done).map((m) => m.n), manifest.n, passed)");
    const page = readFileSync("app/corporate-v2/live/modulePage.tsx", "utf8");
    expect(page).toContain("passedModules={enrolment.modules.filter((m) => m.completedAt).map((m) => m.module)}");
  });
});

describe("certificateReady", () => {
  const done = { passed: true, courseDone: true, addon: false, course: "ai-cleared", certificate: true };
  it("offers the AI Cleared certificate once the course is complete", () => {
    expect(certificateReady(done)).toBe(true);
  });
  it("never on a fail, before the course is complete, on an add-on, or with certificates off", () => {
    expect(certificateReady({ ...done, passed: false })).toBe(false);
    expect(certificateReady({ ...done, courseDone: false })).toBe(false);
    expect(certificateReady({ ...done, addon: true })).toBe(false);
    expect(certificateReady({ ...done, certificate: false })).toBe(false);
  });
  it("offers the AI Fluent and Cyber Awareness certificates the same way", () => {
    for (const course of ["ai-fluent", "cyber-awareness"]) {
      expect(certificateReady({ ...done, course })).toBe(true);
      expect(certificateReady({ ...done, course, passed: false })).toBe(false);
      expect(certificateReady({ ...done, course, courseDone: false })).toBe(false);
      expect(certificateReady({ ...done, course, addon: true })).toBe(false);
      expect(certificateReady({ ...done, course, certificate: false })).toBe(false);
    }
  });
  it("only for a course that issues a certificate", () => {
    expect(certificateReady({ ...done, course: "desk-ready" })).toBe(false);
    for (const slug of ["ai-cleared", "ai-fluent", "cyber-awareness"] as const) {
      const def = COURSES[slug];
      expect(certificateReady({ ...done, course: def.slug, certificate: def.certificate })).toBe(def.certificate);
    }
  });
  it("each course has a certificate page to link to", () => {
    for (const slug of ["ai-cleared", "ai-fluent", "cyber-awareness"] as const) {
      expect(existsSync(`app${COURSES[slug].base}/certificate/page.tsx`)).toBe(true);
    }
  });
  it("links to the existing certificate screen", () => {
    const src = readFileSync("app/corporate-v2/player/Player.tsx", "utf8");
    expect(src).toMatch(/href=\{`\$\{courseDef\.base\}\/certificate`\}/);
    expect(src).toMatch(/Download your certificate/);
  });
});
