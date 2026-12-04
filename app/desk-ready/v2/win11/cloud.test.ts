import { describe, expect, it } from "vitest";
import { LIB_PATH, ONEDRIVE_ROOT, accessFor, accessList, applyShare, pathForUrl, placeOf, suggestPeople, webUrlFor, wideLinks } from "./cloud";
import { applyFs, buildFs, findByPath, type SimFs } from "./fs";
import { ensure } from "./ensure";
import { northfieldMail } from "./seed";

const SARAH = "sarah.patel@northfieldsupplies.example";
const EMMA = "emma.clarke@northfieldsupplies.example";
const PRIYA = "priya.shah@northfieldsupplies.example";

function pc(): SimFs {
  return buildFs([
    { name: "Documents", items: [{ name: "Notes.txt", content: "mine" }] },
    { name: ONEDRIVE_ROOT, items: [{ name: "Drafts", items: [{ name: "Plan.docx", content: "v1" }] }] },
    { name: "Northfield Supplies", items: [{ name: "Operations Team - Documents", items: [{ name: "Stock", items: [{ name: "Stock December.xlsx", content: "a" }] }] }] },
  ]);
}
const id = (fs: SimFs, p: string) => findByPath(fs, p)!.id;
const STOCK = `${LIB_PATH}/Stock/Stock December.xlsx`;

describe("one store behind OneDrive, SharePoint and Teams", () => {
  it("knows which place a file is in", () => {
    const fs = pc();
    expect(placeOf(fs, id(fs, "Documents/Notes.txt"))).toBe("pc");
    expect(placeOf(fs, id(fs, `${ONEDRIVE_ROOT}/Drafts/Plan.docx`))).toBe("onedrive");
    expect(placeOf(fs, id(fs, STOCK))).toBe("library");
  });
  it("keeps every save of a cloud file as a version, but not on this PC", () => {
    let fs = pc();
    fs = applyFs(fs, { type: "updateFile", id: id(fs, STOCK), content: "b", now: 1000 }).fs;
    fs = applyFs(fs, { type: "updateFile", id: id(fs, "Documents/Notes.txt"), content: "mine 2", now: 1000 }).fs;
    expect(findByPath(fs, STOCK)!.versions?.map((v) => v.content)).toEqual(["a"]);
    expect(findByPath(fs, STOCK)!.by).toBe("Jordan Miles");
    expect(findByPath(fs, "Documents/Notes.txt")!.versions).toBeUndefined();
  });
  it("restores a version as the newest, keeping the one it replaced", () => {
    let fs = pc();
    fs = applyFs(fs, { type: "updateFile", id: id(fs, STOCK), content: "b", now: 1000 }).fs;
    const r = applyShare(fs, { type: "restoreVersion", id: id(fs, STOCK), no: 1, now: 2000 });
    expect(r.ok).toBe(true);
    const n = findByPath(r.fs, STOCK)!;
    expect(n.content).toBe("a");
    expect(n.versions?.map((v) => v.content)).toEqual(["a", "b"]);
  });
  it("lets the team in by membership, and others only by name", () => {
    let fs = pc();
    const f = id(fs, STOCK);
    expect(accessFor(fs, f, SARAH)).toBe("edit");
    expect(accessFor(fs, f, EMMA)).toBeNull();
    fs = applyShare(fs, { type: "grant", id: f, people: [{ address: EMMA, name: "Emma Clarke" }], role: "view", now: 1 }).fs;
    expect(accessFor(fs, f, EMMA)).toBe("view");
    fs = applyShare(fs, { type: "removeAccess", id: f, address: EMMA }).fs;
    expect(accessFor(fs, f, EMMA)).toBeNull();
    const od = id(fs, `${ONEDRIVE_ROOT}/Drafts/Plan.docx`);
    expect(accessFor(fs, od, SARAH)).toBeNull();
  });
  it("copies a company-wide edit link by default; Only people added makes no new access", () => {
    let fs = pc();
    const f = id(fs, STOCK);
    let r = applyShare(fs, { type: "copyLink", id: f, now: 1 });
    expect(wideLinks(r.fs, f)).toHaveLength(1);
    expect(accessList(r.fs, f).some((x) => x.kind === "link" && x.name === "People in Northfield Supplies with the link can edit")).toBe(true);
    // the same link again is reused, not doubled
    expect(wideLinks(applyShare(r.fs, { type: "copyLink", id: f, now: 2 }).fs, f)).toHaveLength(1);
    fs = applyShare(fs, { type: "setLinkScope", id: f, scope: "people" }).fs;
    r = applyShare(fs, { type: "copyLink", id: f, now: 1 });
    expect(wideLinks(r.fs, f)).toHaveLength(0);
    expect(applyShare(fs, { type: "setLinkScope", id: f, scope: "anyone" }).ok).toBe(false);
    fs = applyShare(fs, { type: "setLinkScope", id: f, scope: "org", role: "view" }).fs;
    expect(wideLinks(applyShare(fs, { type: "copyLink", id: f, now: 1 }).fs, f)[0].role).toBe("view");
  });
  it("will not share a file that is only on this PC", () => {
    const fs = pc();
    const r = applyShare(fs, { type: "grant", id: id(fs, "Documents/Notes.txt"), people: [{ address: PRIYA, name: "Priya Shah" }], role: "view", now: 1 });
    expect(r.ok).toBe(false);
    expect(r.error).toMatch(/only on this PC/);
  });
  it("a copy is a new file: no sharing and no versions; a move to this PC drops sharing", () => {
    let fs = pc();
    const f = id(fs, STOCK);
    fs = applyShare(fs, { type: "grant", id: f, people: [{ address: PRIYA, name: "Priya Shah" }], role: "edit", now: 1 }).fs;
    fs = applyFs(fs, { type: "updateFile", id: f, content: "b", now: 5 }).fs;
    const c = applyFs(fs, { type: "copy", ids: [f], to: id(fs, "Documents"), now: 9 });
    const copy = c.fs.nodes[c.ids[0]];
    expect(copy.share).toBeUndefined();
    expect(copy.versions).toBeUndefined();
    const m = applyFs(fs, { type: "move", ids: [f], to: id(fs, "Documents"), now: 9 }).fs;
    expect(accessFor(m, f, PRIYA)).toBeNull();
  });
  it("finds the file behind a web address, and the other way round", () => {
    const fs = pc();
    const url = webUrlFor(fs, id(fs, STOCK))!;
    expect(url).toBe("https://northfieldsupplies.sharepoint.com/sites/OperationsTeam/Shared%20Documents/Stock/Stock%20December.xlsx");
    expect(pathForUrl(url)).toBe(STOCK);
    expect(pathForUrl(webUrlFor(fs, id(fs, `${ONEDRIVE_ROOT}/Drafts`))!)).toBe(`${ONEDRIVE_ROOT}/Drafts`);
  });
  it("suggests both Sarahs when Sarah is typed", () => {
    expect(suggestPeople("sarah").map((p) => p.name)).toEqual(["Sarah Patel", "Sarah Pearce"]);
    expect(suggestPeople("tom").map((p) => p.name)).toEqual(["Tom Reid", "Tom Hale"]);
  });
  it("needs bring OneDrive and the team library to a computer from before", () => {
    const old = { fs: buildFs([{ name: "Documents", items: [] }]), mail: northfieldMail(0) };
    const next = ensure(old, { files: [{ path: STOCK, content: "a", meta: { by: "Sarah Patel" } }, { path: `${ONEDRIVE_ROOT}/Drafts/Plan.docx`, content: "p" }] }, 1);
    expect(findByPath(next.fs, STOCK)?.by).toBe("Sarah Patel");
    expect(findByPath(next.fs, `${ONEDRIVE_ROOT}/Drafts/Plan.docx`)).toBeDefined();
    expect(ensure(next, { files: [{ path: STOCK, content: "a", meta: { by: "Sarah Patel" } }] }, 2)).toBe(next);
  });
});
