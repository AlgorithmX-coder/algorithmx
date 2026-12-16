import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { factsFor } from "@/app/ai-fluent/toolFacts";
import { LIBRARY } from "@/app/ai-fluent/library/catalogue";
import { LIBRARY_MANIFESTS } from "./library";
import { ANSWER_LINES, BUILDING, CONTRACTOR, CORRECTED_LINES, ENQUIRY_LINES, FIX_ASK, FLUENT_MODULE_302, MESSAGE_LINES, NUMBER_RIGHT, NUMBER_WRONG, PROMPT, SHEET_LINES, TENANT, TODAY } from "./module302";

/* Module 302: what it does well, four ways a calm answer can be wrong, four
 * checks before an answer goes, the per-tool block on keeping files in a
 * project or helper, and the key card; six answers and a phone message with
 * three planted faults (a bike store the sheet never mentions, Friday's
 * hours given as Monday to Thursday's, and a call-back number with two
 * digits swapped). */

const M = FLUENT_MODULE_302;
const block = M.tracks.general!;
const P = practisesOf(block)[0] as CheckRunPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const all = strings([M.learn, block, M.title, M.practiseLine, M.quickRef]).join("\n");
const doc = (id: string) => P.docs.find((d) => d.id === id)!;
const step = (id: string) => P.steps.find((s) => s.id === id)!;
const answer = (key: string) => ANSWER_LINES.find((l) => l.key === key)!.text;
const message = (key: string) => MESSAGE_LINES.find((l) => l.key === key)!.text;
const sheet = (key: string) => SHEET_LINES.find((l) => "key" in l && l.key === key)!.text;
const note = (key: string) => ENQUIRY_LINES.find((l) => "key" in l && l.key === key)!.text;
const sheetText = SHEET_LINES.map((l) => l.text).join("\n");
const cards = M.learn.flatMap((L) => (L.kind === "cards" ? (L.cards ?? []) : []));

describe("AI Fluent 302, Front desk, calm and correct", () => {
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
    const row = LIBRARY.find((m) => m.n === 302)!;
    expect(M.title).toBe(row.title);
    expect(M.minutes).toBe(row.minutes);
    expect(M.promise).toBe(row.promise);
    expect(row.available).toBe(true);
    expect(LIBRARY_MANIFESTS[302]).toBe(M);
  });

  it("teaches the title and the promise: calm, correct, the right answer, fast", () => {
    expect(all).toContain("clear, calm answers");
    expect(all).toContain("give only answers the sheet backs");
    expect(all).toContain("sent answers that are each checked against your approved sheet");
    expect(M.promise).toBe("Answers for visitors and callers, each one checked against your approved sheet.");
    expect(all).not.toMatch(/right answers?, fast/);
    const checks = M.learn[3];
    if (checks.kind !== "cards") throw new Error("cards");
    expect(checks.cards!.map((c) => c.title)).toEqual(["Is it on the sheet?", "Same day, same conditions?", "Read it back", "Codes stay out"]);
  });

  it("names no official body, so links none", () => {
    for (const c of cards) expect(c.sources ?? [], c.title).toEqual([]);
    expect(all).not.toMatch(/GOV\.UK|Acas|HSE|ICO\b/);
  });

  it("keeps button steps in the per-tool block, with a helper line for every tool", () => {
    const tf = M.learn.find((L) => L.kind === "toolFacts");
    expect(tf && tf.kind === "toolFacts" && tf.topics).toEqual(["helper"]);
    for (const t of ["copilot", "chatgpt", "claude", "gemini"] as const) expect(factsFor(t, ["helper"]).length, t).toBeGreaterThanOrEqual(1);
  });

  it("keeps every card to about 60 words, and never repeats its own heading", () => {
    for (const c of cards) {
      expect(words(c.body), c.title).toBeLessThanOrEqual(60);
      expect(c.body.toLowerCase().startsWith(c.title.toLowerCase()), c.title).toBe(false);
    }
  });

  it("follows the account rule: the company account, codes taken out, no email addresses or health details", () => {
    expect(P.scene).toContain("with the door codes taken out");
    expect(P.scene).toContain("on the account your company gave you");
    expect(doc("sheet").meta).toContain("with the door codes taken out");
    expect(strings(P).join("\n")).not.toMatch(/@|wheelchair|medical|illness|password|sort code/i);
    /* the Wi-Fi line on the sheet carries no code */
    expect(sheet("s-wifi")).toBe("Guest Wi-Fi: the code changes every day. Ask at reception.");
    const codes = cards.find((c) => c.title === "Codes stay out")!;
    expect(codes.body).toContain("never go into the tool, on any account");
    const acc = block.prove.find((q) => q.kind === "choose" && /personal AI app/.test(q.scenario ?? ""));
    expect(acc && acc.kind === "choose" && acc.options[acc.answer]).toBe("Answer it yourself, or wait for it.");
    expect(acc && acc.kind === "choose" && acc.why).toContain("even with the name taken out");
    const code = block.prove.find((q) => q.kind === "choose" && /key safe code/.test(q.scenario ?? ""));
    expect(code && code.kind === "choose" && code.options[code.answer]).toBe("The arrival steps only; the code never goes in.");
    expect(BUILDING).toBe("Tallowmere House");
    expect(TENANT).toBe("Fellgarth Design");
    expect(CONTRACTOR).toBe("Corriebank Heating");
  });

  it("dates the scene on real weekdays: today a Thursday, tomorrow a Friday, the service a Tuesday", () => {
    expect(P.scene).toContain(`It is ${TODAY}, and six enquiries have come in so far today.`);
    expect(new Date(Date.UTC(2026, 11, 17)).getUTCDay()).toBe(4);
    expect(new Date(Date.UTC(2026, 11, 18)).getUTCDay()).toBe(5);
    expect(new Date(Date.UTC(2026, 11, 22)).getUTCDay()).toBe(2);
    expect(new Date(Date.UTC(2026, 11, 24)).getUTCDay()).toBe(4);
    expect(new Date(Date.UTC(2027, 0, 4)).getUTCDay()).toBe(1);
    expect(doc("notes").meta).toContain("Tomorrow is Friday 18 December.");
    expect(note("c-2")).toContain("Tue 22 Dec");
    expect(message("m-2")).toContain("Tuesday 22 December");
    expect(PROMPT).toContain("from the visitor sheet only. If the sheet does not give the answer, say so.");
  });

  it("uses a phone number from the range Ofcom keeps for drama", () => {
    for (const n of [NUMBER_RIGHT, NUMBER_WRONG]) expect(n).toMatch(/^07700 900\d{3}$/);
    expect(note("c-4")).toContain(NUMBER_RIGHT);
  });

  it("plants three faults and nothing else: every other answer has its line on the sheet", () => {
    /* a-4: a bike store the sheet never mentions */
    expect(answer("a-4")).toContain("bike store");
    expect(sheetText).not.toMatch(/bike|cycle/i);
    /* a-1: Monday to Thursday's hours for a Friday visitor */
    expect(answer("a-1")).toContain("open until 18.00");
    expect(note("e-1")).toContain("tomorrow at 16.30");
    expect(sheet("s-hours")).toContain("on Friday, 8.00 to 16.00");
    /* m-4: two digits swapped */
    expect(message("m-4")).toContain(NUMBER_WRONG);
    expect(NUMBER_WRONG.slice(0, -2)).toBe(NUMBER_RIGHT.slice(0, -2));
    expect(NUMBER_WRONG.slice(-2)).toBe(NUMBER_RIGHT.slice(-2).split("").reverse().join(""));
    /* the rest */
    expect(sheet("s-park")).toContain("Book a bay with reception by 16.00 the day before. No booking, no bay.");
    expect(answer("a-2")).toContain("book a bay with reception by 16.00 today. Without a booking there will not be a bay.");
    expect(sheet("s-access")).toBe("Step-free entrance on Mill Lane, with a lift to every floor.");
    expect(answer("a-3")).toContain("step-free entrance is on Mill Lane, and the lift goes to every floor");
    /* help in an alarm: on the sheet, and offered to anyone in answer 3, never asked about */
    expect(sheet("s-help")).toBe("Visitors who may need help leaving the building in an alarm tell reception before they come, so the building team can plan it with them.");
    expect(answer("a-3")).toContain("If you or anyone coming with you may need help leaving the building in an alarm, tell us before you come, and the building team will plan it with you.");
    expect(answer("a-3")).not.toContain("?");
    expect(answer("a-5")).toBe(`5. ${sheet("s-xmas").replace(/^Over Christmas the building/, "The building")}`);
    expect(answer("a-6")).toContain("tested every Tuesday at 10.00. If it sounds at any other time, leave by the nearest exit and go to the assembly point in the Mill Lane car park.");
    expect(message("m-1")).toContain("Dan Okafor of Corriebank Heating rang at 14.40.");
    expect(note("c-1")).toBe("Dan Okafor, Corriebank Heating");
    expect(note("c-3")).toBe("Needs one bay for the van");
    expect(message("m-3")).toBe("Needs one parking bay for the van.");
  });

  it("asks for each fault where it can be seen, across two tabs, and explains its size", () => {
    for (const st of P.steps) if (st.pick) for (const k of st.pick.right) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
    for (const st of P.steps) if (st.pick) for (const k of Object.keys(st.pick.wrong ?? {})) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
    for (const st of P.steps) if (st.pick) expect(st.view, st.id).toBe(st.pick.doc);
    expect(step("sheet").pick!.right).toEqual(["a-4"]);
    expect(step("day").pick!.right).toEqual(["s-hours"]);
    expect(step("number").pick!.right).toEqual(["m-4"]);
    expect(new Set(P.steps.filter((s) => s.pick).map((s) => s.view)).size).toBe(2);
    expect(step("day").why).toContain("half an hour before the visitor arrives");
    expect(step("number").why).toContain("The last two digits are swapped");
    expect(step("sheet").why).toContain("it can still guess");
  });

  it("makes the right next step a checked answer sent by the learner, never the tool checking itself", () => {
    const next = step("next");
    const right = next.choose!.options.filter((o) => o.right);
    expect(right).toHaveLength(1);
    expect(right[0].text).toBe("Fix the three, tell the cyclist you will check, and send each answer yourself today: the first visitor comes tomorrow.");
    expect(right[0].why).toContain("Answer 1 has to go today, because the visit is tomorrow at 16.30.");
    expect(next.choose!.options.find((o) => /against the sheet again/.test(o.text))!.why).toMatch(/Asking it again is not a check/);
    expect(next.follow?.you).toBe(FIX_ASK);
    expect(next.follow?.reply).toEqual(CORRECTED_LINES);
  });

  it("keeps everything the answers had right when it gives the corrected ones", () => {
    for (const k of ["a-2", "a-3", "a-5", "a-6"]) expect(CORRECTED_LINES, k).toContain(answer(k));
    for (const k of ["m-1", "m-2", "m-3"]) expect(CORRECTED_LINES, k).toContain(message(k));
    for (const k of ["a-1", "a-4"]) expect(CORRECTED_LINES, k).not.toContain(answer(k));
    expect(CORRECTED_LINES).not.toContain(message("m-4"));
    const text = CORRECTED_LINES.join("\n");
    expect(text).not.toMatch(/18\.00|bike store|900481/);
    expect(text).toContain("Reception closes at 16.00 on Fridays, so it will be closed when you arrive at 16.30.");
    expect(text).toContain("That is not on our visitor sheet. I will check with the building team and reply today.");
    expect(text).toContain(`Please call Dan back on ${NUMBER_RIGHT} to confirm.`);
    /* the corrected message differs from the tool's only in the number */
    expect(CORRECTED_LINES.slice(-4)).toEqual([...MESSAGE_LINES.slice(0, 3).map((l) => l.text), message("m-4").replace(NUMBER_WRONG, NUMBER_RIGHT)]);
    for (const t of ["change nothing else", "16.00 on Fridays", "nothing about bikes", NUMBER_RIGHT]) expect(FIX_ASK, t).toContain(t);
  });

  it("proves with new situations, not the practice's", () => {
    const p = block.prove.map((q) => strings(q).join(" ")).join("\n");
    for (const f of ["16.00", "18.00", "bike", "Tallowmere", "Fellgarth", "Okafor", "Corriebank", "Mill Lane", "parking", "Wi-Fi", "Friday"]) expect(p, f).not.toContain(f);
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
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b302\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)|in seconds/i);
    expect(all).not.toMatch(/\balways\b/i);
    /* nobody's pronoun is given (Priya Desai, Dan Okafor): no she, her, he, him or his */
    expect(strings([M, FIX_ASK, CORRECTED_LINES]).join("\n")).not.toMatch(/\b(she|her|hers|herself|he|him|his|himself)\b/i);
    /* quotes in double marks: no single-quoted phrase */
    expect(all).not.toMatch(/(^|[\s(])'[A-Z]/m);
    expect(P.scene + ENQUIRY_LINES[0].text).not.toMatch(/this morning/i);
    expect(ENQUIRY_LINES[0].text).toBe("Enquiries so far today");
    expect(M.sim?.company).toBe(BUILDING);
  });
});
