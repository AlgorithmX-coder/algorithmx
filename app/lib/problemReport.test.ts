import { describe, expect, it } from "vitest";
import {
  CHILD_COURSES,
  NOTE_MAX,
  REPORT_COPY,
  REPORT_COURSES,
  REPORT_KIND_LABEL,
  browserName,
  cleanNote,
  cleanPath,
  deviceName,
  deviceSummary,
  isChildCourse,
  parseReport,
  reportSubject,
  shortBuild,
} from "./problemReport";

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1";
const EDGE = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0";
const CHROME_ANDROID = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";
const IPAD_DESKTOP = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1";
const MAC_FIREFOX = "Mozilla/5.0 (Macintosh; Intel Mac OS X 14.2; rv:133.0) Gecko/20100101 Firefox/133.0";

const base = { course: "pro", kind: "NOT_WORKING", place: "Module 6, topic 2, Check", path: "/pro/module6?topic=2" };

describe("the courses", () => {
  it("treats Heroes, Explorers and Ops as children's courses and no others", () => {
    expect([...CHILD_COURSES].sort()).toEqual(["explorers", "heroes", "ops"]);
    for (const c of REPORT_COURSES) expect(isChildCourse(c)).toBe(["heroes", "explorers", "ops"].includes(c));
  });
  it("offers the five choices in the agreed words", () => {
    expect(Object.values(REPORT_KIND_LABEL)).toEqual([
      "Something is not working",
      "I cannot see or hear something",
      "A mistake in the words or the answer",
      "I am stuck and cannot carry on",
      "Something else",
    ]);
  });
  it("keeps the learner's words free of em-dashes", () => {
    for (const s of [...Object.values(REPORT_COPY), ...Object.values(REPORT_KIND_LABEL)]) expect(s).not.toMatch(/\u2014/);
  });
});

describe("parseReport", () => {
  it("accepts a whole report and tidies it", () => {
    const r = parseReport({ ...base, note: "  The Next button  does nothing \n\n\n\nafter the quiz ", device: { w: 390, h: 844, dpr: 3, lang: "en-GB", online: true } });
    expect(r).toEqual({
      course: "pro",
      kind: "NOT_WORKING",
      place: "Module 6, topic 2, Check",
      path: "/pro/module6?topic=2",
      note: "The Next button  does nothing \n\nafter the quiz",
      viewportW: 390,
      viewportH: 844,
      pixelRatio: 3,
      language: "en-GB",
      online: true,
    });
  });
  it("refuses an unknown course, an unknown choice or a missing place", () => {
    expect(parseReport({ ...base, course: "nope" })).toBeNull();
    expect(parseReport({ ...base, kind: "ANGRY" })).toBeNull();
    expect(parseReport({ ...base, place: "   " })).toBeNull();
    expect(parseReport(null)).toBeNull();
    expect(parseReport("text")).toBeNull();
  });
  it("refuses anything beyond the agreed fields", () => {
    expect(parseReport({ ...base, email: "someone@example.test" })).toBeNull();
    expect(parseReport({ ...base, device: { w: 390, cookie: "x" } })).toBeNull();
  });
  it("drops a note on every children's course, whatever is sent", () => {
    for (const course of CHILD_COURSES) {
      const r = parseReport({ ...base, course, note: "my name is Sam and I live at 1 Oak Road" });
      expect(r?.note).toBeNull();
    }
  });
  it("keeps a note on the adult courses, cut to 500 characters", () => {
    for (const course of ["pro", "ai-cleared", "ai-fluent", "cyber-awareness", "desk-ready"]) {
      expect(parseReport({ ...base, course, note: "x".repeat(800) })?.note).toHaveLength(NOTE_MAX);
    }
    expect(parseReport({ ...base, note: "x".repeat(1200) })).toBeNull();
    expect(parseReport({ ...base, note: "   " })?.note).toBeNull();
  });
  it("ignores a language that is not a language tag", () => {
    expect(parseReport({ ...base, device: { lang: "<script>" } })?.language).toBeNull();
  });
});

describe("cleanPath", () => {
  it("keeps the path and the position keys only", () => {
    expect(cleanPath("/lesson/4?screen=7&boss=1")).toBe("/lesson/4?screen=7&boss=1");
    expect(cleanPath("/pro/module6?topic=2&token=abc123&callbackUrl=%2Fx")).toBe("/pro/module6?topic=2");
  });
  it("drops a position value that is not a plain word", () => {
    expect(cleanPath("/lesson/4?screen=<b>")).toBe("/lesson/4");
  });
  it("gives / for anything that is not a path on this site", () => {
    expect(cleanPath("https://elsewhere.example/x")).toBe("/");
    expect(cleanPath("//elsewhere.example/x")).toBe("/");
    expect(cleanPath(42)).toBe("/");
  });
  it("drops the hash", () => {
    expect(cleanPath("/desk-ready/m5#reset=abc")).toBe("/desk-ready/m5");
  });
});

describe("cleanNote", () => {
  it("strips control characters but keeps line breaks", () => {
    expect(cleanNote("a\u0000b\r\nc")).toBe("a b\nc");
    expect(cleanNote(null)).toBeNull();
  });
});

describe("the device in plain words", () => {
  it("names common devices and browsers", () => {
    expect([deviceName(IPHONE), browserName(IPHONE)]).toEqual(["iPhone", "Safari"]);
    expect([deviceName(EDGE), browserName(EDGE)]).toEqual(["Windows", "Edge"]);
    expect([deviceName(CHROME_ANDROID), browserName(CHROME_ANDROID)]).toEqual(["Android phone", "Chrome"]);
    expect(deviceName(IPAD_DESKTOP)).toBe("iPad");
    expect([deviceName(MAC_FIREFOX), browserName(MAC_FIREFOX)]).toEqual(["Mac", "Firefox"]);
  });
  it("reads as a short line", () => {
    expect(deviceSummary({ userAgent: IPHONE, viewportW: 390 })).toBe("iPhone, Safari, 390 wide");
    expect(deviceSummary({ userAgent: null, viewportW: null, online: false })).toBe("Unknown device, Unknown browser, offline");
  });
});

describe("words for staff", () => {
  it("writes the email subject", () => {
    expect(reportSubject("pro", "Module 6, topic 2")).toBe("Problem reported: Cyber Pro, Module 6, topic 2");
  });
  it("shortens a build id", () => {
    expect(shortBuild("31988f500abcdef")).toBe("31988f5");
    expect(shortBuild(null)).toBe("-");
  });
});
