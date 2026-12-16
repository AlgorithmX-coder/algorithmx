import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { LIBRARY } from "@/app/ai-fluent/library/catalogue";
import { COMPANY, FLUENT_MODULE_202, HOTEL_NEW, HOTEL_OLD, NIGHTS, SAM_HOTEL, SHORT_PER_NIGHT, SHORT_TOTAL, TRIP_MONTH, UPDATE_STARTS, pounds } from "./module202";

/* Module 202: one answer from three files, checked before a colleague
 * sees it. Three planted faults (a cited page that says something else,
 * the old version of a limit, a page that does not exist), each found in
 * its source; the corrected answer keeps everything that was right. */

const M = FLUENT_MODULE_202;
const block = M.tracks.general!;
const P = practisesOf(block)[0] as CheckRunPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const all = strings([M.learn, block, M.promise, M.title, M.practiseLine]).join("\n");
const doc = (id: string) => P.docs.find((d) => d.id === id)!;
const text = (id: string, key: string) => doc(id).lines!.find((l) => l.key === key)!.text;
const step = (id: string) => P.steps.find((s) => s.id === id)!;
/* "Page 3. Hotels ..." without the page label */
const body = (id: string, key: string) => text(id, key).replace(/^Page \d+\. /, "");

describe("AI Fluent 202, Long documents and several files", () => {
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

  /* The faulty answer against its sources, line by line: every difference
   * is one of the planted faults. */
  it("differs from its sources only where a fault is planted", () => {
    const PLANTED = new Set(["a-first", "a-hotel", "a-drinks"]);
    const right = doc("reply").lines!.filter((l) => !l.h && !PLANTED.has(l.key!));
    expect(right.map((l) => l.key)).toEqual(["a-rail", "a-meals", "a-claim"]);
    expect(text("reply", "a-rail")).toContain(`${body("policy", "p2").replace(/^Rail: /, "").replace(/\.$/, "")} (Expenses policy 2025, page 2)`);
    expect(body("policy", "p4")).toBe("Meals: up to £25 a day when you stay away overnight.");
    expect(text("reply", "a-meals")).toMatch(/^Dinner: up to £25 a day, as she is staying overnight \(Expenses policy 2025, page 4\)\.$/);
    expect(text("reply", "a-claim")).toBe(`${body("policy", "p5").replace(/\.$/, "")} (Expenses policy 2025, page 5).`);
  });

  it("plants a page that says something else, the old version, and a page that is not there", () => {
    /* first class: page 2 needs a director's approval */
    expect(text("guide", "g2")).toContain("director's approval in writing");
    expect(text("reply", "a-first")).toContain("fine if the train is busy");
    expect(step("trace").pick!.right).toEqual(["g2"]);
    /* hotel: the 2027 update raised the limit */
    expect(text("policy", "p3")).toContain(`${pounds(HOTEL_OLD)} a night`);
    expect(text("update", "u1")).toContain(`${pounds(HOTEL_NEW)} a night`);
    expect(text("reply", "a-hotel")).toContain(`up to ${pounds(HOTEL_OLD)} a night`);
    expect(step("latest").pick!.right).toEqual(["u1"]);
    /* drinks: the policy has five pages, and nothing on drinks or £40 */
    const pages = doc("policy").lines!.map((l) => Number(l.text.match(/^Page (\d+)\./)![1]));
    expect(Math.max(...pages)).toBe(5);
    expect(doc("policy").meta).toMatch(/^5 pages/);
    expect(text("reply", "a-drinks")).toContain("page 6");
    const files = ["policy", "update", "guide"].flatMap((id) => doc(id).lines!.map((l) => l.text)).join("\n");
    expect(files).not.toMatch(/drink|entertain|£40/i);
    expect(step("gap").pick!.right).toEqual(["a-drinks"]);
    for (const st of P.steps) if (st.pick) for (const k of st.pick.right) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
  });

  it("explains the size of the hotel difference", () => {
    expect(SAM_HOTEL).toBeGreaterThan(HOTEL_OLD);
    expect(SAM_HOTEL).toBeLessThanOrEqual(HOTEL_NEW);
    expect(SHORT_PER_NIGHT).toBe(15);
    expect(SHORT_TOTAL).toBe(SHORT_PER_NIGHT * NIGHTS);
    expect(text("reply", "a-hotel")).toContain(`${pounds(SHORT_PER_NIGHT)} a night of her ${pounds(SAM_HOTEL)} is not covered`);
    expect(step("latest").why).toContain(`${pounds(SHORT_PER_NIGHT)} a night, ${pounds(SHORT_TOTAL)} for her two nights`);
    expect(P.scene).toContain("for two nights");
  });

  it("dates the trip after the update starts, so the new limit applies", () => {
    expect(new Date(`${TRIP_MONTH}-01`).getTime()).toBeGreaterThan(new Date(UPDATE_STARTS).getTime());
    expect(P.scene).toContain("for two nights in February 2027");
    expect(TRIP_MONTH).toBe("2027-02");
    expect(text("update", "u1")).toContain("From 1 January 2027");
    expect(UPDATE_STARTS).toBe("2027-01-01");
    expect(step("latest").found).toContain("since 1 January 2027");
  });

  it("marks every line of every file with its page, and the corrected answer quotes a page wherever a file covers it", () => {
    for (const id of ["policy", "update", "guide"]) for (const l of doc(id).lines!) expect(l.text, id).toMatch(/^Page \d+\. /);
    expect(step("fix").follow!.you).toContain("Quote the page for each answer");
    for (const line of step("fix").follow!.reply) {
      if (/none of the three files covers this/.test(line)) continue;
      expect(line).toMatch(/, page \d+\)/);
    }
    expect(step("fix").follow!.reply.join("\n")).toContain("(Expenses update, January 2027, page 1)");
  });

  it("asks what to do with a figure that names no file, not what it usually means", () => {
    const q = block.prove.find((p) => p.kind === "choose" && /names no file/.test(p.scenario ?? ""));
    expect(q && q.kind === "choose").toBe(true);
    if (!q || q.kind !== "choose") return;
    expect(q.stem).toBe("What do you do with it?");
    expect(q.options[q.answer]).toMatch(/^Treat it as unsupported until you find it in a file\.$/);
    const lens = q.options.map((o) => o.length);
    expect(Math.max(...lens) - Math.min(...lens)).toBeLessThanOrEqual(12);
    expect(JSON.stringify(q)).not.toMatch(/usually/);
  });

  it("keeps the request cards modest and the tool heading undated", () => {
    expect(all).not.toMatch(/save you the faults/);
    expect(all).toContain("They make the faults easier to see.");
    expect(all).not.toMatch(/checked this month/);
  });

  it("keeps everything that was right in the first answer, and fixes the three faults", () => {
    const rw = step("fix").follow!.reply;
    for (const k of ["a-rail", "a-meals", "a-claim"]) expect(rw, k).toContain(text("reply", k));
    const joined = rw.join("\n");
    expect(joined).toContain("only with a director's approval in writing");
    expect(joined).not.toMatch(/fine if the train is busy/);
    expect(joined).toContain(`up to ${pounds(HOTEL_NEW)} a night from 1 January 2027, so all of her ${pounds(SAM_HOTEL)} a night is covered`);
    expect(joined).not.toContain("page 6");
    expect(joined).toContain("none of the three files covers this. Ask finance.");
    expect(rw).toHaveLength(doc("reply").lines!.filter((l) => !l.h).length);
  });

  it("has one right answer per choice, and the learner opens the pages and sends it", () => {
    for (const st of P.steps) if (st.choose) expect(st.choose.options.filter((o) => o.right), st.id).toHaveLength(1);
    expect(step("fix").follow!.you).toBe(step("fix").choose!.options.find((o) => o.right)!.text);
    expect(step("send").title).toBe("The new answer looks right.");
    expect(step("send").choose!.options.find((o) => o.right)!.text).toMatch(/^Open the pages it cites, then send it to Sam yourself/);
  });

  it("says which account it is, and keeps work files out of personal accounts", () => {
    expect(P.scene).toContain("{{tool}} is on your company's account, and your company allows its own policies in it.");
    const q = block.prove.find((p) => p.kind === "choose" && /personal AI app/.test(p.scenario ?? ""));
    expect(q).toBeTruthy();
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
    expect(LIBRARY.find((m) => m.n === 202)!.available).toBe(true);
  });

  it("keeps the house rules, its own company, and no library number", () => {
    expect(all.includes(String.fromCharCode(0x2014)), "no em-dash").toBe(false);
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(all).not.toContain(String.fromCharCode(92));
    expect(all).not.toMatch(/your firm|rubric|Core \d of/i);
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b202\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)/i);
    expect(M.sim?.company).toBe(COMPANY);
    for (const a of all.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []) expect(a).toMatch(/\.example$/);
  });
});
