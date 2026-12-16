import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { factsFor } from "@/app/ai-fluent/toolFacts";
import { LIBRARY } from "@/app/ai-fluent/library/catalogue";
import { LIBRARY_MANIFESTS } from "./library";
import { BUDGET, CHANGE_ORDER, COMMITTED, COMPANY, CORRECTED_LINES, FIX_ASK, FLUENT_MODULE_313, FORECAST_RIGHT, FORECAST_WRONG, OVER, PLAN_ROWS, PROMPT, REPORT_LINES, SPENT, STATUS_KEY, UPDATE_LINES, WEEK, pounds } from "./module313";

/* Module 313: what it does well, four ways a tidy report hides trouble,
 * four checks before it goes, the per-tool block on files and the key card;
 * a status report with three planted faults (green when a date will be
 * missed, a forecast without this week's change order, and no decisions
 * asked for). */

const M = FLUENT_MODULE_313;
const block = M.tracks.general!;
const P = practisesOf(block)[0] as CheckRunPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const all = strings([M.learn, block, M.title, M.practiseLine, M.quickRef]).join("\n");
const doc = (id: string) => P.docs.find((d) => d.id === id)!;
const step = (id: string) => P.steps.find((s) => s.id === id)!;
const report = (key: string) => REPORT_LINES.find((l) => l.key === key)!.text;
const update = (key: string) => UPDATE_LINES.find((l) => "key" in l && l.key === key)!.text;
const plan = (key: string) => PLAN_ROWS.find((r) => r.key === key)!.cells;
const cards = M.learn.flatMap((L) => (L.kind === "cards" ? (L.cards ?? []) : []));

describe("AI Fluent 313, The honest status report", () => {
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
    const row = LIBRARY.find((m) => m.n === 313)!;
    expect(M.title).toBe(row.title);
    expect(M.minutes).toBe(row.minutes);
    expect(M.promise).toBe(row.promise);
    expect(row.available).toBe(true);
    expect(LIBRARY_MANIFESTS[313]).toBe(M);
  });

  it("teaches the title and the promise: an honest report that shows trouble early", () => {
    expect(all).toContain("An honest status report shows trouble early, while there is still time to choose.");
    expect(all).toContain("sent a report that shows trouble early");
    expect(M.promise).toBe("Draft a status report with AI, then check its colour, dates, costs and decisions against your plan and updates.");
    expect(all).toContain("checked a draft status report's colour, dates, costs and decisions against the plan and the updates");
    const checks = M.learn[3];
    if (checks.kind !== "cards") throw new Error("cards");
    expect(checks.cards!.map((c) => c.title)).toEqual(["Does the colour have proof?", "Do the dates line up?", "Is every cost in?", "What do you need, and by when?"]);
  });

  it("keeps the colour, the estimate and escalation with a person", () => {
    const never = cards.find((c) => c.title === "Never trust it with")!;
    expect(never.body).toBe("The colour. Whether the project is on track. An estimate the team has not given. Whether to escalate.");
    expect(all).toContain("Whether to escalate is your call.");
    const esc = block.prove.find((q) => q.kind === "choose" && /escalat/.test(q.scenario ?? ""));
    expect(esc && esc.kind === "choose" && esc.options[esc.answer]).toBe("You, from the evidence and the key.");
  });

  it("names no official body, so links none", () => {
    for (const c of cards) expect(c.sources ?? [], c.title).toEqual([]);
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

  it("follows the account rule: the company account, owners by role, health details taken out", () => {
    expect(P.scene).toContain("on the account your company gave you");
    for (const l of UPDATE_LINES.slice(1)) expect(l.text, l.text).toMatch(/^[A-Z][A-Za-z]+ \((office manager|facilities lead|IT lead|HR adviser)\): /);
    expect(strings(P).join("\n")).not.toMatch(/@|salary|sick|medical|illness|sort code/i);
    const acc = block.prove.find((q) => q.kind === "choose" && /sick leave/.test(q.scenario ?? ""));
    expect(acc && acc.kind === "choose" && acc.options[acc.answer]).toBe("Both, with the sick leave taken out.");
    expect(acc && acc.kind === "choose" && acc.scenario).toContain("each supplier's total");
    expect(strings(block.prove).join("\n")).not.toMatch(/day rate|salary|\bpay\b/i);
    expect(COMPANY).toBe("Penmoyle Mutual");
  });

  it("dates the scene on real weekdays", () => {
    expect(P.scene).toContain(`It is ${WEEK}.`);
    expect(new Date(Date.UTC(2026, 11, 18)).getUTCDay()).toBe(5);
    expect(new Date(Date.UTC(2026, 11, 21)).getUTCDay()).toBe(1);
    expect(new Date(Date.UTC(2026, 11, 14)).getUTCDay()).toBe(1);
    expect(new Date(Date.UTC(2027, 0, 6)).getUTCDay()).toBe(3);
    expect(new Date(Date.UTC(2027, 0, 8)).getUTCDay()).toBe(5);
    expect(new Date(Date.UTC(2027, 0, 9)).getUTCDay()).toBe(6);
    expect(new Date(Date.UTC(2027, 0, 11)).getUTCDay()).toBe(1);
    expect(PROMPT).toContain("using our status key");
    expect(doc("plan").meta).toBe(STATUS_KEY);
  });

  it("adds up: the forecast leaves out the change order, and the corrected one is over budget", () => {
    expect(pounds(84000)).toBe("£84,000");
    expect(FORECAST_WRONG).toBe(SPENT + COMMITTED);
    expect(FORECAST_WRONG).toBe(80700);
    expect(FORECAST_RIGHT).toBe(87100);
    expect(OVER).toBe(3100);
    expect(Math.round((OVER / BUDGET) * 100)).toBe(4);
    expect(plan("bu-1")[1]).toBe(pounds(BUDGET));
    expect(plan("bu-2")[1]).toBe(pounds(SPENT));
    expect(plan("bu-3")[1]).toBe(pounds(COMMITTED));
    expect(update("u-3")).toContain(pounds(CHANGE_ORDER));
  });

  it("plants three faults and nothing else: every other line is on the plan or in an update", () => {
    /* s-1: green, when the cabling misses the date the IT move needs */
    expect(report("s-1")).toMatch(/^Overall: green\./);
    expect(plan("pl-2")).toEqual(["Cabling finished and tested", "Wed 6 Jan"]);
    expect(update("u-2")).toContain("Finished and tested now on Friday 8 January.");
    expect(update("u-4")).toContain("We need the cabling finished and tested by Wednesday 6 January.");
    expect(STATUS_KEY).toContain("Red, a date or the budget will be missed unless someone decides something.");
    /* s-5: the forecast without the change order */
    expect(report("s-5")).toBe(`Budget: forecast ${pounds(FORECAST_WRONG)} against ${pounds(BUDGET)}, within budget.`);
    /* s-7: no decisions, when the change order needs a yes by Monday */
    expect(report("s-7")).toBe("Decisions needed: none this week.");
    expect(update("u-3")).toContain("The contractor needs a yes by Monday 21 December, or work stops.");
    /* the rest */
    expect(report("s-2")).toBe(`Furniture: ${update("u-1").replace(/^Furniture \(office manager\): /, "")}`);
    expect(report("s-3")).toContain("Finished and tested on Friday 8 January.");
    expect(report("s-4")).toBe("IT: move weekend booked for 9 and 10 January.");
    expect(report("s-6")).toBe(`People: ${update("u-5").replace(/^People \(HR adviser\): /, "")}`);
  });

  it("asks for each fault where it can be seen, across three tabs, with neutral titles, and explains its size", () => {
    for (const st of P.steps) if (st.pick) for (const k of st.pick.right) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
    for (const st of P.steps) if (st.pick) for (const k of Object.keys(st.pick.wrong ?? {})) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
    for (const st of P.steps) if (st.pick) expect(st.view, st.id).toBe(st.pick.doc);
    expect(step("dates").pick!.right).toEqual(["pl-2"]);
    expect(step("money").pick!.right).toEqual(["u-3"]);
    expect(step("asks").pick!.right).toEqual(["s-7"]);
    /* the yes is due Monday 21 December, after the Friday report: "by Monday", not "this week" */
    expect(step("asks").task).toContain("a decision it has to make by Monday");
    expect(step("asks").task).not.toMatch(/this week/);
    expect(new Set(P.steps.filter((s) => s.pick).map((s) => s.view)).size).toBe(3);
    for (const id of ["dates", "money"]) expect(step(id).title, id).not.toMatch(/cabling|change order|6,400|6 Jan|within budget/i);
    expect(step("dates").why).toContain("two days after the IT lead needs it, and the day before the IT move weekend");
    expect(step("dates").why).not.toContain("no time to test");
    expect(Object.values(step("dates").pick!.wrong ?? {}).join(" ")).not.toMatch(/cabling/i);
    expect(step("money").title).toBe("Add up the forecast yourself.");
    expect(step("money").why).toContain(`${pounds(OVER)} over the ${pounds(BUDGET)} budget, about 4%`);
    expect(step("asks").why).toContain("or work stops");
  });

  it("makes the right next step setting the colour yourself and checking with the owners, never asking the tool", () => {
    const next = step("next");
    const right = next.choose!.options.filter((o) => o.right);
    expect(right).toHaveLength(1);
    expect(right[0].text).toBe("Fix the three, set the colour from the key yourself, and owners confirm their lines.");
    /* on a phone the right option must not stand out by length */
    const wrongMax = Math.max(...next.choose!.options.filter((o) => !o.right).map((o) => o.text.length));
    expect(right[0].text.length).toBeLessThanOrEqual(wrongMax * 1.15);
    expect(next.choose!.options.find((o) => /whether green is right/.test(o.text))!.why).toContain("The colour is your call");
    expect(next.follow?.you).toBe(FIX_ASK);
    expect(next.follow?.reply).toEqual(CORRECTED_LINES);
  });

  it("keeps everything the report had right when it gives the corrected one", () => {
    for (const k of ["s-2", "s-3", "s-4", "s-6"]) expect(CORRECTED_LINES, k).toContain(report(k));
    for (const k of ["s-1", "s-5", "s-7"]) expect(CORRECTED_LINES, k).not.toContain(report(k));
    /* decisions straight after the overall line, for the board; the right lines keep their order */
    expect(CORRECTED_LINES[1]).toMatch(/^Overall: red\./);
    expect(CORRECTED_LINES[2]).toMatch(/^Decisions needed for the board: /);
    expect(CORRECTED_LINES.slice(3).filter((l) => REPORT_LINES.some((r) => r.text === l))).toEqual(["s-2", "s-3", "s-4", "s-6"].map(report));
    expect(FIX_ASK).toContain("Put the decisions needed straight after the overall line, for the board");
    const text = CORRECTED_LINES.join("\n");
    expect(text).not.toMatch(/green|within budget|none this week|80,700/);
    expect(text).toContain("Overall: red.");
    expect(text).toContain(`Budget: forecast ${pounds(FORECAST_RIGHT)} against ${pounds(BUDGET)}, ${pounds(OVER)} over`);
    expect(text).toContain(`approve or refuse the ${pounds(CHANGE_ORDER)} cabling change order by Monday 21 December, or work stops`);
    for (const t of ["change nothing else", "Overall is red", pounds(FORECAST_RIGHT), "Monday 21 December"]) expect(FIX_ASK, t).toContain(t);
  });

  it("proves with new situations, not the practice's", () => {
    const p = block.prove.map((q) => strings(q).join(" ")).join("\n");
    for (const f of ["cabling", "office move", "furniture", "£", "6,400", "84,000", "January", "Penmoyle", "change order"]) expect(p, f).not.toContain(f);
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

  it("keeps the house rules, its own company, no pronouns for anyone, and no library number", () => {
    expect(all.includes(String.fromCharCode(0x2014)), "no em-dash").toBe(false);
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(all).not.toContain(String.fromCharCode(92));
    expect(all).not.toMatch(/your firm|\bfirms?\b|rubric|Marlow Fenwick|Core \d of/i);
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b313\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)|in seconds|in minutes|faster|quicker/i);
    expect(all).not.toMatch(/\balways\b/i);
    expect(all).not.toMatch(/(^|[\s(])'[A-Z]/m);
    expect(strings([M, FIX_ASK, CORRECTED_LINES]).join("\n")).not.toMatch(/\b(she|her|hers|herself|he|him|his|himself)\b/i);
    expect(M.sim?.company).toBe(COMPANY);
  });
});
