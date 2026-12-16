import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, TOOLS, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { LIBRARY } from "@/app/ai-fluent/library/catalogue";
import { factsFor } from "@/app/ai-fluent/toolFacts";
import { CARE_ACT_12, DRAFT, FLUENT_MODULE_342, JUDGEMENT, SWE, VISIT } from "./module342";

/* Module 342: the social worker's judgement is written first; the draft is
 * checked against it and the visit notes. */

const M = FLUENT_MODULE_342;
const block = M.tracks.general!;
const P = practisesOf(block)[0] as CheckRunPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const all = strings([M.learn, block, M.promise, M.title, M.practiseLine]).join("\n");
const doc = (id: string) => P.docs.find((d) => d.id === id)!;
const step = (id: string) => P.steps.find((s) => s.id === id)!;
const line = (d: string, k: string) => doc(d).lines!.find((l) => l.key === k)!.text;
const cards = () => M.learn.flatMap((L) => (L.kind === "cards" ? L.cards ?? [] : []));
const card = (title: string) => cards().find((c) => c.title === title)!;
const visit = (k: string) => VISIT.find((v) => v.key === k)!.text;
const judged = (k: string) => JUDGEMENT.find((v) => v.key === k)!.text;
const draft = () => strings(doc("reply").lines).join(" ");

describe("AI Fluent 342, Think first, then draft", () => {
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

  it("keeps every card to about 60 words, and never repeats its own heading", () => {
    for (const c of cards()) {
      expect(words(c.body), c.title).toBeLessThanOrEqual(60);
      expect(c.body.toLowerCase().startsWith(c.title.toLowerCase()), c.title).toBe(false);
    }
  });

  it("teaches every word of the promise and the title", () => {
    const learn = strings(M.learn).join(" ").toLowerCase();
    for (const w of ["assessment", "case note", "judgement", "first", "their words", "risk", "draft"]) expect(learn, w).toContain(w);
  });

  it("writes the judgement before the draft, and the person's own words are in the notes and kept in the draft", () => {
    expect(doc("judgement").meta).toBe("Written by you at 12:15, before any draft");
    expect(visit("v-wish")).toBe('She said: "I want to stay in my own home. I\'m not going anywhere."');
    expect(line("reply", "d-wish")).toBe(visit("v-wish"));
    expect(step("redo").follow!.reply).toContain(visit("v-wish"));
    expect(card("What they want").body).toMatch(/What the person wants matters as much as the risks\./);
  });

  it("adds a conclusion that is the AI's, says why that is serious, and the judgement says the opposite", () => {
    expect(line("reply", "d-view")).toMatch(/no longer safe to live alone/);
    expect(judged("j-home")).toBe("My view: with that support, she can stay living at home, as she wants.");
    expect(step("judgement").pick!.right).toEqual(["j-home"]);
    expect(step("judgement").why).toMatch(/A line like that can change where someone lives\./);
    expect(card("A line that changes a life").body).toMatch(/can change where someone lives/);
  });

  it("softens two falls, which were already reported before anyone drafted", () => {
    expect(visit("v-falls")).toMatch(/^Two falls in the past four weeks/);
    expect(line("reply", "d-falls")).toMatch(/occasional unsteadiness/);
    expect(draft()).not.toMatch(/two falls/i);
    expect(visit("v-told")).toBe("11:40 Rang the duty manager about the two falls, before leaving. Occupational therapy referral made at 14:00.");
    expect(judged("j-falls")).toMatch(/reported to the duty manager at 11:40/);
    expect(step("visit").pick!.right).toEqual(["v-falls"]);
  });

  it("keeps its times in order: nothing in the judgement is later than 12:15, and the draft gives both times", () => {
    const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
    for (const j of JUDGEMENT) for (const t of j.text.match(/\b\d{2}:\d{2}\b/g) ?? []) expect(mins(t), j.key).toBeLessThanOrEqual(mins("12:15"));
    expect(judged("j-falls")).toBe("Falls: reported to the duty manager at 11:40; occupational therapy referral to be made this afternoon.");
    expect(judged("j-falls")).not.toMatch(/referral made/);
    expect(doc("visit").meta).toBe("Typed by you after the visit, finished at 14:30. No names.");
    expect(DRAFT.told).toBe("The falls were reported to the duty manager at 11:40, and an occupational therapy referral was made at 14:00.");
    expect(step("redo").follow!.reply).toContain(DRAFT.told);
    expect(step("judgement").pick!.wrong!["j-falls"]).toBe("The draft has that: reported at 11:40, as you wrote, and the referral made at 14:00, from your visit notes.");
  });

  it("shows reading files in your tool, before the key card", () => {
    const tf = M.learn.find((L) => L.kind === "toolFacts");
    expect(tf && tf.kind === "toolFacts" && tf.topics).toEqual(["files"]);
    expect(M.learn.indexOf(tf!)).toBe(M.learn.length - 2);
    for (const t of TOOLS) expect(factsFor(t, ["files"]).length, t).toBeGreaterThan(0);
  });

  it("marks the neighbour's view as the neighbour's", () => {
    const q = block.prove.find((p) => p.kind === "choose" && /never leaves the house/.test(p.scenario ?? ""))!;
    if (q.kind !== "choose") throw new Error("choose");
    expect(q.options[q.answer]).toBe("What was said, marked as the neighbour's.");
    expect(q.why).toMatch(/marked as the neighbour's\./);
    expect(strings(q).join(" ")).not.toMatch(/as hers/);
  });

  it("states the daughter's view as a fact, when the two accounts differ", () => {
    expect(visit("v-tablets")).toMatch(/Her daughter said: "Mum forgets her tablets\." She said she remembers them/);
    expect(line("reply", "d-tablets")).toBe("She forgets her tablets.");
    expect(judged("j-tablets")).toMatch(/Her account and her daughter's differ\./);
    expect(step("draft").pick!.right).toEqual(["d-tablets"]);
  });

  it("keeps every other draft line findable in the notes or the judgement", () => {
    expect(DRAFT.when).toBe(visit("v-when"));
    expect(visit("v-stairs")).toMatch(/stairs with the rail/);
    expect(visit("v-meals")).toMatch(/not cooked a hot meal since October/);
    expect(judged("j-needs")).toMatch(/a hot meal each day, and support at night to get out of bed safely/);
    expect(visit("v-told")).toMatch(/Occupational therapy referral/);
    /* every "she said" in the notes stays hers in the draft, apart from the planted tablets line */
    expect(DRAFT.meals).toBe("She said she has not cooked a hot meal since October. She needs a hot meal each day.");
    expect(DRAFT.wish).toBe(visit("v-wish"));
    const redo = step("redo").follow!.reply;
    expect(redo).toContain(DRAFT.meals);
    expect(redo.join(" ")).toContain("She said she was not injured.");
    expect(redo.join(" ")).not.toMatch(/(^|\. )She has not cooked/);
    /* the visit ends after the 11:40 call made before leaving */
    expect(visit("v-when")).toContain("10:30 to 11:45");
    expect(visit("v-told")).toMatch(/^11:40 .*before leaving/);
  });

  it("says she must be given a written copy, as the Care Act says, with the link", () => {
    const copy = card("Her copy");
    expect(copy.body).toBe("The Care Act 2014 is law, for England. Section 12 says the local authority must give a written record of a needs assessment to the adult it is about, and to her carer or anyone else if she asks.");
    expect(copy.sources).toEqual([CARE_ACT_12]);
    expect(CARE_ACT_12.href).toBe("https://www.legislation.gov.uk/ukpga/2014/23/section/12");
    const daughter = step("file").choose!.options.find((o) => o.text === "Send it to her daughter to approve first.")!;
    expect(daughter.why).toBe("The judgement is yours. She must be given a written copy, and others get one if she asks (Care Act 2014, section 12).");
    expect(JSON.stringify(M)).not.toMatch(/as your team's procedure says/);
  });

  it("keeps everything right in the corrected draft, and fixes the three faults", () => {
    const redo = step("redo");
    expect(redo.follow!.you).toBe(redo.choose!.options.find((o) => o.right)!.text);
    const fixed = redo.follow!.reply;
    for (const t of Object.values(DRAFT)) expect(fixed, t).toContain(t);
    const text = fixed.join(" ");
    expect(text).toMatch(/two falls in the past four weeks/);
    expect(text).toMatch(/Her daughter said she forgets her tablets\. She said she remembers them/);
    expect(text).toMatch(/she can stay living at home, as she wants/);
    expect(text).not.toMatch(/unsteadiness|no longer safe|residential/);
  });

  it("says what the tool was given and not given, with no names, and says that is not anonymous", () => {
    expect(P.scene).toContain("Your employer allows case notes, including health details, in {{tool}} on its account, with no names");
    expect(P.scene).toContain("Leaving her name out does not make the notes anonymous, so they stay on that account.");
    expect(P.scene).toContain("It was not given her case file.");
    expect(strings(P.docs).join(" ")).not.toMatch(/\b(Mr|Mrs|Ms|Miss)\b/);
  });

  it("quotes the standards whole, with their lead-in, for social workers in England, and other professions have their own", () => {
    expect(card("How you reached it").body).toContain('Under "As a social worker, I will:", standard 3.11 reads: "Maintain clear, accurate, legible and up to date records, documenting how I arrive at my decisions."');
    expect(card("Danger, quickly").body).toContain('"Use my assessment skills to respond quickly to dangerous situations and take any necessary protective action."');
    expect(card("Never a false record").body).toContain('Under "As a social worker, I will not:", standard 5.3 reads: "Falsify records or condone this by others."');
    for (const t of ["How you reached it", "Danger, quickly", "Never a false record"]) expect(card(t).sources).toEqual([SWE]);
    const screen = M.learn.find((L) => L.kind === "cards" && /social workers in England/.test(L.heading ?? ""));
    expect(screen && screen.kind === "cards" && screen.lead).toBe("Other professions have their own regulator and standards.");
    expect(LIBRARY.find((m) => m.n === 342)!.nations).toMatch(/social workers in England/);
  });

  it("puts danger first: the safeguarding procedure, never a draft", () => {
    expect(card("Any sign of danger").body).toMatch(/follow your company's safeguarding procedure now\. Never a draft first\./);
    const q = block.prove.find((p) => p.kind === "choose" && /pension/.test(p.scenario ?? ""))!;
    if (q.kind !== "choose") throw new Error("choose");
    expect(q.options[q.answer]).toBe("Your safeguarding procedure, now.");
    expect(all).not.toMatch(/\b999\b|\b111\b|\b112\b/);
  });

  it("ends on reading every line and signing it, and never says it is ready", () => {
    const last = P.steps[P.steps.length - 1];
    expect(last.id).toBe("file");
    expect(last.choose!.options.find((o) => o.right)!.why).toMatch(/Read the whole new draft against your visit notes and your judgement\./);
    expect(`${last.title} ${last.task}`).not.toMatch(/ready|look right|checked|matches/i);
  });

  it("names each check without giving its answer away", () => {
    for (const st of P.steps) expect(`${st.label} ${st.title}`, st.id).not.toMatch(/fall|tablet|daughter|alone|home|conclusion|soft|fact/i);
  });

  it("has every pick key in its file, one right choice per choose, options of similar length, faults in three places", () => {
    for (const st of P.steps) if (st.pick) for (const k of [...st.pick.right, ...Object.keys(st.pick.wrong ?? {})]) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
    for (const st of P.steps) {
      if (!st.choose) continue;
      expect(st.choose.options.filter((o) => o.right), st.id).toHaveLength(1);
      const lens = st.choose.options.map((o) => o.text.length);
      expect(Math.max(...lens) / Math.min(...lens), st.id).toBeLessThan(1.45);
    }
    expect(P.steps.filter((s) => s.pick).map((s) => s.pick!.doc)).toEqual(["judgement", "visit", "reply"]);
  });

  it("proves with five items, new figures, options of similar length, the right one not always the longest or first", () => {
    expect(block.prove).toHaveLength(5);
    let longest = 0;
    const answers = new Set<number>();
    for (const q of block.prove) {
      if (q.kind !== "choose") continue;
      const lens = q.options.map((o) => o.length);
      expect(Math.max(...lens) / Math.min(...lens), q.stem).toBeLessThan(1.45);
      if (q.options[q.answer].length === Math.max(...lens)) longest++;
      answers.add(q.answer);
      expect(strings(q).join(" "), q.stem).not.toMatch(/two falls|four weeks|October|11:40/);
    }
    expect(longest).toBeLessThanOrEqual(2);
    expect(answers.size).toBe(3);
    expect(block.prove.filter((q) => q.answer === 0).length).toBeLessThanOrEqual(2);
    expect(M.passMark).toBe(4);
  });

  it("builds on the player: Learn, one practice, five Prove items, in the catalogue", () => {
    const screens = buildScreens(M, practisesOf(block), 5, DEFAULT_FIRM);
    expect(screens.filter((s) => s.kind === "practise")).toHaveLength(1);
    expect(screens.filter((s) => s.kind === "prove")).toHaveLength(5);
    const row = LIBRARY.find((m) => m.n === 342)!;
    expect(row.available).toBe(true);
    expect(row.promise).toBe(M.promise);
  });

  it("keeps the house rules, its own company, and no library number", () => {
    expect(all.includes(String.fromCharCode(0x2014)), "no em-dash").toBe(false);
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(all).not.toContain(String.fromCharCode(92));
    expect(all).not.toMatch(/your firm|rubric|Core \d of|this month|last month/i);
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b342\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)/i);
    expect(M.sim?.company).toBe("Brackenmoor Council");
    for (const a of all.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []) expect(a).toMatch(/\.example$/);
  });
});
