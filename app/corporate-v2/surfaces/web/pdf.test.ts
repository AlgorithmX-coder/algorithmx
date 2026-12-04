import { describe, expect, it } from "vitest";
import { countMatches, parseMarks, plainText, type PdfPage } from "./PdfViewer";

describe("PDF text layer marks", () => {
  it("splits drawn boxes and white text from plain text", () => {
    expect(parseMarks("Visitor: [[Ivo Example]], of {{hidden}}.")).toEqual([
      { text: "Visitor: ", kind: "plain" },
      { text: "Ivo Example", kind: "red" },
      { text: ", of ", kind: "plain" },
      { text: "hidden", kind: "hid" },
      { text: ".", kind: "plain" },
    ]);
  });

  it("keeps every covered word in the copied text", () => {
    expect(plainText("Injuries: [[a sprained wrist]]. First aid given.")).toBe("Injuries: a sprained wrist. First aid given.");
  });

  it("text with no marks is one plain run", () => {
    expect(parseMarks("Nothing hidden here")).toEqual([{ text: "Nothing hidden here", kind: "plain" }]);
  });

  it("Find counts words under the boxes, case-insensitive, across pages", () => {
    const pages: PdfPage[] = [
      { blocks: [{ t: "p", text: "He takes medication for [[Epilepsy]]." }], footer: "epilepsy" },
      { blocks: [{ t: "kv", rows: [["Note", "{{epilepsy}}"]] }] },
    ];
    expect(countMatches(pages, "epilepsy")).toBe(3);
    expect(countMatches(pages, "")).toBe(0);
  });
});
