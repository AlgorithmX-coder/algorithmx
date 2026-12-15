import { describe, expect, it } from "vitest";
import type { LoopTurn } from "@/app/ai-cleared/engine/types";
import { fluentScriptedReply, fluentTurnReply } from "./scripted";

const TURN: LoopTurn = {
  instruction: "One send.",
  rubric: { requires: ["reader", "task", "format", "material"], goal: "A list." },
  scripted: { shaped: "SHAPED", flat: "FLAT" },
};

describe("the offline reply for one turn", () => {
  it("answers a shaped prompt with the turn's own reply", () => {
    expect(fluentTurnReply(TURN, "For the buying team: list each short line as a table, from the file.", 1)).toBe("SHAPED");
  });

  it("answers a bare prompt with the turn's flat reply", () => {
    expect(fluentTurnReply(TURN, "delivery", 1)).toBe("FLAT");
  });

  it("falls back to the generic reply for a turn without its own", () => {
    const p = "Summarise the report";
    expect(fluentTurnReply({ instruction: "x" }, p, 1, "Doc")).toBe(fluentScriptedReply(p, 1, "Doc"));
    expect(fluentTurnReply(undefined, p, 1)).toBe(fluentScriptedReply(p, 1));
  });

  it("uses the generic flat reply when the turn gives only a shaped one", () => {
    const p = "delivery";
    expect(fluentTurnReply({ ...TURN, scripted: { shaped: "SHAPED" } }, p, 1, "Doc")).toBe(fluentScriptedReply(p, 1, "Doc"));
  });
});
