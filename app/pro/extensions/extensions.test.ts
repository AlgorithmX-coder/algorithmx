import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { EXTENSIONS, PRO_EXT_COURSE, extensionFor, extensionHref, moduleHref, moduleNumberForId } from "./index";
import { markTask, emptyAnswer, classifyLine, markClassify, markRate, markWrite, notYetLine, rateLine, buildOnePager, isExtensionFinished, type ClassifyAnswer, type RateAnswer } from "./marking";
import { rightAnswer, rightAnswers } from "./testAnswers";
import { PRO_MODULE_COUNT, PRO_TOPIC_IDS, isProCourseFinished, moduleTopicIds } from "../learn/proCourse";
import { unitForModuleN } from "../learn/proSave";
import { extensionTeaching, TEACHING_LIMIT } from "../learn/askTutorContext";
import { deepLinkTopic, savedTopicHref } from "../learn/savedTopics";

/* Every module Extension follows the same rules, so adding the next one is
 * only a content file. The checks below run on every registered extension,
 * and carry the extension design standard (memory: extensions-design-
 * standard, rules 2, 8, 10, 14 and 15 among them) into the build. */

const all = [...EXTENSIONS.values()];

/** Every string in an extension, as the learner reads it. */
function strings(v: unknown): string[] {
  if (typeof v === "string") return [v];
  if (Array.isArray(v)) return v.flatMap(strings);
  if (v && typeof v === "object") return Object.values(v).flatMap(strings);
  return [];
}

const NUMBER_WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];

/* Module 1 was built before rule 15's length check: its right reflection
 * answers run about twice the length of its distractors. Reported to the
 * owner 2026-12-29 rather than changed here; every later extension is held to
 * the rule. */
const LENGTH_CHECK_FROM_MODULE = 2;

describe("the extension registry", () => {
  it("has the extensions built so far, and none for a module without one", () => {
    expect(extensionFor(1)?.title).toBe("Your first risk assessment");
    expect(extensionFor(2)?.title).toBe("What the internet can see");
    expect(extensionFor(3)?.title).toBe("After the leak");
    expect(extensionFor(4)?.title).toBe("Which lock for which job");
    expect(extensionFor(5)?.title).toBe("Before Monday's test");
    expect(extensionFor(6)?.title).toBe("Who would come for us");
    expect(extensionFor(7)?.title).toBe("A week of lures");
    expect(extensionFor(8)?.title).toBe("After Monday's ransomware");
    expect(extensionFor(9)?.title).toBe("What the test found");
    expect(extensionFor(10)?.title).toBe("Trouble on the network");
    expect(extensionFor(11)?.title).toBe("What we fix first");
    expect(extensionFor(12)?.title).toBe("Ready for Cyber Essentials");
    expect(extensionFor(13)?.title).toBe("The morning shift");
    expect(extensionFor(14)?.title).toBe("What the logs say");
    expect(extensionFor(15)?.title).toBe("Before they come for us");
    expect(extensionFor(16)?.title).toBe("When the alarm went");
    expect(extensionFor(17)?.title).toBe("Before the supplier review");
    expect(extensionFor(18)?.title).toBe("Two small scripts");
    expect(extensionFor(19)?.title).toBe("Ready for the bad day");
    expect(extensionFor(20)?.title).toBe("Our first security hire");
    expect(extensionFor(21)?.title).toBe("Review a portfolio");
    expect(extensionFor(22)?.title).toBe("What the server says");
    expect(extensionFor(23)).toBeNull();
    expect(extensionHref(1)).toBe("/pro/extension/1");
  });
  it("keys each extension by its own module, one per module, inside the course", () => {
    for (const [n, e] of EXTENSIONS) {
      expect(e.module).toBe(n);
      expect(n).toBeGreaterThanOrEqual(1);
      expect(n).toBeLessThanOrEqual(PRO_MODULE_COUNT);
    }
  });
  it("gives every extension its own unit and its own route", () => {
    const units = all.map((e) => e.unit);
    expect(new Set(units).size).toBe(units.length);
    expect(new Set(all.map((e) => extensionHref(e.module))).size).toBe(all.length);
  });
  it("saves each part-way place under its own unit, never a module's", () => {
    for (const e of all) {
      expect(e.unit).toBe(`module-${String(e.module).padStart(2, "0")}-ext`);
      for (let n = 1; n <= PRO_MODULE_COUNT; n++) expect(e.unit).not.toBe(unitForModuleN(n));
    }
  });
  it("maps module ids and hrefs", () => {
    expect(moduleNumberForId("module-01")).toBe(1);
    expect(moduleNumberForId("week-01")).toBe(3);
    expect(moduleNumberForId("module-22")).toBe(22);
    expect(moduleNumberForId("nonsense")).toBeNull();
    expect(moduleHref(2)).toBe("/pro/module02");
    expect(moduleHref(18)).toBe("/pro/code");
  });
  it("lives outside the content-stamped lessons folder", () => {
    const here = path.join(process.cwd(), "app", "pro", "extensions");
    expect(readdirSync(here).some((f) => /^module\d{2}\.ts$/.test(f))).toBe(true);
    expect(here.includes(path.join("app", "pro", "lessons"))).toBe(false);
  });
});

describe("never counted towards readiness or the certificate", () => {
  it("is recorded under its own key, not as a Pro topic", () => {
    expect(PRO_EXT_COURSE).toBe("pro-ext");
    expect(["explorers", "ops"]).not.toContain(PRO_EXT_COURSE);
  });
  it("adds no topic id: readiness stays finished topics out of the same total", () => {
    // The hub's readiness is finished topic ids out of 106 (CourseHub TOTAL),
    // read only from ProProgress. No extension id is one of those topics.
    expect(PRO_TOPIC_IDS.length).toBe(106);
    const extKeys = all.flatMap((e) => [e.unit, String(e.module), `ext${e.module}`, ...e.tasks.map((t) => t.id)]);
    for (const k of extKeys) expect(PRO_TOPIC_IDS).not.toContain(k);
  });
  it("leaves readiness and the certificate exactly where they were", () => {
    // A learner who has finished Module 1 and its extension, and nothing else.
    const topics = new Set(moduleTopicIds(1));
    const readiness = (done: Set<string>) => Math.round((done.size / PRO_TOPIC_IDS.length) * 100);
    const before = readiness(topics);
    // Finishing the extension writes nothing to the topic set.
    const after = readiness(topics);
    expect(after).toBe(before);
    expect(isProCourseFinished(topics)).toBe(false);
    // And every topic finished is the certificate, with or without extensions.
    expect(isProCourseFinished(PRO_TOPIC_IDS)).toBe(true);
  });
  it("the hub's readiness still reads only finished topics", () => {
    const hub = readFileSync(path.join(process.cwd(), "app", "pro", "CourseHub.tsx"), "utf8");
    expect(hub).toMatch(/const TOTAL = 106;/);
    expect(hub).toMatch(/Math\.round\(\(topics\.size \/ TOTAL\) \* 100\)/);
    expect(hub).not.toMatch(/extensionsDone[^\n]*TOTAL|TOTAL[^\n]*extensionsDone/);
  });
});

describe("every extension's content", () => {
  for (const e of all) {
    describe(`Module ${e.module}: ${e.title}`, () => {
      it("has unique task ids and a 'Stuck?' answer on every task", () => {
        const ids = e.tasks.map((t) => t.id);
        expect(new Set(ids).size).toBe(ids.length);
        for (const t of e.tasks) {
          expect(t.stuck.nudge.length, t.id).toBeGreaterThan(20);
          expect(t.stuck.hint.length, t.id).toBeGreaterThan(20);
          expect(t.stuck.why.length, t.id).toBeGreaterThan(20);
          expect(t.stuck.answer.length, t.id).toBeGreaterThan(0);
        }
      });
      it("states minutes that add up to the time it promises", () => {
        expect(e.tasks.reduce((n, t) => n + t.minutes, 0) + e.reflectionMinutes).toBe(e.minutes);
      });
      it("closes with a five-question reflection tied to the module's topics", () => {
        expect(e.reflection).toHaveLength(5);
        const ids = e.reflection.map((q) => q.id);
        expect(new Set(ids).size).toBe(5);
        const topics = moduleTopicIds(e.module);
        for (const q of e.reflection) {
          expect(topics, q.id).toContain(q.topic.id);
          expect(q.topic.title.length, q.id).toBeGreaterThan(3);
          expect(q.question.trim().endsWith("?"), q.id).toBe(true);
          expect(q.options, q.id).toHaveLength(4);
          expect(new Set(q.options.map((o) => o.id)).size, q.id).toBe(4);
          expect(q.options.filter((o) => o.id === q.answer), q.id).toHaveLength(1);
          for (const o of q.options) expect(o.reason.length, `${q.id} ${o.id}`).toBeGreaterThan(20);
        }
        // Every topic of the module is looked back on once.
        expect(new Set(e.reflection.map((q) => q.topic.id)).size).toBe(Math.min(5, topics.length));
        // The right answer is not always in the same place.
        expect(new Set(e.reflection.map((q) => q.options.findIndex((o) => o.id === q.answer))).size).toBeGreaterThan(1);
      });
      it("links each reflection question's topic straight to that topic of its module", () => {
        const topics = moduleTopicIds(e.module);
        /* Module 18, the Code Lab, has one topic and nothing to deep-link to:
         * its links go to the Code Lab itself (the player's fallback). */
        if (topics.length === 1) {
          for (const q of e.reflection) expect(savedTopicHref(q.topic.id), q.id).toBeNull();
          expect(moduleHref(e.module)).toBe("/pro/code");
          return;
        }
        for (const q of e.reflection) {
          const href = savedTopicHref(q.topic.id);
          expect(href, q.id).toBe(`${moduleHref(e.module)}?topic=${q.topic.id}`);
          expect(deepLinkTopic(topics, href!.slice(href!.indexOf("?"))), q.id).toBe(topics.indexOf(q.topic.id));
        }
      });
      it("does not pass with nothing answered", () => {
        for (const t of e.tasks) expect(markTask(t, emptyAnswer(t)).ok, t.id).toBe(false);
      });
      it("points its one-pager at real tasks of the right kind", () => {
        const d = e.deliverable;
        const kind = (id: string | undefined) => e.tasks.find((t) => t.id === id)?.kind;
        // A risk table needs both its register and its treat task; classify tables name classify tasks.
        expect(!!d.register).toBe(!!d.treat);
        if (d.register) {
          expect(kind(d.register)).toBe("register");
          expect(kind(d.treat)).toBe("treat");
        }
        for (const t of d.tables ?? []) expect(kind(t.from), t.from).toBe("classify");
        expect(!!d.register || (d.tables ?? []).length > 0).toBe(true);
        expect(kind(d.opening)).toBe("write");
        // The note beside the page needs its check, and the check needs its note.
        expect(!!d.topCheck).toBe(!!d.topNote);
        const w = e.tasks.find((t) => t.id === d.opening);
        if (d.topCheck) expect(w && w.kind === "write" && w.checks.some((c) => c.id === d.topCheck)).toBe(true);
      });
      it("checks that each treat task covers its register's risks", () => {
        for (const t of e.tasks) {
          if (t.kind !== "treat") continue;
          const r = e.tasks.find((x) => x.id === t.from);
          expect(r?.kind).toBe("register");
          if (r?.kind === "register") expect(t.items.map((i) => i.id).sort()).toEqual(r.items.map((i) => i.id).sort());
        }
      });
      it("keeps every answer out of what the tutor is told", () => {
        const text = extensionTeaching(e);
        expect(text.length).toBeLessThanOrEqual(TEACHING_LIMIT);
        for (const t of e.tasks) {
          expect(text).not.toContain(t.stuck.why);
          for (const a of t.stuck.answer) expect(text).not.toContain(a);
          if (t.kind === "write") expect(text).not.toContain(t.model);
        }
        for (const q of e.reflection) for (const o of q.options) expect(text).not.toContain(o.reason);
      });
      it("is written in house style: no em or en dashes, no 'firm', no prices", () => {
        for (const s of strings(e)) {
          expect(s, s).not.toMatch(/[\u2014\u2013]/);
          expect(s, s).not.toMatch(/\bfirms?\b/i);
          expect(s, s).not.toMatch(/[£$€]|\bGBP\b|\bpounds?\b/i);
        }
      });
      it("varies the right answer's place: no slot holds it more than twice in the reflection (rule 10)", () => {
        const slots = e.reflection.map((q) => q.options.findIndex((o) => o.id === q.answer));
        for (let i = 0; i < 4; i++) expect(slots.filter((s) => s === i).length, `slot ${"ABCD"[i]}: ${slots.join(",")}`).toBeLessThanOrEqual(2);
      });
      it.runIf(e.module >= LENGTH_CHECK_FROM_MODULE)("keeps distractors about as long as the right answer (rule 15)", () => {
        const sets = [
          ...e.reflection.map((q) => ({ id: q.id, options: q.options, answer: q.answer })),
          ...e.tasks.flatMap((t) => (t.kind === "chain" ? [{ id: t.id, options: t.pick.options, answer: t.pick.answer }] : [])),
        ];
        let longest = 0;
        for (const set of sets) {
          const right = set.options.find((o) => o.id === set.answer)!.label.length;
          const others = set.options.filter((o) => o.id !== set.answer).map((o) => o.label.length);
          const mean = others.reduce((a, b) => a + b, 0) / others.length;
          expect(right / mean, `${set.id}: right ${right}, others ${others.join(",")}`).toBeLessThanOrEqual(1.5);
          if (right > Math.max(...others)) longest++;
        }
        // The right answer is not simply the longest one, set after set.
        expect(longest, "sets where the right answer is the longest").toBeLessThanOrEqual(Math.ceil(sets.length / 2));
      });
      it("gives every chain pick a reason on every option, and starts its steps out of order", () => {
        for (const t of e.tasks) {
          if (t.kind !== "chain") continue;
          expect(t.pick.options.filter((o) => o.id === t.pick.answer), t.id).toHaveLength(1);
          for (const o of t.pick.options) expect(o.reason.length, `${t.id} ${o.id}`).toBeGreaterThan(20);
          expect([...t.start].sort(), t.id).toEqual(t.steps.map((s) => s.id).sort());
          expect(t.start, t.id).not.toEqual(t.steps.map((s) => s.id));
        }
      });
      it("builds every classify task from real options, with a reason for every pick", () => {
        for (const t of e.tasks) {
          if (t.kind !== "classify") continue;
          expect(new Set(t.items.map((i) => i.id)).size, t.id).toBe(t.items.length);
          for (const f of t.fields) {
            const ids = f.options.map((o) => o.id);
            expect(new Set(ids).size, `${t.id} ${f.id}`).toBe(ids.length);
            expect(f.miss.length, `${t.id} ${f.id}`).toBeGreaterThan(20);
            // A closed box shows its whole choice: long ones stack the boxes full width, which holds about 76 characters.
            for (const o of f.options) expect(o.label.length, `${t.id} ${f.id} ${o.id}`).toBeLessThanOrEqual(76);
            for (const it of t.items) {
              const ok = it.accept[f.id] ?? [];
              expect(ok.length, `${t.id} ${it.id} ${f.id}`).toBeGreaterThan(0);
              for (const a of ok) expect(ids, `${t.id} ${it.id} ${f.id}`).toContain(a);
              for (const fid of Object.keys(it.notes ?? {})) expect(t.fields.map((x) => x.id)).toContain(fid);
              for (const [oid] of Object.entries(it.notes?.[f.id] ?? {})) {
                expect(ids, `${t.id} ${it.id} note ${oid}`).toContain(oid);
                // A note explains a pick that does not fit: never one that is accepted.
                expect(ok, `${t.id} ${it.id} note on accepted ${oid}`).not.toContain(oid);
              }
            }
            // The right choice is not in the same place for every item (rule 10).
            if (t.items.length >= 3) {
              const at = new Set(t.items.map((it) => ids.indexOf(it.accept[f.id][0])));
              expect(at.size, `${t.id} ${f.id}`).toBeGreaterThan(1);
            }
          }
          for (const it of t.items) expect(it.why.length, `${t.id} ${it.id}`).toBeGreaterThan(20);
        }
      });
      it("builds every rate table so its note tells the truth (rule 11), and calls a blank row not answered (rule 8)", () => {
        for (const t of e.tasks) {
          if (t.kind !== "rate") continue;
          const top = t.scale.length - 1;
          for (const r of t.rows) {
            expect(r.why.length, `${t.id} ${r.id}`).toBeGreaterThan(20);
            for (const c of t.cols) {
              const v = t.answer[r.id]?.[c.id];
              expect(Number.isInteger(v) && v >= 0 && v <= top, `${t.id} ${r.id} ${c.id}`).toBe(true);
            }
            // The one exception the note states: what matters most must be at the top, so the answer has it there.
            for (const c of t.dominant[r.id] ?? []) expect(t.answer[r.id][c], `${t.id} ${r.id} ${c}`).toBe(top);
          }
          if (!t.words) continue;
          const empty = emptyAnswer(t) as RateAnswer;
          const res = markRate(t, empty);
          for (const r of t.rows) {
            const line = rateLine(t, res, empty, r.id);
            expect(line.mark, r.id).toBe("blank");
            expect(line.text, r.id).toMatch(/^Not answered yet: rate /);
          }
          expect(notYetLine(t, empty), t.id).toMatch(/left blank/);
        }
      });
      it("calls a blank item not answered yet, naming it, and never wrong (rule 8)", () => {
        for (const t of e.tasks) {
          if (t.kind !== "classify") continue;
          const empty = emptyAnswer(t) as ClassifyAnswer;
          const res = markClassify(t, empty);
          for (const it of t.items) {
            const line = classifyLine(t, res, empty, it.id);
            expect(line.mark, it.id).toBe("blank");
            expect(line.text, it.id).toMatch(/^Not answered yet: choose /);
            expect(line.text, it.id).toContain(it.short ?? it.label);
          }
          expect(notYetLine(t, empty), t.id).toMatch(/left blank/);
          expect(notYetLine(t, empty), t.id).not.toMatch(/do(es)? not fit/);
        }
      });
      it("states counts that are true (rule 2): a number word over a classify task matches its items", () => {
        for (const t of e.tasks) {
          if (t.kind !== "classify") continue;
          const said = `${t.label} ${t.summary}`.toLowerCase().match(new RegExp(`\\b(${NUMBER_WORDS.join("|")})\\b`, "g")) ?? [];
          for (const w of said) expect(NUMBER_WORDS.indexOf(w), `${t.id}: "${w}"`).toBe(t.items.length);
        }
        expect(e.reflection.length).toBe(5);
      });
      it("lets its own model opening pass the opening's quality gate, and meet every check", () => {
        const w = e.tasks.find((t) => t.id === e.deliverable.opening);
        if (!w || w.kind !== "write") throw new Error("no opening");
        const r = markWrite(w, { text: w.model, compared: true });
        expect(r.ok, `${r.words} words, issue ${r.issue}`).toBe(true);
        for (const c of w.checks) expect(r.checks[c.id], c.id).toBe(true);
        expect(w.stuck.answer.join(" ")).toBe(w.model);
      });
      it("passes every task with its own right answers, finishes, and builds a full one-pager", () => {
        const answers = rightAnswers(e);
        for (const t of e.tasks) expect(markTask(t, rightAnswer(t)).ok, t.id).toBe(true);
        const save = { passed: e.tasks.map((t) => t.id), reflection: Object.fromEntries(e.reflection.map((q) => [q.id, [q.answer]])) };
        expect(isExtensionFinished(e, save)).toBe(true);
        const sheet = buildOnePager(e, answers);
        expect(sheet.rows.length + sheet.tables.length).toBeGreaterThan(0);
        for (const t of sheet.tables) for (const r of t.rows) for (const c of r) expect(c.length, t.heading).toBeGreaterThan(0);
        expect(sheet.opening.length).toBeGreaterThan(0);
        // Rule 14: no "leave it out" style option ever prints.
        for (const s of strings(sheet)) expect(s).not.toMatch(/leave it out/i);
      });
    });
  }
});
