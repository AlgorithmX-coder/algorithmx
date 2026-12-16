import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { factsFor } from "@/app/ai-fluent/toolFacts";
import { AI_C, FLUENT_MODULE_322, GAP, KERB_AI, KERB_MEASURED, KERB_RATE, KERB_RUNS, LEVELLING, MISSED, pounds, PROMPT, ret, RETURNS, sumOf } from "./module322";

/* Module 322: the RICS standard on AI (material impact, reliability
 * decision, telling the client, confidential data), levelling checks, the
 * per-tool block on spreadsheets, the record, and the key card; one tender
 * levelling with three planted faults (a total missing a section, an
 * exclusion read as complete, a kerb run counted twice). The right next
 * step records material impact and a written reliability decision. The
 * sponsored Property Journal article is never a source. */

const M = FLUENT_MODULE_322;
const block = M.tracks.general!;
const P = practisesOf(block)[0] as CheckRunPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const all = strings([M.learn, block, M.promise, M.title, M.practiseLine, M.quickRef]).join("\n");
const doc = (id: string) => P.docs.find((d) => d.id === id)!;
const step = (id: string) => P.steps.find((s) => s.id === id)!;
const line = (id: string, key: string) => [...(doc(id).lines ?? []), ...(doc(id).tail ?? [])].find((l) => l.key === key)!;
const row = (key: string) => LEVELLING.rows.find((r) => r.key === key)!;
const CJ = "https://ww3.rics.org/uk/en/journals/construction-journal/ai-responsible-use-standard.html";
const CMS = "https://cms.law/en/gbr/legal-updates/rics-introduces-mandatory-ai-standard-for-surveyors-what-insurers-and-their-clients-need-to-know";
const BRODIES = "https://brodies.com/insights/professional-discipline-and-regulation/rics-publishes-global-standard-for-use-of-ai-in-surveyors-professional-practice/";

describe("AI Fluent 322, Tenders, quantities and cost reports", () => {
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
    expect(M.title).toBe("Tenders, quantities and cost reports");
    expect(M.minutes).toBe(25);
    expect(M.title).not.toMatch(/surveyor|estimator|manager/i);
  });

  it("names the RICS document as a standard, says who it is for, and links each card", () => {
    const rules = M.learn[1];
    if (rules.kind !== "cards") throw new Error("rules");
    expect(rules.eyebrow).toBe("Learn · the standard");
    expect(rules.lead).toMatch(/professional standard for RICS members and the companies RICS regulates, in effect since 9 March 2026/);
    expect(rules.lead).toMatch(/If you are an RICS member, read the standard itself/);
    expect(all).not.toMatch(/\brules?\b/i);
    const text = strings(rules).join("\n");
    expect(text).toMatch(/AI outputs that have a material impact on the service/);
    expect(text).toMatch(/summarising documents relied on to write a report/);
    /* the record is required where the impact is material, as the Journal says */
    expect(text).toMatch(/decides, and if the impact is material must record that and the reasoning/);
    expect(all).not.toMatch(/must record the decision and the reasoning/);
    expect(text).toMatch(/Both briefings say a reliability decision must be in writing/);
    /* what the decision contains is a requirement, in CMS's account, never "good practice" */
    expect(text).toMatch(/CMS says the standard requires it to set out your assumptions, your concerns and whether each can be reduced, and whether the output is fit for its purpose, prepared by or under a named, qualified surveyor who accepts responsibility/);
    expect(text).not.toMatch(/good practice/i);
    expect(text).toMatch(/Both briefings say clients must be told in writing where AI will be used, and whether they can opt out/);
    expect(text).toMatch(/unless there is express written consent from affected stakeholders, and the company has taken reasonable steps to satisfy itself that the upload does not pose an unacceptable risk/);
    expect(rules.lead).toMatch(/RICS's Construction Journal and two law firms' briefings on the standard/);
    expect(rules.cards!.map((c) => (c.sources ?? []).map((s) => s.href))).toEqual([[CJ], [CMS, BRODIES], [CMS, BRODIES], [CJ]]);
    /* the named surveyor is CMS's account of the standard, so it sits only on a card that links CMS */
    for (const c of rules.cards!) if (/named, qualified surveyor/.test(c.body)) expect(c.sources!.map((s) => s.href)).toContain(CMS);
    expect(JSON.stringify(M)).not.toMatch(/property-journal|Property Journal|Surventrix/);
  });

  it("puts the assessment of the tool and the register on the file, from CMS", () => {
    const rec = M.learn.find((L) => L.kind === "cards" && L.heading === "What goes on the file.");
    if (!rec || rec.kind !== "cards") throw new Error("record");
    const tool = rec.cards!.find((c) => c.title === "The tool itself")!;
    expect(tool.body).toMatch(/CMS says it must record in writing whether AI is the most appropriate tool, and keep a written register of the AI systems it uses/);
    expect(tool.sources!.map((s) => s.href)).toEqual([CMS]);
    expect(rec.cards!.length).toBeLessThanOrEqual(4);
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

  it("follows the account rule and the standard on confidential data: written consent from everyone affected, approved tool", () => {
    expect(P.scene).toMatch(/council agreed in writing, before tenders went out, that the returns would go into \{\{tool\}\}/);
    expect(P.scene).toMatch(/The tender documents told the three contractors the same, and each agreed in writing/);
    expect(P.scene).toMatch(/Your company has approved \{\{tool\}\} for tender documents/);
    expect(M.quickRef).toMatch(/the client and each contractor agreed in writing, and your company approved the tool/);
    expect(strings(P).join("\n")).not.toMatch(/sort code|account number/i);
  });

  it("adds every return up to its own stated total, and plants the missing row", () => {
    for (const r of RETURNS) expect(sumOf(r.sections), r.name).toBe(r.total);
    expect(ret("b").sections.find((s) => s.name === "Scaffolding")!.amount).toBeNull();
    expect(MISSED.name).toBe("Preliminaries");
    expect(AI_C).toBe(ret("c").total - MISSED.amount!);
    expect(AI_C).toBe(378500);
    expect(row("l-a").cells[1]).toBe(pounds(ret("a").total));
    expect(row("l-b").cells[1]).toBe(pounds(ret("b").total));
    expect(row("l-c").cells[1]).toBe(pounds(AI_C));
    expect(row("l-b").cells[2]).toBe("Included");
    expect(LEVELLING.rank).toContain(pounds(ret("b").total - AI_C));
    expect(GAP).toBe(27000);
    for (const r of RETURNS) expect(line("returns", `q-${r.key}-total`).text).toBe(`Tender total: ${pounds(r.total)}`);
    expect(line("returns", "q-b-scaffolding").text).toMatch(/excluded/);
  });

  it("measures kerbs that add up, and an AI length out by exactly the repeated run", () => {
    expect(KERB_MEASURED).toBe(386);
    expect(KERB_AI).toBe(412);
    expect(KERB_AI - KERB_MEASURED).toBe(KERB_RUNS.find((r) => r.key === "k-entrance")!.m);
    expect(line("kerbs", "k-total").text).toBe(`Total: ${KERB_MEASURED} m`);
    expect(LEVELLING.kerb).toContain(`${KERB_AI} m`);
    expect(PROMPT).toMatch(/take off the length of kerbs/);
  });

  it("asks for each fault where it can be seen, and explains its size", () => {
    for (const st of P.steps) if (st.pick) for (const k of st.pick.right) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
    for (const st of P.steps) if (st.pick) expect(st.view, st.id).toBe(st.pick.doc);
    expect(step("add").pick!.right).toEqual(["l-c"]);
    for (const n of [ret("c").total, AI_C, MISSED.amount!]) expect(step("add").why, String(n)).toContain(pounds(n));
    expect(step("excl").pick!.right).toEqual(["q-b-scaffolding"]);
    for (const n of [14000, 13500, GAP]) expect(step("excl").why, String(n)).toContain(pounds(n));
    expect(step("kerb").pick!.right).toEqual(["k-entrance"]);
    expect(step("kerb").why).toContain(pounds((KERB_AI - KERB_MEASURED) * KERB_RATE));
    expect(step("kerb").why).toContain(`${KERB_AI - KERB_MEASURED} m`);
  });

  it("makes the right next step a record of material impact and a named surveyor's decision", () => {
    const next = step("next");
    const right = next.choose!.options.filter((o) => o.right);
    expect(right).toHaveLength(1);
    expect(right[0].text).toMatch(/record that it has a material impact and why/);
    expect(right[0].text).toMatch(/write the reliability decision with a surveyor's name on it/);
    expect(right[0].why).toContain(pounds(GAP));
    expect(next.follow).toBeUndefined();
  });

  it("keeps what the levelling had right when it states the corrected result", () => {
    /* The tool had Orrinby's and Pellbeck's totals right; only Stanwold's
       was wrong. The corrected comparison keeps those two as they were and
       puts Stanwold back to its own total. */
    const corrected = RETURNS.map((r) => ({ key: r.key, total: r.total }));
    for (const k of ["a", "b"] as const) expect(row(`l-${k}`).cells[1], k).toBe(pounds(corrected.find((c) => c.key === k)!.total));
    expect(corrected.find((c) => c.key === "c")!.total).toBe(AI_C + MISSED.amount!);
    expect(GAP).toBe(corrected.find((c) => c.key === "c")!.total - corrected.find((c) => c.key === "b")!.total);
    /* the corrected sentence names Pellbeck lowest and Stanwold next, the order the returns give */
    const order = [...corrected].sort((x, y) => x.total - y.total).map((c) => ret(c.key).name);
    expect(order).toEqual(["Pellbeck Builders", "Stanwold Contracts", "Orrinby Construction"]);
    expect(step("next").choose!.options.find((o) => o.right)!.why).toMatch(/Pellbeck is £27,000 below Stanwold before its scaffolding allowance/);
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
    expect(all).not.toMatch(/your firm|\bfirm\b|rubric|Marlow Fenwick|Core \d of/i);
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b322\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)/i);
    expect(M.sim?.company).toBe("Hatherdene Cost Consultants");
    for (const a of all.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []) expect(a).toMatch(/\.example$/);
  });
});
