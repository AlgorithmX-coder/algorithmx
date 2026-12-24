/* The one simulated file system shared by every app in the Windows 11
 * simulator. Pure: no React, no DOM, no clock (callers pass `now`).
 * Safe to import from server code and from the Do-it checks.
 *
 * Paths are written the friendly way, with forward slashes and starting at a
 * known folder: "Documents/Timesheets/Timesheet 12-12-2022.txt". The root
 * folders are Desktop, Downloads, Documents, Pictures, Music, Videos and
 * "Local Disk (C:)". Deleted items keep their node but move under the
 * Recycle Bin (id BIN) with `deletedFrom` set. */

export type NodeKind = "folder" | "file";

export interface FsNode {
  id: string;
  name: string;
  kind: NodeKind;
  parent: string | null;
  created: number;
  modified: number;
  /** Text content (files only). Non-text files carry a short placeholder. */
  content?: string;
  /** Size in bytes for non-text files that have no real content. */
  bytes?: number;
  /** Folder the item was deleted from (only while in the Recycle Bin). */
  deletedFrom?: string;
  deletedAt?: number;
  /** System items cannot be renamed, moved or deleted. */
  system?: boolean;
  /* ----- OneDrive and SharePoint (see cloud.ts) ----- */
  /** Who last saved it, as OneDrive and SharePoint show it. */
  by?: string;
  /** OneDrive's state for it on this PC: online-only (a blue cloud), or
   * kept on this device (a green tick). Left out: kept on this device. */
  sync?: "online" | "local" | "always";
  /** When it last went up to OneDrive (the two blue arrows show briefly). */
  syncAt?: number;
  /** Who it is shared with, and its links. */
  share?: Sharing;
  /** Earlier versions, oldest first. The file itself is the newest. */
  versions?: Version[];
}

import type { Sharing, Version } from "./cloud";

export interface SimFs {
  nodes: Record<string, FsNode>;
  nextId: number;
}

export const ROOT = "root";
export const BIN = "bin";
export const KNOWN_FOLDERS = ["Desktop", "Downloads", "Documents", "Pictures", "Music", "Videos"] as const;
export type KnownFolder = (typeof KNOWN_FOLDERS)[number];
export const DRIVE_NAME = "Local Disk (C:)";
/** Jordan's OneDrive, and the synced SharePoint libraries of Northfield's
 * teams, as File Explorer shows them at the top level. */
export const ONEDRIVE_ROOT = "OneDrive - Northfield Supplies";
export const ORG_ROOT = "Northfield Supplies";
export const CLOUD_ROOTS = [ONEDRIVE_ROOT, ORG_ROOT] as const;
const ME_NAME = "Jordan Miles";

/** The top folder an item is under ("Documents", ONEDRIVE_ROOT...). */
export function topOf(fs: SimFs, id: string): string | undefined {
  let cur: FsNode | undefined = fs.nodes[id];
  while (cur && cur.parent && cur.parent !== ROOT) cur = fs.nodes[cur.parent];
  return cur && cur.parent === ROOT ? cur.name : undefined;
}

/** In OneDrive or a synced team library: kept online, with versions. */
export function inCloud(fs: SimFs, id: string): boolean {
  const t = topOf(fs, id);
  return t === ONEDRIVE_ROOT || t === ORG_ROOT;
}

/** The file as it was, kept as a version before it is saved over. */
function versioned(fs: SimFs, old: FsNode, now: number): Partial<FsNode> {
  if (!inCloud(fs, old.id) || old.kind !== "file") return {};
  const v: Version = { no: (old.versions?.length ?? 0) + 1, at: old.modified, by: old.by ?? ME_NAME, ...(old.content !== undefined ? { content: old.content } : {}), ...(typeof old.bytes === "number" ? { bytes: old.bytes } : {}) };
  return { versions: [...(old.versions ?? []), v], by: ME_NAME, syncAt: now, sync: old.sync === "online" ? "local" : old.sync };
}

/* ---------- names and types ---------- */

const INVALID_CHARS = ["/", ":", "*", "?", '"', "<", ">", "|", String.fromCharCode(92)];

export function extOf(name: string): string {
  const i = name.lastIndexOf(".");
  return i > 0 ? name.slice(i + 1).toLowerCase() : "";
}

export function baseOf(name: string): string {
  const i = name.lastIndexOf(".");
  return i > 0 ? name.slice(0, i) : name;
}

const TYPE_NAMES: Record<string, string> = {
  txt: "Text Document",
  docx: "Microsoft Word Document",
  dotx: "Microsoft Word Template",
  xlsx: "Microsoft Excel Worksheet",
  pptx: "Microsoft PowerPoint Presentation",
  pdf: "PDF Document",
  jpg: "JPG File",
  jpeg: "JPEG File",
  png: "PNG File",
  zip: "Compressed (zipped) Folder",
  mp3: "MP3 File",
  mp4: "MP4 File",
  csv: "Microsoft Excel Comma Separated Values File",
};

export function typeName(node: Pick<FsNode, "kind" | "name">): string {
  if (node.kind === "folder") return "File folder";
  const e = extOf(node.name);
  if (!e) return "File";
  return TYPE_NAMES[e] ?? `${e.toUpperCase()} File`;
}

export function isTextFile(node: FsNode): boolean {
  return node.kind === "file" && extOf(node.name) === "txt";
}

/** Bytes the file takes, the way Windows counts a UTF-8 text file. */
export function sizeOf(node: FsNode): number {
  if (node.kind === "folder") return 0;
  if (typeof node.bytes === "number") return node.bytes;
  // A workbook saved by the practice Excel holds JSON: show what a real
  // .xlsx of that size would weigh (zipped XML), not the JSON's length.
  if (node.content?.startsWith('{"app":"practice-excel"')) return Math.round(8_704 + node.content.length * 0.22);
  // Word documents and the PDFs made from them: a .docx or .pdf's weight.
  if (node.content?.startsWith('{"app":"practice-word"')) return Math.round(11_900 + node.content.length * 0.12);
  if (node.content?.startsWith('{"app":"practice-pdf"')) return Math.round(38_400 + node.content.length * 0.3);
  return new TextEncoder().encode(node.content ?? "").length;
}

/** "0 KB", "1 KB", "24 KB", "1.2 MB" as File Explorer shows it. */
export function formatSize(node: FsNode): string {
  if (node.kind === "folder") return "";
  const b = sizeOf(node);
  if (b === 0) return "0 KB";
  const kb = Math.ceil(b / 1024);
  if (kb < 1024 * 10) return `${kb.toLocaleString("en-GB")} KB`;
  return `${(b / (1024 * 1024)).toFixed(1)} MB`;
}

/** Why a name is not allowed, or null when it is fine. Mirrors Windows. */
export function nameError(name: string): string | null {
  const n = name.trim();
  if (!n) return "You must type a file name.";
  const bad = INVALID_CHARS.filter((c) => n.includes(c));
  if (bad.length) return `A file name can't contain any of the following characters: ${INVALID_CHARS.join(" ")}`;
  if (n === "." || n === "..") return "That name is not allowed.";
  return null;
}

/* ---------- lookups ---------- */

export function getNode(fs: SimFs, id: string | null | undefined): FsNode | undefined {
  return id ? fs.nodes[id] : undefined;
}

/** Children of a folder (unsorted). Works for BIN too. */
export function childrenOf(fs: SimFs, folderId: string): FsNode[] {
  return Object.values(fs.nodes).filter((n) => n.parent === folderId);
}

export function isInBin(fs: SimFs, id: string): boolean {
  let cur: FsNode | undefined = fs.nodes[id];
  while (cur) {
    if (cur.parent === BIN) return true;
    cur = cur.parent ? fs.nodes[cur.parent] : undefined;
  }
  return false;
}

/** Ancestors from the top known folder down to the node itself. */
export function chainOf(fs: SimFs, id: string): FsNode[] {
  const out: FsNode[] = [];
  let cur: FsNode | undefined = fs.nodes[id];
  while (cur && cur.id !== ROOT && cur.id !== BIN) {
    out.unshift(cur);
    cur = cur.parent ? fs.nodes[cur.parent] : undefined;
  }
  return out;
}

/** "Documents/Timesheets/Timesheet 12-12-2022.txt". Items in the bin give
 * "Recycle Bin/<name>". */
export function pathOf(fs: SimFs, id: string): string {
  if (id === ROOT) return "";
  if (id === BIN) return "Recycle Bin";
  const node = fs.nodes[id];
  if (!node) return "";
  if (node.parent === BIN) return `Recycle Bin/${node.name}`;
  return chainOf(fs, id).map((n) => n.name).join("/");
}

function splitPath(path: string): string[] {
  return path
    .split(String.fromCharCode(92))
    .join("/")
    .split("/")
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Find a node by friendly path. Exact match by default (case matters, as
 * the course's strict checks need); pass `{ ignoreCase: true }` for the real
 * Windows behaviour when looking a name up. */
export function findByPath(fs: SimFs, path: string, opts: { ignoreCase?: boolean } = {}): FsNode | undefined {
  const parts = splitPath(path);
  if (!parts.length) return undefined;
  const eq = (a: string, b: string) => (opts.ignoreCase ? a.toLowerCase() === b.toLowerCase() : a === b);
  let parent: string = ROOT;
  if (eq(parts[0], "Recycle Bin")) {
    parent = BIN;
    parts.shift();
    if (!parts.length) return undefined;
  }
  let node: FsNode | undefined;
  for (const part of parts) {
    node = childrenOf(fs, parent).find((n) => eq(n.name, part));
    if (!node) return undefined;
    parent = node.id;
  }
  return node;
}

export function folderIdByPath(fs: SimFs, path: string): string | undefined {
  if (path === "Recycle Bin") return BIN;
  const n = findByPath(fs, path);
  return n && n.kind === "folder" ? n.id : undefined;
}

export type SortKey = "name" | "modified" | "type" | "size";

/** Explorer order: folders first, then natural name order. */
export function sortNodes(nodes: FsNode[], key: SortKey = "name", dir: "asc" | "desc" = "asc"): FsNode[] {
  const collator = new Intl.Collator("en-GB", { numeric: true, sensitivity: "base" });
  const val = (a: FsNode, b: FsNode): number => {
    switch (key) {
      case "modified":
        return a.modified - b.modified;
      case "type":
        return collator.compare(typeName(a), typeName(b)) || collator.compare(a.name, b.name);
      case "size":
        return sizeOf(a) - sizeOf(b) || collator.compare(a.name, b.name);
      default:
        return collator.compare(a.name, b.name);
    }
  };
  const sign = dir === "asc" ? 1 : -1;
  return [...nodes].sort((a, b) => {
    if (a.kind !== b.kind) return a.kind === "folder" ? -1 : 1;
    return sign * val(a, b);
  });
}

/** List a folder (by id or friendly path), sorted the Explorer way. */
export function listFolder(fs: SimFs, folder: string, key: SortKey = "name", dir: "asc" | "desc" = "asc"): FsNode[] {
  const id = fs.nodes[folder] ? folder : folderIdByPath(fs, folder);
  if (!id) return [];
  return sortNodes(childrenOf(fs, id), key, dir);
}

export function binItems(fs: SimFs): FsNode[] {
  return sortNodes(childrenOf(fs, BIN));
}

export function isDescendant(fs: SimFs, id: string, ancestor: string): boolean {
  let cur = fs.nodes[id];
  while (cur && cur.parent) {
    if (cur.parent === ancestor) return true;
    cur = fs.nodes[cur.parent];
  }
  return false;
}

/** Every file and folder under a folder, depth first. */
export function descendantsOf(fs: SimFs, folderId: string): FsNode[] {
  const out: FsNode[] = [];
  for (const c of childrenOf(fs, folderId)) {
    out.push(c);
    if (c.kind === "folder") out.push(...descendantsOf(fs, c.id));
  }
  return out;
}

/** Windows search: case does not matter and it looks in subfolders too. */
export function searchFolder(fs: SimFs, folderId: string, query: string): FsNode[] {
  const q = query.trim().toLowerCase();
  if (!q) return childrenOf(fs, folderId);
  return descendantsOf(fs, folderId).filter((n) => n.name.toLowerCase().includes(q));
}

/** Searching from Home or This PC: every file and folder on the computer,
 * but not what is in the Recycle Bin. */
export function searchEverywhere(fs: SimFs, query: string): FsNode[] {
  if (!query.trim()) return [];
  return searchFolder(fs, ROOT, query).filter((n) => n.id !== BIN && !isInBin(fs, n.id));
}

/** The next free name in a folder: "New folder", "New folder (2)" ... */
export function uniqueName(fs: SimFs, parent: string, wanted: string, style: "number" | "copy" = "number"): string {
  const taken = new Set(childrenOf(fs, parent).map((n) => n.name.toLowerCase()));
  if (!taken.has(wanted.toLowerCase())) return wanted;
  const ext = extOf(wanted);
  const base = baseOf(wanted);
  const dot = ext ? `.${ext}` : "";
  if (style === "copy") {
    let cand = `${base} - Copy${dot}`;
    let i = 2;
    while (taken.has(cand.toLowerCase())) cand = `${base} - Copy (${i++})${dot}`;
    return cand;
  }
  let i = 2;
  let cand = `${base} (${i})${dot}`;
  while (taken.has(cand.toLowerCase())) cand = `${base} (${++i})${dot}`;
  return cand;
}

export function nameTaken(fs: SimFs, parent: string, name: string, exceptId?: string): FsNode | undefined {
  // Windows names are case-insensitive: "notes.txt" and "Notes.txt" clash.
  return childrenOf(fs, parent).find((n) => n.id !== exceptId && n.name.toLowerCase() === name.trim().toLowerCase());
}

/* ---------- the reducer ---------- */

export type ClashChoice = "replace" | "skip" | "keepBoth";

export type FsAction =
  | { type: "createFolder"; parent: string; name?: string; now: number }
  | { type: "createFile"; parent: string; name: string; content?: string; now: number }
  /** Notepad save. With replace=false a clash is an error the caller turns
   * into the "Confirm Save As" prompt. */
  | { type: "writeFile"; parent: string; name: string; content: string; replace?: boolean; now: number; /** A file with no text (a PDF from an email): its size. */ bytes?: number }
  /** Overwrite an existing file's text (Notepad Ctrl+S on a saved file). */
  | { type: "updateFile"; id: string; content: string; now: number }
  | { type: "rename"; id: string; name: string; now: number }
  | { type: "move"; ids: string[]; to: string; onClash?: ClashChoice; now: number }
  | { type: "copy"; ids: string[]; to: string; onClash?: ClashChoice; now: number }
  | { type: "delete"; ids: string[]; now: number }
  | { type: "restore"; ids: string[]; now: number }
  | { type: "deleteForever"; ids: string[] }
  | { type: "emptyBin" };

export interface FsResult {
  fs: SimFs;
  ok: boolean;
  error?: string;
  /** Ids created or touched, in order. */
  ids: string[];
  /** For move/copy: names that clashed and were not resolved (onClash absent). */
  clashes?: string[];
}

function fail(fs: SimFs, error: string, clashes?: string[]): FsResult {
  return { fs, ok: false, error, ids: [], clashes };
}

function withNode(fs: SimFs, node: FsNode): SimFs {
  return { ...fs, nodes: { ...fs.nodes, [node.id]: node } };
}

function newId(fs: SimFs): [string, SimFs] {
  return [`n${fs.nextId}`, { ...fs, nextId: fs.nextId + 1 }];
}

function isFolderTarget(fs: SimFs, id: string): boolean {
  if (id === ROOT || id === BIN) return false;
  const n = fs.nodes[id];
  return !!n && n.kind === "folder" && !isInBin(fs, id);
}

function cloneTree(fs: SimFs, srcId: string, parent: string, name: string, now: number): [SimFs, string] {
  const src = fs.nodes[srcId];
  let [id, next] = newId(fs);
  const copy: FsNode = { ...src, id, parent, name, created: now, system: false };
  delete copy.deletedFrom;
  delete copy.deletedAt;
  // A copy is a new file: nobody it was shared with can open it, and it
  // starts its own version history.
  delete copy.share;
  delete copy.versions;
  if (inCloud(fs, parent)) Object.assign(copy, { by: ME_NAME, syncAt: now, sync: "local" });
  else {
    delete copy.syncAt;
    delete copy.sync;
    delete copy.by;
  }
  next = withNode(next, copy);
  if (src.kind === "folder") {
    for (const c of childrenOf(fs, srcId)) {
      [next] = cloneTree(next, c.id, id, c.name, now);
    }
  }
  return [next, id];
}

function removeTree(fs: SimFs, id: string): SimFs {
  const nodes = { ...fs.nodes };
  const drop = (x: string) => {
    for (const c of Object.values(nodes).filter((n) => n.parent === x)) drop(c.id);
    delete nodes[x];
  };
  drop(id);
  return { ...fs, nodes };
}

/** Apply one action. Never throws; a refused action returns ok:false with the
 * message Windows would show and the file system unchanged. */
export function applyFs(fs: SimFs, action: FsAction): FsResult {
  switch (action.type) {
    case "createFolder": {
      if (!isFolderTarget(fs, action.parent)) return fail(fs, "You can't make a folder here.");
      const wanted = action.name?.trim() || "New folder";
      const err = nameError(wanted);
      if (err) return fail(fs, err);
      const name = uniqueName(fs, action.parent, wanted);
      const [id, next] = newId(fs);
      const node: FsNode = { id, name, kind: "folder", parent: action.parent, created: action.now, modified: action.now };
      return { fs: touch(withNode(next, node), action.parent, action.now), ok: true, ids: [id] };
    }
    case "createFile": {
      if (!isFolderTarget(fs, action.parent)) return fail(fs, "You can't make a file here.");
      const err = nameError(action.name);
      if (err) return fail(fs, err);
      const name = uniqueName(fs, action.parent, action.name.trim());
      const [id, next] = newId(fs);
      const node: FsNode = { id, name, kind: "file", parent: action.parent, created: action.now, modified: action.now, content: action.content ?? "" };
      return { fs: touch(withNode(next, node), action.parent, action.now), ok: true, ids: [id] };
    }
    case "writeFile": {
      if (!isFolderTarget(fs, action.parent)) return fail(fs, "You can't save in this location. Choose another folder.");
      const name = action.name.trim();
      const err = nameError(name);
      if (err) return fail(fs, err);
      const clash = nameTaken(fs, action.parent, name);
      if (clash) {
        if (clash.kind === "folder") return fail(fs, `There is already a folder called ${clash.name} here.`);
        if (clash.system) return fail(fs, "You'll need permission to change this file.");
        if (!action.replace) return fail(fs, `${clash.name} already exists.`, [clash.name]);
        const node: FsNode = { ...clash, content: action.content, modified: action.now, ...versioned(fs, clash, action.now) };
        delete node.bytes;
        if (typeof action.bytes === "number") {
          delete node.content;
          node.bytes = action.bytes;
        }
        return { fs: touch(withNode(fs, node), action.parent, action.now), ok: true, ids: [clash.id] };
      }
      const [id, next] = newId(fs);
      const node: FsNode =
        typeof action.bytes === "number"
          ? { id, name, kind: "file", parent: action.parent, created: action.now, modified: action.now, bytes: action.bytes }
          : { id, name, kind: "file", parent: action.parent, created: action.now, modified: action.now, content: action.content };
      if (inCloud(next, action.parent)) Object.assign(node, { by: ME_NAME, syncAt: action.now });
      return { fs: touch(withNode(next, node), action.parent, action.now), ok: true, ids: [id] };
    }
    case "updateFile": {
      const n = fs.nodes[action.id];
      if (!n || n.kind !== "file" || isInBin(fs, n.id)) return fail(fs, "That file can't be found. It may have been moved or deleted.");
      const node: FsNode = { ...n, content: action.content, modified: action.now, ...versioned(fs, n, action.now) };
      delete node.bytes;
      return { fs: withNode(fs, node), ok: true, ids: [n.id] };
    }
    case "rename": {
      const n = fs.nodes[action.id];
      if (!n) return fail(fs, "That item can't be found.");
      if (n.system) return fail(fs, "You'll need to provide administrator permission to rename this folder.");
      const name = action.name.trim();
      const err = nameError(name);
      if (err) return fail(fs, err);
      if (name === n.name) return { fs, ok: true, ids: [n.id] };
      if (n.parent && nameTaken(fs, n.parent, name, n.id)) {
        return fail(fs, `There is already a ${n.kind === "folder" ? "folder" : "file"} with the same name in this location.`);
      }
      return { fs: withNode(fs, { ...n, name }), ok: true, ids: [n.id] };
    }
    case "move":
    case "copy": {
      if (!isFolderTarget(fs, action.to)) return fail(fs, "You can't put items here.");
      let next = fs;
      const ids: string[] = [];
      const clashes: string[] = [];
      for (const srcId of action.ids) {
        const src = next.nodes[srcId];
        if (!src) continue;
        if (src.system) return fail(fs, "You'll need to provide administrator permission to move this folder.");
        if (srcId === action.to || isDescendant(next, action.to, srcId)) {
          return fail(fs, "The destination folder is a subfolder of the source folder.");
        }
        const sameFolder = src.parent === action.to;
        if (action.type === "move" && sameFolder) {
          ids.push(srcId);
          continue;
        }
        if (action.type === "copy" && sameFolder) {
          const [n2, id] = cloneTree(next, srcId, action.to, uniqueName(next, action.to, src.name, "copy"), action.now);
          next = n2;
          ids.push(id);
          continue;
        }
        const clash = nameTaken(next, action.to, src.name);
        let name = src.name;
        if (clash) {
          if (!action.onClash) {
            clashes.push(src.name);
            continue;
          }
          if (action.onClash === "skip") continue;
          if (action.onClash === "replace") {
            if (clash.kind !== src.kind) return fail(fs, `There is already a ${clash.kind} called ${clash.name} here.`);
            next = removeTree(next, clash.id);
          } else {
            name = uniqueName(next, action.to, src.name);
          }
        }
        if (action.type === "move") {
          const moved: FsNode = { ...next.nodes[srcId], parent: action.to, name };
          const from = topOf(next, srcId);
          const to = topOf(next, action.to);
          if (from !== to) {
            // To another place: OneDrive and each library keep their own
            // sharing, and a file brought down to this PC keeps none.
            delete moved.share;
            if (to === ONEDRIVE_ROOT || to === ORG_ROOT) Object.assign(moved, { syncAt: action.now, sync: "local" });
            else {
              delete moved.syncAt;
              delete moved.sync;
              delete moved.versions;
            }
          }
          next = withNode(next, moved);
          ids.push(srcId);
        } else {
          const [n2, id] = cloneTree(next, srcId, action.to, name, action.now);
          next = n2;
          ids.push(id);
        }
      }
      if (clashes.length) return fail(fs, "The destination already has files with these names.", clashes);
      return { fs: touch(next, action.to, action.now), ok: true, ids };
    }
    case "delete": {
      let next = fs;
      const ids: string[] = [];
      for (const id of action.ids) {
        const n = next.nodes[id];
        if (!n || n.parent === BIN) continue;
        if (n.system) return fail(fs, "You'll need to provide administrator permission to delete this folder.");
        next = withNode(next, { ...n, parent: BIN, deletedFrom: n.parent ?? ROOT, deletedAt: action.now });
        ids.push(id);
      }
      return { fs: next, ok: true, ids };
    }
    case "restore": {
      let next = fs;
      const ids: string[] = [];
      for (const id of action.ids) {
        const n = next.nodes[id];
        if (!n || n.parent !== BIN) continue;
        const to = n.deletedFrom && next.nodes[n.deletedFrom] && !isInBin(next, n.deletedFrom) ? n.deletedFrom : null;
        const dest = to ?? folderIdByPath(next, "Documents") ?? ROOT;
        const name = nameTaken(next, dest, n.name) ? uniqueName(next, dest, n.name) : n.name;
        const node: FsNode = { ...n, parent: dest, name };
        delete node.deletedFrom;
        delete node.deletedAt;
        next = withNode(next, node);
        ids.push(id);
      }
      return { fs: next, ok: true, ids };
    }
    case "deleteForever": {
      let next = fs;
      for (const id of action.ids) {
        if (next.nodes[id] && !next.nodes[id].system) next = removeTree(next, id);
      }
      return { fs: next, ok: true, ids: action.ids };
    }
    case "emptyBin": {
      let next = fs;
      for (const n of childrenOf(fs, BIN)) next = removeTree(next, n.id);
      return { fs: next, ok: true, ids: [] };
    }
  }
}

function touch(fs: SimFs, folderId: string, now: number): SimFs {
  const f = fs.nodes[folderId];
  if (!f || f.id === ROOT || f.id === BIN) return fs;
  return withNode(fs, { ...f, modified: now });
}

/** Reducer form for useReducer: refused actions leave state unchanged. */
export function fsReducer(fs: SimFs, action: FsAction): SimFs {
  return applyFs(fs, action).fs;
}

/* ---------- building a file system ---------- */

export interface SeedEntry {
  name: string;
  /** Children for a folder. */
  items?: SeedEntry[];
  content?: string;
  bytes?: number;
  /** "2026-11-30 09:14" local time. */
  modified?: string;
  system?: boolean;
}

function parseWhen(s: string | undefined, fallback: number): number {
  if (!s) return fallback;
  const m = /^(\d{4})-(\d{2})-(\d{2})(?: (\d{2}):(\d{2}))?$/.exec(s);
  if (!m) return fallback;
  return new Date(+m[1], +m[2] - 1, +m[3], +(m[4] ?? 9), +(m[5] ?? 0)).getTime();
}

/** Build a SimFs from a nested description. Folders are entries with
 * `items`; everything else is a file. */
export function buildFs(top: SeedEntry[], baseTime = new Date(2026, 10, 20, 9, 0).getTime()): SimFs {
  let fs: SimFs = {
    nodes: {
      [ROOT]: { id: ROOT, name: "This PC", kind: "folder", parent: null, created: baseTime, modified: baseTime, system: true },
      [BIN]: { id: BIN, name: "Recycle Bin", kind: "folder", parent: null, created: baseTime, modified: baseTime, system: true },
    },
    nextId: 1,
  };
  const add = (entry: SeedEntry, parent: string, system: boolean) => {
    let id: string;
    [id, fs] = newId(fs);
    const when = parseWhen(entry.modified, baseTime);
    const isFolder = Array.isArray(entry.items);
    const node: FsNode = {
      id,
      name: entry.name,
      kind: isFolder ? "folder" : "file",
      parent,
      created: when,
      modified: when,
    };
    if (!isFolder) {
      if (entry.content !== undefined) node.content = entry.content;
      // A spreadsheet can carry both: its workbook, and the size it shows.
      if (entry.content === undefined || typeof entry.bytes === "number") node.bytes = entry.bytes ?? 0;
    }
    if (system || entry.system) node.system = true;
    fs = withNode(fs, node);
    for (const c of entry.items ?? []) add(c, id, false);
  };
  for (const t of top) add(t, ROOT, true);
  return fs;
}

/** The ids of the known folders, by name. */
export function knownFolderId(fs: SimFs, name: KnownFolder | typeof DRIVE_NAME): string | undefined {
  return childrenOf(fs, ROOT).find((n) => n.name === name)?.id;
}
