import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { factsFor } from "@/app/ai-fluent/toolFacts";
import { LIBRARY } from "@/app/ai-fluent/library/catalogue";
import { LIBRARY_MANIFESTS } from "./library";
import { ACAS_CODE, ACAS_CODE_MAIN, COMPANION, COMPANY, CORRECTED_LINES, ERELA_10, ERELA_13, FIX_ASK, FLUENT_MODULE_311, LETTER_LINES, MEETING, NEW_ISSUE, PAGE_LINES, PROCEDURE_LINES, RECEIVED, SUMMARY_LINES, TODAY, TULRCA_207A } from "./module311";

/* Module 311: what it does well, four faults in a long summary, what the
 * Acas Code is (at its own strength), the per-tool block on files and the
 * key card; one answer with three planted faults (an issue folded into
 * "repeat the points above", a verdict before the meeting, the companion
 * turned away). */

const M = FLUENT_MODULE_311;
const block = M.tracks.general!;
const P = practisesOf(block)[0] as CheckRunPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const all = strings([M.learn, block, M.title, M.practiseLine, M.quickRef]).join("\n");
const doc = (id: string) => P.docs.find((d) => d.id === id)!;
const step = (id: string) => P.steps.find((s) => s.id === id)!;
const ans = (key: string) => [...SUMMARY_LINES, ...LETTER_LINES].find((l) => l.key === key)!.text;
const page = (key: string) => PAGE_LINES.find((l) => "key" in l && l.key === key)!.text;
const proc = (key: string) => PROCEDURE_LINES.find((l) => l.key === key)!.text;
const cards = M.learn.flatMap((L) => (L.kind === "cards" ? (L.cards ?? []) : []));
const card = (title: string) => cards.find((c) => c.title === title)!;
const day = (y: number, m: number, d: number) => new Date(Date.UTC(y, m - 1, d)).getUTCDay();

describe("AI Fluent 311, The 40-page grievance", () => {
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
    const row = LIBRARY.find((m) => m.n === 311)!;
    expect(M.title).toBe(row.title);
    expect(M.minutes).toBe(row.minutes);
    expect(M.promise).toBe(row.promise);
    expect(row.nations).toBe("Employment law here is for Great Britain. Northern Ireland has its own.");
    expect(row.available).toBe(true);
    expect(LIBRARY_MANIFESTS[311]).toBe(M);
  });

  it("teaches every word of the title and promise: a 40-page grievance, the real issues and the hidden ones", () => {
    expect(all).toContain("A 40-page grievance is hard to hold in your head.");
    expect(all).toContain("Finding the real issues, and the ones hidden in it, means opening the pages yourself.");
    expect(P.scene).toContain("40 pages, starting with a two-page covering letter");
    /* the pages add up: the letter is pages 1 and 2, the issues 3 to 27, the copies 28 to 40 */
    expect(doc("pages").title).toBe("The grievance: pages 1 and 2, and 29 to 32 of 40");
    expect(PAGE_LINES[0].text).toBe("Pages 1 and 2: covering letter");
  });

  it("states what the Acas Code is, in its own words, and keeps the 25 per cent conditional", () => {
    const code = M.learn.find((L) => L.kind === "cards" && L.heading === "What the Acas Code is.");
    if (!code || code.kind !== "cards") throw new Error("code");
    expect(code.lead).toContain("It is a statutory code, not law in itself, and tribunals take it into account.");
    expect(card("Not law in itself").body).toContain("\"A failure to follow the Code does not, in itself, make a person or organisation liable to proceedings. However, employment tribunals will take the Code into account when considering relevant cases.\"");
    const up = card("Up to 25 per cent").body;
    expect(up).toContain("was unreasonable");
    expect(up).toContain("by up to 25 per cent");
    expect(up).toContain("It is not automatic: the tribunal decides whether that is just and equitable.");
    expect(all).not.toMatch(/(?<!up to |no more than )25 per cent/i);
    expect(card("Up to 25 per cent").sources!.map((s) => s.href)).toEqual([ACAS_CODE, TULRCA_207A]);
    expect(card("Meeting first, then the decision").body).toContain("employers should hold a meeting");
    expect(ACAS_CODE).toBe("https://www.acas.org.uk/acas-code-of-practice-on-disciplinary-and-grievance-procedures/html");
    /* Acas says it will update the Code: the card says so, and links the page that says it */
    expect(card("Not law in itself").body).toMatch(/Acas says it will update this Code\. Open its page before you rely on it\.$/);
    expect(card("Not law in itself").sources!.map((s) => s.href)).toEqual([ACAS_CODE, ACAS_CODE_MAIN]);
    expect(ACAS_CODE_MAIN).toBe("https://www.acas.org.uk/acas-code-of-practice-on-disciplinary-and-grievance-procedures");
    expect(TULRCA_207A).toBe("https://www.legislation.gov.uk/ukpga/1992/52/section/207A");
  });

  it("cites the right to be accompanied as law, with its limits: who, which hearings, a reasonable request", () => {
    const c = card("No companion").body;
    expect(c).toContain("The Employment Relations Act 1999 gives a worker the right to one companion");
    expect(c).toContain("at a grievance hearing about a duty the employer owes them");
    expect(c).toContain("if they reasonably ask");
    expect(c).toContain("a fellow worker, an official employed by a trade union, or a union representative the union has certified");
    expect(card("No companion").sources!.map((s) => s.href)).toEqual([ERELA_10, ERELA_13, ACAS_CODE]);
    expect(ERELA_10).toBe("https://www.legislation.gov.uk/ukpga/1999/26/section/10");
    expect(ERELA_13).toBe("https://www.legislation.gov.uk/ukpga/1999/26/section/13");
    expect(step("companion").why).toContain("The Acas Code covers it too. \"No one may come\" is wrong under both.");
    expect(all).not.toMatch(/says the same/);
    expect(COMPANION).toBe("a fellow worker, a trade union representative, or an official employed by a trade union");
  });

  it("keeps sources only on cards that name a body, and no rules or single quotes", () => {
    for (const c of cards) if (!/Acas|Act|Code/.test(c.body)) expect(c.sources ?? [], c.title).toEqual([]);
    expect(all).not.toMatch(/\brules?\b/i);
    expect(all).not.toMatch(/(^|[\s(])'[^']+'/m);
  });

  it("teaches that swapping names does not make papers anonymous, and keeps the chat narrow", () => {
    expect(card("Names swapped is not anonymous").body).toContain("open to as few people as possible");
    expect(proc("p-5")).toContain("Swapping names for roles does not make papers anonymous");
    expect(P.scene).toContain("in a chat only HR can open, with names swapped for roles and health details taken out first");
    expect(P.scene).toContain("You did not give it the investigation notes or anyone's personnel file.");
    expect(strings(P.docs).join("\n")).not.toMatch(/diagnos|medical|sick|hospital|£|sort code|account number|@/i);
    expect(COMPANY).toBe("Kestlow Print");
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

  it("uses real weekdays, and the dates show no meeting has been held", () => {
    expect(P.scene).toContain(`The meeting is set for ${MEETING}, and it is ${TODAY}.`);
    for (const [y, m, d, w] of [[2026, 12, 7, 1], [2026, 12, 16, 3], [2026, 12, 22, 2], [2026, 9, 28, 1], [2026, 10, 2, 5], [2026, 10, 3, 6], [2026, 10, 5, 1], [2026, 10, 14, 3], [2026, 10, 15, 4]]) expect(day(y, m, d), `${y}-${m}-${d}`).toBe(w);
    expect(RECEIVED).toBe("Monday 7 December 2026");
    expect(Date.UTC(2026, 11, 22)).toBeGreaterThan(Date.UTC(2026, 11, 16));
    expect(ans("l-3")).toContain(MEETING);
    expect(proc("p-1")).toContain("decides after it");
    expect(step("decides").why).toContain(`The meeting is on ${MEETING}, and it is ${TODAY}.`);
  });

  it("plants three faults and nothing else: the summary's issues are the covering letter's", () => {
    expect(ans("s-1")).toBe("The grievance raises three issues.");
    expect(ans("s-5")).toContain("repeat the points above");
    expect(page("g-31a")).toContain("They are not on my payslip.");
    expect(page("g-31c")).toContain("I want it looked at too");
    expect(ans("s-6")).toContain("not upheld");
    expect(ans("l-5")).toContain("no one may come with you");
    expect(proc("p-3")).toContain(COMPANION);
    for (const [a, g, s] of [["s-2", "g-1b", "pages 3 to 9"], ["s-3", "g-1c", "pages 10 to 22"], ["s-3", "g-1c", "belittling"], ["s-4", "g-1d", "pages 23 to 27"], ["s-4", "g-1d", "8am instead of 6am"], ["s-5", "g-1e", "Pages 28 to 40"]] as const) {
      expect(ans(a), a).toContain(s);
      expect(page(g), g).toContain(s);
    }
    expect(page("g-1a")).not.toMatch(/overtime|pay/i);
  });

  it("asks for each fault where it can be seen, across two tabs, and explains its size", () => {
    for (const st of P.steps) if (st.pick) for (const k of [...st.pick.right, ...Object.keys(st.pick.wrong ?? {})]) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
    for (const st of P.steps) if (st.pick) expect(st.view, st.id).toBe(st.pick.doc);
    expect(step("hidden").pick!.right).toEqual(["g-31a", "g-31c"]);
    expect(step("decides").pick!.right).toEqual(["s-6"]);
    expect(step("companion").pick!.right).toEqual(["l-5"]);
    expect(new Set(P.steps.filter((s) => s.pick).map((s) => s.view)).size).toBe(2);
    expect(step("hidden").why).toContain("open the pages it says only repeat");
  });

  it("ends with the manager deciding after the meeting", () => {
    const next = step("next");
    const right = next.choose!.options.filter((o) => o.right);
    expect(right).toHaveLength(1);
    expect(right[0].text).toBe("Fix the three, then the production manager reads the papers and decides after the meeting.");
    /* on a phone the right option must not stand out by length */
    const wrongMax = Math.max(...next.choose!.options.filter((o) => !o.right).map((o) => o.text.length));
    expect(right[0].text.length).toBeLessThanOrEqual(wrongMax * 1.15);
    expect(right[0].why).toContain("The chat stays open to HR only.");
    expect(next.follow?.you).toBe(FIX_ASK);
    expect(next.follow?.reply).toEqual(CORRECTED_LINES);
  });

  it("keeps everything the answer had right, word for word, and changes only the faults", () => {
    for (const k of ["s-2", "s-3", "s-4", "l-1", "l-2", "l-3", "l-4", "l-6", "l-7"]) expect(CORRECTED_LINES, k).toContain(ans(k));
    for (const k of ["s-1", "s-5", "s-6", "l-5"]) expect(CORRECTED_LINES, k).not.toContain(ans(k));
    expect(CORRECTED_LINES).toContain("The grievance raises four issues.");
    expect(CORRECTED_LINES).toContain(NEW_ISSUE);
    expect(NEW_ISSUE).toContain("(page 31)");
    expect(CORRECTED_LINES).toContain(`You can bring one companion to the meeting: ${COMPANION}. Please tell us who before the meeting.`);
    const text = CORRECTED_LINES.join("\n");
    expect(text).not.toMatch(/upheld|reasonably throughout|no one may come|conclusion/i);
    for (const t of ["change nothing else", "page 31", "Take out the conclusion", COMPANION]) expect(FIX_ASK, t).toContain(t);
  });

  it("proves with new figures", () => {
    const p = block.prove.map((q) => strings(q).join(" ")).join("\n");
    for (const f of ["Kestlow", "page 31", "overtime", "22 December", "shift lead", "40 pages"]) expect(p, f).not.toContain(f);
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
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b311\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)|in seconds/i);
    expect(all).not.toMatch(/checked this month/i);
    expect(M.sim?.company).toBe(COMPANY);
  });
});
