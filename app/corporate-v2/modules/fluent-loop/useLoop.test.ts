import { describe, expect, it } from "vitest";
import { stoppedOnServer, type LoopState } from "./useLoop";

const before: LoopState = {
  messages: [{ id: "a", role: "user", text: "First prompt" }, { id: "b", role: "assistant", text: "First reply" }],
  turns: ["First prompt"],
  replies: ["First reply"],
  grades: [],
  busy: false,
  status: "",
  leak: null,
  allowance: null,
  stops: 0,
};

describe("a send the server stops", () => {
  it("takes the send back off the screen and shows the server's line as a stop line", () => {
    const now: LoopState = {
      ...before,
      busy: true,
      status: "Scoring your prompt…",
      turns: [...before.turns, "Second prompt"],
      messages: [...before.messages, { id: "c", role: "user", text: "Second prompt" }, { id: "d", role: "assistant", text: "", pending: true }],
    };
    const line = "That looks like a real email address. Swap it for a made-up one and send it again.";
    const out = stoppedOnServer(now, before, line);
    expect(out.busy).toBe(false);
    expect(out.turns).toEqual(["First prompt"]);
    expect(out.messages).toEqual(before.messages);
    /* LoopPractice shows a status that starts "Stopped" as the stop line. */
    expect(out.status).toBe(`Stopped. ${line}`);
    expect(out.status.startsWith("Stopped")).toBe(true);
    /* every stop is counted, so the line by the composer is announced again */
    expect(out.stops).toBe(1);
    expect(stoppedOnServer(out, before, line).stops).toBe(2);
  });

  it("still says something useful when the server sent no line", () => {
    expect(stoppedOnServer(before, before, undefined).status).toBe("Stopped. That looks like real data. Swap it for a made-up one and send it again.");
  });
});

describe("a library send the server stops (own work, an unscored turn)", () => {
  it("takes the turn back, keeps what was there, and shows the brackets line", () => {
    const now: LoopState = {
      ...before,
      busy: true,
      status: "Sending…",
      turns: [...before.turns, "Ring the client on 01632 960123 first."],
      messages: [...before.messages, { id: "c", role: "user", text: "Ring the client on 01632 960123 first." }],
    };
    /* the route's line (ownWorkStopLine, pinned in app/lib/libraryPracticeCheck.test.ts) */
    const line = "That looks like a phone number. Put it in square brackets, like [phone number], and send it again.";
    const out = stoppedOnServer(now, before, line);
    expect(out.busy).toBe(false);
    expect(out.turns).toEqual(before.turns);
    expect(out.messages).toEqual(before.messages);
    expect(out.status).toBe(`Stopped. ${line}`);
  });
});

describe("the composer keeps the learner's text on a stop", () => {
  it("LoopPractice clears the draft only when the send was not stopped", async () => {
    const { readFileSync } = await import("fs");
    const { join } = await import("path");
    const src = readFileSync(join(process.cwd(), "app/corporate-v2/modules/fluent-loop/LoopPractice.tsx"), "utf8");
    expect(src).toMatch(/if \(r !== "stopped"\) setDraft\(""\)/);
    expect(src).toMatch(/st\.status\.startsWith\("Stopped"\)/);
  });
});
