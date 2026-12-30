import { describe, expect, it } from "vitest";
import { PACKS, findPack, packCourseFor, packDocFrom, packDocument, packDocumentHref, packHref, packsFor } from "./index";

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
    expect(packDocumentHref({ course: "heroes", n: 1 }, "resources")).toBe("/schools/packs/heroes/1/document?doc=resources");
  });

  it("reads ?doc= as the teacher pack unless it says resources", () => {
    expect(packDocFrom("resources")).toBe("resources");
    for (const v of [undefined, null, "", "teacher", "Resources", "anything", ["resources"]]) expect(packDocFrom(v)).toBe("teacher");
    const heroes = findPack("heroes", "1")!;
    expect(packDocument(heroes, "teacher")).toBe(heroes);
    expect(packDocument(heroes, "resources")).toBe(heroes.resources);
    const explorers = findPack("explorers", "1")!;
    expect(packDocument(explorers, "resources")).toBe(explorers.resources);
    // A lesson with no resource pack answers null, never the teacher pack twice.
    expect(packDocument({ ...explorers, resources: undefined }, "resources")).toBeNull();
  });

  const DOCS = PACKS.flatMap((p) => [
    [`${p.course} ${p.n} teacher pack`, p, p] as const,
    ...(p.resources ? [[`${p.course} ${p.n} resource pack`, p, p.resources] as const] : []),
  ]);

  it.each(DOCS)("%s is a whole, script-free document with the pages it says", async (_name, p, doc) => {
    const html = await doc.load();
    expect(html.trimStart().slice(0, 15).toUpperCase()).toBe("<!DOCTYPE HTML>");
    expect(html).not.toMatch(/<script\b/i);
    expect(html).not.toContain(String.fromCharCode(0x2014));
    expect(html.match(/class="page[\s"]/g)?.length).toBe(doc.pages);
    expect(p.summary.length).toBeGreaterThan(0);
    expect(p.summary).not.toContain(String.fromCharCode(0x2014));
  });
});
