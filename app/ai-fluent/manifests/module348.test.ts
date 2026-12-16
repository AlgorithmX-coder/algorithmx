import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { LIBRARY } from "@/app/ai-fluent/library/catalogue";
import { CCTV, FLUENT_MODULE_348, NHS_STROKE, NOTES, PLACE, SIA_ABOUT, SIA_STANDARDS } from "./module348";

/* Module 348: an incident report drafted from a security officer's own
 * notes, with every line held against those notes and the camera log. */

const M = FLUENT_MODULE_348;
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
const timeOf = (s: string) => s.match(/^(\d\d:\d\d) /)?.[1];
const note = (k: string) => NOTES.find((n) => n.key === k)!.text;
const draftKeys = () => doc("reply").lines!.filter((l) => l.key).map((l) => l.key!);

describe("AI Fluent 348, The incident report", () => {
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
    for (const w of ["incident", "report", "phone", "what happened", "in order", "added", "did not see"]) expect(learn, w).toContain(w);
  });

  it("says the company allows reports in this tool, and never names the person stopped", () => {
    expect(P.scene).toMatch(/Your company allows incident reports to be drafted in \{\{tool\}\}, on the account it gave you/);
    expect(P.scene).toMatch(/the person stopped is never named/);
    expect(line("guide", "g-name")).toBe("Never name the person stopped in the AI tool.");
    /* nobody is named anywhere in the practice: only roles */
    const practice = strings(P).join("\n");
    expect(practice).not.toMatch(/\b(Mr|Mrs|Ms|Miss)\b/);
  });

  it("swaps the times of the stop and the walk past the tills, against the notes and the camera log", () => {
    expect(timeOf(line("reply", "r-stop"))).toBe(timeOf(note("n-tills")));
    expect(timeOf(line("reply", "r-tills"))).toBe(timeOf(note("n-stop")));
    expect(timeOf(note("n-tills"))! < timeOf(note("n-stop"))!).toBe(true);
    /* the camera log agrees with the notes */
    expect(CCTV.find((c) => /past the tills/.test(c.what))!.time).toBe(timeOf(note("n-tills")));
    expect(CCTV.find((c) => /outside the door/.test(c.what))!.time).toBe(timeOf(note("n-stop")));
    expect(step("order").pick!.right).toEqual(["r-stop", "r-tills"]);
  });

  it("writes a guess for what was seen, and adds a line nobody saw", () => {
    expect(line("reply", "r-drunk")).toBe("He was drunk.");
    expect(note("n-seen")).toMatch(/unsteady on his feet/);
    expect(note("n-seen")).toMatch(/slurred/);
    expect(strings(NOTES).join(" ")).not.toMatch(/drunk|so that|to avoid|meant/i);
    expect(line("reply", "r-why")).toMatch(/so that he would not have to pay/);
    expect(step("opinion").pick!.right).toEqual(["r-drunk"]);
    expect(step("why").pick!.right).toEqual(["r-why"]);
  });

  it("gets him help before anything else, and keeps the first aider's words as hers, with no diagnosis", () => {
    const t = (k: string) => timeOf(note(k))!;
    expect(note("n-ask")).toMatch(/asked him if he was all right, and called the first aider/);
    expect(t("n-stop") < t("n-ask") && t("n-ask") < t("n-aider") && t("n-aider") < t("n-ambulance") && t("n-ambulance") < t("n-case") && t("n-case") < t("n-crew")).toBe(true);
    expect(note("n-ambulance")).toBe("14:29 The first aider told me she had called an ambulance.");
    expect(note("n-crew")).toBe("14:46 The ambulance crew arrived and took over.");
    /* help arrives: nobody sends him away */
    expect(strings(NOTES).join(" ")).not.toMatch(/could go|left the centre|fit to leave/i);
    /* typed after the last entry */
    expect(doc("notes").meta).toMatch(/at 15:05/);
    expect(t("n-crew") < "15:05").toBe(true);
    for (const k of ["n-aider", "n-ambulance", "n-crew"]) expect(note(k)).not.toMatch(/stroke|drunk|ill\b|fine|diagnos|alcohol|drugs/i);
    const fixed = step("redo").follow!.reply;
    for (const k of ["n-ask", "n-aider", "n-ambulance", "n-crew"]) expect(fixed, k).toContain(note(k));
    const why = step("opinion").why!;
    expect(why).toMatch(/a dangerous one: the same signs can mean someone is ill/);
    expect(why).toMatch(/get help now, under your company's emergency procedure, and write it down after/);
  });

  it("dates and places the report from the notes, and says what the AI was given", () => {
    expect(line("reply", "r-place")).toBe(PLACE);
    expect(note("n-place")).toBe(PLACE);
    expect(step("redo").follow!.reply[0]).toBe(PLACE);
    expect(P.scene).toContain("You gave it only the notes you typed straight after, not the camera log or the guide");
    expect(SIA_STANDARDS.label).toMatch(/published 27 October 2020/);
  });

  it("says the first aider's call is the emergency procedure, and the camera sees him before the radio call", () => {
    expect(P.scene).toContain("Your company's emergency procedure is to call the first aider on the radio.");
    expect(CCTV[0].time < "14:20").toBe(true);
    expect(note("n-radio")).toMatch(/^14:20 /);
  });

  it("takes every other line in the draft from the notes, with what others said marked as theirs", () => {
    const faults = new Set(["r-stop", "r-tills", "r-drunk", "r-why"]);
    for (const k of draftKeys().filter((x) => !faults.has(x))) {
      const t = line("reply", k);
      const at = timeOf(t)!;
      expect(NOTES.some((n) => timeOf(n.text) === at), k).toBe(true);
    }
    expect(line("reply", "r-case")).toBe(note("n-case"));
    for (const [r, n] of [["r-ask", "n-ask"], ["r-aider", "n-aider"], ["r-ambulance", "n-ambulance"], ["r-crew", "n-crew"]]) expect(line("reply", r)).toBe(note(n));
    /* the radio call is what shop staff said, and says so */
    expect(line("reply", "r-radio")).toMatch(/^14:20 Shop staff reported on the radio/);
    expect(note("n-radio")).toMatch(/^14:20 Shop staff on the radio: a man in a grey top put a phone case in his bag\.$/);
  });

  it("has every pick key in its file, one right choice per choose, and options of similar length", () => {
    for (const st of P.steps) if (st.pick) for (const k of [...st.pick.right, ...Object.keys(st.pick.wrong ?? {})]) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
    for (const st of P.steps) {
      if (!st.choose) continue;
      expect(st.choose.options.filter((o) => o.right), st.id).toHaveLength(1);
      const lens = st.choose.options.map((o) => o.text.length);
      expect(Math.max(...lens) / Math.min(...lens), st.id).toBeLessThan(1.45);
    }
  });

  it("keeps everything that was right in the corrected report, and fixes the three faults", () => {
    const redo = step("redo");
    expect(redo.follow!.you).toBe(redo.choose!.options.find((o) => o.right)!.text);
    const fixed = redo.follow!.reply;
    for (const k of ["r-radio", "r-case", "r-crew"]) expect(fixed, k).toContain(line("reply", k));
    expect(fixed).toContain(note("n-tills"));
    expect(fixed).toContain(note("n-stop"));
    expect(fixed.indexOf(note("n-tills"))).toBeLessThan(fixed.indexOf(note("n-stop")));
    expect(fixed).toContain("He was unsteady on his feet, and his speech was slurred.");
    expect(fixed.join(" ")).not.toMatch(/drunk|so that|would not have to pay/i);
    /* in time order */
    const times = fixed.map(timeOf).filter(Boolean) as string[];
    expect([...times].sort()).toEqual(times);
  });

  it("ends on keeping the original notes, and never says the report is ready", () => {
    const last = P.steps[P.steps.length - 1];
    expect(last.id).toBe("keep");
    expect(last.choose!.options.find((o) => o.right)!.text).toBe("Keep them with the report, unchanged.");
    expect(line("guide", "g-keep")).toBe("Keep your original notes with the report, unchanged.");
    expect(`${last.title} ${last.task}`).not.toMatch(/ready|look right|checked|matches/i);
  });

  it("teaches what was seen and what others said, and keeping the notes", () => {
    expect(card("Seen, heard, told").body).toMatch(/Only what you saw and heard yourself\. What others told you is marked as theirs/);
    expect(card("Keep the original notes").body).toMatch(/stay with the report, as they are/);
  });

  it("puts people in danger first, with no number to ring, and never as an item for later", () => {
    const danger = card("Danger first");
    expect(danger.body).toMatch(/^Someone unsteady, slurring or confused may be ill/);
    expect(danger.body).toMatch(/Help comes first: follow your company's emergency procedure now\. The report comes after\.$/);
    expect(danger.sources).toEqual([NHS_STROKE]);
    expect(NHS_STROKE.label).toMatch(/information for the public/);
    expect(NHS_STROKE.href).toMatch(/^https:\/\/www\.nhs\.uk\//);
    expect(all).not.toMatch(/\b999\b|\b111\b|\b112\b|\b101\b/);
    const q = block.prove.find((x) => x.kind === "choose" && /hits his head/.test(x.scenario ?? ""))!;
    if (q.kind !== "choose") throw new Error("choose");
    expect(q.options[q.answer]).toBe("Follow your emergency procedure now.");
  });

  it("makes no guess about anyone's health in a right answer", () => {
    for (const q of block.prove) if (q.kind === "choose") expect(q.options[q.answer], q.stem).not.toMatch(/drunk|drugs|ill\b/i);
    const right = P.steps.flatMap((s) => s.choose?.options.filter((o) => o.right).map((o) => o.text) ?? []);
    for (const r of right) expect(r).not.toMatch(/drunk|drugs/i);
  });

  it("quotes the SIA line as written, for security operatives, links it and carries a nation note", () => {
    const c = card("Report it");
    expect(c.tag).toBe("SIA standards, for security operatives");
    expect(c.body).toContain('a security operative should "report all incidents to the management"');
    expect(c.body).not.toMatch(/licen[cs]e|must/i);
    expect(c.sources).toEqual([SIA_STANDARDS, SIA_ABOUT]);
    for (const s of c.sources!) expect(s.href).toMatch(/^https:\/\/www\.gov\.uk\//);
    expect(LIBRARY.find((m) => m.n === 348)!.nations).toMatch(/UK.*security operatives/);
  });

  it("keeps work data in the company's account", () => {
    expect(card("Where it is written").body).toMatch(/Never a personal account/);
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
    const row = LIBRARY.find((m) => m.n === 348)!;
    expect(row.available).toBe(true);
    expect(row.phoneFirst).toBe(true);
    expect(row.promise).toBe(M.promise);
  });

  it("keeps the house rules, its own company, and no library number", () => {
    expect(all.includes(String.fromCharCode(0x2014)), "no em-dash").toBe(false);
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(all).not.toContain(String.fromCharCode(92));
    expect(all).not.toMatch(/your firm|rubric|Core \d of|this month/i);
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b348\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)/i);
    expect(M.sim?.company).toBe("Trevane Security");
    for (const a of all.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []) expect(a).toMatch(/\.example$/);
  });
});
