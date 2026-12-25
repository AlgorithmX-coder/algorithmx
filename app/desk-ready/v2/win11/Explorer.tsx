"use client";

/* File Explorer: tabs, address bar with breadcrumb and history, command
 * bar, navigation pane, details / tiles / list views with sortable columns,
 * selection, context menus, rename in place, drag to move, search, the
 * Recycle Bin, Home, Gallery and This PC. */

import { useEffect, useRef, useState, type MouseEvent as RMouseEvent, type PointerEvent as RPointerEvent, type ReactNode } from "react";
import { fmtDate, homeSearch, locTitle, recentFiles, resolveLoc, tabItems, type Controller } from "./controller";
import { trackDrag, useSim } from "./ctx";
import { dragNameWidth, fitNameWidth, withNameWidth } from "./exColumns";
import { beginFileDrag } from "./Dnd";
import { RenameBox, winPath } from "./Desktop";
import { Frame } from "./Frame";
import {
  BIN,
  KNOWN_FOLDERS,
  applyFs,
  ROOT,
  binItems,
  chainOf,
  extOf,
  formatSize,
  getNode,
  isTextFile,
  knownFolderId,
  pathOf,
  sizeOf,
  typeName,
  type FsNode,
  type SimFs,
  type SortKey,
} from "./fs";
import { BinGlyph, DriveGlyph, ExplorerGlyph, GalleryGlyph, HomeGlyph, Ico, KnownFolderGlyph, NodeGlyph, SharedGlyph, SyncGlyph, ThisPcGlyph } from "./icons";
import { ONEDRIVE_ROOT, ORG_ROOT, childrenOf, inCloud, sortNodes } from "./fs";
import { sharingOf } from "./cloud";
import type { ExplorerState, MenuItem } from "./types";
import type { Win } from "./wm";

const COLS = "minmax(220px, 1fr) 148px 170px 84px";
/** In OneDrive and the team libraries Windows adds a Status column. */
const CLOUD_COLS = "minmax(200px, 1fr) 64px 140px 160px 76px";

/** OneDrive's state for a file, as the Status column draws it. */
function syncState(n: FsNode, now: number): "online" | "local" | "always" | "syncing" {
  if (n.syncAt && now - n.syncAt < 2500) return "syncing";
  return n.sync ?? "local";
}
const SYNC_WORDS = { online: "Available when online", local: "Available on this device", always: "Always available on this device", syncing: "Sync pending" };
const BIN_COLS = "minmax(180px, 1fr) 150px 128px 70px 140px";

export function propsDialog(ctl: Controller, fs: SimFs, id: string) {
  const n = getNode(fs, id);
  if (!n) return;
  const where = n.parent === BIN ? "Recycle Bin" : winPath(pathOf(fs, n.parent ?? "")).replace(/"/g, "");
  ctl.dialog({
    title: `${n.name} Properties`,
    icon: "info",
    heading: n.name,
    body: [
      `Type: ${typeName(n)}${n.kind === "file" && extOf(n.name) ? ` (.${extOf(n.name)})` : ""}`,
      `Location: ${where}`,
      n.kind === "file" ? `Size: ${formatSize(n)} (${sizeOf(n).toLocaleString("en-GB")} bytes)` : `Contains: ${Object.values(fs.nodes).filter((x) => x.parent === n.id).length} items`,
      `Created: ${fmtDate(n.created)}`,
      `Modified: ${fmtDate(n.modified)}`,
    ].join("\n"),
    buttons: [{ id: "ok", label: "OK", primary: true }],
  });
}

function LocGlyph({ fs, loc, size = 16 }: { fs: SimFs; loc: string; size?: number }) {
  if (loc === "home") return <HomeGlyph size={size} />;
  if (loc === "gallery") return <GalleryGlyph size={size} />;
  if (loc === "thispc") return <ThisPcGlyph size={size} />;
  if (loc === "bin") return <BinGlyph size={size} />;
  const top = chainOf(fs, loc)[0];
  return top ? <KnownFolderGlyph name={top.name} size={size} /> : <ExplorerGlyph size={size} />;
}

export function Explorer({ win }: { win: Win }) {
  const sim = useSim();
  const { ctl, s, toDesign } = sim;
  const ex = s.apps[win.id] as ExplorerState | undefined;
  const [editing, setEditing] = useState(false);
  const [homeTab, setHomeTab] = useState<"recent" | "fav" | "shared">("recent");
  const [pcOpen, setPcOpen] = useState(false);
  /** The Name column's width once the learner has resized it (null: as Windows lays it out). */
  const [nameW, setNameW] = useState<number | null>(null);
  if (!ex || ex.kind !== "explorer") return null;
  const tab = ex.tabs[ex.active];
  const loc = tab.history[tab.index];
  const fs = s.fs;
  const isFolder = !["home", "gallery", "thispc", "bin"].includes(loc);
  const items = tabItems(s, ex, tab);
  const searching = homeSearch(loc, tab.search);
  const sel = tab.selection;
  const selNodes = sel.map((i) => getNode(fs, i)).filter(Boolean) as FsNode[];
  const canPaste = isFolder && s.clip?.kind === "files";
  const where = { win: win.id };

  /* ----- menus ----- */

  const sortItems = (): MenuItem[] => [
    ...(["name", "modified", "type", "size"] as SortKey[]).map((k) => ({
      id: `sort.${k}`,
      label: k === "name" ? "Name" : k === "modified" ? "Date modified" : k === "type" ? "Type" : "Size",
      checked: ex.sort.key === k,
      run: () => ctl.setSort(win.id, k, ex.sort.dir),
    })),
    { id: "s1", sep: true },
    { id: "sort.asc", label: "Ascending", checked: ex.sort.dir === "asc", run: () => ctl.setSort(win.id, ex.sort.key, "asc") },
    { id: "sort.desc", label: "Descending", checked: ex.sort.dir === "desc", run: () => ctl.setSort(win.id, ex.sort.key, "desc") },
    { id: "s2", sep: true },
    { id: "group", label: "Group by", icon: "group", submenu: [{ id: "group.none", label: "(None)", checked: true, run: () => {} }] },
  ];
  const viewItems = (): MenuItem[] => [
    { id: "view.xl", label: "Extra large icons", run: () => ctl.setView(win.id, "tiles") },
    { id: "view.large", label: "Large icons", run: () => ctl.setView(win.id, "tiles") },
    { id: "view.medium", label: "Medium icons", checked: ex.view === "tiles", run: () => ctl.setView(win.id, "tiles") },
    { id: "view.small", label: "Small icons", run: () => ctl.setView(win.id, "list") },
    { id: "view.list", label: "List", checked: ex.view === "list", run: () => ctl.setView(win.id, "list") },
    { id: "view.details", label: "Details", checked: ex.view === "details", run: () => ctl.setView(win.id, "details") },
    { id: "s1", sep: true },
    { id: "view.pane", label: "Details pane", checked: ex.detailsPane, run: () => ctl.toggleDetailsPane(win.id) },
  ];
  const newItems = (): MenuItem[] => [
    { id: "new.folder", label: "Folder", icon: "folder", shortcut: "Ctrl+Shift+N", run: () => ctl.newFolder(where) },
    { id: "new.text", label: "Text Document", icon: "text", run: () => ctl.newTextFile(where) },
  ];

  const dropdown = (name: string, e: RMouseEvent, items: MenuItem[]) => {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const p = toDesign(r.left, r.bottom);
    ctl.openMenu({ name, x: p.x, y: p.y + 2, items, dropdown: true });
  };

  const itemMenu = (n: FsNode, e: RMouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!sel.includes(n.id)) ctl.select(win.id, n.id);
    const ids = sel.includes(n.id) ? sel : [n.id];
    const p = toDesign(e.clientX, e.clientY);
    if (n.parent === BIN) {
      ctl.openMenu({
        name: "explorer.binItem",
        x: p.x,
        y: p.y,
        items: [
          { id: "restore", label: "Restore", icon: "restore", run: () => ctl.restoreItems(ids) },
          { id: "s1", sep: true },
          { id: "cut", label: "Cut", icon: "cut", shortcut: "Ctrl+X", run: () => ctl.copyFiles(ids, "cut", "explorer") },
          { id: "delete", label: "Delete", icon: "delete", shortcut: "Delete", run: () => ctl.deleteItems(ids) },
          { id: "s2", sep: true },
          { id: "properties", label: "Properties", icon: "properties", shortcut: "Alt+Enter", run: () => propsDialog(ctl, fs, n.id) },
        ],
      });
      return;
    }
    const locked = n.system || n.parent === ROOT;
    ctl.openMenu({
      name: "explorer.item",
      x: p.x,
      y: p.y,
      iconRow: [
        { id: "cut", label: "Cut", icon: "cut", disabled: locked, run: () => ctl.copyFiles(ids, "cut", "explorer") },
        { id: "copy", label: "Copy", icon: "copy", run: () => ctl.copyFiles(ids, "copy", "explorer") },
        ...(n.kind === "folder" && s.clip?.kind === "files" ? [{ id: "paste", label: "Paste", icon: "paste", run: () => ctl.pasteFiles(n.id, "explorer") }] : []),
        { id: "rename", label: "Rename", icon: "rename", disabled: locked, run: () => ctl.startRename(where, n.id) },
        { id: "share", label: "Share", icon: "share", run: () => ctl.share(ids) },
        { id: "delete", label: "Delete", icon: "delete", disabled: locked, run: () => ctl.deleteItems(ids) },
      ],
      items: [
        { id: "open", label: "Open", icon: "open", shortcut: "Enter", run: () => ctl.openItem(n.id, win.id) },
        ...(n.kind === "folder"
          ? [
              { id: "openTab", label: "Open in new tab", icon: "open", run: () => { ctl.newExplorerTab(win.id); ctl.navigate(win.id, n.id); } },
              { id: "openWindow", label: "Open in new window", icon: "open", run: () => ctl.openExplorer(n.id) },
            ]
          : [
              {
                id: "openWith",
                label: "Open with",
                icon: "openWith",
                submenu: [
                  ...(isTextFile(n) ? [{ id: "openWith.notepad", label: "Notepad", icon: "notepad", run: () => ctl.openNotepad(n.id) }] : []),
                  { id: "openWith.other", label: "Choose another app", run: () => ctl.info("openWithOther") },
                ],
              },
            ]),
        ...(inCloud(fs, n.id) && n.parent !== ROOT
          ? [
              {
                id: "onedrive",
                label: "OneDrive",
                icon: "share",
                submenu: [
                  { id: "od.share", label: "Share", icon: "share", run: () => ctl.share([n.id]) },
                  { id: "od.view", label: "View online", run: () => ctl.viewOnline(n.id) },
                  ...(n.kind === "file" ? [{ id: "od.versions", label: "Version history", run: () => ctl.cloud.openVersions(n.id, "explorer") }] : []),
                  { id: "s.od", sep: true },
                  { id: "od.keep", label: "Always keep on this device", checked: n.sync === "always", run: () => ctl.cloud.setSync(n.id, n.sync === "always" ? "local" : "always") },
                  { id: "od.free", label: "Free up space", run: () => ctl.cloud.setSync(n.id, "online") },
                ],
              } as MenuItem,
            ]
          : []),
        { id: "zip", label: "Compress to ZIP file", icon: "zip", disabled: locked, run: () => zip(ctl, n) },
        { id: "copyPath", label: "Copy as path", icon: "copyPath", shortcut: "Ctrl+Shift+C", run: () => ctl.copyText(winPath(pathOf(fs, n.id)), "explorer") },
        { id: "properties", label: "Properties", icon: "properties", shortcut: "Alt+Enter", run: () => propsDialog(ctl, fs, n.id) },
        { id: "s1", sep: true },
        { id: "more", label: "Show more options", icon: "more", shortcut: "Shift+F10", run: () => ctl.info("showMore") },
      ],
    });
  };

  const bgMenu = (e: RMouseEvent) => {
    e.preventDefault();
    ctl.select(win.id, null);
    const p = toDesign(e.clientX, e.clientY);
    const undo = s.fsUndo[s.fsUndo.length - 1];
    ctl.openMenu({
      name: "explorer.background",
      x: p.x,
      y: p.y,
      items: [
        { id: "view", label: "View", icon: "view", submenu: viewItems() },
        { id: "sort", label: "Sort by", icon: "sort", submenu: sortItems() },
        { id: "group", label: "Group by", icon: "group", submenu: [{ id: "group.none", label: "(None)", checked: true, run: () => {} }] },
        { id: "refresh", label: "Refresh", icon: "refresh", run: () => ctl.refresh(win.id) },
        { id: "s1", sep: true },
        ...(loc === "bin"
          ? [
              { id: "emptyBin", label: "Empty Recycle Bin", icon: "emptyBin", disabled: !binItems(fs).length, run: () => ctl.emptyBin() },
              { id: "restoreAll", label: "Restore all items", icon: "restore", disabled: !binItems(fs).length, run: () => ctl.restoreItems(binItems(fs).map((x) => x.id)) },
            ]
          : [
              { id: "paste", label: "Paste", icon: "paste", shortcut: "Ctrl+V", disabled: !canPaste, run: () => ctl.pasteFiles(loc, "explorer") },
              ...(undo ? [{ id: "undo", label: `Undo ${undo.what}`, icon: "undo", shortcut: "Ctrl+Z", run: () => ctl.undoFs() }] : []),
              { id: "s2", sep: true },
              { id: "new", label: "New", icon: "new", disabled: !isFolder, submenu: newItems() },
            ]),
        { id: "s3", sep: true },
        { id: "selectAll", label: "Select all", icon: "selectAll", shortcut: "Ctrl+A", run: () => ctl.selectAll(win.id) },
        { id: "properties", label: "Properties", icon: "properties", run: () => (isFolder ? propsDialog(ctl, fs, loc) : ctl.info("properties")) },
        { id: "more", label: "Show more options", icon: "more", shortcut: "Shift+F10", run: () => ctl.info("showMore") },
      ],
    });
  };

  const navMenu = (id: string, e: RMouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const p = toDesign(e.clientX, e.clientY);
    ctl.openMenu({
      name: "explorer.nav",
      x: p.x,
      y: p.y,
      items: [
        { id: "openTab", label: "Open in new tab", icon: "open", run: () => { ctl.newExplorerTab(win.id); ctl.navigate(win.id, id); } },
        { id: "openWindow", label: "Open in new window", icon: "open", run: () => ctl.openExplorer(id) },
        { id: "pin", label: "Unpin from Quick access", icon: "pin", run: () => ctl.info("pinStart") },
        { id: "s1", sep: true },
        { id: "properties", label: "Properties", icon: "properties", run: () => (getNode(fs, id) ? propsDialog(ctl, fs, id) : ctl.info("properties")) },
      ],
    });
  };

  /* ----- item interactions ----- */

  const onItemDown = (n: FsNode) => (e: RPointerEvent) => {
    e.stopPropagation();
    ctl.closeTransient();
    if (e.button !== 0) return;
    if (e.ctrlKey) ctl.select(win.id, n.id, "toggle");
    else if (e.shiftKey) ctl.select(win.id, n.id, "range");
    else if (!sel.includes(n.id)) ctl.select(win.id, n.id);
    const ids = e.ctrlKey || e.shiftKey ? [] : sel.includes(n.id) ? sel : [n.id];
    if (ids.length && n.parent !== ROOT) beginFileDrag(sim, e, ids, { from: "explorer" });
  };
  const onItemClick = (n: FsNode) => (e: RMouseEvent) => {
    // A plain click on an item in a multi-selection narrows to it.
    if (!e.ctrlKey && !e.shiftKey && sel.length > 1 && !s.drag) ctl.select(win.id, n.id);
  };

  const dropAttr = (n: FsNode) => (n.kind === "folder" && n.parent !== BIN ? n.id : undefined);
  const isCut = (n: FsNode) => s.clip?.kind === "files" && s.clip.mode === "cut" && s.clip.ids.includes(n.id);
  const dropOver = s.drag?.over;

  /* ----- pieces ----- */

  const tabStrip = (drag: Parameters<Parameters<typeof Frame>[0]["bar"]>[0], caps: ReactNode) => (
    <div className="w11-tabstrip" onDoubleClick={drag.onDoubleClick}>
      <div className="w11-tabs" onPointerDown={drag.onPointerDown}>
        {ex.tabs.map((t, i) => {
          const l = t.history[t.index];
          return (
            <div
              key={t.id}
              role="tab"
              className="w11-tab"
              data-active={i === ex.active}
              data-sim={`explorer.tab.${i}`}
              onPointerDown={(e) => {
                e.stopPropagation();
                ctl.focusWin(win.id);
                ctl.switchExplorerTab(win.id, i);
              }}
              onDoubleClick={(e) => e.stopPropagation()}
            >
              <LocGlyph fs={fs} loc={l} />
              <span className="w11-tab-title">{locTitle(fs, l)}</span>
              <button
                className="w11-tab-x"
                aria-label="Close tab"
                data-sim={`explorer.tab.${i}.close`}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => ctl.closeExplorerTab(win.id, i)}
              >
                {Ico.close(8)}
              </button>
            </div>
          );
        })}
        <button className="w11-tab-add" aria-label="Add new tab" title="Add new tab" data-sim="explorer.tab.add" onPointerDown={(e) => e.stopPropagation()} onClick={() => ctl.newExplorerTab(win.id)}>
          {Ico.plus(14)}
        </button>
        <div className="w11-drag-zone" />
      </div>
      {caps}
    </div>
  );

  const crumbs = (() => {
    if (!isFolder) return [{ id: loc, name: locTitle(fs, loc) }];
    return chainOf(fs, loc).map((n) => ({ id: n.id, name: n.name }));
  })();

  const addrValue = isFolder ? winPath(pathOf(fs, loc)).replace(/"/g, "") : locTitle(fs, loc);

  return (
    <Frame win={win} className="w11-ex" bar={tabStrip} blocked={!!s.fileDialog && s.fileDialog.ownerId === win.id}>
      <div className="w11-ex-addr">
        <button className="w11-navbtn" data-sim="explorer.back" title="Back (Alt + Left Arrow)" aria-label="Back" disabled={tab.index === 0} onClick={() => ctl.goHistory(win.id, -1)}>
          {Ico.back()}
        </button>
        <button className="w11-navbtn" data-sim="explorer.forward" title="Forward (Alt + Right Arrow)" aria-label="Forward" disabled={tab.index >= tab.history.length - 1} onClick={() => ctl.goHistory(win.id, 1)}>
          {Ico.forward()}
        </button>
        <button className="w11-navbtn" data-sim="explorer.up" title="Up to the parent folder (Alt + Up Arrow)" aria-label="Up" disabled={loc === "home"} onClick={() => ctl.goUp(win.id)}>
          {Ico.up()}
        </button>
        <button className="w11-navbtn" data-sim="explorer.refresh" title="Refresh (F5)" aria-label="Refresh" onClick={() => ctl.refresh(win.id)}>
          {Ico.refresh()}
        </button>
        <div className="w11-address" data-sim="explorer.address" data-editing={editing} onClick={() => setEditing(true)}>
          {editing ? (
            <AddressEdit
              initial={addrValue}
              onDone={(v) => {
                setEditing(false);
                if (v === null || v === addrValue) return;
                const bs = String.fromCharCode(92);
                const cleaned = v.trim().replace(/^"|"$/g, "").split(bs).join("/").replace(/^C:\/Users\/Jordan\/?/i, "").replace(/\/$/, "");
                const target = resolveLoc(fs, cleaned);
                if (target) ctl.navigate(win.id, target);
                else ctl.dialog({ title: "File Explorer", icon: "error", body: `Windows can't find '${v.trim()}'. Check the spelling and try again.`, buttons: [{ id: "ok", label: "OK", primary: true }] });
              }}
            />
          ) : (
            <>
              <LocGlyph fs={fs} loc={loc} />
              <span className="w11-crumb-sep">{Ico.chevronRight(10)}</span>
              {crumbs.map((c, i) => (
                <span key={c.id} style={{ display: "contents" }}>
                  <button
                    className="w11-crumb"
                    data-sim={`explorer.crumb.${c.name}`}
                    data-drop={isFolder && i < crumbs.length - 1 ? c.id : undefined}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (c.id !== loc) ctl.navigate(win.id, c.id);
                    }}
                  >
                    {c.name}
                  </button>
                  <span className="w11-crumb-sep">{Ico.chevronRight(10)}</span>
                </span>
              ))}
              <span className="w11-crumb-fill" />
            </>
          )}
        </div>
        <label className="w11-search" data-sim="explorer.search">
          <input
            placeholder={`Search ${locTitle(fs, loc)}`}
            value={tab.search}
            onChange={(e) => ctl.search(win.id, e.target.value)}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === "Escape") ctl.search(win.id, "");
            }}
          />
          {Ico.search(14)}
        </label>
      </div>

      <div className="w11-cmdbar">
        {loc === "bin" ? (
          <>
            <button className="w11-cmd" data-sim="explorer.bin.empty" disabled={!binItems(fs).length} onClick={() => ctl.emptyBin()}>
              <span className="w11-cmd-ico">{Ico.emptyBin()}</span>Empty Recycle Bin
            </button>
            {sel.length ? (
              <button className="w11-cmd" data-sim="explorer.bin.restore" onClick={() => ctl.restoreItems(sel)}>
                <span className="w11-cmd-ico">{Ico.restoreItem()}</span>Restore the selected items
              </button>
            ) : (
              <button className="w11-cmd" data-sim="explorer.bin.restoreAll" disabled={!binItems(fs).length} onClick={() => ctl.restoreItems(binItems(fs).map((x) => x.id))}>
                <span className="w11-cmd-ico">{Ico.restoreItem()}</span>Restore all items
              </button>
            )}
            <span className="w11-cmd-sep" />
            <button className="w11-cmd" data-sim="explorer.delete" title="Delete (Delete)" aria-label="Delete" disabled={!sel.length} onClick={() => ctl.deleteItems(sel)}>
              <span className="w11-cmd-ico">{Ico.delete()}</span>
            </button>
          </>
        ) : (
          <>
            <button className="w11-cmd" data-sim="explorer.new" disabled={!isFolder} data-open={s.menu?.name === "explorer.new"} onClick={(e) => dropdown("explorer.new", e, newItems())}>
              <span className="w11-cmd-ico">{Ico.newItem()}</span>New{Ico.chevronDown(10)}
            </button>
            <span className="w11-cmd-sep" />
            <button className="w11-cmd" data-sim="explorer.cut" title="Cut (Ctrl+X)" aria-label="Cut" disabled={!selNodes.length || selNodes.some((n) => n.parent === ROOT)} onClick={() => ctl.copyFiles(sel, "cut", "explorer")}>
              <span className="w11-cmd-ico">{Ico.cut()}</span>
            </button>
            <button className="w11-cmd" data-sim="explorer.copy" title="Copy (Ctrl+C)" aria-label="Copy" disabled={!selNodes.length} onClick={() => ctl.copyFiles(sel, "copy", "explorer")}>
              <span className="w11-cmd-ico">{Ico.copy()}</span>
            </button>
            <button className="w11-cmd" data-sim="explorer.paste" title="Paste (Ctrl+V)" aria-label="Paste" disabled={!canPaste} onClick={() => ctl.pasteFiles(loc, "explorer")}>
              <span className="w11-cmd-ico">{Ico.paste()}</span>
            </button>
            <button className="w11-cmd" data-sim="explorer.rename" title="Rename (F2)" aria-label="Rename" disabled={selNodes.length !== 1 || selNodes[0].parent === ROOT} onClick={() => ctl.startRename(where, sel[0])}>
              <span className="w11-cmd-ico">{Ico.rename()}</span>
            </button>
            <button className="w11-cmd" data-sim="explorer.share" title="Share" aria-label="Share" disabled={!selNodes.length} onClick={() => ctl.share(sel)}>
              <span className="w11-cmd-ico">{Ico.share()}</span>
            </button>
            <button className="w11-cmd" data-sim="explorer.delete" title="Delete (Delete)" aria-label="Delete" disabled={!selNodes.length || selNodes.some((n) => n.parent === ROOT)} onClick={() => ctl.deleteItems(sel)}>
              <span className="w11-cmd-ico">{Ico.delete()}</span>
            </button>
          </>
        )}
        <span className="w11-cmd-sep" />
        <button className="w11-cmd" data-sim="explorer.sort" disabled={loc === "home"} data-open={s.menu?.name === "explorer.sort"} onClick={(e) => dropdown("explorer.sort", e, sortItems())}>
          {Ico.sort()}Sort{Ico.chevronDown(10)}
        </button>
        <button className="w11-cmd" data-sim="explorer.view" data-open={s.menu?.name === "explorer.view"} onClick={(e) => dropdown("explorer.view", e, viewItems())}>
          {Ico.view()}View{Ico.chevronDown(10)}
        </button>
        <button
          className="w11-cmd"
          data-sim="explorer.more"
          aria-label="See more"
          title="See more"
          data-open={s.menu?.name === "explorer.more"}
          onClick={(e) =>
            dropdown("explorer.more", e, [
              { id: "undo", label: s.fsUndo.length ? `Undo ${s.fsUndo[s.fsUndo.length - 1].what}` : "Undo", icon: "undo", shortcut: "Ctrl+Z", disabled: !s.fsUndo.length, run: () => ctl.undoFs() },
              { id: "pin", label: "Pin to Quick access", icon: "pin", run: () => ctl.info("pinStart") },
              { id: "s1", sep: true },
              { id: "selectAll", label: "Select all", icon: "selectAll", shortcut: "Ctrl+A", run: () => ctl.selectAll(win.id) },
              { id: "selectNone", label: "Select none", run: () => ctl.select(win.id, null) },
              { id: "invert", label: "Invert selection", run: () => ctl.selectInvert(win.id) },
              { id: "s2", sep: true },
              { id: "properties", label: "Properties", icon: "properties", shortcut: "Alt+Enter", run: () => (sel[0] ? propsDialog(ctl, fs, sel[0]) : isFolder ? propsDialog(ctl, fs, loc) : ctl.info("properties")) },
              { id: "options", label: "Options", icon: "properties", run: () => ctl.info("options") },
            ])
          }
        >
          {Ico.more()}
        </button>
        <span style={{ flex: 1 }} />
        <button className="w11-cmd" data-sim="explorer.details" data-open={ex.detailsPane} onClick={() => ctl.toggleDetailsPane(win.id)}>
          {Ico.details()}Details
        </button>
      </div>

      <div className="w11-ex-body">
        <NavPane win={win} loc={loc} pcOpen={pcOpen} setPcOpen={setPcOpen} onMenu={navMenu} dropOver={dropOver ?? null} />
        <div
          className="w11-content"
          data-drop={isFolder ? loc : loc === "bin" ? BIN : undefined}
          onPointerDown={(e) => {
            if (e.button === 0) {
              ctl.select(win.id, null);
              ctl.closeTransient();
              ctl.stopRename();
            }
          }}
          onContextMenu={bgMenu}
        >
          {loc === "home" && !searching ? (
            <HomeView win={win} homeTab={homeTab} setHomeTab={setHomeTab} sel={sel} onItemDown={onItemDown} onItemMenu={itemMenu} />
          ) : loc === "thispc" && !searching ? (
            <div className="w11-scroll">
              <div className="w11-section-h">{Ico.chevronDown(10)} Devices and drives</div>
              {items.map((n) => (
                <div
                  key={n.id}
                  className="w11-drive"
                  data-sim={`explorer.item.${n.name}`}
                  data-selected={sel.includes(n.id)}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    ctl.select(win.id, n.id);
                  }}
                  onDoubleClick={() => ctl.navigate(win.id, n.id)}
                  onContextMenu={(e) => itemMenu(n, e)}
                >
                  <DriveGlyph size={44} />
                  <div>
                    <div>{n.name}</div>
                    <div className="w11-drive-bar">
                      <i />
                    </div>
                    <div style={{ color: "#5d5d5d", fontSize: 12 }}>112 GB free of 237 GB</div>
                  </div>
                </div>
              ))}
            </div>
          ) : loc === "gallery" ? (
            <div className="w11-scroll">
              <div className="w11-section-h">Pictures</div>
              <div className="w11-gallery">
                {items.map((n, i) => (
                  <button
                    key={n.id}
                    className="w11-photo"
                    data-sim={`explorer.item.${n.name}`}
                    data-selected={sel.includes(n.id)}
                    style={{ background: ["linear-gradient(135deg,#8fb7e8,#3d6fb6)", "linear-gradient(135deg,#f3c27a,#c76b3a)", "linear-gradient(135deg,#9bd3a8,#3d8a5a)"][i % 3] }}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      ctl.select(win.id, n.id);
                    }}
                    onDoubleClick={() => ctl.openItem(n.id, win.id)}
                    onContextMenu={(e) => itemMenu(n, e)}
                  >
                    <span>{n.name}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <FolderView
              ex={ex}
              win={win}
              loc={loc}
              items={items}
              sel={sel}
              renaming={tab.renaming}
              search={tab.search}
              onItemDown={onItemDown}
              onItemClick={onItemClick}
              onItemMenu={itemMenu}
              dropAttr={dropAttr}
              isCut={isCut}
              dropOver={dropOver ?? null}
              nameW={nameW}
              setNameW={setNameW}
            />
          )}
        </div>
        {ex.detailsPane && <DetailsPane fs={fs} node={selNodes.length === 1 ? selNodes[0] : undefined} count={selNodes.length} />}
      </div>

      <div className="w11-status" data-sim="explorer.status">
        <span>
          {loc === "home" && !searching ? `${KNOWN_FOLDERS.length + recentFiles(fs, 12).length} items` : `${items.length} ${items.length === 1 ? "item" : "items"}`}
        </span>
        {sel.length > 0 && (
          <span>
            {sel.length} {sel.length === 1 ? "item" : "items"} selected
            {selNodes.length && selNodes.every((n) => n.kind === "file") ? `  ${totalSize(selNodes)}` : ""}
          </span>
        )}
        <span className="w11-status-views">
          <button aria-label="Details" title="Shows information about each item in the window." data-active={ex.view === "details"} onClick={() => ctl.setView(win.id, "details")}>
            {Ico.view(14)}
          </button>
          <button aria-label="Large icons" title="Displays items by using large thumbnails." data-active={ex.view === "tiles"} onClick={() => ctl.setView(win.id, "tiles")}>
            {Ico.view2(14)}
          </button>
        </span>
      </div>
    </Frame>
  );
}

function totalSize(nodes: FsNode[]) {
  const b = nodes.reduce((t, n) => t + sizeOf(n), 0);
  if (b < 1024) return `${b} bytes`;
  return `${Math.ceil(b / 1024).toLocaleString("en-GB")} KB`;
}

function zip(ctl: Controller, n: FsNode) {
  if (!n.parent) return;
  const name = `${n.kind === "folder" ? n.name : n.name.replace(/[.][^.]+$/, "")}.zip`;
  const out = applyFs(ctl.get().fs, { type: "createFile", parent: n.parent, name, content: "", now: Date.now() });
  if (!out.ok) return;
  const id = out.ids[0];
  const node = { ...out.fs.nodes[id], bytes: Math.max(1024, Math.round(sizeOf(n) * 0.7)) };
  delete node.content;
  const fs = { ...out.fs, nodes: { ...out.fs.nodes, [id]: node } };
  ctl.set((x) => ({ ...x, fs }));
  ctl.emit({ type: "createdFile", name: node.name, path: pathOf(fs, id), folder: pathOf(fs, n.parent) });
}

function AddressEdit({ initial, onDone }: { initial: string; onDone: (v: string | null) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const done = useRef(false);
  useEffect(() => {
    ref.current?.focus();
    ref.current?.select();
  }, []);
  const finish = (v: string | null) => {
    if (done.current) return;
    done.current = true;
    onDone(v);
  };
  return (
    <input
      ref={ref}
      defaultValue={initial}
      data-sim="explorer.address.input"
      spellCheck={false}
      onClick={(e) => e.stopPropagation()}
      onBlur={() => finish(null)}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Enter") finish((e.target as HTMLInputElement).value);
        if (e.key === "Escape") finish(null);
      }}
    />
  );
}

function NavPane({
  win,
  loc,
  pcOpen,
  setPcOpen,
  onMenu,
  dropOver,
}: {
  win: Win;
  loc: string;
  pcOpen: boolean;
  setPcOpen: (v: boolean) => void;
  onMenu: (id: string, e: RMouseEvent) => void;
  dropOver: string | null;
}) {
  const { ctl, s } = useSim();
  const fs = s.fs;
  const drive = knownFolderId(fs, "Local Disk (C:)");
  const [cloudOpen, setCloudOpen] = useState<Record<string, boolean>>({});
  const item = (id: string, label: string, glyph: ReactNode, opts: { pin?: boolean; drop?: boolean; indent?: number } = {}) => (
    <button
      key={id}
      className="w11-navitem"
      data-sim={`explorer.nav.${label}`}
      data-active={loc === id}
      data-drop={opts.drop ? id : undefined}
      style={opts.indent ? { paddingLeft: 22 + opts.indent } : undefined}
      onClick={() => ctl.navigate(win.id, id)}
      onContextMenu={(e) => onMenu(id, e)}
      data-over={dropOver === id}
    >
      {glyph}
      <span>{label}</span>
      {opts.pin && <span className="w11-pin">{Ico.pin(12)}</span>}
    </button>
  );
  /* OneDrive and the synced team libraries: a top node that opens to show
   * its folders (a library's folders open one level further). */
  const cloudNode = (name: string) => {
    const id = knownFolderId(fs, name as never);
    if (!id) return null;
    const open = cloudOpen[name] ?? true;
    const kids = sortNodes(childrenOf(fs, id).filter((n) => n.kind === "folder"));
    return (
      <div key={name}>
        <div style={{ position: "relative" }}>
          <span className="w11-nav-chev" role="button" aria-label={open ? "Collapse" : "Expand"} onClick={(e) => (e.stopPropagation(), setCloudOpen((o) => ({ ...o, [name]: !open })))}>
            {open ? Ico.chevronDown(10) : Ico.chevronRight(10)}
          </span>
          {item(id, name, <KnownFolderGlyph name={name} size={16} />, { drop: true })}
        </div>
        {open &&
          kids.map((k) =>
            name === ORG_ROOT ? (
              <div key={k.id}>
                {item(k.id, k.name, <KnownFolderGlyph name="Shared folder" size={16} />, { indent: 14, drop: true })}
                {sortNodes(childrenOf(fs, k.id).filter((n) => n.kind === "folder")).map((f) => item(f.id, f.name, <KnownFolderGlyph name="Folder" size={16} />, { indent: 28, drop: true }))}
              </div>
            ) : (
              item(k.id, k.name, <KnownFolderGlyph name="Folder" size={16} />, { indent: 14, drop: true })
            ),
          )}
      </div>
    );
  };
  return (
    <nav className="w11-navpane" onContextMenu={(e) => e.preventDefault()}>
      {item("home", "Home", <HomeGlyph size={16} />)}
      {item("gallery", "Gallery", <GalleryGlyph size={16} />)}
      {cloudNode(ONEDRIVE_ROOT)}
      <div className="w11-nav-sep" />
      {KNOWN_FOLDERS.map((name) => {
        const id = knownFolderId(fs, name);
        return id ? item(id, name, <KnownFolderGlyph name={name} size={16} />, { pin: true, drop: true }) : null;
      })}
      <div className="w11-nav-sep" />
      {cloudNode(ORG_ROOT)}
      <div style={{ position: "relative" }}>
        <span
          className="w11-nav-chev"
          role="button"
          aria-label={pcOpen ? "Collapse" : "Expand"}
          onClick={(e) => {
            e.stopPropagation();
            setPcOpen(!pcOpen);
          }}
        >
          {pcOpen ? Ico.chevronDown(10) : Ico.chevronRight(10)}
        </span>
        {item("thispc", "This PC", <ThisPcGlyph size={16} />)}
      </div>
      {pcOpen && drive && item(drive, "Local Disk (C:)", <DriveGlyph size={16} />, { indent: 14 })}
    </nav>
  );
}

function HomeView({
  win,
  homeTab,
  setHomeTab,
  sel,
  onItemDown,
  onItemMenu,
}: {
  win: Win;
  homeTab: "recent" | "fav" | "shared";
  setHomeTab: (t: "recent" | "fav" | "shared") => void;
  sel: string[];
  onItemDown: (n: FsNode) => (e: RPointerEvent) => void;
  onItemMenu: (n: FsNode, e: RMouseEvent) => void;
}) {
  const { ctl, s } = useSim();
  const fs = s.fs;
  const recent = recentFiles(fs, 12);
  return (
    <div className="w11-scroll">
      <div className="w11-section-h">{Ico.chevronDown(10)} Quick access</div>
      <div className="w11-qa">
        {KNOWN_FOLDERS.map((name) => {
          const id = knownFolderId(fs, name);
          if (!id) return null;
          return (
            <button
              key={name}
              className="w11-qa-item"
              data-sim={`explorer.item.${name}`}
              data-selected={sel.includes(id)}
              data-drop={id}
              onPointerDown={(e) => {
                e.stopPropagation();
                ctl.select(win.id, id);
              }}
              onDoubleClick={() => ctl.navigate(win.id, id)}
              onContextMenu={(e) => onItemMenu(getNode(fs, id)!, e)}
            >
              <KnownFolderGlyph name={name} size={34} />
              <span>
                {name}
                <small>
                  Stored locally {Ico.pin(10)}
                </small>
              </span>
            </button>
          );
        })}
      </div>
      <div className="w11-pills">
        <button className="w11-pill" data-active={homeTab === "recent"} data-sim="explorer.home.recent" onClick={() => setHomeTab("recent")}>
          {Ico.restoreItem(14)} Recent
        </button>
        <button className="w11-pill" data-active={homeTab === "fav"} data-sim="explorer.home.favourites" onClick={() => setHomeTab("fav")}>
          {Ico.pin(14)} Favourites
        </button>
        <button className="w11-pill" data-active={homeTab === "shared"} data-sim="explorer.home.shared" onClick={() => setHomeTab("shared")}>
          {Ico.share(14)} Shared
        </button>
      </div>
      {homeTab === "recent" ? (
        <>
          <div className="w11-details-head" style={{ gridTemplateColumns: "minmax(200px,1fr) 150px 220px" }}>
            <span className="w11-col">Name</span>
            <span className="w11-col">Date modified</span>
            <span className="w11-col">File location</span>
          </div>
          {recent.map((n) => (
            <div
              key={n.id}
              className="w11-row"
              style={{ gridTemplateColumns: "minmax(200px,1fr) 150px 220px" }}
              data-sim={`explorer.item.${n.name}`}
              data-selected={sel.includes(n.id)}
              onPointerDown={onItemDown(n)}
              onDoubleClick={() => ctl.openItem(n.id, win.id)}
              onContextMenu={(e) => onItemMenu(n, e)}
            >
              <span className="w11-cell w11-cell-name">
                <NodeGlyph node={n} size={18} />
                <span>{n.name}</span>
              </span>
              <span className="w11-cell">{fmtDate(n.modified)}</span>
              <span className="w11-cell">{pathOf(fs, n.parent ?? "").split("/").join(" > ")}</span>
            </div>
          ))}
        </>
      ) : (
        <div className="w11-empty">{homeTab === "fav" ? "After you've added some files as favourites, we'll show them here." : "Files that people share with you will show here."}</div>
      )}
    </div>
  );
}

function FolderView({
  ex,
  win,
  loc,
  items,
  sel,
  renaming,
  search,
  onItemDown,
  onItemClick,
  onItemMenu,
  dropAttr,
  isCut,
  dropOver,
  nameW,
  setNameW,
}: {
  ex: ExplorerState;
  win: Win;
  loc: string;
  items: FsNode[];
  sel: string[];
  renaming: string | null;
  search: string;
  onItemDown: (n: FsNode) => (e: RPointerEvent) => void;
  onItemClick: (n: FsNode) => (e: RMouseEvent) => void;
  onItemMenu: (n: FsNode, e: RMouseEvent) => void;
  dropAttr: (n: FsNode) => string | undefined;
  isCut: (n: FsNode) => boolean;
  dropOver: string | null;
  nameW: number | null;
  setNameW: (w: number) => void;
}) {
  const { ctl, s, scale } = useSim();
  const fs = s.fs;
  const inBin = loc === "bin";
  const head = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  /* True from pressing the Name column's edge until just after letting go.
   * Letting go over the Name header still sends that header a click, and a
   * resize must never flip the sort, as in Windows. */
  const resizing = useRef(false);
  // Redraw while a file shows the "syncing" arrows, so they turn to a tick.
  const [, tick] = useState(0);
  useEffect(() => {
    const t0 = ctl.now();
    if (!items.some((n) => n.syncAt && t0 - n.syncAt < 2500)) return;
    const t = setTimeout(() => tick((x) => x + 1), 700);
    return () => clearTimeout(t);
  });
  const arrow = (k: SortKey) => (ex.sort.key === k ? <span className="w11-col-arrow">{ex.sort.dir === "asc" ? Ico.chevronUp(8) : Ico.chevronDown(8)}</span> : null);
  if (!items.length) {
    return (
      <div className="w11-empty">
        {search ? "No items match your search." : inBin ? "The Recycle Bin is empty." : "This folder is empty."}
      </div>
    );
  }
  const name = (n: FsNode) =>
    renaming === n.id ? (
      <RenameBox name={n.name} id={n.id} multiline={false} />
    ) : (
      <span>{n.name}</span>
    );
  if (ex.view === "tiles" || ex.view === "list") {
    return (
      <div className="w11-scroll">
        <div className={ex.view === "tiles" ? "w11-tiles" : "w11-list"}>
          {items.map((n) => (
            <div
              key={n.id}
              className={ex.view === "tiles" ? "w11-tile" : "w11-row"}
              style={ex.view === "list" ? { gridTemplateColumns: "1fr", margin: 0, height: 26 } : undefined}
              data-sim={`explorer.item.${n.name}`}
              data-selected={sel.includes(n.id)}
              data-cut={isCut(n)}
              data-drop={dropAttr(n)}
              onPointerDown={onItemDown(n)}
              onClick={onItemClick(n)}
              onDoubleClick={() => ctl.openItem(n.id, win.id)}
              onContextMenu={(e) => onItemMenu(n, e)}
            >
              {ex.view === "tiles" ? (
                <>
                  <NodeGlyph node={n} size={56} />
                  {name(n)}
                </>
              ) : (
                <span className="w11-cell w11-cell-name">
                  <NodeGlyph node={n} size={16} />
                  {name(n)}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }
  const cloud = !inBin && inCloud(fs, loc);
  const cols = withNameWidth(inBin ? BIN_COLS : cloud ? CLOUD_COLS : COLS, nameW);
  const now = ctl.now();
  /* Once the Name column is resized the columns keep their widths, and the
   * list scrolls sideways if they are wider than the window, as in Windows. */
  const wide = nameW != null;
  return (
    <>
      <div ref={head} className="w11-details-head" style={{ gridTemplateColumns: cols, ...(wide ? { width: "max-content", minWidth: "100%" } : {}) }}>
        <button
          className="w11-col"
          data-sim="explorer.col.name"
          onClick={() => {
            if (!resizing.current) ctl.setSort(win.id, "name");
          }}
        >
          Name{arrow("name")}
          <span
            className="w11-col-grip"
            data-sim="explorer.col.resize"
            title="Drag to make the Name column wider. Double-click to fit the longest name."
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => {
              if (e.button !== 0) return;
              e.stopPropagation();
              e.preventDefault();
              const start = (e.currentTarget.parentElement as HTMLElement).offsetWidth;
              resizing.current = true;
              trackDrag(
                e,
                scale,
                (dx) => setNameW(dragNameWidth(start, dx)),
                (dx) => {
                  setNameW(dragNameWidth(start, dx));
                  // The click that follows this pointerup arrives before the timer runs.
                  window.setTimeout(() => {
                    resizing.current = false;
                  }, 0);
                },
              );
            }}
            onDoubleClick={(e) => {
              e.stopPropagation();
              const names = list.current?.querySelectorAll<HTMLElement>(".w11-cell-name > span") ?? [];
              setNameW(fitNameWidth([...names].map((x) => x.scrollWidth)));
            }}
          />
        </button>
        {inBin ? (
          <>
            <span className="w11-col">Original location</span>
            <button className="w11-col" data-sim="explorer.col.modified" onClick={() => ctl.setSort(win.id, "modified")}>
              Date deleted{arrow("modified")}
            </button>
            <button className="w11-col" data-sim="explorer.col.size" onClick={() => ctl.setSort(win.id, "size")}>
              Size{arrow("size")}
            </button>
            <button className="w11-col" data-sim="explorer.col.type" onClick={() => ctl.setSort(win.id, "type")}>
              Item type{arrow("type")}
            </button>
          </>
        ) : (
          <>
            {cloud && <span className="w11-col">Status</span>}
            <button className="w11-col" data-sim="explorer.col.modified" onClick={() => ctl.setSort(win.id, "modified")}>
              Date modified{arrow("modified")}
            </button>
            <button className="w11-col" data-sim="explorer.col.type" onClick={() => ctl.setSort(win.id, "type")}>
              Type{arrow("type")}
            </button>
            <button className="w11-col" data-sim="explorer.col.size" onClick={() => ctl.setSort(win.id, "size")}>
              Size{arrow("size")}
            </button>
          </>
        )}
      </div>
      <div
        ref={list}
        className="w11-scroll"
        data-sim="explorer.list"
        style={wide ? { overflowX: "auto" } : undefined}
        onScroll={(e) => {
          const x = e.currentTarget.scrollLeft;
          if (head.current) head.current.style.transform = x ? `translateX(${-x}px)` : "";
        }}
      >
        {items.map((n) => (
          <div
            key={n.id}
            className="w11-row"
            style={{ gridTemplateColumns: cols, ...(wide ? { width: "max-content", minWidth: "calc(100% - 28px)" } : {}) }}
            data-sim={`explorer.item.${n.name}`}
            data-selected={sel.includes(n.id)}
            data-cut={isCut(n)}
            data-drop={dropAttr(n)}
            data-over={dropOver === n.id}
            onPointerDown={onItemDown(n)}
            onClick={onItemClick(n)}
            onDoubleClick={() => ctl.openItem(n.id, win.id)}
            onContextMenu={(e) => onItemMenu(n, e)}
            title={search ? pathOf(fs, n.id) : undefined}
          >
            <span className="w11-cell w11-cell-name">
              <NodeGlyph node={n} size={18} />
              {name(n)}
            </span>
            {inBin ? (
              <>
                <span className="w11-cell">{winPath(pathOf(fs, n.deletedFrom ?? "")).replace(/"/g, "")}</span>
                <span className="w11-cell">{fmtDate(n.deletedAt ?? n.modified)}</span>
                <span className="w11-cell">{formatSize(n)}</span>
                <span className="w11-cell">{typeName(n)}</span>
              </>
            ) : (
              <>
                {cloud && (
                  <span className="w11-cell w11-cell-status" data-sim={`explorer.status.${n.name}`} data-sync={syncState(n, now)} title={SYNC_WORDS[syncState(n, now)]} onClick={() => ctl.info("syncStatus")}>
                    <SyncGlyph state={syncState(n, now)} />
                    {(sharingOf(n).people.length > 0 || sharingOf(n).links.length > 0) && (
                      <span title="Shared">
                        <SharedGlyph />
                      </span>
                    )}
                  </span>
                )}
                <span className="w11-cell">{fmtDate(n.modified)}</span>
                <span className="w11-cell">{typeName(n)}</span>
                <span className="w11-cell" style={{ textAlign: "right" }}>
                  {formatSize(n)}
                </span>
              </>
            )}
          </div>
        ))}
      </div>
    </>
  );
}

function DetailsPane({ fs, node, count }: { fs: SimFs; node?: FsNode; count: number }) {
  if (!node)
    return (
      <aside className="w11-detailspane">
        {count > 1 ? `${count} items selected` : "Select a single file to see more information about it."}
      </aside>
    );
  return (
    <aside className="w11-detailspane">
      <NodeGlyph node={node} size={96} />
      <b style={{ color: "#1b1b1b", fontWeight: 600, wordBreak: "break-word" }}>{node.name}</b>
      <dl>
        <dt>Type</dt>
        <dd>{typeName(node)}</dd>
        {node.kind === "file" && (
          <>
            <dt>Size</dt>
            <dd>{formatSize(node)}</dd>
          </>
        )}
        <dt>Modified</dt>
        <dd>{fmtDate(node.modified)}</dd>
        <dt>Location</dt>
        <dd>{node.parent === BIN ? "Recycle Bin" : pathOf(fs, node.parent ?? "")}</dd>
      </dl>
    </aside>
  );
}
