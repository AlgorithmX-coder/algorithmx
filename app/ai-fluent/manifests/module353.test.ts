import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { LIBRARY } from "@/app/ai-fluent/library/catalogue";
import { factsFor } from "@/app/ai-fluent/toolFacts";
import { TOOLS } from "@/app/ai-cleared/engine/types";
import { DOC, FLUENT_MODULE_353, LIMIT, NOTES, QUIZ, SHEET, WRONG_LIMIT } from "./module353";

/* Module 353: a cheat sheet and a quiz from the company's process doc,
 * checked against the doc and the learner's own shadowing notes. */

const M = FLUENT_MODULE_353;
const block = M.tracks.general!;
const P = practisesOf(block)[0] as CheckRunPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const all = strings([M.learn, block, M.promise, M.title, M.practiseLine]).join("\n");
const doc = (id: string) => P.docs.find((d) => d.id === id)!;
const step = (id: string) => P.steps.find((s) => s.id === id)!;
const line = (d: string, k: string) => doc(d).lines!.find((l) => l.key === k)!.text;
const cards = () => M.learn.flatMap((L) => (L.kind === "cards" ? L.cards ?? [] : []));
const docText = (k: string) => DOC.find((d) => d.key === k)!.text;
const noteText = (k: string) => NOTES.find((d) => d.key === k)!.text;

describe("AI Fluent 353, New to the job", () => {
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
    for (const w of ["new to the job", "learn", "cheat sheet", "quiz", "process doc", "check", "do it yourself"]) expect(learn, w).toContain(w);
    /* it says what it makes, and promises no outcome */
    expect(`${M.promise} ${strings(M.learn[0]).join(" ")} ${P.scene}`).not.toMatch(/faster|quicker/i);
  });

  it("keeps the doc to change-of-mind returns, and sends faulty items to the supervisor", () => {
    expect(docText("p-scope")).toMatch(/^This covers change-of-mind returns only/);
    expect(docText("p-faulty")).toBe("Faulty items: do not process them. Call the supervisor, because the customer has legal rights there.");
    /* no return window in days: it could clash with a customer's rights */
    expect(all + strings(P).join(" ")).not.toMatch(/\d+ days|within a (week|month)/i);
  });

  it("makes the limit an approval limit for a new starter, and the cheat sheet gets it wrong", () => {
    expect(docText("p-limit")).toBe(`New starters can refund up to £${LIMIT} on their own. Over £${LIMIT}, a supervisor approves it first.`);
    expect(line("reply", "r-limit")).toContain(`£${WRONG_LIMIT}`);
    expect(noteText("n-limit")).toMatch(/£64: the supervisor came over and approved it first/);
    expect(64).toBeGreaterThan(LIMIT);
    expect(step("sheet").pick!.right).toEqual(["r-limit"]);
  });

  it("puts the quiz's wrong key on a different rule from the cheat sheet's", () => {
    const q3 = line("quiz", "q-3");
    expect(q3).toMatch(/kettle will not switch on.*change-of-mind return/);
    expect(q3).not.toMatch(/£/);
    expect(step("quiz").pick!.right).toEqual(["q-3"]);
    expect(strings(doc("quiz").lines).join(" ")).not.toMatch(/£|limit/i);
  });

  it("leaves the order check out of the cheat sheet, though the doc and the notes have it", () => {
    expect(docText("p-order")).toMatch(/^Step 1\. Find the order in the till system first/);
    expect(noteText("n-order")).toMatch(/till system first/);
    expect(strings(doc("reply").lines).join(" ")).not.toMatch(/till system|order in/i);
    expect(line("reply", "r-done")).toMatch(/covers every step/);
    expect(step("notes").pick!.right).toEqual(["n-order"]);
  });

  it("finds every other cheat sheet line and quiz answer in the doc", () => {
    const d = DOC.map((x) => x.text).join(" ");
    expect(d).toMatch(/change-of-mind returns only/);
    expect(d).toMatch(/Faulty items.*Call the supervisor/);
    expect(d).toMatch(/unused, with its tags or packaging/);
    expect(d).toMatch(/Refund to the card they paid with/);
    expect(d).toMatch(/No receipt and no order found: offer a credit note, never cash/);
    expect(d).toMatch(/returns sheet before the end of your shift/);
    expect(SHEET.tags).toMatch(/unused, with its tags or packaging/);
    expect(QUIZ.q1).toMatch(/unused, with its tags or packaging/);
    expect(QUIZ.q2).toMatch(/card they paid with/);
    expect(QUIZ.q4).toMatch(/credit note, never cash/);
    expect(QUIZ.q5).toMatch(/returns sheet, before the end of your shift/);
  });

  it("keeps everything that was right in the corrected answer, and fixes the three faults", () => {
    const redo = step("redo");
    expect(redo.follow!.you).toBe(redo.choose!.options.find((o) => o.right)!.text);
    const fixed = redo.follow!.reply;
    for (const t of [...Object.values(SHEET), ...Object.values(QUIZ)]) expect(fixed, t).toContain(t);
    const text = fixed.join(" ");
    expect(fixed[0]).toBe("Find the order in the till system first.");
    expect(text).toContain(`Refunds up to £${LIMIT}`);
    expect(text).not.toContain(`£${WRONG_LIMIT}`);
    expect(text).toMatch(/kettle will not switch on\. Answer: it is faulty, so call the supervisor\./);
    expect(text).not.toMatch(/covers every step/);
  });

  it("says the notes name no customer, and keeps names and card details out", () => {
    expect(P.scene).toContain("Your shadowing notes have no customer names or card details.");
    expect(doc("notes").meta).toMatch(/No customer names or card details\./);
    expect(strings(NOTES).join(" ")).not.toMatch(/\b(Mr|Mrs|Ms|Miss)\b|\d{4} ?\d{4}/);
    expect(P.scene).toMatch(/your company's account, and your company allows its process docs in it/);
  });

  it("ends on a practice return with the supervisor watching, and never says it is ready", () => {
    const last = P.steps[P.steps.length - 1];
    expect(last.id).toBe("try");
    const right = last.choose!.options.find((o) => o.right)!;
    expect(right.text).toBe("A practice return, supervisor watching, against the doc.");
    expect(right.why).toMatch(/Read the whole new cheat sheet and quiz against the doc too\./);
    expect(`${last.title} ${last.task}`).not.toMatch(/ready|look right|checked|matches/i);
  });

  it("shows study help in your tool, from each maker's own pages, at most two lines a tool", () => {
    const tf = M.learn.find((L) => L.kind === "toolFacts");
    expect(tf && tf.kind === "toolFacts" && tf.topics).toEqual(["study"]);
    expect(M.learn.indexOf(tf!)).toBe(M.learn.length - 2);
    for (const t of TOOLS) {
      const lines = factsFor(t, ["study"]);
      expect(lines.length, t).toBeGreaterThanOrEqual(1);
      expect(lines.length, t).toBeLessThanOrEqual(2);
      for (const f of lines) expect(f.plan, f.feature).toMatch(/plan|account|Not stated|not stated/i);
    }
    /* where a tool has nothing, the line says so */
    expect(factsFor("copilot", ["study"])[0].feature).toBe("No study mode found at work");
  });

  it("names each check without giving its answer away", () => {
    for (const st of P.steps) expect(`${st.label} ${st.title} ${st.task} ${st.pick?.hint ?? ""}`, st.id).not.toMatch(/£|limit|kettle|faulty|till|order|number/i);
  });

  it("has every pick key in its file, one right choice per choose, options of similar length, faults in three places", () => {
    for (const st of P.steps) if (st.pick) for (const k of [...st.pick.right, ...Object.keys(st.pick.wrong ?? {})]) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
    for (const st of P.steps) {
      if (!st.choose) continue;
      expect(st.choose.options.filter((o) => o.right), st.id).toHaveLength(1);
      const lens = st.choose.options.map((o) => o.text.length);
      expect(Math.max(...lens) / Math.min(...lens), st.id).toBeLessThan(1.45);
    }
    expect(P.steps.filter((s) => s.pick).map((s) => s.pick!.doc)).toEqual(["reply", "quiz", "notes"]);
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
    const row = LIBRARY.find((m) => m.n === 353)!;
    expect(row.available).toBe(true);
    expect(row.promise).toBe(M.promise);
    expect(row.nations).toBeTruthy();
  });

  it("keeps the house rules, its own company, and no library number", () => {
    expect(all.includes(String.fromCharCode(0x2014)), "no em-dash").toBe(false);
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(all).not.toContain(String.fromCharCode(92));
    expect(all).not.toMatch(/your firm|rubric|Core \d of|this month/i);
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b353\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)/i);
    expect(M.sim?.company).toBe("Pellowen Homewares");
    for (const a of all.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []) expect(a).toMatch(/\.example$/);
  });
});
