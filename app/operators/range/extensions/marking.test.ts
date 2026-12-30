import { describe, expect, it } from "vitest";
import { dealSeats, logFeedback, probeSummary, seatRight, markBuckets, markCompose, markLog, markOrder, markPickAll, moveCard, reveal, scrambledOrder, reflectionScore } from "./marking";
import type { BucketItem, ComposeSlot, LogLine, OrderCard, PickOption } from "./types";

/* The extension surfaces mark the module's way: wrong picks are marked,
 * missing ones are only counted, and "stuck? reveal" gives the right answer. */

const items: BucketItem[] = [
  { label: "a", bucket: "in", note: "" },
  { label: "b", bucket: "out", note: "" },
  { label: "c", bucket: "ask", note: "" },
];

describe("markBuckets", () => {
  it("is not solved until every item is placed", () => {
    const m = markBuckets(items, { "0": "in", "1": "out" });
    expect(m.allPicked).toBe(false);
    expect(m.solved).toBe(false);
    expect(m.wrong).toEqual([]);
  });
  it("marks only the misplaced items", () => {
    const m = markBuckets(items, { "0": "in", "1": "ask", "2": "out" });
    expect(m.allPicked).toBe(true);
    expect(m.wrong).toEqual([1, 2]);
    expect(m.solved).toBe(false);
  });
  it("solves when every item is in its bucket, and reveal gives exactly that", () => {
    expect(markBuckets(items, { "0": "in", "1": "out", "2": "ask" }).solved).toBe(true);
    expect(markBuckets(items, reveal.buckets(items)).solved).toBe(true);
  });
});

describe("markPickAll", () => {
  const opts: PickOption[] = [
    { text: "x", correct: true, reason: "" },
    { text: "y", reason: "" },
    { text: "z", correct: true, reason: "" },
  ];
  it("needs every right option and no wrong one", () => {
    expect(markPickAll(opts, []).solved).toBe(false);
    expect(markPickAll(opts, [0]).missing).toBe(1);
    expect(markPickAll(opts, [0, 1, 2]).wrongPicks).toEqual([1]);
    expect(markPickAll(opts, [2, 0]).solved).toBe(true);
    expect(markPickAll(opts, reveal.pickAll(opts)).solved).toBe(true);
  });
});

describe("markLog", () => {
  const lines: LogLine[] = [
    { time: "18:04", text: "fine", note: "" },
    { time: "18:40", text: "scope slip", rule: "Scope", note: "" },
    { time: "22:30", text: "late", rule: "Timebox", note: "" },
  ];
  it("counts missed slips without saying which", () => {
    const m = markLog(lines, { "1": "Scope" });
    expect(m.flagged).toBe(1);
    expect(m.missed).toBe(1);
    expect(m.wrongFlags).toEqual([]);
    expect(m.wrongRules).toEqual([]);
    expect(m.solved).toBe(false);
  });
  it("marks a fine line that was flagged, and a slip given the wrong rule", () => {
    const m = markLog(lines, { "0": "Scope", "1": "Timebox", "2": "Timebox" });
    expect(m.wrongFlags).toEqual([0]);
    expect(m.wrongRules).toEqual([1]);
    expect(m.solved).toBe(false);
  });
  it("treats a flag with no rule chosen as not yet right", () => {
    const m = markLog(lines, { "1": "", "2": "Timebox" });
    expect(m.unnamed).toBe(1);
    expect(m.wrongRules).toEqual([1]);
    expect(m.solved).toBe(false);
  });
  it("solves with every slip flagged and named, and the fine lines left alone", () => {
    expect(markLog(lines, { "1": "Scope", "2": "Timebox" }).solved).toBe(true);
    expect(markLog(lines, reveal.log(lines)).solved).toBe(true);
  });
});

describe("a line that breaks two rules", () => {
  const lines: LogLine[] = [
    { time: "1", text: "both", rule: "Old version", also: "Open to all", note: "" },
    { time: "2", text: "fine", note: "" },
  ];
  it("takes either rule as right, and no other", () => {
    expect(markLog(lines, { "0": "Old version" }).solved).toBe(true);
    expect(markLog(lines, { "0": "Open to all" }).solved).toBe(true);
    expect(markLog(lines, { "0": "Wrong place" }).wrongRules).toEqual([0]);
    expect(markLog(lines, { "0": "" }).solved).toBe(false);
  });
  it("gives a clue only on a rule it does not break", () => {
    expect(logFeedback(lines, { "0": "Open to all" })).toEqual({});
    expect(logFeedback(lines, { "0": "Wrong place" })["0"].kind).toBe("rule");
  });
});

describe("the list of requests sent", () => {
  const part = { fields: [{ key: "as", label: "signed in as", options: ["tester01", "tester02"] }, { key: "id", label: "id", options: ["1", "2"] }] };
  it("always names the account, changed or not", () => {
    expect(probeSummary(part, { id: "2" })).toBe("signed in as tester01 · id 2");
    expect(probeSummary(part, { as: "tester02", id: "1" })).toBe("signed in as tester02 · id 1");
  });
});

describe("order cards", () => {
  const cards: OrderCard[] = [
    { text: "report", step: 2, tag: "Reporting" },
    { text: "recon", step: 0, tag: "Recon" },
    { text: "scan", step: 1, tag: "Scanning" },
  ];
  it("marks the positions holding the wrong card", () => {
    expect(markOrder(cards, [0, 1, 2]).wrongPositions).toEqual([0, 1, 2]);
    expect(markOrder(cards, [1, 0, 2]).wrongPositions).toEqual([1, 2]);
    expect(markOrder(cards, [1, 2, 0]).solved).toBe(true);
    expect(markOrder(cards, reveal.order(cards)).solved).toBe(true);
  });
  it("refuses an incomplete or repeated order", () => {
    expect(markOrder(cards, [1, 2]).solved).toBe(false);
    expect(markOrder(cards, [1, 1, 0]).solved).toBe(false);
  });
  it("moves a card one place and ignores moves off either end", () => {
    expect(moveCard([0, 1, 2], 1, -1)).toEqual([1, 0, 2]);
    expect(moveCard([0, 1, 2], 1, 1)).toEqual([0, 2, 1]);
    expect(moveCard([0, 1, 2], 0, -1)).toEqual([0, 1, 2]);
    expect(moveCard([0, 1, 2], 2, 1)).toEqual([0, 1, 2]);
  });
  it("never starts already in order, even when the shuffle would", () => {
    const identity = () => 0.999999; // j = i every time: the shuffle changes nothing
    const o = scrambledOrder(5, identity);
    expect(o.some((v, i) => v !== i)).toBe(true);
    expect([...o].sort()).toEqual([0, 1, 2, 3, 4]);
    for (let t = 0; t < 50; t++) {
      const r = scrambledOrder(5);
      expect(r.some((v, i) => v !== i)).toBe(true);
    }
  });
  it("never deals the answer when the cards are stored out of order", () => {
    // Stored order 2,0,1 means the right deal is [1, 2, 0].
    const cards = [{ text: "c", step: 2 }, { text: "a", step: 0 }, { text: "b", step: 1 }] as unknown as Parameters<typeof markOrder>[0];
    const right = (o: number[]) => markOrder(cards, o).solved;
    expect(right([1, 2, 0])).toBe(true);
    for (let t = 0; t < 300; t++) expect(right(scrambledOrder(3, Math.random, right))).toBe(false);
    // A stuck random source falls back to reversed; when reversed is the answer it still is not dealt.
    const rev = [{ text: "c", step: 2 }, { text: "b", step: 1 }, { text: "a", step: 0 }] as unknown as Parameters<typeof markOrder>[0];
    const revRight = (o: number[]) => markOrder(rev, o).solved;
    const o = scrambledOrder(3, () => 0.999999, revRight);
    expect(revRight(o)).toBe(false);
    expect([...o].sort()).toEqual([0, 1, 2]);
  });
});

describe("markCompose", () => {
  const slots: ComposeSlot[] = [
    { label: "found", options: [{ text: "a", reason: "" }, { text: "b", correct: true, reason: "" }] },
    { label: "fix", options: [{ text: "c", correct: true, reason: "" }, { text: "d", reason: "" }] },
  ];
  it("needs every slot filled with its right sentence", () => {
    expect(markCompose(slots, { "0": 1 }).allPicked).toBe(false);
    expect(markCompose(slots, { "0": 0, "1": 0 }).wrong).toEqual([0]);
    expect(markCompose(slots, { "0": 1, "1": 0 }).solved).toBe(true);
    expect(markCompose(slots, reveal.compose(slots)).solved).toBe(true);
  });
});

describe("reflectionScore", () => {
  const q = (right: number) => ({ q: "Why?", idea: "Scope", options: [0, 1, 2, 3].map((i) => ({ text: `o${i}`, correct: i === right, reason: "r" })) });
  const qs = [q(0), q(2), q(3)];
  it("counts nothing before any answer", () => {
    expect(reflectionScore(qs, {})).toEqual({ total: 3, answered: 0, firstTry: 0, done: false });
  });
  it("counts a question answered once its right option is picked, first try only when it was the only pick", () => {
    const s = reflectionScore(qs, { "0": [0], "1": [1, 3, 2], "2": [1] });
    expect(s).toEqual({ total: 3, answered: 2, firstTry: 1, done: false });
  });
  it("is done when every question is answered, however many tries it took", () => {
    expect(reflectionScore(qs, { "0": [3, 0], "1": [2], "2": [0, 1, 3] })).toEqual({ total: 3, answered: 3, firstTry: 1, done: true });
  });
  it("ignores junk in the saved tries", () => {
    expect(reflectionScore(qs, { "0": "x" as unknown as number[], "5": [0] }).answered).toBe(0);
  });
});

describe("where the right line sits in a note", () => {
  // A small repeatable random source, so a failure can be read.
  const seeded = (n: number) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
  it("uses every place about equally, and never the same one three slots running", () => {
    for (let run = 1; run <= 300; run++) {
      for (const slots of [5, 6]) {
        const seats = dealSeats(Array(slots).fill(3), seeded(run));
        expect(seats).toHaveLength(slots);
        for (const s of [0, 1, 2]) expect(seats.filter((x) => x === s).length, seats.join("")).toBeLessThanOrEqual(2);
      }
    }
  });
  it("does not settle into one pattern", () => {
    expect(new Set(Array.from({ length: 50 }, (_, i) => dealSeats([3, 3, 3, 3, 3, 3], seeded(i * 7919 + 1)).join(""))).size).toBeGreaterThan(10);
  });
  it("moves the right option there and keeps every option once", () => {
    expect(seatRight([2, 0, 1], 0, 2)).toEqual([2, 1, 0]);
    expect(seatRight([2, 0, 1], 0, 1)).toEqual([2, 0, 1]);
    expect(seatRight([2, 0, 1], 5, 1)).toEqual([2, 0, 1]);
  });
});
