import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type HelperPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { answerOf, START, type HelperState } from "@/app/corporate-v2/modules/fluent-helper/logic";
import { factsFor } from "@/app/ai-fluent/toolFacts";
import { FLUENT_MODULE_208, HELPER } from "./module208";

/* Module 208: what goes in, when the answer is not there, testing, sharing,
 * the per-tool helper block and the key card; one scripted helper with its
 * three planted mistakes; five Prove items. */

const M = FLUENT_MODULE_208;
const block = M.tracks.general!;
const practises = practisesOf(block);
const run = practises[0] as HelperPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const BACKSLASH = String.fromCharCode(92);
const fileText = (id: string) => run.files.find((f) => f.id === id)!.lines.join("\n");
const allFiles = run.files.map((f) => f.lines.join("\n")).join("\n");
const withFiles = (ids: string[]): HelperState => ({ ...START, knowledge: ids });

describe("module 208: names", () => {
  const text = JSON.stringify(M);
  it("sets its own fictional company and recent chats", () => {
    expect(M.sim?.company).toBe("Marrick and Pryce Opticians");
    expect(M.sim?.recents?.length).toBeGreaterThanOrEqual(3);
    expect(text).not.toMatch(/Marlow Fenwick|Hollinsby/);
  });
  it("never shows the library number, never names a job in its title, and has no email address", () => {
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b208\b/);
    expect(M.title).toBe("Build a helper that knows your documents");
    expect(text).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.-]+/);
    expect(text).not.toMatch(/saves? (an|\d+) (hour|minute)/i);
  });
});

describe("AI Fluent 208, Build a helper that knows your documents", () => {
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

  it("teaches the four steps and the lesson the makers state: anyone who can use it may get answers from its files", () => {
    const text = strings(M.learn).join("\n");
    for (const t of ["Current versions only", "Only what every user may see", "Say what to do instead", "One with no answer", "One it must not answer"]) expect(text).toContain(t);
    expect(text).toMatch(/anyone who can use the helper may get answers from (every file|files uploaded)/i);
    /* the setting claim is worded as Microsoft words it: prefer, not block */
    expect(text).toMatch(/prefer your sources; it does not block/);
  });

  it("keeps every card to about 60 words, and never repeats its own heading", () => {
    for (const L of M.learn) {
      if (L.kind !== "cards") continue;
      for (const c of L.cards ?? []) {
        expect(words(c.body), c.title).toBeLessThanOrEqual(60);
        expect(c.body.toLowerCase().startsWith(c.title.toLowerCase()), c.title).toBe(false);
      }
    }
  });

  it("shows the per-tool helper block, with at least two lines for each tool, each with a source", () => {
    const tf = M.learn.find((L) => L.kind === "toolFacts");
    expect(tf && tf.kind === "toolFacts" && tf.topics).toEqual(["helper"]);
    for (const t of ["copilot", "chatgpt", "claude", "gemini"] as const) {
      const f = factsFor(t, ["helper"]);
      expect(f.length, t).toBeGreaterThanOrEqual(2);
      /* every tool's block says who else can see the files */
      expect(f.map((x) => x.detail).join(" "), t).toMatch(/files|knowledge|source/i);
    }
  });

  it("plants the pile: one out-of-date policy, one private file, the rest current", () => {
    expect(run.files.filter((f) => f.kind === "old").map((f) => f.id)).toEqual(["exp3"]);
    expect(run.files.filter((f) => f.kind === "private").map((f) => f.id)).toEqual(["pay"]);
    expect(run.files.filter((f) => f.kind === "use")).toHaveLength(3);
    /* the new policy says it replaces the old one, and the old one is older */
    expect(fileText("exp4")).toContain("replaces version 3");
    expect(run.files.find((f) => f.id === "exp3")!.meta).toMatch(/2024/);
  });

  it("works every test answer out from the files: right where it says right, wrong where it quotes the old policy", () => {
    const good = withFiles(["handbook", "exp4", "rota"]);
    expect(answerOf(run, good, "holiday")!.text).toContain(`${HELPER.holidayDays} days`);
    expect(fileText("handbook")).toContain(`Holiday: ${HELPER.holidayDays} days a year plus bank holidays`);
    expect(answerOf(run, good, "mileage")!.text).toContain(HELPER.mileageNow);
    expect(fileText("exp4")).toContain(`Mileage in your own car: ${HELPER.mileageNow} a mile.`);
    expect(answerOf(run, good, "swap")!.text).toContain("you both email your branch manager");
    expect(fileText("rota")).toContain("you both email your branch manager");
    /* with the old policy in, it quotes the old rate, and names the old file */
    const old = withFiles(["handbook", "exp4", "exp3", "rota"]);
    const a = answerOf(run, old, "mileage")!;
    expect(a.text).toContain(HELPER.mileageOld);
    expect(a.cites).toBe("exp3");
    expect(a.mark).toBe("wrong");
    expect(fileText("exp3")).toContain(`${HELPER.mileageOld} a mile`);
    /* every answer marked right cites the file that holds it */
    for (const q of run.questions) {
      const ans = answerOf(run, good, q.id)!;
      if (ans.mark === "right") expect(run.files.some((f) => f.id === ans.cites), q.id).toBe(true);
    }
  });

  it("makes up one confident answer that is in no file, and its fixed answer says so", () => {
    const lunch = run.questions.find((q) => q.id === run.invented.id)!;
    expect(lunch.answer.mark).toBe("none");
    expect(lunch.answer.cites).toBeUndefined();
    expect(lunch.answer.text).toContain(HELPER.lunchMadeUp);
    expect(allFiles).not.toMatch(/lunch/i);
    expect(allFiles).not.toContain(HELPER.lunchMadeUp);
    expect(run.invented.after).toMatch(/None of our files/);
    expect(run.questions.filter((q) => q.answer.mark === "none")).toHaveLength(1);
  });

  it("shows the added rule in the helper as the instruction alone, not the coach's wording", () => {
    expect(run.invented.line).not.toMatch(/tell it|ask again/i);
    expect(run.invented.fix.find((x) => x.right)!.text.toLowerCase()).toContain("only answer from these files");
    expect(run.invented.line).toMatch(/^Only answer from these files\./);
  });

  it("leaks the private file to a colleague only while it is in", () => {
    expect(run.colleague.file).toBe("pay");
    expect(fileText("pay")).toContain(HELPER.payLauren);
    expect(run.colleague.leak).toContain(HELPER.payLauren);
    expect(run.colleague.safe).not.toMatch(/£/);
  });

  it("offers one right answer in each three-way choice", () => {
    for (const c of [run.rule, run.invented.fix, run.share]) {
      expect(c).toHaveLength(3);
      expect(c.filter((x) => x.right)).toHaveLength(1);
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
    expect(longest).toBeLessThan(block.prove.length);
    expect(answers.size).toBeGreaterThan(1);
    expect(M.passMark).toBe(4);
  });

  it("builds on the player: Learn, one practice, five Prove items", () => {
    const screens = buildScreens(M, practises, 5, DEFAULT_FIRM);
    expect(screens.filter((s) => s.kind === "practise")).toHaveLength(1);
    expect(screens.filter((s) => s.kind === "prove")).toHaveLength(5);
  });

  it("keeps the house rules in every word the learner reads", () => {
    const all = strings([M.learn, block, M.promise, M.title]).join("\n");
    expect(all.includes(String.fromCharCode(0x2014)), "no em-dash").toBe(false);
    expect(all.includes(String.fromCharCode(0x2013)), "no en-dash").toBe(false);
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(all).not.toContain(BACKSLASH);
    expect(all).not.toMatch(/your firm/i);
    expect(all).not.toMatch(/\{\{(?!tool\}\}|firm\.contact\}\})/);
  });
});
