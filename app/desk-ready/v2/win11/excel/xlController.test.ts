import { describe, expect, it } from "vitest";
import { createController, freshState } from "../controller";
import { findByPath, formatSize, getNode } from "../fs";
import { northfieldFs } from "../seed";
import type { EventInput, SimState } from "../types";
import type { ExcelState } from "./state";
import { isWorkbookContent } from "./file";

const NOW = new Date(2026, 10, 30, 10, 0).getTime();

function sim() {
  let s: SimState = freshState({ fs: northfieldFs(), open: [], desktopIcons: [] });
  const log: (EventInput & { t?: number })[] = [];
  const ctl = createController(
    () => s,
    (fn) => {
      s = fn(s);
    },
    (e) => log.push(e),
    () => NOW,
  );
  const xlOf = (id: string) => s.apps[id] as ExcelState;
  const ev = (type: string) => log.filter((e) => e.type === type) as Record<string, unknown>[];
  return { ctl, get: () => s, log, xlOf, ev };
}

const type = (ctl: ReturnType<typeof sim>["ctl"], id: string, cell: string, text: string, then: "down" | "right" | "none" = "down") => {
  ctl.excel.nameBox(id, cell);
  ctl.excel.startEdit(id, "enter", text);
  ctl.excel.commit(id, then);
};

describe("Excel on the practice computer", () => {
  it("opens from the taskbar on the Start screen, then a blank workbook", () => {
    const { ctl, xlOf, ev, get } = sim();
    const id = ctl.excel.open();
    expect(xlOf(id).start).toBe(true);
    expect(get().wm.wins.find((w) => w.id === id)?.app).toBe("excel");
    ctl.excel.blank(id);
    expect(xlOf(id).start).toBe(false);
    expect(xlOf(id).name).toMatch(/^Book\d+$/);
    expect(ev("workbookOpened")[0]).toMatchObject({ via: "new", sheets: ["Sheet1"] });
  });

  it("every seeded spreadsheet holds a real workbook and opens", () => {
    const { ctl, get, xlOf } = sim();
    const fs = get().fs;
    const books = Object.values(fs.nodes).filter((n) => n.name.endsWith(".xlsx"));
    expect(books.length).toBeGreaterThanOrEqual(12);
    for (const n of books) expect(isWorkbookContent(n.content)).toBe(true);
    expect(formatSize(findByPath(fs, "Downloads/Price list.xlsx")!)).toBe("24 KB");
    ctl.openItem(findByPath(fs, "Documents/Stock/Stock November.xlsx")!.id);
    const id = get().wm.focus!;
    expect(xlOf(id).wb.sheets.map((s) => s.name)).toEqual(["Aisle A", "Aisle B", "Aisle C"]);
  });

  it("types a table, sums it with AutoSum, formats it, saves it with Save As and reopens it", () => {
    const { ctl, xlOf, ev, get } = sim();
    const id = ctl.excel.blank();
    type(ctl, id, "A1", "Day", "right");
    type(ctl, id, "B1", "Sales");
    type(ctl, id, "A2", "Monday", "right");
    type(ctl, id, "B2", "£412.50");
    type(ctl, id, "A3", "Tuesday", "right");
    type(ctl, id, "B3", "389");
    ctl.excel.nameBox(id, "B4");
    ctl.excel.autoSum(id);
    expect(xlOf(id).edit?.text).toBe("=SUM(B2:B3)");
    ctl.excel.commit(id, "down");
    const wb = ctl.excel.workbook(id)!;
    expect(wb.sheets[0].cells.B4).toMatchObject({ formula: "=SUM(B2:B3)", value: 801.5, text: "£801.50" });
    expect(ev("cellEdited").find((e) => e.addr === "B4")).toMatchObject({ kind: "formula", via: "typed", value: 801.5 });
    ctl.excel.nameBox(id, "A1:B1");
    ctl.excel.toggle(id, "b");
    expect(ev("formatApplied").pop()).toMatchObject({ what: "bold", value: true, range: "A1:B1" });
    // Save As into Documents through the Windows box.
    ctl.excel.saveAsDialog(id);
    expect(get().fileDialog?.purpose).toEqual({ kind: "excelSave", winId: id });
    ctl.fdSetName("Week sales");
    expect(ctl.fdCommit(false)).toBeNull();
    const node = findByPath(get().fs, "Documents/Week sales.xlsx")!;
    expect(node).toBeDefined();
    expect(ev("workbookSaved")[0]).toMatchObject({ path: "Documents/Week sales.xlsx", via: "saveAs", format: "xlsx" });
    expect(xlOf(id).name).toBe("Week sales.xlsx");
    ctl.closeWin(id);
    expect(get().apps[id]).toBeUndefined();
    ctl.openItem(node.id);
    const again = ctl.excel.workbook("Documents/Week sales.xlsx")!;
    expect(again.windowId).not.toBeNull();
    expect(again.sheets[0].cells.B4.value).toBe(801.5);
    expect(again.sheets[0].cells.A1.style.b).toBe(true);
  });

  it("asks to save on close with real choices; Don't Save closes; Cancel keeps it open", () => {
    const { ctl, xlOf, get, ev } = sim();
    const id = ctl.excel.blank();
    type(ctl, id, "A1", "hello");
    ctl.closeWin(id);
    expect(xlOf(id).dialog?.kind).toBe("save");
    ctl.excel.saveDialogOk(id, "x", "", "cancel");
    expect(get().apps[id]).toBeDefined();
    ctl.closeWin(id);
    ctl.excel.saveDialogOk(id, "x", "", "dontSave");
    expect(get().apps[id]).toBeUndefined();
    expect(ev("savePrompt").map((e) => e.choice)).toEqual(["cancel", "dontSave"]);
  });

  it("Ctrl+S on an existing file saves in place", () => {
    const { ctl, get, ev } = sim();
    const n = findByPath(get().fs, "Documents/Stock/Stock November.xlsx")!;
    const id = ctl.excel.openFile(n.id)!;
    ctl.excel.switchSheet(id, 2);
    type(ctl, id, "B9", "120");
    ctl.excel.save(id);
    expect(ev("workbookSaved")[0]).toMatchObject({ via: "save", path: "Documents/Stock/Stock November.xlsx" });
    const out = ctl.excel.workbook("Documents/Stock/Stock November.xlsx")!;
    expect(out.dirty).toBe(false);
    expect(out.sheets[2].cells.B9.value).toBe(120);
    expect(out.sheets[0].cells.B9?.value).not.toBe(120);
    expect(getNode(get().fs, n.id)!.bytes).toBeUndefined();
  });

  it("fills a formula down with the fill handle and sorts, filters and freezes", () => {
    const { ctl, ev } = sim();
    const id = ctl.excel.blank();
    const rows = [["Order", "Qty", "Price", "Total"], ["4401", "12", "£4.50"], ["4402", "6", "£18.00"], ["4403", "20", "£14.20"]];
    rows.forEach((r, i) => r.forEach((v, j) => type(ctl, id, `${"ABCD"[j]}${i + 1}`, v)));
    type(ctl, id, "D2", "=B2*C2");
    ctl.excel.nameBox(id, "D2");
    ctl.excel.fillTo(id, { r0: 1, c0: 3, r1: 3, c1: 3 });
    expect(ev("rangeFilled")[0]).toMatchObject({ from: "D2", to: "D2:D4", how: "drag" });
    expect(ev("cellEdited").filter((e) => e.via === "fill").map((e) => e.addr)).toEqual(["D3", "D4"]);
    ctl.excel.nameBox(id, "D2");
    ctl.excel.sortQuick(id, "desc");
    const wb = ctl.excel.workbook(id)!;
    expect(ev("sorted")[0]).toMatchObject({ range: "A1:D4", by: ["D"], dir: "desc", header: true });
    expect(wb.sheets[0].cells.A2.value).toBe(4403);
    expect(wb.sheets[0].cells.D2.formula).toBe("=B2*C2");
    ctl.excel.toggleFilter(id);
    ctl.excel.filterColumn(id, 1, { kind: "number", op: ">", a: 10 });
    expect(ev("filtered")[0]).toMatchObject({ column: "B", shown: 2, hiddenRows: [3] });
    ctl.excel.freeze(id, "topRow");
    expect(ev("frozen")[0]).toMatchObject({ rows: 1, cols: 0, how: "topRow" });
  });

  it("copies cells as text for Notepad and pastes text from Notepad as cells", () => {
    const { ctl, get } = sim();
    const id = ctl.excel.blank();
    type(ctl, id, "A1", "Napkins", "right");
    type(ctl, id, "B1", "95");
    ctl.excel.nameBox(id, "A1:B1");
    ctl.excel.copy(id);
    const clip = get().clip;
    expect(clip?.kind === "text" && clip.text).toBe("Napkins\t95");
    ctl.copyText("Lids 8oz\t35\r\nCups\t40", "notepad");
    ctl.excel.nameBox(id, "A3");
    ctl.excel.paste(id);
    const wb = ctl.excel.workbook(id)!;
    expect(wb.sheets[0].cells.B4.value).toBe(40);
    expect(wb.sheets[0].cells.A3.value).toBe("Lids 8oz");
  });

  it("an attachment opens in Protected View; editing needs Enable Editing", () => {
    const { ctl, xlOf, ev, get } = sim();
    const content = findByPath(get().fs, "Downloads/Price list.xlsx")!.content;
    const id = ctl.excel.openText("Price list.xlsx", content);
    expect(xlOf(id).protectedView).toBe(true);
    ctl.excel.startEdit(id, "enter", "x");
    expect(xlOf(id).edit).toBeNull();
    ctl.excel.enableEditing(id);
    expect(ev("editingEnabled")).toHaveLength(1);
    type(ctl, id, "D2", "ok");
    expect(ctl.excel.workbook(id)!.sheets[0].cells.D2.value).toBe("ok");
  });

  it("a workbook saved in Excel attaches to an email with its content", () => {
    const { ctl, get } = sim();
    const id = ctl.excel.blank();
    type(ctl, id, "A1", "Stock");
    ctl.excel.saveAsDialog(id);
    ctl.fdSetName("Count");
    ctl.fdCommit(false);
    const w = ctl.mail.open();
    ctl.mail.compose(w, "new");
    ctl.mail.attachNode(w, findByPath(get().fs, "Documents/Count.xlsx")!.id);
    const o = get().apps[w] as { compose: { attachments: { name: string; content?: string }[] } };
    expect(o.compose.attachments[0].name).toBe("Count.xlsx");
    expect(isWorkbookContent(o.compose.attachments[0].content)).toBe(true);
  });

  it("undo and redo step through changes", () => {
    const { ctl, ev } = sim();
    const id = ctl.excel.blank();
    type(ctl, id, "A1", "1");
    type(ctl, id, "A2", "2");
    ctl.excel.undo(id);
    expect(ctl.excel.workbook(id)!.sheets[0].cells.A2).toBeUndefined();
    ctl.excel.redo(id);
    expect(ctl.excel.workbook(id)!.sheets[0].cells.A2.value).toBe(2);
    expect(ev("excelUndone")[0]).toMatchObject({ what: "Typing '2' in A2" });
  });

  it("refuses a formula with a problem and a value not on a validation list", () => {
    const { ctl, xlOf } = sim();
    const id = ctl.excel.blank();
    ctl.excel.nameBox(id, "A1");
    ctl.excel.startEdit(id, "enter", "=SUM(1,");
    expect(ctl.excel.commit(id, "down")).toBe(false);
    expect(xlOf(id).dialog?.kind).toBe("message");
    ctl.excel.closeDialog(id, "ok");
    ctl.excel.cancelEdit(id);
    ctl.excel.nameBox(id, "B1:B5");
    ctl.excel.openValidation(id);
    ctl.excel.patchDialog(id, { source: "Early, Late, Off" });
    ctl.excel.validationOk(id);
    ctl.excel.nameBox(id, "B2");
    ctl.excel.startEdit(id, "enter", "Night");
    expect(ctl.excel.commit(id, "down")).toBe(false);
    ctl.excel.closeDialog(id, "cancel");
    ctl.excel.nameBox(id, "B2");
    ctl.excel.startEdit(id, "enter", "late");
    ctl.excel.commit(id, "down");
    expect(ctl.excel.workbook(id)!.sheets[0].cells.B2.value).toBe("Late");
  });

  it("puts a picture on the sheet and exports the filtered rows as a PDF", () => {
    const { ctl, get, ev } = sim();
    const n = findByPath(get().fs, "Documents/Stock/Stock October.xlsx")!;
    const id = ctl.excel.openFile(n.id)!;
    ctl.excel.nameBox(id, "H2");
    ctl.excel.pictureDialog(id);
    expect(get().fileDialog?.purpose).toEqual({ kind: "excelPicture", winId: id });
    ctl.fdSelect(findByPath(get().fs, "Pictures/Warehouse front.jpg")!.id);
    expect(ctl.fdCommit(false)).toBeNull();
    expect(ctl.excel.workbook(id)!.sheets[0].pictures[0]).toMatchObject({ name: "Warehouse front.jpg", path: "Pictures/Warehouse front.jpg" });
    expect(ev("pictureInserted")).toHaveLength(1);
    ctl.excel.nameBox(id, "C2");
    ctl.excel.toggleFilter(id);
    ctl.excel.filterColumn(id, 2, { kind: "values", values: ["Harlow Packaging"] });
    ctl.excel.pdfDialog(id);
    ctl.fdSetName("Harlow stock");
    expect(ctl.fdCommit(false)).toBeNull();
    const pdf = findByPath(get().fs, "Documents/Stock/Harlow stock.pdf")!;
    expect(pdf.content).toContain("HP-101");
    expect(pdf.content).not.toContain("KF-201");
    const e = ev("pdfExported")[0] as { rows: string[][] };
    expect(e.rows.map((r) => r[0])).toEqual(["Code", "HP-101", "HP-114", "HP-120", "HP-131"]);
  });

  it("charts track their data", () => {
    const { ctl, ev } = sim();
    const id = ctl.excel.blank();
    [["Day", "Sales"], ["Mon", "412.5"], ["Tue", "389"]].forEach((r, i) => r.forEach((v, j) => type(ctl, id, `${"AB"[j]}${i + 1}`, v)));
    ctl.excel.nameBox(id, "A1:B3");
    ctl.excel.insertChart(id, "column");
    expect(ev("chartInserted")[0]).toMatchObject({ kind: "column", range: "A1:B3", title: "Sales" });
    type(ctl, id, "B3", "500");
    const ch = ctl.excel.workbook(id)!.sheets[0].charts[0];
    expect(ch.series[0].values).toEqual([412.5, 500]);
    expect(ch.categories).toEqual(["Mon", "Tue"]);
  });
});

describe("how a cell was changed", () => {
  it("says whether typing replaced the cell, F2 changed it, or the formula bar did", () => {
    const { ctl, ev } = sim();
    const id = ctl.excel.blank();
    type(ctl, id, "A1", "Pallet wrapp");
    ctl.excel.nameBox(id, "A1");
    ctl.excel.startEdit(id, "edit");
    ctl.excel.setEditText(id, "Pallet wrap", 11);
    ctl.excel.commit(id, "down");
    ctl.excel.nameBox(id, "A1");
    ctl.excel.startEdit(id, "edit", undefined, "bar");
    ctl.excel.setEditText(id, "Pallet wraps", 12);
    ctl.excel.commit(id, "down");
    expect(ev("cellEdited").map((e) => [e.after, e.how])).toEqual([
      ["Pallet wrapp", "typed"],
      ["Pallet wrap", "edit"],
      ["Pallet wraps", "bar"],
    ]);
  });
});
