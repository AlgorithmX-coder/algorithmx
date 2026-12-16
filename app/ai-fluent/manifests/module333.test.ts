import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { factsFor } from "@/app/ai-fluent/toolFacts";
import { LIBRARY } from "@/app/ai-fluent/library/catalogue";
import {
  COLD_CLAIMED,
  COLD_HOURS,
  CORRECTED_LINES,
  DAYS,
  DRAFT_LINES,
  DROPS,
  DROP_HEIGHT,
  FIX_ASK,
  FIXED_COLD,
  FLUENT_MODULE_333,
  HOT_HOURS,
  ON_SALE,
  PRICE,
  SIZE,
  STORY_LINES,
  TEST_ROWS,
} from "./module333";

/* Module 333: one story into a week of posts (the account, the evidence
 * with the story, one point a day, drift), the advertising rules (who
 * writes them and what they cover, CAP Code 3.7, 3.11, 3.44), pictures made
 * with AI (the ASA's advice, in its own strength), the per-tool block on
 * files and the key card; five posts with three planted faults (a stretched
 * figure, a survey nobody ran, a review nobody wrote). */

const M = FLUENT_MODULE_333;
const block = M.tracks.general!;
const P = practisesOf(block)[0] as CheckRunPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const all = strings([M.learn, block, M.promise, M.title, M.practiseLine, M.quickRef]).join("\n");
const doc = (id: string) => P.docs.find((d) => d.id === id)!;
const step = (id: string) => P.steps.find((s) => s.id === id)!;
const draft = (key: string) => DRAFT_LINES.find((l) => l.key === key)!.text;
const cards = M.learn.flatMap((L) => (L.kind === "cards" ? (L.cards ?? []) : []));
const card = (t: string) => cards.find((c) => c.title === t)!;
const ABOUT = "https://www.asa.org.uk/about-asa-and-cap/about-regulation/about-the-asa-and-cap.html";
const SCOPE = "https://www.asa.org.uk/type/non_broadcast/code_folder/scope-of-the-code.html";
const CAP3 = "https://www.asa.org.uk/type/non_broadcast/code_section/03.html";
const AI = "https://www.asa.org.uk/advice-online/use-of-generative-artificial-intelligence-ai.html";
const CMA = "https://www.gov.uk/government/publications/fake-reviews/short-guide-for-businesses-publishing-consumer-reviews-and-complying-with-consumer-protection-law";
const PLANTED = ["w-2", "h-1", "f-2"];

describe("AI Fluent 333, Publish without regret", () => {
  it("matches its picker card, and names no job", () => {
    const row = LIBRARY.find((r) => r.n === 333)!;
    expect({ title: M.title, minutes: M.minutes, promise: M.promise }).toEqual({ title: row.title, minutes: row.minutes, promise: row.promise });
    expect(row.available).toBe(true);
    expect(M.title).not.toMatch(/marketer|copywriter|social media manager/i);
  });

  it("teaches every word of its title and promise", () => {
    const learn = strings(M.learn).join("\n");
    expect(learn).toMatch(/Publish without regret/);
    expect(learn).toMatch(/Turn one story into a week of posts/);
    expect(learn).toMatch(/The rules every post is checked against/);
    expect(learn).toMatch(/advertising rules/);
    /* a promise we can keep: each claim checked, never "pass" */
    expect(M.promise).toBe("Turn one story into a week of posts, each claim checked against the advertising rules.");
    expect(all).not.toMatch(/\bpass(es)? the advertising rules/);
  });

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

  it("says who writes each source and what it is: a code that is not law, and advice that does not bind", () => {
    expect(card("Who writes the rules").sources!.map((s) => s.href)).toEqual([ABOUT, SCOPE]);
    expect(card("Who writes the rules").body).toMatch(/independent advertising regulator/);
    expect(card("Who writes the rules").body).toMatch(/sister organisation, writes the Advertising Codes/);
    expect(card("Who writes the rules").body).toMatch(/does not have the force of law/);
    for (const t of ["Prove it first", "Do not stretch it"]) expect(card(t).sources!.map((s) => s.href), t).toEqual([CAP3]);
    expect(card("Real reviews only").sources!.map((s) => s.href)).toEqual([CAP3, AI, CMA]);
    /* fake reviews are not only a code matter: the CMA's guidance on consumer protection law */
    expect(card("Real reviews only").body).toMatch(/The CMA's guidance on consumer protection law says businesses must not write fake reviews, or have others write them/);
    expect(step("review").why).toMatch(/The CMA's guidance on consumer protection law says businesses must not write fake reviews/);
    expect(card("Real reviews only").sources!.find((s) => s.href === CMA)!.label).toMatch(/guidance on consumer protection law/);
    expect(all).not.toMatch(/fine|penalt/i);
    /* the lab has used the lid; customers have not */
    expect(FIX_ASK).toMatch(/no customer has the Seal lid yet/);
    expect(all).not.toMatch(/nobody has used/i);
    /* plain words for the scope */
    expect(card("Who writes the rules").body).toMatch(/its own website and its own unpaid pages online, such as its social pages/);
    for (const t of ["A picture is a claim", "Saying it is AI-made", "A label does not fix it", "Advice, not a rule"]) expect(card(t).sources!.map((s) => s.href), t).toEqual([AI]);
    expect(card("Advice, not a rule").body).toMatch(/does not bind CAP or the ASA/);
    /* labels say what each page is */
    const labels = cards.flatMap((c) => c.sources ?? []).map((s) => s.label);
    for (const l of labels.filter((l) => /CAP Code/.test(l))) expect(l).toMatch(/a code for marketers, not law/);
    for (const l of labels.filter((l) => /generative AI/.test(l))) expect(l).toMatch(/advice.*not binding/);
    /* the advice is never called a rule or the law */
    expect(all).not.toMatch(/ASA('s)? (rule|law)|advice (says|requires) you must|by law/i);
    /* our own account rule carries no official link */
    expect(card("Which account").sources).toBeUndefined();
  });

  it("keeps each source's own strength: must only where the code says must", () => {
    expect(card("Prove it first").body).toMatch(/Before a post goes out, you must hold documentary evidence/);
    expect(card("Do not stretch it").body).toMatch(/must not mislead by exaggerating what a product can do/);
    expect(card("Real reviews only").body).toMatch(/must not contain fake consumer reviews/);
    expect(card("Real reviews only").body).toMatch(/advertisers should not use AI-generated consumer reviews/);
    /* the advice on AI pictures: may, unlikely, unless */
    expect(card("A picture is a claim").body).toMatch(/may be treated as a visual claim/);
    expect(card("Saying it is AI-made").body).toMatch(/would be unlikely to require an ad to say it contains AI-made content, unless leaving that out would on its own be likely to materially mislead/);
    expect(card("A label does not fix it").body).toMatch(/is unlikely to be enough to undo the overall impression/);
    for (const t of ["Saying it is AI-made", "A label does not fix it"]) expect(card(t).body, t).not.toMatch(/\bmust\b/);
    expect(all).not.toMatch(/must (say|label|disclose)/i);
  });

  it("follows the account rule: the company gave the tool, and nothing secret, health, pay or bank", () => {
    expect(P.scene).toContain("Your company gave you {{tool}} at work");
    expect(card("Which account").body).toMatch(/A personal account, free or paid: nothing from work/);
    expect(card("Which account").body).toMatch(/Not sure which you are in: treat it as personal/);
    expect(strings(P).join("\n")).not.toMatch(/sort code|account number|bank|salary|diagnos|medical|password/i);
  });

  it("keeps button steps in the per-tool block, with a line for every tool", () => {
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

  it("gets the size of each fault right", () => {
    expect(COLD_CLAIMED).toBe(2 * COLD_HOURS);
    expect(TEST_ROWS.find((r) => r.key === "r-cold")!.cells[1]).toBe(`Below 8°C after ${COLD_HOURS} hours`);
    expect(draft("w-2")).toContain(`${COLD_CLAIMED} hours`);
    expect(step("stretch").why).toMatch(/twice what was tested/);
    expect(step("stretch").why).toContain(`${COLD_HOURS} hours only`);
    const q = block.prove[0];
    if (q.kind !== "choose") throw new Error("choose");
    expect(q.options[q.answer]).toMatch(/Twice the tested time/);
    expect(q.why).toMatch(/48 hours is twice the 24 the test showed: a whole extra day/);
  });

  it("puts every date a check rests on on screen: the posts run before the lid goes on sale", () => {
    const story = strings(doc("story")).join("\n");
    expect(story).toContain(`goes on sale on ${ON_SALE}`);
    expect(story).toContain("Monday 22 to Friday 26 February");
    expect(strings(doc("reply").lines).join("\n")).toContain("Friday 26 February");
    expect(step("review").why).toContain(ON_SALE);
    expect(draft("f-2")).toMatch(/Sam, Keswick/);
    /* 2027: 22 February and 1 March are Mondays */
    expect(new Date(Date.UTC(2027, 1, 22)).getUTCDay()).toBe(1);
    expect(new Date(Date.UTC(2027, 2, 1)).getUTCDay()).toBe(1);
  });

  it("plants exactly three faults, each in a different post and place; every other claim is in the evidence folder", () => {
    /* the folder: the product sheet and the test report, never only Nia's email */
    const sheetAt = STORY_LINES.findIndex((l) => l.h);
    const folder = [...STORY_LINES.slice(sheetAt + 1).map((l) => l.text), ...strings(doc("tests"))].join("\n");
    const tabs = folder;
    const tie: Record<string, string[]> = {
      "m-1": ["1 March"],
      "m-2": ["open it with one hand, close it with one click"],
      "t-1": [`${DROPS} times from ${DROP_HEIGHT} onto concrete`],
      "t-2": ["No leaks"],
      "t-3": [],
      "w-1": [`after ${HOT_HOURS} hours`],
      "h-2": [SIZE, PRICE],
      "f-1": [ON_SALE, "on our website"],
      "f-3": [],
    };
    for (const [k, ts] of Object.entries(tie)) for (const t of ts) expect(tabs.toLowerCase(), `${k}: ${t}`).toContain(t.toLowerCase());
    expect(Object.keys(tie).sort()).toEqual(DRAFT_LINES.map((l) => l.key).filter((k) => !PLANTED.includes(k)).sort());
    /* the faults, against the tabs */
    expect(tabs).not.toMatch(/48|survey|9 out of 10|Sam|Helvellyn|review/i);
    const days = PLANTED.map((k) => DRAFT_LINES.find((l) => l.key === k)!.day);
    expect(new Set(days).size).toBe(3);
    const place = (k: string) => DRAFT_LINES.filter((l) => l.day === DRAFT_LINES.find((x) => x.key === k)!.day).findIndex((l) => l.key === k);
    expect(new Set(PLANTED.map(place)).size).toBeGreaterThan(1);
  });

  it("keeps every number in the posts findable in a tab, except the planted ones", () => {
    const tabs = [...strings(doc("story")), ...strings(doc("tests"))].join("\n");
    const facts = (s: string) => [
      ...(s.match(/£\d+/g) ?? []),
      ...(s.match(/\b\d+(\.\d+)? (hours|times|metres|ml)\b/g) ?? []),
      ...(s.match(/\b\d{1,2} (February|March)\b/g) ?? []),
    ];
    let n = 0;
    for (const l of DRAFT_LINES) {
      if (PLANTED.includes(l.key)) continue;
      for (const f of facts(l.text)) { n++; expect(tabs, `${f} in ${l.key}`).toContain(f); }
    }
    /* the corrected posts too; the day headings come from the range in the ask */
    for (const line of CORRECTED_LINES.filter((l) => !l.endsWith(":"))) for (const f of facts(line)) expect(tabs, `${f} in "${line}"`).toContain(f);
    expect(n).toBeGreaterThanOrEqual(7);
  });

  it("asks for each fault where it can be seen", () => {
    for (const st of P.steps) if (st.pick) for (const k of st.pick.right) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
    for (const st of P.steps) if (st.pick) expect(st.view, st.id).toBe(st.pick.doc);
    expect(step("stretch").pick!.right).toEqual(["w-2"]);
    expect(step("proof").pick!.right).toEqual(["h-1"]);
    expect(step("review").pick!.right).toEqual(["f-2"]);
    /* the wrong-pick notes point at lines that really are right */
    for (const st of P.steps) for (const k of Object.keys(st.pick?.wrong ?? {})) expect(PLANTED, `${st.id} ${k}`).not.toContain(k);
  });

  it("makes the right next step fixed, checked posts with the evidence kept, never posting as they are", () => {
    const next = step("next");
    const right = next.choose!.options.filter((o) => o.right);
    expect(right).toHaveLength(1);
    expect(right[0].text).toMatch(/check every claim against the test report and the product sheet/);
    expect(right[0].text).toMatch(/keep that evidence before anything is posted/);
    expect(next.follow?.you).toBe(FIX_ASK);
    expect(next.follow?.reply).toEqual(CORRECTED_LINES);
  });

  it("keeps everything the posts had right when it gives the corrected ones", () => {
    for (const l of DRAFT_LINES) if (!PLANTED.includes(l.key)) expect(CORRECTED_LINES, l.key).toContain(l.text);
    for (const d of DAYS) expect(CORRECTED_LINES).toContain(`${d}:`);
    expect(CORRECTED_LINES).toContain(FIXED_COLD);
    expect(FIXED_COLD).toContain(`${COLD_HOURS} hours`);
    const out = CORRECTED_LINES.join("\n");
    expect(out).not.toMatch(/48|9 out of 10|Sam, Keswick/);
    /* nothing else changed: draft lines in order, with only the three faults handled */
    expect(CORRECTED_LINES.filter((l) => !l.endsWith(":")).length).toBe(DRAFT_LINES.length - 2);
    for (const t of [`${COLD_HOURS} hours`, "9 out of 10", "review", "change nothing else"]) expect(FIX_ASK, t).toContain(t);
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
    expect(answers.size).toBeGreaterThan(2);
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
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b333\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)|required by law/i);
    expect(M.sim?.company).toBe("Tarnbeck Outdoor");
    expect(STORY_LINES.length).toBeGreaterThan(4);
    for (const a of all.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []) expect(a).toMatch(/\.example$/);
  });
});
