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
  });

  it("still says something useful when the server sent no line", () => {
    expect(stoppedOnServer(before, before, undefined).status).toBe("Stopped. That looks like real data. Swap it for a made-up one and send it again.");
  });
});
