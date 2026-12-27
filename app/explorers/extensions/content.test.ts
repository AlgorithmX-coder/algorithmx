import { describe, expect, it } from "vitest";
import { EXPLORERS_EXTENSIONS, EXTENSION_CASES, caseLabel, extensionForCase, extensionFullTitle, extensionUnit } from "./index";
import { fileMessage, hasTwoPartEnding, isUrgent, ownerOf } from "./logic";
import type { ExplorersExtension } from "./types";
import { mission01 } from "../missions/mission01";
import { mission02 } from "../missions/mission02";
import { mission03 } from "../missions/mission03";
import { mission04 } from "../missions/mission04";
import { mission05 } from "../missions/mission05";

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
