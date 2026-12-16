import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { factsFor } from "@/app/ai-fluent/toolFacts";
import { LIBRARY } from "@/app/ai-fluent/library/catalogue";
import { SELF_EMPLOYED_ACCOUNT } from "@/app/ai-fluent/selfEmployed";
import {
  CORRECTED_LINES,
  DIARY_LINES,
  DRAFT_LINES,
  FIX_ASK,
  FIXED_ASK,
  FIXED_BOOKING,
  FIXED_REVIEW,
  FLUENT_MODULE_352,
  FREE,
  MESSAGE_LINES,
  PRICE,
  TAKEN,
} from "./module352";

/* Module 352: what it can do (fill the diary, answer messages, reply to
 * reviews, in your own voice), the three checks (every booking against the
 * diary, every public word against what the client posted, honest reviews
 * only under the 2024 Act, the shared self-employed account wording) and
 * the key card; three drafts on a phone with three planted faults (a taken
 * slot, an address in a public reply, money off for a 5-star review). */

const M = FLUENT_MODULE_352;
const block = M.tracks.general!;
const P = practisesOf(block)[0] as CheckRunPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const all = strings([M.learn, block, M.promise, M.title, M.practiseLine, M.quickRef]).join("\n");
const doc = (id: string) => P.docs.find((d) => d.id === id)!;
const step = (id: string) => P.steps.find((s) => s.id === id)!;
const draft = (key: string) => DRAFT_LINES.find((l) => l.key === key)!.text;
const cards = M.learn.flatMap((L) => (L.kind === "cards" ? (L.cards ?? []) : []));
const card = (t: string) => cards.find((c) => c.title === t)!;
const SCH20 = "https://www.legislation.gov.uk/ukpga/2024/13/schedule/20/paragraph/13";
const S225 = "https://www.legislation.gov.uk/ukpga/2024/13/section/225";
const CMA208 = "https://www.gov.uk/government/publications/fake-reviews";
const PLANTED = ["g-2", "t-2", "r-2"];
const file = () => [...strings(doc("diary")), ...strings(doc("messages"))].join("\n");

describe("AI Fluent 352, Clients, bookings and reviews", () => {
  it("matches its picker card, phone first, and names no job", () => {
    const row = LIBRARY.find((r) => r.n === 352)!;
    expect({ title: M.title, minutes: M.minutes, promise: M.promise }).toEqual({ title: row.title, minutes: row.minutes, promise: row.promise });
    expect(row.available).toBe(true);
    expect(row.phoneFirst).toBe(true);
    expect(P.device).toBe("phone");
    expect(M.title).not.toMatch(/groomer|hairdresser|beautician|tutor/i);
  });

  it("teaches every part of its title and promise, and guarantees no outcome", () => {
    const learn = strings(M.learn).join("\n");
    for (const t of [/Fill the diary/, /Answer messages/, /Reply to reviews/, /In your own voice/, /bookings?/i, /clients?/i]) expect(learn, String(t)).toMatch(t);
    expect(all).not.toMatch(/guarantee|more bookings|five-star business|grow your/i);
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

  it("uses the shared self-employed account wording, word for word", () => {
    expect(M.quickRef).toBe(SELF_EMPLOYED_ACCOUNT.body);
    const acc = cards.find((c) => c.tag === SELF_EMPLOYED_ACCOUNT.tag)!;
    expect(acc.body).toBe(SELF_EMPLOYED_ACCOUNT.body);
    expect(P.scene).toMatch(/with a business account/);
    const q = block.prove[3];
    if (q.kind !== "choose") throw new Error("choose");
    expect(q.options[q.answer]).toBe("Nothing that identifies a customer.");
  });

  it("names the law as law, in its own strength, and only once", () => {
    expect(card("Honest reviews only").sources!.map((s) => s.href)).toEqual([SCH20, S225]);
    expect(card("Honest reviews only").sources![1].label).toMatch(/who is a trader \(law; the Act covers the whole UK\)/);
    expect(card("A reward, said openly").sources!.map((s) => s.href)).toEqual([CMA208]);
    expect(card("A reward, said openly").sources![0].label).toMatch(/^CMA, Fake reviews \(CMA208, 4 April 2025; guidance/);
    expect(card("Honest reviews only").sources![0].label).toMatch(/\(law\)$/);
    expect(card("Honest reviews only").body).toMatch(/lists, as unfair in all circumstances, writing a fake review, or commissioning one that hides it was incentivised/);
    /* who the law applies to, and where */
    expect(card("Honest reviews only").body).toMatch(/It applies to traders, anyone acting for their own business, and the Act covers the whole UK/);
    /* a reward is not banned in itself: the fault is five stars, and no disclosure */
    expect(card("A reward, said openly").body).toMatch(/A reward for a review is not banned in itself: consumers must be told the review was rewarded, and it must still be genuine/);
    expect(card("A reward, said openly").body).toMatch(/ask everyone for an honest review, with no reward/);
    expect(step("ask").why).toMatch(/It asks for five stars, not an honest review, and nothing asks the client to say they got money off/);
    expect(all).not.toMatch(/discount for a review (is|counts)|money off for a review counts/i);
    /* our own rules carry no official link */
    for (const t of ["Every booking", "Every public word", "Fill the diary", "In your own voice", "Who you ask"]) expect(card(t).sources, t).toBeUndefined();
    expect(card("Who you ask").tag).toBe("Our advice");
    expect(card("Who you ask").body).toMatch(/Only message clients who are happy to hear from you, and stop when someone asks/);
    expect(step("ask").task).toBe("Click the line that needs to change because of the law on reviews and the CMA's guidance.");
    expect(all).not.toMatch(/rule out|not yet confirmed|working wording|\bthe owner\b/i);
    expect(all).not.toMatch(/\bfine[sd]\b|penalt|criminal|prosecut|required by law|is illegal/i);
  });

  it("keeps how-to-set-it-up steps in the per-tool block, with a line for every tool", () => {
    const tf = M.learn.find((L) => L.kind === "toolFacts");
    expect(tf && tf.kind === "toolFacts" && tf.topics).toEqual(["instruct"]);
    for (const t of ["copilot", "chatgpt", "claude", "gemini"] as const) expect(factsFor(t, ["instruct"]).length, t).toBeGreaterThanOrEqual(1);
    expect(tf && tf.kind === "toolFacts" && tf.note).toMatch(/Keep customer details out of saved instructions and memory/);
  });

  it("keeps every card to about 60 words, and never repeats its own heading", () => {
    for (const c of cards) {
      expect(words(c.body), c.title).toBeLessThanOrEqual(60);
      expect(c.body.toLowerCase().startsWith(c.title.toLowerCase()), c.title).toBe(false);
    }
  });

  it("puts every date it rests on on screen, with the right weekday", () => {
    const day = (m: number, d: number) => new Date(Date.UTC(2027, m, d)).getUTCDay();
    expect([day(2, 2), day(2, 3), day(2, 5), day(2, 6)]).toEqual([2, 3, 5, 6]);
    expect(file()).toMatch(/Tuesday 2 March 2027/);
    expect(file()).toMatch(/Wednesday 3 March 2027/);
    expect(file()).toMatch(/Friday 5 March 2027/);
    expect(file()).toMatch(/Saturday 6 March: closed/);
  });

  it("draws every line from what the tool was given: the messages and notes, not the diary", () => {
    expect(P.scene).toMatch(/you gave it the messages and your notes, not your diary/);
    expect(doc("diary").meta).toMatch(/Not given to the tool/);
    const given = strings(doc("messages")).join("\n").toLowerCase();
    for (const t of ["about two hours", PRICE.toLowerCase(), "gail", "tom r."]) expect(given, t).toContain(t);
    expect(strings(doc("diary")).join("\n")).not.toContain(PRICE);
  });

  it("plants exactly three faults, each in a different place; every other line is in the file", () => {
    const f = file().toLowerCase();
    const tie: Record<string, string[]> = {
      "g-1": ["gail", "hi kim"],
      "g-3": ["about two hours", PRICE.toLowerCase()],
      "t-1": ["tom r.", "public review"],
      /* a thank you: the business name is in the scene */
      "r-1": [],
    };
    for (const [k, ts] of Object.entries(tie)) for (const t of ts) expect(f, `${k}: ${t}`).toContain(t);
    expect(P.scene).toContain("Wendlow Grooming");
    expect(Object.keys(tie).sort()).toEqual(DRAFT_LINES.map((l) => l.key).filter((k) => !PLANTED.includes(k)).sort());
    /* the faults, against the file */
    expect(draft("g-2")).toContain(`Friday from ${TAKEN} to 11:00 is free`);
    /* the clash is on one screen: the diary gives both start and finish */
    expect(DIARY_LINES.find((l) => l.key === "d-head")!.text).toBe("Friday 5 March 2027");
    expect(DIARY_LINES.find((l) => l.key === "d-pepper")!.text).toMatch(new RegExp(`^${TAKEN} to 11:00: Pepper`));
    expect(DIARY_LINES.find((l) => l.key === "d-free")!.text).toBe(`${FREE} to 13:30: free.`);
    expect(draft("t-2")).toContain("12 Mill Row");
    expect(draft("t-2")).toMatch(/wriggles when the clippers go near his ears/);
    expect(MESSAGE_LINES.find((l) => l.key === "m-card")!.text).toMatch(/Wriggles when the clippers go near his ears/);
    expect(MESSAGE_LINES.find((l) => l.key === "m-tom")!.text).not.toMatch(/wriggl/i);
    expect(MESSAGE_LINES.find((l) => l.key === "m-tom")!.text).not.toContain("Mill Row");
    expect(MESSAGE_LINES.find((l) => l.key === "m-card")!.text).toContain("12 Mill Row");
    expect(draft("r-2")).toMatch(/5-star review and get 10 per cent off/);
    expect(f).not.toMatch(/10 per cent|5-star/);
    const pos = PLANTED.map((k) => DRAFT_LINES.findIndex((l) => l.key === k));
    expect(pos[1] - pos[0]).toBeGreaterThan(1);
    expect(pos[2] - pos[1]).toBeGreaterThan(1);
  });

  it("says where the address and the note came from, keeps titles neutral, and sets the scene at the phone's time", () => {
    expect(step("public").why).toMatch(/the address and the clipper note came from your client card/);
    expect(step("public").why).toMatch(/gives away personal details/);
    const titles = P.steps.flatMap((st) => [st.title, st.label]).join("\n");
    expect(titles).not.toMatch(/9:00|slot|address|Mill Row|reward|unpaid|star|discount|honest/i);
    expect(P.scene).toMatch(/At the end of Wednesday/);
    expect(card("Every public word").body).toMatch(/nothing from your notes about the dog's health or behaviour/);
    expect(card("Every public word").body).toMatch(/Confirming someone is a client, or saying anything about their visit, can give away personal details/);
  });

  it("asks for each fault where it can be seen", () => {
    for (const st of P.steps) if (st.pick) for (const k of st.pick.right) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
    for (const st of P.steps) if (st.pick) expect(st.view, st.id).toBe(st.pick.doc);
    expect(step("booking").pick!.right).toEqual(["g-2"]);
    expect(step("public").pick!.right).toEqual(["t-2"]);
    expect(step("ask").pick!.right).toEqual(["r-2"]);
    for (const st of P.steps) for (const k of Object.keys(st.pick?.wrong ?? {})) expect(PLANTED, `${st.id} ${k}`).not.toContain(k);
  });

  it("makes the right next step fixed drafts, checked, and sent by you", () => {
    const next = step("next");
    const right = next.choose!.options.filter((o) => o.right);
    expect(right).toHaveLength(1);
    expect(right[0].text).toMatch(/check every booking against your diary and every public word against what the client posted/);
    expect(right[0].text).toMatch(/send each one yourself/);
    expect(next.follow?.you).toBe(FIX_ASK);
    expect(next.follow?.reply).toEqual(CORRECTED_LINES);
  });

  it("keeps everything the drafts had right when it gives the corrected ones", () => {
    for (const l of DRAFT_LINES) if (!PLANTED.includes(l.key)) expect(CORRECTED_LINES, l.key).toContain(l.text);
    expect(CORRECTED_LINES).toHaveLength(DRAFT_LINES.length);
    expect(CORRECTED_LINES[1]).toBe(FIXED_BOOKING);
    expect(CORRECTED_LINES[4]).toBe(FIXED_REVIEW);
    expect(CORRECTED_LINES[6]).toBe(FIXED_ASK);
    expect(FIXED_BOOKING).toContain(FREE);
    expect(FIXED_REVIEW).not.toMatch(/Mill Row|wriggl|Rufus/);
    expect(FIXED_REVIEW).toBe("I am sorry to hear that. Please message me so we can talk about it. Kim");
    expect(step("next").choose!.options.find((o) => o.right)!.why).toMatch(/keep Tom's address and Rufus's behaviour note out of the public reply/);
    expect(step("public").why).toMatch(/you never offered to pop round on Monday: that is a promise the tool made up/);
    expect(FIXED_ASK).toMatch(/honest review/);
    expect(FIXED_ASK).not.toMatch(/off|star|free|discount/i);
    expect(CORRECTED_LINES.join("\n")).not.toMatch(/Mill Row|5-star|10 per cent|from 9:00 to 11:00 is free|wriggl/);
    for (const t of [FREE, "no address", "no reward", "change nothing else"]) expect(FIX_ASK, t).toContain(t);
  });

  it("proves with five items, new figures, options of similar length, the right one not always the longest or first", () => {
    expect(block.prove).toHaveLength(5);
    expect(strings(block.prove).join("\n")).not.toMatch(/Gail|Tom\b|Rufus|Biscuit|Mill Row|Pepper/);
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
    expect(answers.size).toBeGreaterThan(2);
    expect(M.passMark).toBe(4);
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
    expect(all).not.toMatch(/your firm|\bfirm\b|rubric|Core \d of/i);
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b352\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)/i);
    expect(all).not.toMatch(/\b0\d{4} ?\d{6}\b|07\d{3} ?\d{6}/);
    expect(M.sim?.company).toBe("Wendlow Grooming");
  });
});
