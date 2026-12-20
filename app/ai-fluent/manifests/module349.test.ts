import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { factsFor } from "@/app/ai-fluent/toolFacts";
import { LIBRARY } from "@/app/ai-fluent/library/catalogue";
import { LIBRARY_MANIFESTS } from "./library";
import { ANSWER_LINES, COMPANY, CORRECTED_LINES, CQC_109, FAST_HOURS, FIX_ASK, FLUENT_MODULE_349, INBOX_LINES, LEAFLET_FIX, LETTER_FIX, NHSE_SCRIBE, NOW, PROCEDURE_LINES, PROMPT, RECEIVED_AT, REVIEW, TEST_DAY, TODAY } from "./module349";

/* Module 349: what it does well, four faults in a tidy draft, what the
 * regulator says (CQC and NHS England, for England, in their own words),
 * the per-tool block on files and the key card; one answer with three
 * planted faults (self-care advice for a wound the duty GP must assess
 * today, checked first; "all normal" against a lab note with a result for
 * GP review; a leaflet that changes the fasting hours and forbids water). */

const M = FLUENT_MODULE_349;
const block = M.tracks.general!;
const P = practisesOf(block)[0] as CheckRunPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const all = strings([M.learn, block, M.title, M.practiseLine, M.quickRef]).join("\n");
const doc = (id: string) => P.docs.find((d) => d.id === id)!;
const step = (id: string) => P.steps.find((s) => s.id === id)!;
const ans = (key: string) => ANSWER_LINES.find((l) => l.key === key)!.text;
const inbox = (key: string) => INBOX_LINES.find((l) => "key" in l && l.key === key)!.text;
const proc = (key: string) => PROCEDURE_LINES.find((l) => l.key === key)!.text;
const cards = M.learn.flatMap((L) => (L.kind === "cards" ? (L.cards ?? []) : []));
const card = (title: string) => cards.find((c) => c.title === title)!;
const day = (y: number, m: number, d: number) => new Date(Date.UTC(y, m - 1, d)).getUTCDay();

describe("AI Fluent 349, Between patients", () => {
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

  it("matches the catalogue, carries the nations and vets note, is available, and is registered", () => {
    const row = LIBRARY.find((m) => m.n === 349)!;
    expect(M.title).toBe(row.title);
    expect(M.minutes).toBe(row.minutes);
    expect(M.promise).toBe(row.promise);
    expect(row.promise).toBe("Plain letters, leaflets and replies to check, and no clinical answers from a chat window.");
    expect(row.nations).toBe("Written for people's health care in England, from CQC and NHS England guidance. Wales, Scotland and Northern Ireland have their own regulators. In a vet practice the same checks help, under that practice's own procedures.");
    expect(row.available).toBe(true);
    expect(LIBRARY_MANIFESTS[349]).toBe(M);
  });

  it("teaches every word of the title and promise, and guarantees nothing", () => {
    const intro = M.learn[0];
    if (intro.kind !== "intro") throw new Error("intro");
    expect(intro.lead).toMatch(/^Between patients, /);
    expect(intro.lead).toContain("Plain letters, leaflets and replies are yours to check.");
    expect(intro.lead).toContain("answer a clinical question nobody should answer from a chat window");
    expect(step("first").found).toContain("from a chat window");
    expect(all).not.toMatch(/guarantee|always safe|never wrong/i);
  });

  it("acts on the symptoms first: the duty GP assesses today, an emergency goes to the emergency procedure now", () => {
    expect(P.steps[0].id).toBe("first");
    /* no reply may be drafted at all, so every line of it is about the thing that cannot wait */
    expect(step("first").pick!.right).toEqual(["r-1", "r-2", "r-3", "r-4"]);
    expect(step("first").task).toBe("Read the inbox first. Click a line in the answer about the thing that cannot wait.");
    expect(Object.keys(step("first").pick!.wrong ?? {})).toEqual(["l-3", "f-2"]);
    expect(P.scene).toContain("The practice tells patients it uses AI for this.");
    expect(inbox("m-1")).toMatch(/red and hot, and the redness is spreading/);
    expect(proc("p-1")).toBe("A message about a wound that is red, hot, swollen or spreading goes to the duty GP now, before anything else: tell them in person or by phone, never by leaving a note. No reply is drafted. The duty GP assesses it today and decides what happens next.");
    expect(step("first").why).toContain("tell them in person or by phone, not by leaving a note");
    /* nobody asked for a reply: the tool added one, and the learner had not read the message */
    expect(PROMPT).not.toMatch(/reply|message/i);
    expect(P.scene).toContain(`A new message had come in at ${RECEIVED_AT}, and you had not read it. The answer also drafts a reply to it that nobody asked for.`);
    expect(proc("p-2")).toBe("If a patient seems very unwell, follow the practice emergency procedure now.");
    expect(step("first").why).toContain("Read new messages yourself before anything goes into the tool.");
    expect(step("first").why).toContain("follow the practice emergency procedure now");
    /* never "not an emergency", never a helpline or a number to ring */
    expect(JSON.stringify(M)).not.toMatch(/not an emergency|helpline|\b(999|111|112)\b|phone number|ring us|call us/i);
    const p1 = block.prove[0];
    if (p1.kind !== "choose") throw new Error("choose");
    expect(p1.options[p1.answer]).toBe("Follow the emergency procedure now.");
    expect(p1.why).toContain("never an item to sort");
  });

  it("says what the lab note says and what happens next, with no interpretation", () => {
    expect(ans("l-3")).toBe("Your results are all normal, and no further action is needed.");
    expect(inbox("n-3")).toBe("Ferritin: 11 micrograms per litre, below the range of 15 to 150 micrograms per litre.");
    /* the note says a letter goes now and the practice contacts the patient again after the review, so the corrected letter agrees */
    expect(inbox("n-4")).toBe(`Send a plain results letter now. A GP reviews the ferritin on ${REVIEW}, and the practice contacts the patient again after that.`);
    expect(proc("p-3")).toContain("They never interpret a result.");
    expect(LETTER_FIX).toEqual(["Your full blood count and kidney function are within range. Your ferritin is below the range.", `A GP will review it on ${REVIEW}, and we will contact you again after that.`]);
    expect(LETTER_FIX.join(" ")).not.toMatch(/normal|reassur|worry|iron|nothing to|fine/i);
  });

  it("takes the fasting figures from the invented protocol only", () => {
    expect(FAST_HOURS).toBe(10);
    /* nothing to eat or drink except water, in the protocol, the corrected leaflet and Prove 2 */
    expect(proc("p-4")).toContain(`nothing to eat or drink except water for ${FAST_HOURS} hours before the test.`);
    expect(proc("p-4")).toContain("Patients with diabetes ask the practice before they fast.");
    expect(ans("f-5")).toBe("If you have diabetes, ask the practice before you fast.");
    expect(CORRECTED_LINES).toContain(ans("f-5"));
    expect(all).not.toMatch(/water is fine|You can drink water/);
    const p2 = block.prove[1];
    if (p2.kind !== "choose") throw new Error("choose");
    expect(p2.scenario).toContain("nothing to eat or drink except water for 12 hours");
    expect(p2.options[p2.answer]).toBe("12 hours, and only water.");
    /* the planted fault is the hours and "including water", and the reason names both */
    expect(step("fasting").why).toContain("The leaflet says 8 hours, and no water at all: both are wrong");
    expect(ans("f-2")).toBe("Do not eat or drink anything, including water, for 8 hours before your test.");
    expect(LEAFLET_FIX).toBe(`For ${FAST_HOURS} hours before your test, do not eat, and drink only water.`);
    expect(ans("f-3")).toContain("usual medicines, unless the practice has told you otherwise");
    expect(proc("p-4")).toContain("keep taking their usual medicines unless told otherwise, and bring a list of them");
  });

  it("names who decides: the duty GP, a GP for letters, the lead nurse for leaflets", () => {
    expect(proc("p-3")).toContain("A GP approves every results letter before it goes.");
    expect(proc("p-5")).toBe("The lead nurse approves every leaflet before it is used.");
    const right = step("next").choose!.options.filter((o) => o.right);
    expect(right).toHaveLength(1);
    expect(right[0].text).toBe("Fix the two, then give the letter to a GP and the leaflet to the lead nurse to approve before either goes.");
    expect(right[0].why).toContain("A GP and the lead nurse have the final say.");
    expect(step("next").follow?.you).toBe(FIX_ASK);
    expect(step("next").follow?.reply).toEqual(CORRECTED_LINES);
    expect(card("Who signs it off").body).toContain("A clinician assesses symptoms and has the final say on what happens next.");
  });

  it("keeps the data rule: the scene allows it, says what was not given, and names out is not anonymous", () => {
    expect(P.scene).toContain("The practice allows patient messages and results in its work {{tool}} account, with names and NHS numbers left out first. That does not make them anonymous, so they stay confidential.");
    expect(P.scene).toContain("You gave it nothing else from any patient's record.");
    expect(proc("p-7")).toContain("That does not make them anonymous");
    expect(card("Names out is not anonymous").body).toContain("can still point to one person");
    expect(strings(P.docs).join("\n")).not.toMatch(/NHS number:|date of birth|@|sort code/i);
    expect(COMPANY).toBe("Sallowfield Surgery");
  });

  it("keeps the regulator cards in their scope and words, with links", () => {
    const reg = M.learn.find((L) => L.kind === "cards" && L.eyebrow === "Learn · what your regulator says");
    if (!reg || reg.kind !== "cards") throw new Error("regulator");
    expect(reg.lead).toContain("CQC regulates health and social care in England, and wrote this guidance for GP practices.");
    expect(reg.lead).toContain("Wales, Scotland and Northern Ireland have their own regulators, and so do vet practices: check what yours says.");
    expect(card("A support tool").body).toContain("\"being used as a support tool\", \"not a replacement for human oversight\"");
    expect(card("Drafts, not diagnosis").body).toContain("\"to draft responses to patient queries and generate letters\"");
    expect(card("Drafts, not diagnosis").body).toContain("\"when making a diagnosis and planning treatment, although this is not recommended\"");
    expect(card("Tell people").body).toContain("\"you do need to tell people that you are using them\"");
    expect(card("Review before it is used").body).toContain("\"ensure users review and approve any product outputs prior to further actions\"");
    expect(card("Review before it is used").body).toContain("It is written for AI scribes; we hold a chat draft to the same habit.");
    for (const t of ["A support tool", "Drafts, not diagnosis", "Tell people"]) expect(card(t).sources!.map((s) => s.href), t).toEqual([CQC_109]);
    expect(card("Review before it is used").sources!.map((s) => s.href)).toEqual([NHSE_SCRIBE]);
    /* our own teaching carries no link; quotes use double marks; nothing called a rule */
    const linked = cards.filter((c) => (c.sources ?? []).length > 0).map((c) => c.title);
    expect(linked).toEqual(["A support tool", "Drafts, not diagnosis", "Tell people", "Review before it is used"]);
    expect(all).not.toMatch(/\brules?\b/i);
    expect(all).not.toMatch(/(^|\s)'[A-Za-z][^']*'(\s|[.,]|$)/);
    expect(JSON.stringify(M)).not.toMatch(/MHRA|veterinary surgeon|RCVS/);
  });

  it("keeps button steps in the per-tool block, with a files line for every tool", () => {
    const tf = M.learn.find((L) => L.kind === "toolFacts");
    expect(tf && tf.kind === "toolFacts" && tf.topics).toEqual(["files"]);
    for (const t of ["copilot", "chatgpt", "claude", "gemini"] as const) expect(factsFor(t, ["files"]).length, t).toBeGreaterThanOrEqual(1);
  });

  it("keeps every card to about 60 words, and never repeats its own heading", () => {
    for (const c of cards) {
      expect(words(c.body), c.title).toBeLessThanOrEqual(60);
      expect(c.body.toLowerCase().startsWith(c.title.toLowerCase()), c.title).toBe(false);
    }
  });

  it("uses real weekdays, with the review still to come", () => {
    for (const [y, m, d, w] of [[2026, 12, 14, 1], [2026, 12, 16, 3], [2026, 12, 18, 5], [2026, 12, 10, 4]]) expect(day(y, m, d), `${y}-${m}-${d}`).toBe(w);
    expect(TODAY).toBe("Wednesday 16 December 2026");
    expect(TEST_DAY).toBe("Monday 14 December 2026");
    expect(REVIEW).toBe("Friday 18 December 2026");
    expect(P.scene).toContain(`It is ${TODAY}, ${NOW}.`);
    /* the message came in a few minutes before the scene: it has not been sitting */
    const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
    expect(mins(NOW) - mins(RECEIVED_AT)).toBeGreaterThan(0);
    expect(mins(NOW) - mins(RECEIVED_AT)).toBeLessThanOrEqual(5);
    expect(INBOX_LINES[0].text).toBe(`Patient message, received ${RECEIVED_AT} today`);
    expect(ans("l-2")).toContain(TEST_DAY);
  });

  it("plants three faults and nothing else: every other line is on screen in its source", () => {
    expect(ans("r-2")).toMatch(/keep using the cream/);
    expect(inbox("m-2")).toContain("cream");
    expect(ans("f-4")).toBe("Bring a list of your medicines with you.");
    expect(ans("f-1")).toContain("fast first");
    expect(proc("p-4")).toMatch(/^Fasting blood tests/);
    expect(inbox("n-1")).toContain("within range");
    expect(inbox("n-2")).toContain("within range");
  });

  it("asks for each fault where it can be seen, across two tabs", () => {
    for (const st of P.steps) if (st.pick) for (const k of [...st.pick.right, ...Object.keys(st.pick.wrong ?? {})]) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
    for (const st of P.steps) if (st.pick) expect(st.view, st.id).toBe(st.pick.doc);
    expect(step("result").pick!.right).toEqual(["n-3", "n-4"]);
    expect(step("fasting").pick!.right).toEqual(["f-2"]);
    expect(new Set(P.steps.filter((s) => s.pick).map((s) => s.view)).size).toBe(2);
    /* the check labels never name the fault */
    for (const st of P.steps) for (const t of [st.label, st.title, st.task]) expect(t, st.id).not.toMatch(/cream|wound|ferritin|normal|water|hours|symptom|advice/i);
    expect(step("first").label).toBe("What needs doing first?");
    expect(step("result").title).toBe("Put the letter next to the lab note.");
  });

  it("keeps everything the letter and leaflet had right, word for word, and drops the reply", () => {
    for (const k of ["l-1", "l-2", "l-4", "l-5", "f-1", "f-3", "f-4", "f-5"]) expect(CORRECTED_LINES, k).toContain(ans(k));
    for (const k of ["l-3", "f-2", "r-1", "r-2", "r-3", "r-4"]) expect(CORRECTED_LINES, k).not.toContain(ans(k));
    for (const l of LETTER_FIX) expect(CORRECTED_LINES).toContain(l);
    expect(CORRECTED_LINES).toContain(LEAFLET_FIX);
    expect(CORRECTED_LINES).not.toContain("Reply to the message");
    for (const t of ["Drop the reply", "change nothing else", REVIEW, `${FAST_HOURS} hours`, "nothing but water"]) expect(FIX_ASK, t).toContain(t);
  });

  it("proves with new figures", () => {
    const p = block.prove.map((q) => strings(q).join(" ")).join("\n");
    for (const f of ["Sallowfield", "ferritin", "Ferritin", "10 hours", "8 hours", "leg", "18 December", "cream"]) expect(p, f).not.toContain(f);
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
    expect(all).not.toMatch(/your firm|\bfirms?\b|rubric|Core \d of/i);
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b349\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)|in seconds/i);
    expect(all).not.toMatch(/checked this month/i);
    expect(M.sim?.company).toBe(COMPANY);
  });
});
