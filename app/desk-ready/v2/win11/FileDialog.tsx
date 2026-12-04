"use client";

/* The Windows 11 common file dialog, in its Save As and Open forms:
 * back / forward / up, breadcrumb, search, Organise and New folder,
 * navigation pane, details list, File name and Save as type, Encoding,
 * Hide Folders, Save / Cancel, and the "Confirm Save As" replace prompt. */

import { useEffect, useRef, useState } from "react";
import { fmtDate } from "./controller";
import { trackDrag, useSim } from "./ctx";
import { KNOWN_FOLDERS, ROOT, chainOf, childrenOf, extOf, formatSize, getNode, knownFolderId, sortNodes, typeName } from "./fs";
import { Caption, DriveGlyph, Ico, KnownFolderGlyph, NodeGlyph, ThisPcGlyph } from "./icons";
import { SCREEN_W } from "./wm";
import type { FileDialog as FileDialogState } from "./types";

type FileDialogType = FileDialogState["type"];

const COLS = "minmax(200px, 1fr) 140px 150px 70px";

/** "PDF Document (*.pdf)" for the Save as type box when saving an attachment. */
function attachmentType(name: string): string {
  const e = extOf(name);
  if (!e) return "All files (*.*)";
  return `${typeName({ kind: "file", name })} (*.${e})`;
}

export function FileDialog() {
  const { ctl, s, scale, toDesign } = useSim();
  const fd = s.fileDialog;
  const nameRef = useRef<HTMLInputElement>(null);
  const [off, setOff] = useState({ x: 0, y: 0 });
  const [hide, setHide] = useState(false);
  const [enc, setEnc] = useState("UTF-8");
  const [renameVal, setRenameVal] = useState("");
  useEffect(() => {
    if (!fd) return;
    setOff({ x: 0, y: 0 });
    setHide(false);
    const t = setTimeout(() => {
      nameRef.current?.focus();
      nameRef.current?.select();
    }, 30);
    return () => clearTimeout(t);
  }, [fd?.ownerId, fd?.mode, !fd]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (fd?.renaming) setRenameVal(getNode(s.fs, fd.renaming)?.name ?? "");
  }, [fd?.renaming]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!fd) return null;
  const fs = s.fs;
  const isSave = fd.mode === "save";
  const title = isSave ? "Save As" : "Open";
  const all = fd.folder === ROOT ? childrenOf(fs, ROOT) : childrenOf(fs, fd.folder);
  const showType = (name: string) => {
    const e = extOf(name);
    if (fd.type === "all") return true;
    if (fd.type === "excel") return e === "xlsx" || e === "csv" || e === "xltx";
    if (fd.type === "img") return ["jpg", "jpeg", "png", "gif", "bmp"].includes(e);
    if (fd.type === "word") return e === "docx" || e === "dotx" || e === "doc";
    return e === fd.type;
  };
  const visible = sortNodes(all.filter((n) => n.kind === "folder" || showType(n.name))).filter((n) =>
    fd.search ? n.name.toLowerCase().includes(fd.search.toLowerCase()) : true,
  );
  const chain = fd.folder === ROOT ? [] : chainOf(fs, fd.folder);
  const here = fd.folder === ROOT ? "This PC" : getNode(fs, fd.folder)?.name ?? "";
  const w = 780;
  const h = hide ? 196 : 520;
  const left = (SCREEN_W - w) / 2 + off.x;
  const top = Math.max(0, (672 - h) / 2 + off.y);

  const commit = () => ctl.fdCommit(false);

  return (
    <>
      <div className="w11-modal-back" onPointerDown={(e) => e.stopPropagation()} />
      <div
        className="w11-dlg w11-fd"
        role="dialog"
        aria-label={title}
        data-sim="saveas"
        style={{ left, top, height: h }}
        onPointerDown={(e) => e.stopPropagation()}
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          if (e.key === "Escape" && !fd.confirm) {
            e.stopPropagation();
            ctl.fdCancel();
          }
        }}
      >
        <div
          className="w11-titlebar"
          onPointerDown={(e) => {
            const start = off;
            trackDrag(e, scale, (dx, dy) => setOff({ x: start.x + dx, y: start.y + dy }), () => {});
          }}
        >
          <div className="w11-titlebar-text">{title}</div>
          <div className="w11-caps">
            <button className="w11-cap" data-cap="close" aria-label="Close" data-sim="saveas.close" onPointerDown={(e) => e.stopPropagation()} onClick={() => ctl.fdCancel()}>
              <Caption.close />
            </button>
          </div>
        </div>

        {!hide && (
          <>
            <div className="w11-fd-top">
              <button className="w11-navbtn" aria-label="Back" data-sim="saveas.back" disabled={fd.index === 0} onClick={() => ctl.fdHistory(-1)}>
                {Ico.back()}
              </button>
              <button className="w11-navbtn" aria-label="Forward" data-sim="saveas.forward" disabled={fd.index >= fd.history.length - 1} onClick={() => ctl.fdHistory(1)}>
                {Ico.forward()}
              </button>
              <button className="w11-navbtn" aria-label="Up" data-sim="saveas.up" disabled={fd.folder === ROOT} onClick={() => ctl.fdUp()}>
                {Ico.up()}
              </button>
              <div className="w11-address" data-sim="saveas.address">
                <ThisPcGlyph size={16} />
                <span className="w11-crumb-sep">{Ico.chevronRight(10)}</span>
                <button className="w11-crumb" data-sim="saveas.crumb.This PC" onClick={() => ctl.fdNavigate(ROOT)}>
                  This PC
                </button>
                {chain.map((c) => (
                  <span key={c.id} style={{ display: "contents" }}>
                    <span className="w11-crumb-sep">{Ico.chevronRight(10)}</span>
                    <button className="w11-crumb" data-sim={`saveas.crumb.${c.name}`} onClick={() => c.id !== fd.folder && ctl.fdNavigate(c.id)}>
                      {c.name}
                    </button>
                  </span>
                ))}
                <span className="w11-crumb-fill" />
                <button className="w11-navbtn" style={{ width: 28, height: 26 }} aria-label="Refresh" onClick={() => ctl.fdNavigate(fd.folder, false)}>
                  {Ico.refresh(14)}
                </button>
              </div>
              <label className="w11-search" style={{ width: 200 }}>
                <input placeholder={`Search ${here}`} value={fd.search} onChange={(e) => ctl.set((x) => (x.fileDialog ? { ...x, fileDialog: { ...x.fileDialog, search: e.target.value } } : x))} />
                {Ico.search(14)}
              </label>
            </div>
            <div className="w11-fd-tools">
              <button
                className="w11-cmd"
                data-sim="saveas.organise"
                onClick={(e) => {
                  const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
                  const p = toDesign(r.left, r.bottom);
                  ctl.openMenu({
                    name: "saveas.organise",
                    x: p.x,
                    y: p.y + 2,
                    dropdown: true,
                    items: [
                      { id: "organise.newFolder", label: "New folder", icon: "folder", disabled: fd.folder === ROOT, run: () => ctl.fdNewFolder() },
                      { id: "organise.rename", label: "Rename", icon: "rename", disabled: !fd.selection, run: () => fd.selection && startRename(fd.selection) },
                      { id: "organise.delete", label: "Delete", icon: "delete", disabled: !fd.selection, run: () => fd.selection && ctl.deleteItems([fd.selection]) },
                      { id: "s1", sep: true },
                      { id: "organise.properties", label: "Properties", icon: "properties", run: () => ctl.info("properties") },
                    ],
                  });
                }}
              >
                Organise {Ico.chevronDown(10)}
              </button>
              <button className="w11-cmd" data-sim="saveas.newFolder" disabled={fd.folder === ROOT} onClick={() => ctl.fdNewFolder()}>
                New folder
              </button>
              <span style={{ flex: 1 }} />
              <button className="w11-cmd" aria-label="Change your view" title="Change your view" onClick={() => ctl.info("options")}>
                {Ico.view()}
                {Ico.chevronDown(10)}
              </button>
              <button className="w11-cmd" aria-label="Get help" title="Get help" onClick={() => ctl.dialog({ title: "Help", icon: "info", body: isSave ? "Choose a folder on the left, type a name in the File name box, then select Save." : "Choose a folder on the left, select a file, then select Open.", buttons: [{ id: "ok", label: "OK", primary: true }] })}>
                {Ico.help()}
              </button>
            </div>
            <div className="w11-fd-body">
              <nav className="w11-navpane">
                {KNOWN_FOLDERS.map((name) => {
                  const id = knownFolderId(fs, name);
                  if (!id) return null;
                  return (
                    <button key={name} className="w11-navitem" data-sim={`saveas.nav.${name}`} data-active={fd.folder === id} onClick={() => ctl.fdNavigate(id)}>
                      <KnownFolderGlyph name={name} size={16} />
                      <span>{name}</span>
                      <span className="w11-pin">{Ico.pin(12)}</span>
                    </button>
                  );
                })}
                <div className="w11-nav-sep" />
                <button className="w11-navitem" data-sim="saveas.nav.This PC" data-active={fd.folder === ROOT} onClick={() => ctl.fdNavigate(ROOT)}>
                  <ThisPcGlyph size={16} />
                  <span>This PC</span>
                </button>
                {(() => {
                  const c = knownFolderId(fs, "Local Disk (C:)");
                  return c ? (
                    <button className="w11-navitem" style={{ paddingLeft: 36 }} data-sim="saveas.nav.Local Disk (C:)" data-active={fd.folder === c} onClick={() => ctl.fdNavigate(c)}>
                      <DriveGlyph size={16} />
                      <span>Local Disk (C:)</span>
                    </button>
                  ) : null;
                })()}
              </nav>
              <div className="w11-content" onPointerDown={() => ctl.fdSelect(null)}>
                <div className="w11-details-head" style={{ gridTemplateColumns: COLS }}>
                  <span className="w11-col">Name</span>
                  <span className="w11-col">Date modified</span>
                  <span className="w11-col">Type</span>
                  <span className="w11-col">Size</span>
                </div>
                <div className="w11-scroll" data-sim="saveas.list">
                  {!visible.length && <div className="w11-empty">{fd.search ? "No items match your search." : "No items match your search."}</div>}
                  {visible.map((n) => (
                    <div
                      key={n.id}
                      className="w11-row"
                      style={{ gridTemplateColumns: COLS }}
                      data-sim={`saveas.item.${n.name}`}
                      data-selected={fd.selection === n.id}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        ctl.fdSelect(n.id);
                      }}
                      onDoubleClick={() => {
                        if (n.kind === "folder") ctl.fdNavigate(n.id);
                        else {
                          ctl.fdSetName(n.name);
                          commit();
                        }
                      }}
                    >
                      <span className="w11-cell w11-cell-name">
                        {fd.folder === ROOT && n.parent === ROOT ? (
                          n.name === "Local Disk (C:)" ? <DriveGlyph size={18} /> : <KnownFolderGlyph name={n.name} size={18} />
                        ) : (
                          <NodeGlyph node={n} size={18} />
                        )}
                        {fd.renaming === n.id ? (
                          <input
                            className="w11-rename"
                            autoFocus
                            value={renameVal}
                            onChange={(e) => setRenameVal(e.target.value)}
                            onFocus={(e) => e.target.select()}
                            onPointerDown={(e) => e.stopPropagation()}
                            onBlur={() => ctl.fdRename(n.id, renameVal)}
                            onKeyDown={(e) => {
                              e.stopPropagation();
                              if (e.key === "Enter") ctl.fdRename(n.id, renameVal);
                              if (e.key === "Escape") ctl.set((x) => (x.fileDialog ? { ...x, fileDialog: { ...x.fileDialog, renaming: null } } : x));
                            }}
                          />
                        ) : (
                          <span>{n.name}</span>
                        )}
                      </span>
                      <span className="w11-cell">{fmtDate(n.modified)}</span>
                      <span className="w11-cell">{typeName(n)}</span>
                      <span className="w11-cell" style={{ textAlign: "right" }}>
                        {formatSize(n)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}

        <div className="w11-fd-foot">
          <label htmlFor="w11-fd-name">File name:</label>
          <input
            id="w11-fd-name"
            ref={nameRef}
            className="w11-field"
            data-sim="saveas.filename"
            spellCheck={false}
            autoComplete="off"
            value={fd.fileName}
            onChange={(e) => ctl.fdSetName(e.target.value)}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === "Enter") {
                e.preventDefault();
                commit();
              }
              if (e.key === "Escape") ctl.fdCancel();
            }}
          />
          <label htmlFor="w11-fd-type">{isSave ? "Save as type:" : "Files of type:"}</label>
          {fd.purpose?.kind === "excelPicture" || fd.purpose?.kind === "excelPdf" || fd.purpose?.kind === "wordPicture" || fd.purpose?.kind === "wordPdf" ? (
            <select id="w11-fd-type" className="w11-field" data-sim="saveas.type" value={fd.type} onChange={() => undefined}>
              <option value={fd.type}>{fd.purpose.kind === "excelPdf" || fd.purpose.kind === "wordPdf" ? "PDF (*.pdf)" : "All Pictures (*.jpg;*.jpeg;*.png;*.gif;*.bmp)"}</option>
            </select>
          ) : fd.purpose?.kind === "wordSave" || fd.purpose?.kind === "wordOpen" ? (
            <select id="w11-fd-type" className="w11-field" data-sim="saveas.type" value={fd.type} onChange={(e) => ctl.fdSetType(e.target.value as FileDialogType)}>
              {fd.purpose.kind === "wordSave" ? (
                <>
                  <option value="docx">Word Document (*.docx)</option>
                  <option value="dotx">Word Template (*.dotx)</option>
                  <option value="pdf">PDF (*.pdf)</option>
                </>
              ) : (
                <>
                  <option value="word">All Word Documents (*.docx;*.dotx;*.doc)</option>
                  <option value="all">All Files (*.*)</option>
                </>
              )}
            </select>
          ) : fd.purpose?.kind === "excelSave" || fd.purpose?.kind === "excelOpen" ? (
            <select id="w11-fd-type" className="w11-field" data-sim="saveas.type" value={fd.type} onChange={(e) => ctl.fdSetType(e.target.value as "xlsx" | "csv" | "excel" | "all")}>
              {fd.purpose.kind === "excelSave" ? (
                <>
                  <option value="xlsx">Excel Workbook (*.xlsx)</option>
                  <option value="csv">CSV UTF-8 (Comma delimited) (*.csv)</option>
                </>
              ) : (
                <>
                  <option value="excel">All Excel Files (*.xl*;*.xlsx;*.csv)</option>
                  <option value="all">All Files (*.*)</option>
                </>
              )}
            </select>
          ) : fd.purpose ? (
            <select id="w11-fd-type" className="w11-field" data-sim="saveas.type" value="all" onChange={() => undefined}>
              <option value="all">{fd.purpose.kind === "saveAttachment" ? attachmentType(fd.fileName) : "All files (*.*)"}</option>
            </select>
          ) : (
            <select id="w11-fd-type" className="w11-field" data-sim="saveas.type" value={fd.type} onChange={(e) => ctl.fdSetType(e.target.value as "txt" | "all")}>
              <option value="txt">Text documents (*.txt)</option>
              <option value="all">All files (*.*)</option>
            </select>
          )}
          <div className="w11-fd-buttons">
            {isSave && (
              <button className="w11-cmd w11-hide-folders" data-sim="saveas.hideFolders" onClick={() => setHide(!hide)}>
                {hide ? Ico.chevronDown(10) : Ico.chevronUp(10)}
                {hide ? "Browse Folders" : "Hide Folders"}
              </button>
            )}
            <span className="w11-enc">
              {!fd.purpose && (
                <>
                  Encoding:
                  <select className="w11-field" style={{ width: 150 }} value={enc} onChange={(e) => setEnc(e.target.value)} aria-label="Encoding">
                    <option>UTF-8</option>
                    <option>UTF-8 with BOM</option>
                    <option>UTF-16 LE</option>
                    <option>UTF-16 BE</option>
                    <option>ANSI</option>
                  </select>
                </>
              )}
              <button className="w11-btn" data-primary="true" data-sim="saveas.save" onClick={commit}>
                {isSave ? "Save" : "Open"}
              </button>
              <button className="w11-btn" data-sim="saveas.cancel" onClick={() => ctl.fdCancel()}>
                Cancel
              </button>
            </span>
          </div>
        </div>
      </div>

      {(fd.confirm || fd.error) && (
        <div
          className="w11-dlg"
          role="dialog"
          aria-label={fd.confirm ? "Confirm Save As" : title}
          data-sim={fd.confirm ? "replace" : "saveas.error"}
          style={{ width: 420, left: (SCREEN_W - 420) / 2 + off.x, top: 250 + off.y, zIndex: 9700 }}
          onPointerDown={(e) => e.stopPropagation()}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === "Escape") fd.confirm ? ctl.fdConfirm(false) : ctl.set((x) => (x.fileDialog ? { ...x, fileDialog: { ...x.fileDialog, error: null } } : x));
          }}
        >
          <div className="w11-titlebar">
            <div className="w11-titlebar-text">{fd.confirm ? "Confirm Save As" : title}</div>
          </div>
          <div className="w11-msg">
            {fd.confirm ? Ico.warning() : Ico.errorIcon()}
            <div>{fd.confirm ? `${fd.confirm.name} already exists.\nDo you want to replace it?` : fd.error}</div>
          </div>
          <div className="w11-msg-foot">
            {fd.confirm ? (
              <>
                <button className="w11-btn" data-primary="true" data-sim="replace.yes" autoFocus onClick={() => ctl.fdConfirm(true)}>
                  Yes
                </button>
                <button className="w11-btn" data-sim="replace.no" onClick={() => ctl.fdConfirm(false)}>
                  No
                </button>
              </>
            ) : (
              <button
                className="w11-btn"
                data-primary="true"
                data-sim="saveas.error.ok"
                autoFocus
                onClick={() => {
                  ctl.set((x) => (x.fileDialog ? { ...x, fileDialog: { ...x.fileDialog, error: null } } : x));
                  setTimeout(() => nameRef.current?.focus(), 0);
                }}
              >
                OK
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );

  function startRename(id: string) {
    const n = getNode(fs, id);
    if (!n) return;
    setRenameVal(n.name);
    ctl.set((x) => (x.fileDialog ? { ...x, fileDialog: { ...x.fileDialog, renaming: id } } : x));
  }
}
