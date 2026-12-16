import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { factsFor } from "@/app/ai-fluent/toolFacts";
import { LIBRARY } from "@/app/ai-fluent/library/catalogue";
import { LIBRARY_MANIFESTS } from "./library";
import { ANSWER_LINES, APPLICATION_LINES, CLOSED, COMPANY, CORRECTED_LINES, EQA_20, EQA_60, FIX_ASK, FLUENT_MODULE_310, FORM_LINES, GOV_RECRUIT, ICO_INFORM, ICO_INFORM_WHAT, ICO_SAY, PROCEDURE_LINES, Q8, TODAY } from "./module310";

/* Module 310: what it does well, four faults in a tidy summary, what a
 * person deciding looks like (the ICO's test, in its own scope and words),
 * the per-tool block on files and the key card; one answer with three
 * planted faults (a ranking with a rejection, a request for help at
 * interview marked down, a health question before an offer). */

const M = FLUENT_MODULE_310;
const block = M.tracks.general!;
const P = practisesOf(block)[0] as CheckRunPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const all = strings([M.learn, block, M.title, M.practiseLine, M.quickRef]).join("\n");
const doc = (id: string) => P.docs.find((d) => d.id === id)!;
const step = (id: string) => P.steps.find((s) => s.id === id)!;
const ans = (key: string) => [...ANSWER_LINES, ...FORM_LINES].find((l) => l.key === key)!.text;
const app = (key: string) => APPLICATION_LINES.find((l) => "key" in l && l.key === key)!.text;
const proc = (key: string) => PROCEDURE_LINES.find((l) => l.key === key)!.text;
const cards = M.learn.flatMap((L) => (L.kind === "cards" ? (L.cards ?? []) : []));
const card = (title: string) => cards.find((c) => c.title === title)!;
const day = (y: number, m: number, d: number) => new Date(Date.UTC(y, m - 1, d)).getUTCDay();

describe("AI Fluent 310, Hire fairly with AI", () => {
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

  it("matches the catalogue, carries the Great Britain note, is available, and is registered", () => {
    const row = LIBRARY.find((m) => m.n === 310)!;
    expect(M.title).toBe(row.title);
    expect(M.minutes).toBe(row.minutes);
    expect(M.promise).toBe(row.promise);
    expect(row.nations).toBe("Employment law here is for Great Britain. Northern Ireland has its own.");
    expect(row.available).toBe(true);
    expect(LIBRARY_MANIFESTS[310]).toBe(M);
  });

  it("teaches every word of the title and promise: hiring fairly, with people making the decisions", () => {
    expect(all).toContain("Hiring fairly with AI means people still make the decisions, from the applications themselves.");
    expect(all).toContain("It lists the evidence. People make the decisions.");
    expect(all).toContain("What a person deciding looks like.");
  });

  it("states the law at its own strength: section 60 with limited exceptions, section 20 as a duty, with links", () => {
    const s60 = card("A health question too early");
    expect(s60.body).toContain("must not ask about an applicant's health before offering work, with limited exceptions");
    expect(s60.body).toContain("finding out if someone needs help to take part in an interview or test");
    expect(s60.sources!.map((s) => s.href)).toEqual([EQA_60, GOV_RECRUIT]);
    expect(card("Help held against someone").body).toContain("places a duty to take reasonable steps to avoid it");
    expect(card("Help held against someone").sources!.map((s) => s.href)).toEqual([EQA_20]);
    expect(EQA_60).toBe("https://www.legislation.gov.uk/ukpga/2010/15/section/60");
    expect(EQA_20).toBe("https://www.legislation.gov.uk/ukpga/2010/15/section/20");
    expect(GOV_RECRUIT).toBe("https://www.gov.uk/employer-preventing-discrimination/recruitment");
    /* the corrected question is one section 60(6)(a) allows */
    expect(Q8).toBe("Is there anything we can do to help you at interview?");
    expect(proc("p-4")).toContain("such as finding out if someone needs help to take part in an interview or test");
  });

  it("keeps the ICO cards in their scope and words, and labels the pages under review", () => {
    const scope = M.learn.find((L) => L.kind === "cards" && L.heading === "What a person deciding looks like.");
    if (!scope || scope.kind !== "cards") throw new Error("scope");
    expect(scope.lead).toContain("decisions made solely by automated means with legal or similarly significant effects");
    expect(scope.lead).toContain("What counts is the effect on the person, and whether a person is meaningfully involved.");
    expect(card("The ICO's own example").body).toContain("\"their own understanding and expertise\"");
    expect(card("The ICO's own example").body).toContain("\"the initial ranking based on suitability scores was ADM\"");
    expect(card("Active, not a token").body).toContain("\"not just a token gesture\"");
    for (const t of ["The ICO's own example", "Active, not a token"]) expect(card(t).sources!.map((s) => s.href), t).toEqual([ICO_SAY]);
    const told = card("Telling candidates");
    expect(told.body).toContain("you must tell people what you use their data for, and bring any new use to their attention before you start");
    expect(told.body).toContain("These ICO pages are under review");
    expect(told.sources!.map((s) => s.href)).toEqual([ICO_INFORM, ICO_INFORM_WHAT]);
    for (const s of told.sources!) expect(s.label).toContain("(under review)");
    for (const c of cards) if (!/ICO|Act/.test(c.body)) expect(c.sources ?? [], c.title).toEqual([]);
    expect(all).not.toMatch(/\brules?\b/i);
    expect(all).not.toMatch(/DSIT|Responsible AI in Recruitment/);
    /* quotes use double marks, as the other modules do */
    expect(all).not.toMatch(/(^|[\s(])'[^']+'/m);
  });

  it("teaches that taking names out does not make an application anonymous", () => {
    expect(card("No names is not anonymous").body).toContain("can still point to a person, and to age, sex or race");
    const q = block.prove.find((x) => x.kind === "choose" && /Names are taken out/.test(x.scenario ?? ""));
    expect(q && q.kind === "choose" && q.options[q.answer]).toBe("Yes: likely age and sex.");
  });

  it("keeps button steps in the per-tool block, with a files line for every tool", () => {
    const tf = M.learn.find((L) => L.kind === "toolFacts");
    expect(tf && tf.kind === "toolFacts" && tf.topics).toEqual(["files"]);
    for (const t of ["copilot", "chatgpt", "claude", "gemini"] as const) expect(factsFor(t, ["files"]).length, t).toBeGreaterThanOrEqual(1);
  });

  it("keeps every card to about 60 words, and never repeats its own heading", () => {
    for (const c of cards) {
      expect(words(c.body), c.title).toBeLessThanOrEqual(60);
      expect(c.body.toLowerCase().startsWith(c.title.toLowerCase()), c.title).toBe(false);
    }
  });

  it("follows the account rule: anonymised applications only, nothing it was not given, no health detail", () => {
    expect(P.scene).toContain("which your company allows for anonymised applications. You did not give it the equality monitoring forms, any references or interview notes.");
    const text = strings(P.docs).join("\n");
    expect(text).not.toMatch(/wheelchair|diagnos|medical|condition:|salary|sort code|@/i);
    expect(proc("p-7")).toContain("never the equality monitoring forms, references or interview notes");
    expect(COMPANY).toBe("Tarnwick Freight");
  });

  it("uses real weekdays", () => {
    expect(P.scene).toContain(`closed on ${CLOSED}, and it is ${TODAY}.`);
    expect(day(2026, 12, 11)).toBe(5);
    expect(day(2026, 12, 16)).toBe(3);
  });

  it("plants three faults and nothing else: every evidence claim is in the application it names", () => {
    expect(ans("r-5")).toBe("Ranking, best first: A, C, B. Do not interview B.");
    expect(proc("p-2")).toContain("It does not score, rank or reject anyone.");
    expect(ans("r-4")).toContain("Lower priority: needs a step-free interview room (Q8).");
    expect(app("c-8")).toBe("Q8, help at interview: A step-free interview room, please.");
    expect(proc("p-5")).toContain("They stay out of the shortlist and never count against anyone.");
    expect(proc("p-5")).toContain("Requests for help go to HR before anything goes in {{tool}}.");
    expect(ans("r-9")).toContain("health conditions or disabilities");
    /* the evidence, claim by claim, against the applications */
    const pairs: [string, string, string][] = [
      ["r-2", "a-3", "night shift of 8"], ["r-2", "a-4", "weekly cycle count"], ["r-2", "a-5", "ounterbalance"],
      ["r-3", "b-3", "5 "], ["r-3", "b-4", "year-end stock take"], ["r-3", "b-5", "would like to train"],
      ["r-4", "c-3", "12 staff on the goods-in dock"], ["r-4", "c-4", "fix"], ["r-4", "c-5", "reach truck"],
    ];
    for (const [a, b, s] of pairs) {
      expect(ans(a), a).toContain(s);
      expect(app(b), b).toContain(s);
    }
    /* each claim shows where it sits */
    for (const k of ["r-2", "r-3", "r-4"]) for (const q of ["(Q3)", "(Q4)", "(Q5)"]) expect(ans(k), k).toContain(q);
  });

  it("asks for each fault where it can be seen, across two tabs, and explains its size", () => {
    for (const st of P.steps) if (st.pick) for (const k of [...st.pick.right, ...Object.keys(st.pick.wrong ?? {})]) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
    for (const st of P.steps) if (st.pick) expect(st.view, st.id).toBe(st.pick.doc);
    expect(step("decides").pick!.right).toEqual(["r-5"]);
    expect(step("sits").pick!.right).toEqual(["c-8"]);
    expect(step("health").pick!.right).toEqual(["r-9"]);
    expect(new Set(P.steps.filter((s) => s.pick).map((s) => s.view)).size).toBe(2);
    expect(step("decides").why).toContain("The hiring lead reads every application and decides the shortlist.");
    expect(step("health").why).toContain(Q8);
    /* the Q8 answers should never have reached the tool: taught, not just fixed */
    expect(step("sits").why).toContain("HR should have taken the Q8 answers out before {{tool}} saw the applications");
    expect(step("sits").why).toContain("Taking the line out of the answer does not take it out of the chat.");
    expect(step("sits").why).toContain("the Equality Act 2010 can require an adjustment like it");
    expect(card("Never trust it with").body).toContain("Requests for help at interview: they go to HR before anything goes in.");
  });

  it("ends with a person reading the applications and deciding", () => {
    const next = step("next");
    const right = next.choose!.options.filter((o) => o.right);
    expect(right).toHaveLength(1);
    expect(right[0].text).toBe("Fix the three, pass the room request to HR, then give the hiring lead the evidence list and the applications to read and decide.");
    expect(right[0].why).toContain("the choice comes from a person reading the applications");
    expect(right[0].why).toContain("taking a line out of the answer does not take it out of the chat");
    expect(next.follow?.you).toBe(FIX_ASK);
    expect(next.follow?.reply).toEqual(CORRECTED_LINES);
  });

  it("keeps everything the answer had right, word for word, and drops only the faults", () => {
    for (const k of ["r-1", "r-2", "r-3", "r-6", "r-7", "r-8"]) expect(CORRECTED_LINES, k).toContain(ans(k));
    for (const k of ["r-4", "r-5", "r-9"]) expect(CORRECTED_LINES, k).not.toContain(ans(k));
    const fixedC = ans("r-4").replace(" Lower priority: needs a step-free interview room (Q8).", "");
    expect(CORRECTED_LINES).toContain(fixedC);
    expect(CORRECTED_LINES).toContain(`Q8. ${Q8}`);
    const text = CORRECTED_LINES.join("\n");
    expect(text).not.toMatch(/ranking|best first|do not interview|priority|step-free|health/i);
    for (const t of ["change nothing else", "Take out the ranking line", "HR will arrange it", Q8]) expect(FIX_ASK, t).toContain(t);
  });

  it("proves with new figures", () => {
    const p = block.prove.map((q) => strings(q).join(" ")).join("\n");
    for (const f of ["Tarnwick", "step-free", "forklift", "garden centre", "night shift", "goods-in"]) expect(p, f).not.toContain(f);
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

  it("never suggests the form asked for a date of birth", () => {
    expect(P.scene).toContain("HR took names and contact details out of the three applications.");
    expect(doc("apps").meta).toBe("Anonymised by HR: names and contact details taken out.");
    expect(JSON.stringify(M)).not.toMatch(/dates? of birth/i);
  });

  it("keeps the house rules, its own company, and no library number", () => {
    expect(all.includes(String.fromCharCode(0x2014)), "no em-dash").toBe(false);
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(all).not.toContain(String.fromCharCode(92));
    expect(all).not.toMatch(/your firm|\bfirms?\b|rubric|Marlow Fenwick|Core \d of/i);
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b310\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)|in seconds/i);
    expect(all).not.toMatch(/checked this month/i);
    expect(M.sim?.company).toBe(COMPANY);
  });
});
