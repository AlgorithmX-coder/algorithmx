import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type SchedulePractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { factsFor, TOOL_FACTS } from "@/app/ai-fluent/toolFacts";
import { BAKERY, changeLine, FLUENT_MODULE_209, FOLDER, fileName, pounds, SHOPS, TAKINGS, totalOf } from "./module209";

/* Module 209: the five settings, running while you are away, checking the
 * first runs, a person before it is sent and the pause, the per-tool block
 * and the key card; one scripted weekly job whose second run wrote up the
 * wrong week; five Prove items. Every figure is worked out again here. */

const M = FLUENT_MODULE_209;
const block = M.tracks.general!;
const practises = practisesOf(block);
const run = practises[0] as SchedulePractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const BACKSLASH = String.fromCharCode(92);
const r = (id: string) => run.runs.find((x) => x.id === id)!;
const cells = (id: string) => r(id).report.rows.map((row) => row.cells[0]);

describe("module 209: names", () => {
  const text = JSON.stringify(M);
  it("sets its own fictional bakery and recent chats", () => {
    expect(M.sim?.company).toBe(BAKERY);
    expect(BAKERY).toBe("Halloway Crust");
    expect(M.sim?.recents?.length).toBeGreaterThanOrEqual(3);
    expect(text).not.toMatch(/Marlow Fenwick|Hollinsby|Marrick/);
  });
  it("never shows the library number, never names a job in its title, and has no email address", () => {
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b209\b/);
    expect(M.title).toBe("Work that runs on Mondays");
    expect(text).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.-]+/);
    expect(text).not.toMatch(/saves? (an|\d+) (hour|minute)/i);
  });
  it("puts the work on the account the business gave the learner", () => {
    expect(run.scene).toMatch(/on the account the bakery gave you/);
  });
});

describe("module 209: the figures", () => {
  it("adds each week's shops up to its total", () => {
    expect(totalOf("4 Jan")).toBe(19535);
    expect(totalOf("11 Jan")).toBe(18435);
    expect(totalOf("18 Jan")).toBe(19020);
    expect(totalOf("28 Dec")).toBe(22140);
  });

  it("writes the first run from the week of 4 January, against Christmas week", () => {
    const shops = TAKINGS["4 Jan"].shops;
    expect(cells("r1")).toEqual([...shops.map(pounds), pounds(19535)]);
    expect(r("r1").report.note).toBe("Down £2,605 (11.8 per cent) on the week before, £22,140.");
    expect(r("r1").log.join(" ")).toContain(fileName("4 Jan"));
  });

  it("writes the second run's title as 11 January but its figures as 4 January's, line for line", () => {
    expect(r("r2").bad).toBe(true);
    expect(r("r2").report.title).toContain("11 Jan");
    expect(cells("r2")).toEqual(cells("r1"));
    expect(cells("r2")).not.toContain(pounds(totalOf("11 Jan")));
    expect(r("r2").report.note).toBe(changeLine(19535, 19535));
    expect(r("r2").report.note).toBe("Level with the week before: £19,535 both weeks.");
    expect(r("r2").log.join(" ")).not.toContain(fileName("11 Jan"));
    expect(r("r2").status).toBe("Completed");
  });

  it("dates the missing file a day after the run that needed it", () => {
    const added = FOLDER.find((f) => f.week === "11 Jan")!.added;
    expect(added).toBe("Tue 19 Jan, 10:12");
    expect(r("r2").when).toBe("Mon 18 Jan, 07:00");
    expect(r("r2").why).toContain("Tuesday 19 January at 10:12");
    /* every other run's file was there before its Monday */
    expect(FOLDER.find((f) => f.week === "4 Jan")!.added).toMatch(/^Sun 10 Jan/);
    expect(FOLDER.find((f) => f.week === "18 Jan")!.added).toMatch(/^Sun 24 Jan/);
  });

  it("writes the third run from the week of 18 January, against 11 January", () => {
    const shops = TAKINGS["18 Jan"].shops;
    expect(cells("r3")).toEqual([...shops.map(pounds), pounds(19020)]);
    expect(r("r3").report.note).toBe("Up £585 (3.2 per cent) on the week before, £18,435.");
    expect(r("r3").why).toContain(pounds(19020));
    expect(r("r3").why).toContain(pounds(18435));
  });

  it("lists every shop on every report, and every run says Completed", () => {
    for (const x of run.runs) {
      expect(x.report.rows.map((row) => row.label)).toEqual([...SHOPS, "Total"]);
      expect(x.status).toBe("Completed");
    }
    expect(run.runs.filter((x) => x.bad)).toHaveLength(1);
  });
});

describe("AI Fluent 209, Work that runs on Mondays", () => {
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

  it("teaches the three habits: check the first runs, a person before it is sent, know where Pause is", () => {
    const text = strings(M.learn).join("\n");
    for (const t of ["When it runs, and when it stops", "What it reads", "What it makes", "Who sees it", "Completed means it ran", "A draft for you, first", "Find Pause before you need it"]) expect(text).toContain(t);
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

  it("shows the per-tool schedule block: two lines a tool, each with a source, each saying how to pause or what limits it", () => {
    const tf = M.learn.find((L) => L.kind === "toolFacts");
    expect(tf && tf.kind === "toolFacts" && tf.topics).toEqual(["schedule"]);
    expect(tf && tf.kind === "toolFacts" && tf.note).toMatch(/You may not have this yet/);
    for (const t of ["copilot", "chatgpt", "claude", "gemini"] as const) {
      const f = factsFor(t, ["schedule"]);
      expect(f).toHaveLength(2);
      for (const x of f) expect(x.source, x.feature).toMatch(/^https:\/\//);
      expect(f.map((x) => x.detail).join(" "), t).toMatch(/pause/i);
    }
  });

  it("never gives one tool two lines with the same name", () => {
    const seen = new Set<string>();
    for (const f of TOOL_FACTS) {
      const k = `${f.tool}|${f.feature}`;
      expect(seen.has(k), k).toBe(false);
      seen.add(k);
    }
  });

  it("offers three options on each of the five settings, one right, and who sees it says where each run goes", () => {
    expect(run.setup.map((f) => f.id)).toEqual(["when", "uses", "makes", "who", "ends"]);
    for (const f of run.setup) {
      expect(f.options, f.id).toHaveLength(3);
      expect(f.options.filter((o) => o.right), f.id).toHaveLength(1);
    }
    const who = run.setup.find((f) => f.id === "who")!;
    expect(who.options.every((o) => o.shows)).toBe(true);
    expect(who.options.find((o) => o.right)!.shows).toMatch(/draft/i);
    expect(who.options.map((o) => o.shows)).toContain("Sent to 4 people");
  });

  it("offers one right answer in each three-way choice", () => {
    for (const c of [run.why, run.fix]) {
      expect(c).toHaveLength(3);
      expect(c.filter((x) => x.right)).toHaveLength(1);
    }
    expect(run.fix.find((x) => x.right)!.text).toMatch(/not there/);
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
