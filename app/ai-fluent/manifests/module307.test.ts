import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { factsFor } from "@/app/ai-fluent/toolFacts";
import { AYINDE, AYINDE_LINES, CHECK_LINES, CORRECTED_LINES, DENTON, DENTON_24, DENTON_26, DENTON_28, DENTON_LINES, FAKE, FAKE_NAME, FIX_ASK, FLUENT_MODULE_307, LIST_LINES, PROMPT, WRONG_26 } from "./module307";

/* Module 307: what the courts have said (Ayinde, Munir), what the SRA's
 * warning notice says (guidance on the Code of Conduct), four checks for
 * every authority, the per-tool block on files and the key card; one
 * authority list with three planted faults (an invented case, a quote
 * turned round, a real case for the wrong point). */

const M = FLUENT_MODULE_307;
const block = M.tracks.general!;
const P = practisesOf(block)[0] as CheckRunPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const all = strings([M.learn, block, M.promise, M.title, M.practiseLine, M.quickRef]).join("\n");
const doc = (id: string) => P.docs.find((d) => d.id === id)!;
const step = (id: string) => P.steps.find((s) => s.id === id)!;
const item = (key: string) => LIST_LINES.find((l) => l.key === key)!;
const cards = M.learn.flatMap((L) => (L.kind === "cards" ? (L.cards ?? []) : []));
const card = (t: string) => cards.find((c) => c.title === t)!;
const AY = "https://caselaw.nationalarchives.gov.uk/ewhc/admin/2025/1383";
const MU = "https://caselaw.nationalarchives.gov.uk/ukut/iac/2026/81";
const SRA = "https://www.sra.org.uk/solicitors/guidance/misuse-ai/";
/* The one sentence where "rules" is right: the Code of Conduct is the rules,
 * the notice is guidance on it. Nowhere else is guidance called a rule. */
const SRA_LEAD = "It is guidance on the Code of Conduct";

describe("AI Fluent 307, Does this case exist?", () => {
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

  it("matches the catalogue: title, minutes, promise, and the courts it is written for", () => {
    expect(M.title).toBe("Does this case exist?");
    expect(M.minutes).toBe(25);
    expect(M.promise).toBe("Check every authority before it goes near a court.");
    const intro = M.learn[0];
    if (intro.kind !== "intro") throw new Error("intro");
    expect(intro.lead).toContain("Written for the courts of England and Wales.");
  });

  it("says who each source is for and what it is, with its own link, and never calls guidance a rule", () => {
    const courts = M.learn[1];
    const sra = M.learn[2];
    if (courts.kind !== "cards" || sra.kind !== "cards") throw new Error("cards");
    expect(courts.lead).toMatch(/Two judgments, for lawyers who put work before the courts and tribunals of England and Wales/);
    expect(courts.cards!.map((c) => (c.sources ?? []).map((s) => s.href))).toEqual([[AY], [AY], [MU], [MU]]);
    expect(sra.lead).toMatch(/A warning notice for everyone the SRA regulates, published 17 August 2026/);
    expect(sra.lead).toContain(SRA_LEAD);
    expect(sra.cards!.map((c) => (c.sources ?? []).map((s) => s.href))).toEqual([[SRA], [SRA], [SRA, MU]]);
    /* "rule" only inside the court's own words in Denton (CPR 3.9) */
    const court = [...DENTON_LINES.map((l) => l.text), DENTON_26, WRONG_26, DENTON_28];
    expect(court.reduce((t, c) => t.split(c).join(""), all)).not.toMatch(/\brules?\b/i);
    /* the SRA line, narrowed to its scenario: false citations before a court */
    expect(card("Accountable, however it was made").body).toContain("For false citations put before a court, the SRA says relying on an AI's output would not be a suitable defence.");
    /* Munir [21] both ways, then the company rule; no product is approved by it */
    const papers = card("Client papers: approved tools only").body;
    /* fact check 16 December: the SRA's later notice ties the risk to the provider's terms and settings */
    expect(papers).toMatch(/depending on the provider's terms, settings and technical architecture/);
    expect(papers).toMatch(/a closed tool such as Microsoft Copilot can summarise without the risks of an open tool such as ChatGPT/);
    expect(papers.endsWith("Client papers: only the tool your company approved.")).toBe(true);
    expect(step("quote").why).toMatch(/A small change turned the point round/);
    expect(all).not.toMatch(/one word/i);
  });

  it("puts the courts' and the SRA's words as they wrote them", () => {
    const text = cards.map((c) => c.body).join("\n");
    expect(text).toMatch(/not capable of conducting reliable legal research/);
    expect(text).toMatch(/cite sources that do not exist/);
    expect(text).toMatch(/exists, can be found from its citation, and supports the point it is cited for/);
    expect(text).toMatch(/likely to be more culpable/);
    expect(text).toMatch(/genuine, relevant, has a verifiable citation, and advances the argument/);
    expect(text).toMatch(/AI has no separate legal personality/);
    expect(text).toMatch(/privilege may be permanently waived/);
    expect(card("The citation is that case").body).toMatch(/business rates/);
    expect(card("Not reliable for research").body).toMatch(/freely available tools such as ChatGPT/);
  });

  it("checks a case still stands, and keeps the count of checks at four (fact check 16 December)", () => {
    const four = M.learn.find((L) => L.kind === "cards" && L.heading === "Four checks for every authority.");
    if (!four || four.kind !== "cards") throw new Error("four");
    expect(four.cards).toHaveLength(4);
    const stands = card("It says that, and still stands");
    expect(stands.body).toContain("Then check it has not been appealed or overruled. Find Case Law says some appeal judgments may not be on it.");
    expect(stands.sources!.map((s) => s.href)).toContain("https://caselaw.nationalarchives.gov.uk/courts-and-coverage");
    /* only searching one service is not enough to drop a case: the scenario says both came back empty */
    const q = block.prove.find((x) => x.kind === "choose" && /neat neutral citation/.test(x.scenario ?? ""));
    expect(q && q.kind === "choose" && q.scenario).toContain("and your law reports database has nothing either");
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

  it("follows the account rule: only the legal question goes in, no client papers", () => {
    expect(P.scene).toContain("You gave {{tool}} only the legal question, no client papers");
    expect(M.quickRef).toMatch(/Client papers: only in the tool your company approved for them/);
    expect(strings(P).join("\n")).not.toMatch(/sort code|account number|diagnos|medical|@/i);
  });

  it("quotes Denton word for word, and plants exactly three faults in the list", () => {
    expect(DENTON).toBe("Denton v TH White Ltd [2014] EWCA Civ 906");
    expect(AYINDE).toBe("R (Ayinde) v Haringey LBC [2025] EWHC 1383 (Admin)");
    /* the judgment's own words, as read on the National Archives */
    expect(DENTON_24).toBe("A judge should address an application for relief from sanctions in three stages.");
    expect(DENTON_26).toBe("Triviality is not part of the test described in the rule.");
    expect(DENTON_28.startsWith("If a judge concludes that a breach is not serious or significant, then relief from sanctions will usually be granted")).toBe(true);
    for (const [k, t] of [["d-24", DENTON_24], ["d-26", DENTON_26], ["d-28", DENTON_28]]) expect(DENTON_LINES.find((l) => l.key === k)!.text, k).toContain(t);
    /* fact check 16 December: [24] keeps the court's sentence on the first stage and the third stage, and every cut shows */
    const d24 = DENTON_LINES.find((l) => l.key === "d-24")!.text;
    expect(d24).toContain("If the breach is neither serious nor significant, the court is unlikely to need to spend much time on the second and third stages. The second stage is to consider why the default occurred. The third stage is to evaluate");
    for (const l of [...DENTON_LINES, ...AYINDE_LINES]) expect(l.text, l.key).toContain("[...]");
    /* right: [24] whole, [28] cut short but every word in the judgment */
    expect(item("a-24").text).toContain(`"${DENTON_24}"`);
    const q28 = item("a-28").text.match(/"([^"]+)"/)![1];
    expect(DENTON_28.startsWith(q28)).toBe(true);
    /* fault 1: one word changed in [26] */
    expect(item("a-26").text).toContain(WRONG_26);
    expect(item("a-26").text).not.toContain(DENTON_26);
    /* fault 2: the invented case, which your checks could not find */
    expect(item("a-fake").text).toContain(FAKE);
    expect(CHECK_LINES.find((l) => l.key === "c-fake")!.text).toMatch(/no case of that name, and no judgment at \[2019\] EWCA Civ 2241/);
    /* fault 3: Ayinde is real, but [2] is about the Hamid jurisdiction */
    expect(item("a-ayinde").text).toContain(AYINDE);
    expect(item("a-ayinde").text).toMatch(/relief from sanctions/);
    expect(strings(AYINDE_LINES).join("\n")).toMatch(/Hamid jurisdiction/);
    expect(strings(AYINDE_LINES).join("\n")).not.toMatch(/relief from sanctions/);
    expect(PROMPT).toMatch(/with the paragraph and a short quote for each/);
  });

  it("asks for each fault where it can be seen, and explains it", () => {
    for (const st of P.steps) if (st.pick) for (const k of st.pick.right) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
    for (const st of P.steps) if (st.pick) expect(st.view, st.id).toBe(st.pick.doc);
    expect(step("exists").pick!.right).toEqual(["a-fake"]);
    expect(step("exists").why).toContain("[2019] EWCA Civ 2241");
    expect(step("quote").pick!.right).toEqual(["a-26"]);
    expect(step("quote").why).toContain(DENTON_26);
    expect(step("point").pick!.right).toEqual(["a-ayinde"]);
    expect(step("point").why).toMatch(/Hamid jurisdiction/);
  });

  it("makes the right next step a checked, signed-off list, never the tool's word or the court's", () => {
    const next = step("next");
    const right = next.choose!.options.filter((o) => o.right);
    expect(right).toHaveLength(1);
    expect(right[0].text).toMatch(/check each entry against the judgment yourself, then the solicitor with conduct signs it off/);
    expect(right[0].text).toMatch(/signs it off/);
    expect(next.choose!.options.find((o) => /confirm each case is real/.test(o.text))!.why).toMatch(/does not materially reduce the risk/);
    expect(next.follow?.you).toBe(FIX_ASK);
    expect(next.follow?.reply).toEqual(CORRECTED_LINES);
  });

  it("keeps everything the list had right when it gives the corrected list, and adds no case", () => {
    /* the right entries stay word for word */
    for (const k of ["a-24", "a-28"]) expect(CORRECTED_LINES, k).toContain(item(k).text);
    /* the three faults are fixed */
    expect(CORRECTED_LINES).toContain(`${DENTON} at [26]: "${DENTON_26}"`);
    expect(CORRECTED_LINES.join("\n")).not.toContain(WRONG_26);
    expect(CORRECTED_LINES.join("\n")).not.toContain("[2019] EWCA Civ 2241");
    expect(CORRECTED_LINES.join("\n")).not.toContain("[2025] EWHC 1383");
    /* no new authority: every citation left is Denton's */
    expect(CORRECTED_LINES.join("\n").match(/\[\d{4}\][^:]*/g)).toEqual([" [2014] EWCA Civ 906 at [24]", " [2014] EWCA Civ 906 at [26]", " [2014] EWCA Civ 906 at [28]"].map((s) => s.trim()));
    expect(CORRECTED_LINES).toHaveLength(4);
    expect(CORRECTED_LINES[3]).toMatch(/No case added in their place/);
    /* the ask names each fix and says to change nothing else */
    for (const t of [FAKE_NAME, "Ayinde", DENTON_26, "change nothing else", "Do not add any new case"]) expect(FIX_ASK, t).toContain(t);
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
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b307\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)/i);
    expect(M.sim?.company).toBe("Hartwell Pryce Solicitors");
  });
});
