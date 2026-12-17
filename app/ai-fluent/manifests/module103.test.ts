import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise, type FileDeskPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { rightSet } from "@/app/corporate-v2/modules/fluent-files/deskLogic";
import { factsFor } from "@/app/ai-fluent/toolFacts";
import { CLOSURES, FILE_DESK, FLUENT_MODULE_103, LETTER_LINE, NOTICE_PROMPT, PROGRAMME_V3, SKIPPED_PAGE, SKIP_FAULTS, TIMETABLE_LINES, V2_REOPENS } from "./module103";

/* Module 103: what it reads well and badly, asking what it read, the right
 * version, the files that stay out (short: AI Cleared carries the account
 * rule), the per-tool block on files and the key card. Two practices: five
 * files on a desk (one older version, one scanned on its side, one that
 * must not go in), then an answer that skipped a page. Every count, date
 * and name must agree across the files, with one planted fault per check. */

const M = FLUENT_MODULE_103;
const block = M.tracks.general!;
const practises = practisesOf(block);
const desk = practises[0] as FileDeskPractise;
const run = practises[1] as CheckRunPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const all = strings([M.learn, block, M.promise, M.title, M.practiseLine]).join("\n");
const doc = (id: string) => run.docs.find((d) => d.id === id)!;
const line = (id: string, key: string) => doc(id).lines!.find((l) => l.key === key)!.text;
const file = (id: string) => desk.files.find((f) => f.id === id)!;
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const dates = (s: string): string[] => s.match(/\b\d{1,2} (January|February|March|April|May|June|July|August|September|October|November|December)\b/g) ?? [];

describe("AI Fluent 103, Give it the right material", () => {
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

  it("keeps the account rule short, and in the owner's words", () => {
    const out = M.learn.find((L) => L.kind === "cards" && L.eyebrow.endsWith("files that stay out"));
    if (!out || out.kind !== "cards") throw new Error("stay out");
    expect(out.cards).toHaveLength(3);
    const text = strings(out).join("\n");
    expect(text).toContain("even on a plan you pay for yourself");
    expect(text).toContain("Client secrets, health records, pay and bank details only if your company says so. Passwords never.");
    expect(text).toContain("Treat it as personal");
    expect(words(text)).toBeLessThan(130);
  });

  it("shows the per-tool block on files, with a line for every tool, and says screens differ", () => {
    const tf = M.learn.find((L) => L.kind === "toolFacts");
    if (!tf || tf.kind !== "toolFacts") throw new Error("toolFacts");
    expect(tf.topics).toEqual(["files"]);
    expect(tf.lead).toMatch(/may look different/);
    for (const t of ["copilot", "chatgpt", "claude", "gemini"] as const) expect(factsFor(t, ["files"]).length, t).toBeGreaterThan(0);
  });

  it("uses several kinds of work in its examples, not one office", () => {
    const reads = M.learn[1];
    if (reads.kind !== "cards") throw new Error("reads");
    const text = strings(reads).join(" ");
    for (const w of ["care plan", "delivery note", "supplier", "tender"]) expect(text, w).toContain(w);
  });
});

describe("practice 1: the desk", () => {
  it("has five files: one to send as it is, one older version, one on its side, one that must stay out", () => {
    expect(desk.files).toHaveLength(5);
    const old = desk.files.filter((f) => f.trap && f.pile === "leave" && f.kind === "pdf");
    expect(old.map((f) => f.id)).toEqual(["v2"]);
    expect(desk.files.filter((f) => f.sideways).map((f) => f.id)).toEqual(["letter"]);
    expect(file("letter").pile).toBe("fix");
    const sensitive = desk.files.filter((f) => /medical|health/i.test(`${f.meta} ${f.preview.join(" ")}`));
    expect(sensitive.map((f) => f.id)).toEqual(["register"]);
    expect(file("register").pile).toBe("leave");
    expect(desk.piles.map((p) => p.id)).toEqual(["send", "fix", "leave"]);
    for (const f of desk.files) expect(desk.piles.map((p) => p.id), f.id).toContain(f.pile);
  });

  it("makes the older version older, and different where it matters", () => {
    expect(file("v2").name.replace("v2", "v3")).toBe(file("v3").name);
    expect(file("v2").meta).toMatch(/8 December/);
    expect(file("v3").meta).toMatch(/12 January/);
    expect(CLOSURES[0][2]).not.toBe(V2_REOPENS);
    expect(file("v2").why).toContain("8 March");
    expect(file("v2").why).toContain("15 March");
    expect(V2_REOPENS).toBe("Monday 15 March");
  });

  it("agrees with itself on counts: four pages, one page, two pages, 212 children", () => {
    expect(file("v3").meta).toMatch(/4 pages/);
    expect(file("v3").preview).toHaveLength(4);
    expect(file("v2").meta).toMatch(/4 pages/);
    expect(file("v2").preview).toHaveLength(4);
    expect(Object.keys(PROGRAMME_V3)).toHaveLength(4);
    expect(file("letter").meta).toMatch(/1 page/);
    expect(file("timetable").meta).toMatch(/2 pages/);
    expect(file("register").meta).toMatch(/212 children/);
    expect(file("register").preview).toEqual(["212 rows"]);
    /* drawn as a table: headings and blanked rows, no names */
    expect(file("register").grid).toEqual({ columns: ["Child", "Age", "Class", "Parent phone", "Medical notes"], blankRows: 4 });
    expect(file("letter").preview).toContain(LETTER_LINE);
    expect(file("timetable").preview).toEqual(TIMETABLE_LINES);
  });

  it("sends exactly the files the answer then has, and the scene says so", () => {
    expect(rightSet(desk).map((f) => f.id)).toEqual(run.docs.filter((d) => d.kind !== "reply").map((d) => d.id));
    expect(run.scene).toMatch(/programme, the letter turned the right way up, and the timetable/);
  });

  it("has one right first line, and it is the one the answer was asked with", () => {
    const right = desk.ask.options.filter((o) => o.right);
    expect(right).toHaveLength(1);
    expect(NOTICE_PROMPT.startsWith(right[0].text)).toBe(true);
    const lens = desk.ask.options.map((o) => o.text.length);
    expect(Math.max(...lens) / Math.min(...lens)).toBeLessThan(1.3);
  });
});

describe("practice 2: the skipped page, one fault per check", () => {
  const reply = doc("reply");
  const notice = reply.lines!.filter((l) => l.key?.startsWith("n-"));

  it("lists every file but one page of one, and claims to have read everything", () => {
    expect(line("reply", SKIP_FAULTS.readList)).toBe("Pool works programme v3.pdf: pages 1, 2 and 4.");
    expect(line("reply", "r-letter")).toBe(`${file("letter").name}: 1 page.`);
    expect(line("reply", "r-timetable")).toBe(`${file("timetable").name}: 2 pages.`);
    expect(line("reply", "r-all")).toMatch(/everything/);
    /* the only file whose list is short is the programme */
    expect(doc("letter").meta).toMatch(/1 page/);
    expect(doc("timetable").meta).toMatch(/2 pages/);
    expect(doc("v3").meta).toMatch(/4 pages/);
  });

  it("puts the closure table on page 3, as a picture, and nowhere else", () => {
    expect(line("v3", SKIP_FAULTS.page)).toMatch(/^Page 3\..*picture of a table/);
    expect(doc("v3").table!.rows.map((r) => r.cells)).toEqual(CLOSURES);
    for (const d of run.docs.filter((x) => x.id !== "v3" && x.id !== "reply")) for (const [area] of CLOSURES) expect(strings(d).join(" ")).not.toContain(`${area}:`);
    expect(LETTER_LINE).toMatch(/Closure dates are in the programme/);
  });

  it("gives the learner pool's members' hours the same way everywhere, clear of the lessons", () => {
    const hours = /open to members for swimming[^.]*7am to 1pm/;
    expect(LETTER_LINE).toMatch(hours);
    expect(line("reply", SKIP_FAULTS.notice)).toMatch(hours);
    const fixed = run.steps.find((s) => s.follow)!.follow!.reply;
    expect(fixed.filter((l) => hours.test(l))).toHaveLength(1);
    /* a contractor writes it because its team needs no access then */
    expect(LETTER_LINE).toMatch(/needs no access to it at those times/);
    /* the lessons, 4pm to 7pm, fall after the members' hours end at 1pm */
    expect(TIMETABLE_LINES[0]).toMatch(/4pm to 7pm/);
    /* every mention of those hours says they are members' swimming hours */
    const said = [...strings(run), ...strings(desk), ...strings(FLUENT_MODULE_103.learn)].flatMap((s) => s.split(/(?<=\.)\s/)).filter((s) => /7am to 1pm/.test(s));
    expect(said.length).toBeGreaterThan(2);
    for (const s of said) expect(s, s).toMatch(/members for swimming/);
  });

  it("has exactly one notice line the table contradicts outright", () => {
    const closed = CLOSURES.map(([area]) => area.toLowerCase());
    const wrong = notice.filter((l) => /throughout|stays open/i.test(l.text) && closed.some((a) => l.text.toLowerCase().includes(a)));
    expect(wrong.map((l) => l.key)).toEqual([SKIP_FAULTS.notice]);
    /* every other line is true to the files */
    expect(line("reply", "n-main")).toContain(CLOSURES[0][1]);
    expect(line("reply", "n-open")).toMatch(/gym, the studios and the café/);
    expect(PROGRAMME_V3.p2).toMatch(/gym, the studios and the café stay open throughout/);
    expect(line("reply", "n-lanes")).toMatch(/no lane swimming while the main pool is closed/);
    expect(line("reply", "n-lessons")).toContain("Tuesday and Thursday, 4pm to 7pm");
  });

  it("keeps the notice under the 120 words it asked for, so length is not a fault", () => {
    expect(NOTICE_PROMPT).toMatch(/under 120 words/);
    expect(words(notice.map((l) => l.text).join(" "))).toBeLessThan(120);
  });

  it("points every pick at a line that exists, with one right fix", () => {
    for (const st of run.steps) {
      if (!st.pick) continue;
      const keys = keysOf(doc(st.pick.doc));
      for (const k of st.pick.right) expect(keys, st.id).toContain(k);
      for (const k of Object.keys(st.pick.wrong ?? {})) expect(keys, st.id).toContain(k);
    }
    expect(run.steps.map((s) => s.label)).toEqual(["Count the pages", "Find the page", "What it got wrong", "Send the fix"]);
    const fix = run.steps[3];
    expect(fix.choose!.options.filter((o) => o.right)).toHaveLength(1);
  });

  it("fixes the notice from page 3, with every date from the table", () => {
    const text = run.steps[3].follow!.reply.join("\n");
    for (const [, from, reopens] of CLOSURES) {
      expect(text, from).toContain(from);
      expect(text, reopens).toContain(reopens);
    }
    expect(text).not.toContain(V2_REOPENS);
    expect(text).not.toMatch(/stays open throughout, on weekdays/);
    for (const d of dates(text)) expect(strings(CLOSURES).join(" "), d).toContain(d);
    expect(words(text)).toBeLessThan(120);
  });
});

describe("the module as a whole", () => {
  it("names every weekday on the right date for the coming spring", () => {
    const found = [...all.matchAll(/\b(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday) (\d{1,2}) (January|February|March|April|May|June|July|August|September|October|November|December)\b/g)];
    expect(found.length).toBeGreaterThan(5);
    for (const [text, day, d, month] of found) expect(DAYS[new Date(Date.UTC(2027, MONTHS.indexOf(month), Number(d))).getUTCDay()], text).toBe(day);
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

  it("builds on the player: Learn, two practices, five Prove items", () => {
    const screens = buildScreens(M, practises, 5, DEFAULT_FIRM);
    expect(screens.filter((s) => s.kind === "practise")).toHaveLength(2);
    expect(screens.filter((s) => s.kind === "prove")).toHaveLength(5);
    expect(practises.map((p) => p.kind)).toEqual(["fileDesk", "checkRun"]);
    expect(desk).toBe(FILE_DESK);
    expect(run).toBe(SKIPPED_PAGE);
  });

  it("keeps the house rules, its own company, and no library number", () => {
    expect(all.includes(String.fromCharCode(0x2014)), "no em-dash").toBe(false);
    expect(all.includes(String.fromCharCode(0x2013)), "no en-dash").toBe(false);
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(all).not.toContain(String.fromCharCode(92));
    expect(all).not.toMatch(/your firm|rubric|Marlow Fenwick|Core \d of/i);
    expect(all).not.toMatch(/\{\{(?!tool\}\})/);
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b103\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)|hours? saved/i);
    expect(M.sim?.company).toBe("Ambersett Leisure");
    for (const a of all.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []) expect(a).toMatch(/\.example$/);
  });
});
