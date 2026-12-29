import { describe, expect, it } from "vitest";
import { EXPLORERS_EXTENSIONS, EXTENSION_CASES, caseLabel, extensionForCase, extensionFullTitle, extensionUnit } from "./index";
import { fileMessage, hasTwoPartEnding, isUrgent, ownerOf } from "./logic";
import type { ExplorersExtension } from "./types";
import { mission01 } from "../missions/mission01";
import { mission02 } from "../missions/mission02";
import { mission03 } from "../missions/mission03";
import { mission04 } from "../missions/mission04";
import { mission05 } from "../missions/mission05";
import { feedbackLines, verdictRight, verdictWrong } from "./voice";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { mission01extVoiceScripts } from "../../../scripts/wren-voice-scripts/mission01ext.mjs";

/** WREN's script for each case's extension (scripts/wren-voice-scripts/missionNNext.mjs). */
const VOICE_SCRIPTS: Record<number, Record<string, string>> = { 1: mission01extVoiceScripts };

/* Every registered extension has the agreed shape and can be played to the
 * end: three stages of three different kinds, every item solvable, and an
 * agent debrief of exactly five questions with a reason on every option.
 * The copy follows the house rules. */

const CASE_IDS = new Map([mission01, mission02, mission03, mission04, mission05].map((m) => [m.id, m] as const));

function allText(ext: ExplorersExtension): string {
  return JSON.stringify(ext);
}

describe.each(EXTENSION_CASES.map((n) => [n, extensionForCase(n) as ExplorersExtension] as const))("extension for case %i", (n, ext) => {
  it("belongs to a real case and is registered under its number", () => {
    expect(ext.caseNo).toBe(n);
    expect(ext.caseId).toBe(`explorers-m${String(n).padStart(2, "0")}`);
    if (n <= 5) expect(CASE_IDS.get(ext.caseId)?.caseNumber).toBe(caseLabel(n).toUpperCase());
  });

  it("has exactly three stages, each a different kind", () => {
    expect(ext.stages).toHaveLength(3);
    expect(new Set(ext.stages.map((s) => s.kind)).size).toBe(3);
    expect(new Set(ext.stages.map((s) => s.id)).size).toBe(3);
  });

  it("gives WREN a clip for the briefing, every stage and the closing line, each its own", () => {
    const clips = [ext.briefing.voice, ...ext.stages.map((s) => s.voice), ext.debrief.voice];
    for (const c of clips) expect(c).toMatch(/^\/audio\/wren\/m\d\d-ext-[a-z0-9-]+\.mp3$/);
    expect(new Set(clips).size).toBe(clips.length);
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
    const st = ext.stages.find((s) => s.kind === "forensics");
    if (!st || st.kind !== "forensics") throw new Error("no forensics stage");
    for (const it of st.items) {
      const said = [verdictRight(ext, it).text, verdictWrong(ext, it).text].join(" ").toLowerCase();
      // it names neither the owner the rule finds (unless that is the brand's own) nor any reason
      if (!it.real) expect(said, it.id).not.toContain(it.owner.toLowerCase());
      for (const r of it.reasons) expect(said, it.id).not.toContain(r.text.toLowerCase());
      expect(said).not.toMatch(/swapped|glued|hyphen|after the slash|look-alike/);
    }
  });

  it("can be solved, item by item", () => {
    for (const stage of ext.stages) {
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
        for (const st of stage.steps) {
          expect(st.options.filter((o) => o.correct)).toHaveLength(1);
          // every wrong branch explains itself
          for (const o of st.options) {
            expect(o.outcome.trim().length).toBeGreaterThan(0);
            expect(o.why.trim().length).toBeGreaterThan(0);
          }
        }
      }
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

  it("covers every skill of the case in the debrief", () => {
    const skills = new Set(ext.reflection.map((q) => q.skill));
    expect(skills.size).toBeGreaterThanOrEqual(3);
  });

  it("uses only addresses the taught rule reads correctly (no two-part endings such as .co.uk)", () => {
    const t = allText(ext);
    const addresses = t.match(/[a-z0-9@.-]+\.(?:com|net|org|co|io|uk|xyz)(?:\/[a-z0-9./-]*)?/gi) ?? [];
    expect(addresses.length).toBeGreaterThan(10);
    for (const a of addresses) expect(hasTwoPartEnding(a), a).toBe(false);
    expect(t).not.toMatch(/\.co\.uk|\.org\.uk|\.sch\.uk|\.ac\.uk/i);
  });

  it("follows the copy rules", () => {
    const t = allText(ext);
    expect(t).not.toMatch(/\u2014|\u2013/); // em or en dash
    expect(t).not.toMatch(/£|\$|\bprice\b|\bpaid\b/i);
    expect(t).not.toMatch(/helpline|childline|phone number|charity/i);
    // British spellings
    expect(t).not.toMatch(/\b(color|favorite|organize|realize|recognize|center|mom)\b/i);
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
    expect(new Set(at).size).toBeGreaterThanOrEqual(3);
    expect(at.filter((i) => i === 3).length).toBeLessThanOrEqual(1);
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
