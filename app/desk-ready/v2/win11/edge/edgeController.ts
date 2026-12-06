/* Microsoft Edge, small: tabs, an address bar, Back and Refresh, the PDF
 * viewer for files on this PC, and Northfield's internal HR site with a
 * real file upload. New internal pages go in PAGES. No React here. */

import { applyFs, extOf, findByPath, getNode, isInBin, knownFolderId, pathOf } from "../fs";
import { LIB_URL, OD_URL, ONEDRIVE_ROOT, SITE_NAME, pathForUrl } from "../cloud";
import type { WmAction } from "../wm";
import type { EventInput, SimState } from "../types";
import type { EdgeState, EdgeTab } from "./state";
import { HW_HOME, courierTitle, isCourierUrl } from "./courier/courierData";
import { BANK_HOLIDAYS, isWorkingDay, longDay, shiftMonth, workingDays, ymd } from "../web/leave";
import { createCourierController } from "./courier/courierController";
import { createSecureController } from "./secure/secureController";
import { createJobsController } from "./jobs/jobsController";
import { FR_TESTS, RW_HOME, agencyTitle, isAgencyUrl, isJobsUrl, jobsTitle } from "./jobs/jobsData";
import { isHrSignIn, isLookalike, secureTitle } from "./secure/secureData";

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
  /** Open a file on this PC in its app (a download from a website). */
  openItem?: (nodeId: string) => void;
}

export const HR_HOST = "hr.northfieldsupplies.example";
export const HR_HOME = `https://${HR_HOST}/`;
export const HR_HOLIDAY = `https://${HR_HOST}/holiday`;
export const HR_BOOK = `https://${HR_HOST}/time-off`;
export const NEW_TAB = "edge://newtab";
const FILE_PREFIX = "file:///C:/Users/Jordan/";

/** What a known address shows. Add a page here to extend the practice web. */
export const PAGES: Record<string, { title: string; kind: "hrHome" | "hrHoliday" | "hrBook" | "newtab" }> = {
  [HR_BOOK]: { title: "Book time off - Northfield HR", kind: "hrBook" },
  [NEW_TAB]: { title: "New tab", kind: "newtab" },
  [HR_HOME]: { title: "Northfield HR", kind: "hrHome" },
  [HR_HOLIDAY]: { title: "Holiday request upload - Northfield HR", kind: "hrHoliday" },
};

/** Favourites bar links. */
export const FAVOURITES = [
  { label: "Northfield HR", url: HR_HOME },
  { label: "Holiday upload", url: HR_HOLIDAY },
  { label: "OneDrive", url: OD_URL },
  { label: SITE_NAME, url: LIB_URL },
  { label: "Hopwell Couriers", url: HW_HOME },
  { label: "Roleways", url: RW_HOME },
  { label: "Fernley tests", url: FR_TESTS },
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
  if (isCourierUrl(url)) return courierTitle(url);
  if (isJobsUrl(url)) return jobsTitle(url);
  if (isAgencyUrl(url)) return agencyTitle(url);
  if (isHrSignIn(url) || isLookalike(url)) return secureTitle(url);
  const cloud = pathForUrl(url);
  if (cloud) {
    const parts = cloud.split("/");
    if (parts[0] === ONEDRIVE_ROOT) return parts.length > 1 ? `${parts[parts.length - 1]} - OneDrive` : "My files - OneDrive";
    return parts.length > 2 ? `${parts[parts.length - 1]} - ${SITE_NAME} - All Documents` : `${SITE_NAME} - Documents - All Documents`;
  }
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
  /** Carrying on part-way through a run: a site already open in a tab is
   * left exactly as the learner left it (windows, order and tabs); only a
   * site not open yet gets a tab. */
  function keep(url: string): string {
    const site = (u: string) => u.match(/^https?:\/\/[^/]+/)?.[0] ?? u;
    const there = get().wm.wins.find((w) => w.app === "edge" && edOf(w.id)?.tabs.some((t) => site(urlOf(t)) === site(url)));
    return there ? there.id : open(url);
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
    if (e.tabs[i]) emit({ type: "tabClosed", windowId: id, url: urlOf(e.tabs[i]) });
    if (e.tabs.length === 1) return b.closeWin(id, true);
    patch(id, (x) => {
      const tabs = x.tabs.filter((_, k) => k !== i);
      return { ...x, tabs, active: Math.min(tabs.length - 1, x.active > i ? x.active - 1 : x.active) };
    });
    retitle(id);
  }
  /** A copy of a tab, to the right of it. */
  function duplicateTab(id: string, i: number) {
    const e = edOf(id);
    const t = e?.tabs[i];
    if (!t) return;
    patch(id, (x) => ({ ...x, tabs: [...x.tabs.slice(0, i + 1), newTab(urlOf(t)), ...x.tabs.slice(i + 1)], active: i + 1 }));
    opened(id);
  }
  /** Right-click a tab > Move tab to new window: the tab leaves this window
   *  and opens in a window of its own, a little down and to the right. */
  function moveTabToNewWindow(id: string, i: number): string | undefined {
    const e = edOf(id);
    const t = e?.tabs[i];
    if (!e || !t || e.tabs.length < 2) return undefined;
    const from = get().wm.wins.find((w) => w.id === id);
    patch(id, (x) => {
      const tabs = x.tabs.filter((_, k) => k !== i);
      return { ...x, tabs, active: Math.min(tabs.length - 1, x.active > i ? x.active - 1 : x.active === i ? Math.max(0, i - 1) : x.active) };
    });
    retitle(id);
    const nid = newWindow(urlOf(t));
    patch(nid, (x) => ({ ...x, tabs: [{ ...t }] }));
    retitle(nid);
    if (from && !from.maximised) b.wm({ type: "move", id: nid, x: from.bounds.x + 60, y: from.bounds.y + 40 });
    const url = urlOf(t);
    const path = pathFromUrl(url);
    emit({ type: "tabMovedToWindow", windowId: nid, from: id, url, ...(path ? { path } : {}) });
    return nid;
  }
  function navigate(id: string, url: string) {
    const target = normaliseUrl(url);
    patchTab(id, (t) => ({ ...t, history: [...t.history.slice(0, t.index + 1), target], index: t.index + 1, typing: null, upload: emptyUpload(), web: undefined, leave: undefined }));
    opened(id);
  }
  function go(id: string, d: -1 | 1) {
    const e = edOf(id);
    if (!e) return;
    const t = tabOf(e);
    const i = t.index + d;
    if (i < 0 || i >= t.history.length) return;
    patchTab(id, (x) => ({ ...x, index: i, typing: null, upload: emptyUpload(), web: undefined, leave: undefined }));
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

  /* ----- the HR site: Book time off ----- */

  type LeaveTab = NonNullable<EdgeTab["leave"]>;
  const leaveOf = (t: EdgeTab): LeaveTab => t.leave ?? { month: ymd(new Date(b.now())).slice(0, 7), from: null, to: null, note: "", error: null, confirm: null, sent: null };
  const patchLeave = (id: string, fn: (l: LeaveTab) => LeaveTab) => patchTab(id, (t) => ({ ...t, leave: fn(leaveOf(t)) }));
  const leaveNow = (id: string) => {
    const e = edOf(id);
    return e ? leaveOf(tabOf(e)) : undefined;
  };
  /** The < and > beside the month. */
  const leaveMonth = (id: string, n: number) => patchLeave(id, (l) => ({ ...l, month: shiftMonth(l.month, n) }));
  /** Click a day on the calendar: the first click is the first day off, the
   *  next one (on or after it) the last day. */
  function leavePick(id: string, day: string) {
    if (!isWorkingDay(day)) return patchLeave(id, (l) => ({ ...l, error: BANK_HOLIDAYS[day] ? `${longDay(day)} is a bank holiday: you have it off anyway.` : "That's a weekend. Choose a working day." }));
    if (day < ymd(new Date(b.now()))) return patchLeave(id, (l) => ({ ...l, error: "That day has gone. Choose a day from today on." }));
    patchLeave(id, (l) => {
      if (!l.from || l.to || day < l.from) return { ...l, from: day, to: null, error: null, sent: null };
      return { ...l, to: day, error: null };
    });
  }
  const leaveClear = (id: string) => patchLeave(id, (l) => ({ ...l, from: null, to: null, error: null }));
  const leaveNote = (id: string, note: string) => patchLeave(id, (l) => ({ ...l, note }));
  /** Send request: it goes to your manager as Pending. The page warns about
   *  a clash or too few days left, but lets it go, as real HR sites do. */
  function leaveSubmit(id: string) {
    const l = leaveNow(id);
    if (!l) return;
    if (!l.from) {
      const message = "Choose your first day off on the calendar.";
      patchLeave(id, (x) => ({ ...x, error: message }));
      return emit({ type: "leaveFormError", message });
    }
    const to = l.to ?? l.from;
    const days = workingDays(l.from, to).length;
    const web = get().web;
    const reqId = `HOL-${4300 + web.leave.length * 7 + 11}`;
    const request = { id: reqId, from: l.from, to, days, note: l.note.trim(), status: "pending" as const, sentAt: b.now() };
    set((s) => ({ ...s, web: { ...s.web, leave: [...s.web.leave, request] } }));
    patchLeave(id, (x) => ({ ...x, from: null, to: null, note: "", error: null, sent: reqId }));
    emit({ type: "leaveRequested", request });
  }
  const leaveAskCancel = (id: string, reqId: string | null) => patchLeave(id, (l) => ({ ...l, confirm: reqId }));
  function leaveCancel(id: string, reqId: string) {
    const r = get().web.leave.find((x) => x.id === reqId);
    if (!r || r.status === "cancelled") return;
    set((s) => ({ ...s, web: { ...s.web, leave: s.web.leave.map((x) => (x.id === reqId ? { ...x, status: "cancelled" as const } : x)) } }));
    patchLeave(id, (l) => ({ ...l, confirm: null, sent: l.sent === reqId ? null : l.sent }));
    emit({ type: "leaveCancelled", id: reqId });
  }
  const leave = { of: leaveOf, month: leaveMonth, pick: leavePick, clear: leaveClear, note: leaveNote, submit: leaveSubmit, askCancel: leaveAskCancel, cancel: leaveCancel };

  /* ----- OneDrive and SharePoint on the web ----- */

  const webOf = (t: EdgeTab) => t.web ?? { sel: null, menu: null, naming: null };
  const patchWeb = (id: string, fn: (w: NonNullable<EdgeTab["web"]>) => NonNullable<EdgeTab["web"]>) => patchTab(id, (t) => ({ ...t, web: fn(webOf(t)) }));
  /** Tick a file in the list (null: none). */
  const webSelect = (id: string, nodeId: string | null) => patchWeb(id, (w) => ({ ...w, sel: w.sel === nodeId ? null : nodeId, menu: null }));
  const webMenu = (id: string, menu: string | null) => patchWeb(id, (w) => ({ ...w, menu: w.menu === menu ? null : menu }));
  const webNaming = (id: string, naming: string | null) => patchWeb(id, (w) => ({ ...w, naming, menu: null }));
  /** The folder the page shows (a file's address shows its folder). */
  function webFolder(id: string) {
    const e = edOf(id);
    if (!e) return undefined;
    const path = pathForUrl(urlOf(tabOf(e)));
    const n = path ? findByPath(get().fs, path) : undefined;
    if (!n) return undefined;
    return n.kind === "folder" ? n : getNode(get().fs, n.parent);
  }
  /** + New > Folder, then Create. */
  function webNewFolder(id: string, name: string) {
    const folder = webFolder(id);
    const clean = name.trim();
    if (!folder || !clean) return;
    const r = applyFs(get().fs, { type: "createFolder", parent: folder.id, name: clean, now: b.now() });
    if (!r.ok) return;
    set((s) => ({ ...s, fs: r.fs }));
    webNaming(id, null);
    emit({ type: "webFolderCreated", windowId: id, path: pathOf(r.fs, r.ids[0]) });
  }
  /** Upload > Files: the Windows Open box, as a browser opens it. */
  function webUpload(id: string) {
    const e = edOf(id);
    if (!e) return;
    const fs = get().fs;
    const folder = knownFolderId(fs, "Documents") ?? "root";
    b.closeTransient();
    patchWeb(id, (w) => ({ ...w, menu: null }));
    set((s) => ({ ...s, fileDialog: { mode: "open", purpose: { kind: "webUpload", winId: id, tabId: tabOf(e).id }, ownerId: id, tabId: tabOf(e).id, folder, history: [folder], index: 0, fileName: "", type: "all", selection: null, confirm: null, error: null, renaming: null, search: "" } }));
  }
  /** The file chosen for upload: a copy of it goes up into the folder shown. */
  function webUploaded(id: string, nodeId: string) {
    const folder = webFolder(id);
    const n = getNode(get().fs, nodeId);
    if (!folder || !n) return;
    const r = applyFs(get().fs, { type: "copy", ids: [n.id], to: folder.id, onClash: "replace", now: b.now() });
    if (!r.ok) return;
    set((s) => ({ ...s, fs: r.fs }));
    patchWeb(id, (w) => ({ ...w, sel: r.ids[0] ?? null }));
    emit({ type: "webUploaded", windowId: id, name: n.name, path: pathOf(r.fs, r.ids[0]), from: pathOf(get().fs, n.id) });
  }
  /** Delete: to the site's recycle bin (here, the Recycle Bin). */
  function webDelete(id: string, nodeId: string) {
    const fs = get().fs;
    const n = getNode(fs, nodeId);
    if (!n) return;
    const path = pathOf(fs, n.id);
    const r = applyFs(fs, { type: "delete", ids: [n.id], now: b.now() });
    if (!r.ok) return;
    set((s) => ({ ...s, fs: r.fs }));
    patchWeb(id, (w) => ({ ...w, sel: null, menu: null }));
    emit({ type: "webDeleted", windowId: id, path });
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

  const courier = createCourierController({ get, set, emit, now: b.now, edOf, patch, navigate });
  const secure = createSecureController({ get, set, emit, now: b.now, edOf, patch, navigate });
  const jobs = createJobsController({ get, set, emit, now: b.now, edOf, patch, navigate, openItem: b.openItem });

  return { leave, courier, secure, jobs, duplicateTab, moveTabToNewWindow, edOf, patch, webOf, webSelect, webMenu, webNaming, webFolder, webNewFolder, webUpload, webUploaded, webDelete, open, keep, openFile, addTab, switchTab, closeTab, navigate, go, refresh, setTyping, setNote, chooseFile, fileChosen, removeFile, submit, another, snapshot, restoreWindows, urlOf, tabOf };
}
