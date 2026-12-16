import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise, type LoopPractise } from "@/app/ai-cleared/engine/types";
import { detectElements } from "@/app/ai-fluent/engine/rubric";
import { fluentTurnReply } from "@/app/ai-fluent/engine/scripted";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import {
  BOOKING_LINES,
  FLUENT_MODULE_102,
  FUNCTION_SHEET,
  HOUSEKEEPING_FLAT,
  HOUSEKEEPING_NOTES,
  HOUSEKEEPING_SHAPED,
  INVOICES,
  INVOICES_FLAT,
  INVOICES_SHAPED,
  INVOICE_ROWS,
  SAVED_REQUEST,
  SHEET_FAULTS,
} from "./module102";
import { FLUENT_MODULE_1 } from "./module1";
import { FLUENT_MODULE_3 } from "./module3";

/* Module 102: the five things a good request says, looking at the answer
 * against the request, and fixing the request rather than the answer. Three
 * practices at one hotel, each a different job: housekeeping (a thin
 * request fixed in the same chat), events (a finished-looking function
 * sheet with one planted fault per look) and accounts (a request used for
 * months, fixed so its first answer needs no cutting by hand). Every count,
 * total, time and name must agree across the files of a practice. */

const M = FLUENT_MODULE_102;
const block = M.tracks.general!;
const practises = practisesOf(block);
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const all = strings([M.learn, block, M.promise, M.title, M.practiseLine]).join("\n");
const times = (s: string): string[] => s.match(/\b\d{2}:\d{2}\b/g) ?? [];
const pounds = (s: string): string[] => s.match(/£[\d,]+(\.\d{2})?/g) ?? [];
/* What a line of the booking form carries: its times, numbers and
 * capitalised words (names, rooms, the items on the day). */
const carried = (s: string): string[] => [...new Set(s.match(/\d{2}:\d{2}|\d+|\b[A-Z][a-z]+\b/g) ?? [])];
const money = (s: string) => Number(s.replace(/[£,]/g, ""));

const housekeeping = practises[0] as LoopPractise;
const sheet = practises[1] as CheckRunPractise;
const invoices = practises[2] as LoopPractise;
const reply = sheet.docs.find((d) => d.id === "reply")!;
const form = sheet.docs.find((d) => d.id === "form")!;
const replyLines = reply.lines!.filter((l) => !l.h);
const formText = BOOKING_LINES.join("\n");

describe("AI Fluent 102, Ask, look, fix", () => {
  it("has 4 to 6 Learn screens after the intro, ending on the key card; only the five things takes two", () => {
    expect(M.learn[0].kind).toBe("intro");
    expect(M.learn.length - 1).toBeGreaterThanOrEqual(4);
    expect(M.learn.length - 1).toBeLessThanOrEqual(6);
    expect(M.keyCards).toEqual([M.learn.length - 1]);
    expect(M.learn.map((L) => partsOf(L, DEFAULT_FIRM))).toEqual(M.learn.map((_, i) => (i === 1 ? 2 : 1)));
    const key = M.learn[M.learn.length - 1];
    if (key.kind !== "cards") throw new Error("key card");
    expect(key.cards!.map((c) => c.title)).toEqual(["Trust it with", "Never trust it with", "Who signs it off"]);
  });

  it("teaches the five things, each in a different kind of work", () => {
    const five = M.learn[1];
    if (five.kind !== "cards") throw new Error("five");
    expect(five.cards!.map((c) => c.title)).toEqual(["Who it is for", "What you want done", "The shape", "The limits", "The material"]);
    const tags = five.cards!.map((c) => c.tag);
    expect(new Set(tags).size).toBe(5);
  });

  it("teaches fixing the request for someone who has used AI for months, not only a first-timer", () => {
    const fix = M.learn.find((L) => L.kind === "cards" && L.eyebrow.endsWith("fix"));
    if (!fix || fix.kind !== "cards") throw new Error("fix");
    expect(fix.cards!.map((c) => c.title)).toContain("Ask why it missed");
    expect(invoices.starter).toBe(SAVED_REQUEST);
    expect(invoices.brief).toMatch(/every month/i);
    expect(invoices.playbook?.workflow.length).toBeLessThanOrEqual(40);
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

  it("keeps the before and after email to its own details", () => {
    const ba = M.learn.find((L) => L.kind === "beforeAfter");
    if (!ba || ba.kind !== "beforeAfter") throw new Error("beforeAfter");
    for (const t of times(ba.after.reply)) expect(ba.after.prompt, t).toContain(t);
    expect(words(ba.after.reply.replace(/^Subject:.*\n/, ""))).toBeLessThan(100);
    expect(ba.after.reply).not.toMatch(/£/);
    expect(times(ba.before.reply)).toEqual([]);
  });
});

describe("practice 1: housekeeping, fixed in the same chat", () => {
  const notes = strings(HOUSEKEEPING_NOTES).join("\n");

  it("adds up: 22 wedding rooms and 16 more make the 38", () => {
    expect(122 - 101 + 1).toBe(22);
    expect(notes).toContain("38 rooms");
    expect(notes).toContain("The 22 wedding rooms");
    expect(notes).toContain("rooms 101 to 122");
    expect(notes).toContain("16 rooms on the second floor, all but 205 and 207");
    expect(22 + 16).toBe(38);
  });

  it("sends the starter flat whatever happens, then the fixed request shaped", () => {
    expect(housekeeping.followUp).toBe(true);
    expect(fluentTurnReply(housekeeping.turns[0], housekeeping.starter!, 1)).toBe(HOUSEKEEPING_FLAT);
    const good = housekeeping.turns[1].placeholder!;
    const e = detectElements(good);
    for (const k of housekeeping.turns[1].rubric!.requires) expect(e[k], k).toBe(true);
    expect(fluentTurnReply(housekeeping.turns[1], good, 2)).toBe(HOUSEKEEPING_SHAPED);
    /* the starter alone does not pass the second turn */
    expect(fluentTurnReply(housekeeping.turns[1], housekeeping.starter!, 2)).toBe(HOUSEKEEPING_FLAT);
  });

  it("does not score the send it asked to be thin, and scores the fix", () => {
    expect(housekeeping.turns[0].asSent).toMatch(/could not tell/);
    expect(housekeeping.turns[1].asSent).toBeUndefined();
    /* the old course's modules keep their scored first sends */
    for (const m of [FLUENT_MODULE_1, FLUENT_MODULE_3]) for (const pr of Object.values(m.tracks).flatMap((b) => (b ? practisesOf(b) : []))) if (pr.kind === "loop") for (const t of pr.turns) expect(t.asSent).toBeUndefined();
  });

  it("puts only what is in the notes into the shaped answer", () => {
    const nums = HOUSEKEEPING_SHAPED.match(/\b\d+(:\d{2})?\b/g)!;
    for (const n of nums) expect(notes, n).toMatch(new RegExp(`\\b${n}\\b`));
    expect(HOUSEKEEPING_SHAPED).toContain("205 and 207");
    expect(HOUSEKEEPING_SHAPED).toContain("Marta");
    expect(HOUSEKEEPING_SHAPED).toContain("channel 2");
    expect(HOUSEKEEPING_SHAPED.split("\n").filter((l) => l.startsWith("- "))).toHaveLength(5);
    expect(HOUSEKEEPING_FLAT).not.toMatch(/\d/);
  });
});

describe("practice 2: the function sheet, one fault per look", () => {
  it("agrees with itself: 86 by day and 34 more make 120", () => {
    expect(formText).toContain("Day guests: 86. Evening guests: 34 more, 120 in all.");
    expect(86 + 34).toBe(120);
    expect(reply.lines!.find((l) => l.key === "s-room")!.text).toBe("Orchard Room. 86 day guests; 34 more in the evening, 120 in all.");
    expect(formText).toContain("6 vegetarian, 2 vegan, 1 gluten-free");
  });

  it("plants exactly one line that talks to the wrong reader", () => {
    const wrong = replyLines.filter((l) => /congratulat|you both|your day/i.test(l.text));
    expect(wrong.map((l) => l.key)).toEqual([SHEET_FAULTS.reader]);
    expect(sheet.prompt).toMatch(/^For the kitchen and bar team/);
  });

  it("plants exactly one line that breaks the limit", () => {
    expect(sheet.prompt).toMatch(/Leave out the price/);
    expect(replyLines.filter((l) => pounds(l.text).length).map((l) => l.key)).toEqual([SHEET_FAULTS.limit]);
    for (const p of pounds(reply.lines!.find((l) => l.key === SHEET_FAULTS.limit)!.text)) expect(formText, p).toContain(p);
  });

  it("plants exactly one line not in the booking form, and every other time is in it", () => {
    const outside = replyLines.filter((l) => times(l.text).some((t) => !formText.includes(t)));
    expect(outside.map((l) => l.key)).toEqual([SHEET_FAULTS.material]);
    expect(formText).not.toMatch(/firework/i);
    /* every time in the form is in the answer: nothing dropped by accident */
    for (const t of times(formText)) expect(replyLines.some((l) => times(l.text).includes(t)), t).toBe(true);
  });

  it("drops nothing by accident: every line of the booking form is in the answer, or is the price", () => {
    for (const text of [reply.lines!.map((l) => l.text).join("\n"), sheet.steps[3].follow!.reply.join("\n")]) {
      for (const line of BOOKING_LINES) {
        if (line.includes("£")) continue;
        /* carried() gives only letters, digits and colons: safe in a pattern */
        for (const w of carried(line)) expect(text, `${w} (${line})`).toMatch(new RegExp(`(^|[^\\w:])${w}($|[^\\w:])`, "i"));
      }
    }
    expect(BOOKING_LINES.filter((l) => l.includes("£"))).toHaveLength(1);
  });

  it("keeps the answer to the request's length, so length is not a fault", () => {
    expect(sheet.prompt).toMatch(/under 150 words/);
    expect(words(reply.lines!.map((l) => l.text).join(" "))).toBeLessThan(150);
  });

  it("points every pick at a line that exists, with one right answer to the fix", () => {
    for (const st of sheet.steps) if (st.pick) for (const k of st.pick.right) expect(keysOf(sheet.docs.find((d) => d.id === st.pick!.doc)!), st.id).toContain(k);
    expect(sheet.steps.map((s) => s.pick?.right[0] ?? null)).toEqual([SHEET_FAULTS.reader, SHEET_FAULTS.limit, SHEET_FAULTS.material, null]);
    const fix = sheet.steps[3];
    expect(fix.choose!.options.filter((o) => o.right)).toHaveLength(1);
    expect(fix.choose!.options.find((o) => o.right)!.text).toMatch(/into the request/);
    expect(form.lines!.length).toBe(BOOKING_LINES.length);
  });

  it("fixes the request, and the fixed answer has none of the three faults", () => {
    const fix = sheet.steps[3].follow!;
    expect(fix.you).not.toBe(sheet.prompt);
    expect(fix.you).toMatch(/not the couple/);
    expect(fix.you).toMatch(/add nothing/);
    expect(fix.you).toMatch(/Leave out every price/);
    const text = fix.reply.join("\n");
    expect(text).not.toMatch(/£|congratulat|firework/i);
    for (const t of times(text)) expect(formText, t).toContain(t);
    for (const t of times(formText)) expect(text, t).toContain(t);
    for (const n of text.match(/\b\d+\b/g)!) expect(formText, n).toMatch(new RegExp(`\\b${n}\\b`));
    expect(words(text)).toBeLessThan(150);
    expect(text).toContain("Grace, events manager");
  });
});

describe("practice 3: a request used for months", () => {
  const rows = INVOICE_ROWS.map(([supplier, invoice, amount, order, queried]) => ({ supplier, invoice, amount: money(amount), order: money(order), queried: queried === "Yes" }));
  const seen = new Set<string>();
  const dupes = new Set<string>();
  for (const r of rows) (seen.has(r.invoice) ? dupes : seen).add(r.invoice);
  const over = rows.filter((r) => !r.queried && r.amount - r.order >= 50);
  const toQuery = new Set([...dupes, ...over.map((r) => r.invoice)]);

  it("says how many rows the sheet has, and the table and the text agree", () => {
    expect(INVOICES.kind).toBe(`Spreadsheet, ${INVOICE_ROWS.length} rows`);
    expect(INVOICES.sections[0].paragraphs).toHaveLength(INVOICE_ROWS.length);
  });

  it("lists exactly the invoices the rules say need a query, with the right sums", () => {
    expect([...toQuery].sort()).toEqual(["CL-0907", "FD-3318", "GL-5521"]);
    const list = INVOICES_SHAPED.split("Left out")[0];
    const named = list.match(/[A-Z]{2}-\d{4}/g)!;
    expect([...new Set(named)].sort()).toEqual([...toQuery].sort());
    for (const r of over) expect(list, r.invoice).toContain(`£${(r.amount - r.order).toFixed(2)} over`);
    expect(INVOICES_SHAPED).toContain(`${toQuery.size === 3 ? "Three" : toQuery.size} invoices to query`);
  });

  it("leaves out exactly the ones already queried or under £50, and says why", () => {
    const left = INVOICES_SHAPED.split("Left out")[1];
    const queried = rows.filter((r) => r.queried);
    const small = rows.filter((r) => !r.queried && r.amount > r.order && r.amount - r.order < 50);
    expect(queried.map((r) => r.supplier)).toEqual(["Ketterby Electrical"]);
    expect(small.map((r) => r.supplier)).toEqual(["Thornmoss Florists"]);
    for (const r of [...queried, ...small]) expect(left).toContain(r.supplier);
    expect(left).toContain(`£${(small[0].amount - small[0].order).toFixed(2)} over, under £50`);
  });

  it("uses only amounts from the sheet, or differences worked from it", () => {
    const sheetAmounts = new Set(INVOICE_ROWS.flatMap((r) => [r[2], r[3]]));
    const diffs = new Set(rows.map((r) => `£${(r.amount - r.order).toFixed(2)}`));
    for (const p of pounds(INVOICES_SHAPED)) expect(sheetAmounts.has(p) || diffs.has(p) || p === "£50", p).toBe(true);
    expect(INVOICES_FLAT).not.toMatch(/£|\d/);
  });

  it("is one send in a new chat, and the placeholder holds everything the request needs", () => {
    expect(invoices.followUp).toBe(false);
    expect(invoices.turns).toHaveLength(1);
    const turn = invoices.turns[0];
    const e = detectElements(turn.placeholder!);
    for (const k of turn.rubric!.requires) expect(e[k], k).toBe(true);
    expect(fluentTurnReply(turn, turn.placeholder!, 1)).toBe(INVOICES_SHAPED);
    expect(fluentTurnReply(turn, SAVED_REQUEST, 1)).toBe(INVOICES_FLAT);
  });
});

describe("the module as a whole", () => {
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

  it("builds on the player: Learn, three practices, five Prove items", () => {
    const screens = buildScreens(M, practises, 5, DEFAULT_FIRM);
    expect(screens.filter((s) => s.kind === "practise")).toHaveLength(3);
    expect(screens.filter((s) => s.kind === "prove")).toHaveLength(5);
    expect(practises.map((p) => p.kind)).toEqual(["loop", "checkRun", "loop"]);
    expect(sheet).toBe(FUNCTION_SHEET);
  });

  it("puts every named weekday on the right date for the coming spring", () => {
    const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const found = [...all.matchAll(/\b(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday) (\d{1,2}) (January|February|March|April|May|June|July|August|September|October|November|December)\b/g)];
    expect(found.length).toBeGreaterThan(0);
    for (const [text, day, d, month] of found) expect(DAYS[new Date(Date.UTC(2027, MONTHS.indexOf(month), Number(d))).getUTCDay()], text).toBe(day);
  });

  it("keeps the house rules, its own company, and no library number", () => {
    expect(all.includes(String.fromCharCode(0x2014)), "no em-dash").toBe(false);
    expect(all.includes(String.fromCharCode(0x2013)), "no en-dash").toBe(false);
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(all).not.toContain(String.fromCharCode(92));
    expect(all).not.toMatch(/your firm|rubric|Marlow Fenwick|Core \d of/i);
    expect(all).not.toMatch(/\{\{(?!tool\}\})/);
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b102\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)|hours? saved/i);
    expect(M.sim?.company).toBe("Larkhollow Hotel");
    for (const a of all.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []) expect(a).toMatch(/\.example$/);
  });
});
