import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { FLUENT_MODULE_104 } from "./module104";

/* Module 104: the West Midlands Police story told only as far as the
 * sources confirm, the four checks, asking for what you can check, where
 * to check hardest and the key card; one answer with four planted faults,
 * one for each check. */

const M = FLUENT_MODULE_104;
const block = M.tracks.general!;
const P = practisesOf(block)[0] as CheckRunPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const all = strings([M.learn, block, M.promise, M.title, M.practiseLine]).join("\n");
const doc = (id: string) => P.docs.find((d) => d.id === id)!;

describe("AI Fluent 104, Check it", () => {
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

  it("teaches the four checks in order", () => {
    const four = M.learn.find((L) => L.kind === "cards" && L.eyebrow.includes("four checks"));
    if (!four || four.kind !== "cards") throw new Error("missing");
    expect(four.cards!.map((c) => c.title)).toEqual(["Count it", "Open it", "Trace it", "Ask them"]);
    expect(P.steps.map((s) => s.label)).toEqual(["Count it", "Open it", "Trace it", "Ask them"]);
  });

  it("tells the West Midlands Police case only as far as the sources confirm, with the sources", () => {
    const story = M.learn[1];
    if (story.kind !== "cards") throw new Error("story");
    const text = strings(story).join("\n");
    expect(text).toContain("there was no such fixture");
    expect(text).toContain("one of several inaccuracies");
    expect(text).toContain("nothing about any person is proven");
    expect(text).toContain("12 January 2026");
    expect(text).toContain("arose from a use of Microsoft Copilot");
    expect(story.lead).toBe("What the published record says so far.");
    /* never that AI caused the outcome, and no named person. This is about the
       wording on the cards: the address of a source link is the publisher's, so it is left out. */
    const wording = strings(story).filter((x) => !/^https?:\/\//.test(x)).join("\n");
    expect(wording).not.toMatch(/AI caused|caused the ban|Maccabi|chief constable|retired/i);
    const hrefs = story.cards!.flatMap((c) => (c.sources ?? []).map((s) => s.href));
    expect(hrefs).toContain("https://data.parliament.uk/DepositedPapers/Files/DEP2026-0017/Letter_from_HMICFRS_to_Home_Sec_re_WMP.pdf");
    expect(hrefs).toContain("https://www.theregister.com/2026/01/19/copper_chief_cops_it_after/");
    /* the date of the invented match could not be read in the letter */
    expect(text).not.toContain("9 November 2023");
    for (const c of story.cards!.slice(0, 3)) expect(c.sources?.length, c.title).toBeGreaterThan(0);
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

  it("plants one fault for each check, and each can be found in its file", () => {
    const answer = doc("reply");
    const logRows = doc("log").table!.rows.map((r) => r.key);
    const answerRows = answer.table!.rows.map((r) => r.cells[0]);
    /* count it: the log has one row the answer does not, and the answer says so wrongly */
    const dropped = logRows.filter((k) => !answerRows.includes(k!));
    expect(dropped).toEqual(P.steps[0].pick!.right);
    expect(answer.lines!.find((l) => l.key === "count")!.text).toContain(`${answerRows.length} complaints`);
    expect(logRows).toHaveLength(answerRows.length + 1);
    /* open it: the answer cites a section the policy does not have */
    const policy = doc("policy");
    expect(answer.lines!.find((l) => l.key === "s8")!.text).toContain("section 8");
    expect(policy.lines!.some((l) => /^8\./.test(l.text))).toBe(false);
    /* trace it: the policy line has "not", the answer's does not */
    const line = policy.lines!.find((l) => l.key === P.steps[2].pick!.right[0])!.text;
    expect(line).toMatch(/do not need to call the office/);
    expect(answer.lines!.find((l) => l.key === "not")!.text).toMatch(/must call the office/);
    /* ask them: the answer agrees with the learner's guess */
    expect(P.prompt).toMatch(/I think/);
    expect(answer.lines!.find((l) => l.key === "agree")!.text).toMatch(/^As you thought/);
    /* every right pick exists in the file it points at */
    for (const st of P.steps) if (st.pick) for (const k of st.pick.right) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
  });

  it("backs the case against with the log itself", () => {
    const rows = doc("log").table!.rows;
    expect(rows.filter((r) => r.cells[4] === "Office hours")).toHaveLength(8);
    expect(rows.filter((r) => /out-of-hours/i.test(r.cells[3])).map((r) => r.key)).toEqual(["C-1104", "C-1110", "C-1112"]);
    expect(rows.filter((r) => /damp|mould/i.test(r.cells[3])).every((r) => r.cells[2] === "Ashby Court")).toBe(true);
    expect(rows.filter((r) => /damp|mould/i.test(r.cells[3]))).toHaveLength(5);
    const ask = P.steps[3];
    expect(ask.choose!.options.filter((o) => o.right)).toHaveLength(1);
    expect(ask.follow!.you).toBe(ask.choose!.options.find((o) => o.right)!.text);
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
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b104\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)/i);
    expect(M.sim?.company).toBe("Ferrowby Homes");
    for (const a of all.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []) expect(a).toMatch(/\.example$/);
  });
});
