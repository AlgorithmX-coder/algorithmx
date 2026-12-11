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

  it("uses no em-dashes anywhere on the page", () => {
    expect(JSON.stringify(CX).includes(String.fromCharCode(0x2014))).toBe(false);
  });
});

describe("the trimmed page (seven blocks)", () => {
  it("sends the second hero button to the six hackers", () => {
    expect(CX.hero.secondary).toEqual({ label: "Meet the six hackers", href: `#${CX.crew.id}` });
  });

  it("keeps the nav links pointing at real sections", () => {
    const ids = [CX.course.id, CX.parents.id];
    for (const l of CX.nav.links.filter((x) => x.href.startsWith("#"))) {
      expect(ids).toContain(l.href.slice(1));
    }
  });

  it("drops the removed sections", () => {
    for (const k of ["why", "story", "trust"]) expect(k in CX).toBe(false);
    expect("ladder" in CX.price).toBe(false);
  });

  it("shows Alex beside exactly four items, the last with the YLEA seal", () => {
    expect(existsSync(join(process.cwd(), "public", CX.course.recruit.img))).toBe(true);
    expect(CX.course.items.map((i) => i.t)).toEqual([
      "20 story missions",
      "A mentor in their ear",
      "Progress you can check",
      "Accredited certificate",
    ]);
    expect(CX.course.items.map((i) => i.icon === "seal")).toEqual([false, false, false, true]);
  });

  it("keeps three parent cards and five questions, in order", () => {
    expect(CX.parents.pledges.map((p) => p.t)).toEqual(["Defence-first, by design", "Sessions end on purpose", "Evidence you can see"]);
    expect(CX.faq.items.map((f) => f.q)).toEqual([
      "Is Cyber Explorers right for my child's age?",
      "Is this teaching my kid to hack?",
      "How much time does it take?",
      "My kid says they already know about scams.",
      "What if my child loses interest?",
    ]);
    expect(CX.price.bullets).toHaveLength(5);
  });

  it("drops the numbers from the section labels", () => {
    for (const t of [CX.demo.tagline, CX.course.tagline, CX.parents.tagline, CX.faq.tagline]) {
      expect(t).not.toMatch(/^\d|·/);
    }
  });
});
