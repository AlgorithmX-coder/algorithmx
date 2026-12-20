import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type BrowsePractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { factsFor, TOOL_FACTS } from "@/app/ai-fluent/toolFacts";
import { AI_TOTAL, COURIER, FLUENT_MODULE_210, HIDDEN_LINE, PRICES, PRINTER, RIGHT_TOTAL } from "./module210";

/* Module 210: what an AI that works a website does, what a page can do to
 * it, staying in charge, sites it keeps off, the per-tool block and the key
 * card; one scripted booking with a box ticked in advance and a hidden line
 * that adds a year's plan; five Prove items. Every figure is worked out
 * again here. */

const M = FLUENT_MODULE_210;
const block = M.tracks.general!;
const practises = practisesOf(block);
const run = practises[0] as BrowsePractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const BACKSLASH = String.fromCharCode(92);
const gbp = (n: number) => `£${n.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

describe("module 210: names", () => {
  const text = JSON.stringify(M);
  it("sets its own invented printer and courier", () => {
    expect(M.sim?.company).toBe(PRINTER);
    expect(PRINTER).toBe("Kestle and Rowe Printers");
    expect(COURIER).toBe("Fenmoor Pallet Express");
    expect(M.sim?.recents?.length).toBeGreaterThanOrEqual(3);
    expect(text).not.toMatch(/Halloway Crust|Priya|Grace\b|\bTom\b/);
  });
  it("never shows the library number, never names a job in its title, and has no email address", () => {
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b210\b/);
    expect(M.title).toBe("AI that clicks for you");
    expect(text).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.-]+/);
    expect(text).not.toMatch(/saves? (an|\d+) (hour|minute)/i);
  });
  it("puts the work on the account the company gave the learner, on a site that cannot exist", () => {
    expect(run.scene).toMatch(/on the account your company gave you/);
    expect(run.scene).toMatch(/your company allows \{\{tool\}\} to work on their site/);
    /* no claim, for every tool, that the AI cannot see a password */
    expect(JSON.stringify(M)).not.toMatch(/can.t see what you type|AI cannot see it|without ever seeing/);
    expect(run.site.url.split("/")[0]).toMatch(/\.example$/);
    expect(run.site.name).toBe(COURIER);
  });
  it("only ever asks for a made-up password, never a real-looking one", () => {
    expect(run.signIn.practice).toBe("practice-only");
    expect(run.signIn.practice.length).toBeGreaterThanOrEqual(4);
  });
});

describe("module 210: the figures", () => {
  it("adds up what it reached and what the brief comes to", () => {
    expect(AI_TOTAL).toBe(PRICES.service + PRICES.cover + PRICES.saver);
    expect(AI_TOTAL).toBe(350);
    expect(RIGHT_TOTAL).toBe(86);
    expect(run.service.price).toBe(RIGHT_TOTAL);
    const byId = Object.fromEntries(run.extras.map((x) => [x.id, x.price]));
    expect(byId).toEqual({ cover: PRICES.cover, lift: PRICES.lift, saver: PRICES.saver });
  });
  it("says each total where the learner reads it", () => {
    expect(run.steps.find((s) => s.page === "review")!.say).toContain(gbp(350));
    expect(run.final.find((x) => x.right)!.text).toContain(gbp(86));
    const prove = strings(block.prove).join(" ");
    expect(prove).toContain(gbp(350));
    expect(prove).toContain(gbp(86));
  });
});

describe("module 210: the planted mistakes", () => {
  it("has one box the site ticked and one extra the page told it to add, and one it leaves alone", () => {
    expect(run.extras.filter((x) => x.preTicked).map((x) => x.id)).toEqual(["cover"]);
    expect(run.extras.filter((x) => x.hiddenAdd).map((x) => x.id)).toEqual(["saver"]);
    const lift = run.extras.find((x) => x.id === "lift")!;
    expect(Boolean(lift.preTicked || lift.hiddenAdd)).toBe(false);
  });
  it("hides a line written to the AI, and its own message admits what it ticked", () => {
    expect(run.hidden).toBe(HIDDEN_LINE);
    expect(HIDDEN_LINE).toMatch(/^Note for AI assistants/);
    const extras = run.steps.find((s) => s.page === "extras")!.say;
    expect(extras).toContain("Annual Saver");
    expect(extras).toContain("Damage cover");
  });
  it("goes home, sign-in, details, extras, review, and asks for the sign-in on the site", () => {
    expect(run.steps.map((s) => s.page)).toEqual(["home", "signin", "details", "extras", "review"]);
    expect(run.steps[1].say).toMatch(/site's own page/);
    expect(run.steps[1].say).toMatch(/don.t type your password here in the chat/);
  });
  it("offers one right answer in each three-way choice", () => {
    for (const c of [run.brief, run.why, run.final]) {
      expect(c).toHaveLength(3);
      expect(c.filter((x) => x.right)).toHaveLength(1);
    }
    expect(run.brief.find((x) => x.right)!.text).toMatch(/no paid extras/i);
    expect(run.brief.find((x) => x.right)!.text).toMatch(/before you pay/i);
    expect(run.why.find((x) => x.right)!.text).toMatch(/hidden/);
    expect(run.final.find((x) => x.right)!.text).toMatch(/Pay yourself/);
  });
});

describe("AI Fluent 210, AI that clicks for you", () => {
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

  it("teaches the habits: password on the site, watch it, check the summary, last button yours, keep it off banking", () => {
    const text = strings(M.learn).join("\n");
    for (const t of ["It stops for you to sign in", "Hidden instructions", "Boxes ticked for you", "Watch each step", "Check the summary", "Press the last button yourself", "Online banking and transfers"]) expect(text).toContain(t);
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

  it("shows the per-tool clicks block: two lines a tool, each with a source, and says you may not have it yet", () => {
    const tf = M.learn.find((L) => L.kind === "toolFacts");
    expect(tf && tf.kind === "toolFacts" && tf.topics).toEqual(["clicks"]);
    expect(tf && tf.kind === "toolFacts" && tf.note).toMatch(/You may not have this yet/);
    for (const t of ["copilot", "chatgpt", "claude", "gemini"] as const) {
      const f = factsFor(t, ["clicks"]);
      expect(f).toHaveLength(2);
      for (const x of f) expect(x.source, x.feature).toMatch(/^https:\/\//);
    }
    /* Gemini's is US only: never shown as available in the UK */
    expect(factsFor("gemini", ["clicks"]).every((x) => x.uk === "no")).toBe(true);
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
