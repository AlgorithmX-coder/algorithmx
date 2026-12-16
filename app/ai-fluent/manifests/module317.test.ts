import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { factsFor } from "@/app/ai-fluent/toolFacts";
import { LIBRARY } from "@/app/ai-fluent/library/catalogue";
import { APPLY_SAID, APPLY_TRUE, COMPANY, CORRECTED_HEAD, CORRECTED_LINES, DIGEST_HEAD, DIGEST_LINES, FIX_ASK, FLUENT_MODULE_317, SOURCE_LINES, UPDATES } from "./module317";

/* Module 317: what legislation.gov.uk explains (status, extent, coming into
 * force, revised text), four questions for every update, the per-tool block
 * on scheduled tasks and the key card; one monthly digest with three planted
 * faults (a Bill as law, a Scotland-only change, a change from 2022 called
 * new). */

const M = FLUENT_MODULE_317;
const block = M.tracks.general!;
const P = practisesOf(block)[0] as CheckRunPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const all = strings([M.learn, block, M.title, M.practiseLine, M.quickRef]).join("\n");
const doc = (id: string) => P.docs.find((d) => d.id === id)!;
const step = (id: string) => P.steps.find((s) => s.id === id)!;
const line = (key: string) => DIGEST_LINES.find((l) => l.key === key)!;
const src = (key: string) => SOURCE_LINES.find((l) => l.key === key)!;
const cards = M.learn.flatMap((L) => (L.kind === "cards" ? (L.cards ?? []) : []));
const card = (t: string) => cards.find((c) => c.title === t)!;
const UL = "https://www.legislation.gov.uk/understanding-legislation";
const status = (s: string) => s.match(/(Applies to us|To watch|Not for us|Not new)\.$/)?.[1];
const fixed = CORRECTED_LINES.slice(1);

describe("AI Fluent 317, What changed, and does it touch us?", () => {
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
    const row = LIBRARY.find((m) => m.n === 317)!;
    expect(M.title).toBe(row.title);
    expect(M.minutes).toBe(row.minutes);
    expect(M.promise).toBe(row.promise);
    expect(row.available).toBe(true);
  });

  it("says who the source is for and what it is, and calls nothing a rule", () => {
    const off = M.learn[1];
    if (off.kind !== "cards") throw new Error("cards");
    expect(off.lead).toMatch(/managed by The National Archives on behalf of HM Government/);
    expect(off.lead).toMatch(/for anyone reading it there/);
    expect(off.lead).toMatch(/It is an explanation, not law and not guidance/);
    /* only the four official cards carry a link, and only to the page read */
    expect(cards.filter((c) => (c.sources ?? []).length > 0).map((c) => c.title)).toEqual(["A Bill is not yet law", "Where it is law", "When it starts", "The text can lag"]);
    for (const c of cards) for (const s of c.sources ?? []) expect(s.href).toBe(UL);
    /* only the catalogue's promise could say "rules"; nothing here does */
    expect(all).not.toMatch(/\brules?\b/i);
  });

  it("follows the page's own words", () => {
    expect(card("A Bill is not yet law").body).toContain("a Bill that has been approved by both the House of Commons and the House of Lords and been given Royal Assent by the Monarch");
    expect(card("Where it is law").body).toContain("the whole of the UK, or one or more of England and Wales; Scotland; and Northern Ireland");
    expect(card("Where it is law").body).toContain("A GB extent is E+W+S");
    expect(card("When it starts").body).toContain("may come into force immediately, on a specific future date, or in stages");
    expect(card("When it starts").body).toContain("'Commencement'");
    /* most sources are regulations: they can start later than the day they are made */
    expect(card("When it starts").body).toMatch(/Statutory Instrument can also start immediately, on a later date, or in stages/);
    /* extent can be wider than where it applies: the page's own example */
    expect(card("Where it is law").body).toContain("an extent of 'England and Wales' that only applies to Wales");
    expect(card("Where is it law?").body).toContain("Check the extent, and where it says it applies");
    expect(M.quickRef).toContain("where it applies");
    /* the figure as the page gives it, and the banner only for Acts */
    expect(card("The text can lag").body).toContain("within three months of them coming into force");
    expect(card("The text can lag").body).toMatch(/For Acts, .*'Changes to Legislation' banner/);
  });

  it("keeps the four questions as our own teaching", () => {
    const four = M.learn[2];
    if (four.kind !== "cards") throw new Error("cards");
    expect(four.cards!.map((c) => c.title)).toEqual(["Is it law yet?", "Where is it law?", "Is it new?", "Who owns it?"]);
    for (const c of four.cards!) expect(c.sources ?? [], c.title).toEqual([]);
  });

  it("keeps button steps in the per-tool block, with a line for every tool", () => {
    const tf = M.learn.find((L) => L.kind === "toolFacts");
    expect(tf && tf.kind === "toolFacts" && tf.topics).toEqual(["schedule"]);
    for (const t of ["copilot", "chatgpt", "claude", "gemini"] as const) expect(factsFor(t, ["schedule"]).length, t).toBeGreaterThanOrEqual(1);
  });

  it("keeps every card to about 60 words, and never repeats its own heading", () => {
    for (const c of cards) {
      expect(words(c.body), c.title).toBeLessThanOrEqual(60);
      expect(c.body.toLowerCase().startsWith(c.title.toLowerCase()), c.title).toBe(false);
    }
  });

  it("follows the account rule: nothing confidential in the scene, company policies only in the company account", () => {
    expect(P.scene).toContain("You gave it only the kind of work you do and where, nothing confidential");
    expect(strings(P).join("\n")).not.toMatch(/sort code|account number|bank|salary|diagnos|medical|@/i);
    const acc = block.prove.find((q) => q.kind === "choose" && /personal account/.test(q.scenario ?? ""));
    expect(acc && acc.kind === "choose" && acc.options[acc.answer]).toBe("Use the company account.");
    expect(COMPANY).toBe("Tollerby Fixings");
  });

  it("shows the month the digest covers on screen", () => {
    expect(P.prompt).toContain("this month, December 2026");
    expect(doc("sources").meta).toContain("Monday 14 December 2026");
    expect(step("new").pick!.wrong!["d-6"]).toContain("made 3 December 2026");
    expect(strings(M).join("\n")).not.toMatch(/30 November/);
  });

  it("says on screen that every update is invented", () => {
    expect(P.task).toContain("Every update here is invented for practice");
    expect(doc("sources").meta).toContain("every update here is invented");
  });

  it("plants three faults and nothing else", () => {
    /* 2: a Bill, presented as law */
    expect(src("s-2").text).toMatch(/Bill\. Second reading/);
    expect(src("s-2").text).toMatch(/if passed/);
    expect(line("d-2").text).not.toMatch(/Bill|if passed/);
    /* 3: law in Scotland only; the digest lost "(Scotland)" */
    expect(src("s-3").text).toMatch(/\(Scotland\).*Extent: S\./);
    expect(new Date(Date.UTC(2026, 11, 14)).getUTCDay()).toBe(1);
    expect(line("d-3").text).not.toMatch(/Scotland/);
    expect(P.scene).toContain("works and sells only in England");
    expect(JSON.stringify(FLUENT_MODULE_317)).not.toMatch(/works only in England|work only in England|working only in England/);
    expect(JSON.stringify(FLUENT_MODULE_317)).not.toMatch(/Act only once/);
    /* 5: in force since 2022; the digest dropped the year */
    expect(src("s-5").text).toContain("In force 1 October 2022");
    expect(line("d-5").text).toMatch(/in force 1 October\. /);
    /* the rest is right: made, GB extent, and the same in-force date as the source */
    /* 3's only fault is where it applies: it has a made date like the others */
    expect(src("s-3").text).toMatch(/made \d+ December 2026\. Extent: S\. Applies in Scotland\./);
    for (const n of ["1", "4", "5", "6"]) expect(src(`s-${n}`).text, n).toContain("Applies in England, Wales and Scotland.");
    for (const n of ["1", "4", "6"]) {
      const s = src(`s-${n}`).text;
      /* made this month, so new this month */
      expect(s, n).toMatch(/UK Statutory Instrument, made \d+ December 2026\. Extent: E\+W\+S\./);
      const date = s.match(/In force (\d+ \w+ 2027)\./)![1];
      expect(line(`d-${n}`).text, n).toContain(`in force ${date}.`);
    }
    for (const l of DIGEST_LINES) expect(status(l.text), l.key).toBe("Applies to us");
  });

  it("gets every count right: the tool's and the true one", () => {
    expect(DIGEST_LINES).toHaveLength(UPDATES);
    expect(SOURCE_LINES).toHaveLength(UPDATES);
    expect(DIGEST_HEAD).toBe(`${UPDATES} changes this month. All ${APPLY_SAID} apply to us.`);
    expect(fixed).toHaveLength(UPDATES);
    expect(fixed.filter((l) => status(l) === "Applies to us")).toHaveLength(APPLY_TRUE);
    expect(fixed.map(status)).toEqual(["Applies to us", "To watch", "Not for us", "Applies to us", "Not new", "Applies to us"]);
    expect(CORRECTED_HEAD).toBe(`${UPDATES} updates: ${APPLY_TRUE} apply to us, 1 to watch, 1 Scotland only, 1 not new.`);
  });

  it("asks for each fault where it can be seen, and explains its size", () => {
    for (const st of P.steps) if (st.pick) for (const k of st.pick.right) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
    for (const st of P.steps) if (st.pick) expect(st.view, st.id).toBe(st.pick.doc);
    expect(step("final").pick!.right).toEqual(["d-2"]);
    expect(step("where").pick!.right).toEqual(["s-3"]);
    expect(step("new").pick!.right).toEqual(["d-5"]);
    for (const n of [APPLY_SAID, APPLY_TRUE]) expect(step("new").why, String(n)).toContain(String(n));
    expect(step("new").why).toMatch(/1, 4 and 6/);
  });

  it("makes the right next step a checked digest sent to the policy owners, never the tool checking itself", () => {
    const next = step("next");
    const right = next.choose!.options.filter((o) => o.right);
    expect(right).toHaveLength(1);
    expect(right[0].text).toMatch(/put the Bill on a watch list, and send each of the three that apply to whoever owns the policy it touches/);
    expect(next.choose!.options.find((o) => /check its own digest again/.test(o.text))!.why).toMatch(/Asking it again is not a check/);
    expect(next.follow?.you).toBe(FIX_ASK);
    expect(next.follow?.reply).toEqual(CORRECTED_LINES);
  });

  it("keeps everything the digest had right when it gives the corrected one", () => {
    for (const k of ["d-1", "d-4", "d-6"]) expect(CORRECTED_LINES, k).toContain(line(k).text);
    expect(fixed[1]).toMatch(/a Bill, not yet law\. If passed, in force 6 April 2027/);
    expect(fixed[2]).toMatch(/law in Scotland only/);
    expect(fixed[4]).toContain("in force since 1 October 2022");
    expect(fixed.map((l) => l.split(" ")[0])).toEqual(["1", "2", "3", "4", "5", "6"]);
    for (const t of ["2 is a Bill", "3 is law in Scotland only", "1 October 2022", "change nothing else"]) expect(FIX_ASK, t).toContain(t);
  });

  it("uses real weekdays for the dates it names", () => {
    /* made and second-reading dates fall on weekdays */
    for (const [d, m] of [[1, 11], [2, 11], [3, 11], [4, 11], [8, 11], [14, 11]] as const) {
      const day = new Date(Date.UTC(2026, m, d)).getUTCDay();
      expect(day > 0 && day < 6, `${d}/${m + 1}`).toBe(true);
    }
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
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b317\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)/i);
    expect(all).not.toMatch(/checked this month/i);
    expect(M.sim?.company).toBe(COMPANY);
  });
});
