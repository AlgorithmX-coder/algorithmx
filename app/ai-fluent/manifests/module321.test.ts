import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { searchModules } from "@/app/ai-fluent/library/work";
import { LIBRARY } from "@/app/ai-fluent/library/catalogue";
import { AREA_M2, FLUENT_MODULE_321, LOAD_M3, loadsFor, RIGHT_M3, RIGHT_WASTE_M3, SLAB, WASTE, WRONG_M3, WRONG_WASTE_M3 } from "./module321";

/* Module 321: the checking skill on a sum anyone can verify (concrete for
 * a ground slab fixed on an issued drawing), with no structural content.
 * Every figure on screen is worked out again here from the drawing. */

const M = FLUENT_MODULE_321;
const block = M.tracks.general!;
const P = practisesOf(block)[0] as CheckRunPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const all = strings([M.learn, block, M.promise, M.title, M.practiseLine]).join("\n");
const doc = (id: string) => P.docs.find((d) => d.id === id)!;
const line = (id: string, key: string) => doc(id).lines!.find((l) => l.key === key)!.text;
const step = (id: string) => P.steps.find((s) => s.id === id)!;
/* "15.3" and "15,3" never: figures in the copy are written with a point */
const num = (n: number) => String(Math.round(n * 1000) / 1000);

describe("AI Fluent 321, Calculations: question, never sign off", () => {
  it("has 4 to 6 Learn screens after the intro, each one screen, ending on the key card", () => {
    expect(M.learn[0].kind).toBe("intro");
    expect(M.learn.length - 1).toBeGreaterThanOrEqual(4);
    expect(M.learn.length - 1).toBeLessThanOrEqual(6);
    expect(M.keyCards).toEqual([M.learn.length - 1]);
    expect(M.learn.map((L) => partsOf(L, DEFAULT_FIRM))).toEqual(M.learn.map(() => 1));
    const key = M.learn[M.learn.length - 1];
    if (key.kind !== "cards") throw new Error("key card");
    expect(key.cards!.map((c) => c.title)).toEqual(["Trust it with", "Never trust it with", "Who signs it off"]);
    expect(key.cards![1].body).toMatch(/Anything structural: loads, beam or slab design, foundations, temporary works\. Those go to the engineer\./);
  });

  it("keeps every card to about 60 words, and never repeats its own heading", () => {
    for (const L of M.learn) {
      if (L.kind !== "cards") continue;
      for (const c of L.cards ?? []) {
        expect(words(c.body), c.title).toBeLessThanOrEqual(60);
        expect(c.body.toLowerCase().startsWith(c.title.toLowerCase()), c.title).toBe(false);
      }
    }
  });

  it("works out every figure again from the drawing and the supplier's note", () => {
    /* the drawing */
    expect(line("drawing", "mm")).toMatch(/millimetres/);
    expect(line("drawing", "size")).toBe(`2. Slab on plan: ${SLAB.lengthMm} × ${SLAB.widthMm}.`);
    expect(line("drawing", "thick")).toBe(`3. Slab thickness: ${SLAB.thicknessMm}.`);
    expect(line("supplier", "load")).toContain(`up to ${LOAD_M3} m³ a load`);
    /* the right sum, by hand */
    expect(AREA_M2).toBe(102);
    expect(RIGHT_M3).toBe(15.3);
    expect(RIGHT_WASTE_M3).toBe(16.83);
    expect(loadsFor(RIGHT_M3)).toBe(3);
    expect(loadsFor(RIGHT_WASTE_M3)).toBe(3);
    /* the AI's slip: 150 mm read as 1.5 m, then 10 per cent on top */
    expect(WRONG_M3).toBe(153);
    expect(WASTE).toBe(0.1);
    expect(WRONG_WASTE_M3).toBe(168.3);
    expect(loadsFor(WRONG_WASTE_M3)).toBe(29);
    /* and every figure as the answer shows it */
    expect(line("reply", "area")).toBe("Slab area: 12.0 m × 8.5 m = 102 m²");
    expect(line("reply", "units")).toBe("Thickness: 150 mm = 1.5 m");
    expect(line("reply", "volume")).toBe("Volume: 102 m² × 1.5 m = 153 m³");
    expect(line("reply", "waste")).toBe("Volume to order: 153 m³ × 1.1 = 168.3 m³");
    expect(line("reply", "loads")).toBe(`Deliveries: 168.3 m³ ÷ 6 m³ = ${num(WRONG_WASTE_M3 / LOAD_M3)}, so 29 loads`);
    expect(num(WRONG_WASTE_M3 / LOAD_M3)).toBe("28.05");
    expect(line("reply", "total")).toBe("Ready to order: 168.3 m³ in 29 loads.");
    const shown = step("show").follow!.reply;
    expect(shown[1]).toMatch(/^Thickness 150 mm = 0\.15 m\./);
    expect(shown[2]).toBe("Volume: 102 m² × 0.15 m = 15.3 m³");
    expect(shown[3]).toBe("With waste: 15.3 m³ × 1.1 = 16.83 m³");
    expect(shown[4]).toBe(`Deliveries: 16.83 m³ ÷ 6 m³ = ${num(RIGHT_WASTE_M3 / LOAD_M3)}, so 3 loads`);
    expect(num(RIGHT_WASTE_M3 / LOAD_M3)).toBe("2.805");
    expect(step("assume").follow!.reply[2]).toBe("Without the allowance: 15.3 m³ in 3 loads. With it: 16.83 m³, still 3 loads.");
    /* the rough estimate the learner picks */
    const est = step("estimate").choose!.options.find((o) => o.right)!.text;
    expect(est).toMatch(/About 15 m³: 100 m² times 0\.15 m/);
    expect(Math.abs(100 * 0.15 - RIGHT_M3) / RIGHT_M3).toBeLessThan(0.05);
  });

  it("plants a unit slip and an unstated assumption, each found in the answer", () => {
    expect(step("units").pick!.right).toEqual(["units"]);
    expect(step("assume").pick!.right).toEqual(["waste"]);
    /* the task names every source, since the load size comes from the supplier note */
    expect(step("assume").task).toMatch(/the drawing, the supplier's note and your request\. Click the line that uses a figure from none of them\./);
    /* the allowance is on neither the drawing, the supplier's note nor the request */
    for (const t of [P.prompt, ...strings(doc("drawing")), ...strings(doc("supplier"))]) expect(t).not.toMatch(/waste|allowance|10%|1\.1/i);
    for (const st of P.steps) if (st.pick) for (const k of st.pick.right) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
    for (const st of P.steps) if (st.choose) expect(st.choose.options.filter((o) => o.right), st.id).toHaveLength(1);
    for (const st of P.steps) if (st.follow && st.choose) expect(st.follow.you, st.id).toBe(st.choose.options.find((o) => o.right)!.text);
  });

  it("ends by passing the sheet to a named person, never letting it mark itself checked", () => {
    expect(line("reply", "offer")).toMatch(/mark the sheet as checked/);
    const sign = step("sign").choose!;
    expect(sign.options.find((o) => o.right)!.text).toMatch(/Kofi, the site manager, to sign off/);
    expect(sign.options.filter((o) => !o.right).map((o) => o.text).join(" ")).toMatch(/Order now/);
    expect(sign.options.filter((o) => !o.right).map((o) => o.text).join(" ")).toMatch(/mark the sheet as checked/);
    expect(P.steps.map((s) => s.id)).toEqual(["estimate", "units", "show", "assume", "sign"]);
  });

  it("teaches no structural content: no load, strength, safety factor or rule of thumb", () => {
    expect(all).not.toMatch(/\b(kN|N\/mm|MPa|psi|C\d{2}\/\d{2}|safety factor|factor of safety|span[- ]to[- ]depth|rule of thumb|bearing capacity|deflection|bending|moment|shear|rebar|mesh|kg\/m)\b/i);
    /* "load" only ever means a delivery, or the word in the list of what goes to the engineer */
    /* (a line key named "load" or "loads" is not copy) */
    for (const m of (all.match(/[^.\n]*\bloads?\b[^.\n]*/gi) ?? []).filter((x) => !/^loads?$/.test(x))) expect(m, m).toMatch(/loads?\b.*(deliver|m³|whole|go to the engineer|beam or slab|Loads, the design)|m³ a load|\d+ loads|works out the load|Deliveries|rounded the loads|carry|engineer/i);
    const stops = M.learn.find((L) => L.kind === "cards" && L.eyebrow.includes("where it stops"));
    if (!stops || stops.kind !== "cards") throw new Error("missing");
    expect(stops.cards!.find((c) => c.title === "No: anything structural")!.body).toMatch(/Loads, the design of a beam or slab, foundations and temporary works go to the engineer/);
    const last = block.prove[4];
    if (last.kind !== "choose") throw new Error("prove");
    expect(last.options[last.answer]).toBe("The engineer answers it, not your AI.");
  });

  it("proves with five items, options of similar length, the right one not always the longest or first", () => {
    expect(block.prove).toHaveLength(5);
    let longest = 0;
    const answers = new Set<number>();
    for (const q of block.prove) {
      if (q.kind !== "choose") continue;
      const lens = q.options.map((o) => o.length);
      expect(Math.max(...lens) / Math.min(...lens), q.stem).toBeLessThan(1.45);
      if (q.options[q.answer].length === Math.max(...lens)) longest++;
      answers.add(q.answer);
    }
    expect(longest).toBeLessThan(block.prove.length);
    expect(answers.size).toBeGreaterThan(1);
    expect(M.passMark).toBe(4);
    /* the path sum in the first item */
    expect(Math.round(20 * 1.2 * 0.1 * 10) / 10).toBe(2.4);
  });

  it("builds on the player: Learn, one practice, five Prove items", () => {
    const screens = buildScreens(M, practisesOf(block), 5, DEFAULT_FIRM);
    expect(screens.filter((s) => s.kind === "practise")).toHaveLength(1);
    expect(screens.filter((s) => s.kind === "prove")).toHaveLength(5);
  });

  it("matches its catalogue row, and old search words still find it", () => {
    const row = LIBRARY.find((m) => m.n === 321)!;
    expect(row.available).toBe(true);
    expect([row.title, row.minutes, row.promise]).toEqual([M.title, M.minutes, M.promise]);
    for (const q of ["calculation", "independent check", "units", "concrete"]) expect([...searchModules(q, LIBRARY)], q).toContain(321);
  });

  it("keeps the house rules, its own company, and no library number", () => {
    expect(all.includes(String.fromCharCode(0x2014)), "no em-dash").toBe(false);
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(all).not.toContain(String.fromCharCode(92));
    expect(all).not.toMatch(/your firm|rubric|Core \d of/i);
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b321\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)/i);
    expect(M.sim?.company).toBe("Brindlecote Construction");
    for (const a of all.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []) expect(a).toMatch(/\.example$/);
  });
});
