import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { factsFor } from "@/app/ai-fluent/toolFacts";
import { AI_B, AI_C, COMPARISON, exVat, FLUENT_MODULE_314, HOURS, pounds, PROMPT, QUOTES, TRUE_A, TRUE_B, TRUE_C, WEEKS } from "./module314";

/* Module 314: the rules (PPN 017), equal terms, keeping a tender clean, the
 * per-tool block on spreadsheets and the key card; one comparison of three
 * quotes with three planted faults (VAT left in, a 48-week year, a quote
 * read as including what it leaves out) and a recommendation to award. The
 * right next step never awards and never asks the tool to score. */

const M = FLUENT_MODULE_314;
const block = M.tracks.general!;
const P = practisesOf(block)[0] as CheckRunPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const all = strings([M.learn, block, M.promise, M.title, M.practiseLine, M.quickRef]).join("\n");
const doc = (id: string) => P.docs.find((d) => d.id === id)!;
const step = (id: string) => P.steps.find((s) => s.id === id)!;
const line = (id: string, key: string) => (doc(id).lines ?? []).find((l) => l.key === key)!;
const row = (key: string) => COMPARISON.rows.find((r) => r.key === key)!;
const PPN = "https://www.gov.uk/government/publications/ppn-017-improving-transparency-of-ai-use-in-procurement/ppn-017-improving-transparency-of-ai-use-in-procurement-html";

describe("AI Fluent 314, Fair quotes, clean tenders", () => {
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

  it("is picked by task: the title names no job", () => {
    expect(M.title).toBe("Fair quotes, clean tenders");
    expect(M.minutes).toBe(25);
    expect(M.title).not.toMatch(/buyer|procurement officer|manager/i);
  });

  it("cites PPN 017 only as far as it says, with a link on each rule", () => {
    const rules = M.learn[1];
    if (rules.kind !== "cards") throw new Error("rules");
    const text = strings(rules).join("\n");
    expect(text).toMatch(/suppliers' use of AI is not prohibited/);
    /* not scored: the example questions only, and the tender documents say what is scored */
    expect(text).toMatch(/example questions on how a supplier used AI are for information only: they should not be scored or taken into account when assessing a tender/);
    expect(text).toMatch(/Whether any question is scored should be set out in the tender notice or tender documents/);
    expect(text).toMatch(/statements, facts or references that look plausible but are false/);
    /* support, not reliance: a general point in the note, not about scoring bids */
    expect(text).toMatch(/As a general point, not only about bids, the note says decisions should be made with the support of AI systems, not a reliance on them/);
    /* who it is for, and what kind of document: a policy note, not law, never a rule; the note never calls itself guidance */
    expect(rules.eyebrow).toBe("Learn · the policy note");
    expect(rules.lead).toMatch(/Cabinet Office policy note .* for central government departments, their executive agencies and non-departmental public bodies\./);
    expect(rules.lead).toMatch(/It is not law, and other public bodies may choose to apply it/);
    expect(all).not.toMatch(/guidance/i);
    expect(all).not.toMatch(/\brules?\b/i);
    expect(rules.cards!.flatMap((c) => (c.sources ?? []).map((s) => s.href))).toEqual([PPN, PPN, PPN]);
  });

  it("keeps button steps in the per-tool block, with a line for every tool", () => {
    const tf = M.learn.find((L) => L.kind === "toolFacts");
    expect(tf && tf.kind === "toolFacts" && tf.topics).toEqual(["sheets"]);
    for (const t of ["copilot", "chatgpt", "claude", "gemini"] as const) expect(factsFor(t, ["sheets"]).length, t).toBeGreaterThanOrEqual(1);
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

  it("follows the account rule: the company approved the tool for supplier quotes", () => {
    expect(P.scene).toContain("Your company has approved {{tool}} for supplier quotes");
    expect(all).toMatch(/Never a personal account, even a paid one/);
    expect(M.quickRef).toMatch(/only in the tool your company approved/);
    /* no bank details anywhere in the practice */
    expect(strings(P).join("\n")).not.toMatch(/sort code|account number|\b\d{2}-\d{2}-\d{2}\b/i);
  });

  it("gets the true totals right, and the planted ones wrong by the stated amounts", () => {
    expect(TRUE_A).toBe(23400);
    expect(exVat(QUOTES.b.weeklyIncVat)).toBe(350);
    expect(TRUE_B).toBe(18200);
    expect(TRUE_C).toBe(21450);
    expect(AI_B).toBe(21840);
    expect(AI_B - TRUE_B).toBe(3640);
    expect(AI_C).toBe(19800);
    expect(TRUE_C - AI_C).toBe(QUOTES.c.hourlyExVat * HOURS * 4);
    expect(TRUE_C - TRUE_B).toBe(3250);
    expect(WEEKS).toBe(52);
    /* the faults flip the order: the tool ranks Ferncastle first, it is Tillbrook */
    expect(AI_C).toBeLessThan(AI_B);
    expect(TRUE_B).toBeLessThan(TRUE_C);
    expect(COMPARISON.rank.indexOf(QUOTES.c.name)).toBeLessThan(COMPARISON.rank.indexOf(QUOTES.b.name));
    expect(COMPARISON.award).toContain(QUOTES.c.name);
  });

  it("agrees across the files: every price in the comparison is the one quoted", () => {
    expect(row("c-a").cells[3]).toBe(pounds(TRUE_A));
    expect(row("c-b").cells[3]).toBe(pounds(AI_B));
    expect(row("c-c").cells[3]).toBe(pounds(AI_C));
    expect(row("c-b").cells[1]).toMatch(/inc VAT/);
    expect(line("quotes", "q-a-price").text).toContain(pounds(QUOTES.a.monthlyExVat));
    expect(line("quotes", "q-b-price").text).toMatch(new RegExp(`${pounds(QUOTES.b.weeklyIncVat)} a week including VAT`));
    expect(line("quotes", "q-c-price").text).toContain(`${pounds(QUOTES.c.hourlyExVat)} an hour plus VAT, ${HOURS} hours`);
    expect(line("req", "r-hours").text).toContain(`${HOURS} hours a week`);
    expect(line("req", "r-basis").text).toMatch(/12 months, ex VAT/);
    expect(PROMPT).toMatch(/12 months, ex VAT/);
    /* consumables: the requirement asks, two include, Tillbrook does not */
    expect(line("req", "r-cons").text).toMatch(/supplies all consumables/);
    expect(line("quotes", "q-a-cons").text).toMatch(/included/i);
    expect(line("quotes", "q-c-cons").text).toMatch(/included/i);
    expect(line("quotes", "q-b-cons").text).toMatch(/not included/);
    expect(COMPARISON.cons).toMatch(/All three quotes include/);
    /* contract length: every quote matches the requirement, so scope is the only gap */
    expect(line("req", "r-term").text).toMatch(/Twelve-month contract/);
    for (const k of ["q-a-cons", "q-b-cons", "q-c-cons"]) expect(line("quotes", k).text, k).toMatch(/Twelve-month contract/);
  });

  it("asks the scoring question only where the answer is certain: PPN 017's own example question", () => {
    const q = block.prove.find((p) => p.kind === "choose" && p.stem === "How does that change its score?");
    if (!q || q.kind !== "choose") throw new Error("score item");
    expect(q.scenario).toMatch(/used its example AI question, for information only/);
    expect(q.options[q.answer]).toMatch(/not scored/);
    expect(q.why).toMatch(/example AI questions are for information only/);
  });

  it("asks for each fault where it can be seen, and explains its size", () => {
    for (const st of P.steps) if (st.pick) for (const k of st.pick.right) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
    for (const st of P.steps) if (st.pick) expect(st.view, st.id).toBe(st.pick.doc);
    expect(step("vat").pick!.right).toEqual(["c-b"]);
    for (const n of [TRUE_B, AI_B, AI_B - TRUE_B, 350]) expect(step("vat").why, String(n)).toContain(pounds(n));
    expect(step("weeks").pick!.right).toEqual(["c-c"]);
    for (const n of [TRUE_C, AI_C, TRUE_C - AI_C]) expect(step("weeks").why, String(n)).toContain(pounds(n));
    expect(step("weeks").why).toMatch(/48 weeks/);
    expect(step("scope").pick!.right).toEqual(["q-b-cons"]);
  });

  it("never awards and never hands the scoring to the tool", () => {
    const next = step("next");
    const right = next.choose!.options.filter((o) => o.right);
    expect(right).toHaveLength(1);
    expect(right[0].text).toMatch(/ask Tillbrook to price the consumables/);
    expect(right[0].text).toMatch(/panel/);
    expect(right[0].text).not.toMatch(/award/i);
    expect(right[0].why).toContain(pounds(TRUE_C - TRUE_B));
    expect(next.follow).toBeUndefined();
    expect(line("req", "r-panel").text).toMatch(/panel scores.*approves the award/);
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
    expect(longest).toBeLessThan(3);
    expect(answers.size).toBeGreaterThan(1);
    expect(M.passMark).toBe(4);
    /* the VAT item uses the same sums as the practice */
    const vat = block.prove[0];
    if (vat.kind !== "choose") throw new Error("vat");
    expect(vat.options[vat.answer]).toContain(pounds(TRUE_B));
    expect(vat.why).toContain(pounds(AI_B - TRUE_B));
  });

  it("checks a bid's claim with the client named, never only with the supplier", () => {
    const item = block.prove.find((p) => p.kind === "choose" && /hospital trust as a past client/.test(p.scenario ?? ""));
    if (!item || item.kind !== "choose") throw new Error("choose");
    expect(item.options[item.answer]).toBe("Check it with the client named.");
    expect(item.options.join(" ")).not.toMatch(/client or supplier/);
    expect(item.why).toMatch(/not the supplier who made the claim/);
    expect(JSON.stringify(M)).not.toMatch(/the register or the supplier/);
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
    expect(all).not.toMatch(/your firm|\bfirm\b|rubric|Marlow Fenwick|Core \d of/i);
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b314\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)/i);
    expect(M.sim?.company).toBe("Wendlemoor Print");
    for (const a of all.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []) expect(a).toMatch(/\.example$/);
  });
});
