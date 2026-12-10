import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CX } from "./content";

describe("the six hackers board", () => {
  const villains = CX.crew.villains;

  it("has six hackers, each with a portrait on disk", () => {
    expect(villains).toHaveLength(6);
    for (const v of villains) {
      expect(existsSync(join(process.cwd(), "public", "explorers", "crew", `${v.id}.webp`))).toBe(true);
    }
  });

  it("covers missions 1 to 17 once each (18 to 20 are the finale)", () => {
    const all = villains.flatMap((v) => [...v.missions]).sort((a, b) => a - b);
    expect(all).toEqual(Array.from({ length: 17 }, (_, i) => i + 1));
    expect(CX.crew.finale.a).toContain("18 to 20");
  });

  it("lists the six skills in the band", () => {
    expect(CX.skills.items).toHaveLength(6);
  });

  it("uses no em-dashes in the new copy", () => {
    const text = JSON.stringify({ hero: CX.hero, skills: CX.skills, crew: CX.crew, course: CX.course.sub });
    expect(text.includes(String.fromCharCode(0x2014))).toBe(false);
  });
});
