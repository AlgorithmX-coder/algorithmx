import { describe, expect, it } from "vitest";
import { attachmentLines } from "./previewText";
import { writeDoc, writePdf } from "../word/file";
import { fireDrillDoc } from "../word/docs";

describe("Outlook's attachment preview text", () => {
  it("shows a Word file as its text, never as JSON", () => {
    const lines = attachmentLines(writeDoc(fireDrillDoc()), undefined)!;
    expect(lines[0]).toBe("Fire drill on Thursday");
    expect(lines.join("\n")).not.toMatch(/practice-word|[{}]/);
  });
  it("shows a PDF made in Word as its text", () => {
    const lines = attachmentLines(writePdf(fireDrillDoc(), "Documents/Notices/Fire drill notice.docx", "Fire drill notice.docx", false, 0), undefined)!;
    expect(lines[0]).toBe("Fire drill on Thursday");
    expect(lines.join("\n")).not.toMatch(/practice-pdf/);
  });
  it("keeps plain preview lines and plain text as they are", () => {
    expect(attachmentLines(undefined, "Invoice 4417\nTotal: £120")).toEqual(["Invoice 4417", "Total: £120"]);
    expect(attachmentLines("Monday jobs\nRing the bank", undefined)).toEqual(["Monday jobs", "Ring the bank"]);
  });
  it("gives null for data only an app can read, so the previewer offers to open it", () => {
    expect(attachmentLines('{"app":"something-else","v":1}', undefined)).toBeNull();
    expect(attachmentLines('{"broken"', '{"also":"data"}')).toBeNull();
  });
  it("prefers readable preview lines over unreadable content", () => {
    expect(attachmentLines('{"app":"x"}', "Page one")).toEqual(["Page one"]);
  });
  it("an empty file has no lines", () => {
    expect(attachmentLines(undefined, undefined)).toEqual([]);
    expect(attachmentLines("", undefined)).toEqual([]);
  });
});
