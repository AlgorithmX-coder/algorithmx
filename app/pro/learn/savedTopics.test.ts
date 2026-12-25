import { describe, expect, it } from "vitest";
import {
  cleanSavedList,
  decideSave,
  deepLinkTopic,
  isSaveableTopicId,
  moduleOfSavedTopic,
  SAVEABLE_TOPIC_IDS,
  SAVED_TOPIC_CAP,
  savedTopicHref,
  savedTopicIndex,
  TOPIC_TITLES,
} from "./savedTopics";
import { rollback } from "./useSavedTopics";
import module01 from "../lessons/module01";
import module02 from "../lessons/module02";
import week01 from "../lessons/week01";
import module04 from "../lessons/module04";
import module05 from "../lessons/module05";
import module06 from "../lessons/module06";
import module07 from "../lessons/module07";
import module08 from "../lessons/module08";
import module09 from "../lessons/module09";
import module10 from "../lessons/module10";
import module11 from "../lessons/module11";
import module12 from "../lessons/module12";
import module13 from "../lessons/module13";
import module14 from "../lessons/module14";
import module15 from "../lessons/module15";
import module16 from "../lessons/module16";
import module17 from "../lessons/module17";
import module19 from "../lessons/module19";
import module20 from "../lessons/module20";
import module21 from "../lessons/module21";
import module22 from "../lessons/module22";

/* Saved topics: only the course's own topics can be saved, a repeat is
 * harmless, the cap holds, and every saved topic has a title and a link that
 * opens it, checked against the lessons themselves. */

const BY_N: Record<number, { topics: { id: string; title: string }[] }> = {
  1: module01, 2: module02, 3: week01, 4: module04, 5: module05, 6: module06, 7: module07, 8: module08, 9: module09, 10: module10,
  11: module11, 12: module12, 13: module13, 14: module14, 15: module15, 16: module16, 17: module17, 19: module19, 20: module20,
  21: module21, 22: module22,
};

const ids = (n: number) => SAVEABLE_TOPIC_IDS.slice(0, n);

describe("which topics can be saved", () => {
  it("is every topic of every module, and not the Code Lab", () => {
    const fromLessons = Object.values(BY_N).flatMap((m) => m.topics.map((t) => t.id));
    expect([...SAVEABLE_TOPIC_IDS].sort()).toEqual([...fromLessons].sort());
    expect(SAVEABLE_TOPIC_IDS).toHaveLength(105);
    expect(isSaveableTopicId("m18t1")).toBe(false);
  });

  it("refuses anything that is not a topic id", () => {
    for (const bad of ["", "m1", "m1t6", "m3t1", "w2t1", "m23t1", "M1T1", " m1t1", "m1t1 ", "../m1t1", 5, null, undefined, {}]) {
      expect(isSaveableTopicId(bad)).toBe(false);
    }
  });

  it("has each topic's title exactly as its lesson gives it", () => {
    for (const m of Object.values(BY_N)) for (const t of m.topics) expect(TOPIC_TITLES[t.id]).toBe(t.title);
    expect(Object.keys(TOPIC_TITLES).sort()).toEqual([...SAVEABLE_TOPIC_IDS].sort());
  });

  it("links each topic to its own module, at its own place", () => {
    for (const [n, m] of Object.entries(BY_N)) {
      m.topics.forEach((t, i) => {
        expect(moduleOfSavedTopic(t.id)).toBe(Number(n));
        expect(savedTopicIndex(t.id)).toBe(i);
        expect(savedTopicHref(t.id)).toBe(`/pro/module${String(n).padStart(2, "0")}?topic=${t.id}`);
        expect(deepLinkTopic(m.topics.map((x) => x.id), `?topic=${t.id}`)).toBe(i);
      });
    }
    expect(savedTopicHref("w1t2")).toBe("/pro/module03?topic=w1t2");
    expect(savedTopicHref("nope")).toBeNull();
  });

  it("opens no topic for a link that names another module's topic, or none", () => {
    const m5 = module05.topics.map((t) => t.id);
    expect(deepLinkTopic(m5, "")).toBeNull();
    expect(deepLinkTopic(m5, "?topic=m6t1")).toBeNull();
    expect(deepLinkTopic(m5, "?topic=m5t9")).toBeNull();
    expect(deepLinkTopic(m5, "?other=1&topic=m5t3")).toBe(2);
  });
});

describe("saving and removing", () => {
  it("saves a new topic first in the list", () => {
    expect(decideSave(["m1t1"], "m2t3", true)).toEqual({ ok: true, next: ["m2t3", "m1t1"], changed: true });
  });

  it("treats a repeat save or a remove of an unsaved topic as done, changing nothing", () => {
    expect(decideSave(["m1t1"], "m1t1", true)).toEqual({ ok: true, next: ["m1t1"], changed: false });
    expect(decideSave(["m1t1"], "m2t1", false)).toEqual({ ok: true, next: ["m1t1"], changed: false });
  });

  it("removes a saved topic", () => {
    expect(decideSave(["m2t3", "m1t1"], "m2t3", false)).toEqual({ ok: true, next: ["m1t1"], changed: true });
  });

  it("refuses an id that is not a topic, either way", () => {
    expect(decideSave([], "m18t1", true)).toEqual({ ok: false, reason: "invalid" });
    expect(decideSave([], "x", false)).toEqual({ ok: false, reason: "invalid" });
  });

  it(`keeps at most ${SAVED_TOPIC_CAP}, and removing still works when full`, () => {
    const full = ids(SAVED_TOPIC_CAP);
    expect(decideSave(ids(SAVED_TOPIC_CAP - 1), SAVEABLE_TOPIC_IDS[SAVED_TOPIC_CAP], true).ok).toBe(true);
    expect(decideSave(full, SAVEABLE_TOPIC_IDS[SAVED_TOPIC_CAP], true)).toEqual({ ok: false, reason: "full" });
    expect(decideSave(full, full[0], true)).toEqual({ ok: true, next: full, changed: false });
    const removed = decideSave(full, full[3], false);
    expect(removed.ok && removed.next).toHaveLength(SAVED_TOPIC_CAP - 1);
  });

  it("cleans a stored list: drops ids that are no longer topics and repeats, and holds the cap", () => {
    expect(cleanSavedList(["m1t1", "gone", "m1t1", 7, "m2t2"])).toEqual(["m1t1", "m2t2"]);
    expect(cleanSavedList(SAVEABLE_TOPIC_IDS)).toHaveLength(SAVED_TOPIC_CAP);
  });

  it("puts a star back as it was when the account did not take the change", () => {
    // a save that failed: the topic comes off again
    expect(rollback(["m2t1", "m1t1"], "m2t1", false)).toEqual(["m1t1"]);
    // a remove that failed: the topic comes back
    expect(rollback(["m1t1"], "m2t1", true)).toEqual(["m2t1", "m1t1"]);
  });
});
