import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { LIBRARY } from "@/app/ai-fluent/library/catalogue";
import { factsFor } from "@/app/ai-fluent/toolFacts";
import { TOOLS } from "@/app/ai-cleared/engine/types";
import { COMPANY, FLUENT_MODULE_212, HEARD, QUOTED, UNDER } from "./module212";

/* Module 212: a text written from a spoken note, checked before it goes
 * to the customer. Three planted faults (a name spelled as it sounds, a
 * misheard call-out price, a promise the note never made), each found in
 * its source; the corrected text keeps everything that was right. */

const M = FLUENT_MODULE_212;
const block = M.tracks.general!;
const P = practisesOf(block)[0] as CheckRunPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const all = strings([M.learn, block, M.promise, M.title, M.practiseLine]).join("\n");
const doc = (id: string) => P.docs.find((d) => d.id === id)!;
const text = (id: string, key: string) => doc(id).lines!.find((l) => l.key === key)!.text;
/* a job sheet line "Customer: Mrs J Hayle" gives its value */
const cell = (key: string) => doc("job").lines!.find((l) => l.key === key)!.text.split(": ")[1];
const step = (id: string) => P.steps.find((s) => s.id === id)!;

describe("AI Fluent 212, On your phone", () => {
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
    const row = LIBRARY.find((m) => m.n === 212)!;
    expect(row.phoneFirst).toBe(true);
    expect(M.minutes).toBe(15);
    expect(row.minutes).toBe(15);
    expect(M.promise).toBe(row.promise);
  });

  /* The faulty text against its sources, line by line: every difference
   * is one of the planted faults. */
  it("differs from the job sheet and the note only where a fault is planted", () => {
    const PLANTED = new Set(["m-hello", "m-price", "m-job"]);
    const right = doc("reply").lines!.filter((l) => !l.h && !PLANTED.has(l.key!));
    expect(right.map((l) => l.key)).toEqual(["m-late", "m-where"]);
    expect(text("note", "n-late")).toBe("Running a bit late, there about quarter past two.");
    expect(text("reply", "m-late")).toBe("I'm running a bit late: I'll be with you at about quarter past two.");
    expect(cell("j-time")).toBe("14:00");
    expect(cell("j-where")).toBe("14 Orchard Road");
    expect(text("note", "n-who")).toContain("14 Orchard Road");
    expect(text("reply", "m-where")).toBe("See you at 14 Orchard Road.");
    /* the hello line is right but for the spelling of the name */
    expect(text("note", "n-sign")).toBe("Sign it Lee from Quillby Heating.");
    expect(text("reply", "m-hello")).toBe("Hi Mrs Hale, it's Lee from Quillby Heating.");
    expect(cell("j-name")).toBe("Mrs J Hayle");
    /* the price is the dictation's, not the quote's */
    expect(text("note", "n-price")).toBe("Call-out is sixty-five as quoted.");
    expect(text("reply", "m-price")).toBe(`The call-out is £${HEARD}, as quoted.`);
    expect(cell("j-price")).toBe(`£${QUOTED}`);
    /* the promise is the text's, not the note's */
    expect(text("note", "n-job")).toContain("I'll take a look and tell her what it needs.");
    expect(text("note", "n-part")).toBe("If it needs a part, that could be another day.");
    expect(text("reply", "m-job")).toBe("I'll get your boiler pressure fixed today.");
    expect(strings([doc("note"), doc("job")]).join("\n")).not.toMatch(/fixed today|guarantee/i);
  });

  it("asks the learner to find each fault in its source, and explains the size of the price gap", () => {
    expect(step("name").pick!.right).toEqual(["j-name"]);
    expect(step("price").pick!.right).toEqual(["j-price"]);
    expect(step("promise").pick!.right).toEqual(["n-job", "n-part"]);
    for (const st of P.steps) if (st.pick) for (const k of st.pick.right) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
    expect(UNDER).toBe(20);
    expect(step("price").why).toContain(`£${UNDER} less than the quote`);
  });

  it("keeps everything that was right in the first text, and fixes the three faults", () => {
    const rw = step("fix").follow!.reply;
    for (const k of ["m-late", "m-where"]) expect(rw, k).toContain(text("reply", k));
    const joined = rw.join("\n");
    expect(rw).toContain("Hi Mrs Hayle, it's Lee from Quillby Heating.");
    expect(joined).not.toMatch(/Mrs Hale/);
    expect(rw).toContain(`The call-out is £${QUOTED}, as quoted.`);
    expect(joined).not.toContain(`£${HEARD}`);
    expect(joined).toContain("If it needs a part, that could be another day.");
    expect(joined).not.toMatch(/fixed today/);
    expect(rw).toHaveLength(doc("reply").lines!.filter((l) => !l.h).length);
  });

  it("has one right answer per choice, and the learner checks the three and sends it", () => {
    for (const st of P.steps) if (st.choose) expect(st.choose.options.filter((o) => o.right), st.id).toHaveLength(1);
    expect(step("fix").follow!.you).toBe(step("fix").choose!.options.find((o) => o.right)!.text);
    expect(step("send").title).toBe("The new text looks right.");
    expect(step("send").choose!.options.find((o) => o.right)!.text).toBe("Read the name, the price and the promise, then send it yourself.");
  });

  it("says which account it is, and how to tell the company's app on a phone", () => {
    expect(P.scene).toContain("{{tool}} is on your phone through your company's account, and your company allows customer names and addresses in it.");
    expect(all).toContain("Look for your company's name or a work label. Still not sure: treat it as personal, and keep work out.");
    const q = block.prove.find((p) => p.kind === "choose" && /Your own app works fine/.test(p.scenario ?? ""));
    expect(q && q.kind === "choose" && q.options[q.answer]).toBe("No: a personal account, never.");
  });

  it("explains the size of the number in the order question", () => {
    const q = block.prove[0];
    if (q.kind !== "choose") throw new Error("choose");
    expect(60 - 16).toBe(44);
    expect(q.why).toContain("60 is 44 metres too many");
  });

  it("never uses the phone at the wheel: parked, engine off, and the law kept apart from our advice", () => {
    expect(P.scene).toContain("parked up in the van between jobs with the engine off");
    expect(doc("note").meta).toBe("Spoken in the parked van at 13:52, typed by dictation");
    expect(P.clock).toBe("13:54");
    const cards = M.learn.flatMap((L) => (L.kind === "cards" ? L.cards ?? [] : []));
    const drive = cards.find((c) => c.title === "Parked, engine off")!;
    expect(drive.body).toMatch(/^The law, with a few narrow exceptions: never hold your phone while driving, even stopped at traffic lights or queuing in traffic\./);
    expect(drive.body).toContain("Our advice: leave AI until you are parked safely with the engine off.");
    expect(drive.sources!.map((x) => x.href)).toEqual(["https://www.gov.uk/using-mobile-phones-when-driving-the-law", "https://www.nidirect.gov.uk/articles/using-your-mobile-phone-while-driving"]);
    expect(cards.find((c) => c.title === "Read it out to you")!.body).toContain("Not while driving.");
    expect(cards.find((c) => c.title === "Out of earshot")!.body).toContain("where nobody else can hear");
    expect(all).not.toMatch(/while (you )?driv(e|ing)[^.]*(you can|ask|speak)/i);
  });

  it("teaches the photo it promises, and proves it", () => {
    expect(M.promise).toMatch(/snap it/i);
    const cards = M.learn.flatMap((L) => (L.kind === "cards" ? L.cards ?? [] : []));
    const snap = cards.find((c) => c.title === "Snap it, then check it")!;
    expect(snap.body).toContain("check every digit against the label itself");
    expect(snap.body).toMatch(/people, other customers' papers, screens, a key safe code/);
    const q = block.prove.find((p) => p.kind === "choose" && /label/.test(p.scenario ?? ""));
    expect(q && q.kind === "choose" && q.options[q.answer]).toBe("Check the label itself, then order.");
  });

  it("proves with examples the Learn screens did not use", () => {
    const learn = strings(M.learn).join("\n");
    const prove = strings(block.prove).join("\n");
    for (const w of ["fifteen", "fifty", "Shaun", "Sean", "sixty-five", "eighty-five", "Hale", "Hayle"]) if (learn.includes(w)) expect(prove, w).not.toContain(w);
    expect(prove).toContain("sixteen metres");
    expect(prove).toContain("Ann Phillips");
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

  it("shows phone lines for every tool, from the makers' own pages", () => {
    const facts = M.learn.find((L) => L.kind === "toolFacts");
    expect(facts && facts.kind === "toolFacts" && facts.topics).toEqual(["phone"]);
    expect(facts && facts.kind === "toolFacts" && facts.heading).toBe("Your tool on your phone.");
    for (const t of TOOLS) expect(factsFor(t, ["phone"]).length, t).toBeGreaterThanOrEqual(1);
    for (const f of factsFor("claude", ["phone"])) if (/refuses/.test(f.feature)) expect(f.detail).toContain("never switch to a personal account");
  });

  it("says the tool can slip, not that it always does", () => {
    expect(all).toContain("It can also spell a name as it sounds, mishear a number, and make a promise sound more certain than you are.");
    expect(all).not.toMatch(/it always|always mishears|It spells/i);
  });

  it("builds on the player: Learn, one practice, five Prove items", () => {
    const screens = buildScreens(M, practisesOf(block), 5, DEFAULT_FIRM);
    expect(screens.filter((s) => s.kind === "practise")).toHaveLength(1);
    expect(screens.filter((s) => s.kind === "prove")).toHaveLength(5);
    expect(LIBRARY.find((m) => m.n === 212)!.available).toBe(true);
  });

  it("keeps the house rules, its own company, and no library number", () => {
    expect(all.includes(String.fromCharCode(0x2014)), "no em-dash").toBe(false);
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(all).not.toContain(String.fromCharCode(92));
    expect(all).not.toMatch(/your firm|your boss|rubric|Core \d of/i);
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b212\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)/i);
    expect(all).not.toMatch(/\b0\d{3,4} ?\d{3} ?\d{3,4}\b/);
    expect(M.sim?.company).toBe(COMPANY);
    for (const a of all.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []) expect(a).toMatch(/\.example$/);
  });
});
