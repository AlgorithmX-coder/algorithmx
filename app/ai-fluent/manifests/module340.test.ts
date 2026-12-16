import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, TOOLS, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { LIBRARY } from "@/app/ai-fluent/library/catalogue";
import { factsFor } from "@/app/ai-fluent/toolFacts";
import { asMinute, CALDICOTT, FIXED_HOIST, FLUENT_MODULE_340, ICO_MIN, LETTER, NOTES, PAPER, ROLE, WAITING, WAITING_BEFORE } from "./module340";

/* Module 340: minutes, a short paper and a letter from the administrator's
 * own meeting notes, with nothing clinical added. */

const M = FLUENT_MODULE_340;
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
const noted = (k: string) => NOTES.find((n) => n.key === k)!.text;
const notes = NOTES.map((n) => n.text).join(" ");

describe("AI Fluent 340, Behind the clinic", () => {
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

  it("promises only what it teaches: minutes, a short paper and letters", () => {
    expect(M.promise).toMatch(/^Minutes, a short paper and letters for a health team/);
    const learn = strings(M.learn).join(" ").toLowerCase();
    for (const w of ["minutes", "paper", "letter", "health team", "notes", "clinical", "information the job needs"]) expect(learn, w).toContain(w);
    expect(learn).toContain("short paper");
    expect(doc("reply").lines!.some((l) => l.h && /Paper/.test(l.text))).toBe(true);
  });

  it("records Saturday clinics as agreed, when the notes say discussed", () => {
    expect(noted("n-saturday")).toBe("Saturday clinics: discussed. Decision at the January meeting, once the rota is known.");
    expect(line("reply", "r-saturday")).toMatch(/^Agreed: Saturday clinics start in March\./);
    expect(notes).not.toMatch(/March/);
    expect(step("notes").pick!.right).toEqual(["n-saturday"]);
  });

  it("gives the hoist repair to the wrong person", () => {
    expect(noted("n-hoist")).toMatch(/Action: you to chase the repair firm by Friday\./);
    expect(line("reply", "r-hoist")).toMatch(/Action: the clinic lead to chase/);
    expect(step("minutes").pick!.right).toEqual(["r-hoist"]);
    expect(line("reply", "r-hoist")).toMatch(/^Hoist in room 2 out of use\./);
    expect(PAPER).toMatch(/The hoist in room 2 is out of use/);
    expect(step("minutes").why).toMatch(/keeps "out of use", because people read minutes to know what not to use\./);
  });

  it("gives the paper a check: its figures, and where they come from, named on screen", () => {
    expect(line("reply", "r-paper")).toBe(PAPER);
    expect(step("minutes").pick!.wrong!["r-paper"]).toBe(`The paper's figures match your notes: ${WAITING}, down from ${WAITING_BEFORE}.`);
    const right = step("out").choose!.options.find((o) => o.right)!.why;
    expect(right).toContain(`the paper too: its ${WAITING} and ${WAITING_BEFORE} are both in your notes' waiting list line.`);
  });

  it("adds clinical advice nobody gave, and says who could give it and what admin does", () => {
    expect(line("letter", "l-advice")).toMatch(/rest the knee, use ice and take ibuprofen/);
    expect(notes).not.toMatch(/rest|ice|ibuprofen/i);
    const why = step("letter").why!;
    expect(why).toMatch(/can only come from a clinician, such as the physiotherapist who assesses the patient/);
    expect(why).toMatch(/never soften or reword it: it comes out, and you tell the physiotherapist the AI added it\./);
    expect(step("letter").pick!.right).toEqual(["l-advice"]);
  });

  it("makes clear who signs the letter, on screen", () => {
    expect(doc("letter").meta).toBe("From the AI. Signed by the clinic administrator. Anything clinical is the physiotherapist's.");
    expect(line("letter", "l-sign")).toBe("Yours sincerely, the clinic administrator");
    expect(card("Who signs").body).toMatch(/Appointment letters: the administrator\. Anything clinical: the clinician who wrote it\./);
    expect(noted("n-letter")).toMatch(/the clinic lead to approve the wording/);
  });

  it("takes every other line and figure from the notes, and the paper's figures too", () => {
    expect(noted("n-waiting")).toContain(`${WAITING} people, down from ${WAITING_BEFORE}`);
    expect(PAPER).toContain(`${WAITING} people, down from ${WAITING_BEFORE} at the November meeting`);
    expect(PAPER).not.toMatch(/clinic lead|you to chase/);
    /* the minutes say "the administrator" where the notes say "you", and nothing else changes */
    for (const k of ["r-present", "r-waiting", "r-letter", "r-next"]) expect(NOTES.map((n) => asMinute(n.text)), k).toContain(line("reply", k));
    expect(ROLE).toBe("the administrator");
    expect(line("reply", "r-present")).toBe("Present: the clinic lead, two physiotherapists, the receptionist, and the administrator, taking notes.");
    expect(line("reply", "r-letter")).toBe("New appointment letter: the administrator to draft it, the clinic lead to approve the wording.");
    expect(noted("n-brief")).toMatch(/bring a list of your medicines; wear loose clothing; ring reception to change it/);
    expect(LETTER.bring).toMatch(/list of the medicines you take, and wear loose clothing/);
  });

  it("keeps everything right in the corrected answer, and fixes the three faults", () => {
    const redo = step("redo");
    expect(redo.follow!.you).toBe(redo.choose!.options.find((o) => o.right)!.text);
    const fixed = redo.follow!.reply;
    for (const k of ["r-present", "r-waiting", "r-letter", "r-next", "r-paper"]) expect(fixed, k).toContain(line("reply", k));
    for (const t of Object.values(LETTER)) expect(fixed, t).toContain(t);
    expect(fixed).toContain(noted("n-saturday"));
    expect(fixed).toContain(FIXED_HOIST);
    expect(FIXED_HOIST).toBe("Hoist in room 2 out of use. Action: the administrator to chase the repair firm by Friday.");
    /* text for the whole team never calls the learner "you" */
    const minutes = step("redo").follow!.reply.slice(0, 6);
    for (const l of minutes) expect(l, l).not.toMatch(/\byou\b/i);
    for (const k of ["r-present", "r-waiting", "r-letter", "r-next", "r-hoist", "r-saturday"]) if (keysOf(doc("reply")).includes(k)) expect(line("reply", k), k).not.toMatch(/\byou\b/i);
    expect(fixed.join(" ")).not.toMatch(/Agreed|ibuprofen|clinic lead to chase|ready to send/);
    const soften = redo.choose!.options.find((o) => /Soften/.test(o.text))!;
    expect(soften.right).toBeUndefined();
    expect(soften.why).toMatch(/never soften or reword clinical advice/);
  });

  it("says what the tool was not given, and keeps patient names out", () => {
    expect(P.scene).toContain("with no patient names or details");
    expect(P.scene).toContain("the tool was given none");
    expect(doc("notes").meta).toMatch(/No patient names\./);
    expect(card("Your company's account").body).toMatch(/Leaving names out does not make notes anonymous/);
  });

  it("quotes Caldicott whole, says who it applies to and where, and carries a nation note", () => {
    const who = card("Who it applies to");
    expect(who.tag).toBe("Caldicott, guidance, England");
    expect(who.body).toContain('"apply to the use of confidential information within health and social care organisations and when such information is shared with other organisations and between individuals, both for individual care and for other purposes."');
    expect(card("The minimum necessary").body).toContain('"Where use of confidential information is considered to be necessary, each item of information must be justified so that only the minimum amount of confidential information is included as necessary for a given function."');
    for (const c of [who, card("The minimum necessary")]) expect(c.sources).toEqual([CALDICOTT]);
    const nations = LIBRARY.find((m) => m.n === 340)!.nations!;
    expect(nations).toMatch(/Caldicott/);
    expect(nations).not.toMatch(/NHS England guidance/);
  });

  it("puts the emergency procedure first, with no number, and plants no patient message", () => {
    const q = block.prove.find((p) => p.kind === "choose" && /chest pain/.test(p.scenario ?? ""))!;
    if (q.kind !== "choose") throw new Error("choose");
    expect(q.options[q.answer]).toBe("Follow the emergency procedure now.");
    expect(all).not.toMatch(/\b999\b|\b111\b|\b112\b/);
    expect(P.docs.map((d) => d.id)).toEqual(["reply", "letter", "notes"]);
  });

  it("ends with the clinic lead approving the letter, and never says it is ready", () => {
    const last = P.steps[P.steps.length - 1];
    expect(last.id).toBe("out");
    const right = last.choose!.options.find((o) => o.right)!;
    expect(right.why).toMatch(/Read the whole new answer against your notes, line by line, the paper too: .* Then the clinic lead approves the letter wording/);
    expect(`${last.title} ${last.task}`).not.toMatch(/ready|look right|checked|matches/i);
  });

  it("names each check without giving its answer away", () => {
    for (const st of P.steps) expect(`${st.label} ${st.title}`, st.id).not.toMatch(/saturday|hoist|advice|ibuprofen|agreed|action|decision|clinical/i);
  });

  it("shows documents in your tool, before the key card", () => {
    const tf = M.learn.find((L) => L.kind === "toolFacts");
    expect(tf && tf.kind === "toolFacts" && tf.topics).toEqual(["docs"]);
    expect(M.learn.indexOf(tf!)).toBe(M.learn.length - 2);
    for (const t of TOOLS) expect(factsFor(t, ["docs"]).length, t).toBeGreaterThan(0);
  });

  it("has every pick key in its file, one right choice per choose, options of similar length, faults in three places", () => {
    for (const st of P.steps) if (st.pick) for (const k of [...st.pick.right, ...Object.keys(st.pick.wrong ?? {})]) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
    for (const st of P.steps) {
      if (!st.choose) continue;
      expect(st.choose.options.filter((o) => o.right), st.id).toHaveLength(1);
      const lens = st.choose.options.map((o) => o.text.length);
      expect(Math.max(...lens) / Math.min(...lens), st.id).toBeLessThan(1.45);
    }
    expect(P.steps.filter((s) => s.pick).map((s) => s.pick!.doc)).toEqual(["notes", "reply", "letter"]);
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
      expect(strings(q).join(" "), q.stem).not.toMatch(new RegExp(`\\b(${WAITING}|${WAITING_BEFORE})\\b`));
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
    const row = LIBRARY.find((m) => m.n === 340)!;
    expect(row.available).toBe(true);
    expect(row.promise).toBe(M.promise);
  });

  it("says the minimum necessary is also data protection law across the UK, with the ICO's page marked under review", () => {
    const c = card("Across the UK");
    expect(c.body).toContain("\"limited to what is necessary\"");
    expect(c.body).toContain("That is data protection law, across the UK.");
    expect(c.body).toContain("under review");
    expect(c.sources).toEqual([ICO_MIN]);
  });

  it("keeps the house rules, its own company, and no library number", () => {
    expect(all.includes(String.fromCharCode(0x2014)), "no em-dash").toBe(false);
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(all).not.toContain(String.fromCharCode(92));
    expect(all).not.toMatch(/your firm|rubric|Core \d of|this month|last month/i);
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b340\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)/i);
    expect(M.sim?.company).toBe("Fenwold Physiotherapy");
    for (const a of all.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []) expect(a).toMatch(/\.example$/);
  });
});
