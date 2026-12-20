import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { factsFor } from "@/app/ai-fluent/toolFacts";
import { CORRECTED_LINES, COVERED, COVERED_TOTAL, DECISION_LINES, EXCESS, FLOOR, FIX_ASK, FLUENT_MODULE_350, INSPECTION, LETTER_DATE, PAY, PHONE, PIPE, PLAIN_LINES, pounds, PROMPT } from "./module350";

/* Module 350: what the FCA's good and poor practice pages say (examples, not
 * rules), plain and right, keeping advice with people, the per-tool block on
 * files and the key card; one plain version of a claim letter with three
 * planted faults (the excess dropped from the amount, the instruction to
 * keep the floor dropped, a recommendation added). */

const M = FLUENT_MODULE_350;
const block = M.tracks.general!;
const P = practisesOf(block)[0] as CheckRunPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const all = strings([M.learn, block, M.promise, M.title, M.practiseLine, M.quickRef]).join("\n");
const doc = (id: string) => P.docs.find((d) => d.id === id)!;
const step = (id: string) => P.steps.find((s) => s.id === id)!;
const plain = (key: string) => PLAIN_LINES.find((l) => l.key === key)!;
const decision = (key: string) => DECISION_LINES.find((l) => l.key === key)!;
const CU = "https://www.fca.org.uk/publications/good-and-poor-practice/consumer-understanding-good-practice-areas-improvement";
const AI = "https://www.fca.org.uk/publications/good-poor-practice/ai-financial-services";
const FG = "https://www.fca.org.uk/publication/finalised-guidance/fg22-5.pdf";
const cards = M.learn.flatMap((L) => (L.kind === "cards" ? (L.cards ?? []) : []));
const card = (t: string) => cards.find((c) => c.title === t)!;

describe("AI Fluent 350, Advice on money, in plain words", () => {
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

  it("is picked by task: the title names no job", () => {
    expect(M.title).toBe("Advice on money, in plain words");
    expect(M.minutes).toBe(25);
    expect(M.title).not.toMatch(/adviser|handler|underwriter|actuary/i);
  });

  it("says who the FCA pages are for and that they are examples, never rules, with a link on each", () => {
    const fca = M.learn[1];
    if (fca.kind !== "cards") throw new Error("fca");
    expect(fca.eyebrow).toBe("Learn · what the FCA says");
    expect(fca.lead).toMatch(/for the companies it regulates/);
    expect(fca.lead).toMatch(/They are examples, not new requirements/);
    const RULES = "The rules on clear communication are in the Consumer Duty, PRIN 2A.5 in the FCA Handbook.";
    expect(fca.lead).toContain(`They are examples, not new requirements. ${RULES}`);
    /* "rules" only for the Consumer Duty itself, never for the FCA pages */
    expect(all.split(RULES).join("")).not.toMatch(/\brules?\b/i);
    const text = strings(fca).join("\n");
    expect(text).toMatch(/information they need, at the right time and presented in a way they can understand/);
    expect(text).toMatch(/essential information up front and highlight risks and exclusions early/);
    expect(text).toMatch(/staff reviewed all the changes before approving the final wording/);
    expect(text).toMatch(/assuming AI outputs are clear without testing them/);
    expect(text).toMatch(/reliably identify vulnerability, without enough testing or safeguards/);
    expect(fca.cards!.map((c) => (c.sources ?? []).map((s) => s.href))).toEqual([[CU], [AI], [AI]]);
    expect(card("Say who did what").sources!.map((s) => s.href)).toEqual([AI]);
    expect(card("Test it on real readers").sources!.map((s) => s.href)).toEqual([FG, CU]);
  });

  it("keeps each FCA point at its own strength", () => {
    /* vulnerability: the area to improve is assuming it works without testing, so the condition stays */
    expect(card("People spot vulnerability").tag).toBe("Area to improve");
    const p3 = block.prove[2];
    if (p3.kind !== "choose") throw new Error("choose");
    expect(p3.why).toMatch(/assuming an AI model can reliably spot vulnerability, without enough testing or safeguards, as an area to improve/);
    expect(all).not.toMatch(/relying on an AI model to spot vulnerability/);
    /* testing: required where appropriate under the Consumer Duty, proportionate as good practice */
    expect(card("Test it on real readers").body).toMatch(/companies must test communications where appropriate, and its good practice is to do it in a proportionate way/);
    const p4 = block.prove[3];
    if (p4.kind !== "choose") throw new Error("choose");
    expect(p4.why).toMatch(/must test communications where appropriate/);
    /* who did what rests on the FCA's auditable records, not on a finding the page does not make */
    expect(card("Say who did what").body).toMatch(/companies kept auditable records of prompts, outputs, model versions and escalation decisions/);
    expect(all).not.toMatch(/unclear about whether AI/);
    const p5 = block.prove[4];
    if (p5.kind !== "choose") throw new Error("choose");
    expect(p5.why).toMatch(/auditable records/);
  });

  it("holds the inspection before the payment is due, on real weekdays", () => {
    const day = (s: string) => {
      const m = s.match(/^(Monday|Tuesday|Wednesday|Thursday|Friday) (\d+) (\w+) (\d{4})$/)!;
      const d = new Date(`${m[2]} ${m[3]} ${m[4]} 12:00 UTC`);
      expect(d.toLocaleDateString("en-GB", { weekday: "long", timeZone: "UTC" }), s).toBe(m[1]);
      return d;
    };
    const sent = day(LETTER_DATE);
    const inspect = day(INSPECTION);
    /* ten working days from the letter, skipping weekends and the England and Wales bank holidays */
    const HOLIDAYS = ["2026-12-25", "2026-12-28", "2027-01-01"];
    const due = new Date(sent);
    for (let n = 0; n < 10; ) {
      due.setUTCDate(due.getUTCDate() + 1);
      const wd = due.getUTCDay();
      if (wd !== 0 && wd !== 6 && !HOLIDAYS.includes(due.toISOString().slice(0, 10))) n++;
    }
    expect(due.toISOString().slice(0, 10)).toBe("2027-01-04");
    expect(inspect.getTime()).toBeGreaterThan(sent.getTime());
    expect(inspect.getTime()).toBeLessThan(due.getTime());
    const letter = P.docs.find((d) => d.title === "Decision letter.docx")!;
    expect(letter.meta).toContain(LETTER_DATE);
  });

  it("proves with new figures, not the practice's", () => {
    const p1 = block.prove[0];
    if (p1.kind !== "choose") throw new Error("choose");
    for (const n of [COVERED_TOTAL, PAY, EXCESS]) expect(JSON.stringify(p1), String(n)).not.toContain(pounds(n));
    expect(p1.options[p1.answer]).toBe("£3,520: the excess comes off.");
  });

  it("keeps button steps in the per-tool block, with a line for every tool", () => {
    const tf = M.learn.find((L) => L.kind === "toolFacts");
    expect(tf && tf.kind === "toolFacts" && tf.topics).toEqual(["files"]);
    for (const t of ["copilot", "chatgpt", "claude", "gemini"] as const) expect(factsFor(t, ["files"]).length, t).toBeGreaterThanOrEqual(1);
  });

  it("keeps every card to about 60 words, and never repeats its own heading", () => {
    for (const c of cards) {
      expect(words(c.body), c.title).toBeLessThanOrEqual(60);
      expect(c.body.toLowerCase().startsWith(c.title.toLowerCase()), c.title).toBe(false);
    }
  });

  it("follows the account rule: the company approved the tool for customer letters, and no bank or health details", () => {
    expect(P.scene).toContain("Your company has approved {{tool}} for customer letters");
    expect(M.quickRef).toMatch(/only in the tool your company approved/);
    expect(strings(P).join("\n")).not.toMatch(/sort code|account number|diagnos|medical/i);
    /* Ofcom drama range for Bristol: 0117 496 0000 to 0999 */
    expect(PHONE).toMatch(/^0117 496 0\d{3}$/);
  });

  it("gets the amounts right in the decision, and the plain version wrong by the excess", () => {
    expect(COVERED_TOTAL).toBe(4440);
    expect(EXCESS).toBe(250);
    expect(PAY).toBe(4190);
    expect(decision("o-items").text).toContain(`Total covered: ${pounds(COVERED_TOTAL)}`);
    for (const c of COVERED) expect(decision("o-items").text).toContain(pounds(c.amount));
    expect(decision("o-excess").text).toContain(pounds(EXCESS));
    expect(decision("o-excess").text).toContain(`We will pay ${pounds(PAY)}`);
    expect(plain("p-pay").text).toContain(pounds(COVERED_TOTAL));
    expect(strings(PLAIN_LINES).join("\n")).not.toMatch(/excess/i);
    /* the pipe line is right in both */
    expect(plain("p-pipe").text).toContain(pounds(PIPE));
    expect(decision("o-pipe").text).toContain(pounds(PIPE));
    /* the floor instruction is only in the decision; the recommendation only in the plain version */
    expect(decision("o-floor").text).toContain(INSPECTION);
    expect(strings(PLAIN_LINES).join("\n")).not.toMatch(/flooring|loss adjuster|January/);
    expect(plain("p-advice").text).toMatch(/we recommend/);
    expect(strings(DECISION_LINES).join("\n")).not.toMatch(/recommend|Home Plus/);
    expect(PROMPT).toMatch(/Keep every amount, date and condition/);
  });

  it("says the claim is accepted in part, in the decision, the plain version and the corrected letter", () => {
    expect(decision("o-decision").text).toMatch(/accept it in part/);
    expect(plain("p-decision").text).toMatch(/accepted part of your claim/);
    expect(CORRECTED_LINES[0]).toMatch(/accepted part of your claim/);
    expect([...strings(PLAIN_LINES), ...CORRECTED_LINES].join("\n")).not.toMatch(/accepted your claim/);
  });

  it("gives the second check one answer: every decision line but the flooring has a plain counterpart", () => {
    const counterpart: Record<string, { plain: string; same: string[] }> = {
      "o-decision": { plain: "p-decision", same: ["part"] },
      "o-items": { plain: "p-items", same: [...COVERED.flatMap((c) => [c.name, pounds(c.amount)]), pounds(COVERED_TOTAL)] },
      "o-pipe": { plain: "p-pipe", same: [pounds(PIPE)] },
      "o-excess": { plain: "p-pay", same: ["within 10 working days"] },
      "o-q": { plain: "p-q", same: [PHONE] },
    };
    expect(Object.keys(counterpart).sort()).toEqual(DECISION_LINES.map((l) => l.key).filter((k) => k !== "o-floor").sort());
    for (const [o, { plain: p, same }] of Object.entries(counterpart)) {
      for (const t of same) {
        expect(decision(o).text, `${o} ${t}`).toContain(t);
        expect(plain(p).text, `${p} ${t}`).toContain(t);
      }
    }
    /* the breakdown in the plain version agrees with the decision, so it is not a fault */
    expect(step("pay").pick!.right).not.toContain("p-items");
    expect(step("pay").pick!.wrong?.["p-items"]).toMatch(/match the decision letter/);
  });

  it("asks for each fault where it can be seen, and explains its size", () => {
    for (const st of P.steps) if (st.pick) for (const k of st.pick.right) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
    for (const st of P.steps) if (st.pick) expect(st.view, st.id).toBe(st.pick.doc);
    expect(step("pay").pick!.right).toEqual(["p-pay"]);
    for (const n of [COVERED_TOTAL, EXCESS, PAY]) expect(step("pay").why, String(n)).toContain(pounds(n));
    expect(step("dropped").pick!.right).toEqual(["o-floor"]);
    expect(step("dropped").why).toContain(pounds(FLOOR));
    expect(step("dropped").why).toContain(INSPECTION);
    expect(step("advice").pick!.right).toEqual(["p-advice"]);
  });

  it("makes the right next step a checked, approved letter, never sending as it is", () => {
    const next = step("next");
    const right = next.choose!.options.filter((o) => o.right);
    expect(right).toHaveLength(1);
    expect(right[0].text).toMatch(/check each line against the decision letter, and get it approved the way your company says before it goes/);
    expect(right[0].text).toMatch(/approved/);
    expect(right[0].why).toContain(pounds(PAY));
    expect(next.follow?.you).toBe(FIX_ASK);
    expect(next.follow?.reply).toEqual(CORRECTED_LINES);
  });

  it("keeps everything the plain version had right when it gives the corrected letter", () => {
    /* the lines that were right stay word for word */
    for (const k of ["p-decision", "p-items", "p-pipe", "p-q"]) expect(CORRECTED_LINES, k).toContain(plain(k).text);
    expect(CORRECTED_LINES.join("\n")).toContain(pounds(PIPE));
    expect(CORRECTED_LINES.join("\n")).toContain(PHONE);
    /* the three faults are fixed, and the payment keeps its 10 working days */
    const pay = CORRECTED_LINES.find((l) => l.includes("will pay"))!;
    expect(pay).toContain(pounds(PAY));
    expect(pay).toContain(pounds(EXCESS));
    expect(pay).toContain("within 10 working days");
    /* £4,440 stays only as the covered total in the breakdown, never as the payment */
    expect(CORRECTED_LINES.filter((l) => l.includes(pounds(COVERED_TOTAL)))).toEqual([plain("p-items").text]);
    expect(pay).not.toContain(pounds(COVERED_TOTAL));
    expect(CORRECTED_LINES).toContain(decision("o-floor").text);
    expect(CORRECTED_LINES.join("\n")).not.toMatch(/recommend|Home Plus/);
    expect(CORRECTED_LINES).not.toContain(plain("p-pay").text);
    /* order follows the plain version, with the floor after the payment */
    expect(CORRECTED_LINES).toHaveLength(6);
    expect(CORRECTED_LINES[0]).toBe(plain("p-decision").text);
    expect(CORRECTED_LINES[1]).toBe(plain("p-items").text);
    expect(CORRECTED_LINES[2]).toBe(plain("p-pipe").text);
    expect(CORRECTED_LINES[3]).toBe(pay);
    expect(CORRECTED_LINES[4]).toBe(decision("o-floor").text);
    expect(CORRECTED_LINES[5]).toBe(plain("p-q").text);
    /* the ask names each fix and says to change nothing else */
    for (const t of [pounds(EXCESS), pounds(PAY), INSPECTION, "Home Plus", "change nothing else"]) expect(FIX_ASK, t).toContain(t);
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
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b350\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)/i);
    expect(M.sim?.company).toBe("Brackenholt Insurance");
    for (const a of all.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []) expect(a).toMatch(/\.example$/);
  });
});
