import { describe, expect, it } from "vitest";
import { PACKS, findPack, packCourseFor, packDocumentHref, packHref, packsFor } from "./index";

describe("teacher pack registry", () => {
  it("finds a pack only by its course and a plain number", () => {
    expect(findPack("heroes", "1")?.title).toMatch(/^Week 1:/);
    expect(findPack("explorers", "1")?.title).toMatch(/^Case 001:/);
    for (const [c, n] of [["heroes", "01"], ["heroes", "1.0"], ["heroes", "0"], ["heroes", "99"], ["ops", "1"], ["pro", "1"], ["Heroes", "1"], ["heroes", ""]]) {
      expect(findPack(c, n), `${c}/${n}`).toBeNull();
    }
  });

  it("maps catalogue slugs to pack courses, and nothing else", () => {
    expect(packCourseFor("cyber-heroes")).toBe("heroes");
    expect(packCourseFor("cyberexplorers")).toBe("explorers");
    expect(packCourseFor("cyberstart")).toBeNull();
    expect(packCourseFor("cyberstart-pro")).toBeNull();
  });

  it("lists each course's packs in lesson order, one per lesson", () => {
    for (const course of ["heroes", "explorers"] as const) {
      const ns = packsFor(course).map((p) => p.n);
      expect(ns).toEqual([...ns].sort((a, b) => a - b));
      expect(new Set(ns).size).toBe(ns.length);
    }
    expect(packHref({ course: "heroes", n: 1 })).toBe("/schools/packs/heroes/1");
    expect(packDocumentHref({ course: "explorers", n: 1 })).toBe("/schools/packs/explorers/1/document");
  });

  it.each(PACKS.map((p) => [`${p.course} ${p.n}`, p] as const))("%s is a whole, script-free document with the pages it says", async (_name, p) => {
    const html = await p.load();
    expect(html.trimStart().slice(0, 15).toUpperCase()).toBe("<!DOCTYPE HTML>");
    expect(html).not.toMatch(/<script\b/i);
    expect(html).not.toContain(String.fromCharCode(0x2014));
    expect(html.match(/class="page[\s"]/g)?.length).toBe(p.pages);
    expect(p.summary).toBe("A 1-hour lesson plan, with a club extension for 2-hour sessions.");
  });
});
