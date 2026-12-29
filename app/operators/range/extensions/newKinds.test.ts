import { describe, expect, it } from "vitest";
import { base64, CASE_NOTE, markAnswer, PROBE_FALLBACK, PROBE_MANY, probeAnswer, probeChanged, probePath, probeProof, probeReveal, probeSent, probeStart, tidyAnswer } from "./marking";
import { recapFrom, recapShowsOn, recapStages, stageRecap } from "./recap";
import type { ExtensionDef, ExtensionPart } from "./types";

/* The two generic kinds added for Modules 2 to 4 ("answer": work it out from
 * the documents and type it; "probe": send requests to a practice system and
 * read the replies), and a recap drawn from more than one stage. */

type Answer = Extract<ExtensionPart, { kind: "answer" }>;
type Probe = Extract<ExtensionPart, { kind: "probe" }>;

const answer: Pick<Answer, "accept" | "caseSensitive" | "near" | "miss"> = {
  accept: ["j.pryce@example.range"],
  near: [{ answer: "joel.pryce@example.range", note: "wrong format" }],
  miss: "read the sources again",
};

describe("markAnswer", () => {
  it("treats an empty or spaces-only box as not answered, never as wrong", () => {
    expect(markAnswer(answer, "")).toEqual({ state: "blank" });
    expect(markAnswer(answer, "   ")).toEqual({ state: "blank" });
  });
  it("accepts the answer with stray spaces, quotes, a full stop or other capitals", () => {
    for (const v of ["j.pryce@example.range", "  j.pryce@example.range ", '"j.pryce@example.range"', "j.pryce@example.range.", "J.Pryce@Example.range"]) {
      expect(markAnswer(answer, v), v).toEqual({ state: "right" });
    }
  });
  it("gives a likely mistake its own note, and anything else the general one", () => {
    expect(markAnswer(answer, "Joel.Pryce@example.range")).toEqual({ state: "near", note: "wrong format" });
    expect(markAnswer(answer, "someone@else.range")).toEqual({ state: "wrong", note: "read the sources again" });
  });
  it("where capitals matter, says so instead of calling it wrong", () => {
    const cs = { ...answer, accept: ["Kestrel_Tide!26"], caseSensitive: true };
    expect(markAnswer(cs, "Kestrel_Tide!26")).toEqual({ state: "right" });
    expect(markAnswer(cs, "kestrel_tide!26")).toEqual({ state: "case", note: CASE_NOTE });
  });
  it("tidies without eating the answer", () => {
    expect(tidyAnswer("  a   b  ")).toBe("a b");
    expect(tidyAnswer("<x.range>")).toBe("x.range");
  });
});

const probe: Pick<Probe, "fields" | "replies" | "oneAtATime" | "path"> = {
  path: "/api/{item}",
  fields: [
    { key: "item", label: "item", options: ["bell", "lamp"] },
    { key: "price", label: "price", options: ["20.00", "1.00"] },
    { key: "role", label: "X-Role", options: ["customer", "staff"] },
  ],
  replies: [
    { when: { price: "1.00" }, status: 200, title: "OK", lines: ["total 1.00"], note: "trusted", needed: true },
    { when: { role: "staff" }, status: 403, title: "Forbidden", lines: [], note: "checked" },
    { when: { item: "lamp" }, status: 0, title: "", lines: [], note: "not ours", blocked: true },
  ],
  oneAtATime: "one change at a time",
};

describe("probe", () => {
  it("starts on each field's first option and tracks what changed", () => {
    expect(probeStart(probe)).toEqual({ item: "bell", price: "20.00", role: "customer" });
    expect(probeChanged(probe, { item: "bell", price: "1.00", role: "customer" })).toEqual(["price"]);
  });
  it("answers with the first matching reply, or the fallback", () => {
    expect(probeAnswer(probe, { price: "1.00" })).toBe(0);
    expect(probeAnswer(probe, { role: "staff" })).toBe(1);
    expect(probeAnswer(probe, { item: "lamp" })).toBe(2);
    expect(probeAnswer(probe, {})).toBe(PROBE_FALLBACK);
  });
  it("does not send two changes at once when the part asks for one at a time", () => {
    expect(probeAnswer(probe, { price: "1.00", role: "staff" })).toBe(PROBE_MANY);
    expect(probeAnswer({ ...probe, oneAtATime: undefined }, { price: "1.00", role: "staff" })).toBe(0);
  });
  it("is solved only when every needed reply has come back", () => {
    expect(probeProof(probe, [])).toEqual({ needed: 1, found: 0, solved: false });
    expect(probeProof(probe, [1, PROBE_FALLBACK, PROBE_MANY])).toEqual({ needed: 1, found: 0, solved: false });
    expect(probeProof(probe, [1, 0])).toEqual({ needed: 1, found: 1, solved: true });
  });
  it("reveals one request per needed reply, each one landing on that reply", () => {
    const r = probeReveal(probe);
    expect(r).toHaveLength(1);
    for (const x of r) expect(probeAnswer(probe, x.values)).toBe(x.reply);
  });
  it("fills the path and encodes a base64 field as a browser would", () => {
    expect(probePath(probe, { item: "lamp" })).toBe("/api/lamp");
    expect(base64('{"user":"a","role":"b"}')).toBe(Buffer.from('{"user":"a","role":"b"}').toString("base64"));
    for (const s of ["a", "ab", "abc", "abcd"]) expect(base64(s)).toBe(Buffer.from(s).toString("base64"));
    expect(probeSent({ encode: "base64" }, "abc")).toBe("YWJj");
    expect(probeSent({}, "abc")).toBe("abc");
  });
});

describe("a recap from more than one stage", () => {
  const ext = {
    stages: [
      { parts: [{ kind: "pick", id: "p", title: "First", prompt: "", options: [{ text: "yes", correct: true, reason: "" }], hints: ["", ""] }] },
      { parts: [{ kind: "answer", id: "a", title: "Second", prompt: "", docs: [], label: "", placeholder: "", accept: ["x.range"], near: [], miss: "", hints: ["", ""], solved: "" }] },
      { parts: [{ kind: "probe", id: "q", title: "Third", prompt: "", host: "", method: "GET", path: "/", fields: [], replies: [], fallback: { status: 200, title: "", lines: [], note: "" }, hints: ["", ""], solved: "", recap: ["found it"] }] },
      { parts: [] },
    ],
    recap: { title: "What you found", stage: [2, 1] },
  } as unknown as ExtensionDef;
  it("lists its stages in order and shows each from the stage after it", () => {
    expect(recapStages(ext)).toEqual([1, 2]);
    expect([0, 1, 2, 3].map((i) => recapShowsOn(ext, i))).toEqual([false, false, true, true]);
    expect(stageRecap(ext, 2).map((g) => g.title)).toEqual(["Second"]);
    expect(stageRecap(ext, 3).map((g) => [g.title, g.items])).toEqual([["Second", ["x.range"]], ["Third", ["found it"]]]);
  });
  it("says where it comes from", () => {
    expect(recapFrom(ext, 2)).toBe("From stage 2");
    expect(recapFrom(ext, 3)).toBe("From stages 2 and 3");
  });
});

describe("a recap of a log part", () => {
  const ext = {
    stages: [
      {
        parts: [
          {
            kind: "log",
            id: "l",
            title: "What the response gives away",
            file: "",
            window: "",
            rules: ["Software version", "Secret"],
            lines: [
              { time: "01", text: "HTTP/1.1 200 OK", note: "" },
              { time: "02", text: "Server: nginx/1.18.0", rule: "Software version", note: "" },
              { time: "03", text: "  var key = \"k\";", rule: "Secret", note: "" },
            ],
            hints: ["", ""],
            solved: "",
          },
        ],
      },
      { parts: [] },
    ],
    recap: { title: "What you found", stage: 0 },
  } as unknown as ExtensionDef;
  it("lists only the flagged lines, each with what it leaks", () => {
    expect(stageRecap(ext, 1)).toEqual([
      { title: "What the response gives away", items: ["Server: nginx/1.18.0 (Software version)", "var key = \"k\"; (Secret)"], stage: 0 },
    ]);
  });
});
