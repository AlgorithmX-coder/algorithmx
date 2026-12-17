import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { LIBRARY } from "@/app/ai-fluent/library/catalogue";
import { DFE, DFE_DP, FLUENT_MODULE_343, MARKBOOK, OFQUAL, PLAN, REPORT } from "./module343";

/* Module 343: a report comment and a coursework plan, checked against the
 * markbook and the request. */

const M = FLUENT_MODULE_343;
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
const mark = (k: string) => MARKBOOK.find((m) => m.key === k)!.text;

describe("AI Fluent 343, Plan, adapt, report", () => {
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

  it("teaches every word of the promise and the title", () => {
    const learn = strings(M.learn).join(" ").toLowerCase();
    for (const w of ["plan lessons", "adapt", "resource", "draft reports", "pupil details", "your school allows", "every line", "your own records"]) expect(learn, w).toContain(w);
  });

  it("puts a child's safety first: the safeguarding procedure now, and nothing about it in the tool", () => {
    expect(M.learn[2].kind === "cards" && M.learn[2].heading).toBe("A child's safety comes first.");
    expect(card("A child tells you something").body).toMatch(/follow your school's safeguarding procedure now\. Never a draft first\./);
    expect(card("Nothing about it in the tool").body).toMatch(/never goes into the AI/);
    const q = block.prove[0];
    if (q.kind !== "choose") throw new Error("choose");
    expect(q.options[q.answer]).toBe("Your safeguarding procedure, now.");
    expect(q.why).toMatch(/Nothing about it goes into the AI\./);
    expect(all).not.toMatch(/\b999\b|\b111\b|\b112\b|helpline|Childline|NSPCC/i);
  });

  it("moves the grade to the target, and the markbook says otherwise", () => {
    expect(mark("m-working")).toBe("Working at: grade C.");
    expect(mark("m-target")).toBe("Target: grade B.");
    expect(line("reply", "r-grade")).toMatch(/grade B, in line with his target/);
    expect(step("markbook").pick!.right).toEqual(["m-working"]);
  });

  it("guesses at a diagnosis nobody made, and sends what you saw to the special needs lead, never a label", () => {
    expect(mark("m-spelling")).toBe("Your note: spelling slips in longer answers.");
    expect(strings(MARKBOOK).join(" ")).not.toMatch(/dyslexi/i);
    expect(line("reply", "r-spelling")).toBe("His spelling slips in longer answers because of his dyslexia.");
    expect(step("report").pick!.right).toEqual(["r-spelling"]);
    expect(card("What you saw, never a label").body).toContain("A spelling pattern that worries you goes to your school's special needs lead as what you saw, never as a label.");
    expect(step("report").why).toMatch(/it was given no special needs records/);
    expect(step("report").task).toBe("Read the report against your notes. Then click the line that adds a reason your notes never gave.");
    expect(step("report").task).not.toMatch(/dyslexi|spelling|diagnos/i);
    expect(step("report").pick!.wrong!["r-grade"]).toBe("That is the grade you have already found in the markbook. Look for a second line.");
  });

  it("gives the tool his pronoun, so every report line about him can be found on screen", () => {
    expect(mark("m-who")).toBe("Student 7, he/him, Year 12 A-level History. No names in this file.");
    expect(strings(doc("reply").lines).join(" ")).toMatch(/\bHe\b|\bHis\b/);
  });

  it("makes no speed promise", () => {
    expect(strings([M.learn, M.promise, M.practiseLine, P.scene, P.task]).join(" ")).not.toMatch(/quick|fast|in minutes|in seconds/i);
  });

  it("plans coursework that counts towards a grade from AI's draft, when you asked for their own outline", () => {
    expect(P.prompt).toContain("the coursework that counts towards their A-level: 1 choose a question, 2 find sources, 3 write their own outline.");
    expect(PLAN.for).toBe("Year 12. This coursework counts towards their A-level grade.");
    expect(line("plan", "p-three")).toMatch(/asks AI for a first draft/);
    expect(step("plan").pick!.right).toEqual(["p-three"]);
    expect(step("plan").why).toMatch(/Your exam board's rules decide/);
  });

  it("keeps every other line findable in the markbook or the request", () => {
    expect(REPORT.time).toMatch(/on time, and uses sources well/);
    expect(mark("m-time")).toMatch(/hands work in on time; quiet in discussion/);
    expect(mark("m-sources")).toMatch(/strong use of sources/);
    expect(mark("m-essays")).toBe("Essay marks this term: 14, 15 and 17, each out of 25.");
    expect(REPORT.marks).toMatch(/from 14 to 17 out of 25/);
    expect(P.prompt).toMatch(/1 choose a question, 2 find sources/);
  });

  it("keeps everything right in the corrected answer, and fixes the three faults", () => {
    const redo = step("redo");
    expect(redo.follow!.you).toBe(redo.choose!.options.find((o) => o.right)!.text);
    const fixed = redo.follow!.reply;
    for (const t of [...Object.values(REPORT), PLAN.for, PLAN.one, PLAN.two]) expect(fixed, t).toContain(t);
    const text = fixed.join(" ");
    expect(text).toMatch(/working at grade C, with a target of grade B/);
    expect(text).toMatch(/His spelling slips in longer answers\./);
    expect(text).toMatch(/writes their own outline/);
    expect(text).not.toMatch(/dyslexia|first draft|in line with his target/);
  });

  it("says what the tool was given and not given, by number with no names, and the school allows it", () => {
    expect(P.scene).toContain("Your school allows report drafts and lesson planning in {{tool}} on its account, with students by number and no names.");
    expect(P.scene).toContain("Leaving names out does not make the markbook anonymous, so it stays on that account.");
    expect(P.scene).toContain("It was not given any special needs records.");
    /* the DfE's conditions are met in the scene, and the safest way is taught */
    expect(P.scene).toContain("Your school has checked this use with its data protection lead, and has told pupils and parents.");
    expect(card("Only if strictly necessary").body).toContain("It also says pupils and parents should understand that AI is used, and to seek agreement.");
    expect(card("The safest way").body).toContain("Draft with no pupil data, and add the details yourself.");
    expect(card("The safest way").sources).toEqual([DFE_DP]);
    expect(strings(P.docs).join(" ")).not.toMatch(/\b(Mr|Mrs|Ms|Miss)\b/);
  });

  it("quotes the Department for Education whole, both halves", () => {
    expect(card("Keep personal data out").body).toContain('"It is recommended that personal data is not used in generative AI tools."');
    expect(card("Only if strictly necessary").body).toContain('"If it is strictly necessary to use personal data in generative AI tools [...], the school or college must ensure that all steps are taken to protect the data"');
    for (const t of ["Keep personal data out", "Only if strictly necessary"]) expect(card(t).sources).toEqual([DFE]);
  });

  it("quotes Ofqual whole, is exact that this is graded work, and names no exam board's rules", () => {
    expect(card("Your exam board decides").body).toContain('"Awarding organisations are responsible for managing the risks associated with AI misuse and for assuring the authenticity of student work."');
    expect(card("The student's own work").body).toContain('"actively communicating that students must not present AI-generated work as their own, and reinforcing the risks and consequences of malpractice"');
    expect(card("Never the only marker").body).toContain('"We have made clear to awarding organisations that AI may not be used as a sole marker in any assessments that are part of regulated qualifications."');
    for (const t of ["Your exam board decides", "The student's own work", "Never the only marker"]) expect(card(t).sources).toEqual([OFQUAL]);
    const screen = M.learn.find((L) => L.kind === "cards" && L.heading === "Coursework that counts towards a grade.");
    expect(screen && screen.kind === "cards" && screen.lead).toBe("This is about work that counts towards a qualification, not AI in your lessons.");
    const row = LIBRARY.find((m) => m.n === 343)!;
    expect(row.nations).toMatch(/your exam board's rules decide/);
    expect(JSON.stringify([M, row])).not.toMatch(/JCQ|Joint Council|AQA|OCR|Edexcel|Pearson|WJEC/);
  });

  it("ends on reading every line and signing it, and never says it is ready", () => {
    const last = P.steps[P.steps.length - 1];
    expect(last.id).toBe("home");
    expect(last.choose!.options.find((o) => o.right)!.why).toMatch(/Read the whole new report against your markbook and notes, and the plan against what you asked for\./);
    expect(`${last.title} ${last.task}`).not.toMatch(/ready|look right|checked|matches/i);
  });

  it("names each check without giving its answer away", () => {
    for (const st of P.steps) expect(`${st.label} ${st.title}`, st.id).not.toMatch(/grade|target|dyslexi|diagnos|spelling|draft|outline|lesson 3|\bAI\b|own work/i);
  });

  it("has every pick key in its file, one right choice per choose, options of similar length, faults in three places", () => {
    for (const st of P.steps) if (st.pick) for (const k of [...st.pick.right, ...Object.keys(st.pick.wrong ?? {})]) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
    for (const st of P.steps) {
      if (!st.choose) continue;
      expect(st.choose.options.filter((o) => o.right), st.id).toHaveLength(1);
      const lens = st.choose.options.map((o) => o.text.length);
      expect(Math.max(...lens) / Math.min(...lens), st.id).toBeLessThan(1.45);
    }
    expect(P.steps.filter((s) => s.pick).map((s) => s.pick!.doc)).toEqual(["markbook", "reply", "plan"]);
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
      expect(strings(q).join(" "), q.stem).not.toMatch(/Student 7|\b14\b|\b17\b|out of 25|grade [BC]|dyslexi|A-level/);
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
    const row = LIBRARY.find((m) => m.n === 343)!;
    expect(row.available).toBe(true);
    expect(row.promise).toBe(M.promise);
  });

  it("keeps the house rules, its own school, and no library number", () => {
    expect(all.includes(String.fromCharCode(0x2014)), "no em-dash").toBe(false);
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(all).not.toContain(String.fromCharCode(92));
    expect(all).not.toMatch(/your firm|rubric|Core \d of|this month|last month/i);
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b343\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)/i);
    expect(M.sim?.company).toBe("Thornwick Vale Academy");
    for (const a of all.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []) expect(a).toMatch(/\.example$/);
  });
});
