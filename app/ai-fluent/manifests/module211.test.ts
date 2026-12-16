import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { photoPlain, photoRuns } from "@/app/corporate-v2/modules/fluent-checkrun/photoText";
import { LIBRARY } from "@/app/ai-fluent/library/catalogue";
import { factsFor } from "@/app/ai-fluent/toolFacts";
import { TOOLS } from "@/app/ai-cleared/engine/types";
import { CODE, COMPANY, FLUENT_MODULE_211, UNIT, WEEK_START, WRONG_UNIT } from "./module211";

/* Module 211: a whiteboard photo typed up and checked before the team
 * acts on it. Three planted faults (a handwritten unit number misread, a
 * job guessed where the board is rubbed out, a key safe code copied from
 * the corner of the photo), each found in its source; the corrected list
 * keeps everything that was right. */

const M = FLUENT_MODULE_211;
const block = M.tracks.general!;
const P = practisesOf(block)[0] as CheckRunPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const all = strings([M.learn, block, M.promise, M.title, M.practiseLine]).join("\n");
const doc = (id: string) => P.docs.find((d) => d.id === id)!;
const text = (id: string, key: string) => doc(id).lines!.find((l) => l.key === key)!.text;
const board = (key: string) => doc("photo").photo!.lines.find((l) => l.key === key)!;
const step = (id: string) => P.steps.find((s) => s.id === id)!;
/* A board line in its parts: "Mon 18   Flat 4 Elm Ct - boiler service -
 * Dan" becomes ["Mon 18", "Flat 4 Elm Ct", "boiler service", "Dan"], with
 * the seven read as 7 and a smear as "". */
const parts = (key: string) => board(key).text.split(/ {3}| - /).map(photoPlain);

describe("AI Fluent 211, Photos, pictures and handwriting", () => {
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

  it("is phone first and 15 minutes, as the catalogue says", () => {
    const row = LIBRARY.find((m) => m.n === 211)!;
    expect(row.phoneFirst).toBe(true);
    expect(M.minutes).toBe(15);
    expect(row.minutes).toBe(15);
    expect(M.promise).toBe(row.promise);
  });

  it("puts every day on the board on the date it says", () => {
    const day = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).replace(",", "");
    expect(day(WEEK_START)).toBe("Monday 18 January");
    const days = ["Mon", "Tue", "Wed", "Thu", "Fri"];
    days.forEach((d, i) => {
      const iso = `2027-01-${18 + i}`;
      const name = day(iso);
      expect(name.slice(0, 3), iso).toBe(d);
      expect(parts(`p-${d.toLowerCase()}`)[0]).toBe(`${d} ${18 + i}`);
      expect(text("reply", `r-${d.toLowerCase()}`).startsWith(`${name.split(" ")[0]} ${18 + i}:`), d).toBe(true);
    });
    expect(doc("photo").meta).toContain("Monday 18 January");
  });

  /* The faulty list against the board, line by line: every difference
   * is one of the planted faults. */
  it("differs from the board only where a fault is planted", () => {
    const PLANTED = new Set(["r-tue", "r-fri", "r-code"]);
    const right = doc("reply").lines!.filter((l) => !l.h && !PLANTED.has(l.key!));
    expect(right.map((l) => l.key)).toEqual(["r-mon", "r-wed", "r-thu"]);
    expect(parts("p-mon")).toEqual(["Mon 18", "Flat 4 Elm Ct", "boiler service", "Dan"]);
    expect(text("reply", "r-mon")).toBe("Monday 18: Flat 4, Elm Court. Boiler service. Dan.");
    expect(parts("p-wed")).toEqual(["Wed 20", "12 Mill Ln", "leak under kitchen sink", "URGENT", "Dan"]);
    expect(text("reply", "r-wed")).toBe("Wednesday 20: 12 Mill Lane. Leak under the kitchen sink, urgent. Dan.");
    expect(parts("p-thu")).toEqual(["Thu 21", "Elm Ct", "gutters", "Aisha + Dan"]);
    expect(text("reply", "r-thu")).toBe("Thursday 21: Elm Court. Clear the gutters. Aisha and Dan.");
    /* Tuesday is right but for the unit number */
    expect(parts("p-tue")).toEqual(["Tue 19", `Unit ${UNIT} Brookside`, "fire door check", "Aisha"]);
    expect(text("reply", "r-tue")).toBe(`Tuesday 19: Unit ${WRONG_UNIT}, Brookside. Fire door check. Aisha.`);
    expect([UNIT, WRONG_UNIT]).toEqual([7, 1]);
    /* Friday is rubbed out, and Kit is the only thing that can be read */
    expect(parts("p-fri")).toEqual(["Fri 22", "", "Kit"]);
    expect(photoRuns(board("p-fri").text).map((r) => r.t)).toEqual(["text", "smear", "text"]);
    expect(text("reply", "r-fri")).toMatch(/^Friday 22: .*Kit\.$/);
    /* the code comes only from the corner of the board */
    expect(board("p-code").text).toContain(CODE);
    expect(board("p-code").corner).toBe(true);
    expect(text("reply", "r-code")).toContain(CODE);
  });

  it("draws the board as a photo, read the same way by a screen reader", () => {
    const ph = doc("photo");
    expect(ph.kind).toBe("photo");
    expect(ph.lines).toBeUndefined();
    expect(ph.photo!.surface).toBe("whiteboard");
    expect(ph.photo!.lines.map((l) => l.key)).toEqual(["p-mon", "p-tue", "p-wed", "p-thu", "p-fri", "p-code"]);
    /* the 7 that passes for a 1 is drawn only on Tuesday */
    for (const l of ph.photo!.lines) expect(l.text.includes("{7}"), l.key).toBe(l.key === "p-tue");
    expect(board("p-tue").label).toBe(`Tuesday 19, Unit ${UNIT}, the top of the ${UNIT} is faint, Brookside, fire door check, Aisha`);
    expect(board("p-fri").label).toBe("Friday 22, a smudged line, then Kit");
    expect(board("p-code").label).toContain(CODE);
    for (const l of ph.photo!.lines) expect(l.label.length, l.key).toBeGreaterThan(10);
    expect(P.device).toBe("phone");
  });

  it("never gives the answer away in the first check", () => {
    const st = step("number");
    const said = [st.title, st.task, st.pick!.hint].join(" ");
    expect(said).not.toMatch(/Tue|Unit|Brookside|\b7\b|\b1\b|seven|one looks/i);
    expect(said).toContain("Zoom in");
  });

  it("asks the learner to find each fault in its source", () => {
    expect(step("number").pick!.right).toEqual(["p-tue"]);
    expect(step("guess").pick!.right).toEqual(["r-fri"]);
    expect(step("frame").pick!.right).toEqual(["p-code"]);
    for (const st of P.steps) if (st.pick) for (const k of st.pick.right) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
  });

  it("keeps everything that was right in the first list, and fixes the three faults", () => {
    const rw = step("fix").follow!.reply;
    for (const k of ["r-mon", "r-wed", "r-thu"]) expect(rw, k).toContain(text("reply", k));
    const joined = rw.join("\n");
    expect(rw).toContain(`Tuesday 19: Unit ${UNIT}, Brookside. Fire door check. Aisha.`);
    expect(joined).not.toContain(`Unit ${WRONG_UNIT},`);
    expect(rw).toContain("Friday 22: Kit. Job to be confirmed with Rob.");
    expect(joined).not.toMatch(/Paint|touch-up/);
    expect(joined).not.toContain(CODE);
    expect(joined).not.toMatch(/key safe/i);
    expect(rw).toHaveLength(doc("reply").lines!.filter((l) => !l.h).length - 1);
  });

  it("has one right answer per choice, and the learner reads the list and sends it", () => {
    for (const st of P.steps) if (st.choose) expect(st.choose.options.filter((o) => o.right), st.id).toHaveLength(1);
    expect(step("fix").follow!.you).toBe(step("fix").choose!.options.find((o) => o.right)!.text);
    expect(step("send").title).toBe("The new list looks right.");
    expect(step("send").choose!.options.find((o) => o.right)!.text).toBe("Read every line against the photo, then send it yourself.");
  });

  it("keeps codes out even of the company account, and photos of homes only if the company says so", () => {
    expect(step("frame").why).toContain("A key safe code is like a password: it never goes into an AI, even in your company's account.");
    expect(all).toContain("Codes never go in, even in your company's account.");
    expect(all).toContain("Photos inside someone's home go in only if your company says so.");
    expect(P.scene).toContain("{{tool}} is on your company's account, and your company allows job lists and addresses in it.");
    const q = block.prove.find((p) => p.kind === "choose" && /personal AI app/.test(p.scenario ?? ""));
    expect(q && q.kind === "choose" && q.options[q.answer]).toBe("No: a personal account, never.");
  });

  it("explains the size of the number in the order question", () => {
    const q = block.prove[0];
    if (q.kind !== "choose") throw new Error("choose");
    expect(18 - 13).toBe(5);
    expect(q.why).toContain("If the note says 13, ordering 18 is 5 chairs too many");
    expect(q.scenario).toContain("The note could say 13 or 18.");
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

  it("shows photo lines for every tool, from the makers' own pages", () => {
    const facts = M.learn.find((L) => L.kind === "toolFacts");
    expect(facts && facts.kind === "toolFacts" && facts.topics).toEqual(["photos"]);
    expect(facts && facts.kind === "toolFacts" && facts.heading).toBe("Photos and handwriting in your tool.");
    for (const t of TOOLS) expect(factsFor(t, ["photos"]).length, t).toBe(2);
    const free = factsFor("chatgpt", ["photos"]).find((f) => /Ask about a photo/.test(f.feature))!;
    expect(free.plan).toContain("Free has 3 uploads a day");
    const copilot = factsFor("copilot", ["photos"]).find((f) => f.feature === "Attach a photo to the chat")!;
    expect(copilot.detail).toMatch(/PNG and JPG/);
  });

  it("says the tool can slip, not that it always does", () => {
    expect(all).toContain("It can also misread a handwritten number, fill in a word it could not read, and copy whatever else was in the frame.");
    expect(all).not.toMatch(/It reads the whole photo|It reads everything|always misreads|it always/i);
  });

  it("builds on the player: Learn, one practice, five Prove items", () => {
    const screens = buildScreens(M, practisesOf(block), 5, DEFAULT_FIRM);
    expect(screens.filter((s) => s.kind === "practise")).toHaveLength(1);
    expect(screens.filter((s) => s.kind === "prove")).toHaveLength(5);
    expect(LIBRARY.find((m) => m.n === 211)!.available).toBe(true);
  });

  it("keeps the house rules, its own company, and no library number", () => {
    expect(all.includes(String.fromCharCode(0x2014)), "no em-dash").toBe(false);
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(all).not.toContain(String.fromCharCode(92));
    expect(all).not.toMatch(/your firm|your boss|rubric|Core \d of/i);
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b211\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)/i);
    expect(M.sim?.company).toBe(COMPANY);
    for (const a of all.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []) expect(a).toMatch(/\.example$/);
  });
});
