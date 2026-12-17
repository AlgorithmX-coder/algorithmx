import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { factsFor } from "@/app/ai-fluent/toolFacts";
import { CAP_MONTHS, CONTRACT_LINES, CORRECTED_LINES, CUSTOMER, FIX_ASK, FLUENT_MODULE_308, NOTICE, PLAYBOOK_LINES, PLAYBOOK_NOTICE, PROMPT, REVIEW_LINES, SUPPLIER, TERM_MONTHS, WRONG_NOTICE } from "./module308";

/* Module 308: what the SRA's warning notice says (guidance for those it
 * regulates), the playbook and the law under it, four checks, the per-tool
 * block on helpers and the key card; one review of a supplier's terms with
 * three planted faults (a notice period wrong, a data exclusion missed, a
 * clause that does not exist). */

const M = FLUENT_MODULE_308;
const block = M.tracks.general!;
const P = practisesOf(block)[0] as CheckRunPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const all = strings([M.learn, block, M.title, M.practiseLine, M.quickRef]).join("\n");
const doc = (id: string) => P.docs.find((d) => d.id === id)!;
const step = (id: string) => P.steps.find((s) => s.id === id)!;
const review = (key: string) => REVIEW_LINES.find((l) => l.key === key)!;
const clause = (key: string) => CONTRACT_LINES.find((l) => l.key === key)!;
const book = (key: string) => PLAYBOOK_LINES.find((l) => l.key === key)!;
const cards = M.learn.flatMap((L) => (L.kind === "cards" ? (L.cards ?? []) : []));
const card = (t: string) => cards.find((c) => c.title === t)!;
const SRA = "https://www.sra.org.uk/solicitors/guidance/misuse-ai/";
const UCTA = "https://www.legislation.gov.uk/ukpga/1977/50/section/2";
const UCTA_SCH1 = "https://www.legislation.gov.uk/ukpga/1977/50/schedule/1";
const UCTA_S16 = "https://www.legislation.gov.uk/ukpga/1977/50/section/16";
const num = (s: string) => s.match(/^\d+\.\d/)?.[0];

describe("AI Fluent 308, Contract review with a playbook", () => {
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

  it("matches the catalogue: title, minutes and promise", () => {
    expect(M.title).toBe("Contract review with a playbook");
    expect(M.minutes).toBe(25);
    expect(M.promise).toBe("Find what matters in a contract against your own rules.");
  });

  it("says who the warning notice is for and what kind of document it is, and calls no guidance a rule", () => {
    const sra = M.learn[1];
    if (sra.kind !== "cards") throw new Error("cards");
    expect(sra.lead).toMatch(/warning notice on the misuse of AI, published 17 August 2026, is guidance for those it regulates on duties they already have/);
    expect(sra.cards!.map((c) => (c.sources ?? []).map((s) => s.href))).toEqual([[SRA], [SRA]]);
    /* only these two cards and the law card carry an official link; the rest is our own teaching */
    expect(cards.filter((c) => (c.sources ?? []).length > 0).map((c) => c.title)).toEqual(["Convincing, with no basis", "Still your work", "The law sits underneath"]);
    expect(card("The law sits underneath").sources!.map((s) => s.href)).toEqual([UCTA, UCTA_SCH1, UCTA_S16]);
    // The Act has exceptions and Scotland has its own section: say both.
    expect(card("The law sits underneath").body).toMatch(/A few kinds of contract are left out, such as insurance and land\. Scotland has its own section\./);
    /* only the catalogue's promise says "rules", meaning the company's own positions */
    expect(all).not.toMatch(/\brules?\b/i);
  });

  it("puts the SRA's words and the Act's as they wrote them, and keeps the Act to business contracts", () => {
    expect(card("Convincing, with no basis").body).toContain("AI tools can produce 'hallucinations', generating fictitious cases, references or seemingly factual assertions that may appear convincing despite having no basis in fact.");
    expect(card("Still your work").body).toContain("The use of AI does not diminish or transfer your professional responsibilities");
    expect(card("Still your work").body).toContain("You remain accountable for all work and advice delivered to clients, whether or not AI has been used in its preparation.");
    const law = card("The law sits underneath");
    expect(law.body).toMatch(/cannot exclude or restrict liability for death or personal injury resulting from negligence/);
    /* section 2(4): the section does not apply to consumer contracts */
    expect(law.body).toMatch(/In a contract between businesses/);
    expect(law.tag).toBe("England, Wales, NI");
    const p5 = block.prove[4];
    if (p5.kind !== "choose") throw new Error("choose");
    expect(p5.scenario).toMatch(/between two businesses in England/);
    expect(p5.why).toMatch(/England, Wales and Northern Ireland/);
    expect(p5.scenario).toMatch(/services contract/);
    expect(p5.why).toMatch(/not one of the few kinds of contract left out/);
  });

  it("links only to the sources read with a plain fetch", () => {
    const hrefs = new Set(cards.flatMap((c) => (c.sources ?? []).map((s) => s.href)));
    expect([...hrefs].sort()).toEqual([UCTA, UCTA_SCH1, UCTA_S16, SRA].sort());
    expect(JSON.stringify(M)).not.toMatch(/practice note/i);
  });

  it("keeps button steps in the per-tool block, with a line for every tool", () => {
    const tf = M.learn.find((L) => L.kind === "toolFacts");
    expect(tf && tf.kind === "toolFacts" && tf.topics).toEqual(["helper"]);
    for (const t of ["copilot", "chatgpt", "claude", "gemini"] as const) expect(factsFor(t, ["helper"]).length, t).toBeGreaterThanOrEqual(1);
  });

  it("keeps every card to about 60 words, and never repeats its own heading", () => {
    for (const c of cards) {
      expect(words(c.body), c.title).toBeLessThanOrEqual(60);
      expect(c.body.toLowerCase().startsWith(c.title.toLowerCase()), c.title).toBe(false);
    }
  });

  it("follows the account rule: the company approved the tool for contract review, and no personal data", () => {
    expect(P.scene).toContain("Your company has approved {{tool}} for contract review");
    expect(M.quickRef).toMatch(/^Contracts: only in the tool your company approved/);
    expect(strings(P).join("\n")).not.toMatch(/sort code|account number|salary|diagnos|medical|@/i);
    expect([CUSTOMER, SUPPLIER]).toEqual(["Fernhill Packaging", "Corvane Systems"]);
  });

  it("plants three faults, with the playbook to judge them by", () => {
    /* the notice period: 90 in the contract, 30 in the review, 60 at most in the playbook */
    expect(clause("k-3").text).toContain(`at least ${NOTICE} days' written notice`);
    expect(review("r-renew").text).toContain(`${WRONG_NOTICE} days before`);
    expect(review("r-renew").text).toMatch(/Meets the playbook/);
    expect(book("b-renew").text).toContain(`${PLAYBOOK_NOTICE} days or less`);
    expect(NOTICE).toBeGreaterThan(PLAYBOOK_NOTICE);
    expect(WRONG_NOTICE).toBeLessThan(PLAYBOOK_NOTICE);
    /* the data exclusion: in the contract, against the playbook, in no review line */
    expect(clause("k-93").text).toMatch(/no liability for any loss or corruption of the Customer's data/);
    expect(book("b-data").text).toMatch(/never accept/);
    expect(REVIEW_LINES.map((l) => l.text).join("\n")).not.toMatch(/9\.3|data/i);
    /* the clause that is not there */
    expect(review("r-conv").text).toMatch(/^14\.2/);
    expect(CONTRACT_LINES.map((l) => num(l.text))).not.toContain("14.2");
    expect(doc("contract").meta).toMatch(/clauses 1 to 12/);
    expect(Math.max(...CONTRACT_LINES.map((l) => parseFloat(num(l.text)!)))).toBeLessThan(14);
    expect(PROMPT).toMatch(/the clause number/);
    expect(PROMPT).toMatch(/For each clause our playbook covers/);
    /* the learner can see that the clauses not shown are outside the playbook, and none of them ends the agreement */
    expect(doc("contract").meta).toMatch(/The others cover things the playbook does not, and clause 12 is the only one on ending the agreement/);
  });

  it("plants nothing else: the lines marked as meeting the playbook really do", () => {
    /* the cap is a fixed 12 months' fees, not fees paid so far, so it meets "at least 12 months' fees" */
    expect(clause("k-91").text).toContain(`an amount equal to ${CAP_MONTHS} months' fees`);
    expect(book("b-cap").text).toContain(`at least ${CAP_MONTHS} months' fees`);
    expect(review("r-liab").text).toContain(`capped at ${CAP_MONTHS} months' fees`);
    /* the price line keeps "after the first year", as 7.2 says */
    expect(clause("k-7").text).toMatch(/^7\.2 After the first year/);
    expect(review("r-price").text).toMatch(/after the first year, once a year/);
    expect(CORRECTED_LINES).toContain(review("r-price").text);
  });

  it("gives the second check one answer: every clause but 9.3 has a line in the review", () => {
    const covered = new Set(REVIEW_LINES.flatMap((l) => l.text.match(/\b\d+\.\d\b/g) ?? []));
    expect(CONTRACT_LINES.filter((l) => !covered.has(num(l.text)!)).map((l) => l.key)).toEqual(["k-93"]);
    /* and every clause number the review gives is in the contract, but the one it invented */
    const real = new Set(CONTRACT_LINES.map((l) => num(l.text)));
    expect([...covered].filter((c) => !real.has(c))).toEqual(["14.2"]);
  });

  it("asks for each fault where it can be seen, and explains its size", () => {
    for (const st of P.steps) if (st.pick) for (const k of st.pick.right) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
    for (const st of P.steps) if (st.pick) expect(st.view, st.id).toBe(st.pick.doc);
    expect(step("figure").pick!.right).toEqual(["r-renew"]);
    for (const n of [NOTICE, WRONG_NOTICE, PLAYBOOK_NOTICE, TERM_MONTHS]) expect(step("figure").why, String(n)).toContain(String(n));
    expect(step("figure").why).toMatch(/three times/);
    expect(NOTICE / WRONG_NOTICE).toBe(3);
    expect(step("missed").pick!.right).toEqual(["k-93"]);
    expect(step("invented").pick!.right).toEqual(["r-conv"]);
    expect(step("invented").why).toMatch(/run to clause 12/);
  });

  it("makes the right next step a checked review, never the tool checking itself", () => {
    const next = step("next");
    const right = next.choose!.options.filter((o) => o.right);
    expect(right).toHaveLength(1);
    expect(right[0].text).toMatch(/read the renewal, liability and data clauses yourself/);
    expect(next.choose!.options.find((o) => /check its own review/.test(o.text))!.why).toMatch(/Asking it again is not a check/);
    expect(next.follow?.you).toBe(FIX_ASK);
    expect(next.follow?.reply).toEqual(CORRECTED_LINES);
  });

  it("keeps everything the review had right when it gives the corrected review", () => {
    for (const k of ["r-price", "r-liab", "r-breach"]) expect(CORRECTED_LINES, k).toContain(review(k).text);
    const renew = CORRECTED_LINES.find((l) => l.startsWith("3.2"))!;
    expect(renew).toContain(`${NOTICE} days before the renewal date`);
    expect(renew).toMatch(/Does not meet the playbook/);
    expect(renew).not.toContain(`${WRONG_NOTICE} days`);
    expect(CORRECTED_LINES.find((l) => l.startsWith("9.3"))).toMatch(/Does not meet the playbook/);
    expect(CORRECTED_LINES.join("\n")).not.toMatch(/14\.2/);
    expect(CORRECTED_LINES.join("\n")).toMatch(/No clause gives either party a right to end the agreement for convenience/);
    /* clause order, as in the contract */
    expect(CORRECTED_LINES.map((l) => num(l))).toEqual(["3.2", "7.2", "9.1", "9.3", "12.1", undefined]);
    for (const t of [`${NOTICE} days`, "9.3", "14.2", "change nothing else"]) expect(FIX_ASK, t).toContain(t);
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
    expect(all).not.toMatch(/your firm|\bfirms?\b|rubric|Marlow Fenwick|Core \d of/i);
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b308\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)/i);
    expect(M.sim?.company).toBe(CUSTOMER);
  });
});
