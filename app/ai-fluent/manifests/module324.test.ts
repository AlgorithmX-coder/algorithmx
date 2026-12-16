import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { LIBRARY } from "@/app/ai-fluent/library/catalogue";
import { ACTIONS, DIARY_DAY, DROPPED, FLUENT_MODULE_324 } from "./module324";

/* Module 324: a day of site paperwork checked before it goes. Three
 * planted faults (a test written as done, an old revision, a dropped
 * action), each found in its source; the learner signs the diary. */

const M = FLUENT_MODULE_324;
const block = M.tracks.general!;
const P = practisesOf(block)[0] as CheckRunPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const all = strings([M.learn, block, M.promise, M.title, M.practiseLine]).join("\n");
const doc = (id: string) => P.docs.find((d) => d.id === id)!;
const line = (id: string, key: string) => doc(id).lines!.find((l) => l.key === key)!.text;
const step = (id: string) => P.steps.find((s) => s.id === id)!;

describe("AI Fluent 324, Site diary, queries and actions", () => {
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

  it("plants a test written as done, an old revision and a dropped action", () => {
    /* booked, not done */
    expect(line("notes", "n-test")).toMatch(/booked Fri am\. Not done yet\./);
    expect(line("reply", "test")).toMatch(/tested and passed/);
    expect(step("done").pick!.right).toEqual(["test"]);
    /* the query quotes B; the register says C */
    const reg = doc("register").table!.rows.find((r) => r.key === "D-201")!;
    expect(reg.cells[2]).toBe("C");
    expect(line("reply", "rfi")).toMatch(/D-201 Revision B/);
    expect(step("rev").pick!.right).toEqual(["D-201"]);
    /* four actions agreed, three listed, the dropped one found in the notes */
    const listed = doc("reply").table!.rows.map((r) => r.cells.join("|"));
    expect(listed).toHaveLength(ACTIONS.length - 1);
    const missing = ACTIONS.filter((a) => !listed.includes([a.who, a.what, a.when].join("|")));
    expect(missing).toEqual([ACTIONS[DROPPED]]);
    expect(line("meeting", `m${DROPPED}`)).toBe("Bryn to send the revised programme by Wednesday.");
    expect(step("count").title).toMatch(new RegExp(`lists ${ACTIONS.length - 1} actions`));
    expect(step("count").why).toMatch(new RegExp(`agreed ${["zero", "one", "two", "three", "four", "five"][ACTIONS.length]} actions`));
    for (const st of P.steps) if (st.pick) for (const k of st.pick.right) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
  });

  it("dates the diary on the right weekday", () => {
    const d = new Date(Date.UTC(DIARY_DAY.year, 11, Number(DIARY_DAY.date.split(" ")[0])));
    expect(d.toLocaleDateString("en-GB", { weekday: "long", timeZone: "UTC" })).toBe(DIARY_DAY.weekday);
  });

  it("keeps everything that was right in the first diary, and every diary fact in the notes", () => {
    const rw = step("fix").follow!.reply.join("\n");
    /* the notes that belong in the diary (the MH3 note goes to the query) */
    const KEEP: Record<string, string[]> = {
      "n-weather": ["dry and cold", "6°C"],
      "n-laid": ["laid the foul drain from MH2 to MH3", "3pm"],
      "n-test": ["drain test MH2 to MH3", "booked for Friday morning", "Not done yet"],
      "n-skip": ["Skip delivered", "11am", "footpath"],
    };
    const diaryNotes = doc("notes").lines!.map((l) => l.key!).filter((k) => k !== "n-mh3");
    expect(diaryNotes.sort()).toEqual(Object.keys(KEEP).sort());
    for (const [k, words] of Object.entries(KEEP)) for (const w of words) expect(rw, `${k}: ${w}`).toContain(w);
    /* every first-diary line except the wrong one survives */
    expect(rw).toContain(line("reply", "weather"));
    expect(rw).toContain("Groundworkers laid the foul drain from MH2 to MH3");
    expect(rw).toMatch(/Skip delivered.*placed on the footpath/);
  });

  it("says which account it is, and that the dropped action goes back before sharing", () => {
    expect(P.scene).toContain("{{tool}} is on your company's account, and your company allows site paperwork in it.");
    expect(step("sign").choose!.options.find((o) => o.right)!.why).toContain("Bryn's action goes back on the list before it is shared");
  });

  it("rewrites from the notes alone, and the learner signs the diary", () => {
    const rw = step("fix").follow!.reply.join("\n");
    expect(rw).toMatch(/Planned: drain test MH2 to MH3, booked for Friday morning\. Not done yet\./);
    expect(rw).not.toMatch(/passed/);
    for (const st of P.steps) if (st.choose) expect(st.choose.options.filter((o) => o.right), st.id).toHaveLength(1);
    expect(step("fix").follow!.you).toBe(step("fix").choose!.options.find((o) => o.right)!.text);
    expect(step("sign").choose!.options.find((o) => o.right)!.text).toMatch(/sign the diary as your own record/);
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
    const row = LIBRARY.find((m) => m.n === 324)!;
    expect(row.available).toBe(true);
  });

  it("keeps the house rules, its own company, and no library number", () => {
    expect(all.includes(String.fromCharCode(0x2014)), "no em-dash").toBe(false);
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(all).not.toContain(String.fromCharCode(92));
    expect(all).not.toMatch(/your firm|rubric|Core \d of/i);
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b324\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)/i);
    expect(M.sim?.company).toBe("Marrowby Contracts");
    for (const a of all.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []) expect(a).toMatch(/\.example$/);
  });
});
