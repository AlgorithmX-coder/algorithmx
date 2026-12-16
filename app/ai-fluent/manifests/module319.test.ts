import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { factsFor } from "@/app/ai-fluent/toolFacts";
import { LIBRARY } from "@/app/ai-fluent/library/catalogue";
import { LIBRARY_MANIFESTS } from "./library";
import { AMOUNT, COLLECT_ON, COLLECT_TIME, COMPANY, CORRECTED_LINES, CRA_20, CRA_22, CUSTOMER, DELIVERED, FIX_ASK, FLUENT_MODULE_319, HOUSE_STYLE, ICO_ADM, ICO_SAFEGUARDS, ICO_SAY, NOTE_LINES, REFUND_BY, REPLY_LINES, REPORTED, TODAY, VOUCHER } from "./module319";

/* Module 319: what it does well, four faults in a tidy reply, what a real
 * person in charge looks like (the ICO's test, in its own scope), the
 * per-tool block on email and the key card; one draft reply with three
 * planted faults (a voucher nobody decided, formal words hiding both dates,
 * the way to disagree left out). */

const M = FLUENT_MODULE_319;
const block = M.tracks.general!;
const P = practisesOf(block)[0] as CheckRunPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const all = strings([M.learn, block, M.title, M.practiseLine, M.quickRef]).join("\n");
const doc = (id: string) => P.docs.find((d) => d.id === id)!;
const step = (id: string) => P.steps.find((s) => s.id === id)!;
const reply = (key: string) => REPLY_LINES.find((l) => l.key === key)!.text;
const note = (key: string) => NOTE_LINES.find((l) => l.key === key)!.text;
const cards = M.learn.flatMap((L) => (L.kind === "cards" ? (L.cards ?? []) : []));
const card = (title: string) => cards.find((c) => c.title === title)!;
const day = (y: number, m: number, d: number) => new Date(Date.UTC(y, m - 1, d)).getUTCDay();

describe("AI Fluent 319, Clear words, right decisions", () => {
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
    const row = LIBRARY.find((m) => m.n === 319)!;
    expect(M.title).toBe(row.title);
    expect(M.minutes).toBe(row.minutes);
    expect(M.promise).toBe(row.promise);
    expect(row.available).toBe(true);
    expect(LIBRARY_MANIFESTS[319]).toBe(M);
  });

  it("teaches every word of the title and promise: clear words a customer can act on, and a person in charge of the decision", () => {
    expect(all).toContain("Clear words and right decisions both need a person");
    expect(all).toContain("say what happens, and when");
    expect(all).toContain("What a real person in charge looks like.");
    expect(all).toContain("It writes the reply. A person makes the decision.");
  });

  it("keeps the ICO cards in their own scope, in the ICO's own strength, with links", () => {
    const scope = M.learn.find((L) => L.kind === "cards" && L.heading === "What a real person in charge looks like.");
    if (!scope || scope.kind !== "cards") throw new Error("scope");
    expect(scope.lead).toContain("decisions made solely by automated means with legal or similarly significant effects");
    expect(scope.lead).toContain("A refund reply like this one may not be one of those.");
    expect(scope.lead).toContain("as a good test");
    expect(card("Active, not a token").body).toContain("must be active, not just a token gesture");
    expect(card("Before it applies").body).toContain("should assess the decision before it is applied");
    expect(card("Spot checks are not enough").body).toContain("\"cannot make unchecked individual decisions non-automated\"");
    expect(card("A way to disagree").body).toContain("make representations, request human intervention and contest the outcome");
    for (const t of ["Active, not a token", "Before it applies", "Spot checks are not enough"]) expect(card(t).sources![0].href, t).toBe(ICO_SAY);
    expect(card("A way to disagree").sources!.map((s) => s.href)).toEqual([ICO_SAFEGUARDS, ICO_ADM]);
    expect(card("A right called a favour").sources!.map((s) => s.href)).toEqual([CRA_22, CRA_20]);
    expect(ICO_ADM).toBe("https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/individual-rights/automated-decision-making/");
    for (const c of cards) if (!/ICO|Act/.test(c.body)) expect(c.sources ?? [], c.title).toEqual([]);
    expect(all).not.toMatch(/\brules?\b/i);
    /* quotes use double marks, as the other modules do */
    expect(all).not.toMatch(/(^|[\s(])'[^']+'/m);
  });

  it("keeps button steps in the per-tool block, with an email line for every tool", () => {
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

  it("follows the account rule: allowed customer details only, no payment details", () => {
    expect(P.scene).toContain("which your company allows for customer names and order details. You gave it the note only: no payment details and not her account history.");
    expect(strings(P).join("\n")).not.toMatch(/sort code|account number|card number|salary|diagnos|medical|@|\b\d{4} \d{4}\b/i);
    const acc = block.prove.find((q) => q.kind === "choose" && /card number/.test(q.scenario ?? ""));
    expect(acc && acc.kind === "choose" && acc.scenario).toContain("allows customer names and order details, not payment details");
    expect(acc && acc.kind === "choose" && acc.options[acc.answer]).toBe("Leave the card number out of it.");
    expect(COMPANY).toBe("Harrowmere Home");
    expect(CUSTOMER).toBe("Ms Quennock");
  });

  it("uses real weekdays and figures that agree with the Act", () => {
    expect(P.scene).toContain(`It is ${TODAY}.`);
    expect(day(2026, 12, 16)).toBe(3);
    expect(DELIVERED).toBe("Monday 7 December 2026");
    expect(day(2026, 12, 7)).toBe(1);
    expect(REPORTED).toBe("Tuesday 15 December");
    expect(day(2026, 12, 15)).toBe(2);
    expect(REFUND_BY).toBe("Tuesday 29 December 2026");
    expect(day(2026, 12, 29)).toBe(2);
    expect(COLLECT_ON).toBe("Monday 4 January 2027");
    expect(day(2027, 1, 4)).toBe(1);
    expect(day(2027, 1, 15)).toBe(5);
    /* reported 8 days after delivery, inside the 30 days of section 22 */
    expect((Date.UTC(2026, 11, 15) - Date.UTC(2026, 11, 7)) / 864e5).toBe(8);
    expect(note("n-2")).toContain("That is 8 days after delivery, within the 30 days");
    /* refund within 14 days beginning with the day it is agreed (section 20(15)): 16 December is day 1 */
    expect((Date.UTC(2026, 11, 29) - Date.UTC(2026, 11, 16)) / 864e5 + 1).toBe(14);
    expect(note("n-3")).toContain(`as soon as we can, and by ${REFUND_BY} at the latest: section 20 asks for both, without undue delay and within 14 days of today`);
    expect(note("n-4")).toContain("We collect at our cost (section 20)");
    expect(CRA_22).toBe("https://www.legislation.gov.uk/ukpga/2015/15/section/22");
    expect(CRA_20).toBe("https://www.legislation.gov.uk/ukpga/2015/15/section/20");
  });

  it("states the house style in the note, so the plain-words fault is provable", () => {
    expect(note("n-7")).toBe(`House style: ${HOUSE_STYLE}`);
    expect(HOUSE_STYLE).toBe("Plain words a customer can act on: say what happens, and when.");
    expect(reply("d-4")).toMatch(/in due course/);
    expect(reply("d-4")).not.toContain(REFUND_BY);
    expect(reply("d-4")).not.toContain(COLLECT_ON);
  });

  it("plants three faults and nothing else: every other line is in the note", () => {
    expect(reply("d-5")).toContain(`${VOUCHER} voucher`);
    expect(NOTE_LINES.map((l) => l.text).join("\n")).not.toMatch(/voucher|goodwill/i);
    expect(REPLY_LINES.map((l) => l.text).join("\n")).not.toMatch(/manager who was not involved/);
    expect(note("n-6")).toContain("a manager who was not involved will look at it again");
    expect(reply("d-3")).toContain("within 30 days of delivery, so you are entitled to reject the sofa and get a full refund");
    expect(note("n-3")).toContain("she is entitled to reject it. Full refund");
    expect(reply("d-6")).toContain("We collect the sofa at our cost");
    expect(reply("d-7")).toBe("We are sorry for the trouble.");
    expect(note("n-5")).toBe("Say sorry for the trouble.");
    expect(reply("d-2")).toContain("split frame");
    expect(note("n-2")).toContain("the frame is split");
  });

  it("asks for each fault where it can be seen, spread across both tabs, and explains its size", () => {
    for (const st of P.steps) if (st.pick) for (const k of [...st.pick.right, ...Object.keys(st.pick.wrong ?? {})]) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
    for (const st of P.steps) if (st.pick) expect(st.view, st.id).toBe(st.pick.doc);
    expect(step("decided").pick!.right).toEqual(["d-5"]);
    expect(step("plain").pick!.right).toEqual(["d-4"]);
    expect(step("missing").pick!.right).toEqual(["n-6"]);
    expect(new Set(P.steps.filter((s) => s.pick).map((s) => s.view)).size).toBe(2);
    expect(step("decided").why).toContain("it cannot make one");
    expect(step("plain").why).toContain(`the refund by ${REFUND_BY}, and collection on ${COLLECT_ON}, ${COLLECT_TIME}`);
  });

  it("ends with the team lead reading the reply and deciding, never with the reply called ready", () => {
    const next = step("next");
    const right = next.choose!.options.filter((o) => o.right);
    expect(right).toHaveLength(1);
    expect(right[0].text).toBe("Fix the three, then give the reply to the team lead, who decided, to read before it goes.");
    expect(right[0].why).toContain("the team lead reads the words that tell the customer, and says whether it goes");
    expect(strings(next).join("\n")).not.toMatch(/\bready\b/i);
    expect(next.follow?.you).toBe(FIX_ASK);
    expect(next.follow?.reply).toEqual(CORRECTED_LINES);
  });

  it("keeps everything the reply had right, and never calls the refund goodwill or an exception", () => {
    for (const k of ["d-1", "d-2", "d-3", "d-6", "d-7", "d-8"]) expect(CORRECTED_LINES, k).toContain(reply(k));
    for (const k of ["d-4", "d-5"]) expect(CORRECTED_LINES, k).not.toContain(reply(k));
    const text = CORRECTED_LINES.join("\n");
    expect(text).not.toMatch(/goodwill|exception|voucher|in due course|pursuant/i);
    expect(text).toContain(`We will refund the full ${AMOUNT}, delivery included, to the card you paid with, as soon as we can, and by ${REFUND_BY} at the latest.`);
    expect(text).toContain(`We will collect the sofa on ${COLLECT_ON}, ${COLLECT_TIME}.`);
    expect(FIX_ASK).toContain(`as soon as we can, and by ${REFUND_BY} at the latest`);
    expect(text).toContain("a manager who was not involved will look at it again");
    for (const t of ["change nothing else", "Take out the voucher", REFUND_BY, COLLECT_ON, "second look"]) expect(FIX_ASK, t).toContain(t);
  });

  it("proves with new figures, and teaches that a right is not goodwill", () => {
    const p = block.prove.map((q) => strings(q).join(" ")).join("\n");
    for (const f of [AMOUNT, VOUCHER, "29 December", "4 January", "sofa", "Quennock", "8 days"]) expect(p, f).not.toContain(f);
    const right = block.prove.find((q) => q.kind === "choose" && /goodwill gesture/.test(q.scenario ?? ""));
    expect(right && right.kind === "choose" && right.why).toContain("misleads them about what they are owed");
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
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b319\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)|in seconds/i);
    expect(all).not.toMatch(/checked this month/i);
    expect(M.sim?.company).toBe(COMPANY);
  });
});
