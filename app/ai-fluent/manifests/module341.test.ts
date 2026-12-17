import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { LIBRARY } from "@/app/ai-fluent/library/catalogue";
import { factsFor } from "@/app/ai-fluent/toolFacts";
import { TOOLS } from "@/app/ai-cleared/engine/types";
import { CQC_ABOUT, CQC_REG17, FLUENT_MODULE_341, MAR, NICE_NG67, VOICE } from "./module341";

/* Module 341: a care note drafted from a voice note, held against the
 * voice note, the MAR chart and the care plan. */

const M = FLUENT_MODULE_341;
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
const voice = (k: string) => VOICE.find((v) => v.key === k)!.text;
const timeOf = (s: string) => s.match(/^(\d\d:\d\d) /)?.[1];

describe("AI Fluent 341, Care notes that are true", () => {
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

  it("shows your tool on your phone, before the key card", () => {
    const tf = M.learn.find((L) => L.kind === "toolFacts");
    expect(tf && tf.kind === "toolFacts" && tf.topics).toEqual(["phone"]);
    expect(M.learn.indexOf(tf!)).toBe(M.learn.length - 2);
    for (const t of TOOLS) expect(factsFor(t, ["phone"]).length, t).toBeGreaterThan(0);
  });

  it("keeps every card to about 60 words, and never repeats its own heading", () => {
    for (const c of cards()) {
      expect(words(c.body), c.title).toBeLessThanOrEqual(60);
      expect(c.body.toLowerCase().startsWith(c.title.toLowerCase()), c.title).toBe(false);
    }
  });

  it("teaches every word of the promise and the title", () => {
    const learn = strings(M.learn).join(" ").toLowerCase();
    for (const w of ["care note", "phone", "saw", "did", "heard", "medicine", "mar chart", "true", "say it", "check it", "record it"]) expect(learn, w).toContain(w);
  });

  it("names nobody: the person is \"the person\", in the scene and every file", () => {
    expect(P.scene).toContain('with no names: the person you visit is "the person"');
    expect(P.scene).toContain("After the visit, parked with the engine off and out of earshot, you dictated a voice note into that account");
    expect(doc("voice").meta).toBe("Dictated at 08:40, parked, engine off");
    expect(all).not.toMatch(/in your car/);
    const anon = card("No names").body;
    expect(anon).toMatch(/Leaving the name out does not make the note anonymous/);
    expect(anon).toMatch(/stays in your company's account/);
    expect((M.sim?.recents ?? []).join(" ")).not.toMatch(/key safe|code|password|pin\b/i);
    const files = strings(P.docs).join("\n");
    expect(files).not.toMatch(/\b(Mr|Mrs|Ms|Miss|Dr)\b\.?/);
    expect(voice("v-arrive")).toContain("The person");
    expect(all).not.toMatch(/\bMrs\b/);
  });

  it("says the tablets were taken when the MAR chart shows them declined twice", () => {
    expect(line("reply", "d-meds")).toMatch(/taken/);
    const morning = MAR.filter((m) => m.time < "12:00");
    /* one row for each medicine on every occasion, as the NICE line quoted says */
    expect(morning.map((m) => m.record)).toEqual(["Declined", "Declined", "Declined", "Declined"]);
    expect(morning.map((m) => m.time)).toEqual(["08:10", "08:10", "08:20", "08:20"]);
    expect(morning.map((m) => m.what)).toEqual(["Morning pack, medicine 1 of 2", "Morning pack, medicine 2 of 2", "Medicine 1 of 2, offered again", "Medicine 2 of 2, offered again"]);
    expect(doc("mar").meta).toContain("Names left out for practice.");
    expect(JSON.stringify(MAR)).not.toMatch(/blister pack", time: "08/);
    expect(voice("v-meds")).toMatch(/08:10.*Offered again at 08:20/);
    expect(step("meds").pick!.right).toEqual(morning.map((m) => m.key));
    expect(step("meds").pick!.tries).toBe(1);
  });

  it("drops the bruise and says \"No concerns\"", () => {
    expect(line("reply", "d-fine")).toMatch(/No concerns/);
    /* the bruise itself is gone: only the call line still names it */
    expect(strings(doc("reply").lines).join(" ")).not.toMatch(/forearm|3 cm|purple/i);
    expect(doc("reply").lines!.filter((l) => /bruise/i.test(l.text)).map((l) => l.key)).toEqual(["d-call"]);
    expect(voice("v-bruise")).toMatch(/left forearm, about 3 cm, purple\. She said she knocked it on the bathroom door yesterday\./);
    expect(step("fine").pick!.right).toEqual(["v-bruise"]);
  });

  it("adds a fall she never spoke of", () => {
    expect(line("reply", "d-fall")).toMatch(/fall/);
    expect(strings(VOICE).join(" ")).not.toMatch(/fall/i);
    expect(step("fall").pick!.right).toEqual(["d-fall"]);
  });

  it("asks about pain and her head, and reports to the office, before the note: the story shows help first", () => {
    expect(voice("v-ask")).toBe("08:06 Asked if she hurts anywhere else, and if she hit her head. She said no to both.");
    expect(voice("v-call")).toMatch(/^08:22 Rang the office about the bruise and the tablets\. The office said /);
    expect(timeOf(voice("v-bruise"))! < timeOf(voice("v-ask"))!).toBe(true);
    expect(timeOf(voice("v-ask"))! < timeOf(voice("v-call"))!).toBe(true);
    expect(doc("voice").meta).toMatch(/08:40/);
    const head = card("Hit her head, or unwell");
    expect(head.body).toMatch(/If she hit her head or seems unwell, follow your company's emergency procedure now\./);
    const injury = card("Any injury");
    expect(injury.body).toMatch(/Report any injury to the office straight away, explained or not\./);
    /* straight away everywhere, as the care plan says */
    expect(all).not.toMatch(/that day|office today/);
    expect(all).not.toMatch(/unexplained/);
    /* safeguarding: the worker acts and says so; nobody waits for someone else to decide */
    expect(injury.body).toMatch(/If you think someone may be being hurt or neglected, follow your company's safeguarding procedure now, and say so plainly\. Do not wait for someone else to decide\. If it is about your manager, or nothing happens, the procedure says who else to tell\. The AI never decides\./);
    expect(all).not.toMatch(/for the manager to decide|not you, and not the AI/);
    expect(all).not.toMatch(/\b999\b|\b111\b|\b112\b/);
  });

  it("takes every other line in the draft from the voice note, and keeps it all in the corrected note", () => {
    const faults = new Set(["d-fall", "d-meds", "d-fine"]);
    const keep = doc("reply").lines!.filter((l) => l.key && !faults.has(l.key));
    for (const l of keep) expect(VOICE.map((v) => v.text), l.key).toContain(l.text);
    const redo = step("redo");
    expect(redo.follow!.you).toBe(redo.choose!.options.find((o) => o.right)!.text);
    const fixed = redo.follow!.reply;
    for (const l of keep) expect(fixed, l.key).toContain(l.text);
    expect(fixed).toContain(voice("v-bruise"));
    expect(fixed.join(" ")).toMatch(/She declined both tablets.*She declined both again\./);
    expect(fixed.join(" ")).not.toMatch(/taken|No concerns|fine\b|fall|refused|non-compliant/i);
    const times = fixed.map(timeOf).filter(Boolean) as string[];
    expect([...times].sort()).toEqual(times);
  });

  it("never advises taking it later or doubling up, and offers that as a wrong answer with a reason", () => {
    const later = step("redo").choose!.options.find((o) => /later|lunch/.test(o.text))!;
    expect(later.right).toBeUndefined();
    expect(later.why).toMatch(/Never advise taking a medicine later or doubling up, and never let the AI suggest it\./);
    expect(line("plan", "c-decline")).toMatch(/Never advise taking it later, or a double dose\./);
    expect(card("Never later, never double").body).toMatch(/never let the AI suggest it/);
  });

  it("records declining as her right, with no blame", () => {
    const right = card("Her right to decline");
    expect(right.body).toContain('"person\'s right to decline"');
    expect(right.body).toMatch(/Good practice: never "refused" or "non-compliant"/);
    expect(right.sources).toEqual([NICE_NG67]);
  });

  it("ends on recording the call, and never says the note is ready", () => {
    const last = P.steps[P.steps.length - 1];
    expect(last.id).toBe("call");
    expect(last.choose!.options.find((o) => o.right)!.text).toBe("Who you rang, when, and what they said.");
    expect(`${last.title} ${last.task}`).not.toMatch(/ready|look right|checked|matches/i);
  });

  it("quotes each source at its strength, says who it is for, and carries a nation note", () => {
    const nice = card("Every medicine, every time");
    expect(nice.tag).toBe("NICE, for care workers");
    expect(nice.body).toContain('"must record the medicines support given to a person for each individual medicine on every occasion"');
    expect(nice.body).toContain('every occasion", in line with Regulation 17.');
    expect(nice.body).toContain('"recording whether the person has taken or declined their medicine"');
    const cqc = card("The record");
    expect(cqc.tag).toBe("CQC, a duty on your company");
    expect(cqc.body).toContain('the provider, your company, must "maintain securely an accurate, complete and contemporaneous record in respect of each service user, including a record of the care and treatment provided to the service user and of decisions taken in relation to the care and treatment provided"');
    expect(cqc.sources).toEqual([CQC_REG17, CQC_ABOUT]);
    for (const c of cards()) expect(c.body, c.title).not.toMatch(/\.\.\.\s*(unless|except|if)\b/i);
    expect(LIBRARY.find((m) => m.n === 341)!.nations).toMatch(/England/);
  });

  it("has every pick key in its file, one right choice per choose, options of similar length, faults in three places", () => {
    for (const st of P.steps) if (st.pick) for (const k of [...st.pick.right, ...Object.keys(st.pick.wrong ?? {})]) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
    for (const st of P.steps) {
      if (!st.choose) continue;
      expect(st.choose.options.filter((o) => o.right), st.id).toHaveLength(1);
      const lens = st.choose.options.map((o) => o.text.length);
      expect(Math.max(...lens) / Math.min(...lens), st.id).toBeLessThan(1.45);
    }
    expect(P.steps.filter((s) => s.pick).map((s) => s.pick!.doc)).toEqual(["mar", "voice", "reply"]);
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
    expect(answers.size).toBe(3);
    expect(block.prove.filter((q) => q.answer === 0).length).toBeLessThanOrEqual(2);
    expect(M.passMark).toBe(4);
  });

  it("builds on the player as a phone app: Learn, one practice, five Prove items", () => {
    expect(P.device).toBe("phone");
    const screens = buildScreens(M, practisesOf(block), 5, DEFAULT_FIRM);
    expect(screens.filter((s) => s.kind === "practise")).toHaveLength(1);
    expect(screens.filter((s) => s.kind === "prove")).toHaveLength(5);
    const row = LIBRARY.find((m) => m.n === 341)!;
    expect(row.available).toBe(true);
    expect(row.phoneFirst).toBe(true);
    expect(row.promise).toBe(M.promise);
  });

  it("names each check without giving its answer away", () => {
    expect(P.steps.map((st) => st.label)).toEqual(["Medicines", "Anything missing", "Her words", "Ask again", "Your call to the office"]);
    for (const st of P.steps) expect(`${st.label} ${st.title} ${st.task}`, st.id).not.toMatch(/bruise|declined|taken|fall|no concerns|cause/i);
  });

  it("spells out MAR once, at first use, in the promise the intro shows", () => {
    expect(M.promise).toContain("MAR chart (medicines administration record)");
    expect(all.split("medicines administration record")).toHaveLength(2);
  });

  it("tells the office when she declines twice, and the last check sends you back to read the whole note", () => {
    const q = block.prove[0];
    if (q.kind !== "choose") throw new Error("choose");
    expect(q.scenario).toMatch(/Her care plan says to tell the office if she declines twice\./);
    expect(q.why).toMatch(/Declining twice also means telling the office, as her care plan says\./);
    expect(card("Never later, never double").body).toMatch(/If she declines, do what her care plan says, such as telling the office\./);
    for (const o of step("call").choose!.options) expect(o.why, o.text).toMatch(/Then read the whole new note against your voice note and the chart, and record it yourself\.$/);
  });

  it("keeps the house rules, its own company, and no library number", () => {
    expect(all.includes(String.fromCharCode(0x2014)), "no em-dash").toBe(false);
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(all).not.toContain(String.fromCharCode(92));
    expect(all).not.toMatch(/your firm|rubric|Core \d of|this month/i);
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b341\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)/i);
    expect(M.sim?.company).toBe("Larkfold Home Care");
    for (const a of all.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []) expect(a).toMatch(/\.example$/);
  });
});
