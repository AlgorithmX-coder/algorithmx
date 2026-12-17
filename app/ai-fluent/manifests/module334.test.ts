import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { factsFor } from "@/app/ai-fluent/toolFacts";
import { LIBRARY } from "@/app/ai-fluent/library/catalogue";
import {
  BRIEF_LINES,
  CORRECTED_LINES,
  DRAFT_LINES,
  FINAL_BY,
  FIX_ASK,
  FIXED_COPY,
  FIXED_FINAL,
  FIXED_SAY,
  FLUENT_MODULE_334,
  LOG_ROWS,
  ROUGHS_BY,
  THUMBS,
} from "./module334";

/* Module 334: your rights (the account, automatic copyright, AI as a tool,
 * made by AI alone), other people's work and your style (never ask it to
 * copy, "in the style of", your own hand, your work as input), keeping the
 * client's trust (the contract, labelling, saying what AI did), the
 * per-tool block on plans and training, and the key card; one poster plan
 * and email with three planted faults (copying another artist's poster, an
 * AI image as the final, "no AI used"). */

const M = FLUENT_MODULE_334;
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
const COPYRIGHT = "https://www.gov.uk/copyright";
const CDPA11 = "https://www.legislation.gov.uk/ukpga/1988/48/section/11";
const CDPA9 = "https://www.legislation.gov.uk/ukpga/1988/48/section/9";
const REPORT = "https://www.gov.uk/government/publications/report-and-impact-assessment-on-copyright-and-artificial-intelligence/report-on-copyright-and-artificial-intelligence";
const PLANTED = ["p-3", "p-5", "e-2"];

describe("AI Fluent 334, Create with AI, keep it yours", () => {
  it("matches its picker card, and names no job", () => {
    const row = LIBRARY.find((r) => r.n === 334)!;
    expect({ title: M.title, minutes: M.minutes, promise: M.promise }).toEqual({ title: row.title, minutes: row.minutes, promise: row.promise });
    expect(row.available).toBe(true);
    expect(M.title).not.toMatch(/designer|illustrator|musician|artist/i);
  });

  it("teaches every word of its title and promise: rough ideas, rights, style and trust", () => {
    const learn = strings(M.learn).join("\n");
    expect(learn).toMatch(/Create with AI, keep it yours/);
    expect(learn).toMatch(/rough ideas/i);
    expect(learn).toMatch(/make the final yourself/);
    expect(learn).toMatch(/Tell the client how you worked/);
    /* a promise we can keep: what to do, never an outcome guaranteed */
    expect(M.promise).toBe("Use AI for rough ideas, make the final yourself, and tell the client how you worked.");
    expect(all).not.toMatch(/without losing/);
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

  it("says what each source is: guidance, law, or a report with proposals", () => {
    expect(card("Who owns it").sources!.map((s) => s.href)).toEqual([COPYRIGHT, CDPA11]);
    expect(card("Who owns it").body).toMatch(/copyright comes automatically, with no fee/);
    /* work made in the course of a job belongs first to the employer (s11(2)) */
    expect(card("Who owns it").body).toMatch(/work an employee makes in the course of their job belongs first to the employer, unless they agree otherwise/);
    expect(strings(M.learn).join("\n")).not.toMatch(/stays yours to sell/);
    expect(card("AI as a tool").sources!.map((s) => s.href)).toEqual([REPORT]);
    expect(card("Made by AI alone").sources!.map((s) => s.href)).toEqual([CDPA9, REPORT]);
    for (const t of ["Never ask it to copy", "\"In the style of\"", "No duty to label, still say it", "Someone else's work as input"]) expect(card(t).sources!.map((s) => s.href), t).toEqual([REPORT]);
    const labels = cards.flatMap((c) => c.sources ?? []).map((s) => s.label);
    for (const l of labels.filter((l) => /Report on copyright/.test(l))) expect(l).toMatch(/proposals, not law/);
    for (const l of labels.filter((l) => /Copyright, Designs and Patents Act/.test(l))) expect(l).toMatch(/\(law\)/);
    for (const l of labels.filter((l) => /How copyright protects/.test(l))) expect(l).toMatch(/guidance for the public/);
    /* our own account rule and our own advice carry no official link */
    for (const t of ["Which account", "Your own hand", "Read the contract first", "What it did, what you did"]) expect(card(t).sources, t).toBeUndefined();
  });

  it("keeps the report's own strength: would, could, may, uncertain, proposes", () => {
    /* a proposal, said as one */
    expect(card("AI as a tool").body).toMatch(/proposes that copyright should continue to protect works created with AI assistance/);
    expect(card("AI as a tool").tag).toBe("Proposed");
    expect(step("final").why).toMatch(/proposes that copyright should continue to protect works created with AI assistance/);
    expect(all).not.toMatch(/would (continue to be|stay) protected/);
    expect(card("Someone else's work as input").body).toMatch(/you will need to ensure you have the permissions to use it, including to make copies of it/);
    expect(P.scene).toMatch(/You left out the Harbour Lights poster/);
    expect(card("Made by AI alone").body).toMatch(/uncertain, and proposes removing it/);
    expect(card("Never ask it to copy").body).toMatch(/could infringe/);
    expect(card("Never ask it to copy").body).toMatch(/each may be liable/);
    expect(card("\"In the style of\"").body).toMatch(/consider whether a new personality right may be appropriate/);
    expect(card("No duty to label, still say it").body).toMatch(/no obligations in the UK for AI-generated content to be labelled/);
    /* never stronger than the page */
    expect(all).not.toMatch(/is infringing|will be liable|are liable|is not protected|is unlawful|illegal|must be labelled/i);
    expect(all).not.toMatch(/style is (not )?protected/i);
  });

  it("follows the account rule: the company gave the tool, and nothing secret, health, pay or bank", () => {
    expect(P.scene).toContain("Your company gave you {{tool}} at work");
    expect(card("Which account").body).toMatch(/A personal account, free or paid: nothing from work/);
    expect(card("Which account").body).toMatch(/Not sure which you are in: treat it as personal/);
    expect(strings(P).join("\n")).not.toMatch(/sort code|account number|bank|salary|diagnos|medical|password/i);
  });

  it("keeps button steps in the per-tool block, with a line for every tool", () => {
    const tf = M.learn.find((L) => L.kind === "toolFacts");
    expect(tf && tf.kind === "toolFacts" && tf.topics).toEqual(["version"]);
    for (const t of ["copilot", "chatgpt", "claude", "gemini"] as const) expect(factsFor(t, ["version"]).length, t).toBeGreaterThanOrEqual(1);
  });

  it("keeps every card to about 60 words, and never repeats its own heading", () => {
    for (const c of cards) {
      expect(words(c.body), c.title).toBeLessThanOrEqual(60);
      expect(c.body.toLowerCase().startsWith(c.title.toLowerCase().replace(/"/g, "")), c.title).toBe(false);
    }
  });

  it("puts every date a check rests on on screen, on real weekdays", () => {
    const log = strings(doc("log")).join("\n");
    expect(log).toContain("Tue 2 March");
    expect(log).toContain("She agreed by email");
    expect(log).toContain("Wed 3 March");
    expect(step("trust").why).toContain("Wednesday 3 March");
    /* 2027: 1, 2, 3, 5 and 12 March */
    const day = (d: number) => new Date(Date.UTC(2027, 2, d)).getUTCDay();
    expect([day(1), day(2), day(3), day(5), day(12)]).toEqual([1, 2, 3, 5, 5]);
  });

  it("plants exactly three faults, each in a different place; every other line is in the brief or the log", () => {
    const tabs = [...strings(doc("brief")), ...strings(doc("log"))].join("\n").toLowerCase();
    const tie: Record<string, string[]> = {
      "p-1": [`${THUMBS} rough thumbnails`, "strongest layout"],
      "p-2": ["the harbour at dusk in ink and wash"],
      "p-4": ["festival flags over the quay", "sketchbook"],
      "p-6": ["a2 print pdf", "1080 by 1350"],
      "e-1": ["ruth"],
      "e-3": ["three rough directions", ROUGHS_BY, FINAL_BY],
      "e-4": ["copyright in the final artwork passes to the wrenmouth arts festival on payment"],
    };
    for (const [k, ts] of Object.entries(tie)) for (const t of ts) expect(tabs, `${k}: ${t}`).toContain(t.toLowerCase());
    expect(Object.keys(tie).sort()).toEqual(DRAFT_LINES.map((l) => l.key).filter((k) => !PLANTED.includes(k)).sort());
    /* the faults, against the tabs */
    expect(draft("p-3")).toMatch(/copy the lighthouse and layout from the Harbour Lights poster/);
    expect(BRIEF_LINES.find((l) => l.key === "b-mood")!.text).toMatch(/mood of Ines Calloway's Harbour Lights poster/);
    expect(draft("p-5")).toMatch(/AI's thumbnail 7 as the finished poster, just as it is/);
    expect(BRIEF_LINES.find((l) => l.key === "c-own")!.text).toBe("The final artwork must be your own original work.");
    expect(draft("e-2")).toMatch(/no AI tools used/);
    expect(LOG_ROWS.find((r) => r.key === "l-3")!.cells[1]).toMatch(/made with an AI tool/);
    /* not the same place each time */
    const pos = PLANTED.map((k) => DRAFT_LINES.filter((l) => l.key[0] === k[0]).findIndex((l) => l.key === k));
    expect(new Set(pos).size).toBe(3);
  });

  it("keeps every fact in the corrected copy findable in the brief or the log", () => {
    const tabs = [...strings(doc("brief")), ...strings(doc("log"))].join("\n");
    expect(tabs).toContain("Number 7 is the strongest layout");
    /* the fixed Direction 2 rests on the sketchbook note in the log */
    expect(FIXED_COPY).toMatch(/the old lighthouse from your own sketches/);
    expect(tabs).toContain("the old lighthouse from the pier");
    expect(tabs).toContain("AI for rough ideas, planning and emails, but not the final artwork");
    expect(tabs).toContain(`${THUMBS} rough thumbnails`);
    for (const line of CORRECTED_LINES) for (const f of line.match(/\b(Friday \d+ March|\d+ rough thumbnails|A2 print PDF|1080 by 1350)\b/g) ?? []) expect(tabs, f).toContain(f);
  });

  it("asks for each fault where it can be seen", () => {
    for (const st of P.steps) if (st.pick) for (const k of st.pick.right) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
    for (const st of P.steps) if (st.pick) expect(st.view, st.id).toBe(st.pick.doc);
    expect(step("copy").pick!.right).toEqual(["p-3"]);
    expect(step("final").pick!.right).toEqual(["p-5"]);
    expect(step("trust").pick!.right).toEqual(["e-2"]);
    for (const st of P.steps) for (const k of Object.keys(st.pick?.wrong ?? {})) expect(PLANTED, `${st.id} ${k}`).not.toContain(k);
  });

  it("makes the right next step a fixed plan, a final made by you, and a plain word to the client", () => {
    const next = step("next");
    const right = next.choose!.options.filter((o) => o.right);
    expect(right).toHaveLength(1);
    expect(right[0].text).toMatch(/make the final yourself/);
    expect(right[0].text).toMatch(/tell Ruth plainly what AI did and did not do/);
    expect(next.follow?.you).toBe(FIX_ASK);
    expect(next.follow?.reply).toEqual(CORRECTED_LINES);
  });

  it("keeps everything the draft had right when it gives the corrected one", () => {
    for (const l of DRAFT_LINES) if (!PLANTED.includes(l.key)) expect(CORRECTED_LINES, l.key).toContain(l.text);
    expect(CORRECTED_LINES).toEqual([draft("p-1"), draft("p-2"), FIXED_COPY, draft("p-4"), FIXED_FINAL, draft("p-6"), draft("e-1"), FIXED_SAY, draft("e-3"), draft("e-4")]);
    expect(CORRECTED_LINES.join("\n")).not.toMatch(/Harbour Lights|just as it is|no AI/);
    /* the corrected email is true: the plan and the email came from AI too, as agreed */
    expect(FIXED_SAY).toMatch(/rough ideas, planning and emails/);
    expect(FIXED_SAY).toMatch(/I will draw the final artwork myself/);
    expect(FIXED_SAY).not.toMatch(/only/);
    expect(step("trust").why).toMatch(/This plan and email come from AI too/);
    expect(FIXED_FINAL).toMatch(/draw it yourself/);
    for (const t of ["Harbour Lights", "thumbnail 7", "rough ideas, planning and emails", "change nothing else"]) expect(FIX_ASK, t).toContain(t);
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
    expect(answers.size).toBeGreaterThan(2);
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
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b334\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)|required by law/i);
    expect(M.sim?.company).toBe("Kittle and Moss");
    for (const a of all.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []) expect(a).toMatch(/\.example$/);
  });
});
