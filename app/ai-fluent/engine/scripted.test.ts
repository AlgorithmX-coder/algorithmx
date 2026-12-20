import { describe, expect, it } from "vitest";
import type { LoopTurn } from "@/app/ai-cleared/engine/types";
import { fluentScriptedReply, fluentTurnReply, turnIndexFor } from "./scripted";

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

describe("which turn a send answers (turnIndexFor)", () => {
  const two = [{ role: "user" }, { role: "assistant" }, { role: "user" }, { role: "assistant" }];

  it("uses the index the player sent, even with no history (a practice without follow-ups)", () => {
    expect(turnIndexFor(0, [], 3)).toBe(0);
    expect(turnIndexFor(1, [], 3)).toBe(1);
    expect(turnIndexFor(2, [], 3)).toBe(2);
  });

  it("prefers the sent index to the history (a new chat part-way through)", () => {
    expect(turnIndexFor(2, [], 3)).toBe(2);
    expect(turnIndexFor(1, two, 3)).toBe(1);
  });

  it("counts the learner's turns in the history when no index is sent", () => {
    expect(turnIndexFor(undefined, [], 3)).toBe(0);
    expect(turnIndexFor(undefined, two, 3)).toBe(2);
  });

  it("never goes past the practice's last turn", () => {
    expect(turnIndexFor(7, [], 2)).toBe(1);
    expect(turnIndexFor(undefined, [...two, ...two], 2)).toBe(1);
    expect(turnIndexFor(0, [], 0)).toBe(0);
  });
});

describe("the generic reply names nothing", () => {
  const prompts = [
    "Summarise this",
    "Summarise this for my manager as three bullets",
    "For the finance director: three bullets, under 120 words, plain English, no jargon, risks first.",
  ];
  it("has no figure, name or subject in any of its forms", () => {
    for (const p of prompts) {
      for (const turn of [1, 2]) {
        for (const material of [undefined, "Doc"]) {
          const r = fluentScriptedReply(p, turn, material);
          expect(r.replace(/^\d+\. /gm, "")).not.toMatch(/\d/);
          expect(r).not.toMatch(/overdue|balance|disput|escalat|invoice|debtor|amount|terms/i);
        }
      }
    }
  });
});
