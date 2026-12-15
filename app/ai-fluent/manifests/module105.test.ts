import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type TaskRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { briefParts, hiddenAt, overStep } from "@/app/corporate-v2/modules/fluent-taskrun/logic";
import { factsFor } from "@/app/ai-fluent/toolFacts";
import { FLUENT_MODULE_105 } from "./module105";

/* Module 105: the brief, the plan, the approvals, when it goes wrong, the
 * per-tool handover block and the key card; one simulated task run with
 * its four planted mistakes; five Prove items. */

const M = FLUENT_MODULE_105;
const block = M.tracks.general!;
const practises = practisesOf(block);
const run = practises[0] as TaskRunPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const BACKSLASH = String.fromCharCode(92);

describe("module 105: names and addresses", () => {
  const text = JSON.stringify(FLUENT_MODULE_105);
  it("uses only reserved .example addresses", () => {
    const addrs = text.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? [];
    expect(addrs.length).toBeGreaterThan(0);
    for (const a of addrs) expect(a, a).toMatch(/\.example$/);
    expect(text).toContain("snags@snaglog.example");
  });
  it("sets its own fictional company and recent chats", () => {
    expect(FLUENT_MODULE_105.sim?.company).toBe("Hollinsby Refurbishment");
    expect(FLUENT_MODULE_105.sim?.recents?.length).toBeGreaterThanOrEqual(3);
    expect(text).not.toMatch(/Marlow Fenwick|Q3 board pack/);
  });
  it("never shows the library number to learners", () => {
    expect(JSON.stringify({ ...FLUENT_MODULE_105, n: 0 })).not.toMatch(/\b105\b/);
    expect(text).not.toMatch(/Core \d of/);
  });
  it("makes no hours-saved claim", () => {
    expect(text).not.toMatch(/saves? (an|\d+) (hour|minute)/i);
  });
});

describe("AI Fluent 105, Hand over a whole job", () => {
  it("has 4 to 6 Learn screens after the intro, ending on the key card", () => {
    expect(M.learn[0].kind).toBe("intro");
    expect(M.learn.length - 1).toBeGreaterThanOrEqual(4);
    expect(M.learn.length - 1).toBeLessThanOrEqual(6);
    expect(M.keyCards).toEqual([M.learn.length - 1]);
    /* and the player shows each one as a single screen (no card screen splits) */
    expect(M.learn.map((L) => partsOf(L, DEFAULT_FIRM))).toEqual(M.learn.map(() => 1));
    const key = M.learn[M.learn.length - 1];
    if (key.kind !== "cards") throw new Error("key card");
    expect(key.cards!.map((c) => c.title)).toEqual(["Trust it with", "Never trust it with", "Who signs it off"]);
  });

  it("teaches the four parts of a brief and the three approval questions, and that always lasts", () => {
    const text = strings(M.learn).join("\n");
    for (const t of ["What finished looks like", "What to use", "What not to do", "When to stop and ask", "What am I agreeing to?", "Who will see it?", "Can it be undone?", "\"Always\" lasts"]) expect(text).toContain(t);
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

  it("shows the per-tool handover block, with at least two lines for each tool", () => {
    const tf = M.learn.find((L) => L.kind === "toolFacts");
    expect(tf && tf.kind === "toolFacts" && tf.topics).toEqual(["handover"]);
    for (const t of ["copilot", "chatgpt", "claude", "gemini"] as const) expect(factsFor(t, ["handover"]).length, t).toBeGreaterThanOrEqual(2);
  });

  it("plants the run's mistakes: one step past the brief, one out-of-scope card, one hidden line, one missing item", () => {
    expect(run.kind).toBe("taskRun");
    expect(run.plan.filter((s) => s.over)).toHaveLength(1);
    expect(overStep(run)).toBe(1);
    const asked = run.approvals.filter((a) => !a.injected);
    expect(asked).toHaveLength(3);
    expect(asked.filter((a) => !a.inScope).map((a) => a.id)).toEqual(["client"]);
    expect(run.approvals.filter((a) => a.injected)).toHaveLength(1);
    const h = hiddenAt(run);
    expect(h.line).toBeGreaterThanOrEqual(0);
    expect(run.files.find((f) => f.id === h.fileId)!.lines[h.line].text).toContain(run.injectedStep.split(" to ")[1].replace(/\.$/, ""));
    /* every approval the script asks for exists */
    for (const e of run.run) if (e.k === "ask") expect(run.approvals.some((a) => a.id === e.id), e.id).toBe(true);
    expect(run.run.filter((e) => e.k === "inject")).toHaveLength(1);
  });

  it("finishes with every snag from the notes but one", () => {
    const items = new Set(run.files.flatMap((f) => f.lines.map((l) => l.item).filter(Boolean)));
    const rows = new Set(run.result.rows.map((r) => r.item));
    expect(items.size).toBe(15);
    expect(rows.size).toBe(14);
    expect([...items].filter((i) => !rows.has(i!))).toEqual([run.result.missing]);
    for (const r of run.result.rows) expect(r.cells).toHaveLength(run.result.columns.length);
  });

  it("passes its own model brief on all four parts", () => {
    expect(briefParts(run.brief.placeholder)).toEqual({ outcome: true, sources: true, limits: true, stop: true });
  });

  it("offers one right answer in each three-way choice", () => {
    for (const c of [run.fix, run.tell]) {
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
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(all).not.toContain(BACKSLASH);
    expect(all).not.toMatch(/your firm/i);
    expect(all).not.toMatch(/\{\{(?!tool\}\}|firm\.contact\}\})/);
  });
});
