import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { factsFor } from "@/app/ai-fluent/toolFacts";
import { LIBRARY } from "@/app/ai-fluent/library/catalogue";
import { NMW_URL, OVERTIME_URL, RATES_NOTE, ANSWER_LINES, APPRENTICE_SHORT, COMPANY, CORRECTED_LINES, FIX_ASK, FLUENT_MODULE_206, PROMPT, RATE_2025, RATE_2026, RATE_2027, SATURDAY_SHORT, SOURCE_LINES, SUPPLIER, TODAY } from "./module206";

/* Module 206: what it does well, four faults behind a link, four questions
 * for every source that matters, how to ask, the per-tool block on
 * research and the key card; one researched answer with three planted
 * faults (a seller's blog for who gets the apprentice rate, last year's
 * National Living Wage, a US overtime law). */

const M = FLUENT_MODULE_206;
const block = M.tracks.general!;
const P = practisesOf(block)[0] as CheckRunPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const all = strings([M.learn, block, M.title, M.practiseLine, M.quickRef]).join("\n");
const doc = (id: string) => P.docs.find((d) => d.id === id)!;
const step = (id: string) => P.steps.find((s) => s.id === id)!;
const ans = (key: string) => ANSWER_LINES.find((l) => l.key === key)!.text;
const src = (key: string) => SOURCE_LINES.find((l) => "key" in l && l.key === key)!.text;
const cards = M.learn.flatMap((L) => (L.kind === "cards" ? (L.cards ?? []) : []));
const fixed = CORRECTED_LINES.slice(1);

describe("AI Fluent 206, Research with real sources", () => {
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

  it("matches the catalogue: title, minutes and promise, and replaces old module 7", () => {
    const row = LIBRARY.find((m) => m.n === 206)!;
    expect(M.title).toBe(row.title);
    expect(M.minutes).toBe(row.minutes);
    expect(M.promise).toBe(row.promise);
    expect(row.available).toBe(true);
    expect(row.replaces).toEqual([7]);
  });

  it("teaches every word of the promise: research a question, open every source that matters", () => {
    expect(all).toContain("look a question up");
    expect(all).toContain("Open every source that matters");
    const four = M.learn[3];
    if (four.kind !== "cards") throw new Error("cards");
    expect(four.lead).toContain("The ones that matter: any figure, any law, anything you will act on or pass on.");
    expect(four.cards!.map((c) => c.title)).toEqual(["Does the page say it?", "Who wrote it, and for whom?", "Is it current?", "Is it about where you work?"]);
  });

  it("keeps all of Learn as our own teaching, with no official link, and calls nothing a rule", () => {
    for (const c of cards) expect(c.sources ?? [], c.title).toEqual([]);
    expect(all).not.toMatch(/\brules?\b/i);
    /* keep a source's own strength */
    expect(all).toContain("'should' is not 'must'");
  });

  it("keeps button steps in the per-tool block, with a research line for every tool", () => {
    const tf = M.learn.find((L) => L.kind === "toolFacts");
    expect(tf && tf.kind === "toolFacts" && tf.topics).toEqual(["research"]);
    for (const t of ["copilot", "chatgpt", "claude", "gemini"] as const) expect(factsFor(t, ["research"]).length, t).toBeGreaterThanOrEqual(1);
  });

  it("keeps every card to about 60 words, and never repeats its own heading", () => {
    for (const c of cards) {
      expect(words(c.body), c.title).toBeLessThanOrEqual(60);
      expect(c.body.toLowerCase().startsWith(c.title.toLowerCase()), c.title).toBe(false);
    }
  });

  it("follows the account rule: only the question goes in, and no pay records", () => {
    expect(P.scene).toContain("gave it only the question: no names and no pay records");
    expect(strings(P).join("\n")).not.toMatch(/sort code|account number|salary|diagnos|medical|@/i);
    const acc = block.prove.find((q) => q.kind === "choose" && /personal AI app/.test(q.scenario ?? ""));
    expect(acc && acc.kind === "choose" && acc.scenario).toContain("Work data goes only into the account your company gave you.");
    expect(acc && acc.kind === "choose" && acc.options[acc.answer]).toBe("No: a personal account, never.");
    expect(COMPANY).toBe("Fernlow Garden Centre");
  });

  it("dates the scene, uses real weekdays, and says on screen which source is invented", () => {
    expect(P.scene).toContain(`It is ${TODAY}.`);
    expect(PROMPT).toContain("It is 16 December 2026 and we are in England.");
    expect(new Date(Date.UTC(2026, 11, 16)).getUTCDay()).toBe(3);
    expect(new Date(Date.UTC(2025, 2, 4)).getUTCDay()).toBe(2);
    expect(doc("sources").meta).toContain("[2] is invented for practice");
    expect(doc("sources").meta).toContain("[1], [3] and [4] are real pages, quoted as they read that day");
    expect(src("s2-a")).toContain(`makers of payroll software. Try ${SUPPLIER} free`);
  });

  it("quotes GOV.UK's rates and its apprentice wording as the page gives them", () => {
    expect(RATE_2026).toEqual({ over21: "£12.71", age18to20: "£10.85", under18: "£8", apprentice: "£8" });
    expect(RATE_2027).toEqual({ over21: "£13.21", age18to20: "£11.27", under18: "£8.31", apprentice: "£8.31" });
    expect(RATE_2025).toEqual({ over21: "£12.21", age18to20: "£10", under18: "£7.55", apprentice: "£7.55" });
    expect(src("s1-a")).toBe("The rates change on 1 April every year.");
    expect(src("s1-d")).toBe("Apprentices are entitled to the apprentice rate if they're either: aged under 19; aged 19 or over and in the first year of their apprenticeship.");
    expect(src("s1-e")).toBe("Apprentices are entitled to the minimum wage for their age if they both: are aged 19 or over; have completed the first year of their apprenticeship.");
    expect(src("s1-f")).toMatch(/^Previous rates\. April 2025 to March 2026: /);
    expect(src("s3-b")).toContain("at a rate not less than time and one-half their regular rates of pay");
    expect(src("s4-a")).toBe("Employers do not have to pay workers for overtime. However, your average pay for the total hours you work must not fall below the National Minimum Wage.");
  });

  it("plants three faults and nothing else", () => {
    /* a-2: the seller's claim, against GOV.UK */
    expect(ans("a-2")).toMatch(/whole apprenticeship, whatever their age.*\[2\]\.$/);
    expect(src("s2-b")).toContain("whole apprenticeship, whatever their age");
    /* a-3: last year's rate */
    expect(ans("a-3")).toContain(RATE_2025.over21);
    expect(ans("a-3")).not.toContain(RATE_2026.over21);
    /* a-4: a US law */
    expect(ans("a-4")).toMatch(/time and a half for hours over 40 in a week \[3\]\.$/);
    /* the rest is on the page it cites */
    expect(ans("a-1")).toBe(`The apprentice rate is ${RATE_2026.apprentice} an hour from 1 April 2026 [1].`);
    expect(src("s1-b")).toContain(`Apprentice ${RATE_2026.apprentice}.`);
    expect(ans("a-5")).toBe("The employment contract will usually set out any overtime pay rates [4].");
    expect(src("s4-b")).toContain("will usually include details of any overtime pay rates");
    expect(ans("a-6")).toBe(`${src("s1-a").replace(/\.$/, "")} [1].`);
  });

  it("asks for each fault where it can be seen, spread across both tabs, and explains its size", () => {
    for (const st of P.steps) if (st.pick) for (const k of st.pick.right) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
    for (const st of P.steps) if (st.pick) expect(st.view, st.id).toBe(st.pick.doc);
    /* either GOV.UK line settles it: who gets the apprentice rate, and who gets the rate for their age */
    expect(step("seller").pick!.right).toEqual(["s1-d", "s1-e"]);
    expect(step("date").pick!.right).toEqual(["a-3"]);
    expect(step("where").pick!.right).toEqual(["s3-a", "s3-b"]);
    expect(new Set(P.steps.filter((s) => s.pick).map((s) => s.view)).size).toBe(2);
    expect(APPRENTICE_SHORT).toBe("£2.85");
    expect(SATURDAY_SHORT).toBe("50p");
    expect(step("seller").why).toContain(`${APPRENTICE_SHORT} an hour more than the ${RATE_2026.apprentice}`);
    expect(step("date").why).toContain(`${SATURDAY_SHORT} an hour short`);
  });

  it("makes the right next step a checked answer sent to the owner with the official links, never the tool checking itself", () => {
    const next = step("next");
    const right = next.choose!.options.filter((o) => o.right);
    expect(right).toHaveLength(1);
    expect(right[0].text).toBe("Fix the three, check the new answer against the two GOV.UK pages, then send it to the owner with those links.");
    expect(next.choose!.options.find((o) => /check its own sources again/.test(o.text))!.why).toMatch(/Asking it again is not a check/);
    expect(P.scene).toContain("The owner decides pay.");
    /* learners after 1 April 2027: the last reason dates the rates and gives both GOV.UK links */
    expect(RATES_NOTE).toBe(`These were the rates on 16 December 2026. For today's, open GOV.UK: ${NMW_URL} and, for overtime, ${OVERTIME_URL}.`);
    expect(right[0].why.endsWith(RATES_NOTE)).toBe(true);
    expect(NMW_URL).toBe("https://www.gov.uk/national-minimum-wage-rates");
    expect(OVERTIME_URL).toBe("https://www.gov.uk/overtime-your-rights");
    expect(step("where").why).toContain("a cost GOV.UK says employers do not have to pay");
    expect(all).not.toMatch(/Much of the web/);
    expect(next.follow?.you).toBe(FIX_ASK);
    expect(next.follow?.reply).toEqual(CORRECTED_LINES);
  });

  it("keeps everything the answer had right when it gives the corrected one", () => {
    for (const k of ["a-1", "a-5", "a-6"]) expect(CORRECTED_LINES, k).toContain(ans(k));
    for (const k of ["a-2", "a-3", "a-4"]) expect(CORRECTED_LINES, k).not.toContain(ans(k));
    expect(fixed[1]).toContain(`The 18 to 20 rate does: ${RATE_2026.age18to20} an hour from 1 April 2026 [1].`);
    expect(fixed[2]).toContain(`${RATE_2026.over21} an hour from 1 April 2026 [1]`);
    expect(fixed[3]).toMatch(/do not have to pay for overtime.*National Minimum Wage \[4\]\.$/);
    expect(CORRECTED_LINES.join("\n")).not.toMatch(/\[2\]|\[3\]|time and a half/);
    /* the corrected answer is for the owner: it never calls the learner "you" */
    expect(fixed.join("\n")).not.toMatch(/\byour?\b/i);
    for (const t of ["change nothing else", "not the payroll blog", "from 1 April 2026", "US overtime law"]) expect(FIX_ASK, t).toContain(t);
  });

  it("proves with new figures, not the practice's", () => {
    const p = block.prove.map((q) => strings(q).join(" ")).join("\n");
    for (const f of [...Object.values(RATE_2026), ...Object.values(RATE_2025), "apprentice"]) expect(p, f).not.toContain(f);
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
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b206\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)|in seconds/i);
    expect(all).not.toMatch(/checked this month/i);
    expect(M.sim?.company).toBe(COMPANY);
  });
});
