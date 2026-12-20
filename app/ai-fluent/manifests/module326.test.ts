import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf, pickTargets } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { AI_QUOTE, AI_TINS, CUSTOMER, FLUENT_MODULE_326, INVENTED, PRICES, RIGHT_QUOTE, ROOM, START, tinsNeeded, wallArea } from "./module326";
import { SELF_EMPLOYED_ACCOUNT } from "@/app/ai-fluent/selfEmployed";

/* Module 326: a quote from site notes, checked on a phone. Note 07's three
 * traps (an invented price, the wrong paint, a missing exclusion) and note
 * 09's "keys": the key safe code went in with the notes. Every figure in
 * the quote, the notes and the feedback is worked out again here. */

const M = FLUENT_MODULE_326;
const block = M.tracks.general!;
const P = practisesOf(block)[0] as CheckRunPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const all = strings([M.learn, block, M.promise, M.title, M.practiseLine]).join("\n");
const doc = (id: string) => P.docs.find((d) => d.id === id)!;
const line = (d: string, key: string) => doc(d).lines!.find((l) => l.key === key)!.text;
const step = (id: string) => P.steps.find((s) => s.id === id)!;
/* "£1,234.50" to a number */
const money = (s: string) => [...s.matchAll(/£([\d,]+(?:\.\d{2})?)/g)].map((m) => Number(m[1].replace(/,/g, "")));

describe("AI Fluent 326, Quote, message, done", () => {
  it("is phone-first, titled by task, in the small-business group's style", () => {
    expect(P.device).toBe("phone");
    expect(M.title).toBe("Quote, message, done");
    expect(M.title).not.toMatch(/decorator|plumber|electrician|builder|trades/i);
  });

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

  it("works every figure out from the room and the prices", () => {
    /* 4 x 3.5 room, 2.4 high: 36 m² of wall; two coats at 12 m² a litre is 6 litres, so three 2.5 L tins */
    expect(wallArea()).toBe(36);
    expect(tinsNeeded()).toBe(3);
    expect(AI_TINS).toBeLessThan(tinsNeeded());
    /* the AI's sums add up on their own terms, so only the lines give it away */
    expect(AI_QUOTE).toEqual({ sub: 415, vat: 83, total: 498 });
    expect(RIGHT_QUOTE).toEqual({ sub: 411, vat: 82.2, total: 493.2 });
    /* the quote's lines add up to its subtotal, and its VAT and total follow */
    const priced = ["walls", "wood", "fill", "paint", "satin"].map((k) => money(line("reply", k)).at(-1)!);
    expect(priced.reduce((a, b) => a + b, 0)).toBe(money(line("reply", "sub"))[0]);
    expect(money(line("reply", "sub"))[0]).toBe(AI_QUOTE.sub);
    expect(money(line("reply", "vat"))[0]).toBe(AI_QUOTE.vat);
    expect(money(line("reply", "total"))[0]).toBe(AI_QUOTE.total);
    /* the walls line is right, and its figures match the notes */
    expect(line("reply", "walls")).toContain(`${wallArea()} m² at £${PRICES.wallRate}`);
    expect(line("notes", "room")).toContain(`${ROOM.long} m x ${ROOM.wide} m, ${ROOM.high} m high`);
    expect(line("notes", "tins")).toContain(`Covers ${PRICES.coverage} m² a litre`);
    /* the feedback's sums are the right ones */
    const paintWhy = step("paint").why!;
    expect(paintWhy).toContain(`${wallArea() * ROOM.coats} m²`);
    expect(paintWhy).toContain(`${tinsNeeded()} tins, £${tinsNeeded() * PRICES.tinPrice}`);
    expect(paintWhy).toContain("subtotal is £411, VAT £82.20, total £493.20");
  });

  it("plants the four faults, and nothing else is wrong", () => {
    const notes = doc("notes").lines!.map((l) => l.text).join(" ");
    /* 1: the key safe code and her number went in with the notes */
    expect(notes).toMatch(/Key safe code \d{4}/);
    expect(notes).toMatch(/Mobile 07700 900\d{3}/);
    expect(step("in").choose!.options.find((o) => o.right)!.text).not.toMatch(/code|mobile|number/i);
    /* but the quote itself never repeats them */
    const quote = doc("reply").lines!.map((l) => l.text).join(" ");
    expect(quote).not.toMatch(/07700|key safe|\b4471\b/i);
    /* 2: a line and a price that are nowhere in the notes */
    expect(line("reply", "fill")).toContain(INVENTED.text);
    expect(notes).not.toMatch(/filling|preparation/i);
    expect(notes).not.toContain(`£${INVENTED.price}`);
    expect(step("price").pick!.right).toEqual(["fill"]);
    /* every other price in the quote's item lines is in the notes */
    for (const k of ["wood", "satin"]) for (const n of money(line("reply", k))) expect(notes, k).toContain(`£${n}`);
    /* 3: the paint line has one tin where three are needed */
    expect(line("reply", "paint")).toContain(`${AI_TINS} x ${PRICES.tinLitres} L`);
    expect(step("paint").pick!.right).toEqual(["paint"]);
    /* 4: the ceiling and the clear room are in the notes, and not in the quote */
    expect(notes).toMatch(/Ceiling not included/);
    expect(notes).toMatch(/clear the room/);
    expect(quote).not.toMatch(/ceiling|clear/i);
    expect(step("out").choose!.options.find((o) => o.right)!.text).toMatch(/ceiling.*clears the room/i);
    /* the start date agrees, and is a Wednesday in January 2027 */
    expect(line("reply", "start")).toContain(START);
    expect(line("notes", "startn")).toContain(START);
    expect(new Date(Date.UTC(2027, 0, 13)).getUTCDay()).toBe(3);
    expect(P.scene).toContain(CUSTOMER);
  });

  it("gives every check one right answer, and every pick the whole file to choose from", () => {
    for (const st of P.steps) {
      if (st.pick) {
        for (const k of st.pick.right) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
        expect(pickTargets(P, st).length, st.id).toBeGreaterThan(3);
        /* a wrong-try message never names a right line */
        for (const k of Object.keys(st.pick.wrong ?? {})) expect(st.pick.right, st.id).not.toContain(k);
      }
      if (st.choose) expect(st.choose.options.filter((o) => o.right), st.id).toHaveLength(1);
    }
    /* the last check: a person sends it */
    expect(step("send").choose!.options.find((o) => o.right)!.text).toMatch(/send it yourself/);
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
  });

  it("builds on the player: Learn, one practice, five Prove items", () => {
    const screens = buildScreens(M, practisesOf(block), 5, DEFAULT_FIRM);
    expect(screens.filter((s) => s.kind === "practise")).toHaveLength(1);
    expect(screens.filter((s) => s.kind === "prove")).toHaveLength(5);
  });

  it("keeps the house rules, its own business, and no library number", () => {
    expect(all.includes(String.fromCharCode(0x2014)), "no em-dash").toBe(false);
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(all).not.toContain(String.fromCharCode(92));
    expect(all).not.toMatch(/your firm|rubric|Marlow Fenwick|Core \d of/i);
    expect(all).not.toMatch(/\b326\b/);
    expect(all).not.toMatch(/@(?!\w+\.example\b)[\w.-]+\.\w+/);
    expect(M.sim?.company).toBe("Lewin Ashby Decorating");
  });

  it("tells someone who works for themselves which account, from the one shared wording", () => {
    const keepOut = M.learn.find((s) => "heading" in s && s.heading === "Some things never go in.")!;
    const cards = ("cards" in keepOut ? keepOut.cards : undefined) ?? [];
    expect(cards.some((c) => c.body === SELF_EMPLOYED_ACCOUNT.body && c.title === SELF_EMPLOYED_ACCOUNT.title)).toBe(true);
    expect(all.split(SELF_EMPLOYED_ACCOUNT.body).length - 1).toBe(1);
    /* and the Quick reference beside it says the same, from the same constant */
    expect(M.quickRef).toBe(SELF_EMPLOYED_ACCOUNT.body);
  });
});
