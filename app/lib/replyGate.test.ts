import { describe, expect, it } from "vitest";
import { lastBoundary, ReplyGate } from "./replyGate";

function run(chunks: string[], stop: string | null) {
  const g = new ReplyGate();
  let shown = "";
  for (const c of chunks) shown += g.push(c);
  shown += g.end(stop);
  return { shown, sent: g.sent };
}

describe("lastBoundary", () => {
  it("ends after a sentence and the space that follows it, or after a line break", () => {
    expect(lastBoundary("One. Two")).toBe(5);
    expect(lastBoundary("A list:\n- first")).toBe(8);
    expect(lastBoundary("No end yet")).toBe(0);
    expect(lastBoundary('He said "yes." Then')).toBe(15);
    expect(lastBoundary("**Done.** Next")).toBe(10);
  });
  it("does not split a figure or a decimal", () => {
    expect(lastBoundary("It cost £3.50 in")).toBe(0);
  });
});

describe("ReplyGate", () => {
  it("shows a reply that finished normally in full, tail included", () => {
    const r = run(["Here is the ask. It is one ", "page long. Thank", " you"], "end_turn");
    expect(r.shown).toBe("Here is the ask. It is one page long. Thank you");
    expect(r.sent).toBe(r.shown.length);
  });

  it("drops the cut sentence when the reply hit max_tokens", () => {
    const r = run(["Here is the ask. It is one ", "page long. The incident started at", " 09:14 when the"], "max_tokens");
    expect(r.shown).toBe("Here is the ask. It is one page long. ");
  });

  it("keeps finished lines of a list and drops the cut last item", () => {
    const r = run(["Actions:\n- Call the client.\n- Send the notice", " by Friday and"], "max_tokens");
    expect(r.shown).toBe("Actions:\n- Call the client.\n");
  });

  it("holds text until a sentence ends, so nothing half-written is shown early", () => {
    const g = new ReplyGate();
    expect(g.push("The summary")).toBe("");
    expect(g.push(" is ready. And")).toBe("The summary is ready. ");
    expect(g.sent).toBe(22);
  });

  it("shows nothing when a cut reply never finished a sentence, so the caller can serve its fallback", () => {
    const r = run(["A very long opening clause that never", " reaches its end"], "max_tokens");
    expect(r.shown).toBe("");
    expect(r.sent).toBe(0);
  });

  it("treats a broken stream (no stop reason) like a cut one", () => {
    expect(run(["Done. Half", " a"], null).shown).toBe("Done. ");
  });
});
