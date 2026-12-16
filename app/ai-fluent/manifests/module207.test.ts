import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type InstructPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { factsFor, TOOL_FACTS } from "@/app/ai-fluent/toolFacts";
import { BOOKCASE, FLUENT_MODULE_207, LIMIT, NEW_WEEKS, OLD_WEEKS, TEST_REPLY, TEST_WORDS, WITH_VAT, WORKSHOP, YEAR, words } from "./module207";

/* Module 207: what to save, where it lives, testing it, keeping it up to
 * date, the per-tool block and the key card; one scripted practice with a
 * one-off fact and a customer's details among the lines to save, a test
 * reply that misses the length line, and an old saved lead time that goes
 * out of date; five Prove items. Every figure is worked out again here. */

const M = FLUENT_MODULE_207;
const block = M.tracks.general!;
const practises = practisesOf(block);
const run = practises[0] as InstructPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const BACKSLASH = String.fromCharCode(92);

describe("module 207: names", () => {
  const text = JSON.stringify(M);
  it("sets its own invented workshop and recent chats", () => {
    expect(M.sim?.company).toBe(WORKSHOP);
    expect(WORKSHOP).toBe("Brackwell Joinery");
    expect(M.sim?.recents?.length).toBeGreaterThanOrEqual(3);
    expect(text).not.toMatch(/Priya|\bTom\b|Grace\b|Halloway|Kestle|Fenmoor/);
  });
  it("never shows the library number, never names a job in its title, and has no email address", () => {
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b207\b/);
    expect(M.title).toBe("Save your way of working");
    expect(text).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.-]+/);
    expect(text).not.toMatch(/saves? (an|\d+) (hour|minute)/i);
  });
  it("puts the work on the account the company gave the learner, and says customer emails are allowed in it", () => {
    expect(run.scene).toMatch(/on the account your company gave you, which your company allows for customer emails/);
  });
  it("takes its only phone number from Ofcom's drama range", () => {
    const phones = text.match(/0\d{3,4} ?\d{3} ?\d{3,4}/g) ?? [];
    expect(phones).toEqual(["07700 900417"]);
  });
});

describe("module 207: the figures", () => {
  it("prices the bookcase with VAT at 20 per cent", () => {
    expect(WITH_VAT).toBe(768);
    expect(TEST_REPLY).toContain(`£${BOOKCASE} before VAT, or £${WITH_VAT} with VAT at 20%`);
  });
  it("writes a test reply over the length line, and says how long it is", () => {
    expect(TEST_WORDS).toBe(words(TEST_REPLY));
    expect(TEST_WORDS).toBeGreaterThan(LIMIT);
    expect(run.test.checks.find((c) => c.line === "short")!.why).toBe(`It runs to ${TEST_WORDS} words, over the ${LIMIT} you saved.`);
  });
  it("follows every other kept line in the test reply", () => {
    expect(TEST_REPLY).toMatch(/colour/);
    expect(TEST_REPLY).toMatch(/metres/);
    expect(TEST_REPLY).not.toMatch(/color|apologize|meter\b/);
    expect(TEST_REPLY.trim().endsWith(`The team at ${WORKSHOP}`)).toBe(true);
  });
  it("quotes the old lead time from the saved line, which the news has overtaken", () => {
    expect(run.saved.text).toContain(`${OLD_WEEKS} weeks`);
    expect(run.later.news).toContain(`${NEW_WEEKS} weeks`);
    const wrong = run.later.reply.filter((r) => r.wrong);
    expect(wrong).toHaveLength(1);
    expect(wrong[0].text).toContain(`${OLD_WEEKS} weeks`);
    expect(wrong[0].fixed).toBeTruthy();
    expect(wrong[0].fixed).not.toMatch(/\d+ weeks/);
    expect(run.later.fixed).not.toMatch(/\d+ weeks/);
  });
});

describe("module 207: the planted mistakes", () => {
  it("offers four lines worth saving and two that stay out: one job's price and a customer's details", () => {
    expect(run.candidates.filter((c) => c.keep).map((c) => c.id).sort()).toEqual(["short", "sign", "spell", "vat"]);
    expect(run.candidates.filter((c) => !c.keep).map((c) => c.id).sort()).toEqual(["customer", "oneoff"]);
    for (const c of run.candidates) expect(c.why.length, c.id).toBeGreaterThan(10);
  });
  it("backs every kept line with at least two corrections in the past chats", () => {
    const said = run.chats.map((c) => c.correction).join(" ");
    expect(said.match(/British spelling|apologise/g)!.length).toBeGreaterThanOrEqual(2);
    expect(said.match(/with VAT/g)!.length).toBeGreaterThanOrEqual(2);
    expect(said.match(/sign/gi)!.length).toBeGreaterThanOrEqual(2);
    expect(said).toContain(`under ${LIMIT} words`);
  });
  it("checks each kept line once in the test, and only the length line is missed", () => {
    expect(run.test.checks.map((c) => c.line).sort()).toEqual(["short", "sign", "spell", "vat"]);
    expect(run.test.checks.filter((c) => !c.followed).map((c) => c.line)).toEqual(["short"]);
  });
  it("offers one right answer in each three-way choice", () => {
    for (const c of [run.test.fix, run.later.fix]) {
      expect(c).toHaveLength(3);
      expect(c.filter((x) => x.right)).toHaveLength(1);
    }
    expect(run.later.fix.find((x) => x.right)!.text).toMatch(/saved line/);
  });
});

describe("AI Fluent 207, Save your way of working", () => {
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

  it("teaches the habits: what to save and leave out, test on a new case, fix the line not the reply", () => {
    const text = strings(M.learn).join("\n");
    for (const t of ["How you like things", "One job's facts", "People's details and passwords", "Give it something new", "Check each line", "Fix the line, not the reply", "deleting a chat does not delete a saved memory, and in ChatGPT it may not"]) expect(text).toContain(t);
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

  it("shows the per-tool block: two lines a tool, each with a source, and says you may not have it all", () => {
    const tf = M.learn.find((L) => L.kind === "toolFacts");
    expect(tf && tf.kind === "toolFacts" && tf.topics).toEqual(["instruct"]);
    expect(tf && tf.kind === "toolFacts" && tf.note).toMatch(/You may not have all of this yet/);
    for (const t of ["copilot", "chatgpt", "claude", "gemini"] as const) {
      const f = factsFor(t, ["instruct"]);
      expect(f).toHaveLength(2);
      for (const x of f) expect(x.source, x.feature).toMatch(/^https:\/\//);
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

describe("module 207: dates and what the test reply may say", () => {
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  it(`gives each past chat the right weekday in ${YEAR}`, () => {
    for (const c of run.chats) {
      const [day, date, month] = c.when.split(" ");
      const d = new Date(Date.UTC(YEAR, MONTHS.indexOf(month), Number(date)));
      expect(DAYS[d.getUTCDay()], c.when).toBe(day);
    }
  });
  it("only says what the request or a saved line gave it, so length is the only fault", () => {
    const given = `${run.test.ask} ${run.saved.text} ${run.candidates.map((c) => c.text).join(" ")}`;
    for (const fact of ["visit to measure", "adjustable shelves", "primer and two coats", "fitting on the day it is finished", "cupboard below the shelves", "scribed edge", "2.1 metres", `£${BOOKCASE}`, `${OLD_WEEKS} weeks from the deposit`]) {
      expect(TEST_REPLY, fact).toContain(fact);
      expect(given, fact).toContain(fact);
    }
  });
  it("never says whether the staircase price is before VAT, since the chat does not", () => {
    expect(run.candidates.find((c) => c.id === "oneoff")!.text).not.toMatch(/VAT/);
  });
});
