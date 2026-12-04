/* Microsoft Edge, small: tabs, an address bar, Back and Refresh, the PDF
 * viewer for files on this PC, and Northfield's internal HR site with a
 * real file upload. New internal pages go in PAGES. No React here. */

import { extOf, findByPath, getNode, isInBin, knownFolderId, pathOf } from "../fs";
import type { WmAction } from "../wm";
import type { EventInput, SimState } from "../types";
import type { EdgeState, EdgeTab } from "./state";

type Get = () => SimState;
type SetS = (fn: (s: SimState) => SimState) => void;
type Emit = (e: EventInput) => void;

export interface EdgeBase {
  get: Get;
  set: SetS;
  emit: Emit;
  now: () => number;
  wm: (a: WmAction) => void;
  focusWin: (id: string) => void;
  closeWin: (id: string, force?: boolean) => void;
  closeTransient: () => void;
}

export const HR_HOST = "hr.northfieldsupplies.example";
export const HR_HOME = `https://${HR_HOST}/`;
export const HR_HOLIDAY = `https://${HR_HOST}/holiday`;
export const NEW_TAB = "edge://newtab";
const FILE_PREFIX = "file:///C:/Users/Jordan/";

/** What a known address shows. Add a page here to extend the practice web. */
export const PAGES: Record<string, { title: string; kind: "hrHome" | "hrHoliday" | "newtab" }> = {
  [NEW_TAB]: { title: "New tab", kind: "newtab" },
  [HR_HOME]: { title: "Northfield HR", kind: "hrHome" },
  [HR_HOLIDAY]: { title: "Holiday request upload - Northfield HR", kind: "hrHoliday" },
};

/** Favourites bar links. */
export const FAVOURITES = [
  { label: "Northfield HR", url: HR_HOME },
  { label: "Holiday upload", url: HR_HOLIDAY },
];

export const fileUrl = (path: string) => FILE_PREFIX + path.split("/").map(encodeURIComponent).join("/");
export function pathFromUrl(url: string): string | null {
  if (!url.startsWith(FILE_PREFIX)) return null;
  return url
    .slice(FILE_PREFIX.length)
    .split("/")
    .map((p) => decodeURIComponent(p))
    .join("/");
}

/** Tidy what was typed into the address bar into an address. */
export function normaliseUrl(text: string): string {
  const t = text.trim();
  if (!t) return NEW_TAB;
  if (/^(https?|edge|file):/i.test(t)) return t.replace(/^http:/i, "https:").replace(/^(https:\/\/[^/]+)$/i, "$1/");
  if (/^[\w.-]+\.[a-z]{2,}(\/.*)?$/i.test(t)) return `https://${t}`.replace(/^(https:\/\/[^/]+)$/i, "$1/");
  return `https://www.bing.com/search?q=${encodeURIComponent(t)}`;
}

let seq = 0;
const emptyUpload = (): EdgeTab["upload"] => ({ path: null, name: null, note: "", sent: null, error: null });
const newTab = (url: string): EdgeTab => ({ id: `et${++seq}`, history: [url], index: 0, typing: null, upload: emptyUpload() });

export function pageTitle(url: string, get?: Get): string {
  if (PAGES[url]) return PAGES[url].title;
  const p = pathFromUrl(url);
  if (p) return p.split("/").pop() ?? p;
  if (url.startsWith("https://www.bing.com/search")) return `${decodeURIComponent(url.split("q=")[1] ?? "")} - Search`;
  void get;
  return url.replace(/^https?:\/\//, "");
}

export type EdgeController = ReturnType<typeof createEdgeController>;

export function createEdgeController(b: EdgeBase) {
  const { get, set, emit } = b;
  const edOf = (id: string) => {
    const a = get().apps[id];
    return a?.kind === "edge" ? a : undefined;
  };
  const patch = (id: string, fn: (e: EdgeState) => EdgeState) =>
    set((s) => {
      const a = s.apps[id];
      return a?.kind === "edge" ? { ...s, apps: { ...s.apps, [id]: fn(a) } } : s;
    });
  const patchTab = (id: string, fn: (t: EdgeTab) => EdgeTab) => patch(id, (e) => ({ ...e, tabs: e.tabs.map((t, i) => (i === e.active ? fn(t) : t)) }));
  const tabOf = (e: EdgeState) => e.tabs[e.active];
  const urlOf = (t: EdgeTab) => t.history[t.index];
  const titleFor = (e: EdgeState) => `${pageTitle(urlOf(tabOf(e)))} - Microsoft Edge`;
  const retitle = (id: string) => {
    const e = edOf(id);
    if (e) b.wm({ type: "setTitle", id, title: titleFor(e) });
  };
  const opened = (id: string) => {
    const e = edOf(id);
    if (!e) return;
    const url = urlOf(tabOf(e));
    const path = pathFromUrl(url);
    emit({ type: "pageOpened", windowId: id, url, title: pageTitle(url), ...(path ? { path } : {}) });
    retitle(id);
  };

  function newWindow(url: string): string {
    b.closeTransient();
    const id = `edge-${get().wm.opened + 1}`;
    const st: EdgeState = { kind: "edge", tabs: [newTab(url)], active: 0, zoom: 100 };
    set((s) => ({ ...s, apps: { ...s.apps, [id]: st }, anim: { ...s.anim, [id]: "open" } }));
    b.wm({ type: "open", id, app: "edge", title: titleFor(st), bounds: { x: 70, y: 14, w: 1120, h: 630 } });
    emit({ type: "opened", app: "edge", windowId: id });
    opened(id);
    return id;
  }

  /** Edge from the taskbar: the window that is open, or a new tab page. */
  function open(url?: string): string {
    const existing = get().wm.wins.filter((w) => w.app === "edge").sort((p, q) => q.z - p.z)[0];
    if (existing) {
      b.focusWin(existing.id);
      if (url) addTab(existing.id, url);
      return existing.id;
    }
    return newWindow(url ?? NEW_TAB);
  }
  /** A file from this PC (a PDF): a new tab in Edge. */
  function openFile(nodeId: string): string | undefined {
    const fs = get().fs;
    const n = getNode(fs, nodeId);
    if (!n || n.kind !== "file") return undefined;
    return open(fileUrl(pathOf(fs, n.id)));
  }
  function addTab(id: string, url = NEW_TAB) {
    patch(id, (e) => ({ ...e, tabs: [...e.tabs, newTab(url)], active: e.tabs.length }));
    opened(id);
  }
  function switchTab(id: string, i: number) {
    patch(id, (e) => ({ ...e, active: Math.max(0, Math.min(e.tabs.length - 1, i)) }));
    retitle(id);
  }
  function closeTab(id: string, i: number) {
    const e = edOf(id);
    if (!e) return;
    if (e.tabs.length === 1) return b.closeWin(id, true);
    patch(id, (x) => {
      const tabs = x.tabs.filter((_, k) => k !== i);
      return { ...x, tabs, active: Math.min(tabs.length - 1, x.active > i ? x.active - 1 : x.active) };
    });
    retitle(id);
  }
  function navigate(id: string, url: string) {
    const target = normaliseUrl(url);
    patchTab(id, (t) => ({ ...t, history: [...t.history.slice(0, t.index + 1), target], index: t.index + 1, typing: null, upload: emptyUpload() }));
    opened(id);
  }
  function go(id: string, d: -1 | 1) {
    const e = edOf(id);
    if (!e) return;
    const t = tabOf(e);
    const i = t.index + d;
    if (i < 0 || i >= t.history.length) return;
    patchTab(id, (x) => ({ ...x, index: i, typing: null, upload: emptyUpload() }));
    opened(id);
  }
  function refresh(id: string) {
    patchTab(id, (t) => ({ ...t, typing: null }));
    opened(id);
  }
  function setTyping(id: string, text: string | null) {
    patchTab(id, (t) => ({ ...t, typing: text }));
  }

  /* ----- the HR upload page ----- */

  function setNote(id: string, note: string) {
    patchTab(id, (t) => ({ ...t, upload: { ...t.upload, note } }));
  }
  /** "Choose file": the Windows Open box, as a browser opens it. */
  function chooseFile(id: string) {
    const e = edOf(id);
    if (!e) return;
    const fs = get().fs;
    const folder = knownFolderId(fs, "Documents") ?? "root";
    b.closeTransient();
    set((s) => ({ ...s, fileDialog: { mode: "open", purpose: { kind: "edgeUpload", winId: id, tabId: tabOf(e).id }, ownerId: id, tabId: tabOf(e).id, folder, history: [folder], index: 0, fileName: "", type: "all", selection: null, confirm: null, error: null, renaming: null, search: "" } }));
  }
  /** The file picked for upload. */
  function fileChosen(id: string, tabId: string, nodeId: string) {
    const fs = get().fs;
    const n = getNode(fs, nodeId);
    const e = edOf(id);
    if (!n || !e) return;
    const path = pathOf(fs, n.id);
    patch(id, (x) => ({ ...x, tabs: x.tabs.map((t) => (t.id === tabId ? { ...t, upload: { ...t.upload, path, name: n.name, error: null } } : t)) }));
  }
  function removeFile(id: string) {
    patchTab(id, (t) => ({ ...t, upload: { ...t.upload, path: null, name: null } }));
  }
  /** Submit: HR's site takes the file and gives a reference. */
  function submit(id: string) {
    const e = edOf(id);
    if (!e) return;
    const t = tabOf(e);
    const u = t.upload;
    if (!u.path || !u.name) return patchTab(id, (x) => ({ ...x, upload: { ...x.upload, error: "Choose your completed form before you submit." } }));
    const fs = get().fs;
    const n = findByPath(fs, u.path);
    if (!n || isInBin(fs, n.id)) return patchTab(id, (x) => ({ ...x, upload: { ...x.upload, error: `${u.name} could not be read. Choose the file again.` } }));
    const ref = `HR-${String(4100 + (get().wm.opened % 90) * 7).padStart(4, "0")}`;
    patchTab(id, (x) => ({ ...x, upload: { ...x.upload, sent: { ref, name: u.name!, path: u.path! }, error: null } }));
    emit({ type: "fileUploaded", windowId: id, name: u.name, path: u.path, page: urlOf(t) });
    emit({ type: "formSubmitted", windowId: id, page: urlOf(t), files: [{ name: u.name, path: u.path }], fields: { note: u.note, type: extOf(u.name) }, ref });
  }
  function another(id: string) {
    patchTab(id, (t) => ({ ...t, upload: emptyUpload() }));
  }

  /* ----- surviving a reload ----- */

  function snapshot() {
    return get()
      .wm.wins.filter((w) => w.app === "edge")
      .map((w) => {
        const e = edOf(w.id)!;
        return { urls: e.tabs.map((t) => urlOf(t)), active: e.active, bounds: w.bounds, maximised: w.maximised };
      });
  }
  function restoreWindows(list: { urls: string[]; active: number; bounds?: { x: number; y: number; w: number; h: number }; maximised?: boolean }[]) {
    for (const k of list) {
      if (!k.urls?.length) continue;
      const id = newWindow(k.urls[0]);
      for (const u of k.urls.slice(1)) addTab(id, u);
      switchTab(id, k.active ?? 0);
      if (k.bounds) b.wm({ type: "resize", id, bounds: k.bounds });
      if (k.maximised) b.wm({ type: "maximise", id });
    }
  }

  return { edOf, patch, open, openFile, addTab, switchTab, closeTab, navigate, go, refresh, setTyping, setNote, chooseFile, fileChosen, removeFile, submit, another, snapshot, restoreWindows, urlOf, tabOf };
}
