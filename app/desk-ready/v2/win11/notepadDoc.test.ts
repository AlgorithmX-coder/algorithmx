import { describe, expect, it } from "vitest";
import { caretPos, docReducer, isDirty, newDoc, selectedText, suggestedName, type DocAction, type NoteDoc } from "./notepadDoc";

/** Type text one key at a time, like a person. */
function typeChars(d: NoteDoc, s: string, start = 1000, gap = 150): NoteDoc {
  let doc = d;
  let t = start;
  for (const ch of s) {
    const c = doc.sel.end;
    const text = doc.text.slice(0, c) + ch + doc.text.slice(c);
    doc = docReducer(doc, { type: "edit", text, sel: { start: c + 1, end: c + 1 }, now: (t += gap) });
  }
  return doc;
}
const run = (d: NoteDoc, ...a: DocAction[]) => a.reduce(docReducer, d);

describe("notepad undo/redo", () => {
  it("type oops then Ctrl+Z removes the whole word", () => {
    let d = typeChars(newDoc(), "oops");
    expect(d.text).toBe("oops");
    d = docReducer(d, { type: "undo" });
    expect(d.text).toBe("");
  });
  it("undo on an empty document does nothing", () => {
    const d = docReducer(newDoc(), { type: "undo" });
    expect(d.text).toBe("");
    expect(d.undo.length).toBe(0);
  });
  it("a pause starts a new undo step", () => {
    let d = typeChars(newDoc(), "Hello", 1000);
    d = typeChars(d, " there", 10_000);
    d = docReducer(d, { type: "undo" });
    expect(d.text).toBe("Hello");
  });
  it("a new line starts a new undo step", () => {
    let d = typeChars(newDoc(), "Line one");
    d = typeChars(d, "\nTwo", 2300, 100);
    expect(d.text).toBe("Line one\nTwo");
    d = docReducer(d, { type: "undo" });
    expect(d.text).toBe("Line one");
  });
  it("redo brings it back, and a new edit clears redo", () => {
    let d = typeChars(newDoc(), "abc");
    d = run(d, { type: "undo" }, { type: "redo" });
    expect(d.text).toBe("abc");
    d = run(d, { type: "undo" });
    d = typeChars(d, "x", 50_000);
    expect(d.redo.length).toBe(0);
    expect(run(d, { type: "redo" }).text).toBe("x");
  });
  it("paste is its own step", () => {
    let d = typeChars(newDoc(), "Hi ");
    d = docReducer(d, { type: "insert", text: "Daniel", now: 1500 });
    expect(d.text).toBe("Hi Daniel");
    d = docReducer(d, { type: "undo" });
    expect(d.text).toBe("Hi ");
  });
  it("select all then delete, then undo restores", () => {
    let d = typeChars(newDoc(), "Timesheet");
    d = run(d, { type: "selectAll" });
    expect(selectedText(d)).toBe("Timesheet");
    d = run(d, { type: "deleteSel", now: 9000 });
    expect(d.text).toBe("");
    d = run(d, { type: "undo" });
    expect(d.text).toBe("Timesheet");
  });
});

describe("notepad document state", () => {
  it("knows when there are unsaved changes", () => {
    let d = newDoc("saved text", "Notes.txt", "n1");
    expect(isDirty(d)).toBe(false);
    d = typeChars(d, "!");
    expect(isDirty(d)).toBe(true);
    d = docReducer(d, { type: "saved", fileId: "n1", name: "Notes.txt" });
    expect(isDirty(d)).toBe(false);
  });
  it("reports line and column like the status bar", () => {
    const d = typeChars(newDoc(), "ab\ncde");
    expect(caretPos(d)).toEqual({ ln: 2, col: 4 });
  });
  it("suggests a name from the first line", () => {
    expect(suggestedName(typeChars(newDoc(), "Hours for Monday"))).toBe("Hours for Monday.txt");
    expect(suggestedName(newDoc())).toBe("Untitled.txt");
  });
});
