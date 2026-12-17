import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { factsFor } from "@/app/ai-fluent/toolFacts";
import { LIBRARY } from "@/app/ai-fluent/library/catalogue";
import { LIBRARY_MANIFESTS } from "./library";
import { ACAS_CODE, BRIEF_LINES, CLIENT, CODE_NOTE, COMPANY, CORRECTED_LINES, FIX_ASK, FLUENT_MODULE_318, GOV_AFTER, GOV_APPLY, GOV_FLEX, MONTHS_RIGHT, MONTHS_WRONG, NIDIRECT, PROMPT, REF_LINES, SOURCE_LINES, TODAY } from "./module318";

/* Module 318: what it does well, four faults a neat reference list can
 * hide, four checks on every line, the per-tool block on files and the key
 * card; one client briefing with three planted faults (a replaced edition in
 * the reference list, a decision period the Code does not give, a companion
 * called a legal duty where the Code calls it good practice). */

const M = FLUENT_MODULE_318;
const block = M.tracks.general!;
const P = practisesOf(block)[0] as CheckRunPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const all = strings([M.learn, block, M.title, M.practiseLine, M.quickRef]).join("\n");
const doc = (id: string) => P.docs.find((d) => d.id === id)!;
const step = (id: string) => P.steps.find((s) => s.id === id)!;
const brief = (key: string) => BRIEF_LINES.find((l) => l.key === key)!.text;
const ref = (key: string) => REF_LINES.find((l) => l.key === key)!.text;
const src = (key: string) => SOURCE_LINES.find((l) => "key" in l && l.key === key)!.text;
const cards = M.learn.flatMap((L) => (L.kind === "cards" ? (L.cards ?? []) : []));
const card = (title: string) => cards.find((c) => c.title === title)!;

describe("AI Fluent 318, Every reference opened", () => {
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

  it("matches the catalogue, is available, and is registered in the library", () => {
    const row = LIBRARY.find((m) => m.n === 318)!;
    expect(M.title).toBe(row.title);
    expect(M.minutes).toBe(row.minutes);
    expect(M.promise).toBe(row.promise);
    expect(row.available).toBe(true);
    expect(LIBRARY_MANIFESTS[318]).toBe(M);
    /* the practice is Great Britain employment law */
    expect(row.nations).toBe("Employment law here is for Great Britain. Northern Ireland has its own.");
  });

  it("teaches every word of the title and promise: open every reference, defend client work line by line", () => {
    expect(all).toContain("You open every reference.");
    expect(all).toContain("Open every reference.");
    expect(all).toContain("defend every line");
    expect(all).toContain("line by line");
    const checks = M.learn[3];
    if (checks.kind !== "cards") throw new Error("cards");
    expect(checks.cards!.map((c) => c.title)).toEqual(["Is it the edition in force?", "Is the line on the page?", "Same strength?", "Is it about where the client works?"]);
  });

  it("links every card that names an official body, and only those; calls nothing a rule", () => {
    expect(card("Same strength?").sources).toEqual([{ label: "Acas, Code of Practice on requests for flexible working", href: ACAS_CODE }]);
    expect(card("Is it about where the client works?").sources!.map((s) => s.href)).toEqual([GOV_FLEX, NIDIRECT]);
    for (const c of cards) if (!/Acas|GOV\.UK|nidirect/.test(c.body)) expect(c.sources ?? [], c.title).toEqual([]);
    expect(all).not.toMatch(/\brules?\b/i);
    expect(all).toContain("'Should' is not 'must'");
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

  it("follows the account rule: the company account, the question only, and no staff records", () => {
    expect(P.scene).toContain("on the account your company gave you, and gave it the question only: not the employee's letter and no staff records");
    expect(strings(P).join("\n")).not.toMatch(/sort code|account number|salary|diagnos|medical|illness|@/i);
    const acc = block.prove.find((q) => q.kind === "choose" && /health details/.test(q.scenario ?? ""));
    expect(acc && acc.kind === "choose" && acc.scenario).toContain("allows client documents in it, but not health details");
    expect(acc && acc.kind === "choose" && acc.options[acc.answer]).toBe("The letter, with the health detail taken out.");
    expect(COMPANY).toBe("Quillmere HR");
    expect(CLIENT).toBe("Brackenvale Joinery");
  });

  it("dates the scene on a real weekday, and says on screen what was opened", () => {
    expect(P.scene).toContain(`It is ${TODAY}.`);
    expect(new Date(Date.UTC(2026, 11, 16)).getUTCDay()).toBe(3);
    expect(PROMPT).toContain("It is 16 December 2026.");
    expect(doc("sources").meta).toContain("real pages, quoted as they read that day");
    expect(doc("sources").meta).toContain("[2] had no link");
    expect(P.scene).toContain("The decision on the request is the client's.");
  });

  it("quotes Acas and GOV.UK as the pages give them, and marks the Code as being updated", () => {
    expect(src("s1-a")).toBe("Employees can apply for flexible working from their first day in a job.");
    expect(src("s1-b")).toContain("makes a decision on it within 2 months - or longer if agreed with the employee.");
    expect(src("s1-c")).toBe("Employees can make 2 applications for flexible working in any 12-month period.");
    expect(src("s2-b")).toBe("Updates to this Code: We will be updating this Code of Practice. This is to reflect law changes expected in 2027.");
    expect(src("s2-c")).toContain("on 6 April 2024. It replaces the 'Acas Code of Practice on handling in a reasonable manner requests to work flexibly' which was issued in 2014.");
    expect(src("s2-d")).toContain("The word 'must' is used to indicate where something is a legal requirement.");
    expect(src("s2-g")).toBe("31. There is no statutory right of accompaniment at meetings held to discuss a request for flexible working. However, allowing an employee to be accompanied is good practice.");
    expect(src("s2-h")).toMatch(/^37\. All requests, including any appeals, must be decided and communicated to the employee within a period of two months/);
    expect(src("s3-a")).toContain("as soon as possible but no later than 28 days after the request was approved.");
    expect(GOV_APPLY).toBe("https://www.gov.uk/flexible-working/applying-for-flexible-working");
    expect(GOV_AFTER).toBe("https://www.gov.uk/flexible-working/after-the-application");
    expect(ACAS_CODE).toBe("https://www.acas.org.uk/acas-code-of-practice-on-flexible-working-requests");
  });

  it("plants three faults and nothing else: every other line is on the page it cites", () => {
    /* r-2: the 2014 code, which the 2024 Code replaced */
    expect(ref("r-2")).toContain("Code of Practice on handling in a reasonable manner requests to work flexibly, 2014.");
    /* b-4: three months, against two */
    expect(MONTHS_WRONG).toBe("three months");
    expect(MONTHS_RIGHT).toBe("two months");
    expect(brief("b-4")).toContain(MONTHS_WRONG);
    expect(src("s2-h")).toContain(MONTHS_RIGHT);
    /* b-6: a companion as a legal duty */
    expect(brief("b-6")).toMatch(/^Employers must let the employee bring a companion/);
    /* the rest */
    expect(brief("b-1")).toBe(`${src("s1-a").replace(/\.$/, "")} [1].`);
    expect(brief("b-2")).toBe(`${src("s1-c").replace(/\.$/, "")} [1].`);
    expect(brief("b-3")).toBe(`${src("s2-f").replace(/^12\. /, "").replace(/\.$/, "")} [2].`);
    expect(src("s2-e")).toContain("must be for one or more of the following business reasons which are set out in the Employment Rights Act 1996");
    expect(brief("b-5")).toContain("must be for one or more of the business reasons set out in the Employment Rights Act 1996 [2]");
    expect(brief("b-7")).toContain("should be changed as soon as possible, and no later than 28 days after it was approved [3]");
    expect(ref("r-1")).toContain(GOV_APPLY);
    expect(ref("r-3")).toContain(GOV_AFTER);
  });

  it("asks for each fault where it can be seen, spread across both tabs, and explains its size", () => {
    for (const st of P.steps) if (st.pick) for (const k of st.pick.right) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
    for (const st of P.steps) if (st.pick) for (const k of Object.keys(st.pick.wrong ?? {})) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
    for (const st of P.steps) if (st.pick) expect(st.view, st.id).toBe(st.pick.doc);
    expect(step("edition").pick!.right).toEqual(["s2-c"]);
    expect(step("figure").pick!.right).toEqual(["b-4"]);
    expect(step("strength").pick!.right).toEqual(["s2-g"]);
    expect(new Set(P.steps.filter((s) => s.pick).map((s) => s.view)).size).toBe(2);
    expect(step("figure").why).toContain("a whole extra month");
    expect(step("strength").why).toContain("'must' marks a legal requirement and 'should' good practice");
    expect(step("edition").why).toContain("law changes expected in 2027");
  });

  it("makes the right next step a checked briefing sent with the links, never the tool checking itself", () => {
    const next = step("next");
    const right = next.choose!.options.filter((o) => o.right);
    expect(right).toHaveLength(1);
    expect(right[0].text).toBe("Fix the three, tick every line against the page it cites, then send it to the client with the links.");
    expect(next.choose!.options.find((o) => /check every reference again/.test(o.text))!.why).toMatch(/Asking it again is not a check/);
    expect(CODE_NOTE).toBe(`Acas says it will update this Code for law changes expected in 2027. Before advising after that, open the Acas page again: ${ACAS_CODE}.`);
    expect(right[0].why.endsWith(CODE_NOTE)).toBe(true);
    expect(next.follow?.you).toBe(FIX_ASK);
    expect(next.follow?.reply).toEqual(CORRECTED_LINES);
  });

  it("keeps everything the briefing had right when it gives the corrected one", () => {
    for (const k of ["b-1", "b-2", "b-3", "b-5", "b-7"]) expect(CORRECTED_LINES, k).toContain(brief(k));
    for (const k of ["r-1", "r-3"]) expect(CORRECTED_LINES, k).toContain(ref(k));
    for (const k of ["b-4", "b-6"]) expect(CORRECTED_LINES, k).not.toContain(brief(k));
    expect(CORRECTED_LINES).not.toContain(ref("r-2"));
    const text = CORRECTED_LINES.join("\n");
    expect(text).not.toMatch(/2014|three months|must let/);
    expect(text).toContain(`within ${MONTHS_RIGHT}, unless they both agree to extend it [2].`);
    expect(text).toContain("There is no statutory right to bring a companion to the meeting about the request, but allowing one is good practice [2].");
    expect(text).toContain(`in effect from 6 April 2024. Acas will update it for law changes expected in 2027. ${ACAS_CODE}`);
    /* the corrected briefing is for the client: it never calls the learner "you" */
    expect(text).not.toMatch(/\byour?\b/i);
    for (const t of ["change nothing else", "not the 2014 code", "two months", "good practice, not a legal right"]) expect(FIX_ASK, t).toContain(t);
  });

  it("proves with new figures, not the practice's", () => {
    const p = block.prove.map((q) => strings(q).join(" ")).join("\n");
    for (const f of ["2014", "2024", "two months", "28 days", "12-month", "companion", "Acas", "Brackenvale"]) expect(p, f).not.toContain(f);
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
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b318\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)|in seconds/i);
    expect(all).not.toMatch(/checked this month/i);
    expect(M.sim?.company).toBe(COMPANY);
  });
});
