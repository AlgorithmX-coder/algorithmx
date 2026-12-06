import { describe, expect, it } from "vitest";
import { buildBeats, groupBeats, lessonLinkBeat, resumeBeat } from "./beats";
import { adaptEvent, normPath } from "./sim";

describe("module flow", () => {
  it("runs welcome, brief, then learn/do/check per lesson, then wrap up", () => {
    const b = buildBeats(6);
    expect(b).toHaveLength(2 + 18 + 1);
    expect(b[0].kind).toBe("welcome");
    expect(b[1].kind).toBe("brief");
    expect(b.slice(2, 5).map((x) => x.kind)).toEqual(["learn", "do", "check"]);
    expect(b[b.length - 1].kind).toBe("wrap");
  });
  it("groups the progress bar by lesson", () => {
    const g = groupBeats(buildBeats(2), ["Mouse", "Keys"]);
    expect(g.map((x) => x.label)).toEqual(["Start", "1. Mouse", "2. Keys", "Wrap up"]);
    expect(g[1].beats).toHaveLength(3);
  });
  it("only resumes to a beat already reached", () => {
    expect(resumeBeat(null, null, 21)).toBe(0);
    expect(resumeBeat(5, 7, 21)).toBe(5);
    expect(resumeBeat(9, 4, 21)).toBe(4);
    expect(resumeBeat(40, 40, 21)).toBe(0);
  });
});

describe("simulator adapter", () => {
  it("reads the agreed fields and common alternatives", () => {
    expect(adaptEvent({ t: 1, type: "typed", app: "notepad", text: "hi" })).toMatchObject({ type: "typed", app: "notepad", text: "hi" });
    expect(adaptEvent({ t: 1, type: "typed", appId: "notepad", value: "hi" })).toMatchObject({ app: "notepad", text: "hi" });
    expect(adaptEvent({ t: 1, type: "saved", path: "Documents/Timesheets/", name: "a.txt" })).toMatchObject({ path: "Documents/Timesheets", name: "a.txt" });
    expect(adaptEvent({ t: 1, type: "whatever" })).toMatchObject({ type: "other" });
  });
  it("turns Windows-style separators into forward slashes", () => {
    const back = String.fromCharCode(92);
    expect(normPath(["C:", "Users", "You", "Documents"].join(back))).toBe("C:/Users/You/Documents");
  });
});

describe("lesson links from the final task", () => {
  const beats = buildBeats(5);
  it("opens the Learn beat of the lesson named", () => {
    expect(lessonLinkBeat("?lesson=1", beats)).toBe(2);
    expect(lessonLinkBeat("?lesson=3", beats)).toBe(8);
    expect(beats[lessonLinkBeat("?x=1&lesson=5", beats)!]).toEqual({ kind: "learn", lesson: 4 });
  });
  it("ignores a lesson that does not exist, or no query", () => {
    expect(lessonLinkBeat("?lesson=6", beats)).toBeNull();
    expect(lessonLinkBeat("?lesson=0", beats)).toBeNull();
    expect(lessonLinkBeat("", beats)).toBeNull();
    expect(lessonLinkBeat("?lesson=abc", beats)).toBeNull();
  });
});
