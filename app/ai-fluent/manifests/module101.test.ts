import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, fill, practisesOf, type BinsPractise, type LoopPractise, type SpotPractise } from "@/app/ai-cleared/engine/types";
import { learnScreenText } from "@/app/ai-fluent/notes/cardText";
import { detectElements } from "@/app/ai-fluent/engine/rubric";
import { fluentTurnReply } from "@/app/ai-fluent/engine/scripted";
import { buildScreens } from "@/app/corporate-v2/player/screens";
import { FLUENT_MODULE_101 } from "./module101";

/* Module 101 sets the standard for the library: Learn in 4 to 6 screens
 * after the intro, short cards from many kinds of work, the data rule as
 * the owner wrote it, twelve requests in four bins with the three "not a
 * job for AI" cases, one run whose reply carries the planted count, and
 * five Prove items whose right answer is not always the longest. */

const M = FLUENT_MODULE_101;
const block = M.tracks.general!;
const practises = practisesOf(block);
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const BACKSLASH = String.fromCharCode(92);

describe("AI Fluent 101, What your AI can do now", () => {
  it("has 4 to 6 Learn screens after the intro, ending on the key card", () => {
    expect(M.learn[0].kind).toBe("intro");
    const after = M.learn.length - 1;
    expect(after).toBeGreaterThanOrEqual(4);
    expect(after).toBeLessThanOrEqual(6);
    expect(M.keyCards).toEqual([M.learn.length - 1]);
    const key = M.learn[M.learn.length - 1];
    expect(key.kind).toBe("cards");
    if (key.kind !== "cards") return;
    expect(key.cards!.map((c) => c.title)).toEqual(["Trust it with", "Never trust it with", "Who signs it off"]);
  });

  it("teaches the six things, each with a different kind of work", () => {
    const six = M.learn.find((L) => L.kind === "cards" && L.eyebrow.includes("six things"));
    if (!six || six.kind !== "cards") throw new Error("missing");
    expect(six.cards!.map((c) => c.title)).toEqual(["Reads what you give it", "Looks things up", "Makes a finished file", "Works inside your apps", "Remembers how you like things", "Carries out a job with several steps"]);
    expect(new Set(six.cards!.map((c) => c.tag)).size).toBe(6);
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

  it("states the data rule as the owner wrote it", () => {
    const text = fill(strings(M.learn).join("\n"), { firm: DEFAULT_FIRM, tool: "copilot" });
    expect(text).toContain("Nothing from work goes in, ever");
    expect(text).toContain("Paying for it yourself does not change this");
    expect(text).toContain("Work data can go in. That is what the licence is for");
    expect(text).toContain("Client secrets, health records, pay and bank details go in only if your company says so. Passwords never.");
    expect(text).toContain("Look for your company's name or a work label on the account. Still not sure: treat it as personal.");
    expect(text).toContain("ask your manager or IT team");
  });

  it("shows the per-tool block for the version and the six things", () => {
    const tf = M.learn.find((L) => L.kind === "toolFacts");
    expect(tf && tf.kind === "toolFacts" && tf.topics).toEqual(["version", "can"]);
  });

  it("sorts twelve requests, three to each bin, from at least ten kinds of work", () => {
    const bins = practises[0] as BinsPractise;
    expect(bins.kind).toBe("bins");
    expect(bins.requests).toHaveLength(12);
    for (const b of bins.bins) expect(bins.requests.filter((r) => r.bin === b.id), b.id).toHaveLength(3);
    expect(new Set(bins.requests.map((r) => r.who)).size).toBeGreaterThanOrEqual(10);
    const not = bins.requests.filter((r) => r.bin === "not").map((r) => r.text.toLowerCase()).join(" ");
    expect(not).toMatch(/allergy/);
    expect(not).toMatch(/sign off/);
    expect(not).toMatch(/let go/);
    expect(bins.requests.filter((r) => r.trap)).toHaveLength(2);
  });

  it("runs one request, whose offline reply carries the planted count the check then finds", () => {
    const loop = practises[1] as LoopPractise;
    const spot = practises[2] as SpotPractise;
    expect(loop.kind).toBe("loop");
    expect(spot.kind).toBe("spot");
    const good = loop.turns[0].placeholder!;
    expect(detectElements(good)).toMatchObject({ reader: true, task: true, format: true });
    const reply = fluentTurnReply(loop.turns[0], good, 1, loop.material!.title);
    expect(reply).toBe(spot.sentences.join("\n\n"));
    expect(spot.sentences[spot.errorIndex]).toContain("36 delivered");
    const note = strings(loop.material).join("\n");
    expect(note).toContain("Insulation roll, 100 mm: 34 rolls");
  });

  it("proves with five items, options of similar length, the right one not always the longest", () => {
    expect(block.prove).toHaveLength(5);
    let longest = 0;
    for (const q of block.prove) {
      if (q.kind !== "choose") continue;
      const lens = q.options.map((o) => o.length);
      expect(Math.max(...lens) / Math.min(...lens), q.stem).toBeLessThan(1.45);
      if (q.options[q.answer].length === Math.max(...lens)) longest++;
    }
    expect(longest).toBeLessThan(block.prove.length);
    expect(M.passMark).toBe(4);
  });

  it("builds on the player: Learn, three practices, five Prove items, the result", () => {
    const screens = buildScreens(M, practises, 5, DEFAULT_FIRM);
    expect(screens.filter((s) => s.kind === "practise")).toHaveLength(3);
    expect(screens.filter((s) => s.kind === "prove")).toHaveLength(5);
    expect(learnScreenText(M.learn[4], (s) => s, DEFAULT_FIRM)).toContain("What yours can do now");
  });

  it("keeps the house rules in every word the learner reads", () => {
    const all = strings([M.learn, block, M.promise, M.title]).join("\n");
    expect(all.includes(String.fromCharCode(0x2014)), "no em-dash").toBe(false);
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(all).not.toContain(BACKSLASH);
    expect(all).not.toMatch(/your firm/i);
    expect(all).not.toMatch(/\{\{(?!tool\}\}|firm\.contact\}\})/);
  });

  it("never shows the library number, and sets its own practice company", () => {
    const all = strings([M.learn, block, M.promise, M.title, M.practiseLine]).join("\n");
    expect(all).not.toMatch(/\b101\b|Core \d of/);
    expect(M.sim?.company).toBe("Tarnbrook Building Services");
    expect(all).not.toMatch(/Marlow Fenwick|rubric/);
  });
});
