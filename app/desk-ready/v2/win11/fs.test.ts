import { describe, expect, it } from "vitest";
import {
  BIN,
  applyFs,
  binItems,
  findByPath,
  folderIdByPath,
  formatSize,
  listFolder,
  nameError,
  pathOf,
  searchEverywhere,
  searchFolder,
  sortNodes,
  typeName,
  uniqueName,
} from "./fs";
import { northfieldFs } from "./seed";

const NOW = new Date(2026, 11, 1, 10, 0).getTime();
const docs = () => {
  const fs = northfieldFs();
  return { fs, id: (p: string) => folderIdByPath(fs, p)! };
};

describe("seed", () => {
  it("has Northfield's folders under Documents", () => {
    const fs = northfieldFs();
    const names = listFolder(fs, "Documents").map((n) => n.name);
    expect(names.slice(0, 6)).toEqual(["Deliveries", "Invoices", "Letters", "Rotas", "Stock", "Timesheets"]);
    expect(names).toContain("To do list.txt");
  });
  it("gives a fresh copy each call", () => {
    expect(northfieldFs()).not.toBe(northfieldFs());
  });
});

describe("paths", () => {
  it("finds by exact path and refuses a wrong case unless asked", () => {
    const fs = northfieldFs();
    expect(findByPath(fs, "Documents/Invoices/Invoice 4420.pdf")?.name).toBe("Invoice 4420.pdf");
    expect(findByPath(fs, "documents/invoices/invoice 4420.pdf")).toBeUndefined();
    expect(findByPath(fs, "documents/invoices/invoice 4420.pdf", { ignoreCase: true })?.name).toBe("Invoice 4420.pdf");
  });
  it("accepts a Windows backslash path", () => {
    const fs = northfieldFs();
    const bs = String.fromCharCode(92);
    expect(findByPath(fs, `Documents${bs}Timesheets`)?.kind).toBe("folder");
  });
  it("round-trips pathOf", () => {
    const fs = northfieldFs();
    const n = findByPath(fs, "Documents/Deliveries/Driver notes.txt")!;
    expect(pathOf(fs, n.id)).toBe("Documents/Deliveries/Driver notes.txt");
  });
});

describe("names, types and sizes", () => {
  it("rejects names Windows rejects", () => {
    expect(nameError("")).toMatch(/must type/);
    expect(nameError("a/b")).toMatch(/can't contain/);
    expect(nameError("what?")).toMatch(/can't contain/);
    expect(nameError("Timesheet 12-12-2022.txt")).toBeNull();
  });
  it("names types the Windows way", () => {
    expect(typeName({ kind: "file", name: "a.txt" })).toBe("Text Document");
    expect(typeName({ kind: "folder", name: "x" })).toBe("File folder");
    expect(typeName({ kind: "file", name: "a.xlsx" })).toBe("Microsoft Excel Worksheet");
  });
  it("shows sizes in KB, rounding up", () => {
    const fs = northfieldFs();
    expect(formatSize(findByPath(fs, "Documents/To do list.txt")!)).toBe("1 KB");
    expect(formatSize(findByPath(fs, "Downloads/Price list.xlsx")!)).toBe("24 KB");
  });
  it("numbers clashing names like Windows", () => {
    const { fs, id } = docs();
    expect(uniqueName(fs, id("Documents"), "Invoices")).toBe("Invoices (2)");
    expect(uniqueName(fs, id("Documents"), "To do list.txt", "copy")).toBe("To do list - Copy.txt");
  });
});

describe("folders and files", () => {
  it("creates New folder, then New folder (2)", () => {
    const { fs, id } = docs();
    const a = applyFs(fs, { type: "createFolder", parent: id("Documents"), now: NOW });
    const b = applyFs(a.fs, { type: "createFolder", parent: id("Documents"), now: NOW });
    expect(a.fs.nodes[a.ids[0]].name).toBe("New folder");
    expect(b.fs.nodes[b.ids[0]].name).toBe("New folder (2)");
  });
  it("saves a new file and refuses a clash without replace", () => {
    const { fs, id } = docs();
    const t = id("Documents/Timesheets");
    const r = applyFs(fs, { type: "writeFile", parent: t, name: "Timesheet 12-12-2022.txt", content: "hours", now: NOW });
    expect(r.ok).toBe(true);
    expect(findByPath(r.fs, "Documents/Timesheets/Timesheet 12-12-2022.txt")?.content).toBe("hours");
    const clash = applyFs(r.fs, { type: "writeFile", parent: t, name: "timesheet 12-12-2022.txt", content: "x", now: NOW });
    expect(clash.ok).toBe(false);
    expect(clash.clashes).toEqual(["Timesheet 12-12-2022.txt"]);
    const replaced = applyFs(r.fs, { type: "writeFile", parent: t, name: "Timesheet 12-12-2022.txt", content: "new", replace: true, now: NOW });
    expect(replaced.ok).toBe(true);
    expect(listFolder(replaced.fs, t).filter((n) => n.name.startsWith("Timesheet 12")).length).toBe(1);
    expect(findByPath(replaced.fs, "Documents/Timesheets/Timesheet 12-12-2022.txt")?.content).toBe("new");
  });
  it("renames, refusing a name already used (any case)", () => {
    const { fs } = docs();
    const n = findByPath(fs, "Documents/To do list.txt")!;
    const ok = applyFs(fs, { type: "rename", id: n.id, name: "Monday jobs.txt", now: NOW });
    expect(ok.ok).toBe(true);
    expect(findByPath(ok.fs, "Documents/Monday jobs.txt")).toBeTruthy();
    const bad = applyFs(fs, { type: "rename", id: n.id, name: "phone messages.txt", now: NOW });
    expect(bad.ok).toBe(false);
    expect(bad.error).toMatch(/same name/);
  });
  it("will not rename or delete system folders", () => {
    const { fs } = docs();
    const docsNode = findByPath(fs, "Documents")!;
    expect(applyFs(fs, { type: "rename", id: docsNode.id, name: "Stuff", now: NOW }).ok).toBe(false);
    expect(applyFs(fs, { type: "delete", ids: [docsNode.id], now: NOW }).ok).toBe(false);
  });
});

describe("recycle bin", () => {
  it("deletes to the bin and restores to the same folder", () => {
    const { fs } = docs();
    const n = findByPath(fs, "Documents/Invoices/Invoice 4420.pdf")!;
    const del = applyFs(fs, { type: "delete", ids: [n.id], now: NOW });
    expect(findByPath(del.fs, "Documents/Invoices/Invoice 4420.pdf")).toBeUndefined();
    expect(binItems(del.fs).map((x) => x.name)).toEqual(["Invoice 4420.pdf"]);
    expect(findByPath(del.fs, "Recycle Bin/Invoice 4420.pdf")?.deletedFrom).toBe(n.parent);
    const back = applyFs(del.fs, { type: "restore", ids: [n.id], now: NOW });
    expect(findByPath(back.fs, "Documents/Invoices/Invoice 4420.pdf")).toBeTruthy();
    expect(binItems(back.fs)).toEqual([]);
  });
  it("a deleted folder takes its files with it", () => {
    const { fs } = docs();
    const f = findByPath(fs, "Documents/Letters")!;
    const del = applyFs(fs, { type: "delete", ids: [f.id], now: NOW });
    expect(searchFolder(del.fs, folderIdByPath(del.fs, "Documents")!, "Kent Bakery").length).toBe(0);
    const empty = applyFs(del.fs, { type: "emptyBin" });
    expect(Object.values(empty.fs.nodes).some((x) => x.name === "Letter to Kent Bakery.pdf")).toBe(false);
    expect(empty.fs.nodes[BIN]).toBeTruthy();
  });
});

describe("move and copy", () => {
  it("moves a file into a folder", () => {
    const { fs, id } = docs();
    const n = findByPath(fs, "Downloads/Price list.xlsx")!;
    const r = applyFs(fs, { type: "move", ids: [n.id], to: id("Documents/Invoices"), now: NOW });
    expect(r.ok).toBe(true);
    expect(findByPath(r.fs, "Documents/Invoices/Price list.xlsx")).toBeTruthy();
    expect(findByPath(r.fs, "Downloads/Price list.xlsx")).toBeUndefined();
  });
  it("copies into the same folder as '- Copy'", () => {
    const { fs, id } = docs();
    const n = findByPath(fs, "Documents/To do list.txt")!;
    const r = applyFs(fs, { type: "copy", ids: [n.id], to: id("Documents"), now: NOW });
    expect(r.fs.nodes[r.ids[0]].name).toBe("To do list - Copy.txt");
  });
  it("reports a clash, then honours replace / keep both / skip", () => {
    const { fs, id } = docs();
    const src = findByPath(fs, "Desktop/Scans/Delivery note DN-77790.pdf")!;
    const to = id("Documents/Deliveries");
    const r = applyFs(fs, { type: "copy", ids: [src.id], to, now: NOW });
    expect(r.ok).toBe(false);
    expect(r.clashes).toEqual(["Delivery note DN-77790.pdf"]);
    const both = applyFs(fs, { type: "copy", ids: [src.id], to, onClash: "keepBoth", now: NOW });
    expect(both.fs.nodes[both.ids[0]].name).toBe("Delivery note DN-77790 (2).pdf");
    const rep = applyFs(fs, { type: "move", ids: [src.id], to, onClash: "replace", now: NOW });
    expect(listFolder(rep.fs, to).filter((x) => x.name === "Delivery note DN-77790.pdf").length).toBe(1);
    const skip = applyFs(fs, { type: "move", ids: [src.id], to, onClash: "skip", now: NOW });
    expect(findByPath(skip.fs, "Desktop/Scans/Delivery note DN-77790.pdf")).toBeTruthy();
  });
  it("refuses to move a folder into itself", () => {
    const { fs, id } = docs();
    const d = findByPath(fs, "Documents/Deliveries")!;
    const r1 = applyFs(fs, { type: "createFolder", parent: d.id, name: "Old", now: NOW });
    const r = applyFs(r1.fs, { type: "move", ids: [d.id], to: r1.ids[0], now: NOW });
    expect(r.ok).toBe(false);
    expect(r.error).toMatch(/subfolder/);
    expect(id("Documents")).toBeTruthy();
  });
});

describe("search and sort", () => {
  it("search ignores case and looks in subfolders", () => {
    const { fs, id } = docs();
    const hits = searchFolder(fs, id("Documents"), "TIMESHEET").map((n) => n.name);
    expect(hits).toEqual(expect.arrayContaining(["Timesheets", "Timesheet 16-11-2026.xlsx", "Timesheet 23-11-2026.xlsx"]));
  });
  it("sorts folders first, then by the chosen column", () => {
    const { fs } = docs();
    const items = listFolder(fs, "Documents");
    const bySize = sortNodes(items, "size", "desc");
    expect(bySize[0].kind).toBe("folder");
    const files = bySize.filter((n) => n.kind === "file");
    expect(files[0].name).toBe("Customer contacts.xlsx");
    const byDate = sortNodes(items, "modified", "desc").filter((n) => n.kind === "file");
    expect(byDate[0].name).toBe("Phone messages.txt");
  });
});

describe("searching from Home (UAT 24 Dec)", () => {
  it("finds files anywhere on the computer, but not in the Recycle Bin", () => {
    const { fs, id } = docs();
    const all = searchEverywhere(fs, "timesheet").map((n) => n.name);
    expect(all.length).toBeGreaterThan(0);
    expect(all).toEqual(searchFolder(fs, "root", "timesheet").map((n) => n.name));
    const victim = searchFolder(fs, id("Documents"), "timesheet").find((n) => n.kind === "file")!;
    const del = applyFs(fs, { type: "delete", ids: [victim.id], now: NOW });
    expect(del.ok).toBe(true);
    expect(searchEverywhere(del.fs, "timesheet").map((n) => n.id)).not.toContain(victim.id);
  });

  it("an empty search finds nothing (Home shows its usual page)", () => {
    expect(searchEverywhere(docs().fs, "  ")).toEqual([]);
  });
});
