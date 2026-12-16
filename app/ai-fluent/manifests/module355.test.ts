import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { LIBRARY } from "@/app/ai-fluent/library/catalogue";
import { AI_COUNT, AI_TOTAL, BIGGEST, CONTACTS, COUNT, DOUBLED, FLUENT_MODULE_355, LAST_DAY, LAST_WEEK, ORDERS, TOTAL, WEEKS } from "./module355";

/* Module 355: March orders worked out again from the rows the learner
 * sees, both the answer's way (a join that double-counts, a filter that
 * stops a day short) and the question's way. */

const M = FLUENT_MODULE_355;
const block = M.tracks.general!;
const P = practisesOf(block)[0] as CheckRunPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const all = strings([M.learn, block, M.promise, M.title, M.practiseLine]).join("\n");
const doc = (id: string) => P.docs.find((d) => d.id === id)!;
const step = (id: string) => P.steps.find((s) => s.id === id)!;
const line = (k: string) => doc("reply").lines!.find((l) => l.key === k)!.text;
const money = (s: string) => Number(s.replace(/[£,]/g, ""));

/* The rows exactly as shown on screen. */
const shownOrders = () => doc("orders").table!.rows.map((r) => ({ id: r.cells[0], day: r.cells[1], customer: r.cells[2], value: money(r.cells[3]) }));
const shownContacts = () => doc("contacts").table!.rows.map((r) => ({ ref: r.cells[0], customer: r.cells[1] }));

describe("AI Fluent 355, Ask your data a question", () => {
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

  it("ties the answer's wrong total to the rows on screen: a double-counting join and a filter a day short", () => {
    const orders = shownOrders();
    const contacts = shownContacts();
    expect(orders.map((o) => o.id)).toEqual(ORDERS.map((o) => o.id));
    /* the answer's way, from the shown rows */
    const isoOf = (id: string) => ORDERS.find((o) => o.id === id)!.date;
    const kept = orders.filter((o) => isoOf(o.id) >= "2026-03-01" && isoOf(o.id) < "2026-03-31");
    const joined = kept.flatMap((o) => contacts.filter((c) => c.customer === o.customer).map(() => o));
    expect(joined.length).toBe(AI_COUNT);
    expect(joined.reduce((n, o) => n + o.value, 0)).toBe(AI_TOTAL);
    expect(line("result")).toBe(`March: ${AI_COUNT} orders, worth £${AI_TOTAL.toLocaleString("en-GB")}.`);
    /* the question's way, from the shown rows */
    const march = orders.filter((o) => / Mar$/.test(o.day));
    expect(march.length).toBe(COUNT);
    expect(march.reduce((n, o) => n + o.value, 0)).toBe(TOTAL);
    expect(AI_TOTAL).not.toBe(TOTAL);
    /* the two faults explain the whole difference */
    const twice = march.filter((o) => o.customer === DOUBLED && o.id !== LAST_DAY).reduce((n, o) => n + o.value, 0);
    const lastDay = orders.find((o) => o.id === LAST_DAY)!;
    expect(AI_TOTAL - TOTAL).toBe(twice - lastDay.value);
    expect(lastDay.day).toBe("31 Mar");
    expect(contacts.filter((c) => c.customer === DOUBLED)).toHaveLength(2);
    expect(new Set(contacts.map((c) => c.customer)).size).toBe(CONTACTS.length - 1);
    expect(line("method")).toMatch(/before 31 March/);
    expect(step("dup").pick!.right).toEqual(contacts.filter((c) => c.customer === DOUBLED).map((c) => c.ref));
    expect(step("date").pick!.right).toEqual([LAST_DAY]);
  });

  it("claims a weekly rise the March rows do not show", () => {
    const orders = shownOrders().filter((o) => / Mar$/.test(o.day));
    const weeks = [0, 1, 2, 3, 4].map((w) => orders.filter((o) => Math.floor((parseInt(o.day) - 1) / 7) === w).reduce((n, o) => n + o.value, 0));
    expect(weeks).toEqual(WEEKS);
    expect(weeks.some((v, i) => i > 0 && v <= weeks[i - 1])).toBe(true);
    expect(line("trend")).toMatch(/grew every week/);
    expect(step("trend").pick!.right).toEqual(["trend"]);
    for (const st of P.steps) if (st.pick) for (const k of [...st.pick.right, ...Object.keys(st.pick.wrong ?? {})]) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
    for (const st of P.steps) if (st.choose) expect(st.choose.options.filter((o) => o.right), st.id).toHaveLength(1);
  });

  it("keeps everything right in the corrected answer, and every figure ties to the rows", () => {
    const redo = step("redo");
    expect(redo.follow!.you).toBe(redo.choose!.options.find((o) => o.right)!.text);
    const fixed = redo.follow!.reply.join("\n");
    /* right first time: the biggest order */
    expect(fixed).toContain(line("biggest"));
    expect(BIGGEST.value).toBe(Math.max(...shownOrders().filter((o) => / Mar$/.test(o.day)).map((o) => o.value)));
    expect(fixed).toContain(`March: ${COUNT} orders, worth £${TOTAL.toLocaleString("en-GB")}.`);
    for (const o of shownOrders().filter((x) => / Mar$/.test(x.day))) expect(fixed, o.id).toContain(o.id);
    expect(fixed).not.toContain("O-101");
    expect(fixed).not.toContain("O-113");
    expect(fixed).toContain(WEEKS.map((w) => `£${w.toLocaleString("en-GB")}`).join(", "));
    expect(fixed).not.toMatch(/grew every week/);
  });

  it("explains query, join and filter in plain words, and says the last week is short", () => {
    const working = M.learn.find((L) => L.kind === "cards" && L.heading === "Ask for the working, not just the number.");
    if (!working || working.kind !== "cards") throw new Error("working screen");
    expect(working.lead).toBe("A query is the instruction that picks rows and adds them up. A join matches two lists. A filter keeps only some rows. Ask to see all three.");
    /* the fifth week has three days, worked out from the rows */
    const days = shownOrders().filter((o) => / Mar$/.test(o.day)).map((o) => parseInt(o.day)).filter((d) => d >= 29);
    expect(Math.max(...days)).toBe(31);
    expect(31 - 29 + 1).toBe(3);
    expect(step("trend").why).toContain(LAST_WEEK);
    expect(step("redo").follow!.reply.join(" ")).toMatch(/The last one is only three days, 29 to 31 March\./);
    const proveIt = M.learn.find((L) => L.kind === "cards" && L.eyebrow === "Learn · prove it");
    if (!proveIt || proveIt.kind !== "cards") throw new Error("prove it screen");
    expect(proveIt.lead).toBe("They take minutes, and they catch slips like these.");
  });

  it("paraphrases the AQuA Book in its own terms, marked apart from our reading", () => {
    const cards = M.learn.flatMap((L) => (L.kind === "cards" ? L.cards ?? [] : []));
    const aqua = cards.find((c) => c.sources?.some((s) => /aqua-book/.test(s.href)))!;
    expect(aqua.tag).toBe("Government guidance");
    const ours = cards.find((c) => c.title === "A number for a meeting")!;
    expect(ours.tag).toBe("Our reading");
    expect(ours.sources).toBeUndefined();
    expect(aqua.body).toBe("The AQuA Book is government guidance on quality analysis, for all analysts, analytical managers and commissioners. It says checks should fit the risk of how the analysis will be used, and the person approving it scrutinises the work.");
    expect(all).not.toMatch(/written for analysis in government|For government analysis/);
    expect(aqua.sources).toEqual([{ label: "The AQuA Book, published 30 July 2025", href: "https://www.gov.uk/guidance/the-aqua-book" }]);
    /* paraphrased, never quoted */
    expect(aqua.body).not.toMatch(/"/);
    expect(all).not.toMatch(/meets it specified/);
    expect(P.scene).toMatch(/is on your company's account, and your company allows sales data in it with customers shown by number, not name/);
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
    expect(LIBRARY.find((m) => m.n === 355)!.available).toBe(true);
  });

  it("keeps the house rules, its own company, and no library number", () => {
    expect(all.includes(String.fromCharCode(0x2014)), "no em-dash").toBe(false);
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(all).not.toContain(String.fromCharCode(92));
    expect(all).not.toMatch(/your firm|rubric|Core \d of/i);
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b355\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)/i);
    expect(M.sim?.company).toBe("Pellbrook Garden Supplies");
    /* the dated line under each tool fact does the dating, not the heading */
    expect(all).not.toMatch(/this month/i);
    for (const a of all.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []) expect(a).toMatch(/\.example$/);
  });
});
