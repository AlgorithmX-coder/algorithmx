import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf, pickTargets } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { factsFor } from "@/app/ai-fluent/toolFacts";
import { FLUENT_MODULE_320 } from "./module320";

/* Module 320: export first, the simple rule, what to ask, the per-tool
 * drawings block and the key card; one answer about a drawing with a
 * superseded revision, a door missing from the schedule, a count from the
 * picture and a scaled size. Never a claim that a CAD upload works. */

const M = FLUENT_MODULE_320;
const block = M.tracks.general!;
const P = practisesOf(block)[0] as CheckRunPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const all = strings([M.learn, block, M.promise, M.title, M.practiseLine]).join("\n");
const doc = (id: string) => P.docs.find((d) => d.id === id)!;

describe("AI Fluent 320, Drawings and CAD files", () => {
  it("has 4 to 6 Learn screens after the intro, each one screen, ending on the key card", () => {
    expect(M.learn[0].kind).toBe("intro");
    expect(M.learn.length - 1).toBeGreaterThanOrEqual(4);
    expect(M.learn.length - 1).toBeLessThanOrEqual(6);
    expect(M.keyCards).toEqual([M.learn.length - 1]);
    expect(M.learn.map((L) => partsOf(L, DEFAULT_FIRM))).toEqual(M.learn.map(() => 1));
    const key = M.learn[M.learn.length - 1];
    if (key.kind !== "cards") throw new Error("key card");
    expect(key.cards!.map((c) => c.title)).toEqual(["Trust it with", "Never trust it with", "Who signs it off"]);
  });

  it("says plainly the four tools do not list CAD formats, and teaches the simple rule", () => {
    expect(all).toContain("None names DWG, DXF, RVT, IFC, STEP or STL");
    expect(all).toMatch(/Export first/);
    const rule = M.learn.find((L) => L.kind === "cards" && L.eyebrow.includes("simple rule"));
    if (!rule || rule.kind !== "cards") throw new Error("rule");
    expect(rule.heading).toBe("Words yes, tables yes, counts from schedules only, measurements no.");
    expect(rule.lead).toMatch(/calculation is checked somewhere else/);
  });

  it("never claims a CAD file can be uploaded and read", () => {
    const tf = M.learn.find((L) => L.kind === "toolFacts");
    expect(tf && tf.kind === "toolFacts" && tf.topics).toEqual(["drawings"]);
    for (const t of ["copilot", "chatgpt", "claude", "gemini"] as const) {
      const lines = factsFor(t, ["drawings"]);
      expect(lines.length, t).toBeGreaterThanOrEqual(1);
      for (const f of lines) expect(f.detail, f.feature).not.toMatch(/(reads|opens|supports) (DWG|DXF|RVT|IFC|STEP|STL)/);
    }
    expect(all).not.toMatch(/(upload|drop) (a|the|your) \.?dwg (and|to) (read|get)/i);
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

  it("plants the traps from note 07: old revision, a door missing from the schedule, a picture count, a scaled size", () => {
    const answer = doc("reply").lines!;
    /* the answer read P02; the register says A-101 is at P03 */
    expect(answer.find((l) => l.key === "rev")!.text).toContain("Revision P02");
    expect(doc("register").table!.rows.find((r) => r.key === "A-101")!.cells[2]).toBe("P03");
    /* the sheet has 24 tags; the schedule (exported at P02) has 23; the answer counted 22 */
    const tags = doc("sheet").chips!.items.map((c) => c.key);
    const scheduled = doc("schedule").table!.rows.map((r) => r.cells[0]);
    expect(tags).toHaveLength(24);
    expect(tags.filter((t) => !scheduled.includes(t))).toEqual(P.steps[2].pick!.right);
    expect(doc("schedule").meta).toContain("P02");
    expect(answer.find((l) => l.key === "count")!.text).toContain("22 doors");
    /* the corridor: scaled 1,500 against a figured 1800 on a do-not-scale sheet */
    expect(answer.find((l) => l.key === "dim")!.text).toMatch(/1,500 mm.*measured/);
    const notes = doc("sheet").lines!.map((l) => l.text).join(" ");
    expect(notes).toMatch(/DO NOT SCALE/);
    expect(notes).toMatch(/1800 clear/);
    expect(doc("sheet").plan!.dims.some((d) => d.text === "1800")).toBe(true);
    /* the revision note does not give the missing door away */
    expect(notes).not.toContain("D17");
    /* every right pick exists, and every pick has the whole file to choose from */
    for (const st of P.steps) if (st.pick) {
      for (const k of st.pick.right) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
      expect(pickTargets(P, st).length, st.id).toBeGreaterThan(3);
    }
    for (const st of P.steps) if (st.choose) expect(st.choose.options.filter((o) => o.right), st.id).toHaveLength(1);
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
  });

  it("builds on the player: Learn, one practice, five Prove items", () => {
    const screens = buildScreens(M, practisesOf(block), 5, DEFAULT_FIRM);
    expect(screens.filter((s) => s.kind === "practise")).toHaveLength(1);
    expect(screens.filter((s) => s.kind === "prove")).toHaveLength(5);
  });

  it("keeps the house rules, its own company, and no library number", () => {
    expect(all.includes(String.fromCharCode(0x2014)), "no em-dash").toBe(false);
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(all).not.toContain(String.fromCharCode(92));
    expect(all).not.toMatch(/your firm|rubric|Marlow Fenwick|Core \d of/i);
    /* learner-facing text only: the plan has a room at x 320 */
    expect(all).not.toMatch(/\b320\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)/i);
    expect(M.sim?.company).toBe("Quenby Ashwell Engineers");
  });
});
