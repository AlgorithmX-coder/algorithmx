import { describe, expect, it } from "vitest";
import { CODE_LENGTH, typedCode } from "./typedCode";

describe("typedCode", () => {
  it("drops the spaces a child copies off the card's keys", () => {
    expect(typedCode("W V M 9 3 X Y")).toBe("WVM93XY");
  });

  it("always has room for the hyphen", () => {
    expect(typedCode("w v m 9 - 3 x y")).toBe("WVM9-3XY");
    expect(typedCode("WVM9-3XY")).toHaveLength(CODE_LENGTH);
  });

  it("keeps one hyphen where it was typed and ignores other punctuation", () => {
    expect(typedCode("wvm9--3xy")).toBe("WVM9-3XY");
    expect(typedCode("WVM9_3XY.")).toBe("WVM93XY");
  });

  it("holds one code and no more", () => {
    expect(typedCode("WVM9-3XYZZZ")).toBe("WVM9-3XY");
  });
});
