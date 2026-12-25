/* The simulator's controller: every user-level action (open a window, rename
 * a file, type in Notepad, save) as a method that updates state through the
 * pure reducers and writes the event log. No React here; Win11.tsx owns the
 * state cell and passes get/set/emit in. */

import {
  BIN,
  ROOT,
  applyFs,
  binItems,
  childrenOf,
  extOf,
  folderIdByPath,
  getNode,
  isInBin,
  isTextFile,
  knownFolderId,
  listFolder,
  pathOf,
  searchEverywhere,
  searchFolder,
  sortNodes,
  typeName,
  type FsAction,
  type FsNode,
  type SimFs,
  type SortKey,
} from "./fs";
import { docReducer, isDirty, newDoc, selectedText, suggestedName, type DocAction, type NoteDoc } from "./notepadDoc";
import { altTabOrder, emptyWm, wmReducer, type AppKind, type WmAction } from "./wm";
import { buildMail, type MailSeed, type MailState } from "./outlook/mail";
import { createMailController } from "./outlook/olController";
import { createExcelController, isDirty as xlDirty } from "./excel/xlController";
import { northfieldMail } from "./seed";
import { createCalController } from "./outlook/calController";
import { practiceDay } from "./outlook/cal";
import { createTeamsController } from "./teams/tmController";
import { createWordController } from "./word/wdController";
import { createEdgeController } from "./edge/edgeController";
import { emptyWeb } from "./web/webState";
import { emptyCopilot } from "./copilot/cpState";
import { createCopilotController } from "./copilot/cpController";
import { isPaperContent } from "./edge/paper";
import { createCloudController } from "./cloudController";
import { placeOf, webUrlFor } from "./cloud";
import { northfieldTeams } from "./teams/tmState";
import { markNew } from "./stepMark";
import type {
  ContextMenu,
  Dialog,
  EventInput,
  ExplorerState,
  ExplorerTab,
  FileDialog,
  Flyout,
  Loc,
  NotepadState,
  NoteTab,
  SimState,
  Win11Seed,
} from "./types";

export const PLACEHOLDER_APPS: Record<string, { title: string; blurb: string }> = {
  excel: { title: "Excel", blurb: "Excel is for lists and tables of numbers, such as timesheets and stock counts." },
  powerpoint: { title: "PowerPoint", blurb: "PowerPoint is for slides you show in a meeting." },
  outlook: { title: "Outlook", blurb: "Outlook is for work email and your calendar." },
  store: { title: "Microsoft Store", blurb: "The Store is where apps are installed. At work, your IT team usually does this for you." },
  settings: { title: "Settings", blurb: "Settings is where you change things like the screen, sound and Wi-Fi." },
  photos: { title: "Photos", blurb: "Photos opens pictures, such as a photo of a delivery note." },
  calculator: { title: "Calculator", blurb: "Calculator adds up numbers, the same as a calculator on your desk." },
  clock: { title: "Clock", blurb: "Clock has alarms, timers and a stopwatch." },
  paint: { title: "Paint", blurb: "Paint is for drawing and simple picture changes." },
  snipping: { title: "Snipping Tool", blurb: "Snipping Tool takes a picture of your screen. At work, you can also press Windows + Shift + S." },
  mail: { title: "Mail", blurb: "Mail is for email." },
  calendar: { title: "Calendar", blurb: "Calendar keeps your meetings and reminders." },
  camera: { title: "Camera", blurb: "Camera uses the webcam for photos and video calls." },
  teams: { title: "Microsoft Teams", blurb: "Teams is for chat and video calls with your colleagues." },
  todo: { title: "Microsoft To Do", blurb: "To Do keeps a simple list of your tasks." },
  media: { title: "Media Player", blurb: "Media Player plays music and videos." },
};

/** Pinned apps in the Start menu, in order (6 per row). */
export const PINNED = [
  "browser",
  "word",
  "excel",
  "outlook",
  "powerpoint",
  "teams",
  "store",
  "photos",
  "settings",
  "calculator",
  "clock",
  "notepad",
  "paint",
  "snipping",
  "explorer",
  "calendar",
  "todo",
  "camera",
];

export const APP_NAMES: Record<string, string> = {
  explorer: "File Explorer",
  notepad: "Notepad",
  word: "Word",
  browser: "Microsoft Edge",
  copilot: "Copilot",
  ...Object.fromEntries(Object.entries(PLACEHOLDER_APPS).map(([k, v]) => [k, v.title])),
};

/** Topics for controls that are out of scope: a small, real-looking panel
 * that says what the control does at work. */
export const INFO: Record<string, { title: string; body: string }> = {
  photosTools: { title: "Photos", body: "Zoom, rotate and edit change how a picture looks. To read a receipt you only need to look: nothing here changes the file." },
  snapNothing: { title: "Windows + Left or Right", body: "These keys snap the window in front to half of the screen. Click a window first, then click the key again below the practice desktop." },
  syncStatus: { title: "Status", body: "OneDrive's sign for each file. A green tick: on this PC and online, up to date. A cloud: online only, so it downloads when you open it. A solid green tick: always kept on this PC. Two people: shared with someone. Right-click a file for Always keep on this device or Free up space." },
  shareOne: { title: "Share", body: "Share one file at a time from OneDrive or your team's library, so you can see exactly who each one goes to." },
  share: { title: "Share", body: "Share sends a file to a colleague, for example by email or Teams. Pick a person and Windows sends it for you." },
  widgets: { title: "Widgets", body: "Widgets show the weather, news and your calendar at a glance. Point at the weather on the left of the taskbar to see them." },
  taskviewDesktop: { title: "New desktop", body: "A second desktop is a clean screen for a different job. Most people use just one." },
  print: { title: "Print", body: "Print sends your document to the office printer. Choose the printer, then select Print." },
  pageSetup: { title: "Page setup", body: "Page setup changes the paper size and margins before you print." },
  find: { title: "Find", body: "Find looks for a word in your document. Type the word and press Enter to jump to it." },
  replace: { title: "Replace", body: "Replace swaps one word for another all through your document." },
  goto: { title: "Go to", body: "Go to jumps to a line number in your document." },
  font: { title: "Font", body: "Font changes the style and size of the letters on screen. It does not change the saved file." },
  notepadSettings: { title: "Settings", body: "Notepad settings change the colours, the font and how Notepad starts." },
  options: { title: "Folder Options", body: "Folder Options change how File Explorer shows your files, for example whether file extensions like .txt are shown." },
  showMore: { title: "Show more options", body: "This opens the older, longer menu with extra choices. Everything you need for everyday work is in the menu you just used." },
  openWithOther: { title: "Open with", body: "Choose another app opens this file in a different program, for example a PDF in Edge instead of another reader." },
  personalise: { title: "Personalise", body: "Personalise changes your desktop picture, colours and the lock screen." },
  display: { title: "Display settings", body: "Display settings change the screen size, brightness and night light." },
  notifications: { title: "Notifications", body: "No new notifications. Messages from apps, such as a new email, show here." },
  user: { title: "Jordan Miles", body: "This is your account on the work computer. Change account settings, lock the computer or sign out from here." },
  network: { title: "Network", body: "This computer is connected to the Northfield office network." },
  pinStart: { title: "Pin to Start", body: "Pinning puts an app or folder in the Start menu so it is one click away." },
  gallery: { title: "Gallery", body: "Gallery shows all your photos in one place, newest first." },
  properties: { title: "Properties", body: "Properties shows facts about a file: its size, where it is and when it changed." },
  formatCells: { title: "Format Cells", body: "Format Cells holds every way a cell can look: number formats, alignment, font, borders and fill. The buttons on the Home tab do the same things in one click." },
  courierTrack: { title: "Track a parcel", body: "Type a tracking number such as HWP 1234 5678 to see where a parcel is. The tracking number is in the booking email and in My bookings." },
  courierAccount: { title: "Account", body: "Northfield's business account with Hopwell: the saved addresses, the invoices and who can book. Your manager looks after it." },
  courierHelp: { title: "Help", body: "Hopwell's help pages answer questions about sizes, prices and missed collections. For anything urgent, call the number on your booking email." },
  courierSignOut: { title: "Sign out", body: "Signing out closes Northfield's account on this browser. On a shared computer, sign out when you finish." },
  courierLabels: { title: "Print labels", body: "This prints one label per parcel with the reference and a barcode. Stick one on each parcel before the driver comes." },
  courierAddress: { title: "Add an address", body: "New addresses are added to the account's address book by your manager, so bookings only go to places Northfield knows." },
};

type Get = () => SimState;
type SetS = (fn: (s: SimState) => SimState) => void;
type Emit = (e: EventInput) => void;

/* ---------- state helpers ---------- */

/** A seed's mailbox: a ready state, a seed to build, or Northfield's. */
export function seedMail(m: MailSeed | MailState | undefined, now = Date.now()): MailState {
  if (!m) return northfieldMail(now);
  return "folders" in m && "pending" in m ? (m as MailState) : buildMail(m as MailSeed);
}

export function freshState(seed: Win11Seed): SimState {
  return {
    fs: seed.fs,
    fsUndo: [],
    wm: emptyWm(),
    apps: {},
    clip: null,
    start: { open: false, query: "", page: "pinned" },
    flyout: null,
    menu: null,
    dialogs: [],
    fileDialog: null,
    altTab: null,
    power: "on",
    desktop: { selection: [], renaming: null, positions: {} },
    drag: null,
    anim: {},
    quick: { wifi: true, bluetooth: true, airplane: false, saver: false, volume: 60, brightness: 80 },
    marquee: null,
    desktopExtra: seed.desktopIcons,
    mail: seedMail(seed.mail),
    toasts: [],
    shareBox: null,
    versionsBox: null,
    teams: northfieldTeams(Date.now()),
    web: emptyWeb(),
    copilot: emptyCopilot(),
    clockOffset: clockOffsetFor(seed.clock),
  };
}

/** The lesson clock: "13:46" on the practice day, as an offset from the
 * real time. The practice day is always a working day: on a Saturday or
 * Sunday it is the Monday after. Steps without a clock keep the real time. */
export function clockOffsetFor(clock: string | undefined, real = Date.now()): number {
  const m = clock ? /^(\d{1,2}):(\d{2})$/.exec(clock) : null;
  if (!m) return 0;
  const d = new Date(practiceDay(real));
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), Number(m[1]), Number(m[2])).getTime() - real;
}

export function locTitle(fs: SimFs, loc: Loc): string {
  if (loc === "home") return "Home";
  if (loc === "gallery") return "Gallery";
  if (loc === "thispc") return "This PC";
  if (loc === "bin") return "Recycle Bin";
  return getNode(fs, loc)?.name ?? "Home";
}

export function locPath(fs: SimFs, loc: Loc): string {
  if (loc === "home" || loc === "gallery" || loc === "thispc") return locTitle(fs, loc);
  if (loc === "bin") return "Recycle Bin";
  return pathOf(fs, loc);
}

/** Resolve a friendly location string ("Documents/Timesheets", "This PC",
 * "Recycle Bin", "Home") to a Loc. */
export function resolveLoc(fs: SimFs, where: string): Loc | undefined {
  const w = where.trim();
  const low = w.toLowerCase();
  if (!w || low === "home" || low === "quick access") return "home";
  if (low === "gallery") return "gallery";
  if (low === "this pc") return "thispc";
  if (low === "recycle bin") return "bin";
  return folderIdByPath(fs, w) ?? (() => {
    // Windows paths are not case-sensitive in the address bar.
    const parts = w.split(String.fromCharCode(92)).join("/").split("/").filter(Boolean);
    let parent = ROOT;
    for (const p of parts) {
      const hit = childrenOf(fs, parent).find((n) => n.kind === "folder" && n.name.toLowerCase() === p.toLowerCase());
      if (!hit) return undefined;
      parent = hit.id;
    }
    return parent === ROOT ? undefined : parent;
  })();
}

/** The items an Explorer tab shows right now (sorted, filtered). */
export function tabItems(s: SimState, ex: ExplorerState, tab: ExplorerTab): FsNode[] {
  const loc = tab.history[tab.index];
  const fs = s.fs;
  let items: FsNode[];
  // Search from Home looks through the whole computer, as Windows does.
  if (homeSearch(loc, tab.search)) return sortNodes(searchEverywhere(fs, tab.search), ex.sort.key, ex.sort.dir);
  if (loc === "bin") items = binItems(fs);
  else if (loc === "home") items = recentFiles(fs, 12);
  else if (loc === "gallery") items = Object.values(fs.nodes).filter((n) => ["jpg", "jpeg", "png"].includes(extOf(n.name)) && !isInBin(fs, n.id));
  else if (loc === "thispc") items = childrenOf(fs, ROOT);
  else items = tab.search ? searchFolder(fs, loc, tab.search) : childrenOf(fs, loc);
  if (loc === "home") return items;
  if (loc === "thispc") return items.filter((n) => n.name === "Local Disk (C:)");
  return sortNodes(items, ex.sort.key, ex.sort.dir);
}

/** Home and This PC have no folder of their own to search: a search there
 * shows results from the whole computer in the details list. */
export function homeSearch(loc: string, search: string): boolean {
  return (loc === "home" || loc === "thispc") && !!search.trim();
}

export function recentFiles(fs: SimFs, n: number): FsNode[] {
  return Object.values(fs.nodes)
    .filter((x) => x.kind === "file" && !isInBin(fs, x.id))
    .sort((a, b) => b.modified - a.modified)
    .slice(0, n);
}

/** Text Windows shows for a time: "30/11/2026 09:14". */
export function fmtDate(ms: number): string {
  const d = new Date(ms);
  const p = (x: number) => String(x).padStart(2, "0");
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

let seq = 0;
const uid = (p: string) => `${p}${++seq}${Math.random().toString(36).slice(2, 6)}`;

/* ---------- the controller ---------- */

export type Controller = ReturnType<typeof createController>;

/** `step`: the lesson step the learner is on (SimHandle.stepMark), if known. */
export function createController(get: Get, set: SetS, emit: Emit, now: () => number = Date.now, step: () => string | undefined = () => undefined) {
  /* Outlook, Teams and the calendar change state through this: an answer a
   * send sets off remembers the step it was sent on (see stepMark.ts). */
  const setMarked: SetS = (fn) =>
    set((s) => {
      const n = fn(s);
      const mark = n === s ? undefined : step();
      if (!mark) return n;
      const mp = markNew(s.mail.pending, n.mail.pending, mark);
      const tp = markNew(s.teams.pending, n.teams.pending, mark);
      if (mp === n.mail.pending && tp === n.teams.pending) return n;
      return { ...n, mail: mp === n.mail.pending ? n.mail : { ...n.mail, pending: mp }, teams: tp === n.teams.pending ? n.teams : { ...n.teams, pending: tp } };
    });
  const wm = (a: WmAction) => set((s) => ({ ...s, wm: wmReducer(s.wm, a) }));
  const winOf = (id: string) => get().wm.wins.find((w) => w.id === id);
  const exOf = (id: string) => get().apps[id] as ExplorerState | undefined;
  const npOf = (id: string) => get().apps[id] as NotepadState | undefined;
  const activeTab = (id: string): ExplorerTab | undefined => {
    const ex = exOf(id);
    return ex?.kind === "explorer" ? ex.tabs[ex.active] : undefined;
  };
  const curLoc = (id: string): Loc => {
    const t = activeTab(id);
    return t ? t.history[t.index] : "home";
  };
  const patchApp = <T extends ExplorerState | NotepadState>(id: string, fn: (a: T) => T) =>
    set((s) => (s.apps[id] ? { ...s, apps: { ...s.apps, [id]: fn(s.apps[id] as T) } } : s));
  const patchTab = (id: string, fn: (t: ExplorerTab) => ExplorerTab) =>
    patchApp<ExplorerState>(id, (ex) => ({ ...ex, tabs: ex.tabs.map((t, i) => (i === ex.active ? fn(t) : t)) }));
  const p = (id: string) => pathOf(get().fs, id);

  /** Run a file-system action, keep an undo snapshot, show errors. */
  const fsDo = (action: FsAction, what: string, opts: { quiet?: boolean; noUndo?: boolean } = {}) => {
    const before = get().fs;
    const r = applyFs(before, action);
    if (r.ok) {
      set((s) => ({ ...s, fs: r.fs, fsUndo: opts.noUndo ? s.fsUndo : [...s.fsUndo, { fs: before, what }].slice(-30) }));
    } else if (!opts.quiet && r.error) {
      dialog({ title: "File Explorer", icon: "error", body: r.error, buttons: [{ id: "ok", label: "OK", primary: true }] });
    }
    return r;
  };

  /* ----- dialogs, menus, flyouts ----- */

  function dialog(d: Omit<Dialog, "id">) {
    const id = uid("d");
    set((s) => ({ ...s, dialogs: [...s.dialogs, { ...d, id }] }));
    return id;
  }
  function closeDialog(id: string, buttonId?: string) {
    const d = get().dialogs.find((x) => x.id === id);
    set((s) => ({ ...s, dialogs: s.dialogs.filter((x) => x.id !== id) }));
    const b = d?.buttons.find((x) => x.id === buttonId);
    b?.run?.();
  }
  function info(topic: string) {
    const i = INFO[topic];
    if (!i) return;
    closeTransient();
    dialog({ title: i.title, icon: "info", body: i.body, buttons: [{ id: "ok", label: "Close", primary: true }] });
    emit({ type: "infoShown", topic });
  }
  function openMenu(m: ContextMenu) {
    set((s) => ({ ...s, menu: m, start: { ...s.start, open: false }, flyout: null }));
  }
  function closeMenu() {
    if (get().menu) set((s) => ({ ...s, menu: null }));
  }
  function setFlyout(f: Flyout) {
    const wasStart = get().start.open;
    set((s) => ({ ...s, flyout: s.flyout === f ? null : f, menu: null, start: { ...s.start, open: false } }));
    if (wasStart) emit({ type: "startClosed" });
  }
  /** Close menus, Start and flyouts (a click on the desktop does this). */
  function closeTransient() {
    const s = get();
    if (s.start.open) emit({ type: "startClosed" });
    if (s.menu || s.flyout || s.start.open) set((x) => ({ ...x, menu: null, flyout: null, start: { ...x.start, open: false, query: "", page: "pinned" } }));
    if (s.snapAssist) set((x) => ({ ...x, snapAssist: null }));
  }

  /* ----- Start ----- */

  function toggleStart(open?: boolean) {
    const want = open ?? !get().start.open;
    if (want === get().start.open) return;
    set((s) => ({ ...s, start: { open: want, query: "", page: "pinned" }, menu: null, flyout: null }));
    emit({ type: want ? "startOpened" : "startClosed" });
  }
  function startQuery(q: string) {
    set((s) => ({ ...s, start: { ...s.start, query: q } }));
    if (q.trim()) emit({ type: "searched", where: "start", query: q });
  }
  function startPage(page: "pinned" | "all" | "recent") {
    set((s) => ({ ...s, start: { ...s.start, page } }));
  }

  /* ----- windows ----- */

  function openApp(app: string, arg?: string) {
    closeTransient();
    if (app === "explorer") return openExplorer(arg ? resolveLoc(get().fs, arg) ?? "home" : "home");
    if (app === "notepad") {
      if (arg) {
        const f = findFile(arg);
        if (f) return openNotepad(f.id);
      }
      return openNotepad();
    }
    if (app === "bin") return openExplorer("bin");
    if (app === "outlook" || app === "mail") return mail.open();
    if (app === "teams") return teams.open();
    if (app === "copilot") return copilot.open();
    if (app === "calendar") return cal.openCalendar();
    if (app === "browser" || app === "edge") {
      if (arg) {
        const f = findFile(arg);
        return f ? edge.openFile(f.id) : edge.open(arg);
      }
      return edge.open();
    }
    if (app === "word") {
      if (arg) {
        const f = findFile(arg);
        if (f) return word.openFile(f.id);
      }
      return word.open();
    }
    if (app === "excel") {
      if (arg) {
        const f = findFile(arg);
        if (f) return excel.openFile(f.id);
      }
      return excel.open();
    }
    if (PLACEHOLDER_APPS[app]) {
      const existing = get().wm.wins.find((w) => w.app === "app" && w.appKey === app);
      if (existing) {
        focusWin(existing.id);
        return existing.id;
      }
      const id = `app-${app}-${get().wm.opened + 1}`;
      set((s) => ({ ...s, apps: { ...s.apps, [id]: { kind: "app" } }, anim: { ...s.anim, [id]: "open" } }));
      wm({ type: "open", id, app: "app", appKey: app, title: PLACEHOLDER_APPS[app].title });
      emit({ type: "opened", app: "app", windowId: id, appKey: app });
      return id;
    }
    return undefined;
  }

  function findFile(path: string) {
    const fs = get().fs;
    const parts = path.split("/");
    const name = parts.pop() ?? "";
    const folder = folderIdByPath(fs, parts.join("/"));
    return folder ? childrenOf(fs, folder).find((n) => n.name === name && n.kind === "file") : undefined;
  }

  function openExplorer(loc: Loc = "home") {
    closeTransient();
    const id = `explorer-${get().wm.opened + 1}`;
    const tab: ExplorerTab = { id: uid("t"), history: [loc], index: 0, selection: [], anchor: null, search: "", renaming: null };
    const ex: ExplorerState = { kind: "explorer", tabs: [tab], active: 0, view: "details", sort: { key: "name", dir: "asc" }, detailsPane: false };
    set((s) => ({ ...s, apps: { ...s.apps, [id]: ex }, anim: { ...s.anim, [id]: "open" } }));
    wm({ type: "open", id, app: "explorer", title: locTitle(get().fs, loc) });
    emit({ type: "opened", app: "explorer", windowId: id, path: locPath(get().fs, loc) });
    return id;
  }

  function openNotepad(fileId?: string) {
    closeTransient();
    const s0 = get();
    if (fileId) {
      for (const [wid, a] of Object.entries(s0.apps)) {
        if (a.kind !== "notepad") continue;
        const idx = a.tabs.findIndex((t) => t.doc.fileId === fileId);
        if (idx >= 0) {
          patchApp<NotepadState>(wid, (np) => ({ ...np, active: idx }));
          focusWin(wid);
          return wid;
        }
      }
    }
    const node = fileId ? getNode(s0.fs, fileId) : undefined;
    const doc = node ? newDoc(node.content ?? "", node.name, node.id) : newDoc();
    const id = `notepad-${s0.wm.opened + 1}`;
    const np: NotepadState = { kind: "notepad", tabs: [{ id: uid("nt"), doc }], active: 0, zoom: 100, wrap: true, statusBar: true, closing: null, prompt: null };
    set((s) => ({ ...s, apps: { ...s.apps, [id]: np }, anim: { ...s.anim, [id]: "open" } }));
    wm({ type: "open", id, app: "notepad", title: `${doc.name} - Notepad` });
    emit({ type: "opened", app: "notepad", windowId: id, path: node ? p(node.id) : undefined });
    return id;
  }

  /** A PDF or a photo from an email, opened in Edge: Edge keeps a copy in
   *  Downloads (replacing one of the same name) and shows it in a tab. */
  function openEdgeText(name: string, content: string | undefined) {
    const fs = get().fs;
    const folder = knownFolderId(fs, "Downloads") ?? knownFolderId(fs, "Documents") ?? "root";
    const r = applyFs(fs, { type: "writeFile", parent: folder, name, content: content ?? "", replace: true, now: now() });
    if (!r.ok) return;
    set((s) => ({ ...s, fs: r.fs }));
    edge.openFile(r.ids[0]);
  }

  /** Open text in Notepad without a file behind it (an email attachment). */
  function openNotepadText(name: string, text: string) {
    closeTransient();
    const doc = newDoc(text, name);
    const id = `notepad-${get().wm.opened + 1}`;
    const np: NotepadState = { kind: "notepad", tabs: [{ id: uid("nt"), doc }], active: 0, zoom: 100, wrap: true, statusBar: true, closing: null, prompt: null };
    set((s) => ({ ...s, apps: { ...s.apps, [id]: np }, anim: { ...s.anim, [id]: "open" } }));
    wm({ type: "open", id, app: "notepad", title: `${name} - Notepad` });
    emit({ type: "opened", app: "notepad", windowId: id });
    return id;
  }

  function focusWin(id: string) {
    const w = winOf(id);
    if (!w) return;
    const was = get().wm.focus;
    const wasMin = w.minimised;
    if (wasMin) {
      set((s) => ({ ...s, anim: { ...s.anim, [id]: "restore" } }));
    }
    wm({ type: "focus", id });
    if (wasMin) emit({ type: "restored", app: w.app, windowId: id });
    if (was !== id) emit({ type: "focused", app: w.app, windowId: id });
  }

  /** Windows + Left / Right (or a drag to the screen's edge): the window
   *  fills that half. Pressed again the other way, it goes back to its own
   *  size. With other windows open, Snap Assist offers them for the other half. */
  function snapWin(id: string, dir: "left" | "right", via: "keyboard" | "keycap" | "drag" | "assist") {
    const w = winOf(id);
    if (!w) return;
    const back = w.snap && w.snap !== dir;
    const side = back ? "none" : dir;
    wm({ type: "snap", id, side });
    emit({ type: "windowSnapped", app: w.app, windowId: id, side, via });
    const other = dir === "left" ? "right" : "left";
    const rest = get().wm.wins.filter((x) => x.id !== id && !x.minimised && x.snap !== other);
    const filled = get().wm.wins.some((x) => x.id !== id && !x.minimised && x.snap === other);
    set((s) => ({ ...s, snapAssist: side !== "none" && via !== "assist" && rest.length && !filled ? { side: other, from: id } : null }));
  }
  /** Snap Assist: the window chosen fills the other half. */
  function snapAssistPick(id: string) {
    const sa = get().snapAssist;
    if (!sa) return;
    set((s) => ({ ...s, snapAssist: null }));
    snapWin(id, sa.side, "assist");
  }
  function closeSnapAssist() {
    if (get().snapAssist) set((s) => ({ ...s, snapAssist: null }));
  }

  function minimise(id: string) {
    const w = winOf(id);
    if (!w || w.minimised) return;
    set((s) => ({ ...s, anim: { ...s.anim, [id]: "min" } }));
    wm({ type: "minimise", id });
    emit({ type: "minimised", app: w.app, windowId: id });
  }

  function toggleMax(id: string) {
    const w = winOf(id);
    if (!w) return;
    wm({ type: "toggleMax", id });
    emit({ type: w.maximised ? "restored" : "maximised", app: w.app, windowId: id });
  }

  function taskbarClick(app: AppKind, appKey?: string) {
    closeTransient();
    const s = get();
    const mine = s.wm.wins.filter((w) => w.app === app && (app !== "app" || w.appKey === appKey));
    if (!mine.length) {
      openApp(app === "app" ? appKey ?? "" : app);
      return;
    }
    const before = new Map(s.wm.wins.map((w) => [w.id, w]));
    const focusBefore = s.wm.focus;
    const after = wmReducer(s.wm, { type: "taskbar", app, appKey });
    for (const w of after.wins) {
      const b = before.get(w.id);
      if (!b) continue;
      if (!b.minimised && w.minimised) {
        set((x) => ({ ...x, anim: { ...x.anim, [w.id]: "min" } }));
        emit({ type: "minimised", app: w.app, windowId: w.id });
      }
      if (b.minimised && !w.minimised) {
        set((x) => ({ ...x, anim: { ...x.anim, [w.id]: "restore" } }));
        emit({ type: "restored", app: w.app, windowId: w.id });
      }
    }
    set((x) => ({ ...x, wm: after }));
    if (after.focus && after.focus !== focusBefore) {
      const fw = after.wins.find((w) => w.id === after.focus);
      if (fw) emit({ type: "focused", app: fw.app, windowId: fw.id });
    }
  }

  function closeWin(id: string, force = false) {
    const w = winOf(id);
    if (!w) return;
    if (w.app === "notepad" && !force) {
      const np = npOf(id);
      const dirty = np?.tabs.find((t) => isDirty(t.doc));
      if (np && dirty) {
        patchApp<NotepadState>(id, (n) => ({ ...n, closing: "window", prompt: { tabId: dirty.id }, active: n.tabs.indexOf(dirty) }));
        focusWin(id);
        return;
      }
    }
    if (w.app === "excel" && !force) {
      const x = excel.xlOf(id);
      if (x && xlDirty(x) && !x.protectedView) {
        excel.requestClose(id);
        return;
      }
    }
    if (w.app === "word" && !force) {
      word.requestClose(id);
      return;
    }
    if (w.app === "teams" && teams.tmOf(id)?.role === "meeting") teams.closingMeetingWindow();
    if (w.app === "outlook") {
      const ol = mail.olOf(id);
      if (ol?.role === "compose") mail.closingComposeWindow(id);
      else if (ol?.compose) mail.parkCompose(id);
    }
    if (get().fileDialog?.ownerId === id) set((s) => ({ ...s, fileDialog: null }));
    wm({ type: "close", id });
    set((s) => {
      const apps = { ...s.apps };
      delete apps[id];
      return { ...s, apps };
    });
    emit({ type: "closed", app: w.app, windowId: id });
  }

  function showDesktop() {
    const s = get();
    const visible = s.wm.wins.filter((w) => !w.minimised);
    if (visible.length) {
      for (const w of visible) minimise(w.id);
    } else {
      for (const w of s.wm.wins) focusWin(w.id);
    }
    emit({ type: "showDesktop" });
  }

  /* ----- Alt+Tab ----- */

  function altTabStep(dir = 1) {
    const s = get();
    const order = altTabOrder(s.wm);
    if (!order.length) {
      emit({ type: "altTab", windowId: null });
      return;
    }
    const cur = s.altTab ? s.altTab.index : 0;
    const index = (cur + dir + order.length) % order.length;
    set((x) => ({ ...x, altTab: { index }, start: { ...x.start, open: false }, menu: null, flyout: null }));
  }
  function altTabCommit(index?: number) {
    const s = get();
    if (!s.altTab) return;
    const order = altTabOrder(s.wm);
    const w = order[index ?? s.altTab.index];
    set((x) => ({ ...x, altTab: null }));
    if (w) {
      focusWin(w.id);
      emit({ type: "altTab", windowId: w.id, app: w.app });
    }
  }
  function altTabCancel() {
    if (get().altTab) set((x) => ({ ...x, altTab: null }));
  }

  /* ----- Explorer ----- */

  function navigate(id: string, loc: Loc, push = true) {
    const ex = exOf(id);
    if (!ex) return;
    if (loc !== "home" && loc !== "gallery" && loc !== "thispc" && loc !== "bin" && !getNode(get().fs, loc)) return;
    patchTab(id, (t) => {
      const history = push ? [...t.history.slice(0, t.index + 1), loc] : t.history;
      return { ...t, history, index: push ? history.length - 1 : t.index, selection: [], anchor: null, search: "", renaming: null };
    });
    wm({ type: "setTitle", id, title: locTitle(get().fs, loc) });
    emit({ type: "navigated", windowId: id, location: loc, path: locPath(get().fs, loc) });
  }
  function goHistory(id: string, delta: number) {
    const t = activeTab(id);
    if (!t) return;
    const index = t.index + delta;
    if (index < 0 || index >= t.history.length) return;
    const loc = t.history[index];
    if (!["home", "gallery", "thispc", "bin"].includes(loc) && (!getNode(get().fs, loc) || isInBin(get().fs, loc))) return;
    patchTab(id, (x) => ({ ...x, index, selection: [], search: "", renaming: null }));
    wm({ type: "setTitle", id, title: locTitle(get().fs, loc) });
    emit({ type: "navigated", windowId: id, location: loc, path: locPath(get().fs, loc) });
  }
  function goUp(id: string) {
    const loc = curLoc(id);
    if (loc === "home" || loc === "thispc" || loc === "gallery" || loc === "bin") {
      if (loc !== "home") navigate(id, "home");
      return;
    }
    const n = getNode(get().fs, loc);
    if (!n) return;
    navigate(id, n.parent && n.parent !== ROOT ? n.parent : n.name === "Local Disk (C:)" ? "thispc" : "home");
  }
  function refresh(id: string) {
    patchTab(id, (t) => ({ ...t, renaming: null }));
  }
  function newExplorerTab(id: string) {
    patchApp<ExplorerState>(id, (ex) => ({
      ...ex,
      tabs: [...ex.tabs, { id: uid("t"), history: ["home"], index: 0, selection: [], anchor: null, search: "", renaming: null }],
      active: ex.tabs.length,
    }));
    wm({ type: "setTitle", id, title: "Home" });
    emit({ type: "navigated", windowId: id, location: "home", path: "Home" });
  }
  function switchExplorerTab(id: string, index: number) {
    patchApp<ExplorerState>(id, (ex) => ({ ...ex, active: index }));
    wm({ type: "setTitle", id, title: locTitle(get().fs, curLoc(id)) });
  }
  function closeExplorerTab(id: string, index: number) {
    const ex = exOf(id);
    if (!ex) return;
    if (ex.tabs.length === 1) return closeWin(id);
    patchApp<ExplorerState>(id, (e) => {
      const tabs = e.tabs.filter((_, i) => i !== index);
      return { ...e, tabs, active: Math.min(e.active > index ? e.active - 1 : e.active, tabs.length - 1) };
    });
    wm({ type: "setTitle", id, title: locTitle(get().fs, curLoc(id)) });
  }

  function select(id: string, itemId: string | null, mode: "single" | "toggle" | "range" = "single") {
    const ex = exOf(id);
    const t = activeTab(id);
    if (!ex || !t) return;
    let selection: string[];
    let anchor = t.anchor;
    if (!itemId) {
      selection = [];
      anchor = null;
    } else if (mode === "toggle") {
      selection = t.selection.includes(itemId) ? t.selection.filter((x) => x !== itemId) : [...t.selection, itemId];
      anchor = itemId;
    } else if (mode === "range" && t.anchor) {
      const items = tabItems(get(), ex, t).map((n) => n.id);
      const a = items.indexOf(t.anchor);
      const b = items.indexOf(itemId);
      selection = a < 0 || b < 0 ? [itemId] : items.slice(Math.min(a, b), Math.max(a, b) + 1);
    } else {
      selection = [itemId];
      anchor = itemId;
    }
    if (selection.join() === t.selection.join() && anchor === t.anchor) return;
    patchTab(id, (x) => ({ ...x, selection, anchor, renaming: x.renaming && selection.includes(x.renaming) ? x.renaming : null }));
    emit({ type: "selected", where: "explorer", windowId: id, paths: selection.map((x) => locPath(get().fs, x)) });
  }
  function selectAll(id: string) {
    const ex = exOf(id);
    const t = activeTab(id);
    if (!ex || !t) return;
    const selection = tabItems(get(), ex, t).map((n) => n.id);
    patchTab(id, (x) => ({ ...x, selection }));
    emit({ type: "selectAll", app: "explorer" });
    emit({ type: "selected", where: "explorer", windowId: id, paths: selection.map((x) => p(x)) });
  }
  function selectInvert(id: string) {
    const ex = exOf(id);
    const t = activeTab(id);
    if (!ex || !t) return;
    const selection = tabItems(get(), ex, t).map((n) => n.id).filter((x) => !t.selection.includes(x));
    patchTab(id, (x) => ({ ...x, selection }));
  }

  /** Open an item from Explorer, the desktop, Start or the Save dialog. */
  function openItem(itemId: string, fromWin?: string) {
    const fs = get().fs;
    const n = getNode(fs, itemId);
    if (!n) return;
    if (isInBin(fs, n.id)) {
      dialog({ title: n.name, icon: "info", body: `${n.name} is in the Recycle Bin. To open it, restore it first: right-click it and choose Restore.`, buttons: [{ id: "ok", label: "OK", primary: true }] });
      return;
    }
    if (n.kind === "folder") {
      if (fromWin && exOf(fromWin)) navigate(fromWin, n.id);
      else openExplorer(n.id);
      return;
    }
    // An online-only file comes down from OneDrive as it opens.
    if (n.sync === "online") set((s) => ({ ...s, fs: { ...s.fs, nodes: { ...s.fs.nodes, [n.id]: { ...n, sync: "local" } } } }));
    if (isTextFile(n)) {
      emit({ type: "fileOpened", path: p(n.id), name: n.name, app: "notepad" });
      openNotepad(n.id);
      return;
    }
    const e = extOf(n.name);
    if (e === "docx" || e === "dotx") {
      emit({ type: "fileOpened", path: p(n.id), name: n.name, app: "word" });
      word.openFile(n.id);
      return;
    }
    if (e === "pdf") {
      emit({ type: "fileOpened", path: p(n.id), name: n.name, app: "edge" });
      edge.openFile(n.id);
      return;
    }
    if (["jpg", "jpeg", "png"].includes(e) && isPaperContent(n.content)) {
      /* a photo of a receipt or a ticket: Photos shows it */
      emit({ type: "fileOpened", path: p(n.id), name: n.name, app: "app" });
      closeTransient();
      const existing = get().wm.wins.find((w) => w.app === "app" && w.appKey === "photos");
      const id = existing?.id ?? `app-photos-${get().wm.opened + 1}`;
      set((s) => ({ ...s, apps: { ...s.apps, [id]: { kind: "app", path: p(n.id) } }, anim: existing ? s.anim : { ...s.anim, [id]: "open" } }));
      if (existing) {
        wm({ type: "setTitle", id, title: `${n.name} - Photos` });
        focusWin(id);
      } else {
        wm({ type: "open", id, app: "app", appKey: "photos", title: `${n.name} - Photos`, bounds: { w: 760, h: 600 } });
        emit({ type: "opened", app: "app", windowId: id, appKey: "photos", path: p(n.id) });
      }
      return;
    }
    if (e === "xlsx" || e === "csv") {
      emit({ type: "fileOpened", path: p(n.id), name: n.name, app: "excel" });
      excel.openFile(n.id);
      return;
    }
    const app = e === "xlsx" || e === "csv" ? "excel" : e === "pptx" ? "powerpoint" : ["jpg", "jpeg", "png"].includes(e) ? "photos" : ["mp3", "mp4"].includes(e) ? "media" : "";
    emit({ type: "fileOpened", path: p(n.id), name: n.name, app: app ? "app" : "none" });
    const appName = app ? PLACEHOLDER_APPS[app].title : "another app";
    dialog({
      title: n.name,
      icon: "info",
      body: `${n.name} is ${typeName(n).startsWith("A") || typeName(n).startsWith("E") ? "an" : "a"} ${typeName(n)}. On a work computer it opens in ${appName}. On this practice computer, text files open in Notepad.`,
      buttons: [{ id: "ok", label: "OK", primary: true }],
    });
  }

  function startRename(where: { win?: string; desktop?: boolean }, itemId: string) {
    const n = getNode(get().fs, itemId);
    if (!n) return;
    if (n.system || n.parent === ROOT) {
      dialog({ title: "Rename", icon: "warning", body: `${n.name} is a Windows folder, so it keeps its name. You can rename the files and folders inside it.`, buttons: [{ id: "ok", label: "OK", primary: true }] });
      return;
    }
    if (where.desktop) set((s) => ({ ...s, desktop: { ...s.desktop, renaming: itemId, selection: [itemId] } }));
    else if (where.win) patchTab(where.win, (t) => ({ ...t, renaming: itemId, selection: [itemId] }));
  }
  function commitRename(itemId: string, name: string) {
    const n = getNode(get().fs, itemId);
    stopRename();
    if (!n || name === n.name) return;
    const from = p(itemId);
    const r = fsDo({ type: "rename", id: itemId, name, now: now() }, "rename");
    if (r.ok) {
      const node = getNode(get().fs, itemId)!;
      emit({ type: "renamed", from: n.name, to: node.name, path: p(itemId), folder: node.parent ? p(node.parent) : "" });
      void from;
    }
  }
  function stopRename() {
    set((s) => {
      const apps = { ...s.apps };
      for (const [k, a] of Object.entries(apps)) {
        if (a.kind === "explorer" && a.tabs.some((t) => t.renaming)) apps[k] = { ...a, tabs: a.tabs.map((t) => ({ ...t, renaming: null })) };
      }
      return { ...s, apps, desktop: { ...s.desktop, renaming: null } };
    });
  }

  function newFolder(where: { win?: string; desktop?: boolean }, folderId?: string, name?: string) {
    const fs = get().fs;
    const parent = folderId ?? (where.desktop ? knownFolderId(fs, "Desktop") : where.win ? curLoc(where.win) : undefined);
    if (!parent || !getNode(fs, parent) || parent === ROOT) {
      dialog({ title: "New folder", icon: "info", body: "Open a folder such as Documents first, then make the new folder inside it.", buttons: [{ id: "ok", label: "OK", primary: true }] });
      return undefined;
    }
    const r = fsDo({ type: "createFolder", parent, name, now: now() }, "new folder");
    if (!r.ok) return undefined;
    const id = r.ids[0];
    const n = getNode(get().fs, id)!;
    emit({ type: "createdFolder", name: n.name, path: p(id), folder: p(parent) });
    if (!name) startRename(where, id);
    return id;
  }
  function newTextFile(where: { win?: string; desktop?: boolean }) {
    const fs = get().fs;
    const parent = where.desktop ? knownFolderId(fs, "Desktop") : where.win ? curLoc(where.win) : undefined;
    if (!parent || !getNode(fs, parent) || parent === ROOT) return;
    const r = fsDo({ type: "createFile", parent, name: "New Text Document.txt", content: "", now: now() }, "new file");
    if (!r.ok) return;
    const id = r.ids[0];
    emit({ type: "createdFile", name: getNode(get().fs, id)!.name, path: p(id), folder: p(parent) });
    startRename(where, id);
  }

  function deleteItems(ids: string[], opts: { permanent?: boolean; confirm?: boolean } = {}) {
    const fs = get().fs;
    const nodes = ids.map((i) => getNode(fs, i)).filter(Boolean) as FsNode[];
    if (!nodes.length) return;
    const inBin = nodes.every((n) => n.parent === BIN);
    if (inBin || opts.permanent) {
      const doIt = () => {
        const paths = nodes.map((n) => ({ name: n.name, path: p(n.id) }));
        const r = fsDo({ type: "deleteForever", ids: nodes.map((n) => n.id) }, "delete", { noUndo: true });
        if (r.ok) for (const x of paths) emit({ type: "deleted", name: x.name, path: x.path, permanent: true });
      };
      if (opts.confirm === false) return doIt();
      dialog({
        title: nodes.length > 1 ? "Delete Multiple Items" : nodes[0].kind === "folder" ? "Delete Folder" : "Delete File",
        icon: "warning",
        body: nodes.length > 1 ? `Are you sure you want to permanently delete these ${nodes.length} items?` : `Are you sure you want to permanently delete this ${nodes[0].kind}?\n\n${nodes[0].name}`,
        buttons: [
          { id: "yes", label: "Yes", primary: true, run: doIt },
          { id: "no", label: "No" },
        ],
      });
      return;
    }
    const paths = nodes.map((n) => ({ name: n.name, path: p(n.id) }));
    const r = fsDo({ type: "delete", ids: nodes.map((n) => n.id), now: now() }, "delete");
    if (r.ok) {
      for (const x of paths) emit({ type: "deleted", name: x.name, path: x.path, permanent: false });
      set((s) => ({ ...s, desktop: { ...s.desktop, selection: s.desktop.selection.filter((x) => !ids.includes(x)) } }));
      for (const [k, a] of Object.entries(get().apps)) {
        if (a.kind === "explorer") patchApp<ExplorerState>(k, (ex) => ({ ...ex, tabs: ex.tabs.map((t) => ({ ...t, selection: t.selection.filter((x) => !ids.includes(x)) })) }));
      }
    }
  }
  function restoreItems(ids: string[]) {
    const fs = get().fs;
    const nodes = ids.map((i) => getNode(fs, i)).filter((n): n is FsNode => !!n && n.parent === BIN);
    const r = fsDo({ type: "restore", ids: nodes.map((n) => n.id), now: now() }, "restore");
    if (r.ok) for (const n of nodes) emit({ type: "restoredFromBin", name: getNode(get().fs, n.id)!.name, path: p(n.id) });
  }
  function emptyBin() {
    const count = binItems(get().fs).length;
    if (!count) return;
    dialog({
      title: "Delete Multiple Items",
      icon: "warning",
      body: count === 1 ? "Are you sure you want to permanently delete this item?" : `Are you sure you want to permanently delete these ${count} items?`,
      buttons: [
        {
          id: "yes",
          label: "Yes",
          primary: true,
          run: () => {
            fsDo({ type: "emptyBin" }, "empty bin", { noUndo: true });
            emit({ type: "emptiedBin", count });
          },
        },
        { id: "no", label: "No" },
      ],
    });
  }

  /* ----- clipboard ----- */

  function copyFiles(ids: string[], mode: "copy" | "cut", source: "explorer" | "desktop") {
    if (!ids.length) return;
    set((s) => ({ ...s, clip: { kind: "files", ids, mode } }));
    emit({ type: mode === "copy" ? "copied" : "cut", source, paths: ids.map((i) => p(i)) });
  }
  function copyText(text: string, source: "notepad" | "explorer" | "outlook", mode: "copy" | "cut" = "copy") {
    set((s) => ({ ...s, clip: { kind: "text", text } }));
    emit({ type: mode === "copy" ? "copied" : "cut", source, text });
  }
  function pasteFiles(folderId: string | undefined, target: "explorer" | "desktop") {
    const s = get();
    if (!folderId || !s.clip || s.clip.kind !== "files") return;
    const clip = s.clip;
    const fromPaths = clip.ids.map((i) => p(i));
    const names = clip.ids.map((i) => getNode(s.fs, i)?.name ?? "");
    const run = (onClash?: "replace" | "skip" | "keepBoth") => {
      const r = fsDo({ type: clip.mode === "copy" ? "copy" : "move", ids: clip.ids, to: folderId, onClash, now: now() }, clip.mode === "copy" ? "copy" : "move", { quiet: true });
      if (!r.ok && !r.clashes?.length && r.error) {
        dialog({ title: "File Explorer", icon: "error", body: r.error, buttons: [{ id: "ok", label: "OK", primary: true }] });
        return;
      }
      if (r.ok) {
        emit({ type: "pasted", target, paths: r.ids.map((i) => p(i)), to: p(folderId), mode: clip.mode });
        if (clip.mode === "cut") {
          r.ids.forEach((i, k) => emit({ type: "moved", name: names[k] ?? "", from: fromPaths[k] ?? "", to: p(folderId), path: p(i), how: "paste" }));
          set((x) => ({ ...x, clip: null }));
        }
      } else if (r.clashes?.length) {
        clashDialog(r.clashes, p(folderId), run);
      }
    };
    run();
  }
  function clashDialog(names: string[], to: string, run: (c: "replace" | "skip" | "keepBoth") => void) {
    dialog({
      title: "Replace or Skip Files",
      icon: "question",
      heading: `The destination has ${names.length === 1 ? "a file" : `${names.length} files`} with the same name`,
      body: `${names.join(", ")} is already in ${to.split("/").pop()}.`,
      buttons: [
        { id: "replace", label: "Replace the file in the destination", run: () => run("replace") },
        { id: "skip", label: "Skip this file", run: () => run("skip") },
        { id: "both", label: "Keep both", primary: true, run: () => run("keepBoth") },
      ],
    });
  }

  /** Drag-and-drop of files onto a folder (Ctrl held copies). */
  function dropFiles(ids: string[], folderId: string, copy: boolean) {
    const fs = get().fs;
    const target = getNode(fs, folderId);
    if (!target) return;
    if (folderId === BIN) {
      deleteItems(ids);
      emit({ type: "dragged", what: ids.map((i) => getNode(get().fs, i)?.name ?? "").join(", "), to: "Recycle Bin" });
      return;
    }
    const names = ids.map((i) => getNode(fs, i)?.name ?? "");
    const fromPaths = ids.map((i) => p(i));
    const run = (onClash?: "replace" | "skip" | "keepBoth") => {
      const r = fsDo({ type: copy ? "copy" : "move", ids, to: folderId, onClash, now: now() }, copy ? "copy" : "move", { quiet: true });
      if (r.ok) {
        emit({ type: "dragged", what: names.join(", "), to: p(folderId) });
        r.ids.forEach((i, k) => {
          if (fromPaths[k] === p(i)) return;
          emit({ type: "moved", name: names[k] ?? "", from: fromPaths[k] ?? "", to: p(folderId), path: p(i), how: copy ? "copy" : "drag" });
        });
      } else if (r.clashes?.length) clashDialog(r.clashes, p(folderId), run);
      else if (r.error) dialog({ title: copy ? "Copy" : "Move", icon: "error", body: r.error, buttons: [{ id: "ok", label: "OK", primary: true }] });
    };
    run();
  }

  function undoFs() {
    const s = get();
    const last = s.fsUndo[s.fsUndo.length - 1];
    if (!last) return;
    set((x) => ({ ...x, fs: last.fs, fsUndo: x.fsUndo.slice(0, -1) }));
    emit({ type: "undone", app: "explorer", what: last.what });
  }

  function setSort(id: string, key: SortKey, dir?: "asc" | "desc") {
    patchApp<ExplorerState>(id, (ex) => ({
      ...ex,
      sort: { key, dir: dir ?? (ex.sort.key === key ? (ex.sort.dir === "asc" ? "desc" : "asc") : key === "modified" || key === "size" ? "desc" : "asc") },
    }));
    const ex = exOf(id);
    if (ex?.kind === "explorer") emit({ type: "explorerSorted", windowId: id, key: ex.sort.key, dir: ex.sort.dir, path: locPath(get().fs, curLoc(id)) });
  }
  function setView(id: string, view: ExplorerState["view"]) {
    patchApp<ExplorerState>(id, (ex) => ({ ...ex, view }));
  }
  function toggleDetailsPane(id: string) {
    patchApp<ExplorerState>(id, (ex) => ({ ...ex, detailsPane: !ex.detailsPane }));
  }
  function search(id: string, q: string) {
    patchTab(id, (t) => ({ ...t, search: q, selection: [] }));
    if (q.trim()) emit({ type: "searched", where: "explorer", query: q, windowId: id });
  }

  /* ----- Notepad ----- */

  const npTab = (id: string, tabId?: string): NoteTab | undefined => {
    const np = npOf(id);
    if (!np || np.kind !== "notepad") return undefined;
    return tabId ? np.tabs.find((t) => t.id === tabId) : np.tabs[np.active];
  };
  const setDoc = (id: string, tabId: string, doc: NoteDoc) => {
    patchApp<NotepadState>(id, (np) => ({ ...np, tabs: np.tabs.map((t) => (t.id === tabId ? { ...t, doc } : t)) }));
    const np = npOf(id);
    const active = np?.tabs[np.active];
    if (active) wm({ type: "setTitle", id, title: `${active.doc.name} - Notepad` });
  };

  function docDo(id: string, action: DocAction, tabId?: string) {
    const tab = npTab(id, tabId);
    if (!tab) return;
    const before = tab.doc;
    const after = docReducer(before, action);
    if (after === before) {
      if (action.type === "undo" || action.type === "redo") {
        // Nothing to undo: the log records the attempt so checks can say so.
        emit({ type: action.type === "undo" ? "undone" : "redone", app: "notepad", windowId: id, text: before.text, before: before.text });
      }
      return;
    }
    setDoc(id, tab.id, after);
    if (action.type === "undo" || action.type === "redo") {
      emit({ type: action.type === "undo" ? "undone" : "redone", app: "notepad", windowId: id, text: after.text, before: before.text });
    } else if (after.text !== before.text) {
      const { inserted, removed } = diff(before.text, after.text);
      emit({ type: "typed", windowId: id, text: after.text, inserted, removed });
    }
  }
  function npCopy(id: string, cut = false) {
    const tab = npTab(id);
    if (!tab) return;
    const t = selectedText(tab.doc);
    if (!t) return;
    copyText(t, "notepad", cut ? "cut" : "copy");
    if (cut) docDo(id, { type: "deleteSel", kind: "cut", now: now() });
  }
  function npPaste(id: string) {
    const clip = get().clip;
    let text = "";
    if (clip?.kind === "text") text = clip.text;
    else if (clip?.kind === "files") text = clip.ids.map((i) => getNode(get().fs, i)?.name ?? "").join("\n");
    if (!text) return;
    docDo(id, { type: "insert", text, kind: "paste", now: now() });
    emit({ type: "pasted", target: "notepad", text });
  }
  function npTimeDate(id: string) {
    const d = new Date(now());
    const pad = (x: number) => String(x).padStart(2, "0");
    docDo(id, { type: "insert", text: `${pad(d.getHours())}:${pad(d.getMinutes())} ${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`, kind: "paste", now: now() });
  }
  function npNewTab(id: string) {
    patchApp<NotepadState>(id, (np) => ({ ...np, tabs: [...np.tabs, { id: uid("nt"), doc: newDoc() }], active: np.tabs.length }));
    wm({ type: "setTitle", id, title: "Untitled - Notepad" });
  }
  function npSwitchTab(id: string, index: number) {
    patchApp<NotepadState>(id, (np) => ({ ...np, active: index }));
    const t = npOf(id)?.tabs[index];
    if (t) wm({ type: "setTitle", id, title: `${t.doc.name} - Notepad` });
  }
  function npCloseTab(id: string, tabId: string) {
    const np = npOf(id);
    const tab = np?.tabs.find((t) => t.id === tabId);
    if (!np || !tab) return;
    if (isDirty(tab.doc)) {
      patchApp<NotepadState>(id, (n) => ({ ...n, closing: tabId, prompt: { tabId }, active: n.tabs.indexOf(tab) }));
      return;
    }
    removeNoteTab(id, tabId);
  }
  function removeNoteTab(id: string, tabId: string) {
    const np = npOf(id);
    if (!np) return;
    if (np.tabs.length === 1) return closeWin(id, true);
    patchApp<NotepadState>(id, (n) => {
      const tabs = n.tabs.filter((t) => t.id !== tabId);
      return { ...n, tabs, active: Math.min(n.active, tabs.length - 1) };
    });
    const t = npOf(id)!.tabs[npOf(id)!.active];
    wm({ type: "setTitle", id, title: `${t.doc.name} - Notepad` });
  }
  function npSetting(id: string, patch: Partial<Pick<NotepadState, "zoom" | "wrap" | "statusBar">>) {
    patchApp<NotepadState>(id, (np) => ({ ...np, ...patch, zoom: Math.max(10, Math.min(500, patch.zoom ?? np.zoom)) }));
  }

  /** Ctrl+S: save in place if the file exists, otherwise Save As. */
  function npSave(id: string, tabId?: string): boolean {
    const tab = npTab(id, tabId);
    if (!tab) return false;
    const fs = get().fs;
    const node = tab.doc.fileId ? getNode(fs, tab.doc.fileId) : undefined;
    if (node && !isInBin(fs, node.id)) {
      const r = fsDo({ type: "updateFile", id: node.id, content: tab.doc.text, now: now() }, "save", { noUndo: true });
      if (r.ok) {
        setDoc(id, tab.id, docReducer(tab.doc, { type: "saved", fileId: node.id, name: node.name }));
        emit({ type: "saved", path: p(node.id), name: node.name, folder: node.parent ? p(node.parent) : "", content: tab.doc.text, replaced: true, via: "save" });
        afterSaved(id);
        return true;
      }
    }
    openFileDialog(id, "save", tab.id);
    return false;
  }

  function openFileDialog(id: string, mode: "save" | "open", tabId?: string) {
    const tab = npTab(id, tabId);
    if (!tab) return;
    const fs = get().fs;
    const node = tab.doc.fileId ? getNode(fs, tab.doc.fileId) : undefined;
    const folder = node?.parent && !isInBin(fs, node.id) ? node.parent : knownFolderId(fs, "Documents") ?? ROOT;
    const fd: FileDialog = {
      mode,
      ownerId: id,
      tabId: tab.id,
      folder,
      history: [folder],
      index: 0,
      fileName: mode === "save" ? suggestedName(tab.doc) : "",
      type: "txt",
      selection: null,
      confirm: null,
      error: null,
      renaming: null,
      search: "",
    };
    closeTransient();
    set((s) => ({ ...s, fileDialog: fd }));
  }
  const patchFd = (fn: (f: FileDialog) => FileDialog) => set((s) => (s.fileDialog ? { ...s, fileDialog: fn(s.fileDialog) } : s));
  function fdNavigate(folder: string, push = true) {
    patchFd((f) => {
      const history = push ? [...f.history.slice(0, f.index + 1), folder] : f.history;
      return { ...f, folder, history, index: push ? history.length - 1 : f.index, selection: null, search: "" };
    });
  }
  function fdHistory(delta: number) {
    const f = get().fileDialog;
    if (!f) return;
    const index = f.index + delta;
    if (index < 0 || index >= f.history.length) return;
    patchFd((x) => ({ ...x, index, folder: x.history[index], selection: null }));
  }
  function fdUp() {
    const f = get().fileDialog;
    if (!f) return;
    const n = getNode(get().fs, f.folder);
    if (n?.parent && n.parent !== ROOT) fdNavigate(n.parent);
    else if (n && n.parent === ROOT) fdNavigate(ROOT);
  }
  function fdSelect(itemId: string | null) {
    const f = get().fileDialog;
    if (!f) return;
    const n = itemId ? getNode(get().fs, itemId) : undefined;
    patchFd((x) => ({ ...x, selection: itemId, fileName: n && n.kind === "file" ? n.name : x.fileName }));
    if (n) emit({ type: "selected", where: "saveas", paths: [p(n.id)] });
  }
  function fdSetName(name: string) {
    patchFd((x) => ({ ...x, fileName: name, error: null }));
  }
  function fdSetType(type: FileDialog["type"]) {
    patchFd((x) => ({ ...x, type }));
  }
  function fdNewFolder() {
    const f = get().fileDialog;
    if (!f || f.folder === ROOT) return;
    const r = fsDo({ type: "createFolder", parent: f.folder, now: now() }, "new folder");
    if (r.ok) {
      const n = getNode(get().fs, r.ids[0])!;
      emit({ type: "createdFolder", name: n.name, path: p(n.id), folder: p(f.folder) });
      patchFd((x) => ({ ...x, selection: n.id, renaming: n.id }));
    }
  }
  function fdRename(itemId: string, name: string) {
    patchFd((x) => ({ ...x, renaming: null }));
    const n = getNode(get().fs, itemId);
    if (!n || n.name === name) return;
    const r = fsDo({ type: "rename", id: itemId, name, now: now() }, "rename");
    if (r.ok) emit({ type: "renamed", from: n.name, to: name.trim(), path: p(itemId), folder: n.parent ? p(n.parent) : "" });
  }
  function fdCancel() {
    const f = get().fileDialog;
    set((s) => ({ ...s, fileDialog: null }));
    if (f?.purpose) {
      if (f.purpose.kind === "excelSave") excel.patch(f.ownerId, (x) => ({ ...x, closing: false }));
      if (f.purpose.kind === "wordSave") word.patch(f.ownerId, (x) => ({ ...x, closing: false }));
      focusWin(f.ownerId);
      return;
    }
    if (f) {
      // Cancelling Save As while closing keeps the window open.
      patchApp<NotepadState>(f.ownerId, (np) => ({ ...np, closing: null }));
      focusWin(f.ownerId);
    }
  }
  /** Save (or Open) pressed. Returns an error string when refused. */
  function fdCommit(replace = false): string | null {
    const f = get().fileDialog;
    if (!f) return "No dialog";
    const fs = get().fs;
    let name = f.fileName.trim();
    // A typed folder name opens that folder, as in Windows.
    const asFolder = childrenOf(fs, f.folder).find((n) => n.kind === "folder" && n.name.toLowerCase() === name.toLowerCase());
    if (asFolder) {
      fdNavigate(asFolder.id);
      patchFd((x) => ({ ...x, fileName: "" }));
      return null;
    }
    if (f.mode === "open") {
      const hit = childrenOf(fs, f.folder).find((n) => n.kind === "file" && n.name.toLowerCase() === name.toLowerCase());
      if (!hit) {
        patchFd((x) => ({ ...x, error: `${name || "That file"} can't be found. Check the file name and try again.` }));
        return "not found";
      }
      set((s) => ({ ...s, fileDialog: null }));
      if (f.purpose?.kind === "attach") {
        mail.attachNode(f.purpose.winId, hit.id);
        focusWin(f.ownerId);
        return null;
      }
      if (f.purpose?.kind === "teamsAttach") {
        teams.attachNode(f.purpose.winId, f.purpose.box, hit.id);
        focusWin(f.ownerId);
        return null;
      }
      if (f.purpose?.kind === "excelPicture") {
        excel.insertPicture(f.purpose.winId, hit.id);
        focusWin(f.ownerId);
        return null;
      }
      if (f.purpose?.kind === "webUpload") {
        edge.webUploaded(f.purpose.winId, hit.id);
        focusWin(f.ownerId);
        return null;
      }
      if (f.purpose?.kind === "edgeUpload") {
        edge.fileChosen(f.purpose.winId, f.purpose.tabId, hit.id);
        focusWin(f.ownerId);
        return null;
      }
      if (f.purpose?.kind === "wordPicture") {
        word.insertPicture(f.purpose.winId, hit.id);
        focusWin(f.ownerId);
        return null;
      }
      if (f.purpose?.kind === "wordOpen") {
        const e = extOf(hit.name);
        if (e === "docx" || e === "dotx" || e === "doc") {
          emit({ type: "fileOpened", path: p(hit.id), name: hit.name, app: "word" });
          word.openFile(hit.id, f.purpose.winId, true);
        } else openItem(hit.id);
        return null;
      }
      if (f.purpose?.kind === "excelOpen") {
        emit({ type: "fileOpened", path: p(hit.id), name: hit.name, app: "excel" });
        excel.openFile(hit.id, f.purpose.winId);
        return null;
      }
      if (!isTextFile(hit)) {
        openItem(hit.id);
        return null;
      }
      const tab = npTab(f.ownerId, f.tabId);
      if (tab && !tab.doc.text && !tab.doc.fileId) {
        setDoc(f.ownerId, tab.id, newDoc(hit.content ?? "", hit.name, hit.id));
        emit({ type: "fileOpened", path: p(hit.id), name: hit.name, app: "notepad" });
      } else {
        patchApp<NotepadState>(f.ownerId, (np) => ({ ...np, tabs: [...np.tabs, { id: uid("nt"), doc: newDoc(hit.content ?? "", hit.name, hit.id) }], active: np.tabs.length }));
        wm({ type: "setTitle", id: f.ownerId, title: `${hit.name} - Notepad` });
        emit({ type: "fileOpened", path: p(hit.id), name: hit.name, app: "notepad" });
      }
      focusWin(f.ownerId);
      return null;
    }
    if (!name || name === ".txt") {
      patchFd((x) => ({ ...x, error: "Type a name for the file in the File name box." }));
      return "empty";
    }
    if (f.folder === ROOT) {
      patchFd((x) => ({ ...x, error: "You can't save here. Choose a folder such as Documents." }));
      return "root";
    }
    if (f.purpose?.kind === "saveAttachment") {
      const p0 = f.purpose;
      const file = mail.attachmentFile(p0.msgId, p0.attId, p0.winId);
      if (!file) return "gone";
      const want = extOf(file.name);
      if (want && extOf(name) !== want) name = `${name}.${want}`;
      const r = applyFs(fs, { type: "writeFile", parent: f.folder, name, content: file.content, bytes: file.bytes, replace, now: now() });
      if (!r.ok) {
        if (r.clashes?.length) {
          patchFd((x) => ({ ...x, confirm: { name: r.clashes![0] } }));
          return "clash";
        }
        patchFd((x) => ({ ...x, error: r.error ?? "That name can't be used." }));
        return r.error ?? "error";
      }
      set((s) => ({ ...s, fs: r.fs, fsUndo: [...s.fsUndo, { fs, what: "save" }].slice(-30), fileDialog: null }));
      mail.attachmentSaved(p0.msgId, getNode(get().fs, r.ids[0])!.name, get().fs, r.ids[0]);
      focusWin(f.ownerId);
      return null;
    }
    if (f.purpose?.kind === "excelPdf") {
      if (extOf(name) !== "pdf") name = `${name}.pdf`;
      const r = excel.writePdf(f.purpose.winId, f.folder, name, replace);
      if (r === "clash") {
        patchFd((x) => ({ ...x, confirm: { name } }));
        return "clash";
      }
      if (r !== "ok") {
        patchFd((x) => ({ ...x, error: r }));
        return r;
      }
      set((s) => ({ ...s, fileDialog: null }));
      focusWin(f.ownerId);
      return null;
    }
    if (f.purpose?.kind === "wordPdf" || (f.purpose?.kind === "wordSave" && f.type === "pdf")) {
      if (extOf(name) !== "pdf") name = `${name.replace(/.(docx|dotx)$/i, "")}.pdf`;
      const r = word.writePdfFile(f.purpose.winId, f.folder, name, replace);
      if (r === "clash") {
        patchFd((x) => ({ ...x, confirm: { name } }));
        return "clash";
      }
      if (r !== "ok") {
        patchFd((x) => ({ ...x, error: r }));
        return r;
      }
      set((s) => ({ ...s, fileDialog: null }));
      focusWin(f.ownerId);
      return null;
    }
    if (f.purpose?.kind === "wordSave") {
      // Word adds the ending for the type chosen in Save as type.
      const want = f.type === "dotx" ? "dotx" : "docx";
      if (extOf(name) !== want) name = `${name.replace(/.(docx|dotx)$/i, "")}.${want}`;
      const r = word.writeTo(f.purpose.winId, f.folder, name, want, replace, "saveAs");
      if (r === "clash") {
        patchFd((x) => ({ ...x, confirm: { name } }));
        return "clash";
      }
      if (r !== "ok") {
        patchFd((x) => ({ ...x, error: r }));
        return r;
      }
      set((s) => ({ ...s, fileDialog: null }));
      focusWin(f.ownerId);
      return null;
    }
    if (f.purpose?.kind === "excelSave") {
      // Excel adds the ending for the type chosen in Save as type.
      const want = f.type === "csv" ? "csv" : "xlsx";
      if (extOf(name) !== want) name = `${name.replace(/.(xlsx|csv)$/i, "")}.${want}`;
      const r = excel.writeTo(f.purpose.winId, f.folder, name, want, replace, "saveAs");
      if (r === "clash") {
        patchFd((x) => ({ ...x, confirm: { name } }));
        return "clash";
      }
      if (r !== "ok") {
        patchFd((x) => ({ ...x, error: r }));
        return r;
      }
      set((s) => ({ ...s, fileDialog: null }));
      focusWin(f.ownerId);
      return null;
    }
    if (f.type === "txt" && !extOf(name)) name = `${name}.txt`;
    const tab = npTab(f.ownerId, f.tabId);
    if (!tab) return "no tab";
    const r = applyFs(fs, { type: "writeFile", parent: f.folder, name, content: tab.doc.text, replace, now: now() });
    if (!r.ok) {
      if (r.clashes?.length) {
        patchFd((x) => ({ ...x, confirm: { name: r.clashes![0] } }));
        return "clash";
      }
      patchFd((x) => ({ ...x, error: r.error ?? "That name can't be used." }));
      return r.error ?? "error";
    }
    set((s) => ({ ...s, fs: r.fs, fsUndo: [...s.fsUndo, { fs, what: "save" }].slice(-30), fileDialog: null }));
    const node = getNode(get().fs, r.ids[0])!;
    setDoc(f.ownerId, tab.id, docReducer(tab.doc, { type: "saved", fileId: node.id, name: node.name }));
    emit({ type: "saved", path: p(node.id), name: node.name, folder: p(f.folder), content: tab.doc.text, replaced: replace, via: "saveAs" });
    focusWin(f.ownerId);
    afterSaved(f.ownerId);
    return null;
  }
  function fdConfirm(yes: boolean) {
    const f = get().fileDialog;
    if (!f?.confirm) return;
    emit({ type: "replacePrompt", choice: yes ? "yes" : "no", name: f.confirm.name });
    patchFd((x) => ({ ...x, confirm: null }));
    if (yes) fdCommit(true);
  }

  /** Continue a window or tab close that was waiting on a save. */
  function afterSaved(id: string) {
    const np = npOf(id);
    if (!np?.closing) return;
    const closing = np.closing;
    if (closing === "window") {
      const next = np.tabs.find((t) => isDirty(t.doc));
      if (next) patchApp<NotepadState>(id, (n) => ({ ...n, prompt: { tabId: next.id }, active: n.tabs.indexOf(next) }));
      else closeWin(id, true);
    } else {
      patchApp<NotepadState>(id, (n) => ({ ...n, closing: null }));
      removeNoteTab(id, closing);
    }
  }

  function savePrompt(id: string, choice: "save" | "dontSave" | "cancel") {
    const np = npOf(id);
    if (!np?.prompt) return;
    const tab = np.tabs.find((t) => t.id === np.prompt!.tabId);
    emit({ type: "savePrompt", choice, name: tab?.doc.name ?? "Untitled" });
    if (choice === "cancel") {
      patchApp<NotepadState>(id, (n) => ({ ...n, prompt: null, closing: null }));
      return;
    }
    patchApp<NotepadState>(id, (n) => ({ ...n, prompt: null }));
    if (choice === "save" && tab) {
      npSave(id, tab.id);
      return;
    }
    // Don't save: drop this tab's changes and carry on closing.
    if (!tab) return;
    if (np.closing === "window") {
      setDoc(id, tab.id, { ...tab.doc, saved: tab.doc.text });
      afterSaved(id);
    } else {
      patchApp<NotepadState>(id, (n) => ({ ...n, closing: null }));
      removeNoteTab(id, tab.id);
    }
  }

  /* ----- desktop ----- */

  function desktopSelect(ids: string[]) {
    const cur = get().desktop.selection;
    if (ids.join() === cur.join()) return;
    set((s) => ({ ...s, desktop: { ...s.desktop, selection: ids, renaming: null } }));
    if (ids.length) emit({ type: "selected", where: "desktop", paths: ids.map((i) => (i === "bin" ? "Recycle Bin" : i === "thispc" ? "This PC" : p(i))) });
  }
  function desktopOpen(id: string) {
    if (id === "bin") return openExplorer("bin");
    if (id === "thispc") return openExplorer("thispc");
    openItem(id);
  }
  function setIconPos(id: string, col: number, row: number) {
    set((s) => ({ ...s, desktop: { ...s.desktop, positions: { ...s.desktop.positions, [id]: { col, row } } } }));
  }

  /* ----- power ----- */

  function power(action: "lock" | "sleep" | "shutdown" | "restart" | "signIn" | "wake" | "powerOn") {
    closeTransient();
    set((s) => ({ ...s, altTab: null }));
    emit({ type: "power", action });
    const later = (ms: number, fn: () => void) => setTimeout(fn, ms);
    switch (action) {
      case "lock":
        set((s) => ({ ...s, power: "locked" }));
        break;
      case "sleep":
        set((s) => ({ ...s, power: "sleep" }));
        break;
      case "wake":
        set((s) => ({ ...s, power: "locked" }));
        break;
      case "signIn":
        set((s) => ({ ...s, power: "on" }));
        break;
      case "shutdown":
        set((s) => ({ ...s, power: "shuttingDown" }));
        later(2200, () => set((s) => ({ ...s, power: "off", wm: emptyWm(), apps: {}, fileDialog: null, dialogs: [] })));
        break;
      case "restart":
        set((s) => ({ ...s, power: "restarting" }));
        later(2200, () => set((s) => ({ ...s, power: "booting", wm: emptyWm(), apps: {}, fileDialog: null, dialogs: [] })));
        later(4200, () => set((s) => ({ ...s, power: "locked" })));
        break;
      case "powerOn":
        set((s) => ({ ...s, power: "booting" }));
        later(2000, () => set((s) => ({ ...s, power: "locked" })));
        break;
    }
  }

  /** Share from File Explorer or the desktop: files go into a new email,
   * as the Windows share sheet does with Outlook. Folders cannot be sent. */
  function share(ids: string[]) {
    const fs = get().fs;
    const nodes = ids.map((i) => getNode(fs, i)).filter((n): n is FsNode => !!n);
    // A file in OneDrive or a team library: OneDrive's Share box.
    if (nodes.length === 1 && placeOf(fs, nodes[0].id) !== "pc") return cloud.openShare(nodes[0].id, "explorer");
    if (nodes.length && nodes.some((n) => placeOf(fs, n.id) !== "pc")) return info("shareOne");
    if (!nodes.length || nodes.some((n) => n.kind !== "file")) return info("share");
    closeTransient();
    mail.shareFiles(nodes.map((n) => n.id));
  }

  /** OneDrive's "View online": the file's place on the web, in Edge. */
  function viewOnline(id: string) {
    const url = webUrlFor(get().fs, id);
    if (!url) return info("share");
    closeTransient();
    edge.open(url);
  }
  const cloud = createCloudController({
    get,
    set,
    emit,
    now,
    closeTransient,
    copyText: (text) => copyText(text, "explorer"),
    explain: (title, body) => dialog({ title, icon: "info", body, buttons: [{ id: "ok", label: "OK", primary: true }] }),
  });
  const excel = createExcelController({ get, set, emit, now, wm, focusWin, closeWin, closeTransient, info });
  const edge = createEdgeController({ get, set, emit, now, wm, focusWin, closeWin, closeTransient, openItem: (nodeId) => openItem(nodeId) });
  const word = createWordController({
    get,
    set,
    emit,
    now,
    wm,
    focusWin,
    closeWin,
    closeTransient,
    info,
    openPath: (path: string) => {
      const f = findFile(path);
      if (f) openItem(f.id);
    },
  });
  const mail = createMailController({ get, set: setMarked, emit, now, wm, focusWin, closeWin, closeTransient, openNotepadText, openExcelText: (name, content) => excel.openText(name, content), openWordText: (name, content) => word.openText(name, content), openEdgeText, openUrl: (url) => void edge.open(url) });
  const teams = createTeamsController({
    get,
    set: setMarked,
    emit,
    now,
    wm,
    focusWin,
    closeWin,
    closeTransient,
    openPath: (path: string) => {
      const f = findFile(path);
      if (f) openItem(f.id);
    },
  });
  const copilot = createCopilotController({ get, set, emit, now, wm, focusWin, closeTransient });
  const cal = createCalController({ get, set: setMarked, emit, now, wm, focusWin, openOutlook: () => mail.open(), join: (eventId, from) => teams.prejoin(eventId, from) });

  return {
    get,
    set,
    emit,
    mail,
    excel,
    word,
    edge,
    teams,
    copilot,
    cal,
    cloud,
    now,
    share,
    viewOnline,
    openNotepadText,
    // dialogs and chrome
    dialog,
    closeDialog,
    info,
    openMenu,
    closeMenu,
    setFlyout,
    closeTransient,
    toggleStart,
    startQuery,
    startPage,
    // windows
    openApp,
    openExplorer,
    openNotepad,
    focusWin,
    minimise,
    toggleMax,
    snapWin,
    snapAssistPick,
    closeSnapAssist,
    taskbarClick,
    closeWin,
    showDesktop,
    wm,
    altTabStep,
    altTabCommit,
    altTabCancel,
    // explorer
    navigate,
    goHistory,
    goUp,
    refresh,
    newExplorerTab,
    switchExplorerTab,
    closeExplorerTab,
    select,
    selectAll,
    selectInvert,
    openItem,
    startRename,
    commitRename,
    stopRename,
    newFolder,
    newTextFile,
    deleteItems,
    restoreItems,
    emptyBin,
    copyFiles,
    copyText,
    pasteFiles,
    dropFiles,
    undoFs,
    setSort,
    setView,
    toggleDetailsPane,
    search,
    curLoc,
    activeTab,
    // notepad
    docDo,
    npCopy,
    npPaste,
    npTimeDate,
    npNewTab,
    npSwitchTab,
    npCloseTab,
    npSetting,
    npSave,
    openFileDialog,
    fdNavigate,
    fdHistory,
    fdUp,
    fdSelect,
    fdSetName,
    fdSetType,
    fdNewFolder,
    fdRename,
    fdCancel,
    fdCommit,
    fdConfirm,
    savePrompt,
    // desktop and power
    desktopSelect,
    desktopOpen,
    setIconPos,
    power,
    listFolder: (folder: string) => listFolder(get().fs, folder),
  };
}

/** What was inserted and removed between two texts (one contiguous edit). */
export function diff(a: string, b: string): { inserted: string; removed: string } {
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  let j = 0;
  while (j < a.length - i && j < b.length - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
  return { removed: a.slice(i, a.length - j), inserted: b.slice(i, b.length - j) };
}
