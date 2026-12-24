"use client";

/* The Windows 11 simulator. A fixed 1280x720 screen scaled with
 * transform: scale() to the space it is given (never overflowing), with the
 * honest chip and on-screen key-caps underneath at normal size. */

import "./win11.css";
import { memo, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent as RKeyboardEvent, type MutableRefObject, type Ref, type RefObject } from "react";
import { APP_NAMES, PLACEHOLDER_APPS, createController, freshState, locPath, resolveLoc, seedMail, tabItems, type Controller } from "./controller";
import { ensure, restore as restoreNeeds, type Needs } from "./ensure";
import { settlePending, storyTimes } from "./outlook/storyTimes";
import { readWeb } from "./web/webState";
import { readCopilot } from "./copilot/cpState";
import { CopilotApp } from "./copilot/CopilotApp";
import { performCopilot, COPILOT_ACTIONS } from "./copilot/perform";
import { screenOf } from "./screen";
import { Outlook } from "./outlook/Outlook";
import { Excel } from "./excel/Excel";
import { performExcel, EXCEL_ACTIONS } from "./excel/perform";
import { isDirty as xlDirty, type ExcelSnap } from "./excel/xlController";
import { addr as xlAddr } from "./excel/addr";
import { Word } from "./word/Word";
import { Edge } from "./edge/Edge";
import { performEdge, EDGE_ACTIONS } from "./edge/perform";
import { performWord, WORD_ACTIONS } from "./word/perform";
import { isDirty as wdDirty, type WordSnap } from "./word/wdController";
import { performMail, MAIL_ACTIONS } from "./outlook/perform";
import { performTeams, TEAMS_ACTIONS } from "./teams/perform";
import { performShare, SHARE_ACTIONS } from "./sharePerform";
import { Teams, PresenterBar, ScreenShareFrame } from "./teams/TeamsApp";
import { teamsView } from "./teams/view";
import { settleTeamsPending, teamsStoryTimes, type TeamsState } from "./teams/tmState";
import { F, folderName, unreadInbox, type MailState } from "./outlook/mail";
import { SimCtx, useSim, type SimCtxValue } from "./ctx";
import { DragGhost } from "./Dnd";
import { Desktop, Wallpaper, winPath } from "./Desktop";
import { Explorer, propsDialog } from "./Explorer";
import { FileDialog } from "./FileDialog";
import { ShareBox, VersionsBox } from "./ShareBox";
import { BIN, findByPath, isInBin, knownFolderId, pathOf, type SimFs } from "./fs";
import { AppGlyph } from "./icons";
import { isDirty } from "./notepadDoc";
import { Notepad, combo } from "./Notepad";
import { AltTab, Dialogs, Flyouts, MenuLayer, PowerLayer, SnapAssist, Toasts } from "./Overlays";
import { PhonePanel } from "./PhonePanel";
import { StartMenu, Taskbar } from "./Shell";
import { northfieldFs } from "./seed";
import { pasteFrom } from "./outsideClip";
import type { EventInput, ExplorerState, NotepadState, SimEvent, SimHandle, SimState, Win11Event, Win11Seed } from "./types";
import { SCREEN_H, SCREEN_W } from "./wm";
import { Frame } from "./Frame";
import { readPaper } from "./edge/paper";
import { PaperPhoto } from "./edge/PaperView";
import { baseStampOf, buildSeed } from "./office";
import { nextStamp, takeSaved, type OfficeContent, type OfficeStamp } from "./officeStamp";

/** The wallpaper never changes: draw it once. */
const WallpaperOnce = memo(Wallpaper);

export interface Win11Props {
  seed?: Partial<Win11Seed>;
  /** Persists the file system under desk2:<storageKey>. */
  storageKey?: string;
  /** The content the remembered computer is checked against: when any of
   * it has changed since the computer was saved, the simulator starts a
   * fresh one from the new content (officeStamp.ts). */
  office?: OfficeContent;
  onEvent?: (e: SimEvent, h: SimHandle) => void;
  handleRef?: Ref<SimHandle>;
  /** contain: fit inside the parent's width and height. width: fill the
   * width, height follows. Never scrolls. */
  fit?: "contain" | "width";
}

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** A step that starts with something on the practice clipboard (Copilot lessons). */
const clipFor = (needs: Needs | undefined, clip: SimState["clip"]): SimState["clip"] => (needs?.copilot?.clip ? { kind: "text", text: needs.copilot.clip } : clip);

interface Ghost {
  x: number;
  y: number;
  label: string;
  press: boolean;
}

export function Win11({ seed, storageKey, office, onEvent, handleRef, fit = "contain" }: Win11Props) {
  // Built once: useRef(value) would work the value out again on every render,
  // and the seeded computer (with its workbooks) is not cheap to build.
  const seedRef = useRef<Win11Seed>(null as unknown as Win11Seed);
  if (!seedRef.current) seedRef.current = buildSeed(seed);
  const state = useRef<SimState>(null as unknown as SimState);
  /* The stamp of what this computer was built from (officeStamp.ts): the
   * seeded computer underneath, and the content checked against, both as
   * they were when the simulator started. */
  const baseStamp = useRef("");
  const officeAt = useRef(office);
  const stamp = useRef<OfficeStamp | null>(null);
  if (!state.current) {
    const st = freshState(seedRef.current);
    if (storageKey) {
      baseStamp.current = baseStampOf(st);
      stamp.current = nextStamp(null, baseStamp.current, officeAt.current);
    }
    const pc = seedRef.current.needs ? ensure({ fs: st.fs, mail: st.mail, teams: st.teams, web: st.web, copilot: st.copilot }, seedRef.current.needs, Date.now()) : st;
    // A lesson step's emails all come before its clock (see storyTimes).
    const mail = seedRef.current.needs ? storyTimes(pc.mail, Date.now() + st.clockOffset) : pc.mail;
    // And every Teams message too, whether the step runs on a story clock or the real one (see teamsStoryTimes).
    const teams = teamsStoryTimes(pc.teams ?? st.teams, Date.now() + st.clockOffset);
    state.current = { ...st, fs: pc.fs, mail, teams, web: pc.web ?? st.web, copilot: pc.copilot ?? st.copilot, clip: clipFor(seedRef.current.needs, st.clip) };
  }
  const events = useRef<Win11Event[]>([]);
  const auto = useRef(false);
  const onEventRef = useRef(onEvent);
  onEventRef.current = onEvent;
  const [, setTick] = useState(0);
  const [clock, setClock] = useState(() => Date.now() + (state.current?.clockOffset ?? 0));
  const [scale, setScale] = useState(0);
  const scaleRef = useRef(0);
  const fitRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [ghost, setGhost] = useState<Ghost | null>(null);
  const meta = useRef({ down: false, used: false });
  const altTabTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const handleObj = useRef<SimHandle | null>(null);

  const get = useCallback(() => state.current, []);
  const set = useCallback((fn: (s: SimState) => SimState) => {
    const next = fn(state.current);
    if (next === state.current) return;
    state.current = next;
    setTick((n) => n + 1);
  }, []);
  const emit = useCallback((e: EventInput) => {
    const ev = { ...e, t: Date.now(), ...(auto.current ? { auto: true } : {}) } as Win11Event;
    events.current.push(ev);
    if (handleObj.current) onEventRef.current?.(ev as unknown as SimEvent, handleObj.current);
  }, []);
  /* The lesson step the learner is on (SimHandle.stepMark): an answer a send
   * sets off remembers it, so a reload of that step lets it come as usual. */
  const stepMark = useRef<(() => string) | null>(null);
  const ctl = useMemo(() => createController(get, set, emit, () => Date.now() + (state.current?.clockOffset ?? 0), () => stepMark.current?.()), [get, set, emit]);

  /* ----- scaling ----- */

  useLayoutEffect(() => {
    const el = fitRef.current;
    if (!el) return;
    const measure = () => {
      const w = el.clientWidth;
      const bar = el.querySelector<HTMLElement>(".w11-bar")?.offsetHeight ?? 40;
      let k = w / SCREEN_W;
      if (fit === "contain") {
        // With no height to fit into (a parent of height auto), fill the width.
        const h = el.clientHeight - bar - 6;
        if (h > 120) k = Math.min(k, h / SCREEN_H);
      }
      k = Math.max(0.1, k);
      scaleRef.current = k;
      setScale(k);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [fit]);

  const toDesign = useCallback((cx: number, cy: number) => {
    const r = stageRef.current?.getBoundingClientRect();
    const k = scaleRef.current || 1;
    return r ? { x: (cx - r.left) / k, y: (cy - r.top) / k } : { x: 0, y: 0 };
  }, []);
  const scaleFn = useCallback(() => scaleRef.current || 1, []);

  /* ----- clock ----- */

  useEffect(() => {
    const t = setInterval(() => setClock(Date.now() + (state.current?.clockOffset ?? 0)), 15_000);
    return () => clearInterval(t);
  }, []);

  /* ----- storage and seeded windows ----- */

  const storeKey = storageKey ? `desk2:${storageKey}` : null;
  const applyOpen = useCallback(
    (list: string[]) => {
      for (const item of list) {
        const cut = item.indexOf(":");
        const what = cut < 0 ? item : item.slice(0, cut);
        const arg = cut < 0 ? "" : item.slice(cut + 1);
        if (what === "start") ctl.toggleStart(true);
        else if (what === "bin") ctl.openExplorer("bin");
        else if (what === "explorer") ctl.openExplorer(arg ? resolveLoc(ctl.get().fs, arg) ?? "home" : "home");
        else if (what === "edgeKeep") ctl.edge.keep(arg);
        else if (what === "notepad") {
          const n = arg ? findByPath(ctl.get().fs, arg) : undefined;
          ctl.openNotepad(n?.id);
        } else ctl.openApp(what, arg);
      }
    },
    [ctl],
  );
  /* Open the seeded windows once. React runs mount effects twice in
   * development (Strict Mode), which opened every seeded window twice. */
  const seededOnce = useRef(false);
  useEffect(() => {
    if (seededOnce.current) return;
    seededOnce.current = true;
    if (storeKey) {
      try {
        /* A computer whose content has changed since it was saved (or one
         * saved before stamps) is put away here, and the fresh one already
         * built from the new content carries on. Progress is kept elsewhere. */
        const saved = takeSaved<{ fs: SimFs; positions?: SimState["desktop"]["positions"]; mail?: MailState; xl?: ExcelSnap[]; wd?: WordSnap[]; ed?: { urls: string[]; active: number }[]; teams?: TeamsState; web?: unknown; copilot?: unknown }>(window.localStorage, storeKey, baseStamp.current, officeAt.current);
        if (saved) {
          const data = saved.data;
          if (data.fs?.nodes?.root) {
            stamp.current = saved.stamp;
            const mail = data.mail?.v === 1 && Array.isArray(data.mail.messages) ? data.mail : state.current.mail;
            const teams0 = data.teams?.v === 1 && Array.isArray(data.teams.chats) ? data.teams : state.current.teams;
            const needs = seedRef.current.needs;
            const web0 = data.web ? readWeb(data.web) : state.current.web;
            const cp0 = data.copilot ? readCopilot(data.copilot) : state.current.copilot;
            const pc = needs ? ensure({ fs: data.fs, mail, teams: teams0, web: web0, copilot: cp0 }, needs, Date.now()) : { fs: data.fs, mail, teams: teams0, web: web0, copilot: cp0 };
            // Answers still on their way from another step come in now, quietly,
            // and every email is dated before this step's clock (see storyTimes).
            // One sent on this same step (a reload) keeps coming (see stepMark.ts).
            const now = Date.now() + state.current.clockOffset;
            const mark = stepMark.current?.();
            const mailNow = needs ? storyTimes(settlePending(pc.mail, now, (needs.rules ?? []).map((r) => r.id), mark), now) : pc.mail;
            // Teams answers on their way from another step, the same way.
            const settled = needs && pc.teams ? settleTeamsPending(pc.teams, now, (needs.teams?.rules ?? []).map((r) => r.id), mark) : pc.teams;
            // Every Teams message is dated before this step's clock, story or real.
            const teamsNow = settled ? teamsStoryTimes(settled, now) : settled;
            set((s) => ({ ...s, fs: pc.fs, mail: mailNow, teams: teamsNow ?? teams0, web: pc.web ?? web0, copilot: pc.copilot ?? cp0, desktop: { ...s.desktop, positions: data.positions ?? {} } }));
            // Workbooks that were open come back, unsaved changes and all:
            // not when the step asks for a clear desk, and never one whose
            // file the step has just put back as it was (its old window
            // would show the wrong copy).
            const fresh = new Set((needs?.files ?? []).filter((f) => f.fresh).map((f) => f.path));
            const keep = seedRef.current.closeExcel ? [] : (Array.isArray(data.xl) ? data.xl : []).filter((k) => !(k.fileId && data.fs.nodes[k.fileId] && fresh.has(pathOf(data.fs, k.fileId))));
            if (keep.length) ctl.excel.restoreWindows(keep);
            // Documents too, the same way.
            const keepWd = seedRef.current.closeWord ? [] : (Array.isArray(data.wd) ? data.wd : []).filter((k) => !(k.fileId && data.fs.nodes[k.fileId] && fresh.has(pathOf(data.fs, k.fileId))));
            if (keepWd.length) ctl.word.restoreWindows(keepWd);
            if (!seedRef.current.closeEdge && Array.isArray(data.ed) && data.ed.length) ctl.edge.restoreWindows(data.ed);
          }
        }
      } catch {
        /* storage blocked: start fresh */
      }
    }
    const before = new Set(ctl.get().wm.wins.map((w) => w.id));
    applyOpen(seedRef.current.open);
    // A call Jordan was in carries on after a reload.
    ctl.teams.restoreMeeting();
    if (seedRef.current.maximise) {
      // The windows the seed opened, or brought to the front (a workbook already open).
      const st = ctl.get();
      const ids = st.wm.wins.filter((w) => !before.has(w.id) || (w.id === st.wm.focus && seedRef.current.open.length)).map((w) => w.id);
      for (const id of ids) if (!st.wm.wins.find((w) => w.id === id)?.maximised) ctl.wm({ type: "maximise", id });
    }
    // Mount once.
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const s = state.current;
  const persist = useCallback(() => {
    if (!storeKey) return;
    try {
      window.localStorage.setItem(storeKey, JSON.stringify({ v: 1, stamp: stamp.current, fs: state.current.fs, positions: state.current.desktop.positions, mail: state.current.mail, xl: ctl.excel.snapshot(), wd: ctl.word.snapshot(), ed: ctl.edge.snapshot(), web: state.current.web, copilot: state.current.copilot, teams: { ...state.current.teams, meeting: state.current.teams.meeting && { ...state.current.teams.meeting, reactions: [] } } }));
    } catch {
      /* storage full or blocked */
    }
  }, [storeKey, ctl]);
  useEffect(() => {
    if (!storeKey) return;
    const t = setTimeout(persist, 400);
    return () => clearTimeout(t);
  }, [s.fs, s.desktop.positions, s.mail, s.apps, s.wm.wins, s.teams, s.web, s.copilot, storeKey, persist]);
  /* Leaving a step (or the page) inside the 400ms wait used to drop the
   * last change: the next step's simulator then loaded the computer as it
   * was before it. Write it out on the way out instead. */
  useEffect(() => () => persist(), [persist]);
  useEffect(() => {
    if (!storeKey) return;
    window.addEventListener("pagehide", persist);
    return () => window.removeEventListener("pagehide", persist);
  }, [storeKey, persist]);

  /* When a box closes (Save As, a message, a menu) the element that had
   * the keyboard goes with it, and the next key (F12, Ctrl+S) went to the
   * browser. Give the keyboard back to the practice computer, as Windows
   * gives it back to the window underneath. Only on a close, so the page
   * never grabs the keyboard on its own. */
  const boxOpen = !!s.fileDialog || s.dialogs.length > 0 || !!s.menu || Object.values(s.apps).some((a) => (a.kind === "excel" && !!(a.dialog || a.filterMenu)) || (a.kind === "word" && !!a.dialog));
  const wasOpen = useRef(false);
  useEffect(() => {
    if (wasOpen.current && !boxOpen) {
      const a = document.activeElement;
      if (!a || a === document.body || !document.contains(a)) fitRef.current?.focus({ preventScroll: true });
    }
    wasOpen.current = boxOpen;
  }, [boxOpen]);

  /* New mail arriving: seeded answers land a few seconds after sending. */
  const hasPending = s.mail.pending.length > 0;
  useEffect(() => {
    if (!hasPending) return;
    const t = setInterval(() => ctl.mail.tick(), 400);
    return () => clearInterval(t);
  }, [hasPending, ctl]);
  /* Teams answers, the people in a call, and calendar reminders. */
  useEffect(() => {
    const t = setInterval(() => {
      ctl.teams.tick();
      ctl.cal.tickReminders();
      ctl.edge.secure.tick();
    }, 400);
    return () => clearInterval(t);
  }, [ctl]);
  /* A Copilot reply typing out: a quicker beat while one is. */
  const cpTyping = ctl.copilot.typing();
  useEffect(() => {
    if (!cpTyping) return;
    const t = setInterval(() => ctl.copilot.tick(), 60);
    return () => clearInterval(t);
  }, [cpTyping, ctl]);

  /* ----- keyboard ----- */

  /** A Ctrl+V in Excel waiting for the browser's paste event. */
  const pendingPaste = useRef<{ id: string; timer: ReturnType<typeof setTimeout> } | null>(null);
  /** When the practice clipboard last changed, and when the learner last left the page or copied outside the practice computer. */
  const clipAt = useRef(0);
  const outsideAt = useRef(0);

  const runKey = useCallback(
    (e: { key: string; ctrlKey: boolean; shiftKey: boolean; altKey: boolean; metaKey: boolean; target?: EventTarget | null; preventDefault?: () => void }, via: "keyboard" | "keycap") => {
      const st = ctl.get();
      const prevent = () => e.preventDefault?.();
      const k = e.key.toLowerCase();
      const ctrl = e.ctrlKey;
      const el = e.target as HTMLElement | null;
      const inField = !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || !!el.isContentEditable);
      const log = () => ctl.emit({ type: "keyPressed", key: e.key, combo: combo(e), via });

      if (e.altKey && e.key === "Tab") {
        prevent();
        log();
        ctl.altTabStep(e.shiftKey ? -1 : 1);
        return;
      }
      if (e.metaKey && e.key !== "Meta" && e.key !== "OS") {
        meta.current.used = true;
        let done = true;
        if (k === "e") ctl.openExplorer();
        else if (k === "d") ctl.showDesktop();
        else if (k === "l") ctl.power("lock");
        else if ((e.key === "ArrowLeft" || e.key === "ArrowRight") && st.wm.focus) ctl.snapWin(st.wm.focus, e.key === "ArrowLeft" ? "left" : "right", via);
        else if (e.key === "ArrowUp" && st.wm.focus) ctl.wm({ type: "maximise", id: st.wm.focus });
        else if (e.key === "ArrowDown" && st.wm.focus) ctl.minimise(st.wm.focus);
        else done = false;
        if (done) {
          prevent();
          log();
        }
        return;
      }
      if (st.power !== "on") return;
      if (e.key === "Escape") {
        log();
        if (st.altTab) return ctl.altTabCancel();
        if (st.snapAssist) return ctl.closeSnapAssist();
        if (st.menu) return ctl.closeMenu();
        if (st.start.open || st.flyout) return ctl.closeTransient();
        if (st.dialogs.length) {
          const d = st.dialogs[st.dialogs.length - 1];
          return ctl.closeDialog(d.id, d.buttons.find((b) => ["no", "cancel", "ok", "skip"].includes(b.id))?.id);
        }
        if (st.fileDialog) return ctl.fdCancel();
        const ow = st.wm.wins.find((w) => w.id === st.wm.focus && !w.minimised);
        if (ow?.app === "outlook") {
          const ol = ctl.mail.olOf(ow.id);
          if (ol?.prompt) return ctl.mail.closePrompt(ow.id, ol.prompt.buttons.find((b) => ["cancel", "dontSend", "ok"].includes(b.id))?.id);
          if (ol?.preview) return ctl.mail.closePreview(ow.id);
          if (ol?.compose?.suggest) return ctl.mail.setSuggest(ow.id, null);
          if (ol?.newFolder) return ctl.mail.cancelNewFolder(ow.id);
          if (ol?.search.active && !inField) return ctl.mail.clearSearch(ow.id);
        }
        if (ow?.app === "excel") {
          const x = ctl.excel.xlOf(ow.id);
          if (x?.dialog) return ctl.excel.closeDialog(ow.id, x.dialog.kind === "message" ? x.dialog.buttons.find((b) => ["cancel", "no", "ok"].includes(b.id))?.id : undefined);
          if (x?.filterMenu) return ctl.excel.closeFilterMenu(ow.id);
          if (x && !inField && ctl.excel.onKey(ow.id, e, false)) return;
        }
        if (ow?.app === "word") {
          const x = ctl.word.wdOf(ow.id);
          if (x?.dialog) return ctl.word.closeDialog(ow.id, x.dialog.kind === "message" ? x.dialog.buttons.find((b) => ["cancel", "no", "ok"].includes(b.id))?.id : x.dialog.kind === "save" ? "cancel" : undefined);
          const inEd = !!el?.closest?.(".wd-flow, .wd-hf");
          if (x && ctl.word.onKey(ow.id, e, inEd, inField && !inEd)) return;
        }
        ctl.stopRename();
        return;
      }
      // The keyboard is in an open menu: its keys are the menu's (Enter picks the choice).
      if (st.menu && el?.closest?.(".w11-menu")) return;
      {
        const ow = st.wm.wins.find((w) => w.id === st.wm.focus && !w.minimised);
        if (ow?.app === "outlook" && !st.dialogs.length && !st.fileDialog && !st.start.open && !st.menu) {
          if (ctl.mail.onKey(ow.id, e, inField)) {
            prevent();
            log();
            return;
          }
        }
      }
      {
        // Teams: Ctrl+Shift+M mutes and unmutes in a call.
        const tw = st.wm.wins.find((w) => w.id === st.wm.focus && !w.minimised);
        if (tw?.app === "teams" && ctrl && e.shiftKey && k === "m" && st.teams.meeting?.stage === "in") {
          prevent();
          log();
          ctl.teams.toggleMic();
          return;
        }
      }
      {
        const xw = st.wm.wins.find((w) => w.id === st.wm.focus && !w.minimised);
        if (xw?.app === "excel" && !st.dialogs.length && !st.fileDialog && !st.start.open && !st.menu) {
          /* Ctrl+V from the real keyboard: let the browser's paste happen,
           * so text copied outside the practice computer can come in too
           * (the paste listener below picks which clipboard is newer). If
           * no paste arrives, the practice clipboard is pasted as before. */
          const xs = ctl.excel.xlOf(xw.id);
          if (via === "keyboard" && e.preventDefault && ctrl && k === "v" && !e.shiftKey && !e.altKey && !inField && xs && !xs.edit && !xs.dialog && !xs.filterMenu && !xs.backstage && !xs.start) {
            log();
            if (pendingPaste.current) clearTimeout(pendingPaste.current.timer);
            const id = xw.id;
            pendingPaste.current = { id, timer: setTimeout(() => ((pendingPaste.current = null), ctl.excel.paste(id)), 0) };
            return;
          }
          if (ctl.excel.onKey(xw.id, e, inField)) {
            prevent();
            log();
            return;
          }
        }
      }
      {
        // Word: the page is a text box of its own, so its keys come first.
        const ww = st.wm.wins.find((w) => w.id === st.wm.focus && !w.minimised);
        if (ww?.app === "word" && !st.dialogs.length && !st.fileDialog && !st.start.open && !st.menu) {
          const inEditor = !!el?.closest?.(".wd-flow, .wd-hf");
          if (ctl.word.onKey(ww.id, e, inEditor, inField && !inEditor)) {
            prevent();
            log();
            return;
          }
        }
      }
      if (inField) return;
      if (st.dialogs.length) {
        if (e.key === "Enter") {
          prevent();
          const d = st.dialogs[st.dialogs.length - 1];
          ctl.closeDialog(d.id, (d.buttons.find((b) => b.primary) ?? d.buttons[0])?.id);
        }
        return;
      }
      if (st.fileDialog || st.start.open) return;

      const fw = st.wm.wins.find((w) => w.id === st.wm.focus && !w.minimised);
      if (fw?.app === "explorer") {
        const ex = st.apps[fw.id] as ExplorerState;
        const tab = ex.tabs[ex.active];
        const loc = tab.history[tab.index];
        const sel = tab.selection;
        const isFolder = !["home", "gallery", "thispc", "bin"].includes(loc);
        let handled = true;
        if (e.key === "Enter" && sel[0]) ctl.openItem(sel[0], fw.id);
        else if (e.key === "F2" && sel.length === 1) ctl.startRename({ win: fw.id }, sel[0]);
        else if (e.key === "Delete" && sel.length) ctl.deleteItems(sel, { permanent: e.shiftKey });
        else if (ctrl && e.shiftKey && k === "n") ctl.newFolder({ win: fw.id });
        else if (ctrl && e.shiftKey && k === "c" && sel[0]) ctl.copyText(winPath(pathOf(st.fs, sel[0])), "explorer");
        else if (ctrl && k === "c" && sel.length) ctl.copyFiles(sel, "copy", "explorer");
        else if (ctrl && k === "x" && sel.length) ctl.copyFiles(sel, "cut", "explorer");
        else if (ctrl && k === "v" && isFolder) ctl.pasteFiles(loc, "explorer");
        else if (ctrl && k === "a") ctl.selectAll(fw.id);
        else if (ctrl && k === "z") ctl.undoFs();
        else if (ctrl && k === "t") ctl.newExplorerTab(fw.id);
        else if (ctrl && k === "w") ctl.closeExplorerTab(fw.id, ex.active);
        else if ((ctrl && (k === "e" || k === "f")) || e.key === "F3") {
          const box = stageRef.current?.querySelector<HTMLInputElement>(`[data-win="${fw.id}"] .w11-search input`);
          box?.focus();
        } else if (e.key === "Backspace" || (e.altKey && e.key === "ArrowLeft")) ctl.goHistory(fw.id, -1);
        else if (e.altKey && e.key === "ArrowRight") ctl.goHistory(fw.id, 1);
        else if (e.altKey && e.key === "ArrowUp") ctl.goUp(fw.id);
        else if (e.altKey && e.key === "Enter" && sel[0]) propsDialog(ctl, st.fs, sel[0]);
        else if (e.key === "F5") ctl.refresh(fw.id);
        else if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Home" || e.key === "End") {
          const items = tabItems(st, ex, tab);
          if (items.length) {
            const i = sel.length ? items.findIndex((n) => n.id === sel[sel.length - 1]) : -1;
            const j = e.key === "Home" ? 0 : e.key === "End" ? items.length - 1 : Math.max(0, Math.min(items.length - 1, i + (e.key === "ArrowDown" ? 1 : -1)));
            ctl.select(fw.id, items[j].id, e.shiftKey ? "range" : "single");
          }
        } else handled = false;
        if (handled) {
          prevent();
          log();
        }
        return;
      }
      if (!fw) {
        const sel = st.desktop.selection.map((x) => (x.startsWith("link:") ? x.slice(5) : x));
        const desk = knownFolderId(st.fs, "Desktop");
        const files = sel.filter((x) => x !== "bin" && x !== "thispc");
        let handled = true;
        if (e.key === "Enter" && sel[0]) ctl.desktopOpen(sel[0]);
        else if (e.key === "F2" && files.length === 1) ctl.startRename({ desktop: true }, files[0]);
        else if (e.key === "Delete" && files.length) ctl.deleteItems(files, { permanent: e.shiftKey });
        else if (ctrl && k === "c" && files.length) ctl.copyFiles(files, "copy", "desktop");
        else if (ctrl && k === "x" && files.length) ctl.copyFiles(files, "cut", "desktop");
        else if (ctrl && k === "v") ctl.pasteFiles(desk, "desktop");
        else if (ctrl && k === "a") {
          const all = ["bin", ...(desk ? Object.values(st.fs.nodes).filter((n) => n.parent === desk).map((n) => n.id) : [])];
          ctl.desktopSelect(all);
          ctl.emit({ type: "selectAll", app: "desktop" });
        } else if (ctrl && k === "z") ctl.undoFs();
        else handled = false;
        if (handled) {
          prevent();
          log();
        }
      }
    },
    [ctl],
  );

  const onKeyDown = (e: RKeyboardEvent) => {
    if (e.key === "Meta" || e.key === "OS") {
      meta.current = { down: true, used: false };
      return;
    }
    if (e.key === "F5" || ((e.ctrlKey || e.metaKey) && ["s", "o", "p", "f", "e", "a", "z", "y"].includes(e.key.toLowerCase()) && !(e.target as HTMLElement).closest?.("textarea, input, [contenteditable]"))) {
      e.preventDefault();
    }
    // Excel's shortcuts (Ctrl+N, Ctrl+W, Ctrl+D, F5, F12...) belong to Excel, not the browser.
    // While a cell is being edited, Ctrl+A, Ctrl+C and Ctrl+X work on the
    // text, as in Excel: that is how a formula is copied out of the formula bar.
    // Ctrl+V is left to the browser's paste everywhere in Excel, so text copied
    // outside the practice computer can come in (runKey and onPaste decide).
    const textKey = (e.ctrlKey || e.metaKey) && !e.shiftKey && (e.key.toLowerCase() === "v" || (["a", "c", "x"].includes(e.key.toLowerCase()) && !!(e.target as HTMLElement).closest?.(".xl-fbar-input, .xl-editor-input")));
    if (!textKey && (((e.ctrlKey || e.metaKey) && e.key.length === 1) || ["F2", "F4", "F5", "F11", "F12", "PageUp", "PageDown"].includes(e.key) || (e.altKey && e.key === "=")) && (e.target as HTMLElement).closest?.(".xl-win") && !(e.target as HTMLElement).closest?.(".xl-search, .xl-namebox, .xl-combo, .xl-dlg, .xl-fmenu, .xl-bs-saveform, .wd-field")) {
      e.preventDefault();
    }
    // Outlook's own shortcuts would otherwise reload or bookmark the page.
    if ((e.ctrlKey || e.metaKey) && ["r", "n", "q", "u", "f", "s", "d", "enter"].includes(e.key.toLowerCase()) && (e.target as HTMLElement).closest?.(".olk")) {
      e.preventDefault();
    }
    runKey(e, "keyboard");
  };
  /* A text box that took the keyboard can disappear (a cell editor after
   * Enter, a dialog after OK). The keys then land on the page itself: give
   * them back to the simulator if that is where the learner was working. */
  const lastInside = useRef(false);
  const onKeyDownRef = useRef(onKeyDown);
  onKeyDownRef.current = onKeyDown;
  useEffect(() => {
    const down = (e: PointerEvent) => {
      lastInside.current = !!fitRef.current?.contains(e.target as Node);
    };
    const key = (e: KeyboardEvent) => {
      if (e.target !== document.body || !lastInside.current || !fitRef.current) return;
      fitRef.current.focus({ preventScroll: true });
      onKeyDownRef.current({ target: fitRef.current, preventDefault: () => e.preventDefault(), key: e.key, ctrlKey: e.ctrlKey, shiftKey: e.shiftKey, altKey: e.altKey, metaKey: e.metaKey } as unknown as RKeyboardEvent);
    };
    document.addEventListener("pointerdown", down, true);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", down, true);
      document.removeEventListener("keydown", key);
    };
  }, []);
  /* Ctrl+V in Excel waits for the browser's paste (runKey): the real
   * clipboard's text comes in when it is newer than the practice one. */
  useEffect(() => {
    const paste = (e: ClipboardEvent) => {
      const p = pendingPaste.current;
      if (!p) return;
      clearTimeout(p.timer);
      pendingPaste.current = null;
      e.preventDefault();
      const real = e.clipboardData?.getData("text/plain") ?? "";
      const c = ctl.get().clip;
      const from = pasteFrom({ real, practice: c?.kind === "text" ? c.text : null, practiceAt: clipAt.current, outsideAt: outsideAt.current });
      if (from === "outside") ctl.excel.pasteText(p.id, real);
      else ctl.excel.paste(p.id);
    };
    const left = () => {
      outsideAt.current = Date.now();
    };
    const copied = (e: ClipboardEvent) => {
      if (!fitRef.current?.contains(e.target as Node)) outsideAt.current = Date.now();
    };
    document.addEventListener("paste", paste, true);
    document.addEventListener("copy", copied, true);
    document.addEventListener("cut", copied, true);
    window.addEventListener("blur", left);
    return () => {
      document.removeEventListener("paste", paste, true);
      document.removeEventListener("copy", copied, true);
      document.removeEventListener("cut", copied, true);
      window.removeEventListener("blur", left);
      if (pendingPaste.current) clearTimeout(pendingPaste.current.timer);
    };
  }, [ctl]);
  useEffect(() => {
    if (s.clip) clipAt.current = Date.now();
  }, [s.clip]);
  const onKeyUp = (e: RKeyboardEvent) => {
    if ((e.key === "Meta" || e.key === "OS") && meta.current.down) {
      const used = meta.current.used;
      meta.current = { down: false, used: false };
      if (!used && ctl.get().power === "on") {
        ctl.emit({ type: "keyPressed", key: "Meta", combo: "Windows", via: "keyboard" });
        ctl.toggleStart();
      }
    }
    if (e.key === "Alt" && ctl.get().altTab) ctl.altTabCommit();
  };

  const keycap = (which: "windows" | "alttab" | "lock" | "left" | "right") => {
    if (ctl.get().power !== "on" && which !== "lock") return;
    if (which === "left" || which === "right") {
      ctl.emit({ type: "keyPressed", key: which === "left" ? "ArrowLeft" : "ArrowRight", combo: which === "left" ? "Win+ArrowLeft" : "Win+ArrowRight", via: "keycap" });
      const f = ctl.get().wm.focus;
      if (f) ctl.snapWin(f, which, "keycap");
      else ctl.info("snapNothing");
    } else if (which === "windows") {
      ctl.emit({ type: "keyPressed", key: "Meta", combo: "Windows", via: "keycap" });
      ctl.toggleStart();
    } else if (which === "lock") {
      ctl.emit({ type: "keyPressed", key: "l", combo: "Win+L", via: "keycap" });
      ctl.power("lock");
    } else {
      ctl.emit({ type: "keyPressed", key: "Tab", combo: "Alt+Tab", via: "keycap" });
      ctl.altTabStep(1);
      if (altTabTimer.current) clearTimeout(altTabTimer.current);
      altTabTimer.current = setTimeout(() => ctl.altTabCommit(), 1400);
    }
    fitRef.current?.focus({ preventScroll: true });
  };

  /* ----- generic pointer events for the log ----- */

  const simTarget = (t: EventTarget | null) => (t as HTMLElement | null)?.closest?.("[data-sim]")?.getAttribute("data-sim") ?? null;

  /* ----- the handle ----- */

  const pulse = useCallback((target: string) => {
    const root = fitRef.current;
    if (!root) return;
    const pick = (sel: string) => {
      const all = Array.from(root.querySelectorAll<HTMLElement>(sel)).filter((el) => el.offsetParent !== null || el.closest(".w11-taskbar"));
      if (!all.length) return null;
      const z = (el: HTMLElement) => Number((el.closest(".w11-win") as HTMLElement | null)?.style.zIndex ?? 99999);
      return all.sort((a, b) => z(b) - z(a))[0];
    };
    const esc = (x: string) => x.replace(/"/g, '\\"');
    let el = pick(`[data-sim="${esc(target)}"]`) ?? pick(`[data-sim^="${esc(target)}"]`);
    if (!el) {
      // Point at the way in: the app's taskbar button or the Start button.
      const fallback = target.startsWith("excel") ? "taskbar.excel" : target.startsWith("word") ? "taskbar.word" : target.startsWith("edge") ? "taskbar.edge" : target.startsWith("outlook") ? "taskbar.outlook" : target.startsWith("copilot") ? "taskbar.copilot" : target.startsWith("notepad") || target.startsWith("window.notepad") || target.startsWith("saveas") ? "taskbar.notepad" : target.startsWith("explorer") || target.startsWith("window.explorer") ? "taskbar.explorer" : "taskbar.start";
      el = pick(`[data-sim="${fallback}"]`) ?? pick(`[data-sim="taskbar.start"]`);
    }
    if (!el) return;
    el.dataset.pulse = "false";
    void el.offsetWidth;
    el.dataset.pulse = "true";
    const target2 = el;
    setTimeout(() => {
      if (target2.dataset.pulse === "true") delete target2.dataset.pulse;
    }, 3200);
  }, []);

  const performImpl = usePerform(ctl, fitRef, toDesign, setGhost, auto, runKey);

  const handle = useMemo<SimHandle>(
    () => ({
      events: () => events.current.map((e) => ({ ...e }) as unknown as SimEvent),
      fs: () => state.current.fs,
      mail: () => state.current.mail,
      teams: () => state.current.teams,
      web: () => state.current.web,
      copilot: () => state.current.copilot,
      screen: () => screenOf(state.current),
      now: () => ctl.now(),
      workbook: (pathOrWindowId?: string) => ctl.excel.workbook(pathOrWindowId),
      document: (pathOrWindowId?: string) => ctl.word.document(pathOrWindowId),
      state: () => publicState(state.current),
      pulse,
      perform: performImpl,
      reset: () => {
        if (storeKey) {
          try {
            window.localStorage.removeItem(storeKey);
          } catch {
            /* ignore */
          }
        }
        const fresh = { ...seedRef.current, fs: seed?.fs ?? northfieldFs(), mail: seedMail(seed?.mail) };
        if (storeKey) stamp.current = nextStamp(null, baseStamp.current, officeAt.current);
        const st = freshState(fresh);
        const pc = fresh.needs ? ensure({ fs: st.fs, mail: st.mail, teams: st.teams, web: st.web, copilot: st.copilot }, fresh.needs, Date.now()) : st;
        state.current = { ...st, fs: pc.fs, mail: pc.mail, teams: pc.teams ?? st.teams, web: pc.web ?? st.web, copilot: pc.copilot ?? st.copilot, clip: clipFor(fresh.needs, st.clip) };
        events.current = [];
        setTick((n) => n + 1);
        applyOpen(fresh.open);
      },
      restore: (needs: Needs) => {
        // A draft Send kept back is this step's wrong go: it goes too.
        ctl.mail.dropHeld();
        // A workbook whose file is being put back is closed first, unsaved:
        // its window would otherwise keep showing the old copy.
        const back = new Set((needs.files ?? []).map((f) => f.path));
        for (const w of state.current.wm.wins.filter((x) => x.app === "excel")) {
          const fid = ctl.excel.xlOf(w.id)?.fileId;
          if (fid && state.current.fs.nodes[fid] && back.has(pathOf(state.current.fs, fid))) ctl.closeWin(w.id, true);
        }
        for (const w of state.current.wm.wins.filter((x) => x.app === "word")) {
          const fid = ctl.word.wdOf(w.id)?.fileId;
          if (fid && state.current.fs.nodes[fid] && back.has(pathOf(state.current.fs, fid))) ctl.closeWin(w.id, true);
        }
        // Put back mid-call: the old meeting window goes quietly (closing it
        // the usual way would leave the call), then follows what the step needs.
        const oldMeet = needs.teams?.meeting ? ctl.teams.meetingWinId() : undefined;
        if (oldMeet) {
          ctl.wm({ type: "close", id: oldMeet });
          ctl.set((x) => {
            const apps = { ...x.apps };
            delete apps[oldMeet];
            return { ...x, apps };
          });
        }
        const pc = restoreNeeds({ fs: state.current.fs, mail: state.current.mail, teams: state.current.teams, web: state.current.web, copilot: state.current.copilot }, needs, Date.now());
        const evIds = new Set((needs.events ?? []).map((e) => e.id));
        for (const id of evIds) ctl.cal.forgetReminder(id);
        state.current = { ...state.current, fs: pc.fs, mail: pc.mail, teams: pc.teams ?? state.current.teams, web: pc.web ?? state.current.web, copilot: pc.copilot ?? state.current.copilot, clip: clipFor(needs, state.current.clip), toasts: state.current.toasts.filter((t) => !t.eventId || !evIds.has(t.eventId)) };
        if (needs.teams?.meeting) ctl.teams.restoreMeeting();
        setTick((n) => n + 1);
        persist();
      },
      stepMark: (mark) => {
        stepMark.current = mark;
      },
      answerOnly: (only) => ctl.mail.answerOnly(only),
      holdSend: (check) => ctl.mail.holdSend(check),
      dropHeld: () => ctl.mail.dropHeld(),
    }),
    [pulse, performImpl, storeKey, applyOpen, seed?.fs, seed?.mail, persist, ctl],
  );
  handleObj.current = handle;
  useImperativeHandle(handleRef, () => handle, [handle]);

  /* One clipboard, as on a real computer: text copied the browser's own way
   * (a formula selected in Excel's formula bar, words in a reply) is what
   * Ctrl+V pastes in the practice apps too. Apps that copy for themselves
   * (Notepad, Excel cells) stop the browser's copy, so never come here. */
  const onNativeCopy = (e: { target: EventTarget | null }) => {
    const el = e.target as HTMLElement | null;
    const text = el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement ? el.value.slice(el.selectionStart ?? 0, el.selectionEnd ?? 0) : (window.getSelection()?.toString() ?? "");
    if (text) ctl.set((x) => ({ ...x, clip: { kind: "text", text } }));
  };

  const ctx: SimCtxValue = { ctl, s, toDesign, scale: scaleFn, clock };
  const fw = s.wm.wins;

  return (
    <SimCtx.Provider value={ctx}>
      <div
        ref={fitRef}
        className="w11-fit"
        data-fit={fit}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        onKeyUp={onKeyUp}
        onPointerDown={(e) => {
          const el = e.target as HTMLElement;
          if (!el.closest("input, textarea, select, [tabindex='0'], [contenteditable]")) fitRef.current?.focus({ preventScroll: true });
        }}
        onClickCapture={(e) => {
          const t = simTarget(e.target);
          if (t) emit({ type: "clicked", target: t });
        }}
        onDoubleClickCapture={(e) => {
          const t = simTarget(e.target);
          if (t) emit({ type: "doubleClicked", target: t });
        }}
        onContextMenuCapture={(e) => {
          const t = simTarget(e.target);
          if (t) emit({ type: "rightClicked", target: t });
        }}
        onCopyCapture={onNativeCopy}
        onCutCapture={onNativeCopy}
        style={fit === "width" ? { height: "auto" } : undefined}
      >
        <div className="w11-stagewrap" style={{ width: SCREEN_W * scale, height: SCREEN_H * scale, visibility: scale ? "visible" : "hidden" }}>
          <div className="w11" ref={stageRef} style={{ transform: `scale(${scale || 1})` }}>
            <div className="w11-screen" data-sim="screen" onPointerDown={() => ctl.closeTransient()}>
              <WallpaperOnce />
              <Desktop />
              {fw.map((w) =>
                w.app === "explorer" ? (
                  <Explorer key={w.id} win={w} />
                ) : w.app === "notepad" ? (
                  <Notepad key={w.id} win={w} />
                ) : w.app === "outlook" ? (
                  <Outlook key={w.id} win={w} />
                ) : w.app === "excel" ? (
                  <Excel key={w.id} win={w} />
                ) : w.app === "word" ? (
                  <Word key={w.id} win={w} />
                ) : w.app === "edge" ? (
                  <Edge key={w.id} win={w} />
                ) : w.app === "teams" ? (
                  <Teams key={w.id} win={w} />
                ) : w.app === "copilot" ? (
                  <CopilotApp key={w.id} win={w} />
                ) : (
                  <PlaceholderApp key={w.id} id={w.id} />
                ),
              )}
              <ScreenShareFrame />
              <PresenterBar />
              <Flyouts />
              <Toasts />
              <StartMenu />
              <Taskbar />
              <FileDialog />
              <ShareBox />
              <VersionsBox />
              <Dialogs />
              <MenuLayer />
              <AltTab />
              <SnapAssist />
              <DragGhost />
              <PowerLayer />
              <PhonePanel />
              {ghost && (
                <>
                  <div className="w11-blocker" />
                  <div className="w11-ghostcursor" data-press={ghost.press} style={{ left: ghost.x, top: ghost.y }}>
                    <svg width="22" height="26" viewBox="0 0 22 26" aria-hidden="true">
                      <path d="M2 2v19l5-4.5 3.5 7.5 3-1.4-3.4-7.4H17z" fill="#fff" stroke="#111" strokeWidth="1.4" strokeLinejoin="round" />
                    </svg>
                    {ghost.label && <span className="w11-ghostlabel">{ghost.label}</span>}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
        <div className="w11-bar">
          <span className="w11-chip" data-sim="chip">
            <span className="w11-chip-dot" />
            Practice copy of Windows 11. Nothing here touches your real computer.
          </span>
          <span className="w11-keys">
            <span className="w11-keys-why">Keys your computer keeps for itself:</span>
            <button type="button" className="w11-keycap" data-sim="keys.windows" onClick={() => keycap("windows")}>
              <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true">
                <rect x="2" y="2" width="9.5" height="9.5" fill="#15181e" />
                <rect x="12.5" y="2" width="9.5" height="9.5" fill="#15181e" />
                <rect x="2" y="12.5" width="9.5" height="9.5" fill="#15181e" />
                <rect x="12.5" y="12.5" width="9.5" height="9.5" fill="#15181e" />
              </svg>
              Windows key
            </button>
            <button type="button" className="w11-keycap" data-sim="keys.alttab" onClick={() => keycap("alttab")}>
              Alt + Tab
            </button>
            <button type="button" className="w11-keycap" data-sim="keys.lock" onClick={() => keycap("lock")}>
              Windows + L
            </button>
            <button type="button" className="w11-keycap" data-sim="keys.snapLeft" title="Snap the window in front to the left half" onPointerDown={(x) => x.preventDefault()} onClick={() => keycap("left")}>
              Windows + Left
            </button>
            <button type="button" className="w11-keycap" data-sim="keys.snapRight" title="Snap the window in front to the right half" onPointerDown={(x) => x.preventDefault()} onClick={() => keycap("right")}>
              Windows + Right
            </button>
          </span>
        </div>
      </div>
    </SimCtx.Provider>
  );
}

function PlaceholderApp({ id }: { id: string }) {
  const { s, ctl } = useSim();
  const w = s.wm.wins.find((x) => x.id === id);
  if (!w) return null;
  const key = w.appKey ?? "app";
  const info = PLACEHOLDER_APPS[key];
  const photo = key === "photos" ? (s.apps[id] as { path?: string } | undefined)?.path : undefined;
  if (photo) return <PhotosApp win={w} path={photo} />;
  return (
    <Frame
      win={w}
      bar={(drag, caps) => (
        <div className="w11-titlebar" onPointerDown={drag.onPointerDown} onDoubleClick={drag.onDoubleClick}>
          <div className="w11-titlebar-text">
            <AppGlyph app={key} size={16} />
            {w.title}
          </div>
          {caps}
        </div>
      )}
    >
      <div className="w11-appbody">
        <AppGlyph app={key} size={64} />
        <b style={{ fontSize: 18, fontWeight: 600 }}>{info?.title ?? APP_NAMES[key]}</b>
        <p>{info?.blurb}</p>
        <p style={{ color: "#5d5d5d", fontSize: 13 }}>Today&apos;s practice uses File Explorer and Notepad. You can close this window.</p>
        <button className="w11-btn" data-primary="true" onClick={() => ctl.closeWin(id)}>
          Close
        </button>
      </div>
    </Frame>
  );
}

/** Photos, showing a picture from this PC (a photo of a receipt). The
 *  editing buttons are for show and say what they do. */
function PhotosApp({ win, path }: { win: import("./wm").Win; path: string }) {
  const { s, ctl } = useSim();
  const n = findByPath(s.fs, path);
  const doc = n && n.kind === "file" ? readPaper(n.content) : null;
  return (
    <Frame
      win={win}
      className="w11-photos"
      bar={(drag, caps) => (
        <div className="w11-titlebar w11-photos-bar" onPointerDown={drag.onPointerDown} onDoubleClick={drag.onDoubleClick}>
          <div className="w11-titlebar-text">
            <AppGlyph app="photos" size={16} />
            {win.title}
          </div>
          {caps}
        </div>
      )}
    >
      <div className="w11-photos-body" data-sim="photos.view" data-path={path}>
        <div className="w11-photos-tools">
          {["Zoom in", "Zoom out", "Rotate", "Edit", "Delete"].map((t) => (
            <button key={t} type="button" onClick={() => ctl.info("photosTools")}>
              {t}
            </button>
          ))}
        </div>
        <div className="w11-photos-stage">{doc ? <PaperPhoto doc={doc} sim="photos.photo" /> : <p>This picture could not be opened.</p>}</div>
      </div>
    </Frame>
  );
}

/** A plain snapshot for checks and debugging. */
function publicState(s: SimState) {
  const fs = s.fs;
  return {
    power: s.power,
    startOpen: s.start.open,
    focus: s.wm.focus,
    windows: s.wm.wins.map((w) => ({
      id: w.id,
      app: w.app,
      appKey: w.appKey,
      title: w.title,
      maximised: w.maximised,
      minimised: w.minimised,
      focused: s.wm.focus === w.id,
      bounds: w.bounds,
      z: w.z,
    })),
    clipboard: !s.clip ? null : s.clip.kind === "text" ? { kind: "text", text: s.clip.text } : { kind: "files", mode: s.clip.mode, paths: s.clip.ids.map((i) => pathOf(fs, i)) },
    explorer: Object.entries(s.apps)
      .filter(([, a]) => a.kind === "explorer")
      .map(([id, a]) => {
        const ex = a as ExplorerState;
        const t = ex.tabs[ex.active];
        return { windowId: id, location: locPath(fs, t.history[t.index]), selection: t.selection.map((x) => pathOf(fs, x)), search: t.search, renaming: t.renaming ? pathOf(fs, t.renaming) : null, view: ex.view, sort: ex.sort };
      }),
    notepad: Object.entries(s.apps)
      .filter(([, a]) => a.kind === "notepad")
      .map(([id, a]) => {
        const np = a as NotepadState;
        return {
          windowId: id,
          active: np.active,
          prompt: !!np.prompt,
          tabs: np.tabs.map((t) => ({ name: t.doc.name, text: t.doc.text, unsaved: isDirty(t.doc), path: t.doc.fileId ? pathOf(fs, t.doc.fileId) : null, undoDepth: t.doc.undo.length, redoDepth: t.doc.redo.length })),
        };
      }),
    fileDialog: s.fileDialog ? { mode: s.fileDialog.mode, folder: s.fileDialog.folder === "root" ? "This PC" : pathOf(fs, s.fileDialog.folder), fileName: s.fileDialog.fileName, confirming: !!s.fileDialog.confirm } : null,
    dialogs: s.dialogs.map((d) => ({ title: d.title, body: d.body })),
    outlook: Object.entries(s.apps)
      .filter(([, a]) => a.kind === "outlook")
      .map(([id, a]) => {
        const o = a as Extract<typeof a, { kind: "outlook" }>;
        return {
          windowId: id,
          role: o.role,
          folder: folderName(s.mail, o.folder),
          tab: o.tab,
          open: o.open,
          selection: o.selection,
          search: o.search.active,
          prompt: o.prompt ? { kind: o.prompt.kind, title: o.prompt.title } : null,
          compose: o.compose
            ? {
                id: o.compose.id,
                mode: o.compose.mode,
                to: o.compose.to.map((r) => r.address),
                cc: o.compose.cc.map((r) => r.address),
                bcc: o.compose.bcc.map((r) => r.address),
                subject: o.compose.subject,
                ownBody: o.compose.ownBody,
                attachments: o.compose.attachments.map((x) => x.name),
                typing: o.compose.input,
              }
            : null,
        };
      }),
    excel: Object.entries(s.apps)
      .filter(([, a]) => a.kind === "excel")
      .map(([id, a]) => {
        const x = a as Extract<typeof a, { kind: "excel" }>;
        const sh = x.wb.sheets[x.wb.active];
        const sel = x.sel[sh.id];
        return {
          windowId: id,
          name: x.name,
          path: x.fileId ? pathOf(fs, x.fileId) : null,
          start: x.start,
          dirty: xlDirty(x),
          protectedView: x.protectedView,
          sheet: sh.name,
          active: sel ? xlAddr(sel.active.r, sel.active.c) : "A1",
          editing: x.edit ? x.edit.text : null,
          tab: x.tab,
          backstage: x.backstage,
          dialog: x.dialog ? x.dialog.kind : null,
          zoom: x.zoom,
        };
      }),
    word: Object.entries(s.apps)
      .filter(([, a]) => a.kind === "word")
      .map(([id, a]) => {
        const x = a as Extract<typeof a, { kind: "word" }>;
        return { windowId: id, name: x.name, path: x.fileId ? pathOf(fs, x.fileId) : null, start: x.start, dirty: wdDirty(x), protectedView: x.protectedView, tab: x.tab, backstage: x.backstage, dialog: x.dialog ? x.dialog.kind : null, pane: x.pane, track: x.doc.track, zoom: x.zoom };
      }),
    unreadInbox: unreadInbox(s.mail),
    teams: teamsView(s.teams, s.wm.wins),
    desktopSelection: s.desktop.selection,
    recycleBin: Object.values(fs.nodes)
      .filter((n) => n.parent === BIN)
      .map((n) => n.name),
  };
}

/* ---------- "Do it for me" ---------- */

function usePerform(
  ctl: Controller,
  fitRef: RefObject<HTMLDivElement | null>,
  toDesign: (x: number, y: number) => { x: number; y: number },
  setGhost: (g: Ghost | null | ((g: Ghost | null) => Ghost | null)) => void,
  auto: MutableRefObject<boolean>,
  runKey: (e: { key: string; ctrlKey: boolean; shiftKey: boolean; altKey: boolean; metaKey: boolean }, via: "keyboard" | "keycap") => void,
) {
  return useCallback(
    async (action0: string, arg0?: unknown) => {
      const root = fitRef.current;
      if (!root) return;
      let action = action0;
      let arg = arg0;
      // Opening a workbook the way people do: double-clicking it in File Explorer.
      if ((action === "openWorkbook" && (typeof arg === "string" || (arg as { via?: string })?.via !== "excel")) || (action === "openDocument" && (typeof arg === "string" || (arg as { via?: string })?.via !== "word"))) {
        arg = typeof arg === "string" ? arg : (arg as { path?: string })?.path;
        action = "openFile";
      }
      const find = (sim: string) => {
        const all = Array.from(root.querySelectorAll<HTMLElement>(`[data-sim="${sim.replace(/"/g, '\\"')}"]`));
        const z = (el: HTMLElement) => Number((el.closest(".w11-win") as HTMLElement | null)?.style.zIndex ?? 99999);
        return all.sort((a, b) => z(b) - z(a))[0] ?? null;
      };
      let last = { x: 640, y: 360 };
      const point = async (sim: string, label: string) => {
        await sleep(60);
        const el = find(sim);
        if (el) {
          const r = el.getBoundingClientRect();
          last = toDesign(r.left + Math.min(r.width / 2, 60), r.top + r.height / 2);
        }
        setGhost((g) => ({ x: g?.x ?? 640, y: g?.y ?? 360, label, press: false }));
        await sleep(30);
        setGhost({ ...last, label, press: false });
        await sleep(800);
        setGhost({ ...last, label, press: true });
        await sleep(260);
        return !!el;
      };
      const settle = () => sleep(380);
      const st = () => ctl.get();
      const focusedApp = (app: string) => {
        const wins = st().wm.wins.filter((w) => w.app === app || w.appKey === app).sort((a, b) => b.z - a.z);
        return wins.find((w) => w.id === st().wm.focus) ?? wins[0];
      };
      const ensureExplorer = async () => {
        let w = focusedApp("explorer");
        if (!w) {
          await point("taskbar.explorer", "Opening File Explorer");
          ctl.openExplorer();
          await settle();
          w = focusedApp("explorer");
        } else if (w.minimised || st().wm.focus !== w.id) {
          await point("taskbar.explorer", "Bringing File Explorer to the front");
          ctl.focusWin(w.id);
          await settle();
        }
        return w!.id;
      };
      const ensureNotepad = async () => {
        let w = focusedApp("notepad");
        if (!w) {
          await point("taskbar.start", "Opening the Start menu");
          ctl.toggleStart(true);
          await settle();
          await point("start.app.notepad", "Opening Notepad");
          ctl.openNotepad();
          await settle();
          w = focusedApp("notepad");
        } else if (w.minimised || st().wm.focus !== w.id) {
          await point("taskbar.notepad", "Bringing Notepad to the front");
          ctl.focusWin(w.id);
          await settle();
        }
        return w!.id;
      };
      const goTo = async (winId: string, path: string) => {
        const target = resolveLoc(st().fs, path);
        if (!target) return false;
        const ex = st().apps[winId] as ExplorerState;
        const cur = ex.tabs[ex.active].history[ex.tabs[ex.active].index];
        if (cur === target) return true;
        if (target === "bin" || target === "home" || target === "thispc" || target === "gallery") {
          await point(`explorer.nav.${target === "bin" ? "Home" : target === "home" ? "Home" : target === "thispc" ? "This PC" : "Gallery"}`, target === "bin" ? "Opening the Recycle Bin" : "Opening it");
          ctl.navigate(winId, target);
          await settle();
          return true;
        }
        const parts = pathOf(st().fs, target).split("/");
        await point(`explorer.nav.${parts[0]}`, `Opening ${parts[0]}`);
        const top = findByPath(st().fs, parts[0]);
        if (top) ctl.navigate(winId, top.id);
        await settle();
        for (let i = 1; i < parts.length; i++) {
          await point(`explorer.item.${parts[i]}`, `Opening ${parts[i]}`);
          const n = findByPath(st().fs, parts.slice(0, i + 1).join("/"));
          if (n) ctl.navigate(winId, n.id);
          await settle();
        }
        return true;
      };
      const selectPath = async (winId: string, path: string) => {
        const n = findByPath(st().fs, path);
        if (!n) return null;
        const parent = n.parent === BIN ? "Recycle Bin" : pathOf(st().fs, n.parent ?? "");
        await goTo(winId, parent);
        await point(`explorer.item.${n.name}`, `Selecting ${n.name}`);
        ctl.select(winId, n.id);
        await settle();
        return n;
      };
      const typeInto = async (winId: string, text: string) => {
        for (const ch of text) {
          const np = st().apps[winId] as NotepadState;
          const tab = np.tabs[np.active];
          const c = tab.doc.sel.end;
          const t = tab.doc.text.slice(0, tab.doc.sel.start) + ch + tab.doc.text.slice(c);
          const p = tab.doc.sel.start + ch.length;
          ctl.docDo(winId, { type: "edit", text: t, sel: { start: p, end: p }, now: Date.now() });
          await sleep(70);
        }
      };

      /* Desktop items: the Recycle Bin, or anything in the Desktop folder. */
      const onDesk = (path: string | undefined) => !!path && (path === "Recycle Bin" || path.startsWith("Desktop/"));
      const deskItem = (path: string) => {
        if (path === "Recycle Bin") return { id: "bin", name: "Recycle Bin" };
        const n = findByPath(st().fs, path);
        if (!n) throw new Error(`No desktop item at ${path}`);
        return { id: n.id, name: n.name };
      };
      /* Where an element's middle is, in design pixels. */
      const centreOf = (sim: string) => {
        const el = find(sim);
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { el, ...toDesign(r.left + r.width / 2, r.top + r.height / 2), cx: r.left + r.width / 2, cy: r.top + r.height / 2 };
      };
      const notepadKey = (combo: string, winId: string) => {
        const parts = combo.split("+").map((x) => x.trim());
        const key = parts[parts.length - 1];
        const ctrl = parts.includes("Ctrl");
        const np = st().apps[winId] as NotepadState;
        const doc = np.tabs[np.active].doc;
        const { start, end } = doc.sel;
        const now = Date.now();
        const k = key.toLowerCase();
        if (ctrl && k === "c") ctl.npCopy(winId);
        else if (ctrl && k === "x") ctl.npCopy(winId, true);
        else if (ctrl && k === "v") ctl.npPaste(winId);
        else if (ctrl && k === "z") ctl.docDo(winId, { type: "undo" });
        else if (ctrl && k === "y") ctl.docDo(winId, { type: "redo" });
        else if (ctrl && k === "a") {
          ctl.docDo(winId, { type: "selectAll" });
          ctl.emit({ type: "selectAll", app: "notepad" });
        } else if (key === "End" || key === "Home") {
          const at = key === "Home" ? (ctrl ? 0 : doc.text.lastIndexOf("\n", start - 1) + 1) : ctrl ? doc.text.length : (() => {
            const nl = doc.text.indexOf("\n", end);
            return nl < 0 ? doc.text.length : nl;
          })();
          ctl.docDo(winId, { type: "select", sel: { start: at, end: at } });
        } else if (key === "Backspace" || key === "Delete") {
          if (start !== end) ctl.docDo(winId, { type: "deleteSel", now });
          else if (key === "Backspace" && start > 0) ctl.docDo(winId, { type: "edit", text: doc.text.slice(0, start - 1) + doc.text.slice(start), sel: { start: start - 1, end: start - 1 }, now });
          else if (key === "Delete" && start < doc.text.length) ctl.docDo(winId, { type: "edit", text: doc.text.slice(0, start) + doc.text.slice(start + 1), sel: { start, end: start }, now });
        } else throw new Error(`Notepad does not know the key ${combo}`);
        ctl.emit({ type: "keyPressed", key, combo, via: "keyboard" });
      };

      auto.current = true;
      try {
        const a = (arg ?? {}) as Record<string, string>;
        const str = typeof arg === "string" ? arg : "";
        /* Desktop icons: select, open, drag onto a folder. */
        if ((action === "select" || action === "openItem" || action === "openFile") && onDesk(str || a.path)) {
          const it = deskItem(str || a.path);
          if (action === "select") {
            await point(`desktop.icon.${it.name}`, `Clicking ${it.name} once`);
            ctl.desktopSelect([it.id]);
          } else {
            await point(`desktop.icon.${it.name}`, `Double-clicking ${it.name}`);
            ctl.desktopSelect([it.id]);
            setGhost((g) => (g ? { ...g, press: false } : g));
            await sleep(140);
            setGhost((g) => (g ? { ...g, press: true } : g));
            await sleep(160);
            ctl.desktopOpen(it.id);
          }
          await sleep(450);
          return;
        }
        if (action === "move" && onDesk(a.path) && onDesk(a.to)) {
          const it = deskItem(a.path);
          const to = deskItem(a.to);
          await point(`desktop.icon.${it.name}`, `Pressing and holding on ${it.name}`);
          ctl.desktopSelect([it.id]);
          const from = { ...last };
          const dest = centreOf(`desktop.icon.${to.name}`);
          if (!dest) throw new Error(`No desktop icon ${to.name}`);
          for (let i = 1; i <= 14; i++) {
            setGhost({ x: from.x + ((dest.x - from.x) * i) / 14, y: from.y + ((dest.y - from.y) * i) / 14, label: `Dragging it onto ${to.name}`, press: true });
            await sleep(55);
          }
          await sleep(250);
          setGhost({ x: dest.x, y: dest.y, label: "Letting go", press: false });
          ctl.dropFiles([it.id], to.id, false);
          await sleep(600);
          return;
        }
        /* Right-click a named target: opens its real context menu. */
        if (action === "rightClick") {
          const target = str || a.target;
          const c = centreOf(target);
          if (!c) throw new Error(`Nothing to right-click at ${target}`);
          await point(target, "Right-clicking");
          c.el.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: c.cx, clientY: c.cy, button: 2 }));
          await sleep(1100);
          return;
        }
        /* Select a piece of Notepad's text, visibly, as a drag across it. */
        if (action === "selectText") {
          const w = await ensureNotepad();
          const np = st().apps[w] as NotepadState;
          const doc = np.tabs[np.active].doc;
          const want = str || a.text || "";
          const at = doc.text.indexOf(want);
          if (!want || at < 0) throw new Error(`Notepad has no "${want}" to select`);
          await point("notepad.text", `Selecting ${want}`);
          root.querySelector<HTMLTextAreaElement>('[data-sim="notepad.text"]')?.focus({ preventScroll: true });
          const steps = Math.min(12, want.length);
          for (let i = 1; i <= steps; i++) {
            ctl.docDo(w, { type: "select", sel: { start: at, end: at + Math.round((want.length * i) / steps) } });
            await sleep(60);
          }
          await sleep(450);
          return;
        }
        if (action === "pressKey") {
          const combo = str || a.combo || "";
          const n = focusedApp("notepad");
          if (n && st().wm.focus === n.id && !st().fileDialog && !st().dialogs.length) {
            setGhost({ ...last, label: `Pressing ${combo}`, press: true });
            root.querySelector<HTMLTextAreaElement>('[data-sim="notepad.text"]')?.focus({ preventScroll: true });
            await sleep(650);
            notepadKey(combo, n.id);
            await sleep(400);
            return;
          }
        }
        if (EXCEL_ACTIONS.has(action)) {
          await performExcel(action, arg, { ctl, point, settle, sleep, setGhost, find, st, root, last: () => last, setLast: (p) => (last = p), toDesign });
          await sleep(450);
          return;
        }
        if (EDGE_ACTIONS.has(action)) {
          await performEdge(action, arg, { ctl, point, settle, sleep, setGhost, find, st, root, last: () => last, setLast: (p) => (last = p), toDesign });
          await sleep(450);
          return;
        }
        if (WORD_ACTIONS.has(action)) {
          await performWord(action, arg, { ctl, point, settle, sleep, setGhost, find, st, root, last: () => last, setLast: (p) => (last = p), toDesign });
          await sleep(450);
          return;
        }
        if (TEAMS_ACTIONS.has(action)) {
          await performTeams(action, arg, { ctl, point, settle, sleep, setGhost, find, st, root, last: () => last, setLast: (p) => (last = p), toDesign });
          await sleep(450);
          return;
        }
        if (COPILOT_ACTIONS.has(action)) {
          await performCopilot(action, arg, { ctl, point, settle, sleep, setGhost, find, st, root, last: () => last, setLast: (p) => (last = p), toDesign });
          await sleep(450);
          return;
        }
        if (SHARE_ACTIONS.has(action)) {
          await performShare(action, arg, { ctl, point, settle, sleep, setGhost, find, st, root, last: () => last, setLast: (p) => (last = p), toDesign });
          await sleep(450);
          return;
        }
        if (MAIL_ACTIONS.has(action)) {
          await performMail(action, arg, { ctl, point, settle, sleep, setGhost, find, st, root, last: () => last, setLast: (p) => (last = p), toDesign });
          await sleep(450);
          return;
        }
        switch (action) {
          case "openStart":
            await point("taskbar.start", "Opening the Start menu");
            ctl.toggleStart(true);
            break;
          case "closeStart":
            await point("taskbar.start", "Closing the Start menu");
            ctl.toggleStart(false);
            break;
          case "openApp":
          case "open": {
            const app = str || a.app || "explorer";
            if (app === "explorer") {
              await point("taskbar.explorer", "Opening File Explorer");
              ctl.openExplorer();
            } else {
              if (!st().start.open) {
                await point("taskbar.start", "Opening the Start menu");
                ctl.toggleStart(true);
                await settle();
              }
              await point(`start.app.${app}`, `Opening ${APP_NAMES[app] ?? app}`);
              ctl.openApp(app);
            }
            break;
          }
          case "openExplorer":
          case "navigate": {
            const w = await ensureExplorer();
            if (str || a.path) await goTo(w, str || a.path);
            break;
          }
          case "goBack":
          case "goForward":
          case "goUp": {
            const w = await ensureExplorer();
            const sim = action === "goBack" ? "explorer.back" : action === "goForward" ? "explorer.forward" : "explorer.up";
            await point(sim, action === "goBack" ? "Going back" : action === "goForward" ? "Going forward" : "Going up a folder");
            if (action === "goUp") ctl.goUp(w);
            else ctl.goHistory(w, action === "goBack" ? -1 : 1);
            break;
          }
          case "select": {
            const w = await ensureExplorer();
            if (!(await selectPath(w, str || a.path))) throw new Error(`Nothing at ${str || a.path}`);
            break;
          }
          case "openItem":
          case "openFile": {
            const w = await ensureExplorer();
            const n = await selectPath(w, str || a.path);
            if (!n) throw new Error(`Nothing at ${str || a.path}`);
            setGhost((g) => (g ? { ...g, label: `Double-clicking ${n.name}`, press: true } : g));
            await sleep(300);
            ctl.openItem(n.id, w);
            break;
          }
          case "rename": {
            const w = await ensureExplorer();
            const n = await selectPath(w, a.path);
            if (!n) break;
            if (a.via === "F2") {
              setGhost({ ...last, label: "Pressing F2", press: true });
              await sleep(650);
              runKey({ key: "F2", ctrlKey: false, shiftKey: false, altKey: false, metaKey: false }, "keyboard");
            } else if (a.via === "menu") {
              const c = centreOf(`explorer.item.${n.name}`);
              if (c) c.el.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: c.cx, clientY: c.cy, button: 2 }));
              await settle();
              await point("menu.rename", "Choosing Rename");
              ctl.closeMenu();
              ctl.emit({ type: "menuChosen", menu: "explorer.item", item: "rename" });
              ctl.startRename({ win: w }, n.id);
            } else {
              await point("explorer.rename", "Choosing Rename");
              ctl.startRename({ win: w }, n.id);
            }
            await sleep(500);
            setGhost((g) => (g ? { ...g, label: `Typing ${a.to}`, press: false } : g));
            await sleep(900);
            ctl.commitRename(n.id, a.to);
            break;
          }
          case "delete": {
            const w = await ensureExplorer();
            const n = await selectPath(w, str || a.path);
            if (!n) break;
            await point("explorer.delete", `Deleting ${n.name}`);
            ctl.deleteItems([n.id]);
            break;
          }
          case "restore": {
            const name = str || a.name || a.path;
            const w = await ensureExplorer();
            await goTo(w, "Recycle Bin");
            const n = Object.values(st().fs.nodes).find((x) => x.parent === BIN && (x.name === name || x.name === name.split("/").pop()));
            if (!n) break;
            await point(`explorer.item.${n.name}`, `Selecting ${n.name}`);
            ctl.select(w, n.id);
            await settle();
            await point("explorer.bin.restore", "Restoring it");
            ctl.restoreItems([n.id]);
            break;
          }
          case "emptyBin": {
            const w = await ensureExplorer();
            await goTo(w, "Recycle Bin");
            await point("explorer.bin.empty", "Emptying the Recycle Bin");
            ctl.emptyBin();
            await settle();
            await point("dialog.yes", "Choosing Yes");
            const d = st().dialogs[st().dialogs.length - 1];
            if (d) ctl.closeDialog(d.id, "yes");
            break;
          }
          case "newFolder": {
            const w = await ensureExplorer();
            if (a.in) await goTo(w, a.in);
            await point("explorer.new", "Choosing New");
            ctl.openMenu({ name: "explorer.new", x: last.x - 20, y: last.y + 18, dropdown: true, items: [{ id: "new.folder", label: "Folder", icon: "folder" }, { id: "new.text", label: "Text Document", icon: "text" }] });
            await settle();
            await point("menu.new.folder", "Choosing Folder");
            ctl.closeMenu();
            ctl.newFolder({ win: w }, undefined, a.name || undefined);
            break;
          }
          case "dragItem": {
            const w = await ensureExplorer();
            const n = await selectPath(w, a.path);
            const to = findByPath(st().fs, a.to);
            if (!n || !to) throw new Error(`Cannot drag ${a.path} to ${a.to}`);
            const from = { ...last };
            const dest = centreOf(`explorer.item.${to.name}`) ?? centreOf(`explorer.nav.${to.name}`);
            if (!dest) throw new Error(`No ${to.name} to drop on`);
            setGhost({ ...from, label: `Pressing and holding on ${n.name}`, press: true });
            await sleep(400);
            for (let i = 1; i <= 14; i++) {
              setGhost({ x: from.x + ((dest.x - from.x) * i) / 14, y: from.y + ((dest.y - from.y) * i) / 14, label: `Dragging it onto ${to.name}`, press: true });
              await sleep(55);
            }
            await sleep(250);
            setGhost({ x: dest.x, y: dest.y, label: "Letting go", press: false });
            last = { x: dest.x, y: dest.y };
            ctl.dropFiles([n.id], to.id, false);
            await sleep(400);
            break;
          }
          case "sortBy": {
            const w = await ensureExplorer();
            if (a.in) await goTo(w, a.in);
            const key = (a.key || "modified") as "name" | "modified" | "size" | "type";
            const dir = (a.dir || "desc") as "asc" | "desc";
            await point(`explorer.col.${key}`, `Clicking the ${key === "modified" ? "Date modified" : key} heading`);
            ctl.setSort(w, key);
            await settle();
            const ex = st().apps[w] as ExplorerState;
            if (ex.sort.dir !== dir) {
              await point(`explorer.col.${key}`, "Clicking it again to turn it round");
              ctl.setSort(w, key);
            }
            break;
          }
          case "searchFor": {
            const w = await ensureExplorer();
            if (a.in) await goTo(w, a.in);
            await point("explorer.search", "Clicking the search box");
            let q = "";
            if (!a.query) ctl.search(w, "");
            for (const ch of a.query ?? "") {
              q += ch;
              ctl.search(w, q);
              await sleep(90);
            }
            await settle();
            if (a.open) {
              const n = Object.values(st().fs.nodes).find((x) => x.name === a.open && !isInBin(st().fs, x.id));
              if (!n) throw new Error(`No ${a.open}`);
              await point(`explorer.item.${n.name}`, `Double-clicking ${n.name}`);
              ctl.select(w, n.id);
              ctl.openItem(n.id, w);
            }
            break;
          }
          case "explorerShare": {
            const w = await ensureExplorer();
            /* { path, like }: when nothing is at path, the newest file beside it whose name has `like` in it (a file the learner named) */
            let p: string = str || a.path;
            if (!findByPath(st().fs, p) && typeof a.like === "string") {
              const dir = p.split("/").slice(0, -1).join("/");
              const d = findByPath(st().fs, dir);
              const like = String(a.like).toLowerCase();
              const kin = Object.values(st().fs.nodes)
                .filter((x) => d && x.parent === d.id && x.kind === "file" && x.name.toLowerCase().includes(like))
                .sort((x, y) => y.modified - x.modified)[0];
              if (kin) p = `${dir}/${kin.name}`;
            }
            const n = await selectPath(w, p);
            if (!n) throw new Error(`Nothing at ${str || a.path}`);
            const c = centreOf(`explorer.item.${n.name}`);
            if (c) c.el.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: c.cx, clientY: c.cy, button: 2 }));
            await settle();
            await point("menu.share", "Choosing Share");
            ctl.closeMenu();
            ctl.emit({ type: "menuChosen", menu: "explorer.item", item: "share" });
            ctl.share([n.id]);
            break;
          }
          case "copy":
          case "cut": {
            const w = await ensureExplorer();
            const n = await selectPath(w, str || a.path);
            if (!n) break;
            await point(`explorer.${action}`, action === "copy" ? "Copying it" : "Cutting it");
            ctl.copyFiles([n.id], action, "explorer");
            break;
          }
          case "paste": {
            const w = await ensureExplorer();
            if (str || a.path) await goTo(w, str || a.path);
            await point("explorer.paste", "Pasting it here");
            const ex = st().apps[w] as ExplorerState;
            ctl.pasteFiles(ex.tabs[ex.active].history[ex.tabs[ex.active].index], "explorer");
            break;
          }
          case "move": {
            const w = await ensureExplorer();
            const n = await selectPath(w, a.path);
            if (!n) break;
            await point("explorer.cut", "Cutting it");
            ctl.copyFiles([n.id], "cut", "explorer");
            await goTo(w, a.to);
            await point("explorer.paste", "Pasting it here");
            const to = resolveLoc(st().fs, a.to);
            if (to) ctl.pasteFiles(to, "explorer");
            break;
          }
          case "type": {
            const w = await ensureNotepad();
            await point("notepad.text", "Typing");
            await typeInto(w, str || a.text || "");
            break;
          }
          case "undo":
          case "redo": {
            const n = focusedApp("notepad");
            if (n && st().wm.focus === n.id) {
              await point("notepad.menu.edit", action === "undo" ? "Pressing Ctrl+Z (Undo)" : "Pressing Ctrl+Y (Redo)");
              ctl.docDo(n.id, { type: action });
            } else {
              setGhost({ ...last, label: "Pressing Ctrl+Z (Undo)", press: true });
              await sleep(700);
              ctl.undoFs();
            }
            break;
          }
          case "selectAll": {
            const w = await ensureNotepad();
            await point("notepad.menu.edit", "Pressing Ctrl+A (Select all)");
            ctl.docDo(w, { type: "selectAll" });
            ctl.emit({ type: "selectAll", app: "notepad" });
            break;
          }
          case "save": {
            const w = await ensureNotepad();
            await point("notepad.menu.file", "Pressing Ctrl+S (Save)");
            ctl.npSave(w);
            break;
          }
          case "saveAs": {
            const w = await ensureNotepad();
            if (!st().fileDialog) {
              await point("notepad.menu.file", "Opening the File menu");
              ctl.openMenu({ name: "notepad.file", x: last.x - 10, y: last.y + 16, dropdown: true, items: [{ id: "file.save", label: "Save", shortcut: "Ctrl+S" }, { id: "file.saveAs", label: "Save as", shortcut: "Ctrl+Shift+S" }] });
              await settle();
              await point("menu.file.saveAs", "Choosing Save as");
              ctl.closeMenu();
              ctl.openFileDialog(w, "save");
              await settle();
            }
            const parts = (a.folder || "Documents").split("/");
            await point(`saveas.nav.${parts[0]}`, `Opening ${parts[0]}`);
            const top = findByPath(st().fs, parts[0]);
            if (top) ctl.fdNavigate(top.id);
            await settle();
            for (let i = 1; i < parts.length; i++) {
              await point(`saveas.item.${parts[i]}`, `Opening ${parts[i]}`);
              const n = findByPath(st().fs, parts.slice(0, i + 1).join("/"));
              if (n) ctl.fdNavigate(n.id);
              await settle();
            }
            await point("saveas.filename", "Typing the file name");
            let typed = "";
            for (const ch of a.name ?? "") {
              typed += ch;
              ctl.fdSetName(typed);
              await sleep(55);
            }
            await point("saveas.save", "Choosing Save");
            ctl.fdCommit(false);
            await settle();
            if (st().fileDialog?.confirm) {
              await point("replace.yes", "Choosing Yes to replace it");
              ctl.fdConfirm(true);
            }
            break;
          }
          case "minimise":
          case "maximise":
          case "restore-window":
          case "restoreWindow":
          case "close":
          case "focus": {
            const app = str || a.app || "notepad";
            const w = focusedApp(app);
            if (!w) throw new Error(`${app} is not open`);
            const simApp = w.app === "app" ? w.appKey ?? "app" : w.app;
            if (action === "focus" || ((action === "restoreWindow" || action === "restore-window") && w.minimised)) {
              await point(simApp === "explorer" || simApp === "notepad" ? `taskbar.${simApp}` : `taskbar.app.${simApp}`, `Clicking ${APP_NAMES[simApp] ?? simApp} on the taskbar`);
              ctl.focusWin(w.id);
            } else if (action === "minimise") {
              await point(`window.${simApp}.minimise`, "Minimising");
              ctl.minimise(w.id);
            } else if (action === "close") {
              await point(`window.${simApp}.close`, "Closing");
              ctl.closeWin(w.id);
            } else {
              await point(`window.${simApp}.maximise`, action === "maximise" ? "Maximising" : "Restoring");
              if (action === "maximise" ? !w.maximised : w.maximised) ctl.toggleMax(w.id);
            }
            break;
          }
          case "snapWindow": {
            /* { match: "HP-2318", side: "left" }: the window whose title has `match`, snapped with Windows + Left / Right */
            const side = a.side === "right" ? "right" : "left";
            const match = String(a.match ?? "").toLowerCase();
            const w = ctl.get().wm.wins.filter((x) => !match || x.title.toLowerCase().includes(match)).sort((p, q) => q.z - p.z)[0];
            if (!w) throw new Error(`No window with ${match}`);
            if (ctl.get().wm.focus !== w.id) {
              await point(`window.${w.app}`, "Clicking the window first");
              ctl.focusWin(w.id);
              await settle();
            }
            if (w.snap === side) break;
            await point(side === "left" ? "keys.snapLeft" : "keys.snapRight", `Pressing Windows + ${side === "left" ? "Left" : "Right"}`);
            ctl.emit({ type: "keyPressed", key: side === "left" ? "ArrowLeft" : "ArrowRight", combo: side === "left" ? "Win+ArrowLeft" : "Win+ArrowRight", via: "keycap" });
            ctl.snapWin(w.id, side, "keycap");
            await settle();
            break;
          }
          case "snapAssist": {
            /* { match: "PO 3312" }: choose that window in Snap Assist */
            const match = String(a.match ?? str ?? "").toLowerCase();
            const w = ctl.get().wm.wins.find((x) => x.title.toLowerCase().includes(match));
            if (!w) throw new Error(`No window with ${match}`);
            if (!ctl.get().snapAssist) throw new Error("Snap Assist is not showing");
            await point(`snapassist.${w.id}`, "Choosing it for the other half");
            ctl.snapAssistPick(w.id);
            await settle();
            break;
          }
          case "dragWindow": {
            const w = focusedApp(a.app || "notepad");
            if (!w) break;
            const app = w.app === "app" ? w.appKey ?? "app" : w.app;
            const bar = find(`window.${app}`);
            if (bar) {
              const r = bar.getBoundingClientRect();
              last = toDesign(r.left + r.width / 2, r.top + 16);
            }
            setGhost({ ...last, label: "Dragging the title bar", press: false });
            await sleep(800);
            setGhost({ ...last, label: "Dragging the title bar", press: true });
            const tx = Number(a.x ?? 200);
            const ty = Number(a.y ?? 80);
            const b0 = w.bounds;
            for (let i = 1; i <= 12; i++) {
              const x = b0.x + ((tx - b0.x) * i) / 12;
              const y = b0.y + ((ty - b0.y) * i) / 12;
              ctl.wm({ type: "move", id: w.id, x, y });
              setGhost({ x: x + b0.w / 2, y: y + 16, label: "Dragging the title bar", press: true });
              await sleep(45);
            }
            const fin = ctl.get().wm.wins.find((x) => x.id === w.id)!;
            ctl.emit({ type: "windowMoved", app: w.app, windowId: w.id, x: fin.bounds.x, y: fin.bounds.y });
            break;
          }
          case "altTab": {
            await point("keys.alttab", "Pressing Alt + Tab");
            ctl.emit({ type: "keyPressed", key: "Tab", combo: "Alt+Tab", via: "keycap" });
            ctl.altTabStep(1);
            await sleep(1100);
            ctl.altTabCommit();
            break;
          }
          case "windowsKey": {
            await point("keys.windows", "Pressing the Windows key");
            ctl.emit({ type: "keyPressed", key: "Meta", combo: "Windows", via: "keycap" });
            ctl.toggleStart();
            break;
          }
          case "lock": {
            await point("keys.lock", "Pressing Windows + L");
            ctl.power("lock");
            break;
          }
          case "pressKey": {
            const c = (str || a.combo || "").split("+").map((x) => x.trim());
            const key = c[c.length - 1];
            setGhost({ ...last, label: `Pressing ${str || a.combo}`, press: true });
            await sleep(700);
            runKey({ key: key.length === 1 ? key.toLowerCase() : key, ctrlKey: c.includes("Ctrl"), shiftKey: c.includes("Shift"), altKey: c.includes("Alt"), metaKey: c.includes("Win") }, "keyboard");
            break;
          }
          case "searchStart": {
            if (!st().start.open) {
              await point("taskbar.start", "Opening the Start menu");
              ctl.toggleStart(true);
              await settle();
            }
            await point("start.search", "Typing in the search box");
            let q = "";
            for (const ch of str || a.query || "") {
              q += ch;
              ctl.startQuery(q);
              await sleep(80);
            }
            break;
          }
          case "searchExplorer": {
            const w = await ensureExplorer();
            if (a.in) await goTo(w, a.in);
            await point("explorer.search", "Typing in the search box");
            let q = "";
            for (const ch of str || a.query || "") {
              q += ch;
              ctl.search(w, q);
              await sleep(80);
            }
            break;
          }
          case "showDesktop":
            setGhost({ ...last, label: "Pressing Windows + D", press: true });
            await sleep(600);
            ctl.showDesktop();
            break;
          case "savePrompt": {
            const n = focusedApp("notepad");
            if (!n) break;
            const choice = (str || a.choice || "save") as "save" | "dontSave" | "cancel";
            await point(`prompt.${choice}`, choice === "save" ? "Choosing Save" : choice === "dontSave" ? "Choosing Don't save" : "Choosing Cancel");
            ctl.savePrompt(n.id, choice);
            break;
          }
          default:
            throw new Error(`The simulator cannot "${action}" yet`);
        }
        await sleep(450);
      } finally {
        auto.current = false;
        setGhost(null);
      }
    },
    [ctl, fitRef, toDesign, setGhost, auto, runKey],
  );
}
