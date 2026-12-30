import { describe, expect, it } from "vitest";
import { EXPLORERS_EXTENSIONS, EXTENSION_CASES, caseLabel, extensionForCase, extensionFullTitle, extensionUnit } from "./index";
import { fileMessage, freshSnap, hasTwoPartEnding, isExtSnapFor, isUrgent, ownerOf, spotCount, spotDocDone, spotTap } from "./logic";
import type { ExplorersExtension } from "./types";
import type { MissionManifest } from "../engine/types";
import { callRight, callWrong, feedbackLines, verdictRight, verdictWrong } from "./voice";
import { existsSync } from "node:fs";
import { join } from "node:path";

/** WREN's script for each case's extension (scripts/wren-voice-scripts/missionNNext.mjs),
 *  found by name, so a new case's script is checked without editing this file. */
const SCRIPT_FILES = import.meta.glob("../../../scripts/wren-voice-scripts/mission*ext.mjs", { eager: true }) as Record<string, Record<string, Record<string, string>>>;
const VOICE_SCRIPTS: Record<number, Record<string, string>> = Object.fromEntries(
  Object.entries(SCRIPT_FILES).map(([file, mod]) => {
    const nn = file.match(/mission(\d\d)ext\.mjs$/)![1];
    return [Number(nn), mod[`mission${nn}extVoiceScripts`]];
  }),
);
/** Every case on the board, so each extension is checked against its own case. */
const MISSION_FILES = import.meta.glob("../missions/mission*.ts", { eager: true }) as Record<string, Record<string, MissionManifest>>;

/* Every registered extension has the agreed shape and can be played to the
 * end: three stages of three different kinds, every item solvable, and an
 * agent debrief of exactly five questions with a reason on every option.
 * The copy follows the house rules, and every line WREN says is recorded.
 * Nothing below names one case: a new extension is checked the moment it is
 * registered (extensions design standard, 2026-12-29). */

const CASE_IDS = new Map(Object.values(MISSION_FILES).flatMap((mod) => Object.values(mod)).filter((m) => typeof m?.id === "string").map((m) => [m.id, m] as const));

function allText(ext: ExplorersExtension): string {
  return JSON.stringify(ext);
}

/** Every message-like thing the learner reads, with the link it shows (if any). */
function messages(ext: ExplorersExtension): { id: string; text: string; link?: string }[] {
  const out: { id: string; text: string; link?: string }[] = [];
  for (const s of ext.stages) {
    if (s.kind === "inbox") for (const m of s.messages) out.push({ id: m.id, text: m.body, link: m.link });
    if (s.kind === "response") out.push({ id: `${s.id}-forwarded`, text: s.forwarded.body, link: s.forwarded.link });
    if (s.kind === "spot") for (const d of s.docs) out.push({ id: d.id, text: d.lines.map((l) => l.text).join(" "), link: d.link ?? d.lines.find((l) => l.link)?.text });
    if (s.kind === "sort") for (const i of s.items) out.push({ id: i.id, text: i.text, link: i.link });
    if (s.kind === "verdict") for (const i of s.items) if (i.evidence) out.push({ id: i.id, text: i.evidence.text, link: i.evidence.link });
  }
  return out;
}

/** The place of the right option in each multiple-choice set written in a fixed order. */
const rightAt = (opts: readonly { correct?: boolean }[]) => opts.findIndex((o) => o.correct);
/** No slot holds more than two in five (rounded up for longer runs). */
function variedSlots(at: number[]) {
  const most = Math.max(...[0, 1, 2, 3].map((k) => at.filter((x) => x === k).length));
  return most <= Math.ceil((at.length * 2) / 5);
}

describe.each(EXTENSION_CASES.map((n) => [n, extensionForCase(n) as ExplorersExtension] as const))("extension for case %i", (n, ext) => {
  it("belongs to a real case and is registered under its number", () => {
    expect(ext.caseNo).toBe(n);
    expect(ext.caseId).toBe(`explorers-m${String(n).padStart(2, "0")}`);
    expect(CASE_IDS.get(ext.caseId)?.caseNumber).toBe(caseLabel(n).toUpperCase());
  });

  it("has exactly three stages, each a different kind", () => {
    expect(ext.stages).toHaveLength(3);
    expect(new Set(ext.stages.map((s) => s.kind)).size).toBe(3);
    expect(new Set(ext.stages.map((s) => s.id)).size).toBe(3);
    expect(ext.briefing.plan).toHaveLength(3);
    expect(ext.debrief.proved).toHaveLength(3);
  });

  it("starts a fresh run that its own save check accepts", () => {
    expect(isExtSnapFor(ext)(freshSnap(ext))).toBe(true);
    expect(isExtSnapFor(ext)(JSON.parse(JSON.stringify(freshSnap(ext))))).toBe(true);
  });

  it("gives WREN a clip for the briefing, every stage and the closing line, each its own and recorded", () => {
    const clips = [ext.briefing.voice, ...ext.stages.map((s) => s.voice), ext.debrief.voice];
    for (const c of clips) {
      expect(c).toMatch(new RegExp(`^/audio/wren/m${String(n).padStart(2, "0")}-ext-[a-z0-9-]+\\.mp3$`));
      expect(existsSync(join("public", c)), `${c} is not recorded`).toBe(true);
    }
    expect(new Set(clips).size).toBe(clips.length);
    // and she says each one word for word as it is on screen
    const script = VOICE_SCRIPTS[n];
    const spoken = (raw: string) => raw.replace(/^\[[a-z ]+\]\s*/, "");
    expect(spoken(script[ext.briefing.voice])).toBe(ext.briefing.text);
    expect(spoken(script[ext.debrief.voice])).toBe(ext.debrief.text);
    for (const s of ext.stages) expect(spoken(script[s.voice]), s.voice).toBe(s.instruction);
  });

  it("gives WREN a recorded clip for every piece of answer feedback and every debrief question, saying the words on screen (UAT 2026-12-28)", () => {
    const script = VOICE_SCRIPTS[n];
    expect(script, `scripts/wren-voice-scripts/mission${String(n).padStart(2, "0")}ext.mjs`).toBeTruthy();
    const lines = feedbackLines(ext);
    const spoken = (raw: string) => raw.replace(/^\[[a-z ]+\]\s*/, "");
    for (const l of lines) {
      expect(l.voice).toMatch(/^\/audio\/wren\/m\d\d-ext-[a-z0-9-]+\.mp3$/);
      expect(script[l.voice], `${l.voice} is not in the script`).toBeDefined();
      expect(spoken(script[l.voice])).toBe(l.text);
      expect(existsSync(join("public", l.voice)), `${l.voice} is not recorded`).toBe(true);
    }
    // the debrief asks five questions out loud, and answers every option
    expect(lines.filter((l) => /-q\d\.mp3$/.test(l.voice))).toHaveLength(5);
    // the script holds nothing the screen never shows
    const used = new Set([...lines.map((l) => l.voice), ext.briefing.voice, ...ext.stages.map((s) => s.voice), ext.debrief.voice]);
    for (const k of Object.keys(script)) expect(used.has(k), `${k} is never played`).toBe(true);
    // and every line follows the copy rules too
    const t = lines.map((l) => l.text).join(" ");
    expect(t).not.toMatch(/\u2014|\u2013/);
    expect(t).not.toMatch(/helpline|childline|phone number|charity|streak/i);
  });

  it("never gives question 2's answer away in question 1's feedback (UAT 2026-12-28)", () => {
    for (const st of ext.stages) {
      if (st.kind === "forensics") {
        for (const it of st.items) {
          const said = [verdictRight(ext, it).text, verdictWrong(ext, it).text].join(" ").toLowerCase();
          // it names neither the owner the rule finds (unless that is the brand's own) nor any reason
          if (!it.real) expect(said, it.id).not.toContain(it.owner.toLowerCase());
          for (const r of it.reasons) expect(said, it.id).not.toContain(r.text.toLowerCase());
          expect(said).not.toMatch(/swapped|glued|hyphen|after the slash|look-alike/);
        }
      }
      if (st.kind === "verdict") {
        const right = callRight(ext).text.toLowerCase();
        expect(right).toMatch(/why\?$/);
        for (const it of st.items) {
          const said = [right, callWrong(ext, it).text.toLowerCase()].join(" ");
          for (const r of it.reasons) expect(said, it.id).not.toContain(r.text.toLowerCase());
          // nor the explanation of the right reason, in whole or as its first sentence
          const why = it.reasons.find((r) => r.correct)!.why.toLowerCase();
          expect(said, it.id).not.toContain(why);
          const first = why.replace(/^(right|yes)\.\s*/, "").split(/(?<=[.?!])\s/)[0];
          expect(said, it.id).not.toContain(first);
        }
      }
    }
  });

  it("can be solved, item by item", () => {
    for (const stage of ext.stages) {
      expect(stage.instruction.trim().length).toBeGreaterThan(0);
      expect(stage.solved.trim().length).toBeGreaterThan(0);
      if (stage.kind === "inbox") {
        const ids = stage.messages.map((m) => m.id);
        expect(new Set(ids).size).toBe(ids.length);
        // The point of the stage: the feeling alone is not enough.
        expect(stage.messages.some((m) => m.real && isUrgent(m.feeling))).toBe(true);
        expect(stage.messages.some((m) => !m.real && !isUrgent(m.feeling))).toBe(true);
        expect(stage.messages.some((m) => !m.real && isUrgent(m.feeling))).toBe(true);
        expect(stage.messages.some((m) => m.real && !isUrgent(m.feeling))).toBe(true);
        for (const m of stage.messages) expect(fileMessage(m, { urgent: isUrgent(m.feeling), real: m.real }).ok).toBe(true);
      }
      if (stage.kind === "forensics") {
        for (const it of stage.items) {
          expect(it.reasons.filter((r) => r.correct)).toHaveLength(1);
          expect(it.reasons.length).toBeGreaterThanOrEqual(3);
          for (const r of it.reasons) expect(r.why.trim().length).toBeGreaterThan(0);
          // The owner written down is the one the taught rule finds...
          expect(ownerOf(it.address)).toBe(it.owner);
          // ...and it says real exactly when that owner is the brand's own.
          expect(it.real).toBe(it.owner === it.brandDomain);
        }
        expect(stage.items.some((i) => i.real)).toBe(true);
        expect(stage.items.some((i) => !i.real)).toBe(true);
      }
      if (stage.kind === "response") {
        expect(stage.steps.length).toBeGreaterThanOrEqual(3);
        expect(new Set(stage.steps.map((s) => s.id)).size).toBe(stage.steps.length);
        for (const st of stage.steps) {
          expect(st.options.filter((o) => o.correct)).toHaveLength(1);
          expect(st.log.trim().length).toBeGreaterThan(0);
          // every wrong branch explains itself
          for (const o of st.options) {
            expect(o.outcome.trim().length).toBeGreaterThan(0);
            expect(o.why.trim().length).toBeGreaterThan(0);
          }
        }
        // shown as written, the right option moves from step to step
        if (!stage.shuffle) expect(variedSlots(stage.steps.map((s) => rightAt(s.options))), stage.id).toBe(true);
      }
      if (stage.kind === "spot") {
        const ids = stage.docs.flatMap((d) => d.lines.map((l) => l.id));
        expect(new Set(ids).size, "line ids are unique across the stage").toBe(ids.length);
        stage.docs.forEach((d, di) => {
          const tells = d.lines.filter((l) => l.tell);
          // something to find, and something to leave alone
          expect(tells.length, d.id).toBeGreaterThanOrEqual(2);
          expect(d.lines.length - tells.length, d.id).toBeGreaterThanOrEqual(2);
          for (const l of d.lines) expect(l.why.trim().length, l.id).toBeGreaterThan(0);
          // finding every giveaway finishes the document, and only that does
          let tapped: string[] = [];
          for (const l of tells.slice(0, -1)) tapped = spotTap(stage, di, tapped, l.id).tapped;
          for (const l of d.lines.filter((x) => !x.tell)) expect(spotTap(stage, di, tapped, l.id).docDone).toBe(false);
          expect(spotTap(stage, di, tapped, tells[tells.length - 1].id).docDone).toBe(true);
          // every document but the last has its own closing line; the stage's closes the last
          if (di < stage.docs.length - 1) expect(d.done?.trim().length, d.id).toBeGreaterThan(0);
          else expect(d.done, d.id).toBeUndefined();
        });
      }
      if (stage.kind === "sort") {
        const bins = new Set(stage.bins.map((b) => b.id));
        expect(stage.bins.length).toBeGreaterThanOrEqual(2);
        expect(stage.bins.length).toBeLessThanOrEqual(3);
        expect(new Set(stage.items.map((i) => i.id)).size).toBe(stage.items.length);
        for (const b of stage.bins) expect(stage.items.some((i) => i.bin === b.id), `${b.id} is never used`).toBe(true);
        for (const i of stage.items) {
          expect(bins.has(i.bin), i.id).toBe(true);
          expect(i.why.trim().length).toBeGreaterThan(0);
          expect(i.hint.trim().length).toBeGreaterThan(0);
          // the nudge is not the reason
          expect(i.hint).not.toBe(i.why);
        }
      }
      if (stage.kind === "verdict") {
        expect(stage.items.length).toBeGreaterThanOrEqual(3);
        for (const it of stage.items) {
          expect(it.choices.filter((c) => c.correct), it.id).toHaveLength(1);
          expect(it.choices.length).toBeGreaterThanOrEqual(2);
          expect(it.reasons.filter((r) => r.correct), it.id).toHaveLength(1);
          expect(it.reasons).toHaveLength(4);
          for (const r of it.reasons) expect(r.why.trim().length).toBeGreaterThan(0);
        }
        // written in a fixed order, so the right answer must move about
        expect(variedSlots(stage.items.map((i) => rightAt(i.choices))), "question 1").toBe(true);
        expect(variedSlots(stage.items.map((i) => rightAt(i.reasons))), "question 2").toBe(true);
      }
    }
  });

  it("shows the link any message talks about (UAT 2026-12-28)", () => {
    for (const m of messages(ext)) {
      if (/\blink\b|link below|sign in here|tap here|click here/i.test(m.text)) expect(m.link, m.id).toBeTruthy();
      if (m.link) expect(m.link, m.id).toContain("/"); // a link is a web address with a page
    }
  });

  it("ends with an agent debrief of five questions: four options, exactly one right, every option explained", () => {
    expect(ext.reflection).toHaveLength(5);
    expect(new Set(ext.reflection.map((q) => q.q)).size).toBe(5);
    for (const q of ext.reflection) {
      expect(q.skill.trim().length).toBeGreaterThan(0);
      expect(q.options).toHaveLength(4);
      expect(q.options.filter((o) => o.correct)).toHaveLength(1);
      expect(new Set(q.options.map((o) => o.text)).size).toBe(4);
      for (const o of q.options) expect(o.reason.trim().length).toBeGreaterThan(0);
    }
  });

  it("puts the right debrief answer in different places, never the same slot more than twice (UAT 2026-12-28)", () => {
    const at = ext.reflection.map((q) => rightAt(q.options));
    for (let k = 0; k < 4; k++) expect(at.filter((i) => i === k).length, `slot ${k + 1}`).toBeLessThanOrEqual(2);
    expect(new Set(at).size).toBeGreaterThanOrEqual(3);
  });

  it("never makes the right option the longest one, so it can't be picked by shape", () => {
    const sets: { id: string; opts: readonly { text: string; correct?: boolean }[] }[] = [];
    for (const s of ext.stages) {
      if (s.kind === "response") for (const st of s.steps) sets.push({ id: `${s.id}-${st.id}`, opts: st.options });
      if (s.kind === "forensics" || s.kind === "verdict") for (const it of s.items) sets.push({ id: `${s.id}-${it.id}`, opts: it.reasons });
    }
    ext.reflection.forEach((q, i) => sets.push({ id: `q${i + 1}`, opts: q.options }));
    const rightIsLongest = (opts: (typeof sets)[number]["opts"]) =>
      opts.find((o) => o.correct)!.text.length >= Math.max(...opts.filter((o) => !o.correct).map((o) => o.text.length));
    // A list shown word for word on several items (Case 001's four disguises) has a
    // different right answer each time, so one of them must be the longest somewhere.
    // There, always picking the longest may win once, no more: no better than a guess.
    const listOf = (opts: (typeof sets)[number]["opts"]) => opts.map((o) => o.text).sort().join("\n");
    const shared = new Map<string, string[]>();
    for (const { id, opts } of sets) shared.set(listOf(opts), [...(shared.get(listOf(opts)) ?? []), id]);
    for (const { id, opts } of sets) {
      const group = shared.get(listOf(opts))!;
      if (group.length > 1) continue;
      expect(rightIsLongest(opts), `${id}: the right option is the longest`).toBe(false);
    }
    for (const group of shared.values()) {
      if (group.length < 2) continue;
      const wins = group.filter((id) => rightIsLongest(sets.find((s) => s.id === id)!.opts));
      expect(wins.length, `picking the longest wins on ${wins.join(", ")}`).toBeLessThanOrEqual(1);
    }
  });

  it("covers every skill of the case in the debrief", () => {
    const skills = new Set(ext.reflection.map((q) => q.skill));
    expect(skills.size).toBeGreaterThanOrEqual(3);
  });

  it("uses only addresses the taught rule reads correctly (no two-part endings such as .co.uk)", () => {
    const t = allText(ext);
    const addresses = t.match(/[a-z0-9@.-]+\.(?:com|net|org|co|io|uk|xyz)(?:\/[a-z0-9./-]*)?/gi) ?? [];
    // an extension that reads addresses has plenty to read
    if (ext.stages.some((s) => s.kind === "forensics" || s.kind === "inbox")) expect(addresses.length).toBeGreaterThan(10);
    for (const a of addresses) expect(hasTwoPartEnding(a), a).toBe(false);
    expect(t).not.toMatch(/\.co\.uk|\.org\.uk|\.sch\.uk|\.ac\.uk/i);
  });

  it("follows the copy rules", () => {
    const t = allText(ext);
    expect(t).not.toMatch(/\u2014|\u2013/); // em or en dash
    expect(t).not.toMatch(/£|\$|€|\bprice\b|\bpaid\b/i);
    expect(t).not.toMatch(/helpline|childline|phone number|charity|\bstreak/i);
    expect(t).not.toMatch(/\bfirm\b/i);
    // British spellings
    expect(t).not.toMatch(/\b(color|favorite|organize|realize|recognize|center|mom|apologize)\b/i);
    // the learner is never asked for a real password or real details
    expect(t).not.toMatch(/your real password|type your password here/i);
  });

  it("names itself the way the board and staff do", () => {
    expect(extensionFullTitle(ext)).toBe(`${caseLabel(n)} Extension: ${ext.title}`);
    expect(extensionUnit(n)).toBe(`explorers-m${String(n).padStart(2, "0")}-ext`);
  });
});

describe("Case 001 extension (The Copycat)", () => {
  const ext = EXPLORERS_EXTENSIONS[1];
  it("shows the link a message talks about, owned by the same stranger as its address (UAT 2026-12-28)", () => {
    const st = ext.stages[0];
    if (st.kind !== "inbox") throw new Error("stage 1 is the inbox");
    for (const m of st.messages) {
      if (/link below|sign in here|this link/i.test(m.body)) expect(m.link, m.id).toBeTruthy();
      if (m.link) {
        expect(m.real, `${m.id}: only fakes carry a link`).toBe(false);
        expect(m.link).toContain("/"); // the rule needs a slash to find
        expect(ownerOf(m.link)).toBe(ownerOf(m.address));
      }
    }
  });
  it("puts the right debrief answer in different places, in a fixed order (UAT 2026-12-28)", () => {
    const at = ext.reflection.map((q) => q.options.findIndex((o) => o.correct));
    expect(at).toEqual([1, 2, 0, 3, 1]);
  });
  it("is the approved design", () => {
    expect(extensionFullTitle(ext)).toBe("Case 001 Extension: The Copycat");
    expect(ext.minutes).toBe(15);
    expect(ext.stages.map((s) => s.kind)).toEqual(["inbox", "forensics", "response"]);
  });
  it("tests the four disguises in stage 2", () => {
    const st = ext.stages[1];
    if (st.kind !== "forensics") throw new Error("stage 2 is forensics");
    const right = st.items.filter((i) => !i.real).map((i) => i.reasons.find((r) => r.correct)?.text);
    expect(new Set(right).size).toBe(4);
  });
  it("puts changing the password before reporting in stage 3", () => {
    const st = ext.stages[2];
    if (st.kind !== "response") throw new Error("stage 3 is the response");
    const rightAt = (re: RegExp) => st.steps.findIndex((s) => re.test(s.options.find((o) => o.correct)?.text ?? ""));
    expect(rightAt(/change his pixelplay password/i)).toBe(0);
    expect(rightAt(/report/i)).toBeGreaterThan(rightAt(/two-step/i));
    expect(rightAt(/trusted adult/i)).toBe(st.steps.length - 1);
  });
});

describe("SIREN is she, to match her picture (UAT sheet 14)", () => {
  const FILES = import.meta.glob(["../**/*.ts", "../**/*.tsx", "../../../scripts/wren-voice-scripts/*.mjs", "!./*.test.ts"], { eager: true, query: "?raw", import: "default" }) as Record<string, string>;
  it("on every screen and in every spoken line of the course", () => {
    const wrong = [
      /SIREN[^".\n]*\bhe('s|'ll)?\b(?! and his dad)/, // SIREN ... he (Sam "and his dad" is Sam)
      /SIREN[^".\n]*\. He\b/, // SIREN ... . He
      /\bhis (fingerprints|funnel|own claim form|claim form|midnight clock|three moves|pattern)\b/i,
      /\bbuild his file\b|\bto do with him\b/i,
    ];
    let seen = 0;
    for (const [file, src] of Object.entries(FILES)) {
      if (src.includes("SIREN")) seen++;
      // her own case, where every villain line is about her
      const hers = /(mission02|case02|mission02ext)\.(ts|mjs)$/.test(file);
      for (const w of hers ? wrong : wrong.slice(0, 2)) expect(src.match(w)?.[0] ?? null, file).toBeNull();
    }
    expect(seen).toBeGreaterThan(15);
  });
  it("in the prompt above the lever buttons, which every Case 006 villain shares", () => {
    const runtime = FILES["../phone/PhoneRuntime.tsx"];
    expect(runtime).toContain("Which lever is being pulled");
    expect(runtime).not.toMatch(/\bis he pulling\b/);
  });
});

describe("Case 002 extension (The Golden Ticket)", () => {
  const ext = EXPLORERS_EXTENSIONS[2];
  it("lets the learner tap the fake web address as bait, and names it when the post is done (UAT sheet 14)", () => {
    const st = ext.stages[0];
    if (st.kind !== "spot") throw new Error("stage 1 is a spot stage");
    const web = st.docs[0].lines.find((l) => l.text === "goldenticket-draw.net/claim");
    expect(web).toMatchObject({ tell: true, link: true });
    expect(st.docs[0].link, "not shown a second time, untappable").toBeUndefined();
    // the other five are not enough: the address has to be found too
    const others = st.docs[0].lines.filter((l) => l.tell && l !== web).map((l) => l.id);
    expect(spotDocDone(st, 0, others)).toBe(false);
    expect(spotCount(st, 0, others)).toEqual({ found: 5, of: 6 });
    expect(spotDocDone(st, 0, [...others, web!.id])).toBe(true);
    expect(st.docs[0].done).toMatch(/address/);
  });
  it("has Sam deal with the home address he gave away, and says so at the end (UAT sheet 14)", () => {
    const st = ext.stages[2];
    if (st.kind !== "response") throw new Error("stage 3 is the response");
    expect(st.friendSays).toMatch(/home address/);
    const right = st.steps.find((s) => /home address/.test(s.prompt))!.options.find((o) => o.correct)!;
    expect(right.why).toMatch(/watch for strange post/);
    expect(st.solved).toMatch(/still has his address/);
    expect(st.solved).not.toMatch(/safe/);
  });
});

describe("Case 003 extension (The Long Night)", () => {
  const ext = EXPLORERS_EXTENSIONS[3];
  it("only sends the learner to a note that is on screen (UAT sheet 14)", () => {
    const st = ext.stages[1];
    if (st.kind !== "verdict") throw new Error("stage 2 is a verdict stage");
    for (const it of st.items.filter((i) => /note/.test(i.hint))) {
      const notes = it.choices.filter((c) => c.note).length;
      expect(notes).toBe(1);
      expect(it.hint).toMatch(/One of the keys has a note/);
    }
  });
  it("picks the new email password before it is saved, not after (UAT sheet 14)", () => {
    const st = ext.stages[2];
    if (st.kind !== "response") throw new Error("stage 3 is the response");
    const [first, make] = st.steps;
    expect([first.id, make.id]).toEqual(["first", "make"]);
    expect([first.log, first.options.find((o) => o.correct)!.outcome].join(" ")).not.toMatch(/changed? her email password/);
    expect(make.options.find((o) => o.correct)!.outcome).toMatch(/saves them as her new email password/);
  });
  it("has Priya change the six weak passwords from stage 1 before every door is locked (UAT sheet 14)", () => {
    const [sort, , st] = ext.stages;
    if (sort.kind !== "sort" || st.kind !== "response") throw new Error("stages 1 and 3");
    expect(sort.items.filter((i) => i.bin === "guess")).toHaveLength(6);
    const step = st.steps.find((s) => s.id === "unique")!;
    expect(step.prompt).toMatch(/six weak passwords from stage 1/);
    expect(step.log).toMatch(/six weak ones/);
    expect(st.solved).toMatch(/six weak ones changed/);
  });
});

describe("Case 009 extension (Strings Attached)", () => {
  it("has the account join as long ago as its messages to Ruby go back (UAT sheet 15)", () => {
    const [who, farm] = EXPLORERS_EXTENSIONS[9].stages;
    if (who.kind !== "verdict" || farm.kind !== "sort") throw new Error("stages 1 and 2");
    const weeks = farm.items.filter((i) => i.meta?.includes("sunny_sparrow")).map((i) => Number(i.meta!.match(/WEEK (\d)/)![1]));
    expect([Math.min(...weeks), Math.max(...weeks)]).toEqual([1, 4]);
    expect(who.context!.lines.join(" ")).toMatch(/joined the server a month ago/);
  });
});

describe("Case 011 extension (Double Locked)", () => {
  it("counts forty passwords for forty accounts all the way through, the master key on top (UAT sheet 15)", () => {
    const ext = EXPLORERS_EXTENSIONS[11];
    expect(JSON.stringify(ext)).not.toMatch(/thirty|\b39\b/i);
    const vault = ext.stages[1];
    if (vault.kind !== "verdict") throw new Error("stage 2 is a verdict stage");
    expect(vault.context!.lines[0]).toMatch(/forty accounts/);
    expect(vault.items.map((i) => i.evidence!.meta)).toEqual(["SLOT 1 · THE MASTER KEY", "SLOT 2 · THE FORTY PASSWORDS", "SLOT 3 · WHERE THEY LIVE"]);
    expect(vault.solved).toMatch(/forty different passwords/);
  });
});
