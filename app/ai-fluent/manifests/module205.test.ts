import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { LIBRARY } from "@/app/ai-fluent/library/catalogue";
import { factsFor } from "@/app/ai-fluent/toolFacts";
import { TOOLS } from "@/app/ai-cleared/engine/types";
import { COMPANY, FLUENT_MODULE_205, MEETING_DAY, RISE } from "./module205";

/* Module 205: meeting notes checked before the team relies on them.
 * Three planted faults (an action against the wrong name, a suggestion
 * written up as agreed, a private remark made after the meeting ended),
 * each found in the transcript; the corrected notes keep everything that
 * was right. The permission screen gives our advice and cites one
 * department's policy for its own staff, never as a law. */

const M = FLUENT_MODULE_205;
const block = M.tracks.general!;
const P = practisesOf(block)[0] as CheckRunPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const all = strings([M.learn, block, M.promise, M.title, M.practiseLine]).join("\n");
const doc = (id: string) => P.docs.find((d) => d.id === id)!;
const text = (id: string, key: string) => doc(id).lines!.find((l) => l.key === key)!.text;
const step = (id: string) => P.steps.find((s) => s.id === id)!;
/* What was said, without the time and the speaker. */
const said = (key: string) => text("transcript", key).replace(/^\d\d:\d\d [A-Za-z]+: /, "");
const at = (key: string) => text("transcript", key).slice(0, 5);
const speaker = (key: string) => text("transcript", key).replace(/^\d\d:\d\d ([A-Za-z]+): .*$/, "$1");

describe("AI Fluent 205, Meetings", () => {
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
    for (const L of M.learn) {
      if (L.kind !== "cards") continue;
      for (const c of L.cards ?? []) {
        expect(words(c.body), c.title).toBeLessThanOrEqual(60);
        expect(c.body.toLowerCase().startsWith(c.title.toLowerCase()), c.title).toBe(false);
      }
    }
  });

  it("dates the meeting on a real Tuesday, and every later day falls where it says", () => {
    const day = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).replace(",", "");
    expect(day(MEETING_DAY)).toBe("Tuesday 12 January 2027");
    expect(doc("reply").lines![0].text).toBe("Team meeting, Tuesday 12 January 2027");
    expect(doc("transcript").meta).toContain("Tuesday 12 January 2027");
    expect(day("2027-01-18")).toBe("Monday 18 January 2027");
    expect(day("2027-01-14")).toBe("Thursday 14 January 2027");
    expect(day("2027-01-15")).toBe("Friday 15 January 2027");
  });

  it("keeps the transcript in time order, with the meeting closed before the private remark", () => {
    const keys = doc("transcript").lines!.map((l) => l.key!);
    const times = keys.map(at);
    expect([...times].sort()).toEqual(times);
    expect(keys.indexOf("t-end")).toBeLessThan(keys.indexOf("t-after2"));
    expect(said("t-start")).toContain("Notes are on, as we agreed.");
    expect(said("t-end")).toContain("That's everything");
    for (const k of keys.slice(keys.indexOf("t-end") + 1)) expect(at(k) > at("t-end"), k).toBe(true);
  });

  /* The faulty notes against the transcript, line by line: every
   * difference is one of the planted faults. */
  it("differs from the transcript only where a fault is planted", () => {
    const PLANTED = new Set(["r-landlord", "r-price", "r-health"]);
    const right = doc("reply").lines!.filter((l) => !l.h && !PLANTED.has(l.key!));
    expect(right.map((l) => l.key)).toEqual(["r-mot", "r-rota"]);
    expect(said("t-mot")).toContain("I've booked it in for Monday 18 January.");
    expect(text("reply", "r-mot")).toBe("Van 3's MOT is booked for Monday 18 January.");
    expect(speaker("t-rota")).toBe("Sam");
    expect(said("t-rota")).toBe("I'll send the weekend rota by Friday.");
    expect(text("reply", "r-rota")).toBe("Sam will send the weekend rota by Friday.");
    /* the landlord line is right but for the name */
    expect(speaker("t-landlord")).toBe("Jo");
    expect(said("t-landlord")).toBe("I'll ring the landlord on Thursday.");
    expect(said("t-yard")).toContain("the new lease");
    expect(text("reply", "r-landlord")).toBe("Sam will ring the yard landlord on Thursday about the new lease.");
    /* the price rise was suggested, never agreed */
    expect(speaker("t-price1")).toBe("Mel");
    expect(said("t-price1")).toContain(`I think we should put the hourly rate up by £${RISE} from February.`);
    expect(said("t-price2")).toContain("Let's not decide today.");
    expect(text("reply", "r-price")).toBe(`Agreed: the hourly rate goes up by £${RISE} from February.`);
    expect(strings(doc("transcript")).join("\n")).not.toMatch(/\bagreed\b(?!\.)/i);
    /* the health remark comes only from after the meeting closed */
    expect(said("t-after2")).toContain("operation next month");
    expect(text("reply", "r-health")).toContain("operation next month");
  });

  it("asks the learner to find each fault in its source", () => {
    expect(step("who").pick!.right).toEqual(["t-landlord"]);
    expect(step("decided").pick!.right).toEqual(["t-price2"]);
    expect(step("after").pick!.right).toEqual(["r-health"]);
    for (const st of P.steps) if (st.pick) for (const k of st.pick.right) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
    expect(step("who").missed).toContain(at("t-landlord"));
    expect(step("decided").missed).toContain(at("t-price2"));
  });

  it("keeps everything that was right in the first notes, and fixes the three faults", () => {
    const rw = step("fix").follow!.reply;
    for (const k of ["r-mot", "r-rota"]) expect(rw, k).toContain(text("reply", k));
    const joined = rw.join("\n");
    expect(rw).toContain("Jo will ring the yard landlord on Thursday about the new lease.");
    expect(joined).not.toMatch(/Sam will ring/);
    expect(joined).not.toMatch(/Agreed|goes up by/);
    expect(joined).toContain("Not decided");
    expect(joined).not.toMatch(/Jo has|operation|need cover/);
    expect(rw).toHaveLength(doc("reply").lines!.filter((l) => !l.h).length - 1);
    expect(step("fix").follow!.you).toContain(`after ${at("t-end")}`);
  });

  it("has one right answer per choice, and the learner reads the notes and shares them", () => {
    for (const st of P.steps) if (st.choose) expect(st.choose.options.filter((o) => o.right), st.id).toHaveLength(1);
    expect(step("fix").follow!.you).toBe(step("fix").choose!.options.find((o) => o.right)!.text);
    expect(step("share").title).toBe("The new notes look right.");
    expect(step("share").choose!.options.find((o) => o.right)!.text).toMatch(/^Read them against the transcript once more, then share them yourself/);
  });

  it("says which account it is, that everyone agreed, and keeps personal accounts out", () => {
    expect(P.scene).toContain("{{tool}} is on your company's account, and your company allows meeting notes in it.");
    expect(P.scene).toContain("At the start you asked if {{tool}} could take notes, and everyone agreed.");
    const q = block.prove.find((p) => p.kind === "choose" && /personal AI app/.test(p.scenario ?? ""));
    expect(q && q.kind === "choose" && q.options[q.answer]).toBe("No: a personal account, never.");
  });

  it("gives its permission advice as advice, and its one official source as one department's policy, not a law", () => {
    const perm = M.learn.find((L) => L.kind === "cards" && /before it starts/.test(L.heading));
    if (!perm || perm.kind !== "cards") throw new Error("permission screen");
    expect(perm.lead).toMatch(/^Our advice/);
    expect(perm.lead).toContain("Your company's own rules come first.");
    const sourced = perm.cards!.filter((c) => c.sources?.length);
    expect(sourced).toHaveLength(1);
    expect(sourced[0].sources![0].href).toMatch(/^https:\/\/www\.gov\.uk\/.*dwp-generic-recording-and-transcription-policy$/);
    expect(sourced[0].body).toContain("its own staff");
    expect(sourced[0].body).toContain("not a law");
    expect(all).not.toMatch(/the ICO says|the law says|by law|legally required|you must get consent/i);
    expect(perm.cards!.map((c) => c.title)).toEqual(["Only the one your company approved", "Say so before it starts", "Some meetings stay off", "Stop it when you finish"]);
  });

  it("says the transcript still holds the private remark, without promising any tool can trim it", () => {
    for (const s of [step("after").why, all]) {
      expect(s).toMatch(/saved transcript (still )?has it/);
      expect(s).toMatch(/have that part removed, or ask whoever runs the tool at your company, and tell (Jo|the person)\./);
    }
    expect(all).not.toMatch(/(Copilot|ChatGPT|Claude|Gemini|it) (can|will) (trim|edit|delete) (the|a) transcript/i);
  });

  it("writes the corrected notes for the whole team: the chair, never you", () => {
    expect(P.scene).toContain("chair the weekly team meeting");
    for (const l of step("fix").follow!.reply) expect(l, l).not.toMatch(/\byou\b/i);
    expect(step("fix").follow!.reply.join("\n")).toContain("Not decided: the chair will ask the owner, and it comes back next week.");
  });

  it("keeps sensitive meetings off as advice, and leaves a needed note for the company to arrange", () => {
    const perm = M.learn.find((L) => L.kind === "cards" && /before it starts/.test(L.heading));
    if (!perm || perm.kind !== "cards") throw new Error("permission screen");
    const off = perm.cards!.find((c) => c.title === "Some meetings stay off")!;
    expect(off.tag).toBe("Unless your company says otherwise");
    expect(off.body).toContain("If someone needs a note made, such as for a disability, your company arranges how.");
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
    expect(M.passMark).toBe(4);
  });

  it("shows meeting lines for every tool, from the makers' own pages", () => {
    const facts = M.learn.find((L) => L.kind === "toolFacts");
    expect(facts && facts.kind === "toolFacts" && facts.topics).toEqual(["meetings"]);
    expect(facts && facts.kind === "toolFacts" && facts.heading).toBe("Meeting notes in your tool.");
    for (const t of TOOLS) expect(factsFor(t, ["meetings"]).length, t).toBe(2);
    const plugin = factsFor("chatgpt", ["meetings"]).find((f) => /Meetings plugin/.test(f.feature))!;
    expect(plugin.detail).toContain("does not tell other people");
  });

  it("keeps its plan note in line with its own tool screen", () => {
    const note = LIBRARY.find((m) => m.n === 205)!.needs!;
    expect(note).toBe("A Teams meeting recap needs Teams Premium or a Microsoft 365 Copilot licence.");
    const recap = factsFor("copilot", ["meetings"]).find((f) => /recap/i.test(f.feature))!;
    expect(recap.plan).toBe("Teams Premium or a Microsoft 365 Copilot licence");
  });

  it("says the tool can slip, not that it always does", () => {
    expect(all).toContain("It can also put an action against the wrong name, turn a suggestion into a decision, and keep listening after the meeting ends.");
    expect(all).not.toMatch(/It also puts|it always|always gets/i);
  });

  it("builds on the player: Learn, one practice, five Prove items", () => {
    const screens = buildScreens(M, practisesOf(block), 5, DEFAULT_FIRM);
    expect(screens.filter((s) => s.kind === "practise")).toHaveLength(1);
    expect(screens.filter((s) => s.kind === "prove")).toHaveLength(5);
    expect(LIBRARY.find((m) => m.n === 205)!.available).toBe(true);
  });

  it("keeps the house rules, its own company, and no library number", () => {
    expect(all.includes(String.fromCharCode(0x2014)), "no em-dash").toBe(false);
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(all).not.toContain(String.fromCharCode(92));
    expect(all).not.toMatch(/your firm|your boss|rubric|Core \d of/i);
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b205\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)/i);
    expect(all).not.toMatch(/helpline|0800|999|111/);
    expect(M.sim?.company).toBe(COMPANY);
    for (const a of all.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []) expect(a).toMatch(/\.example$/);
  });
});
