import { describe, expect, it } from "vitest";
import { longestRun, tagColumnWeights, tagPieceWords } from "./nameTagPieces";

describe("name tag piece wrapping", () => {
  it("breaks an address only after the @", () => {
    expect(tagPieceWords("office@puddlehill")).toEqual([["office@", "puddlehill"]]);
    expect(tagPieceWords("no-reply@roblox")).toEqual([["no-reply@", "roblox"]]);
  });

  it("keeps a copycat's dash inside its run, so it never looks like a line-end hyphen", () => {
    expect(tagPieceWords("office@puddle-hill")).toEqual([["office@", "puddle-hill"]]);
  });

  it("never splits a leading dot from its ending, but may break after an inner dot", () => {
    expect(tagPieceWords(".org")).toEqual([[".org"]]);
    expect(tagPieceWords("mail.puddle")).toEqual([["mail.", "puddle"]]);
  });

  it("splits names at spaces", () => {
    expect(tagPieceWords("Puddle Hill School")).toEqual([["Puddle"], ["Hill"], ["School"]]);
    expect(longestRun("Puddle Hill School")).toBe(6);
  });

  it("weights each column by the longest run in either row", () => {
    expect(
      tagColumnWeights([
        ["Puddle Hill School", "office@puddlehill", ".org"],
        ["Puddle Hill School", "office@puddle-hill", ".win"],
      ]),
    ).toEqual([8.5, 13.5, 6.5]);
  });
});
