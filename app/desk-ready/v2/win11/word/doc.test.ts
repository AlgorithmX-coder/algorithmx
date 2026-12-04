import { describe, expect, it } from "vitest";
import {
  addComment,
  applyStyle,
  autoList,
  backspace,
  caret,
  changeList,
  controlValue,
  deleteRange,
  docOut,
  findAll,
  formatRange,
  formatTarget,
  fragment,
  insertFragment,
  insertTable,
  insertText,
  listLabels,
  makeDoc,
  nextCell,
  paraText,
  placeholderAt,
  replaceAll,
  replyComment,
  resolveChanges,
  resolveComment,
  setControl,
  splitPara,
  tableOp,
  toggleList,
  wordAt,
  zoneOrder,
  type WDoc,
} from "./doc";
import { docIssues, textIssues } from "./spell";
import { readDoc, writeDoc } from "./file";

const ids = (d: WDoc) => zoneOrder(d, "body");
const texts = (d: WDoc) => docOut(d).body.map((p) => p.text);

describe("typing", () => {
  it("types into a paragraph and keeps the formatting of the letter before", () => {
    const d = makeDoc([{ runs: [{ t: "Hello", b: true }, " there"] }]);
    const p = ids(d)[0];
    const r = insertText(d, caret({ p, o: 5 }), "!");
    expect(paraText(r.doc.blocks[0] as never)).toBe("Hello! there");
    expect((r.doc.blocks[0] as { runs: { t: string; b?: boolean }[] }).runs[0]).toEqual({ t: "Hello!", b: true });
    expect(r.sel.a.o).toBe(6);
  });
  it("replaces a selection", () => {
    const d = makeDoc(["Patal"]);
    const p = ids(d)[0];
    const r = insertText(d, { a: { p, o: 3 }, f: { p, o: 4 } }, "e");
    expect(texts(r.doc)).toEqual(["Patel"]);
  });
  it("Enter at the end of a heading starts a Normal paragraph", () => {
    const d = makeDoc([{ style: "Heading 1", text: "Who to ask" }]);
    const p = ids(d)[0];
    const r = splitPara(d, caret({ p, o: 10 }));
    expect(docOut(r.doc).body.map((x) => x.style)).toEqual(["Heading 1", "Normal"]);
    expect(r.sel.a.p).toBe(ids(r.doc)[1]);
  });
  it("Enter in the middle splits the text", () => {
    const d = makeDoc(["one two"]);
    const r = splitPara(d, caret({ p: ids(d)[0], o: 3 }));
    expect(texts(r.doc)).toEqual(["one", " two"]);
  });
  it("Backspace at the start joins to the paragraph before", () => {
    const d = makeDoc(["one", "two"]);
    const r = backspace(d, caret({ p: ids(d)[1], o: 0 }));
    expect(texts(r.doc)).toEqual(["onetwo"]);
    expect(r.sel.a).toEqual({ p: ids(d)[0], o: 3 });
  });
  it("deletes across paragraphs", () => {
    const d = makeDoc(["alpha", "beta", "gamma"]);
    const [a, , c] = ids(d);
    const r = deleteRange(d, { a: { p: a, o: 2 }, f: { p: c, o: 2 } });
    expect(texts(r.doc)).toEqual(["almma"]);
  });
  it("Ctrl+B with nothing selected bolds the word the caret is in", () => {
    const d = makeDoc(["make this bold"]);
    const p = ids(d)[0];
    const t = formatTarget(d, caret({ p, o: 7 }))!;
    expect(t).toEqual({ a: { p, o: 5 }, f: { p, o: 9 } });
    const r = formatRange(d, t, { b: true });
    expect((r.blocks[0] as { runs: unknown[] }).runs).toEqual([{ t: "make " }, { t: "this", b: true }, { t: " bold" }]);
  });
  it("double-click takes a word and the space after", () => {
    expect(wordAt("one two three", 5)).toEqual([4, 8]);
  });
});

describe("styles and lists", () => {
  it("a heading style clears the fake bold and big size", () => {
    const d = makeDoc([{ runs: [{ t: "Goods-in procedure", b: true, size: 16 }] }]);
    const r = applyStyle(d, ids(d), "Title");
    const out = docOut(r).body[0];
    expect(out.style).toBe("Title");
    expect(out.allBold).toBe(false);
    expect(out.size).toBeNull();
  });
  it("numbering counts up and restarts after other text", () => {
    let d = makeDoc(["a", "b", "c", "Heading", "d", "e"]);
    const p = ids(d);
    d = toggleList(d, [p[0], p[1], p[2]], "number");
    d = toggleList(d, [p[4], p[5]], "number");
    const l = listLabels(d);
    expect([l.get(p[0]), l.get(p[1]), l.get(p[2]), l.get(p[4]), l.get(p[5])]).toEqual(["1.", "2.", "3.", "1.", "2."]);
    expect(docOut(d).body[0].style).toBe("List Paragraph");
  });
  it("Numbering again on a numbered list turns it off", () => {
    let d = makeDoc(["a", "b"]);
    d = toggleList(d, ids(d), "number");
    d = toggleList(d, ids(d), "number");
    expect(docOut(d).body.map((x) => x.list)).toEqual([null, null]);
  });
  it("AutoFormat makes '1. ' on an empty line a real list", () => {
    const d = makeDoc([""]);
    const p = ids(d)[0];
    const typed = insertText(d, caret({ p, o: 0 }), "1. ").doc;
    const r = autoList(typed, p)!;
    expect(docOut(r).body[0].list).toBe("number");
    expect(docOut(r).body[0].text).toBe("");
  });
  it("AutoFormat leaves '1. ' typed in front of words alone", () => {
    const d = makeDoc(["Check the van"]);
    const p = ids(d)[0];
    const typed = insertText(d, caret({ p, o: 0 }), "1. ").doc;
    expect(autoList(typed, p)).toBeNull();
  });
  it("Backspace at the start of a list item removes the number first", () => {
    let d = makeDoc(["a"]);
    d = toggleList(d, ids(d), "bullet");
    const r = backspace(d, caret({ p: ids(d)[0], o: 0 }));
    expect(docOut(r.doc).body[0].list).toBeNull();
  });
});

describe("tables", () => {
  it("inserts a table at an empty paragraph, with a paragraph after", () => {
    const d = makeDoc(["Who to ask", ""]);
    const r = insertTable(d, { p: ids(d)[1], o: 0 }, 2, 3)!;
    expect(r.doc.blocks.map((b) => b.kind)).toEqual(["p", "table", "p"]);
    expect(docOut(r.doc).tables[0].rows).toEqual([
      ["", "", ""],
      ["", "", ""],
    ]);
  });
  it("Tab on the last cell adds a row", () => {
    const d = makeDoc([{ table: [["a", "b"]] }]);
    const t = d.blocks[0] as { rows: { id: string }[][] };
    const r = nextCell(d, t.rows[0][1].id)!;
    expect(docOut(r.doc).tables[0].rows.length).toBe(2);
  });
  it("adds and deletes columns", () => {
    const d = makeDoc([{ table: [["a", "b"], ["c", "d"]] }]);
    const t = d.blocks[0] as { rows: { id: string }[][] };
    const r1 = tableOp(d, t.rows[0][0].id, "colRight")!;
    expect(docOut(r1.doc).tables[0].rows[0]).toEqual(["a", "", "b"]);
    const r2 = tableOp(r1.doc, t.rows[1][1].id, "delRow")!;
    expect(docOut(r2.doc).tables[0].rows).toEqual([["a", "", "b"]]);
  });
});

describe("tracked changes", () => {
  const sarah = (): WDoc =>
    makeDoc(
      [
        "Check the delivery note.",
        { runs: ["Count ", { t: "every second", ins: "c1" }, { t: "each", del: "c2" }, " pallet."] },
        { runs: [{ t: "Fax the supplier.", del: "c3" }], del: "c3" },
        "Sign the note.",
      ],
      {
        changes: {
          c1: { id: "c1", kind: "ins", author: "Sarah Patel", at: 1 },
          c2: { id: "c2", kind: "del", author: "Sarah Patel", at: 1 },
          c3: { id: "c3", kind: "del", author: "Sarah Patel", at: 1 },
        },
      },
    );
  it("lists the changes in order", () => {
    expect(changeList(sarah()).map((c) => [c.id, c.kind, c.text])).toEqual([
      ["c1", "ins", "every second"],
      ["c2", "del", "each"],
      ["c3", "del", "Fax the supplier.\n"],
    ]);
  });
  it("accepting a deleted paragraph removes it", () => {
    const r = resolveChanges(sarah(), ["c3"], true);
    expect(texts(r)).toEqual(["Check the delivery note.", "Count every second pallet.", "Sign the note."]);
    expect(docOut(r).body[1].raw).toBe("Count every secondeach pallet.");
  });
  it("rejecting an insertion and a deletion puts the old words back", () => {
    const r = resolveChanges(sarah(), ["c1", "c2"], false);
    expect(texts(r)[1]).toBe("Count each pallet.");
    expect(changeList(r).map((c) => c.id)).toEqual(["c3"]);
  });
  it("typing with Track Changes on marks it as yours", () => {
    let d = makeDoc(["Phone 412"]);
    d = { ...d, track: true };
    const p = ids(d)[0];
    const del = deleteRange(d, { a: { p, o: 8 }, f: { p, o: 9 } }, { author: "Jordan Miles", at: 5 });
    const ins = insertText(del.doc, caret({ p, o: 9 }), "5", { author: "Jordan Miles", at: 5 });
    const ch = changeList(ins.doc);
    expect(ch.map((c) => [c.kind, c.text, c.author])).toEqual([
      ["del", "2", "Jordan Miles"],
      ["ins", "5", "Jordan Miles"],
    ]);
    expect(docOut(ins.doc).body[0].text).toBe("Phone 415");
    expect(docOut(ins.doc).body[0].raw).toBe("Phone 4125");
  });
  it("deleting your own tracked typing really removes it", () => {
    let d = makeDoc(["ab"]);
    d = { ...d, track: true };
    const p = ids(d)[0];
    const r1 = insertText(d, caret({ p, o: 2 }), "xy", { author: "Jordan Miles" });
    const r2 = backspace(r1.doc, r1.sel, { author: "Jordan Miles" });
    expect(docOut(r2.doc).body[0].raw).toBe("abx");
  });
  it("Enter with tracking on is an inserted paragraph mark; rejecting joins it back", () => {
    let d = makeDoc(["onetwo"]);
    d = { ...d, track: true };
    const r = splitPara(d, caret({ p: ids(d)[0], o: 3 }), { author: "Jordan Miles" });
    expect(texts(r.doc)).toEqual(["one", "two"]);
    const back = resolveChanges(r.doc, changeList(r.doc).map((c) => c.id), false);
    expect(texts(back)).toEqual(["onetwo"]);
  });
});

describe("comments", () => {
  it("adds, replies and resolves", () => {
    const d = makeDoc(["Call Sarah on 412."]);
    const p = ids(d)[0];
    const a = addComment(d, { a: { p, o: 14 }, f: { p, o: 17 } }, "Is this right?", "Sarah Patel", 1);
    const b = replyComment(a.doc, a.id, "Yes, it is 415 now.", "Jordan Miles", 2);
    const c = resolveComment(b, a.id, true);
    const out = docOut(c).comments[0];
    expect(out.anchor).toBe("412");
    expect(out.replies).toEqual([{ author: "Jordan Miles", text: "Yes, it is 415 now." }]);
    expect(out.resolved).toBe(true);
  });
});

describe("find and replace", () => {
  it("finds and replaces whole words, matching case when asked", () => {
    const d = makeDoc(["Sarah Patal, Patal", "patal"]);
    expect(findAll(d, "Patal").length).toBe(3);
    expect(findAll(d, "Patal", { matchCase: true }).length).toBe(2);
    const r = replaceAll(d, "Patal", "Patel", { matchCase: true });
    expect(r.count).toBe(2);
    expect(texts(r.doc)).toEqual(["Sarah Patel, Patel", "patal"]);
  });
});

describe("placeholders and content controls", () => {
  const form = () =>
    makeDoc(
      [
        { runs: ["Name: ", { t: "Click or tap here to enter text.", cc: "name", ph: true }] },
        { runs: ["Team: ", { t: "Choose an item.", cc: "team", ph: true }] },
        { runs: [{ t: "☐", cc: "ok" }, " I have checked the dates"] },
        { runs: ["Dear ", { t: "[Name]", ph: true }, ","] },
      ],
      {
        controls: {
          name: { id: "name", type: "text", title: "Name", ph: "Click or tap here to enter text." },
          team: { id: "team", type: "drop", title: "Team", ph: "Choose an item.", options: ["Office", "Warehouse"] },
          ok: { id: "ok", type: "check", title: "Checked", ph: "" },
        },
      },
    );
  it("typing in an empty text control replaces its prompt", () => {
    const d = form();
    const p = ids(d)[0];
    const r = insertText(d, caret({ p, o: 10 }), "J");
    expect(controlValue(r.doc, "name")).toBe("J");
    const r2 = insertText(r.doc, r.sel, "ordan Miles");
    expect(controlValue(r2.doc, "name")).toBe("Jordan Miles");
    expect(docOut(r2.doc).body[0].text).toBe("Name: Jordan Miles");
  });
  it("emptying a text control brings its prompt back", () => {
    const d = form();
    const p = ids(d)[0];
    const r = insertText(d, caret({ p, o: 8 }), "Jo");
    const r2 = deleteRange(r.doc, { a: { p, o: 6 }, f: { p, o: 8 } });
    expect(controlValue(r2.doc, "name")).toBe("");
    expect(docOut(r2.doc).body[0].text).toBe("Name: Click or tap here to enter text.");
  });
  it("drop-down and tick box are set by choosing", () => {
    let d = setControl(form(), "team", "Office");
    d = setControl(d, "ok", "1");
    const out = docOut(d).controls;
    expect(out.find((c) => c.id === "team")!.value).toBe("Office");
    expect(out.find((c) => c.id === "ok")!.filled).toBe(true);
  });
  it("a click on a [placeholder] selects all of it, and typing replaces it", () => {
    const d = form();
    const p = ids(d)[3];
    const s = placeholderAt(d, { p, o: 7 })!;
    expect(s).toEqual({ a: { p, o: 5 }, f: { p, o: 11 } });
    const r = insertText(d, s, "Mr Ahmed");
    expect(texts(r.doc)[3]).toBe("Dear Mr Ahmed,");
    expect(docOut(r.doc).placeholders).toEqual([]);
    expect(docOut(d).placeholders).toEqual(["[Name]"]);
  });
});

describe("copy and paste", () => {
  it("pastes several paragraphs in the middle of one", () => {
    const d = makeDoc(["one two", "three", "four"]);
    const [a, b, c] = ids(d);
    const frag = fragment(d, { a: { p: b, o: 0 }, f: { p: c, o: 4 } });
    const r = insertFragment(d, caret({ p: a, o: 4 }), frag);
    expect(texts(r.doc)).toEqual(["one three", "fourtwo", "three", "four"]);
  });
});

describe("spelling and grammar", () => {
  it("finds British misspellings, American spellings and grammar slips", () => {
    const got = textIssues("Please recieve a extra the the color").map((i) => [i.kind, i.word, i.suggestions[0]]);
    expect(got).toEqual([
      ["spelling", "recieve", "receive"],
      ["grammar", "a", "an"],
      ["grammar", " the", ""],
      ["spelling", "color", "colour"],
    ]);
  });
  it("keeps capitals and knows a unit takes 'a'", () => {
    expect(textIssues("Remeber a unit").map((i) => i.suggestions[0])).toEqual(["Remember"]);
  });
  it("skips deleted text and ignored words", () => {
    const d = makeDoc([{ runs: ["ok ", { t: "recieve", del: "c1" }, " remeber"] }], { changes: { c1: { id: "c1", kind: "del", author: "x", at: 0 } } });
    expect(docIssues(d).map((i) => i.word)).toEqual(["remeber"]);
    const ig = { ...d, ignored: ["all:remeber"] };
    expect(docIssues(ig)).toEqual([]);
  });
});

describe("files", () => {
  it("writes and reads a document", () => {
    const d = makeDoc(["Hello"]);
    expect(readDoc(writeDoc(d))).toEqual(d);
    expect(readDoc("hello")).toBeNull();
  });
});
