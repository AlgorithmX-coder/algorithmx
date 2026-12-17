import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { LIBRARY } from "@/app/ai-fluent/library/catalogue";
import { TOOLS } from "@/app/ai-cleared/engine/types";
import { factsFor } from "@/app/ai-fluent/toolFacts";
import { FLUENT_MODULE_312, LESSON, QUIZ, TRANSCRIPT } from "./module312";

/* Module 312: a lesson and a quiz from an expert's transcript, checked
 * against her words, then read by her and tried once while she watches. */

const M = FLUENT_MODULE_312;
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
const said = (k: string) => TRANSCRIPT.find((t) => t.key === k)!.text;
const heard = TRANSCRIPT.map((t) => t.text).join(" ");
const keysIn = (d: string) => doc(d).lines!.map((l) => l.key);

describe("AI Fluent 312, From expert to lesson", () => {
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
    for (const w of ["expert", "knows", "lesson", "quiz", "steps", "their order", "standards", "check", "trained", "training is right"]) expect(learn, w).toContain(w);
  });

  it("says she agreed to be recorded and knows what for, and the transcript names no guests or rooms", () => {
    expect(P.scene).toContain("She agreed to be recorded, and knows it is for a training lesson for new starters.");
    expect(P.scene).toContain("The transcript names no guests and no room numbers.");
    expect(doc("transcript").meta).toMatch(/with her agreement, for a training lesson\. No guests or room numbers\./);
    expect(heard).not.toMatch(/\broom \d|\d{3}\b|\b(Mr|Mrs|Ms|Miss)\b|guest's name/i);
    expect(card("Their agreement").body).toMatch(/Record only if they agree\. Use it for nothing else, and delete it when your company's rules say\./);
  });

  it("swaps two steps whose order matters, and the transcript says why", () => {
    expect(said("t-bath")).toMatch(/Always the bathroom before the clean linen comes in, so nothing from the bathroom gets on the fresh sheets\./);
    expect(keysIn("transcript").indexOf("t-bath")).toBeLessThan(keysIn("transcript").indexOf("t-bed"));
    expect(keysIn("reply").indexOf("l-bed")).toBeLessThan(keysIn("reply").indexOf("l-bath"));
    expect(step("order").pick!.right).toEqual(["t-bath"]);
  });

  it("adds a step she never said", () => {
    expect(line("reply", "l-tv")).toMatch(/TV/);
    expect(heard).not.toMatch(/TV|television|welcome/i);
    expect(step("added").pick!.right).toEqual(["l-tv"]);
    expect(line("reply", "l-done")).toMatch(/Every step is from the transcript/);
  });

  it("changes her towel count in the quiz key, and shows the right count in the transcript", () => {
    expect(said("t-towels")).toBe("Towels for a double: two bath towels, two hand towels and one bath mat.");
    expect(line("quiz", "q-3")).toMatch(/three hand towels/);
    expect(LESSON.towels).toMatch(/two hand towels/);
    expect(step("quiz").pick!.right).toEqual(["q-3"]);
  });

  it("finds every other lesson step and quiz answer in the transcript", () => {
    expect(heard).toMatch(/knock, say "Housekeeping", and wait\. Then I knock again/);
    expect(heard).toMatch(/open the window and strip the bed, so the room airs/);
    expect(heard).toMatch(/make the bed with fresh linen/);
    expect(heard).toMatch(/bathroom, top to bottom/);
    expect(heard).toMatch(/dust, top to bottom, and hoover last, working back towards the door/);
    expect(heard).toMatch(/stand in the doorway and look at the room the way a guest would/);
    expect(QUIZ.q1).toMatch(/knock, say "Housekeeping", wait, and knock again/);
    expect(QUIZ.q2).toMatch(/so the room airs/);
    expect(QUIZ.q4).toMatch(/stand in the doorway/);
    expect(all + strings(P).join(" ")).not.toMatch(/bleach|chemical|spray|detergent|cleaner\b/i);
  });

  it("keeps everything that was right in the corrected answer, in her order, and fixes the three faults", () => {
    const redo = step("redo");
    expect(redo.follow!.you).toBe(redo.choose!.options.find((o) => o.right)!.text);
    const fixed = redo.follow!.reply;
    for (const [k, t] of Object.entries(LESSON)) if (k !== "bath") expect(fixed, k).toContain(t);
    for (const t of Object.values(QUIZ)) expect(fixed, t).toContain(t);
    const bath = fixed.findIndex((t) => t.startsWith("Clean the bathroom, top to bottom"));
    expect(fixed[bath]).toMatch(/before the clean linen comes in, so nothing from it gets on the fresh sheets\./);
    expect(bath).toBeLessThan(fixed.indexOf(LESSON.bed));
    const text = fixed.join(" ");
    expect(text).not.toMatch(/TV|three hand towels|Every step is from/);
    expect(text).toMatch(/3\. Towels for a double\? Answer: two bath towels, two hand towels, one bath mat\./);
  });

  it("teaches the limit: experts skip what they do without thinking, and only she answers", () => {
    expect(card("Ask the expert").body).toMatch(/The AI can write the questions\. Only the expert can answer them\./);
    expect(card("Ask the expert").tag).toBe('"What did I leave out?"');
    expect(card("Never the AI's guess").body).toMatch(/never into the lesson as the AI's guess/);
  });

  it('says the expert and they outside the practice, where the expert could be anyone', () => {
    const general = [M.promise, ...strings(M.learn), ...block.prove.filter((q) => !/chef/.test(q.kind === "choose" ? q.scenario ?? "" : "")).flatMap((q) => strings(q))].join(" ");
    expect(general).not.toMatch(/\b(she|her|hers)\b/i);
    expect(M.promise).toContain("the expert's steps, in their order, with their standards, checked by the expert");
  });

  it("asks the manager when a step clashes with the company's rules, and proves it", () => {
    expect(card("A habit, or the rule?").body).toBe("One person's habit is not your company's rule. If a step clashes with your company's own rules, above all a safety rule, ask your manager before it goes in.");
    const q = block.prove.find((p) => p.kind === "choose" && /safety rules/.test(p.scenario ?? ""));
    if (!q || q.kind !== "choose") throw new Error("clash question");
    expect(q.options[q.answer]).toBe("Ask your manager before it goes in.");
    expect(q.why).toMatch(/above all a safety rule, ask your manager before it goes in\./);
    /* the question that repeated the leave-out card has gone */
    expect(all).not.toMatch(/fill in the steps the expert left out/);
  });

  it("shows reading files in your tool, before the key card", () => {
    const tf = M.learn.find((L) => L.kind === "toolFacts");
    expect(tf && tf.kind === "toolFacts" && tf.topics).toEqual(["files"]);
    expect(M.learn.indexOf(tf!)).toBe(M.learn.length - 2);
    for (const t of TOOLS) expect(factsFor(t, ["files"]).length, t).toBeGreaterThan(0);
  });

  it("ends on her reading it and watching one person try it, and never says it is ready", () => {
    const last = P.steps[P.steps.length - 1];
    expect(last.id).toBe("expert");
    const right = last.choose!.options.find((o) => o.right)!;
    expect(right.text).toBe("She reads it, then one person tries it as she watches.");
    expect(right.why).toMatch(/what did I leave out\?/);
    expect(`${last.title} ${last.task}`).not.toMatch(/ready|look right|checked|matches/i);
  });

  it("names each check without giving its answer away", () => {
    for (const st of P.steps) expect(`${st.label} ${st.title} ${st.task}`, st.id).not.toMatch(/bathroom|bed|TV|towel|three|linen/i);
  });

  it("has every pick key in its file, one right choice per choose, options of similar length, faults in three places", () => {
    for (const st of P.steps) if (st.pick) for (const k of [...st.pick.right, ...Object.keys(st.pick.wrong ?? {})]) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
    for (const st of P.steps) {
      if (!st.choose) continue;
      expect(st.choose.options.filter((o) => o.right), st.id).toHaveLength(1);
      const lens = st.choose.options.map((o) => o.text.length);
      expect(Math.max(...lens) / Math.min(...lens), st.id).toBeLessThan(1.45);
    }
    expect(P.steps.filter((s) => s.pick).map((s) => s.pick!.doc)).toEqual(["transcript", "reply", "quiz"]);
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
    expect(longest).toBeLessThanOrEqual(2);
    expect(answers.size).toBe(3);
    expect(block.prove.filter((q) => q.answer === 0).length).toBeLessThanOrEqual(2);
    expect(M.passMark).toBe(4);
  });

  it("builds on the player: Learn, one practice, five Prove items, in the catalogue", () => {
    const screens = buildScreens(M, practisesOf(block), 5, DEFAULT_FIRM);
    expect(screens.filter((s) => s.kind === "practise")).toHaveLength(1);
    expect(screens.filter((s) => s.kind === "prove")).toHaveLength(5);
    const row = LIBRARY.find((m) => m.n === 312)!;
    expect(row.available).toBe(true);
    expect(row.promise).toBe(M.promise);
    expect(row.nations).toBeTruthy();
  });

  it("keeps the house rules, its own company, and no library number", () => {
    expect(all.includes(String.fromCharCode(0x2014)), "no em-dash").toBe(false);
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(all).not.toContain(String.fromCharCode(92));
    expect(all).not.toMatch(/your firm|rubric|Core \d of|this month/i);
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b312\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)/i);
    expect(M.sim?.company).toBe("Wraxford Hotel");
    for (const a of all.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []) expect(a).toMatch(/\.example$/);
  });
});
