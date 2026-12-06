import { describe, expect, it } from "vitest";
import {
  emptyModuleSave,
  fitSave,
  isModuleFinished,
  isModuleStarted,
  legacyDoneByModule,
  legacyInProgressKeys,
  legacyModuleSave,
  parseSave,
  resumeLabel,
  topicModuleId,
  unitForModuleN,
  type ProModuleSave,
} from "./proSave";
import { MAX_STATE_CHARS, isResumeUnit } from "@/app/lib/resumePoint";
import type { WeekManifest } from "./types";

type T = WeekManifest["topics"][number];
const topic = (id: string, title: string, learn = 3, quiz = 3) =>
  ({ id, title, learn: Array.from({ length: learn }, () => ({})), check: { quiz: Array.from({ length: quiz }, () => ({})) } }) as unknown as T;
const week = { id: "module-04", topics: [topic("m4t1", "Hashing"), topic("m4t2", "Salts"), topic("m4t3", "Keys")] } as unknown as WeekManifest;

function memStore(entries: Record<string, unknown>) {
  const m = new Map(Object.entries(entries).map(([k, v]) => [k, JSON.stringify(v)]));
  return {
    get length() { return m.size; },
    key: (i: number) => [...m.keys()][i] ?? null,
    getItem: (k: string) => m.get(k) ?? null,
    removeItem: (k: string) => { m.delete(k); },
    has: (k: string) => m.has(k),
  };
}

describe("Cyber Pro save: ids", () => {
  it("maps topics and hub numbers to the module id ProProgress uses", () => {
    expect(topicModuleId("m4t2")).toBe("module-04");
    expect(topicModuleId("m18t1")).toBe("module-18");
    expect(topicModuleId("w1t3")).toBe("week-01");
    expect(topicModuleId("nope")).toBeNull();
    expect(unitForModuleN(3)).toBe("week-01");
    expect(unitForModuleN(21)).toBe("module-21");
    expect(unitForModuleN(22)).toBe("module-22");
    expect(topicModuleId("m22t5")).toBe("module-22");
    for (let n = 1; n <= 22; n++) expect(isResumeUnit(unitForModuleN(n))).toBe(true);
  });
});

describe("Cyber Pro save: started and finished", () => {
  it("an intro-only save is not a start; a phase past intro or a finished topic is", () => {
    expect(isModuleStarted(null)).toBe(false);
    expect(isModuleStarted({ v: 1, at: 0, topics: { m4t1: { phase: "intro" } } })).toBe(false);
    expect(isModuleStarted({ v: 1, at: 0, topics: { m4t1: { phase: "learn" } } })).toBe(true);
    expect(isModuleStarted({ v: 1, at: null, topics: { m4t1: { phase: "done" } } })).toBe(true);
  });
  it("finished means every topic done", () => {
    expect(isModuleFinished(week, ["m4t1", "m4t2"])).toBe(false);
    expect(isModuleFinished(week, ["m4t1", "m4t2", "m4t3"])).toBe(true);
  });
});

describe("Cyber Pro save: labels", () => {
  const at = (i: number | null, t: ProModuleSave["topics"]): ProModuleSave => ({ v: 1, at: i, topics: t });
  it("names the exact frame in plain words", () => {
    expect(resumeLabel(week, at(null, { m4t1: { phase: "done" } }))).toBe("the module overview, with 1 of 3 topics done");
    expect(resumeLabel(week, at(1, { m4t2: { phase: "intro" } }))).toBe("Topic 2, Salts: the introduction");
    expect(resumeLabel(week, at(1, { m4t2: { phase: "learn", learnIdx: 2 } }))).toBe("Topic 2, Salts: Learn, idea 3 of 3");
    expect(resumeLabel(week, at(0, { m4t1: { phase: "see" } }))).toBe("Topic 1, Hashing: See, the real cases");
    expect(resumeLabel(week, at(0, { m4t1: { phase: "try" } }))).toBe("Topic 1, Hashing: Try, the hands-on lab");
    expect(resumeLabel(week, at(2, { m4t3: { phase: "check", quizAnswers: [null, null, null] } }))).toBe("Topic 3, Keys: Check, explain it back");
    expect(resumeLabel(week, at(2, { m4t3: { phase: "check", quizAnswers: [1, null, null] } }))).toBe("Topic 3, Keys: Check, quick check 2 of 3");
    expect(resumeLabel(week, at(2, { m4t3: { phase: "check", quizAnswers: [1, 0, 2] } }))).toBe("Topic 3, Keys: Check, all 3 quick checks answered");
    expect(resumeLabel(week, at(0, { m4t1: { phase: "done" } }))).toBe("Topic 1, Hashing: the end of the topic");
  });
  it("never uses an em-dash", () => {
    expect(resumeLabel(week, at(0, { m4t1: { phase: "learn" } }))).not.toMatch(/—/);
  });
});

describe("Cyber Pro save: size", () => {
  it("keeps a huge save under the account limit, dropping chats before drafts", () => {
    const big = "x".repeat(9_000);
    const chat = Array.from({ length: 30 }, (_, i) => ({ role: (i % 2 ? "assistant" : "user") as "user" | "assistant", content: big }));
    const s: ProModuleSave = { v: 1, at: 0, topics: Object.fromEntries(["a", "b", "c", "d", "e"].map((k) => [k, { phase: "check" as const, explainDraft: big, chat }])) };
    const out = fitSave(s);
    expect(JSON.stringify(out).length).toBeLessThan(MAX_STATE_CHARS);
    expect(JSON.stringify(out).length).toBeLessThanOrEqual(50_000);
    expect(out.at).toBe(0);
  });
  it("leaves a normal save alone apart from trimming finished topics", () => {
    const s: ProModuleSave = { v: 1, at: 1, topics: { m4t1: { phase: "done", explainDraft: "old" }, m4t2: { phase: "check", explainDraft: "mine", quizAnswers: [0, null, null] } } };
    expect(fitSave(s)).toEqual({ v: 1, at: 1, topics: { m4t1: { phase: "done" }, m4t2: { phase: "check", explainDraft: "mine", quizAnswers: [0, null, null], chat: undefined } } });
  });
  it("reads back only a well-formed save", () => {
    expect(parseSave(null)).toBeNull();
    expect(parseSave({ v: 2, topics: {} })).toBeNull();
    expect(parseSave({ v: 1, at: "x", topics: {} })).toEqual(emptyModuleSave());
  });
});

describe("Cyber Pro save: the old browser checkpoints", () => {
  it("builds the place from the in-progress topic, keeping finished ones", () => {
    const store = memStore({
      "pro:lesson:m4t1": { id: "m4t1", phase: "done", didTry: true, explainDraft: "", quizAnswers: [] },
      "pro:lesson:m4t2": { id: "m4t2", phase: "check", didTry: true, explainDraft: "my words", quizAnswers: [2, null, null] },
    });
    const s = legacyModuleSave(week, store);
    expect(s).toEqual({
      v: 1, at: 1,
      topics: { m4t1: { phase: "done" }, m4t2: { phase: "check", didTry: true, explainDraft: "my words", quizAnswers: [2, null, null], quizWrong: undefined } },
    });
    expect(legacyInProgressKeys(week, store)).toEqual(["pro:lesson:m4t2"]);
  });
  it("gives nothing for an untouched or already finished module", () => {
    expect(legacyModuleSave(week, memStore({}))).toBeNull();
    expect(legacyModuleSave(week, memStore({ "pro:lesson:m4t1": { id: "m4t1", phase: "intro" } }))).toBeNull();
    const all = Object.fromEntries(week.topics.map((t) => [`pro:lesson:${t.id}`, { id: t.id, phase: "done" }]));
    expect(legacyModuleSave(week, memStore(all))).toBeNull();
  });
  it("ignores a checkpoint stored under the wrong id or corrupt", () => {
    const store = memStore({ "pro:lesson:m4t2": { id: "m9t9", phase: "learn" } });
    expect(legacyModuleSave(week, store)).toBeNull();
  });
  it("groups finished topics by module for copying to the account", () => {
    const store = memStore({
      "pro:lesson:m4t1": { id: "m4t1", phase: "done" },
      "pro:lesson:w1t2": { id: "w1t2", phase: "done" },
      "pro:lesson:m18t1": { id: "m18t1", phase: "done" },
      "pro:lesson:m4t2": { id: "m4t2", phase: "learn" },
      "other:key": { id: "x", phase: "done" },
    });
    expect(legacyDoneByModule(store)).toEqual({ "module-04": ["m4t1"], "week-01": ["w1t2"], "module-18": ["m18t1"] });
  });
});
