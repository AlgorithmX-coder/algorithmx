import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { LIBRARY } from "@/app/ai-fluent/library/catalogue";
import { ADDED, BLANK, FLUENT_MODULE_331, MEAN, MISSED, PAPERS, RAW, SOP } from "./module331";

/* Module 331: a results summary checked against the raw file, the papers
 * folder and two SOP versions. Three planted faults, each worked out again
 * from the data; the corrected summary keeps everything that was right. */

const M = FLUENT_MODULE_331;
const block = M.tracks.general!;
const P = practisesOf(block)[0] as CheckRunPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const all = strings([M.learn, block, M.promise, M.title, M.practiseLine]).join("\n");
const doc = (id: string) => P.docs.find((d) => d.id === id)!;
const step = (id: string) => P.steps.find((s) => s.id === id)!;
const tail = (k: string) => doc("reply").tail!.find((l) => l.key === k)!.text;

describe("AI Fluent 331, Lab records and papers", () => {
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

  it("keeps every card to about 60 words, and never repeats its own heading", () => {
    for (const L of M.learn) {
      if (L.kind !== "cards") continue;
      for (const c of L.cards ?? []) {
        expect(words(c.body), c.title).toBeLessThanOrEqual(60);
        expect(c.body.toLowerCase().startsWith(c.title.toLowerCase()), c.title).toBe(false);
      }
    }
  });

  it("fills the one blank result with the mean of the others, and counts it", () => {
    const blanks = RAW.filter((r) => r.value === null).map((r) => r.id);
    expect(blanks).toEqual([BLANK]);
    const others = RAW.filter((r) => r.value !== null).map((r) => r.value as number);
    expect(MEAN).toBeCloseTo(others.reduce((a, b) => a + b, 0) / others.length, 1);
    expect(doc("raw").table!.rows.find((r) => r.key === BLANK)!.cells[1]).toBe("");
    expect(doc("reply").table!.rows.find((r) => r.key === `a-${BLANK}`)!.cells[1]).toBe(MEAN.toFixed(1));
    for (const r of RAW) if (r.value !== null) expect(doc("reply").table!.rows.find((x) => x.key === `a-${r.id}`)!.cells[1]).toBe(r.value.toFixed(1));
    expect(tail("mean")).toMatch(new RegExp(`^Mean of ${RAW.length} samples`));
    expect(step("blank").pick!.right).toEqual([BLANK]);
  });

  it("cites one paper that is not in the folder", () => {
    const folder = strings(doc("folder").lines).join(" ");
    for (const p of PAPERS) expect(folder).toContain(p.cite);
    expect(folder).not.toContain(ADDED.cite);
    expect(tail(ADDED.key)).toContain(ADDED.cite);
    expect(step("paper").pick!.right).toEqual([ADDED.key]);
  });

  it("misses exactly one of the SOP changes, worked out from both versions", () => {
    const changed = SOP.filter((s) => s.v3 !== s.v4).map((s) => s.key);
    const listed = doc("reply").tail!.filter((l) => l.key?.startsWith("c-")).map((l) => l.key!.slice(2));
    expect(changed.filter((k) => !listed.includes(k))).toEqual([MISSED]);
    expect(listed.every((k) => changed.includes(k))).toBe(true);
    expect(step("change").pick!.right).toEqual([`v4-${MISSED}`]);
    for (const st of P.steps) if (st.pick) for (const k of [...st.pick.right, ...Object.keys(st.pick.wrong ?? {})]) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
    for (const st of P.steps) if (st.choose) expect(st.choose.options.filter((o) => o.right), st.id).toHaveLength(1);
  });

  it("keeps everything that was right in the corrected summary, and nothing that was wrong", () => {
    const redo = step("redo");
    expect(redo.follow!.you).toBe(redo.choose!.options.find((o) => o.right)!.text);
    const fixed = redo.follow!.reply.join("\n");
    for (const r of RAW) if (r.value !== null) expect(fixed, r.id).toContain(`${r.id} ${r.value.toFixed(1)}`);
    expect(fixed).toContain(`${BLANK}: not recorded`);
    expect(fixed).toContain(`Mean of ${RAW.length - 1} samples: ${MEAN.toFixed(1)}`);
    for (const p of PAPERS) expect(fixed).toContain(`${p.cite} ${p.finding}`);
    for (const k of ["c-volume", "c-cal"]) expect(fixed, k).toContain(tail(k).replace(/^\d\. /, ""));
    expect(fixed).toMatch(/CS-4, not CS-2, at the start and end of each batch/);
    expect(fixed).not.toContain(ADDED.cite);
    expect(fixed).not.toContain(`${BLANK} ${MEAN.toFixed(1)}`);
  });

  it("never fills, cleans or drops data, and the SOP owner confirms the changes", () => {
    expect(doc("raw").meta).toMatch(/Read only/);
    expect(doc("v4").meta).toMatch(/Owner: quality manager/);
    expect(step("sign").choose!.options.find((o) => o.right)!.text).toBe("Check it against the files, then the SOP owner reviews it.");
    /* the last check does not say the checking is already done */
    expect(`${step("sign").title} ${step("sign").task}`).not.toMatch(/ready|matches the files/i);
    /* an estimate is wrong here because it would pass as a measurement, not because estimating is always wrong */
    const estimate = step("redo").choose!.options.find((o) => /Estimate/.test(o.text))!;
    expect(estimate.why).toMatch(/^A lab record shows what was measured\..*Leave both out\.$/);
    expect(all).not.toMatch(/never estimated/i);
    expect(P.scene).toMatch(/is on your company's account, and your company allows lab records in it, with no client names/);
    expect(all).not.toMatch(/MHRA|GxP|Annex|release the batch/i);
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
    for (const st of P.steps) {
      if (!st.choose) continue;
      const lens = st.choose.options.map((o) => o.text.length);
      expect(Math.max(...lens) / Math.min(...lens), st.id).toBeLessThan(1.45);
    }
    expect(M.passMark).toBe(4);
  });

  it("builds on the player: Learn, one practice, five Prove items", () => {
    const screens = buildScreens(M, practisesOf(block), 5, DEFAULT_FIRM);
    expect(screens.filter((s) => s.kind === "practise")).toHaveLength(1);
    expect(screens.filter((s) => s.kind === "prove")).toHaveLength(5);
    expect(LIBRARY.find((m) => m.n === 331)!.available).toBe(true);
  });

  it("keeps the house rules, its own company, and no library number", () => {
    expect(all.includes(String.fromCharCode(0x2014)), "no em-dash").toBe(false);
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(all).not.toContain(String.fromCharCode(92));
    expect(all).not.toMatch(/your firm|rubric|Core \d of/i);
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b331\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)/i);
    expect(M.sim?.company).toBe("Quillmere Analytical");
    for (const a of all.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []) expect(a).toMatch(/\.example$/);
  });
});
