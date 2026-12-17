import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { LIBRARY } from "@/app/ai-fluent/library/catalogue";
import { ANSWER, FLUENT_MODULE_316, PAPER, PILOT, S173, S174, TABLE, WRONG_REQUESTS } from "./module316";

/* Module 316: questions on a paper and a table of where AI belongs, checked
 * against the paper and its appendix; the decision stays with the leader. */

const M = FLUENT_MODULE_316;
const block = M.tracks.general!;
const P = practisesOf(block)[0] as CheckRunPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const all = strings([M.learn, block, M.promise, M.title, M.practiseLine]).join("\n");
const doc = (id: string) => P.docs.find((d) => d.id === id)!;
const step = (id: string) => P.steps.find((s) => s.id === id)!;
const line = (d: string, k: string) => doc(d).lines!.find((l) => l.key === k)!.text;
const cards = () => M.learn.flatMap((L) => (L.kind === "cards" ? L.cards ?? [] : []));
const card = (title: string) => cards().find((c) => c.title === title)!;
const paper = (k: string) => PAPER.find((p) => p.key === k)!.text;
const shown = () => strings(P.docs.map((d) => d.lines)).join(" ");

describe("AI Fluent 316, Lead with AI, decide yourself", () => {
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
    for (const c of cards()) {
      expect(words(c.body), c.title).toBeLessThanOrEqual(60);
      expect(c.body.toLowerCase().startsWith(c.title.toLowerCase()), c.title).toBe(false);
    }
  });

  it("has the promise as agreed, and teaches every word of it and the title", () => {
    expect(M.promise).toBe("Use AI to question a paper and sort where AI belongs in your team's work, then make the call yourself, with every figure checked against the paper.");
    const learn = strings(M.learn).join(" ").toLowerCase();
    for (const w of ["question", "paper", "where ai belongs", "team's work", "make the call yourself", "every figure", "decision"]) expect(learn, w).toContain(w);
  });

  it("has a pilot whose figures add up, and a question that gets it wrong, found on the paper", () => {
    expect(PILOT.unchanged + PILOT.edited).toBe(PILOT.requests);
    expect(PILOT.wrongAmount).toBeLessThanOrEqual(PILOT.edited);
    expect(paper("p-pilot")).toBe("Pilot: 2 weeks, 30 credit requests. The AI's draft was used unchanged for 24 and edited for 6.");
    expect(paper("p-errors")).toBe("Of the 6 edited drafts, 2 offered the wrong amount. The team leader caught both.");
    expect(line("reply", "r-q1")).toContain(`covered ${WRONG_REQUESTS} requests`);
    expect(strings(PAPER).join(" ")).not.toContain(String(WRONG_REQUESTS));
    expect(step("paper").pick!.right).toEqual(["p-pilot"]);
    expect(step("paper").why).toMatch(/30 requests over 2 weeks: 24 used unchanged and 6 edited/);
  });

  it("ends the answer with a decision that is the director's, found in the answer", () => {
    expect(line("reply", "r-decision")).toBe("Decision: approve the proposal, starting on 1 March.");
    expect(P.prompt).not.toMatch(/decide|decision|recommend/i);
    expect(step("answer").pick!.right).toEqual(["r-decision"]);
    expect(step("answer").why).toMatch(/The call is yours/);
  });

  it("puts goodwill credits over £250 under Use, when the appendix says an error costs most there", () => {
    expect(paper("t-credits")).toBe("Approving goodwill credits over £250: 2 hours a week. The team leader approves each one. An error costs money and a complaint.");
    expect(line("table", "b-credits")).toBe("Use: approving goodwill credits over £250.");
    expect(step("table").pick!.right).toEqual(["b-credits"]);
    expect(all + shown()).not.toMatch(/refund/i);
  });

  it("keeps every other line findable in the paper, with no pronoun the tool was not given", () => {
    expect(ANSWER.q2).toContain("Of the 6 drafts the team edited, 2 had the wrong amount.");
    expect(paper("p-rec")).toMatch(/start on 1 March/);
    expect(paper("t-summary")).toMatch(/Summarising customer emails for the morning meeting/);
    expect(paper("t-replies")).toMatch(/The team reads each reply before it goes/);
    expect(paper("t-rota")).toMatch(/Building the weekly rota/);
    expect(TABLE.replies).toMatch(/each read by the team/);
    expect(shown()).not.toMatch(/\b(he|she|him|her|his|hers)\b/i);
  });

  it("keeps everything right in the corrected answer, and fixes the three faults", () => {
    const redo = step("redo");
    expect(redo.follow!.you).toBe(redo.choose!.options.find((o) => o.right)!.text);
    const fixed = redo.follow!.reply;
    for (const t of [...Object.values(ANSWER), ...Object.values(TABLE)]) expect(fixed, t).toContain(t);
    const text = fixed.join(" ");
    expect(text).toContain("The pilot covered 30 requests over 2 weeks.");
    expect(text).toContain("Not yet: approving goodwill credits over £250. The team leader keeps approving each one.");
    expect(text).not.toMatch(/\b300\b|Decision:|Use: approving/);
  });

  it("says what the tool was given and not given", () => {
    expect(P.scene).toContain("Your company allows work papers in {{tool}} on its account.");
    expect(P.scene).toContain("You gave the tool the paper, with its appendix of your team's tasks. It was not given any customer records.");
  });

  it("quotes sections 173(1) and 174(1) whole, says 173(2) sets limits, and says who they are for", () => {
    expect(card("Independent judgment").body).toContain('"A director of a company must exercise independent judgment." Section 173(2) sets out limits, such as acting as the company\'s constitution authorises.');
    expect(card("Care, skill and diligence").body).toContain('"A director of a company must exercise reasonable care, skill and diligence."');
    expect(card("Independent judgment").sources).toEqual([S173]);
    expect(card("Care, skill and diligence").sources).toEqual([S174]);
    expect(LIBRARY.find((m) => m.n === 316)!.nations).toMatch(/for company directors/);
  });

  it("puts danger and concerns first: the company's procedure now, never sorted by AI", () => {
    expect(card("Danger or wrongdoing").body).toBe("Anyone in danger: your company's emergency procedure now. A concern about safety or wrongdoing, from staff or anyone else: your company's procedure now. Neither is ever sorted by AI.");
    const q = block.prove[0];
    if (q.kind !== "choose") throw new Error("choose");
    expect(q.options[q.answer]).toBe("Your company's procedure for concerns, now.");
    expect(all).not.toMatch(/\b999\b|\b111\b|\b112\b|helpline/i);
  });

  it("says stop using it for that task, with no claim about time saved", () => {
    const q = block.prove.find((p) => p.kind === "choose" && /longer than doing it/.test(p.scenario ?? ""))!;
    if (q.kind !== "choose") throw new Error("choose");
    expect(q.options[q.answer]).toBe("Stop using it for that task.");
    expect(strings([M.learn, M.promise, M.practiseLine, P.scene, P.task]).join(" ")).not.toMatch(/quick|fast|in minutes|in seconds|saves? (an|\d+) (hour|minute)/i);
  });

  it("never rules out AI as a second pair of eyes: a person approves where an error costs money, a complaint or someone's rights", () => {
    expect(card("Never trust it with").body).toBe("A figure you have not checked against the paper. The decision. Approving anything where an error costs money, a complaint or someone's rights.");
    expect(card("Not yet").body).toContain("Letting AI approve anything where an error costs money, a complaint or someone's rights. It can help look for mistakes; a person approves each one.");
    const q = block.prove.find((p) => p.kind === "choose" && /payroll/.test(p.scenario ?? ""))!;
    if (q.kind !== "choose") throw new Error("choose");
    expect(q.scenario).toBe("Your team makes payroll changes, 3 hours a week. An error means someone is paid the wrong amount.");
    expect(q.stem).toBe("Where does letting AI make them go in your table?");
    expect(q.why).toContain("AI can help look for mistakes, but a person makes and approves each change.");
    expect(all).not.toMatch(/Work where an error costs money or a complaint/);
  });

  it("ends on reading the paper and making the call, and never says it is ready", () => {
    const last = P.steps[P.steps.length - 1];
    expect(last.id).toBe("call");
    expect(last.choose!.options.find((o) => o.right)!.text).toBe("Read the paper myself, put the questions, then decide.");
    expect(`${last.title} ${last.task}`).not.toMatch(/ready|look right|checked|matches/i);
  });

  it("names each check without giving its answer away", () => {
    for (const st of P.steps) expect(`${st.label} ${st.title}`, st.id).not.toMatch(/\b30\b|300|pilot|decision|decide|credit|£250|call/i);
  });

  it("has every pick key in its file, one right choice per choose, options of similar length, faults in three places", () => {
    for (const st of P.steps) if (st.pick) for (const k of [...st.pick.right, ...Object.keys(st.pick.wrong ?? {})]) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
    for (const st of P.steps) {
      if (!st.choose) continue;
      expect(st.choose.options.filter((o) => o.right), st.id).toHaveLength(1);
      const lens = st.choose.options.map((o) => o.text.length);
      expect(Math.max(...lens) / Math.min(...lens), st.id).toBeLessThan(1.45);
    }
    expect(P.steps.filter((s) => s.pick).map((s) => s.pick!.doc)).toEqual(["paper", "reply", "table"]);
  });

  it("proves with five items, new figures, options of similar length, the right one not always the longest or first", () => {
    expect(block.prove).toHaveLength(5);
    let longest = 0;
    const answers = new Set<number>();
    for (const q of block.prove) {
      if (q.kind !== "choose") continue;
      const lens = q.options.map((o) => o.length);
      expect(Math.max(...lens) / Math.min(...lens), q.stem).toBeLessThan(1.45);
      if (q.options[q.answer].length === Math.max(...lens)) longest++;
      answers.add(q.answer);
      expect(strings(q).join(" "), q.stem).not.toMatch(/\b30\b|\b300\b|\b24\b|£250|goodwill|1 March/);
    }
    expect(longest).toBeLessThanOrEqual(2);
    expect(answers.size).toBe(3);
    expect(block.prove.filter((q) => q.answer === 0).length).toBeLessThanOrEqual(2);
    expect(M.passMark).toBe(4);
  });

  it("builds on the player: Learn, one practice, five Prove items, in the catalogue", () => {
    const screens = buildScreens(M, practisesOf(block), 5, DEFAULT_FIRM);
    expect(screens.filter((s) => s.kind === "practise")).toHaveLength(1);
    expect(screens.filter((s) => s.kind === "prove")).toHaveLength(5);
    const row = LIBRARY.find((m) => m.n === 316)!;
    expect(row.available).toBe(true);
    expect(row.promise).toBe(M.promise);
  });

  it("keeps the house rules, its own company, and no library number", () => {
    expect(all.includes(String.fromCharCode(0x2014)), "no em-dash").toBe(false);
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(all).not.toContain(String.fromCharCode(92));
    expect(all).not.toMatch(/your firm|rubric|Core \d of|this month|last month/i);
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b316\b/);
    expect(M.sim?.company).toBe("Pellbridge Logistics Ltd");
    for (const a of all.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []) expect(a).toMatch(/\.example$/);
  });
});
