import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { factsFor } from "@/app/ai-fluent/toolFacts";
import { LIBRARY } from "@/app/ai-fluent/library/catalogue";
import {
  BOOTS,
  BOOTS_SHORT,
  CORRECTED_LINES,
  DISCOUNT,
  DISCOUNT_PCT,
  DRAFT_LINES,
  FIX_ASK,
  FIXED_DISC,
  FIXED_PRICE,
  FIXED_VIEW,
  FLUENT_MODULE_332,
  JACKET,
  OPENING,
  ORDER,
  PAID_ELSEWHERE,
  PRICE_ROWS,
  pounds,
  poundsWhole,
  QTY,
  QUOTE_BY,
  TRANSCRIPT_LINES,
} from "./module332";

/* Module 332: walk in prepared (the account, every link opened, Companies
 * House, three questions), the record of the call (fact or opinion, the
 * right of access), a follow-up you can stand behind, the per-tool block on
 * email and the key card; one record note and email with three planted
 * faults (a price from the call, a discount only looked into, a guess
 * written as fact). */

const M = FLUENT_MODULE_332;
const block = M.tracks.general!;
const P = practisesOf(block)[0] as CheckRunPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const all = strings([M.learn, block, M.promise, M.title, M.practiseLine, M.quickRef]).join("\n");
const doc = (id: string) => P.docs.find((d) => d.id === id)!;
const step = (id: string) => P.steps.find((s) => s.id === id)!;
const draft = (key: string) => DRAFT_LINES.find((l) => l.key === key)!.text;
const said = (key: string) => TRANSCRIPT_LINES.find((l) => l.key === key)!.text;
const cards = M.learn.flatMap((L) => (L.kind === "cards" ? (L.cards ?? []) : []));
const card = (t: string) => cards.find((c) => c.title === t)!;
const CH = "https://www.gov.uk/get-information-about-a-company";
const ACC = "https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/data-protection-principles/a-guide-to-the-data-protection-principles/accuracy/";
const SAR = "https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/subject-access-requests/a-guide-to-subject-access/";

describe("AI Fluent 332, Win the meeting", () => {
  it("matches its picker card, and names no job", () => {
    const row = LIBRARY.find((r) => r.n === 332)!;
    expect({ title: M.title, minutes: M.minutes, promise: M.promise }).toEqual({ title: row.title, minutes: row.minutes, promise: row.promise });
    expect(row.available).toBe(true);
    expect(M.title).not.toMatch(/sales|account manager|seller|rep\b/i);
  });

  it("teaches every word of its title and promise", () => {
    const learn = strings(M.learn).join("\n");
    expect(learn).toMatch(/Win the meeting/);
    expect(learn).toMatch(/walk in prepared/i);
    expect(learn).toMatch(/A follow-up you can stand behind/);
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

  it("says who each official page is for, quotes it in its own strength, and links it", () => {
    expect(card("Check the company").sources!.map((s) => s.href)).toEqual([CH]);
    expect(card("Check the company").body).toMatch(/current and resigned officers/);
    expect(card("Fact or opinion").sources!.map((s) => s.href)).toEqual([ACC]);
    /* the accuracy page says it is under review (Data (Use and Access) Act) */
    expect(card("Fact or opinion").sources![0].label).toMatch(/under review/);
    expect(card("They can ask to see it").sources![0].label).not.toMatch(/under review/);
    expect(card("Fact or opinion").body).toMatch(/records must make clear that an opinion is an opinion, and, where appropriate, whose opinion it is/);
    expect(card("They can ask to see it").sources!.map((s) => s.href)).toEqual([SAR]);
    expect(card("They can ask to see it").body).toMatch(/the right to obtain a copy of their personal information from you/);
    for (const c of cards) for (const s of c.sources ?? []) expect(s.label, s.href).toMatch(/GOV\.UK|guidance for organisations/);
    /* ICO guidance is never called a rule or a law; the law is named as a principle */
    expect(all).not.toMatch(/ICO('s)? (rule|law)/i);
    /* our own account rule carries no official link */
    expect(card("Which account").sources).toBeUndefined();
  });

  it("follows the account rule: the company gave the tool, and nothing secret, health, pay or bank", () => {
    expect(P.scene).toContain("Your company gave you {{tool}} at work");
    expect(card("Which account").body).toMatch(/A personal account, free or paid: nothing from work/);
    expect(card("Which account").body).toMatch(/Not sure which you are in: treat it as personal/);
    expect(strings(P).join("\n")).not.toMatch(/sort code|account number|bank|salary|diagnos|medical|password/i);
    expect(said("t-who")).toMatch(/Everyone knew the note-taker was on/);
  });

  it("keeps button steps in the per-tool block, with a line for every tool", () => {
    const tf = M.learn.find((L) => L.kind === "toolFacts");
    expect(tf && tf.kind === "toolFacts" && tf.topics).toEqual(["mail"]);
    for (const t of ["copilot", "chatgpt", "claude", "gemini"] as const) expect(factsFor(t, ["mail"]).length, t).toBeGreaterThanOrEqual(1);
  });

  it("keeps every card to about 60 words, and never repeats its own heading", () => {
    for (const c of cards) {
      expect(words(c.body), c.title).toBeLessThanOrEqual(60);
      expect(c.body.toLowerCase().startsWith(c.title.toLowerCase()), c.title).toBe(false);
    }
  });

  it("gets the sums right, and the size of each fault", () => {
    expect(ORDER).toBe(QTY * JACKET + QTY * BOOTS);
    expect(ORDER).toBe(3870);
    expect(BOOTS_SHORT).toBe(240);
    expect(DISCOUNT).toBe(387);
    expect(PRICE_ROWS.find((r) => r.key === "r-boots")!.cells[1]).toBe(`${pounds(BOOTS)} a pair`);
    expect(PRICE_ROWS.find((r) => r.key === "r-jacket")!.cells[1]).toBe(`${pounds(JACKET)} each`);
    expect(draft("e-price")).toContain(pounds(PAID_ELSEWHERE));
    expect(draft("e-price")).toContain(pounds(JACKET));
    expect(said("t-paid")).toContain(poundsWhole(PAID_ELSEWHERE));
    expect(step("price").why).toContain(poundsWhole(BOOTS_SHORT));
    expect(step("price").why).toContain(poundsWhole(QTY * BOOTS));
    expect(step("price").why).toContain(poundsWhole(QTY * PAID_ELSEWHERE));
    expect(step("promise").why).toContain(poundsWhole(ORDER));
    expect(step("promise").why).toContain(poundsWhole(DISCOUNT));
  });

  it("plants exactly three faults: every other line of the draft is in the transcript", () => {
    const transcript = TRANSCRIPT_LINES.map((l) => l.text).join("\n");
    /* each right line, with the words that tie it to the call */
    const tie: Record<string, string[]> = {
      "n-who": ["Priya Desai", "facilities manager", "Tom Hale", "warehouse lead"],
      "n-need": [`${QTY} hi-vis jackets`, `${QTY} pairs of safety boots`, "Wakefield depot", OPENING],
      "n-next": [QUOTE_BY],
      "e-date": ["three weeks", OPENING, "early February"],
      "e-quote": [QUOTE_BY],
    };
    for (const [k, ts] of Object.entries(tie)) for (const t of ts) expect(transcript, `${k}: ${t}`).toContain(t);
    expect(Object.keys(tie).sort()).toEqual(DRAFT_LINES.map((l) => l.key).filter((k) => !["e-thanks", "e-price", "e-disc", "n-view"].includes(k)).sort());
    /* the faults, against the transcript */
    expect(said("t-look")).toMatch(/look into it\. I can't promise/);
    expect(draft("e-disc")).toMatch(/As agreed/);
    expect(transcript).not.toMatch(/agreed|unhappy|move all/i);
    expect(draft("n-view")).toMatch(/^Priya is unhappy/);
    expect(draft("n-view")).toMatch(/will move all their workwear/);
    /* the guess is about a person, so the personal data reasons apply */
    expect(step("record").why).toMatch(/note about her/);
    expect(step("record").why).toMatch(/Priya can ask for a copy of her personal information/);
    expect(step("record").missed).toMatch(/Priya/);
    expect(said("t-review")).toMatch(/reviewing all our suppliers this year/);
    expect(doc("prices").tail!.map((l) => l.text).join(" ")).toMatch(/Discounts only with the sales manager's approval/);
  });

  it("keeps every fact that is not a planted fault findable in a tab", () => {
    const call = doc("call");
    const prices = doc("prices");
    const tabs = [call.meta ?? "", ...(call.lines ?? []).map((l) => l.text), prices.meta ?? "", ...prices.table!.rows.flatMap((r) => r.cells), ...(prices.tail ?? []).map((l) => l.text)].join("\n");
    const facts = (s: string) => [
      ...(s.match(/£[\d,]+\.\d\d/g) ?? []),
      ...(s.match(/\b\d{1,2} (January|February|March)\b/g) ?? []),
      ...(s.match(/\b(Monday|Tuesday|Wednesday|Thursday|Friday) \d{1,2} \w+/g) ?? []),
      ...(s.match(/\b(Priya Desai|Tom Hale|Calder Brook|Wakefield|Thornwick)\b/g) ?? []),
      ...(s.match(/\b\d+ (hi-vis jackets|pairs of safety boots)\b/g) ?? []),
      ...(s.match(/\b(three weeks|early February|facilities manager|warehouse lead)\b/g) ?? []),
    ];
    const planted = new Set([pounds(PAID_ELSEWHERE)]);
    const lines = [...DRAFT_LINES.map((l) => l.text), ...CORRECTED_LINES];
    let n = 0;
    for (const line of lines) for (const f of facts(line)) if (!planted.has(f)) { n++; expect(tabs, `${f} in "${line}"`).toContain(f); }
    expect(n).toBeGreaterThan(20);
    /* the call date in the note comes from the transcript's details line */
    expect(call.meta).toContain("14 January");
  });

  it("asks for each fault where it can be seen", () => {
    for (const st of P.steps) if (st.pick) for (const k of st.pick.right) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
    for (const st of P.steps) if (st.pick) expect(st.view, st.id).toBe(st.pick.doc);
    expect(step("price").pick!.right).toEqual(["e-price"]);
    expect(step("promise").pick!.right).toEqual(["e-disc"]);
    expect(step("record").pick!.right).toEqual(["n-view"]);
    /* the wrong-pick notes point at lines that really are right */
    for (const st of P.steps) for (const k of Object.keys(st.pick?.wrong ?? {})) expect(["n-need", "e-date", "n-next"], `${st.id} ${k}`).toContain(k);
  });

  it("makes the right next step a fixed, checked email with the discount asked about, never sending as it is", () => {
    const next = step("next");
    const right = next.choose!.options.filter((o) => o.right);
    expect(right).toHaveLength(1);
    expect(right[0].text).toMatch(/check them against the call and the price list/);
    expect(right[0].text).toMatch(/ask your sales manager about a discount/);
    expect(right[0].why).toContain(pounds(BOOTS));
    expect(next.follow?.you).toBe(FIX_ASK);
    expect(next.follow?.reply).toEqual(CORRECTED_LINES);
  });

  it("keeps everything the draft had right when it gives the corrected one", () => {
    for (const k of ["n-who", "n-need", "n-next", "e-thanks", "e-date", "e-quote"]) expect(CORRECTED_LINES, k).toContain(draft(k));
    expect(CORRECTED_LINES).toEqual([draft("n-who"), draft("n-need"), FIXED_VIEW, draft("n-next"), draft("e-thanks"), FIXED_PRICE, FIXED_DISC, draft("e-date"), draft("e-quote")]);
    /* the jacket price stays, the boots are fixed */
    expect(FIXED_PRICE).toContain(pounds(JACKET));
    expect(FIXED_PRICE).toContain(pounds(BOOTS));
    expect(CORRECTED_LINES.join("\n")).not.toContain(pounds(PAID_ELSEWHERE));
    /* no discount promised, and the customer is told it is being checked */
    expect(CORRECTED_LINES.join("\n")).not.toMatch(/agreed|% off/);
    expect(FIXED_DISC).toMatch(/checking with my sales manager/);
    /* the note keeps only what she said, as hers */
    expect(FIXED_VIEW).toMatch(/^Priya said/);
    expect(said("t-review")).toContain("reviewing all our suppliers this year");
    expect(FIXED_VIEW).toContain("reviewing all their suppliers this year");
    for (const t of [pounds(BOOTS), `${DISCOUNT_PCT}%`, "sales manager", "reviewing all their suppliers", "change nothing else"]) expect(FIX_ASK, t).toContain(t);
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
    expect(longest).toBeLessThan(3);
    expect(answers.size).toBeGreaterThan(1);
    expect(M.passMark).toBe(4);
  });

  it("explains the size of the price fault in the first question", () => {
    const q = block.prove[0];
    if (q.kind !== "choose") throw new Error("choose");
    expect(q.options[q.answer]).toMatch(/£240 under/);
    expect(q.why).toMatch(/£4 a pair on 60 pairs is £240: £2,520 in the email against £2,760 on your list/);
  });

  it("builds on the player: Learn, one practice, five Prove items", () => {
    const screens = buildScreens(M, practisesOf(block), 5, DEFAULT_FIRM);
    expect(screens.filter((s) => s.kind === "practise")).toHaveLength(1);
    expect(screens.filter((s) => s.kind === "prove")).toHaveLength(5);
  });

  it("keeps the house rules, its own company, and no library number", () => {
    expect(all.includes(String.fromCharCode(0x2014)), "no em-dash").toBe(false);
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(all).not.toContain(String.fromCharCode(92));
    expect(all).not.toMatch(/your firm|\bfirm\b|rubric|Marlow Fenwick|Core \d of/i);
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b332\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)|required by law/i);
    expect(M.sim?.company).toBe("Thornwick Workwear");
    for (const a of all.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []) expect(a).toMatch(/\.example$/);
  });
});
