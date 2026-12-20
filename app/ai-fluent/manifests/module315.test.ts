import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, TOOLS, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { LIBRARY } from "@/app/ai-fluent/library/catalogue";
import { factsFor } from "@/app/ai-fluent/toolFacts";
import { AGENDA, DRAFT, FLUENT_MODULE_315, NOTES, S248, S249 } from "./module315";

/* Module 315: draft board minutes checked against the notes and the agenda. */

const M = FLUENT_MODULE_315;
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
const note = (k: string) => NOTES.find((n) => n.key === k)!.text;
const draft = () => strings(doc("reply").lines).join(" ");

describe("AI Fluent 315, Minutes a board can sign", () => {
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
    for (const w of ["your notes", "draft minutes", "board", "approve", "chair", "sign", "agenda"]) expect(learn, w).toContain(w);
  });

  it("drops the lease's condition, found in the notes", () => {
    expect(note("n-lease")).toBe("Item 2, warehouse lease: approved, subject to the surveyor's report. The finance director to sign once the report is in.");
    expect(line("reply", "r-lease")).toBe("2. Warehouse lease: approved. The finance director to sign the lease.");
    expect(draft()).not.toMatch(/subject to|surveyor/);
    expect(step("notes").pick!.right).toEqual(["n-lease"]);
  });

  it("leaves out an agenda item, found on the agenda, and the near misses do not wait for the minutes", () => {
    expect(AGENDA.find((a) => a.key === "a-4")!.text).toBe("4. Health and safety report");
    expect(draft()).not.toMatch(/^4\.|health and safety|near miss/im);
    expect(note("n-safety")).toMatch(/two near misses at the loading bay/);
    expect(step("agenda").pick!.right).toEqual(["a-4"]);
    expect(step("agenda").why).toContain("The near misses themselves are dealt with under your company's safety procedure now: they do not wait for the minutes.");
  });

  it("turns a minuted 4 to 1 vote into unanimous, found in the draft", () => {
    expect(note("n-price")).toMatch(/approved, 4 for, 1 against\. The senior independent director voted against and asked for that to be minuted\./);
    expect(line("reply", "r-price")).toBe("3. 2027 price rise of 4%: approved unanimously.");
    expect(step("draft").pick!.right).toEqual(["r-price"]);
    expect(step("draft").pick!.wrong!["r-lease"]).toMatch(/already|found in your notes/);
  });

  it("names which director voted against, by a role only one person present holds", () => {
    expect(note("n-when")).toContain("the senior independent director, and the non-executive director who chairs the audit committee.");
    expect(note("n-when")).not.toMatch(/two non-executive/);
    expect(DRAFT.present).toBe(note("n-when"));
    expect(step("redo").follow!.reply.join(" ")).toContain("The senior independent director voted against and asked for that to be minuted.");
    expect(step("draft").why).toContain("the senior independent director, who voted against, asked for that to be minuted.");
    expect(all).not.toMatch(/The non-executive director who voted against/);
  });

  it("answers wrong picks in check 1 without giving later checks away", () => {
    const wrong = step("notes").pick!.wrong!;
    expect(wrong["n-price"]).toBe("That line carries no condition.");
    expect(wrong["n-safety"]).toBe("That line carries no condition.");
    for (const v of Object.values(wrong)) expect(v).not.toMatch(/later|next check|comes up/i);
  });

  it("keeps every other draft line findable in the notes, and uses no pronoun the tool was not given", () => {
    expect(DRAFT.present).toBe(note("n-when"));
    expect(note("n-interests")).toMatch(/none declared/);
    expect(note("n-closed")).toMatch(/closed session\. Minuted separately/);
    expect(note("n-next")).toMatch(/Tuesday 9 February/);
    expect(draft()).not.toMatch(/\b(he|she|him|her|his|hers)\b/i);
    expect(strings(P.steps.map((s) => s.follow?.reply ?? [])).join(" ")).not.toMatch(/\b(he|she|him|her|his|hers)\b/i);
  });

  it("puts the dates on the right weekdays", () => {
    const day = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", timeZone: "UTC" });
    expect(day("2026-12-08")).toBe("Tuesday");
    expect(day("2027-02-09")).toBe("Tuesday");
    expect(note("n-when")).toMatch(/Tuesday 8 December/);
  });

  it("keeps everything right in the corrected draft, and fixes the three faults", () => {
    const redo = step("redo");
    expect(redo.follow!.you).toBe(redo.choose!.options.find((o) => o.right)!.text);
    const fixed = redo.follow!.reply;
    for (const t of Object.values(DRAFT)) expect(fixed, t).toContain(t);
    const text = fixed.join(" ");
    expect(text).toContain("approved, subject to the surveyor's report. The finance director to sign once the report is in.");
    expect(text).toContain("approved, 4 for, 1 against. The senior independent director voted against and asked for that to be minuted.");
    expect(text).toMatch(/4\. Health and safety: two near misses at the loading bay in November\. The operations director to report back/);
    expect(text).not.toMatch(/unanimously|sign the lease/);
  });

  it("says what the tool was given and not given", () => {
    expect(P.scene).toContain("Your company allows board notes in {{tool}} on its account.");
    expect(P.scene).toContain("The meeting was not recorded.");
    expect(P.scene).toContain("It was not given the board papers, or anything from the closed item on staff pay.");
  });

  it("quotes sections 248 and 249(1) whole, says who they cover, and keeps signing as our own line", () => {
    expect(card("Recorded and kept").body).toContain('"(1) Every company must cause minutes of all proceedings at meetings of its directors to be recorded. (2) The records must be kept for at least ten years from the date of the meeting."');
    expect(card("Evidence of the meeting").body).toContain('"(1) Minutes recorded in accordance with section 248, if purporting to be authenticated by the chairman of the meeting or by the chairman of the next directors\' meeting, are evidence (in Scotland, sufficient evidence) of the proceedings at the meeting."');
    expect(card("Recorded and kept").sources).toEqual([S248]);
    expect(card("Evidence of the meeting").sources).toEqual([S249]);
    const how = card("How the chair authenticates");
    expect(how.body).toBe("The usual way is for the chair to sign the minutes once the board has approved them. Your company's own rules come first.");
    expect(how.sources).toBeUndefined();
    const law = M.learn.find((L) => L.kind === "cards" && L.heading === "Minutes of directors' meetings: the law.");
    /* charitable companies and academy trusts are companies: section 248 covers them too */
    const WHO = "Charities and academy trusts set up as companies are covered too, and have extra rules. Other charities, councils and maintained schools have their own.";
    expect(law && law.kind === "cards" && law.lead).toBe(`The Companies Act 2006, for meetings of a company's directors. ${WHO}`);
    expect(LIBRARY.find((m) => m.n === 315)!.nations).toMatch(/for meetings of a company's directors/);
    expect(LIBRARY.find((m) => m.n === 315)!.nations).toContain(WHO);
    expect(JSON.stringify(M)).not.toMatch(/school governing boards|what was said and decided/);
    expect(JSON.stringify(M)).toContain("what was decided, and the main points of the discussion");
    expect(all).not.toMatch(/offence/i);
  });

  it("ends on the right order: you check, the chair reviews, the board approves, the chair signs", () => {
    const last = P.steps[P.steps.length - 1];
    expect(last.id).toBe("next");
    const right = last.choose!.options.find((o) => o.right)!;
    expect(right.text).toBe("I check them, the chair reviews, the board approves.");
    expect(right.why).toBe("Read the new draft against your notes and the agenda, line by line. Then, usually, the chair reviews it, the board approves the minutes at its next meeting, and the chair signs them. Your company's own rules come first.");
    expect(`${last.title} ${last.task}`).not.toMatch(/ready|look right|checked|matches/i);
  });

  it("names each check without giving its answer away", () => {
    for (const st of P.steps) expect(`${st.label} ${st.title}`, st.id).not.toMatch(/lease|survey|condition|item 4|health|safety|vote|unanim|price/i);
    for (const st of P.steps) expect(st.task, st.id).not.toMatch(/lease|survey|item 4|health|safety|unanim|price|4 for/i);
  });

  it("shows meeting notes in your tool, before the key card", () => {
    const tf = M.learn.find((L) => L.kind === "toolFacts");
    expect(tf && tf.kind === "toolFacts" && tf.topics).toEqual(["meetings"]);
    expect(M.learn.indexOf(tf!)).toBe(M.learn.length - 2);
    for (const t of TOOLS) expect(factsFor(t, ["meetings"]).length, t).toBeGreaterThan(0);
  });

  it("has every pick key in its file, one right choice per choose, options of similar length, faults in three places", () => {
    for (const st of P.steps) if (st.pick) for (const k of [...st.pick.right, ...Object.keys(st.pick.wrong ?? {})]) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
    for (const st of P.steps) {
      if (!st.choose) continue;
      expect(st.choose.options.filter((o) => o.right), st.id).toHaveLength(1);
      const lens = st.choose.options.map((o) => o.text.length);
      expect(Math.max(...lens) / Math.min(...lens), st.id).toBeLessThan(1.45);
    }
    expect(P.steps.filter((s) => s.pick).map((s) => s.pick!.doc)).toEqual(["notes", "agenda", "reply"]);
  });

  it("proves with five items, new figures and a new pressure, options of similar length, the right one not always the longest or first", () => {
    expect(block.prove).toHaveLength(5);
    let longest = 0;
    const answers = new Set<number>();
    for (const q of block.prove) {
      if (q.kind !== "choose") continue;
      const lens = q.options.map((o) => o.length);
      expect(Math.max(...lens) / Math.min(...lens), q.stem).toBeLessThan(1.45);
      if (q.options[q.answer].length === Math.max(...lens)) longest++;
      answers.add(q.answer);
      const text = strings(q).join(" ");
      expect(text, q.stem).not.toMatch(/\blease\b|price rise|4 for|unanim|near miss|loading bay|9 February|8 December/i);
      expect(text, q.stem).not.toMatch(/\b(she|her|hers)\b/i);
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
    const row = LIBRARY.find((m) => m.n === 315)!;
    expect(row.available).toBe(true);
    expect(row.promise).toBe(M.promise);
  });

  it("keeps the house rules, its own company, and no library number", () => {
    expect(all.includes(String.fromCharCode(0x2014)), "no em-dash").toBe(false);
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(all).not.toContain(String.fromCharCode(92));
    expect(all).not.toMatch(/your firm|rubric|Core \d of|this month|last month/i);
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b315\b/);
    expect(strings([M.learn, M.promise, M.practiseLine, P.scene, P.task]).join(" ")).not.toMatch(/quick|fast|in minutes|in seconds|saves?/i);
    expect(M.sim?.company).toBe("Quellmoor Foods Ltd");
    for (const a of all.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []) expect(a).toMatch(/\.example$/);
  });
});
