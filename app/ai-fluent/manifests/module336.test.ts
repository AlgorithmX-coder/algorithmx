import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { factsFor } from "@/app/ai-fluent/toolFacts";
import { LIBRARY } from "@/app/ai-fluent/library/catalogue";
import { LIBRARY_MANIFESTS } from "./library";
import { CALL_LINES, COMPANY, CRA_RIGHT_TO_REJECT, CORRECTED_LINES, CUSTOMER, DAYS_RIGHT, DAYS_WRONG, EMAIL_LINES, FIX_ASK, FLUENT_MODULE_336, NOTE_LINES, ORDER, POLICY_LINES, PROMPT, TODAY } from "./module336";

/* Module 336: what it does well, four ways a tidy note can be untrue, four
 * checks before you save or send, the per-tool block on drafting replies in
 * your mail, and the key card; a call, a note for the record and an email,
 * with three planted faults (a refund recorded as agreed, a promised courier
 * collection turned into a drop-off point, and the replaced policy's 30-day
 * window where the version in force gives 60). */

const M = FLUENT_MODULE_336;
const block = M.tracks.general!;
const P = practisesOf(block)[0] as CheckRunPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const all = strings([M.learn, block, M.title, M.practiseLine, M.quickRef]).join("\n");
const doc = (id: string) => P.docs.find((d) => d.id === id)!;
const step = (id: string) => P.steps.find((s) => s.id === id)!;
const note = (key: string) => NOTE_LINES.find((l) => l.key === key)!.text;
const email = (key: string) => EMAIL_LINES.find((l) => l.key === key)!.text;
const call = (key: string) => CALL_LINES.find((l) => "key" in l && l.key === key)!.text;
const policy = (key: string) => POLICY_LINES.find((l) => "key" in l && l.key === key)!.text;
const cards = M.learn.flatMap((L) => (L.kind === "cards" ? (L.cards ?? []) : []));

describe("AI Fluent 336, The reply and the record", () => {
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

  it("matches the catalogue, is available, and is registered in the library", () => {
    const row = LIBRARY.find((m) => m.n === 336)!;
    expect(M.title).toBe(row.title);
    expect(M.minutes).toBe(row.minutes);
    expect(M.promise).toBe(row.promise);
    expect(row.available).toBe(true);
    expect(LIBRARY_MANIFESTS[336]).toBe(M);
  });

  it("teaches the title and the promise: the reply and the record, checked against the call and the policy in force", () => {
    expect(all).toContain("a note for the record and a reply to the customer");
    expect(all).toContain("Each one gives you a first draft");
    expect(all).toContain("sent a reply and a record that match the call.");
    expect(M.promise).toBe("Notes and replies to customers, each one checked against the call and the policy in force.");
    expect(all).not.toMatch(/faster|still true/i);
    const checks = M.learn[3];
    if (checks.kind !== "cards") throw new Error("cards");
    expect(checks.cards!.map((c) => c.title)).toEqual(["Did they really say it?", "Did they really get it?", "Is the policy current?", "A person decides"]);
  });

  it("links the Consumer Rights Act on the one card that names it, and calls it law for consumers buying from a business", () => {
    const named = cards.filter((c) => /Consumer Rights Act/.test(c.body));
    expect(named.map((c) => c.title)).toEqual(["Is the policy current?"]);
    expect(named[0].body).toContain("No policy takes away a customer's legal rights. The Consumer Rights Act 2015 is law for consumers buying from a business.");
    expect(named[0].body).toContain("If a draft or a policy seems to refuse a refund on faulty goods, ask before you send.");
    expect(named[0].sources).toEqual([{ label: "legislation.gov.uk, Consumer Rights Act 2015, section 20", href: CRA_RIGHT_TO_REJECT }]);
    expect(CRA_RIGHT_TO_REJECT).toBe("https://www.legislation.gov.uk/ukpga/2015/15/section/20");
    for (const c of cards) if (!/Consumer Rights Act/.test(c.body)) expect(c.sources ?? [], c.title).toEqual([]);
    expect(all).not.toMatch(/GOV\.UK|Ofcom|FCA|ICO\b/);
  });

  it("never teaches against the customer's rights: a cracked lamp gets a replacement or a full refund, no approval needed", () => {
    expect(policy("p5-2")).toBe("Damaged on arrival: we collect it free. The customer can choose a replacement, if one is in stock, or a full refund.");
    expect(policy("p5-3")).toBe("Goodwill credit: only a team leader can approve it.");
    expect(call("t-4")).toContain("If not, you can have a full refund instead.");
    expect(call("t-8")).toBe("You: I'll ask my team leader about a goodwill credit. I can't promise one today.");
    expect(note("n-2")).toBe("Outcome: a replacement if one can arrive by 23 December; if not, a full refund.");
    expect(email("r-5")).toContain("If it cannot, you can have a full refund.");
    const text = strings([M, CALL_LINES, POLICY_LINES, NOTE_LINES, EMAIL_LINES, CORRECTED_LINES, FIX_ASK]).join("\n");
    expect(text).not.toMatch(/team leader can approve a refund|can't promise a refund|ask my team leader about a refund/i);
    const decides = cards.find((c) => c.title === "A person decides")!;
    expect(decides.body).toContain("A refund that is the customer's right is not a favour.");
  });

  it("keeps button steps in the per-tool block, with a mail line for every tool", () => {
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

  it("follows the account rule: the company account and call system, no card or bank details", () => {
    expect(P.scene).toContain("Your company's call system recorded it.");
    expect(P.scene).toContain("on the account your company gave you");
    expect(doc("call").meta).toContain("No card or bank details were given on the call.");
    expect(strings(P).join("\n")).not.toMatch(/@|card number|sort code|account number|\b\d{4} \d{4} \d{4}\b/i);
    const tf = M.learn.find((L) => L.kind === "toolFacts");
    expect(tf && tf.kind === "toolFacts" && tf.note).toContain("Card and bank details go in only if your company says so.");
    const card = block.prove.find((q) => q.kind === "choose" && /card number/.test(q.scenario ?? ""));
    expect(card && card.kind === "choose" && card.options[card.answer]).toBe("Take the card number out, then paste it.");
    expect(COMPANY).toBe("Wendlecombe Lamps");
  });

  it("dates the scene on real weekdays", () => {
    expect(P.scene).toContain(`It is ${TODAY}, and you have just taken a call`);
    expect(new Date(Date.UTC(2026, 11, 14)).getUTCDay()).toBe(1);
    expect(new Date(Date.UTC(2026, 11, 16)).getUTCDay()).toBe(3);
    expect(new Date(Date.UTC(2026, 11, 17)).getUTCDay()).toBe(4);
    expect(note("n-1")).toContain("Monday 14 December");
    expect(call("t-1")).toContain("My lamp came on Monday");
    expect(note("n-5")).toContain("Thursday 17 December before 12.00");
    expect(call("t-11")).toContain("tomorrow before 12");
  });

  it("never gives the customer a pronoun or a title", () => {
    const text = strings([M, FIX_ASK, CORRECTED_LINES, CALL_LINES]).join("\n");
    expect(text).not.toMatch(/\b(she|her|hers|herself|he|him|his|himself|Mrs|Ms|Miss|Mr)\b/i);
    expect(email("r-1")).toBe(`Dear ${CUSTOMER},`);
  });

  it("plants three faults and nothing else: every other line has its place in the call or the policy", () => {
    /* n-3: a goodwill credit recorded as agreed */
    expect(note("n-3")).toBe("Goodwill: credit agreed for the trouble.");
    expect(call("t-7")).toContain("Could you take something off for the trouble?");
    expect(policy("p5-3")).toContain("only a team leader can approve it");
    /* r-3: a drop-off point, where a free collection was promised */
    expect(email("r-3")).toContain("drop-off point");
    expect(call("t-5")).toContain("I don't drive");
    expect(call("t-6")).toContain("We'll book a courier to collect it from you, free.");
    expect(policy("p4-2")).toContain("return it at a drop-off point");
    /* r-4: version 4's window */
    expect(email("r-4")).toContain(`within ${DAYS_WRONG} of delivery`);
    expect(policy("p4-1")).toContain(DAYS_WRONG);
    expect(policy("p5-1")).toContain(DAYS_RIGHT);
    expect(call("t-10")).toContain(`you have ${DAYS_RIGHT} from delivery`);
    expect(POLICY_LINES[0].text).toBe("Returns policy, version 5, in force from 1 November 2026");
    /* the rest */
    expect(note("n-4")).toBe("Return: we book a free courier collection for the lamp and the matching shade.");
    expect(note("n-6")).toBe("The customer said they knew it was not the adviser's fault.");
    expect(call("t-12")).toContain("I know it's not your fault.");
    expect(note("n-5")).toContain("with the stock answer and the team leader's answer");
    expect(call("t-11")).toContain("with the stock answer and my team leader's answer");
    expect(email("r-5")).toContain("whether a replacement can reach you by 23 December");
    /* every promise made on the call is in the email: the team leader's answer too */
    expect(email("r-5")).toContain("I will also have my team leader's answer about a goodwill credit.");
    expect(call("t-3")).toContain(ORDER);
    expect(PROMPT).toContain("confirming what we agreed");
  });

  it("asks for each fault where it can be seen, across three tabs, and explains its size", () => {
    for (const st of P.steps) if (st.pick) for (const k of st.pick.right) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
    for (const st of P.steps) if (st.pick) for (const k of Object.keys(st.pick.wrong ?? {})) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
    for (const st of P.steps) if (st.pick) expect(st.view, st.id).toBe(st.pick.doc);
    expect(step("agreed").pick!.right).toEqual(["n-3"]);
    /* neutral titles: they send the learner to compare, and give nothing away */
    expect(step("said").title).toBe("How does the broken lamp go back?");
    expect(step("version").title).toBe("How long does the customer have for the shade?");
    for (const id of ["said", "version"]) expect(step(id).title, id).not.toMatch(/drop-off|30|60|courier/);
    expect(step("said").pick!.right).toEqual(["t-6"]);
    expect(step("version").pick!.right).toEqual(["p5-1"]);
    expect(new Set(P.steps.filter((s) => s.pick).map((s) => s.view)).size).toBe(3);
    expect(step("version").why).toContain("half the time they have");
    expect(step("agreed").why).toContain("only a team leader can approve it");
    expect(step("agreed").why).toContain("a refund for a faulty lamp is the customer's right. They chose to try a replacement first, so the note keeps the refund.");
    expect(JSON.stringify(M)).not.toMatch(/if no replacement can come in time, it is/);
    /* Prove 1 records what happened, not what has not happened yet */
    const p1 = M.tracks.general!.prove[0];
    if (p1.kind !== "choose") throw new Error("choose");
    expect(p1.options[p1.answer]).toBe("Change it to: customer asked for Saturday; I will ask the depot.");
    expect(p1.why).toContain("the customer asked, and you said you would ask the depot");
    expect(JSON.stringify(p1)).not.toMatch(/asked the depot about/);
    expect(step("said").why).toContain("because the customer does not drive");
  });

  it("makes the right next step fixing the three and sending it yourself, never a fresh draft", () => {
    const next = step("next");
    const right = next.choose!.options.filter((o) => o.right);
    expect(right).toHaveLength(1);
    expect(right[0].text).toBe("Fix the three against the call and version 5, then save the note and send the email yourself.");
    expect(next.choose!.options.find((o) => /write the note and the email again/.test(o.text))!.why).toContain("can change lines that were right");
    expect(next.follow?.you).toBe(FIX_ASK);
    expect(next.follow?.reply).toEqual(CORRECTED_LINES);
  });

  it("keeps everything that was right when it gives the corrected note and email", () => {
    for (const k of ["n-1", "n-2", "n-4", "n-5", "n-6"]) expect(CORRECTED_LINES, k).toContain(note(k));
    for (const k of ["r-1", "r-2", "r-5", "r-6"]) expect(CORRECTED_LINES, k).toContain(email(k));
    expect(CORRECTED_LINES).not.toContain(note("n-3"));
    for (const k of ["r-3", "r-4"]) expect(CORRECTED_LINES, k).not.toContain(email(k));
    const text = CORRECTED_LINES.join("\n");
    expect(text).not.toMatch(/credit agreed|drop-off|30 days/);
    expect(text).toContain("Goodwill: not agreed.");
    expect(text).toContain("We will book a courier to collect it from you, free, so you do not need to take it anywhere.");
    expect(text).toContain(`within ${DAYS_RIGHT} of delivery. The courier can take both.`);
    for (const t of ["change nothing else", "no goodwill credit is agreed", "free courier collection", DAYS_RIGHT, "version 5"]) expect(FIX_ASK, t).toContain(t);
  });

  it("proves with new situations, not the practice's", () => {
    const p = block.prove.map((q) => strings(q).join(" ")).join("\n");
    for (const f of ["lamp", "shade", "courier", "drop-off", "60", "30", "version 5", "Penhallow", "Wendlecombe", "team leader", "credit", "goodwill"]) expect(p, f).not.toContain(f);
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
    expect(all).not.toMatch(/your firm|\bfirms?\b|rubric|Marlow Fenwick|Core \d of/i);
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b336\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)|in seconds/i);
    expect(all).not.toMatch(/\balways\b/i);
    expect(all).not.toMatch(/(^|[\s(])'[A-Z]/m);
    expect(M.sim?.company).toBe(COMPANY);
  });
});
