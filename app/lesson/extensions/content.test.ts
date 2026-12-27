import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { EXTENSIONS, EXTENSION_WEEKS, extensionFor, extensionHref, extensionStaffName } from "./index";
import type { HeroesExtension } from "./types";

/* Every Cyber Heroes week extension has the same shape, so Week 2..20 is one
 * content file plus one registry line, and this test holds each new file to
 * it: a spoken opener, three challenges on three DIFFERENT engines (each with
 * a spoken instruction and a spoken payoff, every answer taught), a reflection
 * of exactly five questions (four options, one right, a spoken reason on every
 * option), a spoken finish, and the house copy rules. */

const DIR = path.join(process.cwd(), "app", "lesson", "extensions");

function allText(ext: HeroesExtension): string {
  return JSON.stringify(ext);
}

function spokenLines(ext: HeroesExtension): string[] {
  const out: string[] = [];
  const walk = (v: unknown) => {
    if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === "object") {
      for (const [k, val] of Object.entries(v)) {
        if (k === "lines" && Array.isArray(val)) out.push(...(val as string[]));
        else walk(val);
      }
    }
  };
  walk(ext);
  return out;
}

describe("extension registry", () => {
  it("registers every extension content file, under its own week", () => {
    const files = readdirSync(DIR).filter((f) => /^week\d+\.ts$/.test(f));
    const weeks = files.map((f) => Number(f.match(/\d+/)![0])).sort((a, b) => a - b);
    expect(EXTENSION_WEEKS).toEqual(weeks);
    for (const w of EXTENSION_WEEKS) expect(EXTENSIONS[w].week).toBe(w);
  });

  it("links and names each extension", () => {
    expect(extensionHref(1)).toBe("/lesson/1/extension");
    expect(extensionStaffName(1)).toBe("Week 1: The Raccoon's Rematch");
    expect(extensionFor(99)).toBeNull();
  });
});

describe.each(EXTENSION_WEEKS.map((w) => [w, extensionFor(w) as HeroesExtension] as const))(
  "Week %i extension",
  (week, ext) => {
    it("has a spoken offer, opener and finish", () => {
      expect(ext.offer.narration.lines.length).toBeGreaterThan(1);
      expect(ext.opener.type).toBe("threat");
      expect(ext.opener.raccoonLine.trim()).not.toBe("");
      expect(ext.opener.narration.lines.length).toBeGreaterThan(2);
      expect(ext.finish.narration.lines.length).toBeGreaterThan(1);
      expect(ext.finish.line.trim()).not.toBe("");
      expect(ext.powers.length).toBeGreaterThan(0);
    });

    it("has exactly three challenges, each on a different engine, each with a spoken instruction and payoff", () => {
      expect(ext.challenges).toHaveLength(3);
      const engines = ext.challenges.map((c) => c.screen.type);
      expect(new Set(engines).size).toBe(3);
      for (const c of ext.challenges) {
        expect(c.label.trim()).not.toBe("");
        expect(c.screen.narration?.lines.length ?? 0).toBeGreaterThan(1);
        expect(c.screen.completeNarration?.lines.length ?? 0).toBeGreaterThan(0);
      }
    });

    it("teaches every answer in every challenge (a spoken reason on both sides)", () => {
      for (const { screen } of ext.challenges) {
        if (screen.type === "weakSorter") {
          const ids = new Set(screen.reasons.map((r) => r.id));
          for (const it of screen.items) {
            expect(ids.has(it.reasonId)).toBe(true);
            expect(it.explanation.trim()).not.toBe("");
            expect(it.why?.trim()).toBeTruthy();
          }
        }
        if (screen.type === "passcodeForge") {
          for (const r of screen.rounds) {
            expect(r.options).toHaveLength(3);
            expect(r.options.filter((o) => o.isStrong)).toHaveLength(1);
            expect(r.readAloud?.trim()).toBeTruthy();
            for (const o of r.options) {
              if (o.isStrong) expect(o.why?.trim()).toBeTruthy();
              else expect(o.explanation.trim()).not.toBe("");
            }
          }
        }
        if (screen.type === "replyCards") {
          for (const r of screen.rounds) {
            expect(r.replies.length).toBeGreaterThanOrEqual(3);
            expect(r.replies.some((o) => o.isSafe)).toBe(true);
            expect(r.replies.some((o) => !o.isSafe)).toBe(true);
            expect(r.readAloud?.trim()).toBeTruthy();
            for (const o of r.replies) {
              if (o.isSafe) expect(o.why?.trim()).toBeTruthy();
              else expect(o.explanation.trim()).not.toBe("");
            }
          }
        }
      }
    });

    it("ends with a reflection of exactly five questions: four options, one right, a reason on every option", () => {
      expect(ext.reflectionIntro.narration.lines.length).toBeGreaterThan(1);
      expect(ext.reflection).toHaveLength(5);
      expect(new Set(ext.reflection.map((q) => q.prompt)).size).toBe(5);
      for (const q of ext.reflection) {
        expect(q.type).toBe("quickCheck");
        expect(q.mode).toBe("recall");
        expect(q.power.trim()).not.toBe("");
        expect(q.choices).toHaveLength(4);
        expect(q.choices.filter((c) => c.isCorrect)).toHaveLength(1);
        expect(new Set(q.choices.map((c) => c.text)).size).toBe(4);
        for (const c of q.choices) expect(c.why.trim().length).toBeGreaterThan(10);
        // A reason never opens with the lead the voice already says.
        for (const c of q.choices) expect(c.why).not.toMatch(/^(That's right|Not quite|Yes\b|Right\b|No\b)/);
      }
    });

    it("follows the copy rules", () => {
      const t = allText(ext);
      expect(t).not.toMatch(/\u2014/); // em-dash
      expect(t).not.toMatch(/£|\bprice\b|\bfree\b/i);
      expect(t).not.toMatch(/helpline|childline|charity|phone number/i);
      expect(t).not.toMatch(/\b(color|favorite|behavior|center|realize|practice it)\b/i); // British spelling
      expect(t).not.toMatch(/\b(star|stars|badge|sticker|XP|points)\b/); // it never counts
      expect(t).not.toMatch(/real password/i); // only pretend passwords
    });

    it("keeps every spoken line recorder-safe and within the voice rules", () => {
      const src = readFileSync(path.join(DIR, `week${week}.ts`), "utf8");
      // A comment inside a lines array is read aloud by the recorder.
      for (const m of src.matchAll(/lines:\s*\[([\s\S]*?)\]/g)) expect(m[1]).not.toMatch(/\/\/|\/\*/);
      for (const line of spokenLines(ext)) {
        const words = line.replace(/\[[^\]]*\]/g, "").trim().split(/\s+/);
        for (const sentence of line.replace(/\[[^\]]*\]/g, "").split(/[.!?]+/)) {
          expect(sentence.trim().split(/\s+/).filter(Boolean).length).toBeLessThanOrEqual(18);
          // At most one CAPS emphasis word per sentence.
          expect((sentence.match(/\b[A-Z]{3,}\b/g) ?? []).length).toBeLessThanOrEqual(1);
        }
        expect(words.length).toBeGreaterThan(0);
        // "Cyber Hero" opens its sentence.
        expect(line).not.toMatch(/[a-z,] Cyber Hero/);
      }
    });
  },
);
