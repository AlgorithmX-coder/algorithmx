import { existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { COURSE_SLIDES, SLIDE_TIMING } from "./courseSlides";

const root = process.cwd();

describe("homepage laptop course slides", () => {
  it("shows the eight courses in the agreed order, each linked to its own landing page", () => {
    expect(COURSE_SLIDES.map((s) => [s.name, s.href])).toEqual([
      ["Cyber Heroes", "/cyberheroes"],
      ["Cyber Explorers", "/cyberexplorers"],
      ["Cyber Ops", "/ops"],
      ["Cyber Pro", "/pro"],
      ["AI Fluent", "/ai-fluent"],
      ["AI Cleared", "/ai-cleared"],
      ["Cyber Awareness", "/cyber-awareness"],
      ["Desk Ready", "/desk-ready"],
    ]);
    for (const s of COURSE_SLIDES) expect(existsSync(join(root, "app", s.href, "page.tsx")), s.href).toBe(true);
  });

  it("says who each course is for", () => {
    expect(COURSE_SLIDES.map((s) => s.who)).toEqual([
      "Ages 6 to 9", "Ages 10 to 13", "Ages 14 to 17", "Ages 18+",
      "For working adults", "For working adults", "For working adults", "For adults",
    ]);
  });

  it("carries no price", () => {
    expect(JSON.stringify(COURSE_SLIDES)).not.toMatch(/£|pence|price/i);
  });

  it("has a small picture for every slide", () => {
    for (const s of COURSE_SLIDES) expect(statSync(join(root, "public", s.img)).size, s.img).toBeLessThanOrEqual(40 * 1024);
  });

  it("finishes each move before the next one starts", () => {
    expect(SLIDE_TIMING.move).toBeLessThan(SLIDE_TIMING.every);
    expect(SLIDE_TIMING.reducedEvery).toBeGreaterThanOrEqual(3000);
  });
});
