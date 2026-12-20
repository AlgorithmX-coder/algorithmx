import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { LIBRARY } from "@/app/ai-fluent/library/catalogue";
import { CANNOT_SPLIT, CLASH, FILES, FLUENT_MODULE_354, FOLDER, INDENT, NCSC, PLACEHOLDER, SCRIPT, newName } from "./module354";

/* Module 354: a rename script for a month of invoices. A password
 * placeholder written into it, two files that clash on one new name, one
 * name the split cannot handle, and an undo nothing records. */

const M = FLUENT_MODULE_354;
const block = M.tracks.general!;
const P = practisesOf(block)[0] as CheckRunPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const all = strings([M.learn, block, M.promise, M.title, M.practiseLine]).join("\n");
const doc = (id: string) => P.docs.find((d) => d.id === id)!;
const step = (id: string) => P.steps.find((s) => s.id === id)!;
const cards = () => M.learn.flatMap((L) => (L.kind === "cards" ? L.cards ?? [] : []));
const card = (title: string) => cards().find((c) => c.title === title)!;

describe("AI Fluent 354, Write a script and check it", () => {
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

  it("shows every line of the script in plain words, and only the password is a plant", () => {
    const rows = doc("reply").table!.rows;
    expect(doc("reply").table!.columns).toEqual(["Code", "In plain words"]);
    expect(rows.map((r) => r.cells[0])).toEqual(SCRIPT.map((s) => s.code));
    expect(new Set(rows.map((r) => r.cells[0])).size).toBe(rows.length);
    for (const r of rows) expect(r.cells[1].length, r.key).toBeGreaterThan(10);
    /* the folder line names the same folder as the tab */
    expect(SCRIPT[1].code).toContain(FOLDER);
    expect(doc("folder").title).toBe(FOLDER);
    /* paths are joined, never written with a backslash */
    expect(SCRIPT.map((s) => s.code).join("\n")).toContain("os.path.join");
    /* the loop body keeps its indent on the page: non-breaking spaces, which HTML does not collapse */
    expect(INDENT).toBe(String.fromCharCode(160).repeat(4));
    expect(SCRIPT.map((s) => s.code.startsWith(INDENT))).toEqual([false, false, false, false, true, true, true]);
    expect(SCRIPT.some((s) => s.code.startsWith(" "))).toBe(false);
  });

  it("plants an obvious placeholder, never a real-looking password", () => {
    expect(PLACEHOLDER).toBe("PUT-PASSWORD-HERE");
    expect(SCRIPT.find((s) => s.key === "s-password")!.code).toBe(`drive_password = "${PLACEHOLDER}"`);
    expect(strings(P).join(" ")).not.toMatch(/password\s*=\s*"(?!PUT-PASSWORD-HERE)[^"]+"/);
    expect(step("secret").pick!.right).toEqual(["s-password", "a-password"]);
    expect(step("secret").why).toMatch(/never goes into a script, or into the chat/);
  });

  it("works out the clash and the bad split from the files on screen, the way the script does", () => {
    const names = FILES.map((f) => newName(f.name));
    /* exactly one file the split cannot handle: the one with two underscores */
    expect(CANNOT_SPLIT).toEqual(FILES.filter((f) => f.name.split("_").length !== 2).map((f) => f.key));
    expect(CANNOT_SPLIT).toEqual(["f-corran"]);
    /* exactly two files that would share one new name */
    expect(CLASH).toHaveLength(2);
    const clashName = newName(FILES.find((f) => f.key === CLASH[0])!.name);
    expect(clashName).toBe("2026-03 Quorley Paper.pdf");
    expect(names.filter((n) => n === clashName)).toHaveLength(2);
    /* every other file gets a new name of its own */
    const rest = FILES.filter((f) => !CLASH.includes(f.key) && !CANNOT_SPLIT.includes(f.key)).map((f) => newName(f.name));
    expect(new Set(rest).size).toBe(rest.length);
    expect(step("clash").pick!.right).toEqual(CLASH);
    expect(step("split").pick!.right).toEqual(CANNOT_SPLIT);
    expect(step("clash").why).toContain(`"${clashName}"`);
    for (const st of P.steps) if (st.pick) for (const k of [...st.pick.right, ...Object.keys(st.pick.wrong ?? {})]) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
    for (const st of P.steps) if (st.choose) expect(st.choose.options.filter((o) => o.right), st.id).toHaveLength(1);
  });

  it("keeps everything that was right in the corrected script, in plain words", () => {
    const redo = step("redo");
    expect(redo.follow!.you).toBe(redo.choose!.options.find((o) => o.right)!.text);
    const fixed = redo.follow!.reply.join("\n");
    for (const k of ["s-folder", "s-loop", "s-new"]) expect(fixed, k).toContain(SCRIPT.find((s) => s.key === k)!.plain);
    expect(fixed).toContain("No password in the script.");
    for (const f of FILES.filter((f) => CANNOT_SPLIT.includes(f.key) || CLASH.includes(f.key))) expect(fixed).toContain(f.name);
    expect(fixed).toMatch(/renames nothing until you type yes/);
    expect(fixed).not.toMatch(/PUT-PASSWORD|os\.|import/);
  });

  it("asks IT first, and makes the undo a copy made before the run", () => {
    expect(card("Ask IT first").body).toBe("Ask IT before running any script or macro on a work computer. If your company blocks them, that is the answer: do not work round it.");
    expect(step("run").choose!.options.find((o) => o.right)!.text).toBe("Copy the folder first, run it on the copy, then check.");
    expect(step("run").choose!.options.find((o) => /undone/.test(o.text))!.why).toMatch(/Your undo is a copy made before the run/);
    expect(doc("reply").tail!.find((t) => t.key === "a-undo")!.text).toMatch(/undo/);
    const blocked = block.prove[0];
    if (blocked.kind !== "choose") throw new Error("prove 1");
    expect(blocked.options[blocked.answer]).toMatch(/^Ask IT/);
    expect(blocked.why).toMatch(/Work files stay off personal computers and personal accounts/);
    /* the last check: read every line, and point the test run at the copy */
    expect(step("run").task).toMatch(/^Read every line of the new script\./);
    expect(step("run").choose!.options.find((o) => o.right)!.why).toMatch(/change the script's folder line to the copy, or the run hits the real folder/);
    expect(SCRIPT[1].code).toContain(FOLDER);
    expect(P.scene).toMatch(/is on your company's account, and your company allows scripts and file names in it, with no passwords\. Your IT team has said you may run small Python scripts/);
    expect(P.scene).toMatch(/rename the March invoices\.$/);
    expect(FOLDER).toMatch(/March$/);
    expect(P.title).toMatch(/March invoices/);
  });

  it("calls the NCSC piece a blog post by a named author, quotes it word for word, and marks our reading", () => {
    expect(NCSC.quote).toBe("different code deserves different levels of care and oversight");
    expect(NCSC.href).toBe("https://www.ncsc.gov.uk/blogs/the-vibe-coding-spectrum-approach-to-AI-assisted-software-development");
    expect(NCSC.date).toBe("18 June 2026");
    const q = card("Care to match the stakes");
    expect(q.tag).toBe("A blog post");
    expect(q.body).toBe(`In a blog post on the NCSC site, Toby W, a Principal Security Architect at the NCSC, writes that "${NCSC.quote}". Posted 18 June 2026.`);
    expect(q.sources).toEqual([{ label: "NCSC blog, the vibe coding spectrum, read 16 December 2026", href: NCSC.href }]);
    /* the post does not say whether it is guidance, so neither do we */
    expect(all).not.toMatch(/not guidance/i);
    expect(card("A small script, real records").tag).toBe("Our reading");
    expect(card("A small script, real records").sources).toBeUndefined();
    expect(all).not.toMatch(/NCSC guidance|NCSC says|NCSC recommends/);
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

  it("builds on the player: Learn, one practice, five Prove items", () => {
    const screens = buildScreens(M, practisesOf(block), 5, DEFAULT_FIRM);
    expect(screens.filter((s) => s.kind === "practise")).toHaveLength(1);
    expect(screens.filter((s) => s.kind === "prove")).toHaveLength(5);
    expect(LIBRARY.find((m) => m.n === 354)!.available).toBe(true);
  });

  it("keeps the house rules, its own company, and no library number", () => {
    expect(all.includes(String.fromCharCode(0x2014)), "no em-dash").toBe(false);
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(all).not.toContain(String.fromCharCode(92));
    expect(all).not.toMatch(/your firm|rubric|Core \d of/i);
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b354\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)/i);
    expect(M.sim?.company).toBe("Quennick Wholesale");
    for (const a of all.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []) expect(a).toMatch(/\.example$/);
  });
});
