import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { factsFor } from "@/app/ai-fluent/toolFacts";
import { ANSWER_LINES, BOTTLER_RISE_PCT, CONTRACT, SHOWS_TRAVEL, VACANT_POST, CONTRACT_MONTHS, direction, FLUENT_MODULE_304, gbp, LINES, NO_NOTE, NOTES, SALES_LEDGER, THIS_MONTH, TO_DEFER, varianceOf } from "./module304";

/* Module 304: what the record says (ICAEW, PCRT), how commentary goes
 * wrong, a source for every reason, the per-tool finance and spreadsheet
 * blocks and the key card; one commentary with three planted faults (an
 * invented reason, a variance the wrong way round, a year's contract
 * posted to one month). Every figure must agree across the files, except
 * where a fault is planted. */

const M = FLUENT_MODULE_304;
const block = M.tracks.general!;
const P = practisesOf(block)[0] as CheckRunPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const all = strings([M.learn, block, M.promise, M.title, M.practiseLine]).join("\n");
const doc = (id: string) => P.docs.find((d) => d.id === id)!;
const pounds = (s: string) => Number(s.replace(/[^0-9]/g, "")) * (s.trim().startsWith("-") ? -1 : 1);
const step = (id: string) => P.steps.find((s) => s.id === id)!;
const said = (key: string) => ANSWER_LINES.find((l) => l.key === key)!.text;

describe("AI Fluent 304, Month end: the why behind the number", () => {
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
    expect(M.title).toBe("Month end: the why behind the number");
    expect(M.promise).toBe("Draft commentary where every reason has a source.");
    expect(M.minutes).toBe(25);
    expect(M.title).not.toMatch(/accountant|analyst|controller|manager/i);
  });

  it("cites the record only as far as the sources say, with a link on each", () => {
    const rec = M.learn[1];
    if (rec.kind !== "cards") throw new Error("record");
    const text = strings(rec).join("\n");
    expect(text).toMatch(/income received in advance had been entered as accrued income/);
    /* fact check 16 December: the fix went in that night; the accountants checked it the next day */
    expect(text).toMatch(/The owner imported the fix that night; his external accountants checked it the next day and confirmed it was right\./);
    expect(text).not.toMatch(/before relying on it/);
    /* the PCRT guidance is for tax work */
    expect(text).toMatch(/Guidance from the professional bodies on tax work, January 2026/);
    expect(text).toMatch(/less experienced junior colleague/);
    expect(text).toMatch(/You remain accountable/);
    const hrefs = rec.cards!.flatMap((c) => (c.sources ?? []).map((s) => s.href));
    expect(hrefs).toEqual([
      "https://www.icaew.com/insights/viewpoints-on-the-news/2026/jul-2026/how-to-use-copilot-to-detect-balance-sheet-errors",
      "https://www.icaew.com/technical/tax/working-in-tax/pcrt/topical-guidance-application-of-pcrt-to-ethical-use-of-artificial-intelligence-tools",
    ]);
  });

  it("keeps button steps in the per-tool blocks, with a line for every tool", () => {
    const tf = M.learn.find((L) => L.kind === "toolFacts");
    expect(tf && tf.kind === "toolFacts" && tf.topics).toEqual(["finance", "sheets"]);
    for (const t of ["copilot", "chatgpt", "claude", "gemini"] as const) expect(factsFor(t, ["finance", "sheets"]).length, t).toBeGreaterThanOrEqual(2);
    for (const f of factsFor("claude", ["finance"])) expect(f.detail).toMatch(/review/);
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

  it("agrees across the budget report, the answer's table and the trial balance", () => {
    const budget = doc("budget").table!.rows;
    const table = doc("reply").table!.rows;
    LINES.forEach((l, i) => {
      expect(budget[i].cells).toEqual([l.name, gbp(l.budget), gbp(l.actual)]);
      expect(table[i].cells.slice(0, 3)).toEqual(budget[i].cells);
      expect(pounds(table[i].cells[3])).toBe(l.actual - l.budget);
    });
    /* the sales ledger adds up to the actual sales, and the total line says so */
    const tb = doc("tb").table!.rows;
    const sales = SALES_LEDGER.reduce((a, l) => a + l.amount, 0);
    expect(sales).toBe(LINES.find((l) => l.id === "sales")!.actual);
    expect(pounds(tb.find((r) => r.key === "tb-sales-total")!.cells[1])).toBe(sales);
    /* without the contract, sales meet the budget exactly */
    expect(sales - CONTRACT.amount).toBe(LINES.find((l) => l.id === "sales")!.budget);
    expect(THIS_MONTH * CONTRACT_MONTHS).toBe(CONTRACT.amount);
    expect(THIS_MONTH + TO_DEFER).toBe(CONTRACT.amount);
  });

  it("gets two lines right and plants three faults, each one checkable in its file", () => {
    const L = (id: string) => LINES.find((l) => l.id === id)!;
    /* right: the figure and the direction match the report, and the reason has a note */
    for (const id of ["cos", "staff"]) {
      expect(said(id)).toContain(`${gbp(Math.abs(varianceOf(L(id))))} ${direction(L(id))}`);
      expect(NOTES.some((n) => n.about === id)).toBe(true);
    }
    /* fault: travel said the wrong way round */
    expect(varianceOf(L("travel"))).toBeLessThan(0);
    expect(said("travel")).toContain("over budget");
    expect(said("travel")).toContain(gbp(Math.abs(varianceOf(L("travel")))));
    /* fault: marketing has a reason, but no note came in */
    expect(NO_NOTE).toEqual(["mkt"]);
    expect(said("mkt")).toMatch(/: .+/);
    expect(doc("notes").lines!.find((l) => l.key === "n-missing")!.text).toBe("Not received: Marketing.");
    /* fault: sales put down to trading, but it is the contract */
    expect(said("sales")).toContain(`${gbp(varianceOf(L("sales")))} ahead of budget`);
    expect(said("sales")).toMatch(/strong/);
    expect(varianceOf(L("sales"))).toBe(CONTRACT.amount);
    expect(step("trace").why).toContain(`${gbp(varianceOf(L("sales")) - TO_DEFER)} ahead`);
    /* every pick is in its file */
    for (const st of P.steps) if (st.pick) for (const k of st.pick.right) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
    expect(step("direction").pick!.right).toEqual(["travel"]);
    expect(step("source").pick!.right).toEqual(["mkt"]);
    expect(step("trace").pick!.right).toEqual(["tb-contract"]);
  });

  it("explains the size of every variance it marks as right, not only its direction", () => {
    const L = (id: string) => LINES.find((l) => l.id === id)!;
    /* the bottler makes and packs everything, so its rise is on all of cost of sales */
    expect(Math.round((L("cos").budget * BOTTLER_RISE_PCT) / 100)).toBe(varianceOf(L("cos")));
    expect(NOTES.find((n) => n.about === "cos")!.text).toMatch(/makes and packs everything/);
    /* one post empty for the whole month */
    expect(-varianceOf(L("staff"))).toBe(VACANT_POST);
    expect(NOTES.find((n) => n.about === "staff")!.text).toContain(gbp(VACANT_POST));
    /* the cancelled shows account for the whole travel saving */
    expect(-varianceOf(L("travel"))).toBe(SHOWS_TRAVEL);
    expect(NOTES.find((n) => n.about === "travel")!.text).toContain(gbp(SHOWS_TRAVEL));
    /* and the contract accounts for the whole of sales ahead */
    expect(varianceOf(L("sales"))).toBe(CONTRACT.amount);
  });

  it("rewrites with a source for every reason, and the reply's figures are right", () => {
    const ask = step("ask");
    expect(ask.choose!.options.filter((o) => o.right)).toHaveLength(1);
    expect(ask.follow!.you).toBe(ask.choose!.options.find((o) => o.right)!.text);
    const reply = ask.follow!.reply;
    expect(reply).toHaveLength(LINES.length);
    expect(reply.filter((r) => /Source:/.test(r))).toHaveLength(LINES.length - NO_NOTE.length);
    expect(reply.find((r) => r.startsWith("Marketing"))).toMatch(/No source/);
    expect(reply.find((r) => r.startsWith("Travel"))).toContain("under budget");
    expect(reply[0]).toContain(gbp(TO_DEFER));
    expect(reply[0]).toContain(`${gbp(THIS_MONTH)} ahead`);
  });

  it("defers a support contract, never a licence, which FRS 102 can treat as earned at once (fact check 16 December)", () => {
    const q = block.prove.find((x) => x.kind === "choose" && /invoiced up front/.test(x.scenario ?? ""));
    if (!q || q.kind !== "choose") throw new Error("deferred");
    expect(q.scenario).toContain("three-year support contract, £36,000");
    expect(strings(block.prove).join("\n")).not.toMatch(/licence/i);
    expect(q.why).toContain("Support for three years, booked in one month.");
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

  it("keeps the house rules, its own company, no personal data, and no library number", () => {
    expect(all.includes(String.fromCharCode(0x2014)), "no em-dash").toBe(false);
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(all).not.toContain(String.fromCharCode(92));
    expect(all).not.toMatch(/your firm|rubric|Marlow Fenwick|Core \d of/i);
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b304\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)/i);
    expect(M.sim?.company).toBe("Fallowmere Drinks");
    /* the account rule: nothing personal, no bank details, no one's pay */
    expect(all).not.toMatch(/sort code|account number|salary of|National Insurance number/i);
    for (const a of all.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []) expect(a).toMatch(/\.example$/);
  });

  it("says, on the ICAEW source, that ICAEW was working with Microsoft", () => {
    const srcs = M.learn.flatMap((L) => (L.kind === "cards" ? L.cards!.flatMap((c) => c.sources ?? []) : []));
    const icaew = srcs.filter((x) => x.href.includes("how-to-use-copilot"));
    expect(icaew).toHaveLength(1);
    expect(icaew[0].label).toMatch(/working with Microsoft/);
  });
});
