import { describe, expect, it } from "vitest";
import { LIBRARY } from "./catalogue";
import { coreMatches, searchModules } from "./work";
import { LIBRARY_MANIFESTS } from "@/app/ai-fluent/manifests/library";

/* The picker card (catalogue.ts) and the module itself (its manifest) say
 * the same title, minutes and promise, so the two cannot drift apart.
 *
 * NOT_YET: modules whose card and manifest still differ, for their own
 * builders to align. Take a number out once it matches; the last test
 * fails while a listed module already matches, so the list only shrinks. */
const NOT_YET = new Set<number>([]);

const card = (n: number) => {
  const row = LIBRARY.find((x) => x.n === n);
  return row && { title: row.title, minutes: row.minutes, promise: row.promise };
};
const own = (n: number) => {
  const m = LIBRARY_MANIFESTS[n]!;
  return { title: m.title, minutes: m.minutes, promise: m.promise };
};

describe("AI Fluent library: the catalogue matches each manifest", () => {
  for (const n of Object.keys(LIBRARY_MANIFESTS).map(Number)) {
    if (NOT_YET.has(n)) continue;
    it(`module ${n}`, () => {
      expect(card(n), `catalogue row ${n}`).toBeTruthy();
      expect(card(n)).toEqual(own(n));
    });
  }

  it("lists only modules that still differ as not yet aligned", () => {
    for (const n of NOT_YET) {
      if (!LIBRARY_MANIFESTS[n]) continue;
      expect(card(n), `${n} now matches: take it out of NOT_YET`).not.toEqual(own(n));
    }
  });
});

/* When a promise was rewritten to match its manifest, every word of the old
 * promise must still find the module in the picker's search, through the
 * hidden search words if the new promise dropped it. (101, 104 and 105 are
 * core modules: the picker does not search their promise.) */
const OLD_PROMISES: Record<number, string> = {
  208: "Make a helper that answers from your files and says when it cannot.",
  209: "Set up a weekly job, check it, and switch it off.",
  301: "Turn a messy inbox and diary into a clear plan.",
  302: "Give visitors and callers the right answer, fast.",
  303: "Clear invoices faster without paying a fraudster.",
  304: "Write commentary where every reason has a source.",
  305: "Code transactions and spot pay changes before payday, with AI as a second pair of eyes.",
  312: "Turn what an expert knows into training that is right.",
  313: "Write a report that shows trouble early.",
  316: "Challenge papers better and choose where AI belongs in your team.",
  315: "Go from notes to minutes a board will approve.",
  320: "Get the right information out of a drawing without trusting it to measure.",
  322: "Level quotes fast and know where AI quantities go wrong.",
  323: "Turn a site visit into a draft without a word you did not see.",
  324: "Finish the paperwork before you leave site.",
  325: "Use AI to find what you missed, never to sign your risk assessment.",
  326: "Turn a photo and a voice note into a quote you would send.",
  327: "Quotes, chasers and cash sorted in one afternoon a week.",
  328: "Get to the right page faster, and know when to stop. Use AI to get to the right page of the right manual faster, and stop where the manual says stop.",
  329: "Turn messy shop-floor records into action.",
  330: "Stay on top of repairs without letting a hazard slip.",
  331: "Work faster and keep every result traceable. Use AI to summarise results, papers and SOP changes faster.",
  336: "Faster notes and replies that are still true.",
  337: "Read an error or a log with AI, and give the person an answer they understand.",
  338: "Handovers, late orders and stock gaps sorted in minutes.",
  339: "Rotas, reviews and team messages from your phone.",
  340: "Letters, minutes and papers for health teams, inside the rules.",
  341: "Say it, check it, then record it.",
  343: "Better resources and reports, with every child's details kept safe.",
  342: "Use AI for write-ups without handing over your judgement.",
  346: "Understand an instruction, report a problem and message the team, from your phone.",
  347: "Prep lists, orders and menu wording, with every allergy answer from the label.",
  348: "Write down what happened, in order, without adding a thing you did not see.",
  351: "Plans, records and paperwork for outdoor work, with labels and rules checked.",
  353: "Learn faster with AI, and still be able to do it yourself.",
  354: "Write small scripts and code with AI, and test them before anyone relies on them.",
  355: "Turn a question into a query, and prove the answer before you share it.",
};
const STOP = new Set(["and", "are", "the", "you", "your", "that", "from", "into", "when", "with", "without", "would", "says", "set", "get", "make", "turn", "cannot", "off", "out", "its", "check", "job", "right"]);

describe("AI Fluent library: old promise words still find their module", () => {
  for (const [n, old] of Object.entries(OLD_PROMISES)) {
    const words = old.toLowerCase().replace(/[^a-z ]+/g, " ").split(" ").filter((w) => w.length >= 3 && !STOP.has(w));
    it(`module ${n}: ${words.join(", ")}`, () => {
      for (const w of words) expect(searchModules(w, LIBRARY).has(Number(n)), `"${w}" finds ${n}`).toBe(true);
      if (Number(n) === 209) expect(searchModules("switch it off", LIBRARY).has(209)).toBe(true);
      if (Number(n) === 326) expect(searchModules("voice note", LIBRARY).has(326)).toBe(true);
    });
  }
});

describe("AI Fluent library: core modules found by their old promise words", () => {
  const core = LIBRARY.filter((m) => m.group === "core");
  const finds = (q: string) => coreMatches(q, core).map((m) => m.n);
  it("finds 101, 104 and 105 by the words their cards used to carry", () => {
    for (const q of ["today", "version"]) expect(finds(q), q).toContain(101);
    for (const q of ["count", "open", "trace"]) expect(finds(q), q).toContain(104);
    for (const q of ["brief", "plan", "approve", "steps"]) expect(finds(q), q).toContain(105);
  });
});

/* A promise says what the learner can do, never how much time it saves
 * or an outcome nobody can promise. How fast a tool runs may be described
 * in a lesson; a promise or a heading does not sell speed. */
describe("AI Fluent library: no promise or heading sells speed", () => {
  const SPEED = /\bfaster\b|\bquicker\b|\bfast\b|in minutes|saves? (you )?time/i;
  it("no available module's promise", () => {
    for (const m of LIBRARY.filter((x) => x.available)) expect(m.promise, String(m.n)).not.toMatch(SPEED);
  });
  /* Those whose wording sold speed until December 2026. Others may say how
   * fast the tool runs (308, 330), or that a good question makes checking
   * quicker (104). */
  it("no Learn heading, lead or card title in the modules that were reworded", () => {
    for (const [n, m] of Object.entries(LIBRARY_MANIFESTS).filter(([k]) => [208, 301, 303, 318, 322, 328, 331, 332].includes(Number(k)))) {
      for (const L of m!.learn) {
        const own = [L.heading, "lead" in L ? L.lead : "", ...("cards" in L && L.cards ? L.cards.map((c) => c.title) : [])].join(" ");
        expect(own, n).not.toMatch(SPEED);
      }
    }
  });
});

/* The date the facts were checked is printed under every tool block, so a
 * heading never says "this month": it would go stale. */
describe("tool screen headings", () => {
  it("never date themselves", () => {
    for (const [n, m] of Object.entries(LIBRARY_MANIFESTS)) {
      for (const s of m!.learn) if (s.kind === "toolFacts") expect(`${s.heading} ${s.lead ?? ""}`, n).not.toMatch(/this month/i);
    }
  });
});
