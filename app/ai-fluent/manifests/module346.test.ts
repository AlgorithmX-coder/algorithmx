import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { LIBRARY } from "@/app/ai-fluent/library/catalogue";
import { ADDED, CARD, DROPPED, FLUENT_MODULE_346, HSE_LANGUAGE, HSE_TRAINING, NOTE, PLAIN, REPORT } from "./module346";

/* Module 346: a changeover card put into plain steps, and a phone note
 * turned into a report. One step dropped, one cause added; danger is never
 * a report, and a translation never clears anyone to start. */

const M = FLUENT_MODULE_346;
const block = M.tracks.general!;
const P = practisesOf(block)[0] as CheckRunPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const all = strings([M.learn, block, M.promise, M.title, M.practiseLine]).join("\n");
const doc = (id: string) => P.docs.find((d) => d.id === id)!;
const step = (id: string) => P.steps.find((s) => s.id === id)!;
const cards = () => M.learn.flatMap((L) => (L.kind === "cards" ? L.cards ?? [] : []));
const card = (title: string) => cards().find((c) => c.title === title)!;
/* Strip the step number and the punctuation, for comparing a step with its plain version. */
const norm = (s: string) => s.replace(/^\d+\.\s*/, "").toLowerCase().replace(/[^a-z0-9 ]/g, "");

describe("AI Fluent 346, Read it, say it, report it", () => {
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

  it("drops exactly one step of the card, the supervisor's check and signature", () => {
    expect(CARD).toHaveLength(5);
    expect(PLAIN).toHaveLength(4);
    expect(CARD.find((c) => c.key === DROPPED)!.text).toBe("4. The supervisor checks the clean, signs the changeover sheet and unlocks the line.");
    /* switched off and locked off before the clear and the wash, in the card and, word for word, in the plain version */
    const LOCK = "The supervisor switches it off and locks it off.";
    expect(CARD[0].text.endsWith(LOCK)).toBe(true);
    expect(PLAIN[0].text.endsWith(LOCK)).toBe(true);
    expect(PLAIN.map((p) => p.text).join(" ")).not.toMatch(/sign/);
    /* the plain version starts the new loaf straight after washing */
    expect(PLAIN[3].text).toMatch(/start the new loaf/);
    expect(step("dropped").pick!.right).toEqual([DROPPED]);
    /* nothing else in the plain version differs from the card but the wording */
    expect(PLAIN.slice(0, 3).every((p, i) => p.text.startsWith(`${i + 1}.`))).toBe(true);
    expect(norm(PLAIN[2].text)).toContain("wash the belt and the bag chute with the blue cloths");
    expect(norm(CARD[2].text)).toContain("wash the belt and the bag chute with the blue cloths");
  });

  it("adds exactly one line to the report that is not in the note, a cause", () => {
    expect(REPORT.filter((r) => r.key !== ADDED)).toHaveLength(NOTE.length);
    expect(REPORT.find((r) => r.key === ADDED)!.text).toMatch(/^Cause:/);
    expect(NOTE.map((n) => n.text).join(" ")).not.toMatch(/cause|cold|why/i);
    /* every other report line carries the note's facts */
    const facts = [["10:40", "line 3", "lane 2"], ["1 in 10", "open"], ["red tray"]];
    REPORT.filter((r) => r.key !== ADDED).forEach((r, i) => {
      for (const f of facts[i]) {
        expect(r.text, r.key).toContain(f);
        expect(NOTE[i].text, NOTE[i].key).toContain(f);
      }
    });
    expect(step("cause").pick!.right).toEqual([ADDED]);
    for (const st of P.steps) if (st.pick) for (const k of [...st.pick.right, ...Object.keys(st.pick.wrong ?? {})]) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
    for (const st of P.steps) if (st.choose) expect(st.choose.options.filter((o) => o.right), st.id).toHaveLength(1);
  });

  it("keeps everything that was right in the corrected answer, and puts back what was lost", () => {
    const redo = step("redo");
    expect(redo.follow!.you).toBe(redo.choose!.options.find((o) => o.right)!.text);
    const fixed = redo.follow!.reply.join("\n");
    for (const p of PLAIN.slice(0, 3)) expect(fixed).toContain(p.text);
    for (const r of REPORT.filter((r) => r.key !== ADDED)) expect(fixed).toContain(r.text);
    expect(fixed).toMatch(/The supervisor switches it off and locks it off\./);
    expect(fixed).toContain("4. The supervisor checks the clean, signs the sheet and unlocks the line.");
    expect(step("dropped").why).toContain("the line stays locked off until the supervisor has checked");
    expect(fixed).toMatch(/only when the sheet is signed/);
    expect(fixed).not.toMatch(/Cause|cold/);
    expect(redo.follow!.reply.filter((l) => /^\d+\./.test(l))).toHaveLength(CARD.length);
  });

  it("never lets a translation clear anyone to start, and puts danger before any report", () => {
    expect(step("unsure").choose!.options.find((o) => o.right)!.text).toBe("Ask the supervisor to show you before you start.");
    expect(step("unsure").choose!.options.find((o) => o.right)!.why).toMatch(/A translation never clears you to start/);
    expect(card("Not sure? Do not start").body).toMatch(/the job does not start until your supervisor has explained it\. A translation never clears you to start\./);
    expect(card("Danger first").body).toMatch(/stop, get clear, tell a person now, and follow your company's emergency procedure\. AI comes after\./);
    const danger = block.prove[0];
    if (danger.kind !== "choose") throw new Error("prove 1");
    expect(danger.options[danger.answer]).toMatch(/^Stop, get clear and tell someone now/);
    expect(danger.why).toMatch(/AI comes after/);
    /* danger never appears as a thing to sort or report */
    expect(block.prove.filter((q) => q.kind !== "choose")).toHaveLength(0);
    expect(card("Photos of the fault").body).toBe("No faces, badges, screens or customer details, unless your company says so.");
    expect(P.scene).toMatch(/through your company's account, and your company allows work instructions and problem reports in it/);
  });

  it("puts HSE's points in plain words, dates on the source labels, and keeps our rule apart", () => {
    expect(HSE_LANGUAGE.href).toBe("https://www.hse.gov.uk/migrantworkers/employer/help-with-language-issues.htm");
    expect(HSE_TRAINING.href).toBe("https://www.hse.gov.uk/migrantworkers/employer/training-and-supervision.htm");
    expect(HSE_LANGUAGE.label).toBe("HSE, help with language issues, updated 13 October 2026");
    expect(HSE_TRAINING.label).toBe("HSE, training and supervision, updated 4 June 2024");
    const hse = M.learn.find((L) => L.kind === "cards" && L.eyebrow.includes("HSE"));
    if (!hse || hse.kind !== "cards") throw new Error("HSE screen");
    expect(hse.lead).toMatch(/HSE, Britain's national regulator for workplace health and safety, writes this guidance for employers/);
    const [a, b, ours] = hse.cards!;
    expect(a.title).toBe("Clear to every worker");
    expect(a.body).toBe("HSE says employers have a duty to give workers information they can understand. Translation software and free online tools are some of the ways it lists.");
    expect(a.sources).toEqual([{ label: HSE_LANGUAGE.label, href: HSE_LANGUAGE.href }]);
    expect(b.title).toBe("Fully understood");
    expect(b.body).toBe("HSE says employers should check that workers fully understand their training, and that they know how to raise a safety concern.");
    expect(b.sources).toEqual([{ label: HSE_TRAINING.label, href: HSE_TRAINING.href }]);
    /* plain words on the cards: no quotes, no dates, no day read */
    for (const c of [a, b]) expect(c.body).not.toMatch(/"|Updated|read \d|20\d\d/);
    expect(ours.tag).toBe("Our rule, not HSE's");
    expect(ours.sources).toBeUndefined();
    expect(ours.body).toMatch(/Never a personal account/);
  });

  it("teaches saying it, and checks a translation the same way as plain words", () => {
    expect(M.promise).toMatch(/speak or type a report/);
    const report = M.learn.find((L) => L.kind === "cards" && L.eyebrow === "Learn · report it");
    if (!report || report.kind !== "cards") throw new Error("report screen");
    expect(report.cards!.map((c) => c.title)).toContain("Say it, then read it");
    expect(card("Say it, then read it").body).toBe("Speak your note if typing is slow. Then read what it wrote: numbers, names and times are easy to mishear.");
    expect(card("Smooth, not the same").body).toBe("Short, easy sentences, or a translation, can still change what the card says. Check every number and every \"do not\".");
    expect(card("Check it against the card").body).toMatch(/in plain words or your language\. Check every number and every "do not"\./);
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
    expect(longest).toBeLessThan(block.prove.length);
    expect(answers.size).toBeGreaterThan(1);
    for (const st of P.steps) {
      if (!st.choose) continue;
      const lens = st.choose.options.map((o) => o.text.length);
      expect(Math.max(...lens) / Math.min(...lens), st.id).toBeLessThan(1.45);
    }
    expect(M.passMark).toBe(4);
  });

  it("builds on the player: Learn, one practice, five Prove items, phone first", () => {
    const screens = buildScreens(M, practisesOf(block), 5, DEFAULT_FIRM);
    expect(screens.filter((s) => s.kind === "practise")).toHaveLength(1);
    expect(screens.filter((s) => s.kind === "prove")).toHaveLength(5);
    const row = LIBRARY.find((m) => m.n === 346)!;
    expect(row.available).toBe(true);
    expect(row.phoneFirst).toBe(true);
    /* HSE regulates in Great Britain: the row says so, and names HSENI */
    expect(row.nations).toBe("HSE regulates health and safety in Great Britain. In Northern Ireland, HSENI does.");
  });

  it("keeps the house rules, its own company, and no library number", () => {
    expect(all.includes(String.fromCharCode(0x2014)), "no em-dash").toBe(false);
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(all).not.toContain(String.fromCharCode(92));
    expect(all).not.toMatch(/your firm|rubric|Core \d of/i);
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b346\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)/i);
    expect(M.sim?.company).toBe("Ossenby Bakery");
    for (const a of all.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []) expect(a).toMatch(/\.example$/);
  });
});
