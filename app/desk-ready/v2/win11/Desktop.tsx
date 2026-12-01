"use client";

/* The desktop: bloom wallpaper, icons that select, open, drag, snap to a
 * grid and rename in place, a selection box, and the desktop right-click
 * menu. */

import { useEffect, useRef, useState, type MouseEvent as RMouseEvent, type PointerEvent as RPointerEvent } from "react";
import { trackDrag, useSim } from "./ctx";
import { ICON_H, ICON_W, beginFileDrag } from "./Dnd";
import { BIN, binItems, childrenOf, findByPath, getNode, isTextFile, knownFolderId, pathOf, sortNodes } from "./fs";
import { BinGlyph, Ico, NodeGlyph, ThisPcGlyph } from "./icons";
import { DESK_H } from "./wm";

export function Wallpaper() {
  // A soft bloom of overlapping petals, drawn here. Not the Microsoft file.
  const petals = [
    { r: -62, s: 1.0, o: 0.9 },
    { r: -30, s: 1.12, o: 0.95 },
    { r: 0, s: 1.18, o: 1 },
    { r: 30, s: 1.12, o: 0.95 },
    { r: 62, s: 1.0, o: 0.9 },
    { r: 95, s: 0.86, o: 0.8 },
    { r: -95, s: 0.86, o: 0.8 },
  ];
  return (
    <svg className="w11-wallpaper" viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <radialGradient id="w11wbg" cx="50%" cy="60%" r="75%">
          <stop offset="0" stopColor="#e3eef8" />
          <stop offset=".55" stopColor="#c3d9ee" />
          <stop offset="1" stopColor="#9cbbe0" />
        </radialGradient>
        <linearGradient id="w11pet" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#0a3fbf" />
          <stop offset=".45" stopColor="#1f6fe6" />
          <stop offset="1" stopColor="#7cc0ff" />
        </linearGradient>
        <linearGradient id="w11pet2" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#0b2f9a" />
          <stop offset=".6" stopColor="#2a7ff0" />
          <stop offset="1" stopColor="#a9d6ff" />
        </linearGradient>
        <filter id="w11soft" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="1.2" />
        </filter>
        <filter id="w11glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="40" />
        </filter>
      </defs>
      <rect width="1280" height="720" fill="url(#w11wbg)" />
      <ellipse cx="640" cy="560" rx="360" ry="200" fill="#2f7cf0" opacity=".35" filter="url(#w11glow)" />
      <g transform="translate(640 640)" filter="url(#w11soft)">
        {petals.map((p, i) => (
          <path
            key={i}
            d="M0 0 C -120 -110 -150 -300 0 -430 C 150 -300 120 -110 0 0 Z"
            fill={i % 2 ? "url(#w11pet2)" : "url(#w11pet)"}
            opacity={p.o}
            stroke="#cfe6ff"
            strokeOpacity=".35"
            strokeWidth="1.5"
            transform={`rotate(${p.r}) scale(${p.s})`}
          />
        ))}
        <path d="M0 0 C -70 -80 -90 -220 0 -330 C 90 -220 70 -80 0 0 Z" fill="#9fd0ff" opacity=".35" transform="rotate(-8)" />
      </g>
    </svg>
  );
}

interface DIcon {
  id: string;
  name: string;
  node?: ReturnType<typeof getNode>;
  shortcut?: boolean;
}

export function Desktop() {
  const sim = useSim();
  const { ctl, s, toDesign, scale } = sim;
  const [iconSize, setIconSize] = useState(48);
  const marqueeStart = useRef<{ x: number; y: number } | null>(null);
  const fs = s.fs;
  const deskId = knownFolderId(fs, "Desktop");
  const extra = s.desktopExtra;
  const icons: DIcon[] = [{ id: "bin", name: "Recycle Bin" }];
  for (const e of extra) {
    if (e === "This PC") icons.push({ id: "thispc", name: "This PC" });
    else {
      const n = findByPath(fs, e);
      if (n) icons.push({ id: `link:${n.id}`, name: n.name, node: n, shortcut: true });
    }
  }
  if (deskId) for (const n of sortNodes(childrenOf(fs, deskId))) icons.push({ id: n.id, name: n.name, node: n });

  // Auto-place icons without a stored slot, column by column.
  const rows = Math.floor((DESK_H - 8) / ICON_H);
  const taken = new Set<string>();
  const pos: Record<string, { col: number; row: number }> = {};
  for (const ic of icons) {
    const p = s.desktop.positions[ic.id];
    if (p) {
      pos[ic.id] = p;
      taken.add(`${p.col},${p.row}`);
    }
  }
  let slot = 0;
  for (const ic of icons) {
    if (pos[ic.id]) continue;
    while (taken.has(`${Math.floor(slot / rows)},${slot % rows}`)) slot++;
    pos[ic.id] = { col: Math.floor(slot / rows), row: slot % rows };
    taken.add(`${pos[ic.id].col},${pos[ic.id].row}`);
  }

  const realId = (id: string) => (id.startsWith("link:") ? id.slice(5) : id);
  const sel = s.desktop.selection;

  const snapTo = (id: string, x: number, y: number) => {
    const col = Math.max(0, Math.min(15, Math.round((x - 4 - ICON_W / 2) / ICON_W)));
    const row = Math.max(0, Math.min(rows - 1, Math.round((y - 4 - ICON_H / 2) / ICON_H)));
    const occupied = icons.find((ic) => ic.id !== id && pos[ic.id].col === col && pos[ic.id].row === row);
    if (occupied) ctl.setIconPos(occupied.id, pos[id].col, pos[id].row);
    ctl.setIconPos(id, col, row);
  };

  const onIconDown = (ic: DIcon) => (e: RPointerEvent) => {
    e.stopPropagation();
    ctl.closeTransient();
    if (e.button !== 0) return;
    const ids = e.ctrlKey ? (sel.includes(ic.id) ? sel.filter((x) => x !== ic.id) : [...sel, ic.id]) : sel.includes(ic.id) ? sel : [ic.id];
    ctl.desktopSelect(ids);
    ctl.wm({ type: "blur" });
    const dragIds = ids.includes(ic.id) ? ids : [ic.id];
    beginFileDrag(sim, e, dragIds.map(realId).filter((x) => !x.startsWith("link:")), {
      from: "desktop",
      onIconDrop: (x, y) => snapTo(ic.id, x, y),
    });
  };

  const iconMenu = (ic: DIcon, e: RMouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const p = toDesign(e.clientX, e.clientY);
    if (!sel.includes(ic.id)) ctl.desktopSelect([ic.id]);
    if (ic.id === "bin") {
      ctl.openMenu({
        name: "desktop.bin",
        x: p.x,
        y: p.y,
        items: [
          { id: "open", label: "Open", icon: "open", shortcut: "Enter", run: () => ctl.desktopOpen("bin") },
          { id: "emptyBin", label: "Empty Recycle Bin", icon: "emptyBin", disabled: !binItems(fs).length, run: () => ctl.emptyBin() },
          { id: "s1", sep: true },
          { id: "properties", label: "Properties", icon: "properties", shortcut: "Alt+Enter", run: () => ctl.info("properties") },
        ],
      });
      return;
    }
    if (ic.id === "thispc") {
      ctl.openMenu({ name: "desktop.thispc", x: p.x, y: p.y, items: [{ id: "open", label: "Open", icon: "open", run: () => ctl.desktopOpen("thispc") }] });
      return;
    }
    const id = realId(ic.id);
    const n = getNode(fs, id);
    if (!n) return;
    const ids = (sel.includes(ic.id) ? sel : [ic.id]).map(realId).filter((x) => x !== "bin" && x !== "thispc");
    ctl.openMenu({
      name: "desktop.item",
      x: p.x,
      y: p.y,
      iconRow: [
        { id: "cut", label: "Cut", icon: "cut", disabled: !!ic.shortcut, run: () => ctl.copyFiles(ids, "cut", "desktop") },
        { id: "copy", label: "Copy", icon: "copy", run: () => ctl.copyFiles(ids, "copy", "desktop") },
        { id: "rename", label: "Rename", icon: "rename", disabled: !!ic.shortcut, run: () => ctl.startRename({ desktop: true }, id) },
        { id: "share", label: "Share", icon: "share", run: () => ctl.info("share") },
        { id: "delete", label: "Delete", icon: "delete", disabled: !!ic.shortcut, run: () => ctl.deleteItems(ids) },
      ],
      items: [
        { id: "open", label: "Open", icon: "open", shortcut: "Enter", run: () => ctl.desktopOpen(id) },
        ...(n.kind === "file"
          ? [{ id: "openWith", label: "Open with", icon: "openWith", submenu: [
              ...(isTextFile(n) ? [{ id: "openWith.notepad", label: "Notepad", icon: "notepad", run: () => ctl.openNotepad(id) }] : []),
              { id: "openWith.other", label: "Choose another app", run: () => ctl.info("openWithOther") },
            ] }]
          : []),
        { id: "copyPath", label: "Copy as path", icon: "copyPath", shortcut: "Ctrl+Shift+C", run: () => ctl.copyText(winPath(pathOf(fs, id)), "explorer") },
        { id: "properties", label: "Properties", icon: "properties", shortcut: "Alt+Enter", run: () => ctl.info("properties") },
        { id: "s1", sep: true },
        { id: "more", label: "Show more options", icon: "more", shortcut: "Shift+F10", run: () => ctl.info("showMore") },
      ],
    });
  };

  const deskMenu = (e: RMouseEvent) => {
    e.preventDefault();
    const p = toDesign(e.clientX, e.clientY);
    ctl.desktopSelect([]);
    const clip = s.clip;
    ctl.openMenu({
      name: "desktop",
      x: p.x,
      y: p.y,
      items: [
        {
          id: "view",
          label: "View",
          icon: "view",
          submenu: [
            { id: "view.large", label: "Large icons", checked: iconSize === 64, run: () => setIconSize(64) },
            { id: "view.medium", label: "Medium icons", checked: iconSize === 48, run: () => setIconSize(48) },
            { id: "view.small", label: "Small icons", checked: iconSize === 32, run: () => setIconSize(32) },
          ],
        },
        {
          id: "sort",
          label: "Sort by",
          icon: "sort",
          submenu: (["Name", "Size", "Item type", "Date modified"] as const).map((k) => ({
            id: `sort.${k}`,
            label: k,
            run: () => {
              const key = k === "Name" ? "name" : k === "Size" ? "size" : k === "Item type" ? "type" : "modified";
              const items = deskId ? sortNodes(childrenOf(fs, deskId), key, key === "modified" || key === "size" ? "desc" : "asc") : [];
              const order = [...icons.filter((ic) => !ic.node || ic.shortcut).map((ic) => ic.id), ...items.map((n) => n.id)];
              const positions = Object.fromEntries(order.map((id, i) => [id, { col: Math.floor(i / rows), row: i % rows }]));
              ctl.set((x) => ({ ...x, desktop: { ...x.desktop, positions } }));
            },
          })),
        },
        { id: "refresh", label: "Refresh", icon: "refresh", run: () => ctl.set((x) => ({ ...x })) },
        { id: "s1", sep: true },
        ...(clip?.kind === "files" ? [{ id: "paste", label: "Paste", icon: "paste", shortcut: "Ctrl+V", run: () => ctl.pasteFiles(deskId, "desktop") }] : []),
        ...(s.fsUndo.length ? [{ id: "undo", label: `Undo ${s.fsUndo[s.fsUndo.length - 1].what}`, icon: "undo", shortcut: "Ctrl+Z", run: () => ctl.undoFs() }] : []),
        {
          id: "new",
          label: "New",
          icon: "new",
          submenu: [
            { id: "new.folder", label: "Folder", icon: "folder", run: () => ctl.newFolder({ desktop: true }) },
            { id: "new.text", label: "Text Document", icon: "text", run: () => ctl.newTextFile({ desktop: true }) },
          ],
        },
        { id: "s2", sep: true },
        { id: "display", label: "Display settings", icon: "display", run: () => ctl.info("display") },
        { id: "personalise", label: "Personalise", icon: "personalise", run: () => ctl.info("personalise") },
        { id: "s3", sep: true },
        { id: "more", label: "Show more options", icon: "more", shortcut: "Shift+F10", run: () => ctl.info("showMore") },
      ],
    });
  };

  const onDeskDown = (e: RPointerEvent) => {
    ctl.closeTransient();
    ctl.stopRename();
    if (e.button !== 0) return;
    ctl.desktopSelect([]);
    ctl.wm({ type: "blur" });
    const p0 = toDesign(e.clientX, e.clientY);
    marqueeStart.current = p0;
    trackDrag(
      e,
      scale,
      (dx, dy) => {
        if (Math.abs(dx) + Math.abs(dy) < 4) return;
        const m = { x0: p0.x, y0: p0.y, x1: p0.x + dx, y1: p0.y + dy };
        const l = Math.min(m.x0, m.x1);
        const r = Math.max(m.x0, m.x1);
        const t = Math.min(m.y0, m.y1);
        const b = Math.max(m.y0, m.y1);
        const hit = icons
          .filter((ic) => {
            const x = 4 + pos[ic.id].col * ICON_W;
            const y = 4 + pos[ic.id].row * ICON_H;
            return x < r && x + 76 > l && y < b && y + 80 > t;
          })
          .map((ic) => ic.id);
        ctl.set((x) => ({ ...x, marquee: m, desktop: { ...x.desktop, selection: hit } }));
      },
      () => {
        const m = ctl.get().marquee;
        ctl.set((x) => ({ ...x, marquee: null }));
        if (m) {
          const ids = ctl.get().desktop.selection;
          ctl.set((x) => ({ ...x, desktop: { ...x.desktop, selection: [] } }));
          ctl.desktopSelect(ids);
        }
      },
    );
  };

  return (
    <div className="w11-desktop" data-sim="desktop" data-drop="desktop" onPointerDown={onDeskDown} onContextMenu={deskMenu}>
      {icons.map((ic) => {
        const p = pos[ic.id];
        const renaming = s.desktop.renaming === realId(ic.id) && !ic.shortcut;
        const dragging = s.drag?.kind === "icon" && s.drag.ids.includes(realId(ic.id));
        const isFolder = ic.id === "bin" || (ic.node?.kind === "folder" && !ic.shortcut);
        return (
          <div
            key={ic.id}
            className="w11-dicon"
            data-sim={`desktop.icon.${ic.name}`}
            data-selected={sel.includes(ic.id)}
            data-dragging={dragging}
            data-drop={ic.id === "bin" ? BIN : isFolder ? ic.id : undefined}
            style={{ left: 4 + p.col * ICON_W, top: 4 + p.row * ICON_H }}
            onPointerDown={onIconDown(ic)}
            onDoubleClick={(e) => {
              e.stopPropagation();
              ctl.desktopOpen(realId(ic.id));
            }}
            onContextMenu={(e) => iconMenu(ic, e)}
          >
            <span style={{ height: iconSize + 2, display: "grid", placeItems: "center", position: "relative" }}>
              {ic.id === "bin" ? <BinGlyph size={iconSize} full={binItems(fs).length > 0} /> : ic.id === "thispc" ? <ThisPcGlyph size={iconSize} /> : <NodeGlyph node={ic.node!} size={iconSize} />}
              {ic.shortcut && <span className="w11-dicon-shortcut">{Ico.open(10)}</span>}
            </span>
            {renaming ? <RenameBox name={ic.name} id={realId(ic.id)} /> : <span className="w11-dicon-label">{ic.name}</span>}
          </div>
        );
      })}
      {s.marquee && (
        <div
          className="w11-marquee"
          style={{
            left: Math.min(s.marquee.x0, s.marquee.x1),
            top: Math.min(s.marquee.y0, s.marquee.y1),
            width: Math.abs(s.marquee.x1 - s.marquee.x0),
            height: Math.abs(s.marquee.y1 - s.marquee.y0),
          }}
        />
      )}
    </div>
  );
}

/** The in-place rename box (F2). Selects the name without the extension. */
export function RenameBox({ name, id, multiline = true }: { name: string; id: string; multiline?: boolean }) {
  const { ctl } = useSim();
  const ref = useRef<HTMLTextAreaElement & HTMLInputElement>(null);
  const done = useRef(false);
  const [v, setV] = useState(name);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.focus();
    const dot = name.lastIndexOf(".");
    el.setSelectionRange(0, dot > 0 ? dot : name.length);
  }, [name]);
  const commit = () => {
    if (done.current) return;
    done.current = true;
    ctl.commitRename(id, v);
  };
  const props = {
    ref,
    className: "w11-rename",
    "data-sim": "rename.box",
    value: v,
    spellCheck: false,
    onChange: (e: { target: { value: string } }) => setV(e.target.value.replace(/\n/g, "")),
    onBlur: commit,
    onPointerDown: (e: { stopPropagation: () => void }) => e.stopPropagation(),
    onDoubleClick: (e: { stopPropagation: () => void }) => e.stopPropagation(),
    onKeyDown: (e: { key: string; preventDefault: () => void; stopPropagation: () => void }) => {
      e.stopPropagation();
      if (e.key === "Enter") {
        e.preventDefault();
        commit();
      } else if (e.key === "Escape") {
        e.preventDefault();
        done.current = true;
        ctl.stopRename();
      }
    },
  };
  return multiline ? <textarea rows={2} {...props} /> : <input {...props} />;
}

/** "Documents/Timesheets" as Windows writes it, with backslashes. */
export function winPath(friendly: string): string {
  const bs = String.fromCharCode(92);
  return `"C:${bs}Users${bs}Jordan${bs}${friendly.split("/").join(bs)}"`;
}
