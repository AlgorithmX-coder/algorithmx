import { describe, expect, it } from "vitest";
import { EXTENSIONS } from "./index";
import { noteLines, reveal } from "./marking";

/* Stage 4, the note to Dan (UAT 12-28): a "leave it out" choice leaves the
 * line out of the email, and the finished note covers every slip in Kit's
 * log, so the debrief's "told the client the whole truth" is true. */

const ext = EXTENSIONS[1];
const note = ext.stages[3].parts[0];
if (note.kind !== "compose") throw new Error("stage 4 is the note");
const log = ext.stages[1].parts[0];
if (log.kind !== "log") throw new Error("stage 2 is the log");

describe("noteLines", () => {
  it("an empty slot shows its gap; a picked one its sentence", () => {
    const lines = noteLines(note.slots, { "0": note.slots[0].options.findIndex((o) => o.correct) });
    expect(lines[0]).toEqual({ kind: "text", text: note.slots[0].options.find((o) => o.correct)?.text });
    expect(lines[1]).toEqual({ kind: "gap", label: note.slots[1].label });
  });

  it("a leave-it-out choice prints nothing in the email", () => {
    note.slots.forEach((s, si) => {
      s.options.forEach((o, oi) => {
        if (!o.leaveOut) return;
        const [line] = noteLines([s], { "0": oi });
        expect(line, `slot ${si}`).toEqual({ kind: "none" });
      });
    });
    const own = note.slots.findIndex((s) => s.label === "Owning up");
    expect(note.slots[own].options.some((o) => o.leaveOut && /Leave it out/.test(o.text))).toBe(true);
  });

  it("every leave-it-out option is a wrong answer, and is written as one", () => {
    for (const s of note.slots) for (const o of s.options) if (o.leaveOut) {
      expect(o.correct).toBeFalsy();
      expect(o.text).toMatch(/^\(Leave .* out/);
    }
  });
});

describe("the finished note tells Dan the whole truth", () => {
  const finished = noteLines(note.slots, reveal.compose(note.slots))
    .map((l) => (l.kind === "text" ? l.text : ""))
    .join(" ");
  it("covers every slip in Kit's log", () => {
    const slips = log.lines.filter((l) => l.rule);
    expect(slips.map((l) => l.time)).toEqual(["18:40", "18:52", "19:44", "20:15", "22:30"]);
    expect(finished).toMatch(/Tillstone/); // 18:40
    expect(finished).toMatch(/18:52/);
    expect(finished).toMatch(/exported/); // 19:44
    expect(finished).toMatch(/20:15/);
    expect(finished).toMatch(/password/);
    expect(finished).toMatch(/22:30/);
  });
  it("and the debrief still says so", () => {
    expect(ext.debrief.summary).toMatch(/whole truth/);
  });
});
