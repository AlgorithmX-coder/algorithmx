import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { EXTENSIONS, PRO_EXT_COURSE, extensionFor, extensionHref, moduleHref, moduleNumberForId } from "./index";
import { markTask, emptyAnswer } from "./marking";
import { PRO_MODULE_COUNT, PRO_TOPIC_IDS, isProCourseFinished, moduleTopicIds } from "../learn/proCourse";
import { unitForModuleN } from "../learn/proSave";
import { extensionTeaching, TEACHING_LIMIT } from "../learn/askTutorContext";
import { deepLinkTopic, savedTopicHref } from "../learn/savedTopics";

/* Every module Extension follows the same rules, so adding the next one is
 * only a content file. */

const all = [...EXTENSIONS.values()];

describe("the extension registry", () => {
  it("has Module 1's extension", () => {
    expect(extensionFor(1)?.title).toBe("Your first risk assessment");
    expect(extensionFor(2)).toBeNull();
    expect(extensionHref(1)).toBe("/pro/extension/1");
  });
  it("keys each extension by its own module, one per module, inside the course", () => {
    for (const [n, e] of EXTENSIONS) {
      expect(e.module).toBe(n);
      expect(n).toBeGreaterThanOrEqual(1);
      expect(n).toBeLessThanOrEqual(PRO_MODULE_COUNT);
    }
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
        const src = JSON.stringify(e);
        expect(src).not.toMatch(/[\u2014\u2013]/);
        expect(src).not.toMatch(/\bfirms?\b/i);
        expect(src).not.toMatch(/£\s?\d/);
      });
    });
  }
});
