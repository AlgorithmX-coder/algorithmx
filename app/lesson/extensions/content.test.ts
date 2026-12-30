import { describe, expect, it } from "vitest";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { EXTENSIONS, EXTENSION_WEEKS, extensionFor, extensionHref, extensionStaffName } from "./index";
import { CHALLENGE_ENGINES, type HeroesExtension } from "./types";
import { getWeekContent } from "../weekContent";

/* Every Cyber Heroes week extension has the same shape, so Week 2..20 is one
 * content file plus one registry line, and this test holds each new file to
 * it: a spoken opener, three challenges on three DIFFERENT engines (each with
 * a spoken instruction and a spoken payoff, every answer taught), a reflection
 * of exactly five questions (four options, one right, a spoken reason on every
 * option, the right one never in the same slot more than twice), a spoken
 * finish, every spoken block recorded, and the house copy rules
 * (extensions-design-standard rules 2, 8, 10, 15, 29, 30 and 32). */

const DIR = path.join(process.cwd(), "app", "lesson", "extensions");
const VOICE_DIR = path.join(process.cwd(), "public", "audio", "voice");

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

/* The recorder's own view of every clip an extension needs: "<file> <source>"
   per block, the same scan and hashing that records them (--keys needs no
   API key and writes nothing). A checker that finds nothing must fail, never
   pass, so an empty list for a registered extension is an error below. */
let keysCache: Map<string, string[]> | null = null;
let keysWhy = "";
function clipsBySource(): Map<string, string[]> {
  if (keysCache) return keysCache;
  const map = new Map<string, string[]>();
  // On a busy build machine the recorder sometimes cannot be started at all.
  // Ask again, with a pause, and never remember an empty answer. keysWhy
  // says what went wrong if every try fails.
  for (let attempt = 0; attempt < 8 && map.size === 0; attempt++) {
    if (attempt > 0) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 4000);
    const r = spawnSync(process.execPath, ["scripts/elevenlabs-generate-narration.mjs", "--keys"], {
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
    });
    for (const line of (r.stdout ?? "").split("\n")) {
      const m = line.trim().match(/^([0-9a-f]{16}\.mp3)\s+(\S+)$/);
      if (!m) continue;
      const list = map.get(m[2]) ?? [];
      list.push(m[1]);
      map.set(m[2], list);
    }
    if (map.size === 0) {
      keysWhy = `status ${r.status}, signal ${r.signal}, error ${r.error?.message ?? "none"}, stderr: ${(r.stderr ?? "").slice(-400)}`;
    }
  }
  if (map.size > 0) keysCache = map;
  return map;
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
      // The offer names the next week, unless there is no next week (the last
      // week of the course): then it must never mention one.
      const offer = ext.offer.narration.lines.join(" ");
      if (getWeekContent(week + 1)) expect(offer).toContain(`Week ${week + 1}`);
      else expect(offer).not.toMatch(new RegExp(`Week\\s*${week + 1}\\b`, "i"));
      expect(ext.opener.type).toBe("threat");
      expect(ext.opener.raccoonLine.trim()).not.toBe("");
      // The opener's title is also its name on the resume card ("Last time you were on ...").
      expect(ext.title.endsWith(`: ${ext.opener.title}`)).toBe(true);
      expect(ext.opener.narration.lines.length).toBeGreaterThan(2);
      expect(ext.finish.narration.lines.length).toBeGreaterThan(1);
      expect(ext.finish.line.trim()).not.toBe("");
      expect(ext.powers).toHaveLength(5);
      expect(ext.title.startsWith(`Week ${week} Power-Up: `)).toBe(true);
      expect(ext.shortTitle).toBe(`Week ${week} Power-Up`);
    });

    it("has exactly three challenges, each on a different known engine, each with a spoken instruction and payoff", () => {
      expect(ext.challenges).toHaveLength(3);
      const engines = ext.challenges.map((c) => c.screen.type);
      expect(new Set(engines).size).toBe(3);
      for (const c of ext.challenges) {
        expect(CHALLENGE_ENGINES as readonly string[]).toContain(c.screen.type);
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
        if (screen.type === "vaultDrop") {
          expect(screen.items.some((i) => i.isPrivate)).toBe(true);
          expect(screen.items.some((i) => !i.isPrivate)).toBe(true);
          expect(new Set(screen.items.map((i) => i.id)).size).toBe(screen.items.length);
          for (const i of screen.items) {
            expect(i.explanation.trim()).not.toBe("");
            expect(i.why?.trim()).toBeTruthy();
            expect(i.why).not.toBe(i.explanation);
          }
        }
        if (screen.type === "usernameBuilder") {
          const slotIds = new Set(screen.slots.map((s) => s.id));
          for (const p of screen.parts) {
            expect(slotIds.has(p.slotId)).toBe(true);
            // A part is either safe (with a spoken reason) or a trap (with its teach).
            if (p.trap) expect(p.trap.trim()).not.toBe("");
            else expect(p.why?.trim()).toBeTruthy();
          }
          for (const s of screen.slots) {
            const tray = screen.parts.filter((p) => p.slotId === s.id);
            expect(tray.some((p) => !p.trap)).toBe(true);
            expect(tray.some((p) => p.trap)).toBe(true);
          }
        }
        if (screen.type === "requestInspector") {
          expect(screen.requests.some((r) => r.isNosy)).toBe(true);
          expect(screen.requests.some((r) => !r.isNosy)).toBe(true);
          for (const r of screen.requests) {
            expect(r.zones).toHaveLength(4);
            expect(r.verdictNote.trim()).not.toBe("");
            expect(r.why?.trim()).toBeTruthy();
            // A fair form shows no red clue; a nosy one shows at least one.
            if (r.isNosy) expect(r.zones.some((z) => z.isRedFlag)).toBe(true);
            else expect(r.zones.some((z) => z.isRedFlag)).toBe(false);
            for (const z of r.zones) expect(z.note.trim()).not.toBe("");
          }
        }
        if (screen.type === "popupPanic") {
          expect(screen.skin).toBe("request");
          expect(screen.popups.some((p) => p.isRedFlag !== false)).toBe(true);
          expect(screen.popups.some((p) => p.isRedFlag === false)).toBe(true);
          for (const p of screen.popups) {
            expect(p.body?.trim()).toBeTruthy();
            expect(p.whyTrick.trim()).not.toBe("");
          }
        }
        if (screen.type === "clueStamper") {
          const real = screen.cases.filter((c) => c.clues.every((k) => !k.isRedFlag));
          expect(real.length).toBeGreaterThan(0);
          expect(real.length).toBeLessThan(screen.cases.length);
          for (const c of screen.cases) {
            expect(c.clues.map((k) => k.id).sort()).toEqual(["how", "what", "when", "who"]);
            expect(c.readAloud.trim()).not.toBe("");
            expect(c.rightWhy.trim()).not.toBe("");
            for (const k of c.clues) {
              expect(k.teach.trim()).not.toBe("");
              // The read-aloud names every clue the board shows.
              expect(c.readAloud.toLowerCase()).toContain(k.evidence.replace(/^[^:]*:\s*/, "").toLowerCase().replace(/[!?]/g, ""));
            }
          }
        }
        if (screen.type === "nameTagCheck") {
          const real = screen.cases.filter((c) => c.chunks.every((k) => !k.isWrong));
          expect(real.length).toBeGreaterThan(0);
          expect(real.length).toBeLessThan(screen.cases.length);
          for (const c of screen.cases) {
            expect(c.chunks).toHaveLength(c.realChunks.length);
            expect(c.readAloud.trim()).not.toBe("");
            expect(c.rightWhy.trim()).not.toBe("");
            c.chunks.forEach((k, i) => {
              expect(k.teach.trim()).not.toBe("");
              // A piece is marked wrong exactly when it differs from the real one above it.
              expect(k.isWrong).toBe(k.text !== c.realChunks[i]);
            });
            // The read never spells an address (a lookalike cannot be heard).
            expect(c.readAloud).not.toMatch(/@/);
          }
        }
        if (screen.type === "firewallBuilder") {
          expect(screen.bricks.some((b) => b.good)).toBe(true);
          expect(screen.bricks.some((b) => !b.good)).toBe(true);
          expect(new Set(screen.bricks.map((b) => b.id)).size).toBe(screen.bricks.length);
          for (const b of screen.bricks) {
            expect(b.text.trim().split(/\s+/).length).toBeLessThanOrEqual(5);
            expect(b.readAloud.trim()).not.toBe("");
            expect(b.why.trim()).not.toBe("");
            expect(b.whyWrong.trim()).not.toBe("");
            expect(b.why).not.toBe(b.whyWrong);
          }
        }
        if (screen.type === "stringsAttached") {
          const fair = screen.offers.filter((o) => o.wants === "nothing");
          // Boards of three, each dealt at least one fair offer.
          expect(fair.length).toBeGreaterThanOrEqual(Math.ceil(screen.offers.length / 3));
          expect(fair.length).toBeLessThan(screen.offers.length);
          for (const o of screen.offers) {
            expect(o.readAloud.trim()).not.toBe("");
            expect(o.why.trim()).not.toBe("");
            expect(o.nudge.trim()).not.toBe("");
            expect(o.why).not.toBe(o.nudge);
          }
        }
        if (screen.type === "chatSimulator") {
          for (const g of screen.choices) {
            expect(g.triggerAfterMessage).toBeGreaterThanOrEqual(0);
            expect(g.triggerAfterMessage).toBeLessThan(screen.messages.length);
            expect(g.options.length).toBeGreaterThanOrEqual(2);
            expect(g.options.some((o) => o.isSafe)).toBe(true);
            expect(g.options.some((o) => !o.isSafe)).toBe(true);
            for (const o of g.options) expect(o.feedback.trim()).not.toBe("");
          }
        }
        if (screen.type === "oddsJar") {
          expect(new Set(screen.rounds.map((r) => r.id)).size).toBe(screen.rounds.length);
          for (const r of screen.rounds) {
            expect(r.readAloud.trim()).not.toBe("");
            expect(r.why.trim()).not.toBe("");
            expect(r.opens).toBeGreaterThan(0);
            expect(r.cards).toHaveLength(3);
            expect(r.cards.filter((c) => c.isTrue)).toHaveLength(1);
            // Every fib teaches its own reason; the true card speaks the round's why.
            for (const c of r.cards) if (!c.isTrue) expect(c.whyWrong.trim()).not.toBe("");
          }
        }
        if (screen.type === "truePriceLever") {
          expect(screen.deals.some((d) => d.rightMove === "buy")).toBe(true);
          expect(screen.deals.some((d) => d.rightMove === "walk")).toBe(true);
          for (const d of screen.deals) {
            expect(d.readAloud.trim()).not.toBe("");
            expect(d.why.trim()).not.toBe("");
            expect(d.teach.body.trim()).not.toBe("");
            expect(d.why).not.toBe(d.teach.body);
            // The stamp agrees with the right move, and a fair deal costs what its tag says.
            expect(d.stamp === "FAIR!").toBe(d.rightMove === "buy");
            if (d.rightMove === "buy") expect(d.trueCost).toBe(d.advertised);
            else expect(d.receipt.some((l) => l.bad)).toBe(true);
          }
        }
        if (screen.type === "chooseYourPath") {
          // Only the device presentation, with every moment read aloud.
          expect(screen.presentation).toBe("device");
          expect(screen.speakScenarios).toBe(true);
          for (const sc of screen.scenarios) {
            expect(sc.setup.trim()).not.toBe("");
            expect(sc.choices).toHaveLength(2);
            expect(sc.choices.filter((c) => c.isSafe)).toHaveLength(1);
            for (const c of sc.choices) expect(c.consequence.trim()).not.toBe("");
            expect(sc.wrongTitle?.trim()).toBeTruthy();
            expect(sc.wrongTip?.trim()).toBeTruthy();
          }
        }
        if (screen.type === "undoTest") {
          expect(new Set(screen.rounds.map((r) => r.id)).size).toBe(screen.rounds.length);
          for (const r of screen.rounds) {
            expect(r.readAloud.trim()).not.toBe("");
            expect(r.why.trim()).not.toBe("");
            expect(r.friends.length).toBeGreaterThan(0);
            expect(r.cards).toHaveLength(3);
            expect(r.cards.filter((c) => c.isTrue)).toHaveLength(1);
            for (const c of r.cards) if (!c.isTrue) expect(c.whyWrong.trim()).not.toBe("");
          }
        }
        if (screen.type === "askRing") {
          // At least one round ends in POST and one is kept off the internet.
          expect(screen.rounds.some((r) => r.friends.every((f) => f.noMove !== "dontPost"))).toBe(true);
          expect(screen.rounds.some((r) => r.friends.some((f) => f.noMove === "dontPost"))).toBe(true);
          for (const r of screen.rounds) {
            expect(r.readAloud.trim()).not.toBe("");
            expect(r.why.trim()).not.toBe("");
            for (const f of r.friends) {
              expect(f.readAloud.trim()).not.toBe("");
              // A no names its hero move and teaches both sides.
              if (f.answer === "no") {
                expect(f.noMove).toBeTruthy();
                expect(f.why?.trim()).toBeTruthy();
                expect(f.whyWrong?.trim()).toBeTruthy();
              }
            }
          }
        }
        if (screen.type === "believeOMeter") {
          // Every answer is a stop on its own skin's dial, taught on both sides.
          const stops = screen.skin === "doors" ? ["justMe", "friends", "school", "everyone"] : ["real", "hmm", "noway"];
          for (const o of screen.offers) {
            expect(stops).toContain(o.answer);
            expect(o.readAloud.trim()).not.toBe("");
            expect(o.why.trim()).not.toBe("");
            expect(o.whyWrong.trim()).not.toBe("");
          }
        }
      }
    });

    it("only asks people who are in the photo, and never says there is no time when the caption gives one", () => {
      for (const { screen } of ext.challenges) {
        if (screen.type === "askRing") {
          for (const r of screen.rounds) {
            for (const f of r.friends) {
              expect(r.caption, `${r.id} caption`).toContain(f.name);
              expect(r.readAloud, `${r.id} read-aloud`).toContain(f.name);
            }
          }
        }
        if (screen.type === "clueStamper" && /when/i.test(screen.rowLabels?.how ?? "")) {
          for (const c of screen.cases) {
            if (c.clues.find((k) => k.id === "how")?.isRedFlag) continue;
            expect(c.pitch, `${c.id} caption`).not.toMatch(/\b(morning|afternoon|evening|night|today|tomorrow|yesterday|week|weekend|hours?|minutes?|o'clock|\w+day|same time)\b/i);
          }
        }
      }
    });

    it("ends with a reflection of exactly five questions: four options, one right, a reason on every option", () => {
      expect(ext.reflectionIntro.narration.lines.length).toBeGreaterThan(1);
      expect(ext.reflection).toHaveLength(5);
      expect(new Set(ext.reflection.map((q) => q.prompt)).size).toBe(5);
      // One question per power, in the powers' order.
      expect(ext.reflection.map((q) => q.power)).toEqual(ext.powers.map((p) => p.label));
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
        // Distractors are about as long as the right answer (rule 15).
        const right = q.choices.find((c) => c.isCorrect)!.text.length;
        for (const c of q.choices) expect(c.text.length).toBeLessThanOrEqual(right * 2 + 6);
      }
    });

    it("never keeps the right reflection answer in the same slot more than twice in five", () => {
      const slots = ext.reflection.map((q) => q.choices.findIndex((c) => c.isCorrect));
      const counts = new Map<number, number>();
      for (const s of slots) counts.set(s, (counts.get(s) ?? 0) + 1);
      for (const n of counts.values()) expect(n).toBeLessThanOrEqual(2);
    });

    it("follows the copy rules", () => {
      const t = allText(ext);
      // Each check reports the offending words, not the whole file.
      const found = (re: RegExp) => t.match(re)?.[0] ?? null;
      expect(found(/\u2014/)).toBeNull(); // em-dash
      // No money. A symbol on its own is fine ("Ab3$" is a pretend password).
      expect(found(/[£$€]\s?\d|\bprice\b|\bfree\b|\bpounds?\b|\bpence\b/i)).toBeNull();
      expect(found(/helpline|childline|charity|phone number/i)).toBeNull();
      // No digits that could read as a phone number: no long digit runs, no
      // emergency or service numbers.
      expect(found(/(?:\d[\s-]?){7,}/)).toBeNull();
      expect(found(/\b(999|911|111|0800|0808|116 ?123)\b/)).toBeNull();
      expect(found(/streak/i)).toBeNull(); // banned in children's copy
      expect(found(/\b(color|colors|favorite|favorites|behavior|center|realize|practice it|mom|learned)\b/i)).toBeNull(); // British spelling
      expect(found(/\b(star|stars|badge|sticker|XP|points)\b/)).toBeNull(); // it never counts
      expect(found(/real password/i)).toBeNull(); // only pretend passwords
      expect(found(/\bfirm\b/i)).toBeNull();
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

    it("has every spoken block recorded: a clip on disk and in the manifest", () => {
      const files = clipsBySource().get(`extensions/week${week}.ts`) ?? [];
      expect(files.length, `the recorder found no blocks for this extension (${keysWhy})`).toBeGreaterThan(20);
      const manifest = JSON.parse(readFileSync(path.join(VOICE_DIR, "manifest.json"), "utf8")) as {
        entries: { file: string }[];
      };
      const inManifest = new Set(manifest.entries.map((e) => path.basename(e.file)));
      const missing = files.filter((f) => !existsSync(path.join(VOICE_DIR, f)) || !inManifest.has(f));
      expect(missing, "unrecorded clips (run the narration recorder with --ext)").toEqual([]);
      // The first call scans the whole course for its clip names: seconds on a busy machine.
    }, 60_000);
  },
);
