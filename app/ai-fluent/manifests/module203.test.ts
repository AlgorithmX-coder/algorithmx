import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { factsFor } from "@/app/ai-fluent/toolFacts";
import { ANSWER_ROWS, DOUBLED, EXPORT_ROWS, FLUENT_MODULE_203, gbp, MISREAD, monthOf, NOVEMBER, sum, TEXT_ORDERS } from "./module203";

/* Module 203: what goes wrong in a sheet, control totals, asking for
 * working you can check, the per-tool spreadsheet block and the key card;
 * one sales answer with three planted faults (amounts stored as text, a
 * date read the wrong way round, an order counted twice). Every figure in
 * the files must agree, except where a fault is planted. */

const M = FLUENT_MODULE_203;
const block = M.tracks.general!;
const P = practisesOf(block)[0] as CheckRunPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const all = strings([M.learn, block, M.promise, M.title, M.practiseLine]).join("\n");
const doc = (id: string) => P.docs.find((d) => d.id === id)!;
const pence = (s: string) => Math.round(Number(s.replace(/[£",]/g, "")) * 100);
const step = (id: string) => P.steps.find((s) => s.id === id)!;

describe("AI Fluent 203, Spreadsheets you can trust", () => {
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

  it("is picked by task: the title names no job, and the promise is the spec's", () => {
    expect(M.title).toBe("Spreadsheets you can trust");
    expect(M.promise).toBe("Let AI do the sums and still know they are right.");
    expect(M.minutes).toBe(20);
    expect(M.title).not.toMatch(/accountant|bookkeeper|analyst|clerk|manager/i);
  });

  it("keeps button steps in the per-tool block, one or more lines for every tool", () => {
    const tf = M.learn.find((L) => L.kind === "toolFacts");
    expect(tf && tf.kind === "toolFacts" && tf.topics).toEqual(["sheets"]);
    for (const t of ["copilot", "chatgpt", "claude", "gemini"] as const) {
      const lines = factsFor(t, ["sheets"]);
      expect(lines.length, t).toBeGreaterThanOrEqual(2);
      /* where a plan, rollout or admin decides it, at least one line says so:
       * a hedge the maker's page supports, or a plan line naming who has it */
      expect(lines.some((f) => /you may not have this yet|may need to (allow|approve)/i.test(`${f.detail} ${f.plan}`) || !/^(Every|Not listed|Plan not stated)/.test(f.plan)), t).toBe(true);
    }
    /* the retired Excel function is never taught */
    expect(all).not.toMatch(/=COPILOT|App Skills|Agent Mode/);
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

  it("writes the export month first, and only the planted rows break it", () => {
    const rows = doc("export").table!.rows;
    expect(rows).toHaveLength(EXPORT_ROWS.length);
    /* every date is month first: no month over 12, and some days over 12 prove it */
    for (const r of rows) expect(monthOf(r.cells[1]), r.cells[0]).toBeLessThanOrEqual(12);
    expect(rows.some((r) => Number(r.cells[1].split("/")[1]) > 12)).toBe(true);
    /* text amounts are exactly the quoted ones, and exactly the £1,000-or-more ones */
    expect(rows.filter((r) => r.cells[3].startsWith('"')).map((r) => r.cells[0])).toEqual(TEXT_ORDERS);
    expect(EXPORT_ROWS.filter((r) => r.pence >= 100000).map((r) => r.order)).toEqual(TEXT_ORDERS);
    expect(TEXT_ORDERS).toHaveLength(3);
    /* one order listed twice, the same in every cell */
    const twice = rows.filter((r) => r.cells[0] === DOUBLED);
    expect(twice).toHaveLength(2);
    expect(twice[0].cells).toEqual(twice[1].cells);
    expect(new Set(rows.map((r) => r.cells[0])).size).toBe(rows.length - 1);
    /* the export's own amounts read back to the rows */
    rows.forEach((r, i) => expect(pence(r.cells[3]), r.cells[0]).toBe(EXPORT_ROWS[i].pence));
  });

  it("matches the control total to November's orders, each once", () => {
    const control = doc("control").table!.rows;
    expect(control.find((r) => r.key === "c-orders")!.cells[1]).toBe(String(NOVEMBER.length));
    expect(control.find((r) => r.key === "c-net")!.cells[1]).toBe(gbp(sum(NOVEMBER)));
    expect(NOVEMBER).toHaveLength(20);
    expect(gbp(sum(NOVEMBER))).toBe("£9,120.10");
    expect(NOVEMBER.every((r) => monthOf(r.date) === 11)).toBe(true);
    expect(new Set(NOVEMBER.map((r) => r.order)).size).toBe(NOVEMBER.length);
  });

  it("plants exactly three faults in the answer, and its own figures add up", () => {
    const answer = doc("reply");
    const table = answer.table!.rows;
    const orders = table.map((r) => r.cells[0]);
    /* the answer's rows are November, less the text amounts, with the double twice and the October order */
    const expected = NOVEMBER.filter((r) => !TEXT_ORDERS.includes(r.order)).map((r) => r.order);
    expect([...orders].sort()).toEqual([...expected, DOUBLED, MISREAD].sort());
    for (const o of TEXT_ORDERS) expect(orders).not.toContain(o);
    expect(orders.filter((o) => o === DOUBLED)).toHaveLength(2);
    /* the misread date: 10/11/2026 is 11 October, shown as 10 Nov */
    expect(EXPORT_ROWS.find((r) => r.order === MISREAD)!.date).toBe("10/11/2026");
    expect(table.find((r) => r.cells[0] === MISREAD)!.cells[1]).toBe("10 Nov");
    /* every other date in the answer is the export's date, read month first */
    for (const r of table.filter((x) => x.cells[0] !== MISREAD)) {
      const src = EXPORT_ROWS.find((x) => x.order === r.cells[0])!;
      expect(r.cells[1], r.cells[0]).toBe(`${Number(src.date.split("/")[1])} Nov`);
      expect(pence(r.cells[3]), r.cells[0]).toBe(src.pence);
    }
    /* its count and total are its own table's */
    const tableTotal = table.reduce((a, r) => a + pence(r.cells[3]), 0);
    expect(tableTotal).toBe(sum(ANSWER_ROWS));
    expect(answer.lines!.find((l) => l.key === "count")!.text).toBe(`${table.length} orders in November, ${gbp(tableTotal)} net.`);
    const split = (c: string) => {
      const rows = table.filter((r) => r.cells[2] === c);
      return `${c}: ${rows.length} orders, ${gbp(rows.reduce((a, r) => a + pence(r.cells[3]), 0))}`;
    };
    expect(answer.lines!.find((l) => l.key === "split")!.text).toBe(`${split("Web")}. ${split("Trade")}.`);
    /* one out on the count, thousands out on the money */
    expect(NOVEMBER.length - table.length).toBe(1);
    const gap = sum(NOVEMBER) - tableTotal;
    const text = sum(EXPORT_ROWS.filter((r) => r.text));
    const extra = EXPORT_ROWS.find((r) => r.order === DOUBLED)!.pence + EXPORT_ROWS.find((r) => r.order === MISREAD)!.pence;
    expect(gap).toBe(text - extra);
    expect(gap).toBeGreaterThan(300000);
  });

  it("points every check at something that is really in its file", () => {
    for (const st of P.steps) if (st.pick) for (const k of st.pick.right) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
    expect(step("tie").pick!.right).toEqual(TEXT_ORDERS.map((o) => `x-${o}`));
    expect(step("date").pick!.right).toEqual([`a-${MISREAD}`]);
    expect(step("double").pick!.right).toEqual([`a-${DOUBLED}`, `a-${DOUBLED}-2`]);
    expect(step("tie").title).toContain(gbp(sum(ANSWER_ROWS)));
    expect(step("tie").title).toContain(gbp(sum(NOVEMBER)));
    expect(step("tie").why).toContain(gbp(sum(EXPORT_ROWS.filter((r) => r.text))));
  });

  it("starts again in a way that ties, and the reply's figures are the control's", () => {
    const ask = step("ask");
    expect(ask.choose!.options.filter((o) => o.right)).toHaveLength(1);
    expect(ask.follow!.you).toBe(ask.choose!.options.find((o) => o.right)!.text);
    const reply = ask.follow!.reply.join("\n");
    expect(reply).toContain(`${EXPORT_ROWS.length} rows`);
    expect(reply).toContain(`${NOVEMBER.length} orders, ${gbp(sum(NOVEMBER))} net`);
    const web = NOVEMBER.filter((r) => r.channel === "Web");
    const trade = NOVEMBER.filter((r) => r.channel === "Trade");
    expect(reply).toContain(`Web: ${web.length} orders, ${gbp(sum(web))}`);
    expect(reply).toContain(`Trade: ${trade.length} orders, ${gbp(sum(trade))}`);
    expect(sum(web) + sum(trade)).toBe(sum(NOVEMBER));
    for (const o of [...TEXT_ORDERS, DOUBLED, MISREAD]) expect(reply).toContain(o);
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
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b203\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)/i);
    expect(M.sim?.company).toBe("Brackenfold Garden Supply");
    for (const a of all.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []) expect(a).toMatch(/\.example$/);
  });
});
