import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { LIBRARY } from "@/app/ai-fluent/library/catalogue";
import { factsFor } from "@/app/ai-fluent/toolFacts";
import { CHARITY, FLUENT_MODULE_201, INBOX, RATE_FEB, RATE_NOW, SKIPPED, YEAR, pounds } from "./module201";

/* Module 201: a sorted Monday morning checked before anything goes. Three
 * planted slips (a short email left off the list, a walk-round booked from
 * the first answer in the thread, a draft that agrees a price), each found
 * in its source; the corrected version keeps everything that was right. */

const M = FLUENT_MODULE_201;
const block = M.tracks.general!;
const P = practisesOf(block)[0] as CheckRunPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const all = strings([M.learn, block, M.promise, M.title, M.practiseLine]).join("\n");
const doc = (id: string) => P.docs.find((d) => d.id === id)!;
const text = (id: string, key: string) => [...(doc(id).lines ?? []), ...(doc(id).tail ?? [])].find((l) => l.key === key)!.text;
const step = (id: string) => P.steps.find((s) => s.id === id)!;
const weekday = (day: number, month: number) => new Date(Date.UTC(YEAR, month - 1, day)).toLocaleDateString("en-GB", { weekday: "long", timeZone: "UTC" });

describe("AI Fluent 201, Email and calendar", () => {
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
    for (const L of M.learn) {
      if (L.kind !== "cards") continue;
      for (const c of L.cards ?? []) {
        expect(words(c.body), c.title).toBeLessThanOrEqual(60);
        expect(c.body.toLowerCase().startsWith(c.title.toLowerCase()), c.title).toBe(false);
      }
    }
  });

  it("puts every date on the right weekday", () => {
    expect(weekday(11, 1)).toBe("Monday");
    expect(weekday(5, 1)).toBe("Tuesday");
    expect(weekday(6, 1)).toBe("Wednesday");
    expect(weekday(8, 1)).toBe("Friday");
    expect(weekday(21, 1)).toBe("Thursday");
    expect(weekday(22, 1)).toBe("Friday");
    expect(weekday(17, 2)).toBe("Wednesday");
    expect(P.scene).toContain("Monday 11 January");
  });

  it("leaves one of this morning's reply-today emails off the list", () => {
    const listed = doc("reply").table!.rows.map((r) => r.cells[0]);
    const due = INBOX.filter((m) => m.today);
    const missing = due.filter((m) => !listed.some((who) => m.from.startsWith(who)));
    expect(missing.map((m) => m.key)).toEqual([SKIPPED]);
    expect(listed).toHaveLength(due.length - 1);
    expect(step("count").title).toContain(`lists ${due.length - 1} emails`);
    const short = INBOX.find((m) => m.key === SKIPPED)!;
    expect(words(short.subject)).toBe(5);
    expect(step("count").why).toContain("Five words from your manager");
    /* the reason relies on Priya being the manager, so the scene says so */
    expect(P.scene).toContain("Your manager is Priya Shah.");
    expect(short.from).toBe("Priya Shah");
  });

  /* The faulty answer against its sources, line by line: every difference
   * is one of the planted faults. */
  it("differs from its sources only where a fault is planted", () => {
    const thread = doc("thread").lines!.map((l) => l.text).join("\n");
    const subject = (k: string) => INBOX.find((m) => m.key === k)!.subject;
    const PLANTED = new Set(["s-walk", "d-walk", "d-price", "c-when"]);
    const answer = [...doc("reply").lines!, ...doc("reply").tail!].filter((l) => !l.h);
    expect(answer.map((l) => l.key).filter((k) => !PLANTED.has(k!))).toEqual(["s-room", "s-rate", "d-hi", "d-end"]);
    /* right lines, each backed by its source */
    expect(thread).toContain("The Loft seats 40 and is free on Wednesday 17 February");
    for (const w of [`from ${pounds(RATE_NOW)} to ${pounds(RATE_FEB)}`, "on 1 February", "Book before then"]) expect(thread).toContain(w);
    expect(text("reply", "s-rate")).toContain(`from ${pounds(RATE_NOW)} to ${pounds(RATE_FEB)} on 1 February, unless you book before then`);
    /* the list: each "Today" has a source that asks for today */
    const rows = doc("reply").table!.rows;
    expect(rows.map((r) => r.cells[2])).toEqual(["Today", "Today"]);
    expect(text("thread", "t4")).toContain("Please let me know on Monday.");
    expect(P.scene).toContain("It is Monday 11 January.");
    expect(subject("i-kerry")).toContain("today please");
    expect(rows[1].cells[1]).toBe("Lunch numbers for Thursday");
    /* the invite's hour comes from the thread; only its day and time are wrong */
    expect(text("thread", "t3")).toContain("about an hour");
    expect(text("reply", "c-when")).toContain("14:00 to 15:00, with Tom Hale");
    expect(step("fix").follow!.reply.join("\n")).toContain("10:00 to 11:00, with Tom Hale");
  });

  it("books the walk-round from the first answer when the last one moved it", () => {
    expect(text("thread", "t3")).toContain("Thursday 21 January at 2pm");
    expect(text("thread", "t4")).toContain("Friday 22 January at 10am");
    for (const k of ["s-walk", "d-walk", "c-when"]) expect(text("reply", k), k).toMatch(/Thursday 21 January/);
    expect(step("latest").pick!.right).toEqual(["t4"]);
  });

  it("agrees a price never agreed, and explains the size of the difference", () => {
    expect(text("reply", "d-price")).toContain(`happy to go ahead at the new day rate of ${pounds(RATE_FEB)}`);
    expect(text("thread", "t5")).toContain(`Book before then and it stays at ${pounds(RATE_NOW)}`);
    expect(RATE_FEB - RATE_NOW).toBe(90);
    expect(step("promise").why).toContain(`${pounds(RATE_FEB - RATE_NOW)} more for the same day`);
    for (const st of P.steps) if (st.pick) for (const k of st.pick.right) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
  });

  it("keeps everything that was right in the first answer, and fixes the three slips", () => {
    const rw = step("fix").follow!.reply.join("\n");
    /* right the first time, and still there */
    expect(rw).toContain(text("reply", "s-room"));
    expect(rw).toContain(text("reply", "s-rate"));
    expect(rw).toContain(text("reply", "d-hi"));
    expect(rw).toContain(text("reply", "d-end"));
    expect(rw).toContain("with Tom Hale");
    /* fixed */
    expect(rw).not.toMatch(/Thursday 21 January at 2pm is great|Thursday 21 January, 14:00/);
    expect(rw).toContain("Friday 22 January at 10am is great");
    expect(rw).toContain("Friday 22 January, 10:00 to 11:00");
    expect(rw).not.toMatch(/happy to go ahead/);
    expect(rw).toContain(`hold the Loft for 17 February at ${pounds(RATE_NOW)}`);
    /* Priya is added by the learner, in the last step */
    expect(step("send").choose!.options.find((o) => o.right)!.text).toContain("add Priya's email to today's list");
  });

  it("sends from the right option, one right answer per choice, and the learner sends", () => {
    for (const st of P.steps) if (st.choose) expect(st.choose.options.filter((o) => o.right), st.id).toHaveLength(1);
    expect(step("fix").follow!.you).toBe(step("fix").choose!.options.find((o) => o.right)!.text);
    expect(step("send").choose!.options.find((o) => o.right)!.text).toMatch(/then send them yourself/);
  });

  it("says which account it is, and keeps the mailbox out of personal accounts", () => {
    expect(P.scene).toContain("{{tool}} is on the charity's account and connected to your work mailbox.");
    expect(all).toContain("Never connect your work mailbox to a personal account");
    expect(all).toContain("ask your manager or IT team");
  });

  it("has mail facts for every tool, Gmail's UK default among them", () => {
    for (const t of ["copilot", "chatgpt", "claude", "gemini"] as const) expect(factsFor(t, ["mail"]).length, t).toBeGreaterThan(0);
    expect(factsFor("gemini", ["mail"]).some((f) => f.ukTag === "Off by default in the UK")).toBe(true);
    expect(factsFor("copilot", ["mail"]).some((f) => /very short/.test(f.detail))).toBe(true);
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
    const screens = buildScreens(M, practisesOf(block), 5, DEFAULT_FIRM);
    expect(screens.filter((s) => s.kind === "practise")).toHaveLength(1);
    expect(screens.filter((s) => s.kind === "prove")).toHaveLength(5);
    const row = LIBRARY.find((m) => m.n === 201)!;
    expect(row.available).toBe(true);
  });

  it("keeps the house rules, its own company, and no library number", () => {
    expect(all.includes(String.fromCharCode(0x2014)), "no em-dash").toBe(false);
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(all).not.toContain(String.fromCharCode(92));
    expect(all).not.toMatch(/your firm|rubric|Core \d of/i);
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b201\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)/i);
    expect(M.sim?.company).toBe(CHARITY);
    for (const a of all.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []) expect(a).toMatch(/\.example$/);
  });
});
