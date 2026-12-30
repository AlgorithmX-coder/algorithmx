import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/font/google", () => {
  const font = () => ({ variable: "font-var", className: "font-class" });
  return { Inter: font, JetBrains_Mono: font, Space_Grotesk: font };
});
import { ExtensionsNote, TeacherPackPanel, extensionNames } from "./TeacherPacks";
import { EXTENSIONS as OPS } from "@/app/operators/range/extensions";
import { EXTENSIONS as PRO } from "@/app/pro/extensions";
import { CASE01_EXTENSION } from "@/app/explorers/extensions/case01";
import { EXTENSION_WEEKS as HEROES_WEEKS } from "@/app/lesson/extensions";

describe("class page: teacher packs and extensions", () => {
  it("lists the packs that exist for a teacher-led course, each with a way in", () => {
    const heroes = renderToStaticMarkup(<TeacherPackPanel courseSlug="cyber-heroes" />);
    expect(heroes).toContain("Teacher pack");
    expect(heroes).toContain("Week 1: Passwords, The Secret Code");
    expect(heroes).toContain("A 1-hour lesson plan, plus a resource pack of worksheets and a group activity for extra time.");
    expect(heroes).toContain('href="/schools/packs/heroes/1"');
    // A whole course of packs folds behind one line, with each row a short way in.
    expect(heroes).toContain("Show all 20 packs, one for every week");
    expect(heroes).toContain("Week 20: Graduation Day, The Final Mission");
    expect(heroes).toContain('href="/schools/packs/heroes/20?doc=resources"');
    // The shared summary is said once, not on all 20 rows.
    expect(heroes.split("plus a resource pack of worksheets").length - 1).toBe(1);
    // Week 1 also has a resource pack, so it gets a second way in.
    expect(heroes).toContain('href="/schools/packs/heroes/1?doc=resources"');
    expect(heroes).toContain("Resource pack");
    expect(heroes).not.toMatch(/coming soon/i);

    const explorers = renderToStaticMarkup(<TeacherPackPanel courseSlug="cyberexplorers" />);
    expect(explorers).toContain("Case 001: Phishing");
    expect(explorers).toContain("Case 011: Two-Factor, The Master Key");
    expect(explorers).toContain('href="/schools/packs/explorers/1"');
    expect(explorers).toContain("Show all 20 packs, one for every case");
    expect(explorers).toContain('href="/schools/packs/explorers/20?doc=resources"');
  });

  it("shows no pack panel for Cyber Ops or Cyber Pro", () => {
    expect(renderToStaticMarkup(<TeacherPackPanel courseSlug="cyberstart" />)).toBe("");
    expect(renderToStaticMarkup(<TeacherPackPanel courseSlug="cyberstart-pro" />)).toBe("");
  });

  it("names every built extension from the course registries", () => {
    expect(extensionNames("cyberstart")).toHaveLength(Object.keys(OPS).length);
    expect(extensionNames("cyberstart")[0]).toBe(`Module 1: ${OPS[1].title}`);
    expect(extensionNames("cyberstart-pro")).toHaveLength(PRO.size);
    expect(extensionNames("cyberstart-pro")[0]).toBe(`Module 1: ${PRO.get(1)!.title}`);
    expect(extensionNames("cyberexplorers")[0]).toBe(`Case 001: ${CASE01_EXTENSION.title}`);
    expect(extensionNames("cyber-heroes")).toHaveLength(HEROES_WEEKS.length);
    expect(extensionNames("cyber-heroes")[0]).toBe("Week 1: The Raccoon's Rematch");
    expect(extensionNames("cyber-heroes")).toContain("Week 2: The Raccoon's Clue Jar");
  });

  it("says once that an extension is optional and never counts", () => {
    const ops = renderToStaticMarkup(<ExtensionsNote courseSlug="cyberstart" people="pupils" />);
    expect(ops).toContain(OPS[1].title);
    expect(ops).toContain("Pupils are offered it when they finish the module.");
    expect(ops).toContain("never counts towards their rank");
    const pro = renderToStaticMarkup(<ExtensionsNote courseSlug="cyberstart-pro" people="young people" />);
    expect(pro).toContain("Young people are offered it");
    expect(pro).toContain("never counts towards their certificate");
    const explorers = renderToStaticMarkup(<ExtensionsNote courseSlug="cyberexplorers" people="pupils" />);
    expect(explorers).toContain(`Case 001: ${CASE01_EXTENSION.title}`);
    expect(explorers).toContain("Pupils are offered it when they close the case.");
    expect(explorers).toContain("never counts towards their rank");
  });

  it("says the Cyber Heroes extension comes after the week and never counts towards badges", () => {
    const heroes = renderToStaticMarkup(<ExtensionsNote courseSlug="cyber-heroes" people="pupils" />);
    expect(heroes).toContain("Week 1: The Raccoon&#x27;s Rematch");
    expect(heroes).toContain("Pupils are offered it when they finish the week.");
    expect(heroes).toContain("never counts towards their badges");
    // The teacher pack panel stays on a Heroes class.
    expect(renderToStaticMarkup(<TeacherPackPanel courseSlug="cyber-heroes" />)).toContain("Teacher pack");
  });
});
