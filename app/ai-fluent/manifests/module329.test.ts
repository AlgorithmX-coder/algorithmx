import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { LIBRARY } from "@/app/ai-fluent/library/catalogue";
import { CAUSES, DROPPED, FLUENT_MODULE_329, LANES, MERGED, NEW_STEPS, OLD_STEPS, POINTS, READINGS, SAME_FAULT, TOTAL } from "./module329";

/* Module 329: a downtime chart and a rewritten seal check, checked against
 * the log and the issued instruction. Three planted faults, each worked out
 * again from the data; the corrected chart keeps every right total. */

const M = FLUENT_MODULE_329;
const block = M.tracks.general!;
const P = practisesOf(block)[0] as CheckRunPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const all = strings([M.learn, block, M.promise, M.title, M.practiseLine]).join("\n");
const doc = (id: string) => P.docs.find((d) => d.id === id)!;
const step = (id: string) => P.steps.find((s) => s.id === id)!;
const tail = (k: string) => doc("reply").tail!.find((l) => l.key === k)!.text;
const nums = (s: string) => s.match(/\d+/g) ?? [];

describe("AI Fluent 329, Downtime, defects and work instructions", () => {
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

  it("splits one fault under two names, so the wrong cause comes out on top", () => {
    /* worked out again from the log */
    const byFault = new Map<string, number>();
    for (const c of CAUSES) byFault.set(c.fault, (byFault.get(c.fault) ?? 0) + c.minutes);
    const top = [...byFault].sort((a, b) => b[1] - a[1])[0];
    expect(top).toEqual(["infeed", MERGED]);
    expect(CAUSES.filter((c) => c.fault === "infeed").map((c) => c.key)).toEqual(SAME_FAULT);
    /* the answer counts the names apart and calls film break the top cause */
    const first = doc("reply").table!.rows[0];
    expect(first.cells[0]).toBe("Film break");
    expect(Number(first.cells[1])).toBeLessThan(MERGED);
    expect(tail("top")).toMatch(/^Top cause: film break/);
    expect(step("codes").pick!.right).toEqual(SAME_FAULT);
    /* the log's total is the sum of its rows, and the shares come to 100 */
    expect(doc("log").meta).toContain(`${TOTAL} minutes`);
    expect(doc("reply").table!.rows.reduce((n, r) => n + parseInt(r.cells[2]), 0)).toBe(100);
  });

  it("keeps every right total in the corrected chart, with the two names counted once", () => {
    const redo = step("redo");
    expect(redo.follow!.you).toBe(redo.choose!.options.find((o) => o.right)!.text);
    const fixed = redo.follow!.reply.join("\n");
    expect(redo.follow!.reply[0]).toMatch(new RegExp(`^1\\. Infeed jam \\(both names\\): ${MERGED} minutes`));
    for (const c of CAUSES) {
      if (SAME_FAULT.includes(c.key)) continue;
      expect(fixed, c.name).toContain(`${c.name}: ${c.minutes} minutes`);
    }
    expect(fixed).not.toMatch(/Jam at infeed/);
    expect(fixed).toContain(`Total: ${TOTAL} minutes`);
  });

  it("shows the shifts in the log, so a pattern is visible and is still not a cause", () => {
    const rows = doc("log").table!.rows;
    expect(doc("log").table!.columns).toEqual(["Cause as written", "Day stops", "Night stops", "Stops", "Minutes"]);
    for (const r of rows) expect(Number(r.cells[1]) + Number(r.cells[2]), r.key).toBe(Number(r.cells[3]));
    const infeed = rows.filter((r) => r.key !== undefined && SAME_FAULT.includes(r.key));
    for (const r of infeed) expect(Number(r.cells[2]), r.key).toBeGreaterThan(Number(r.cells[1]));
    const nights = infeed.reduce((n, r) => n + Number(r.cells[2]), 0);
    const stops = infeed.reduce((n, r) => n + Number(r.cells[3]), 0);
    expect(nights * 2).toBeGreaterThan(stops);
    expect(CAUSES.every((c) => c.day + c.night === c.stops)).toBe(true);
    expect(step("codes").why).toMatch(/check with the people on the line that both names mean the same stop/);
    const q = block.prove[0];
    if (q.kind !== "choose") throw new Error("prove 1");
    expect(q.options[q.answer]).toMatch(/Check they are one stop/);
    expect(q.why).toMatch(/Check with the people on the line that both names mean the same stop/);
  });

  it("names no cause and blames no one: the team tests it", () => {
    expect(tail("cause")).toMatch(/operator error/);
    expect(step("cause").choose!.options.find((o) => o.right)!.text).toBe("Treat it as a question for the team to test.");
    const said = strings([M.learn, P.steps.map((s) => [s.why, s.found, s.missed, s.choose?.options.filter((o) => o.right)]), block.prove.map((q) => (q.kind === "choose" ? q.options[q.answer] : ""))]).join("\n");
    expect(said).not.toMatch(/root cause (is|was) (operator|training|the night)/i);
  });

  it("drops the limit from the rewritten check, and keeps every other number", () => {
    expect(OLD_STEPS.find((s) => s.key === "o-gauge")!.text).toMatch(/4 points.*5 mm or more/);
    /* readings = lanes x points, worked out from the issued steps */
    const lanes = Number(OLD_STEPS[0].text.match(/each of the (\d+) lanes/)![1]);
    const points = Number(OLD_STEPS[1].text.match(/at (\d+) points/)![1]);
    expect([lanes, points, lanes * points]).toEqual([LANES, POINTS, READINGS]);
    for (const k of ["o-record", "w-record"]) expect([...OLD_STEPS, ...NEW_STEPS].find((s) => s.key === k)!.text, k).toContain(`Record all ${lanes * points} readings, ${points} for each tray`);
    expect(strings([P.steps]).join(" ")).not.toMatch(/all 4 readings/);
    expect(OLD_STEPS.find((s) => s.key === "o-fail")!.text).toMatch(/under 5 mm/);
    for (const k of DROPPED) expect(NEW_STEPS.find((s) => s.key === k)!.text, k).not.toMatch(/5 mm|4 points/);
    expect(step("number").pick!.right).toEqual(DROPPED);
    for (let i = 0; i < OLD_STEPS.length; i++) {
      if (DROPPED.includes(NEW_STEPS[i].key)) continue;
      /* every other step keeps every number */
      expect(nums(NEW_STEPS[i].text), NEW_STEPS[i].key).toEqual(expect.arrayContaining(nums(OLD_STEPS[i].text)));
    }
    /* never given steps about guards or isolation to rewrite */
    expect(strings([OLD_STEPS, NEW_STEPS]).join(" ")).not.toMatch(/guard|isolat|lock/i);
    for (const st of P.steps) if (st.pick) for (const k of [...st.pick.right, ...Object.keys(st.pick.wrong ?? {})]) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
    for (const st of P.steps) if (st.choose) expect(st.choose.options.filter((o) => o.right), st.id).toHaveLength(1);
  });

  it("sends the rewrite to an operator trial and the process owner named on the instruction", () => {
    expect(doc("wi").meta).toMatch(/Process owner: quality lead/);
    expect(step("sign").choose!.options.find((o) => o.right)!.text).toBe("An operator trials it, then the quality lead signs it.");
    expect(P.scene).toMatch(/is on your company's account, and your company allows production records in it/);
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
    expect(LIBRARY.find((m) => m.n === 329)!.available).toBe(true);
  });

  it("keeps the house rules, its own company, and no library number", () => {
    expect(all.includes(String.fromCharCode(0x2014)), "no em-dash").toBe(false);
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(all).not.toContain(String.fromCharCode(92));
    expect(all).not.toMatch(/your firm|rubric|Core \d of/i);
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b329\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)/i);
    expect(M.sim?.company).toBe("Brindlecote Foods");
    for (const a of all.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []) expect(a).toMatch(/\.example$/);
  });
});
