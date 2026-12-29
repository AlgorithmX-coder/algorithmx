import { describe, expect, it } from "vitest";
import { EXTENSIONS } from "./index";
import { finishedNote, finishedUnit, notePart, readFinished } from "./finished";
import { reveal } from "./marking";

/* Opening a finished extension again: what was saved at the finish is read
 * back, and an account that finished before that save existed still gets a
 * finished screen with the model note, labelled as the model. */

const ext = EXTENSIONS[1];
const stages = ext.stages.length;
const wrap = (keep: unknown) => ({ x: 1, k: JSON.stringify(keep) });

describe("readFinished", () => {
  it("reads a run saved at the debrief", () => {
    const keep = { step: stages + 1, "s3/note/picks": { "0": 0 } };
    expect(readFinished(wrap(keep), stages)).toEqual(keep);
  });
  it("ignores a save that is not at the debrief, a broken save and nothing at all", () => {
    expect(readFinished(wrap({ step: 2 }), stages)).toBeNull();
    expect(readFinished({ x: 1, k: "{not json" }, stages)).toBeNull();
    expect(readFinished({ v: 1, k: "{}" }, stages)).toBeNull();
    expect(readFinished(null, stages)).toBeNull();
    expect(readFinished(undefined, stages)).toBeNull();
    expect(readFinished(wrap([1, 2]), stages)).toBeNull();
  });
  it("keeps the finish under its own unit, apart from the place in progress", () => {
    expect(finishedUnit(1)).toBe("ext-1-done");
    expect(finishedUnit(1)).not.toBe("ext-1");
  });
});

describe("finishedNote", () => {
  const part = notePart(ext);
  it("finds the note to Dan in stage 4", () => {
    expect(part?.key).toBe(`s${stages - 1}/note/picks`);
    expect(part?.to).toMatch(/Dan/);
  });
  if (!part) return;
  const model = part.slots.map((s) => s.options.find((o) => o.correct)?.text);

  it("is the learner's own note when every slot was finished", () => {
    const note = finishedNote(part.slots, reveal.compose(part.slots));
    expect(note.source).toBe("yours");
    expect(note.lines).toEqual(model);
  });
  it("is the model note, and says so, when nothing was kept (finished before this fix)", () => {
    expect(finishedNote(part.slots, null)).toEqual({ lines: model, source: "model" });
    expect(finishedNote(part.slots, {}).source).toBe("model");
  });
  it("says partly when a slot has no saved pick (the note grew after they finished)", () => {
    const picks = reveal.compose(part.slots);
    delete picks[String(part.slots.length - 1)];
    const note = finishedNote(part.slots, picks);
    expect(note.source).toBe("partly");
    expect(note.lines).toEqual(model);
  });
});
