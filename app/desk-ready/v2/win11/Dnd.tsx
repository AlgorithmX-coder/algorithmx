"use client";

/* Drag and drop of files and folders, between Explorer windows, the
 * desktop and the Recycle Bin. Pointer-based so it works under the CSS
 * scale. Drop targets carry data-drop="<folder id>" (or "desktop"). */

import type { PointerEvent as RPointerEvent } from "react";
import { trackDrag, useSim, type SimCtxValue } from "./ctx";
import { BIN, getNode, isDescendant, knownFolderId } from "./fs";
import { FileGlyph, FolderGlyph } from "./icons";

export const ICON_W = 80;
export const ICON_H = 96;

export function dropTargetAt(clientX: number, clientY: number): HTMLElement | null {
  const el = document.elementFromPoint(clientX, clientY) as HTMLElement | null;
  return el?.closest<HTMLElement>("[data-drop]") ?? null;
}

/** Begin a possible drag of `ids`. A click without movement does nothing. */
export function beginFileDrag(
  sim: SimCtxValue,
  e: RPointerEvent,
  ids: string[],
  opts: { from: "explorer" | "desktop"; onIconDrop?: (x: number, y: number) => void },
) {
  const { ctl, scale, toDesign } = sim;
  if (e.button !== 0 || !ids.length) return;
  let started = false;
  const fs0 = ctl.get().fs;
  const first = ids[0] === "bin" || ids[0] === "thispc" ? undefined : getNode(fs0, ids[0]);
  const label = ids.length > 1 ? `${ids.length} items` : first?.name ?? (ids[0] === "bin" ? "Recycle Bin" : "This PC");
  const movable = ids.every((i) => i !== "bin" && i !== "thispc");
  trackDrag(
    e,
    scale,
    (dx, dy, ev) => {
      if (!started && Math.abs(dx) + Math.abs(dy) < 5) return;
      started = true;
      const p = toDesign(ev.clientX, ev.clientY);
      const t = dropTargetAt(ev.clientX, ev.clientY);
      let over: string | null = t?.dataset.drop ?? null;
      const fs = ctl.get().fs;
      // A folder can't take itself or its own parent's contents back.
      if (over && over !== "desktop" && (ids.includes(over) || ids.some((i) => i !== "bin" && getNode(fs, over!) && isDescendant(fs, over!, i)))) over = null;
      if (over && over !== "desktop" && ids.every((i) => getNode(fs, i)?.parent === over)) over = null;
      if (!movable && over !== "desktop") over = null;
      const overLabel = over === "desktop" ? (opts.from === "desktop" ? null : "Desktop") : over === BIN ? "Recycle Bin" : over ? getNode(fs, over)?.name ?? null : null;
      ctl.set((s) => ({ ...s, drag: { kind: opts.from === "desktop" ? "icon" : "files", ids, label, x: p.x, y: p.y, over, overLabel, copy: ev.ctrlKey } }));
    },
    (_dx, _dy, ev) => {
      const d = ctl.get().drag;
      ctl.set((s) => ({ ...s, drag: null }));
      if (!started || !d) return;
      const fs = ctl.get().fs;
      const p = toDesign(ev.clientX, ev.clientY);
      if (d.over === "desktop") {
        if (opts.from === "desktop") opts.onIconDrop?.(p.x, p.y);
        else {
          const desk = knownFolderId(fs, "Desktop");
          if (desk) ctl.dropFiles(ids, desk, ev.ctrlKey);
          opts.onIconDrop?.(p.x, p.y);
        }
        return;
      }
      if (d.over && movable) {
        ctl.dropFiles(ids, d.over, ev.ctrlKey);
        return;
      }
      // A desktop icon let go over itself or empty desktop just moves.
      const el = document.elementFromPoint(ev.clientX, ev.clientY) as HTMLElement | null;
      if (opts.from === "desktop" && el?.closest('[data-drop="desktop"]')) opts.onIconDrop?.(p.x, p.y);
    },
  );
}

export function DragGhost() {
  const { s } = useSim();
  const d = s.drag;
  if (!d) return null;
  const node = d.ids[0] ? s.fs.nodes[d.ids[0]] : undefined;
  return (
    <div className="w11-ghost" style={{ left: d.x + 8, top: d.y + 8 }}>
      <div style={{ opacity: 0.75 }}>{node?.kind === "file" ? <FileGlyph name={node.name} size={40} /> : <FolderGlyph size={40} />}</div>
      {d.overLabel && (
        <div className="w11-ghost-tip">
          {d.over === BIN ? (
            <>
              <b>Move to</b> Recycle Bin
            </>
          ) : (
            <>
              <b>{d.copy ? "Copy to" : "Move to"}</b> {d.overLabel}
            </>
          )}
        </div>
      )}
    </div>
  );
}
