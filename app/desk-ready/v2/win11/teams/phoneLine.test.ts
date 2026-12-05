import { describe, expect, it } from "vitest";
import { addLines, digitsOf, lineFor, saidAt } from "./voicemail";
import { emptyTeams, type PhoneLine } from "./tmState";
import { ensureTeams } from "./teamsNeeds";
import { mergeNeeds } from "../ensure";

const TOM: PhoneLine = {
  id: "line-tom",
  number: "01632 960 552",
  name: "Tom Hale",
  company: "Harlow Packaging",
  seconds: 20,
  lines: [
    { at: 0, who: "them", text: "Harlow Packaging, Tom speaking." },
    { at: 3, who: "me", text: "Hello Tom, it's Jordan at Northfield." },
    { at: 9, who: "them", text: "No, we haven't changed our bank." },
  ],
};

describe("numbers that answer", () => {
  it("matches a number on its digits, however it is spaced", () => {
    const t = addLines(emptyTeams(), [TOM]);
    expect(digitsOf("01632 960 552")).toBe("01632960552");
    expect(lineFor(t, "01632960552")?.id).toBe("line-tom");
    expect(lineFor(t, "(01632) 960-552")?.id).toBe("line-tom");
    expect(lineFor(t, "01632 960 525")).toBeUndefined();
    expect(lineFor(t, "")).toBeUndefined();
  });
  it("shows what has been said so far, and everything at the end", () => {
    expect(saidAt(TOM, 0).length).toBe(1);
    expect(saidAt(TOM, 4).length).toBe(2);
    expect(saidAt(TOM, 20).length).toBe(3);
  });
  it("a step's lines are added, and brought up to date by id", () => {
    const t1 = ensureTeams(emptyTeams(), { lines: [TOM] }, 0);
    expect(t1.lines?.length).toBe(1);
    const t2 = ensureTeams(t1, { lines: [{ ...TOM, name: "Tom Hale (Harlow)" }] }, 0);
    expect(t2.lines?.length).toBe(1);
    expect(t2.lines?.[0].name).toBe("Tom Hale (Harlow)");
  });
  it("a run of steps put back keeps its lines, voicemails and calls", () => {
    const m = mergeNeeds([{ teams: { lines: [TOM] } }, { teams: { calls: [{ id: "c1", name: "A", number: "1", at: 0, way: "in", seconds: 3 }] } }]);
    expect(m.teams?.lines?.length).toBe(1);
    expect(m.teams?.calls?.length).toBe(1);
  });
});
