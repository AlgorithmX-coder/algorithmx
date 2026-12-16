import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { LIBRARY } from "@/app/ai-fluent/library/catalogue";
import { factsFor } from "@/app/ai-fluent/toolFacts";
import { TOOLS } from "@/app/ai-cleared/engine/types";
import { CLIENT, COMPANY, DAYS, FLUENT_MODULE_204, OVER_FOUR, OVER_WEEK, PRICE, STAFF, WEEK, WRONG_WEEK, pounds } from "./module204";

/* Module 204: a finished-looking deck checked before a client sees it.
 * Three planted faults (a weekly price that does not add up, a nut-free
 * promise the notes rule out, a discount nobody agreed), each found in its
 * source; the corrected deck keeps everything that was right. */

const M = FLUENT_MODULE_204;
const block = M.tracks.general!;
const P = practisesOf(block)[0] as CheckRunPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const all = strings([M.learn, block, M.promise, M.title, M.practiseLine]).join("\n");
const doc = (id: string) => P.docs.find((d) => d.id === id)!;
const text = (id: string, key: string) => doc(id).lines!.find((l) => l.key === key)!.text;
const cell = (key: string) => doc("figures").table!.rows.find((r) => r.key === key)!.cells[1];
const step = (id: string) => P.steps.find((s) => s.id === id)!;

describe("AI Fluent 204, Documents and slides you can send", () => {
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

  it("works the figures out again: the sheet is right and the deck is not", () => {
    expect(WEEK).toBe(PRICE * STAFF * DAYS);
    expect(WEEK).toBe(1125);
    expect(cell("f-price")).toBe("£7.50");
    expect(cell("f-staff")).toBe(String(STAFF));
    expect(cell("f-days")).toBe(String(DAYS));
    expect(cell("f-week")).toBe("£1,125");
    expect(cell("f-four")).toBe(pounds(WEEK * 4));
    expect(cell("f-four")).toBe("£4,500");
    expect(OVER_WEEK).toBe(WRONG_WEEK - WEEK);
    expect(OVER_WEEK).toBe(125);
    expect(OVER_FOUR).toBe(500);
    expect(text("reply", "d-price")).toContain(`${pounds(WRONG_WEEK)} a week`);
    /* the reason explains the size of the gap */
    expect(step("sums").why).toContain(`${pounds(OVER_WEEK)} a week more, ${pounds(OVER_FOUR)} over four weeks`);
  });

  /* The faulty deck against its sources, line by line: every difference
   * is one of the planted faults. */
  it("differs from the notes only where a fault is planted", () => {
    const PLANTED = new Set(["d-price", "d-allergen", "d-discount"]);
    const right = doc("reply").lines!.filter((l) => !l.h && !PLANTED.has(l.key!));
    expect(right.map((l) => l.key)).toEqual(["d-offer", "d-menu", "d-next"]);
    expect(text("notes", "n-offer")).toContain(`Lunch for their ${STAFF} staff, Monday to Friday.`);
    expect(text("reply", "d-offer")).toBe(`Lunch for your ${STAFF} staff, Monday to Friday.`);
    expect(text("notes", "n-menu")).toBe("Menu changes every 4 weeks. Vegetarian and vegan dishes every day.");
    expect(text("reply", "d-menu")).toBe("A menu that changes every 4 weeks, with vegetarian and vegan dishes every day.");
    expect(text("notes", "n-next")).toBe("Next step: offer a tasting at their office.");
    expect(text("reply", "d-next")).toBe("Next step: a tasting at your office.");
    /* the price a head is right; only the weekly total is planted */
    expect(text("notes", "n-price")).toContain(`${pounds(PRICE)} a head a day, delivery included`);
    expect(text("reply", "d-price")).toMatch(new RegExp(`^${pounds(PRICE).replace(".", "\\.")} a head a day, delivered: `));
    /* the planted promise and offer, and what the notes say instead */
    expect(text("reply", "d-allergen")).toContain("nut-free kitchen");
    expect(text("notes", "n-nuts")).toContain("Our kitchen handles nuts, so we cannot promise nut-free.");
    expect(text("reply", "d-discount")).toContain("save 10 per cent");
    expect(text("notes", "n-discount")).toContain("not agreed");
    expect(strings([doc("notes"), doc("figures")]).join("\n")).not.toMatch(/10 per cent|12 months and save/);
  });

  it("asks the learner to find each fault in its source", () => {
    expect(step("sums").pick!.right).toEqual(["f-week"]);
    expect(step("promise").pick!.right).toEqual(["n-nuts"]);
    expect(step("agreed").pick!.right).toEqual(["d-discount"]);
    for (const st of P.steps) if (st.pick) for (const k of st.pick.right) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
  });

  it("keeps everything that was right in the first deck, and fixes the three faults", () => {
    const rw = step("fix").follow!.reply;
    for (const k of ["d-offer", "d-menu", "d-next"]) expect(rw, k).toContain(text("reply", k));
    const joined = rw.join("\n");
    expect(joined).toContain(`${pounds(PRICE)} a head a day, delivered: ${pounds(WEEK)} a week.`);
    expect(joined).not.toContain(pounds(WRONG_WEEK));
    expect(joined).toContain("Our kitchen handles nuts, so we cannot promise nut-free food.");
    expect(joined).not.toMatch(/from a nut-free kitchen/);
    expect(joined).not.toMatch(/per cent|discount|12 months/);
    expect(rw).toHaveLength(doc("reply").lines!.filter((l) => !l.h).length - 1);
  });

  it("has one right answer per choice, and the learner reads it and sends it", () => {
    for (const st of P.steps) if (st.choose) expect(st.choose.options.filter((o) => o.right), st.id).toHaveLength(1);
    expect(step("fix").follow!.you).toBe(step("fix").choose!.options.find((o) => o.right)!.text);
    expect(step("send").title).toBe("The new deck looks right.");
    expect(step("send").choose!.options.find((o) => o.right)!.text).toMatch(/^Read every slide against your notes and the sheet, then send it yourself/);
  });

  it("names the manager who decides discounts, and says which account it is", () => {
    expect(P.scene).toContain("Your manager is Dee Lawson.");
    expect(text("notes", "n-discount")).toContain("Dee decides");
    expect(P.scene).toContain("{{tool}} is on your company's account, and your company allows its prices and menus in it.");
    const q = block.prove.find((p) => p.kind === "choose" && /personal AI app/.test(p.scenario ?? ""));
    expect(q && q.kind === "choose" && q.options[q.answer]).toBe("No: a personal account, never.");
  });

  it("gets the prove sum right, and explains its size", () => {
    const q = block.prove[0];
    if (q.kind !== "choose") throw new Error("choose");
    expect(40 * 6 * 5).toBe(1200);
    expect(q.scenario).toContain("40 staff at £6 a head for 5 days is £1,000 a week");
    expect(q.why).toContain("£1,200, not £1,000: £200 a week out");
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

  it("shows documents and slides lines for every tool, from the makers' own pages", () => {
    const facts = M.learn.find((L) => L.kind === "toolFacts");
    expect(facts && facts.kind === "toolFacts" && facts.topics).toEqual(["docs"]);
    expect(facts && facts.kind === "toolFacts" && facts.heading).toBe("Documents and slides in your tool.");
    for (const t of TOOLS) expect(factsFor(t, ["docs"]).length, t).toBeGreaterThanOrEqual(2);
    for (const f of factsFor("chatgpt", ["docs"])) if (/Word/.test(f.feature)) expect(f.detail).toContain("save a copy first");
  });

  it("says the tool can slip, not that it always does", () => {
    expect(all).toContain("It can also write numbers that look right without working them out, make promises sound stronger than you can keep, and add offers nobody agreed.");
    expect(all).toContain("it can add them to sound persuasive");
    expect(all).not.toMatch(/It also writes|it adds them|A deck makes claims|A deck fills gaps|\" becomes \"/);
  });

  it("keeps its plan note in line with its own tool screen", () => {
    const note = LIBRARY.find((m) => m.n === 204)!.needs!;
    expect(note).toBe("In ChatGPT, slides made inside the chat need a paid plan. The Word and PowerPoint add-ins are on every plan, with limits on free ones.");
    for (const f of factsFor("chatgpt", ["docs"])) expect(f.plan).toMatch(/^Every plan/);
    const word = factsFor("copilot", ["docs"]).find((f) => /Word/.test(f.feature))!;
    expect(word.detail).toContain("in a shared document it previews changes until you approve. \"Chat only\" stops it changing your document. Our advice: work on a copy.");
  });

  it("builds on the player: Learn, one practice, five Prove items", () => {
    const screens = buildScreens(M, practisesOf(block), 5, DEFAULT_FIRM);
    expect(screens.filter((s) => s.kind === "practise")).toHaveLength(1);
    expect(screens.filter((s) => s.kind === "prove")).toHaveLength(5);
    expect(LIBRARY.find((m) => m.n === 204)!.available).toBe(true);
  });

  it("keeps the house rules, its own company, and no library number", () => {
    expect(all.includes(String.fromCharCode(0x2014)), "no em-dash").toBe(false);
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(all).not.toContain(String.fromCharCode(92));
    expect(all).not.toMatch(/your firm|your boss|rubric|Core \d of/i);
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b204\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)/i);
    expect(all).not.toMatch(/stop most of the slips|costs you the deal/);
    expect(M.sim?.company).toBe(COMPANY);
    expect(P.title).toContain(CLIENT);
    for (const a of all.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []) expect(a).toMatch(/\.example$/);
  });
});
