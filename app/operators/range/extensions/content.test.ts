import { describe, expect, it } from "vitest";
import { DEBRIEF_MINUTES, EXTENSIONS, EXTENSION_MODULES, REFLECT_MINUTES, extensionFor } from "./index";
import { CURRICULUM } from "../curriculum";
import { markAnswer, markBuckets, markCompose, markLog, markOrder, noteLines, probeAnswer, probeReveal, probeStart, reflectionScore, reveal } from "./marking";
import type { ExtensionDef, ExtensionPart } from "./types";

/* Every registered extension is playable to the end: each part has a right
 * answer the marking accepts, ids are unique, and the copy follows the house
 * rules (no em-dashes, never "firm", no currency). The checks of the
 * extension standard that can be automated run on every extension: five
 * reflection questions, the right answer not parked in one slot, two hints on
 * every part, counts in the copy that match the data, "(Leave it out...)"
 * options that print nothing, log rules that exist, and minutes that add up. */

/** Every piece of copy in the extension, one string each. */
function allStrings(v: unknown): string[] {
  if (typeof v === "string") return [v];
  if (Array.isArray(v)) return v.flatMap(allStrings);
  if (v && typeof v === "object") return Object.values(v).flatMap(allStrings);
  return [];
}

/* Module 1's options were written with the right answer first, and each
 * learner sees them in a kept shuffled order. Its saved reflection answers
 * and note picks are option numbers, so reordering them now would move
 * finished and part-done accounts' answers onto other options. Every later
 * extension places the right answer by hand (standard, rule 10). */
const SLOTS_FIXED_BEFORE_RULE_10 = new Set([1]);

/* ---------- counts stated in the copy ---------- */

const NUMBER_WORDS: Record<string, number> = { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
/* A number word straight after one of these is a name or a place ("night
 * two", "stage three"), not a count. */
const NOT_A_COUNT_AFTER = /\b(night|nights|stage|module|week|day|step|evening|phase|part|question|round|line|attempt|member|account|test|of)\s+$/i;

/** Every count the copy states ("Eight things", "Two of your picks"), as numbers. */
export function statedCounts(text: string): number[] {
  const out: number[] = [];
  const re = /\b(two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b(?!-)/gi;
  for (const m of text.matchAll(re)) {
    const before = text.slice(0, m.index);
    if (NOT_A_COUNT_AFTER.test(before)) continue;
    out.push(NUMBER_WORDS[m[1].toLowerCase()]);
  }
  return out;
}

/** The counts a part's own copy may state: how many items it has, and how they split. */
function partCounts(p: ExtensionPart): number[] {
  switch (p.kind) {
    case "buckets":
      return [p.items.length, ...(["in", "out", "ask"] as const).map((b) => p.items.filter((it) => it.bucket === b).length)];
    case "pick":
      return [p.options.length];
    case "pickAll":
      return [p.options.length, p.options.filter((o) => o.correct).length, p.options.filter((o) => !o.correct).length];
    case "log": {
      const slips = p.lines.filter((l) => l.rule);
      return [p.lines.length, slips.length, p.lines.length - slips.length, p.rules.length, ...p.rules.map((r) => slips.filter((l) => l.rule === r).length)];
    }
    case "order":
      return [p.cards.length];
    case "compose":
      return [p.slots.length, p.slots.filter((s) => s.options.some((o) => o.leaveOut)).length];
    case "answer":
      return [p.docs.length, p.accept.length];
    case "probe":
      return [p.fields.length, p.replies.filter((r) => r.needed).length, ...p.fields.map((f) => f.options.length)];
  }
}

function partCopy(p: ExtensionPart): string[] {
  const own: string[] = [p.title, p.hints[0], p.hints[1]];
  if ("prompt" in p) own.push(p.prompt);
  if ("solved" in p) own.push(p.solved);
  return own;
}

describe.each(EXTENSION_MODULES.map((n) => [n, extensionFor(n) as ExtensionDef] as const))("extension for module %i", (n, ext) => {
  const parts = ext.stages.flatMap((s) => s.parts);

  it("belongs to a real module and is registered under its number", () => {
    expect(ext.moduleNo).toBe(n);
    expect(CURRICULUM.some((m) => m.no === n)).toBe(true);
  });

  it("has unique part ids inside each stage, and every part can be solved", () => {
    for (const stage of ext.stages) {
      const ids = stage.parts.map((p) => p.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const p of stage.parts) {
        if (p.kind === "buckets") expect(markBuckets(p.items, reveal.buckets(p.items)).solved).toBe(true);
        if (p.kind === "pick") expect(p.options.filter((o) => o.correct)).toHaveLength(1);
        if (p.kind === "pickAll") expect(p.options.some((o) => o.correct)).toBe(true);
        if (p.kind === "log") {
          expect(p.lines.some((ln) => ln.rule)).toBe(true);
          expect(p.lines.some((ln) => !ln.rule)).toBe(true);
          expect(markLog(p.lines, reveal.log(p.lines)).solved).toBe(true);
        }
        if (p.kind === "order") {
          expect(p.cards.map((c) => c.step).sort()).toEqual(p.cards.map((_, i) => i));
          expect(markOrder(p.cards, reveal.order(p.cards)).solved).toBe(true);
        }
        if (p.kind === "compose") {
          for (const s of p.slots) expect(s.options.filter((o) => o.correct)).toHaveLength(1);
          expect(markCompose(p.slots, reveal.compose(p.slots)).solved).toBe(true);
        }
        if (p.kind === "answer") {
          expect(p.docs.length).toBeGreaterThan(0);
          for (const d of p.docs) expect(d.lines.length, d.title).toBeGreaterThan(0);
          expect(new Set(p.docs.map((d) => d.title)).size).toBe(p.docs.length);
          for (const a of p.accept) expect(markAnswer(p, a), a).toEqual({ state: "right" });
          // A likely mistake gets its own note, never a pass.
          for (const near of p.near) expect(markAnswer(p, near.answer).state, near.answer).toBe("near");
          expect(markAnswer(p, "").state).toBe("blank");
        }
        if (p.kind === "probe") {
          const keys = p.fields.map((f) => f.key);
          for (const f of p.fields) {
            expect(f.options.length, f.key).toBeGreaterThanOrEqual(2);
            expect(new Set(f.options).size, f.key).toBe(f.options.length);
          }
          p.replies.forEach((r, i) => {
            for (const [k, v] of Object.entries(r.when)) {
              expect(keys, `reply ${i}`).toContain(k);
              expect(p.fields.find((f) => f.key === k)?.options, `reply ${i}`).toContain(v);
            }
            // Every reply can be reached: changing only what it names lands on it.
            expect(probeAnswer(p, { ...probeStart(p), ...r.when }), `reply ${i} (${r.title})`).toBe(i);
            expect(r.note.trim().length, `reply ${i}`).toBeGreaterThan(0);
            expect(r.needed && r.blocked, `reply ${i}`).toBeFalsy();
          });
          expect(p.replies.some((r) => r.needed)).toBe(true);
          for (const x of probeReveal(p)) expect(probeAnswer(p, x.values)).toBe(x.reply);
          // The reply box already heads a refused request "Not sent": the message under it never says it again.
          if (p.oneAtATime) expect(p.oneAtATime, p.id).not.toMatch(/not sent/i);
          for (const r of p.replies) if (r.blocked) expect(r.note, `${p.id}: ${r.note.slice(0, 40)}`).not.toMatch(/^not sent/i);
        }
      }
    }
  });

  it("gives every part two real hints", () => {
    for (const p of parts) {
      expect(p.hints, p.id).toHaveLength(2);
      for (const h of p.hints) expect(h.trim().length, p.id).toBeGreaterThan(20);
      expect(p.hints[0], p.id).not.toBe(p.hints[1]);
    }
  });

  it("names a rule from its own list on every log line that broke one", () => {
    for (const p of parts) if (p.kind === "log") for (const ln of p.lines) {
      if (ln.rule) expect(p.rules, ln.time).toContain(ln.rule);
      if (ln.also) expect(ln.rule && ln.also !== ln.rule && p.rules.includes(ln.also), ln.time).toBe(true);
    }
  });

  it("prints nothing for a \"(Leave it out...)\" option, and every such option is one", () => {
    for (const p of parts) {
      if (p.kind !== "compose") continue;
      p.slots.forEach((s, si) => {
        s.options.forEach((o, oi) => {
          expect(o.text.startsWith("("), `${s.label}: ${o.text}`).toBe(!!o.leaveOut);
          if (o.leaveOut) {
            expect(o.correct, o.text).toBeFalsy();
            expect(noteLines(p.slots, { [String(si)]: oi })[si]).toEqual({ kind: "none" });
          }
        });
      });
    }
  });

  it("states only counts that match the data", () => {
    for (const stage of ext.stages) {
      const stageAllowed = new Set(stage.parts.flatMap(partCounts));
      for (const c of statedCounts(`${stage.goal} ${stage.summary}`)) expect(stageAllowed, `stage "${stage.title}" says ${c}`).toContain(c);
      for (const p of stage.parts) {
        const allowed = new Set([...partCounts(p), ...stageAllowed]);
        for (const t of partCopy(p)) for (const c of statedCounts(t)) expect(allowed, `${p.id}: "${t}"`).toContain(c);
      }
    }
  });

  it("adds up its minutes", () => {
    expect(ext.stages.reduce((s, st) => s + st.minutes, 0) + REFLECT_MINUTES + DEBRIEF_MINUTES).toBe(ext.minutes);
    for (const st of ext.stages) expect(st.minutes, st.title).toBeGreaterThan(0);
  });

  it("follows the copy rules", () => {
    const bad = (re: RegExp) => allStrings(ext).filter((t) => re.test(t));
    expect(bad(/\u2014/), "em-dash").toEqual([]);
    expect(bad(/\bfirms?\b/i), "firm").toEqual([]);
    // A bcrypt hash ("$2b$12$...", or just its "$2b$" prefix) is evidence, not a price.
    const noBcrypt = (t: string) => t.replace(/\$2[aby]\$(\d{2}\$[./A-Za-z0-9]*)?/g, "");
    expect(allStrings(ext).filter((t) => /[£$€¥]|\b(GBP|USD|EUR)\b/.test(noBcrypt(t))), "money").toEqual([]);
    expect(bad(/\\/), "backslash (Tailwind scans every file)").toEqual([]);
  });

  it("ends with a five-question reflection: four options each, exactly one right, every option explained", () => {
    expect(ext.reflection).toHaveLength(5);
    expect(new Set(ext.reflection.map((q) => q.q)).size).toBe(5);
    for (const q of ext.reflection) {
      expect(q.q.trim().length).toBeGreaterThan(0);
      expect(q.idea.trim().length).toBeGreaterThan(0);
      expect(q.options).toHaveLength(4);
      expect(q.options.filter((o) => o.correct)).toHaveLength(1);
      expect(new Set(q.options.map((o) => o.text)).size).toBe(4);
      for (const o of q.options) expect(o.reason.trim().length).toBeGreaterThan(0);
    }
    // Answering every question with its right option finishes the reflection.
    const right = Object.fromEntries(ext.reflection.map((q, i) => [String(i), [q.options.findIndex((o) => o.correct)]]));
    expect(reflectionScore(ext.reflection, right)).toMatchObject({ done: true, firstTry: 5 });
  });

  it.skipIf(SLOTS_FIXED_BEFORE_RULE_10.has(n))("moves the right answer around: no slot holds it more than twice in the reflection, nor in every pick", () => {
    const slots = ext.reflection.map((q) => q.options.findIndex((o) => o.correct));
    for (const s of new Set(slots)) expect(slots.filter((x) => x === s).length, `slot ${s} in ${slots.join(",")}`).toBeLessThanOrEqual(2);
    const sets = parts.flatMap((p) => (p.kind === "pick" ? [p.options] : p.kind === "compose" ? p.slots.map((s) => s.options) : []));
    const at = sets.map((o) => o.findIndex((x) => x.correct));
    if (at.length >= 3) expect(new Set(at).size, `right answers at ${at.join(",")}`).toBeGreaterThan(1);
    if (at.length >= 3) for (const s of new Set(at)) expect(at.filter((x) => x === s).length / at.length, `slot ${s} in ${at.join(",")}`).toBeLessThanOrEqual(0.6);
  });

  it("keeps three questions to talk through and a flag", () => {
    expect(ext.debrief.talk).toHaveLength(3);
    expect(ext.debrief.flag).toMatch(/^flag\{[a-z0-9_]+\}$/);
  });
});

describe("statedCounts", () => {
  it("reads counts and skips names, places and compounds", () => {
    expect(statedCounts("Eight things came up. Two of your picks.")).toEqual([8, 2]);
    expect(statedCounts("Night two has five tasks, in the five-phase method, at stage three.")).toEqual([5]);
    expect(statedCounts("one record")).toEqual([]);
  });
});

describe("Module 1 extension (The Kickoff Pack)", () => {
  const ext = EXTENSIONS[1];
  it("runs the four approved stages", () => {
    expect(ext.stages.map((s) => s.title)).toEqual(["Draft the scope", "Audit the log", "Order the plan", "Disclose"]);
  });
  it("audits nine lines, five of them slips, one per rule", () => {
    const log = ext.stages[1].parts[0];
    expect(log.kind).toBe("log");
    if (log.kind !== "log") return;
    expect(log.lines).toHaveLength(9);
    const slips = log.lines.filter((l) => l.rule).map((l) => l.rule);
    expect(slips).toHaveLength(5);
    expect(new Set(slips).size).toBe(5);
  });
  it("ties each reflection question to a different Module 1 idea", () => {
    expect(ext.reflection.map((q) => q.idea)).toEqual(["Authorisation", "Scope", "Least impact", "Method", "Disclosure"]);
  });
  it("keeps the owning-up slot about the teammate's slip", () => {
    const note = ext.stages[3].parts[0];
    if (note.kind !== "compose") throw new Error("stage 4 is the note");
    const own = note.slots.find((s) => s.label === "Owning up");
    expect(own?.options.find((o) => o.correct)?.text).toMatch(/Tillstone/);
  });
});
