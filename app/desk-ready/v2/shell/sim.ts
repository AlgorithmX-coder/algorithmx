/* The small adapter between the Windows 11 simulator (app/desk-ready/v2/win11,
 * built separately) and the Do-it checks.
 *
 * The checks never read the simulator's raw events. They read StepEvent,
 * the shape defined here, and `adaptEvent` maps a raw simulator event onto
 * it. When the simulator's final field names land, only `adaptEvent` (and
 * the pulse targets and perform actions listed in modules/m0Steps.ts) need
 * aligning; every check and its tests stay as they are.
 *
 * Pure: no React, no DOM. Safe to import from tests. */

import type { Needs } from "../win11/ensure";
import type { MailState } from "../win11/outlook/mail";
import type { WorkbookView } from "../win11/excel/state";
import type { TeamsState } from "../win11/teams/tmState";
import type { WebState } from "../win11/web/webState";
import type { CopilotState } from "../win11/copilot/cpState";
import type { ScreenWin } from "../win11/screen";
import type { DocView } from "../win11/word/state";
import type { SendCheck } from "../win11/types";

/* The simulator's agreed interface, copied here so this file compiles
 * before the simulator exists. */
export type SimEvent = { t: number; type: string; [k: string]: unknown };
export type SimFs = unknown;
export interface SimHandle {
  events(): SimEvent[];
  fs(): SimFs;
  /** The mailbox Outlook shows. */
  mail(): MailState;
  /** A workbook: an open Excel window by id, a file by path (the open
   *  window when it is open, otherwise the file), or the front window. */
  workbook?(pathOrWindowId?: string): WorkbookView | null;
  /** A document: an open Word window by id, a file by path (the open
   *  window when it is open, otherwise the file), or the front window. */
  document?(pathOrWindowId?: string): DocView | null;
  /** Teams: chats, channels, status and the meeting. */
  teams?(): TeamsState;
  /** The websites: courier bookings, holiday requests, the leave calendar. */
  web?(): WebState;
  /** Copilot: the chats, prompts and replies. */
  copilot?(): CopilotState;
  screen?(): ScreenWin[];
  /** The lesson clock now (ms). */
  now?(): number;
  state(): unknown;
  pulse(target: string): void;
  perform(action: string, arg?: unknown): Promise<void>;
  reset(): void;
  /** Put back what a step needs (Put this step back to the start). */
  restore(needs: Needs): void;
  /** While set, says which step the learner is on: a colleague's answer
   *  remembers the step it was sent on, so it still pops up after a
   *  reload of that step. Null clears it. */
  stepMark?(mark: (() => string) | null): void;
  /** While set, only the reply rules it names may answer an email sent
   *  in Outlook. Null: any rule may. */
  answerOnly?(only: (() => string[]) | null): void;
  /** While set, Outlook asks before an email goes: a reason keeps it back
   *  with the draft still open. Null clears it. */
  holdSend?(check: SendCheck | null): void;
  /** Clears every draft Send kept back (from its window and from Drafts). */
  dropHeld?(): void;
}
/** The simulator seed: its file system, what is open at the start
 *  ("notepad", "notepad:Documents/Note.txt", "explorer:Documents"), and any
 *  extra desktop shortcuts. */
export interface SimSeed {
  fs?: SimFs;
  open?: string[];
  desktopIcons?: string[];
  /** What the step needs on the ONE remembered practice computer: added
   *  if missing when the step starts, leaving the learner's own work alone
   *  (win11/ensure.ts). Steps that bring needs never pass `fs`. */
  needs?: Needs;
  /** Put away Excel windows left open from before (unsaved), so the step
   *  starts on a clear desk. */
  closeExcel?: boolean;
  /** The same for Word documents left open from before. */
  closeWord?: boolean;
  /** The same for Edge tabs left open from before. */
  closeEdge?: boolean;
  /** Maximise the windows the seed opens. */
  maximise?: boolean;
  /** The lesson clock for the step: this time today ("13:46"). */
  clock?: string;
}

/* The apps the course uses, by the id the checks expect. */
export type AppId = "explorer" | "notepad" | "recycle" | "start" | "browser" | string;

/** What the checks read. `text` on typing events is the WHOLE text in the
 *  box after the change, not just the key pressed. */
export type StepEvent =
  | { type: "opened"; app: AppId; name?: string; path?: string; t: number }
  | { type: "closed"; app: AppId; t: number }
  | { type: "minimised"; app: AppId; t: number }
  | { type: "maximised"; app: AppId; t: number }
  | { type: "restored"; app: AppId; t: number }
  | { type: "focused"; app: AppId; t: number }
  | { type: "typed"; app: AppId; text: string; t: number }
  | { type: "undone"; app: AppId; text: string; t: number }
  | { type: "redone"; app: AppId; text: string; t: number }
  | { type: "copied"; text: string; t: number }
  | { type: "cut"; text: string; t: number }
  | { type: "pasted"; app: AppId; text: string; t: number }
  | { type: "saved"; path: string; name: string; t: number }
  | { type: "selected"; name: string; where?: string; t: number }
  | { type: "moved"; name: string; from: string; to: string; t: number }
  | { type: "navigated"; path: string; t: number }
  | { type: "searched"; query: string; t: number }
  | { type: "contextMenu"; target: string; t: number }
  | { type: "startOpened"; t: number }
  | { type: "keyPressed"; key: string; t: number }
  | { type: "other"; raw: string; t: number };

const str = (v: unknown): string | undefined => (typeof v === "string" ? v : typeof v === "number" ? String(v) : undefined);

/** Forward slashes only, no trailing slash: "Documents/Timesheets". */
export function normPath(p: string): string {
  const back = String.fromCharCode(92);
  return p.split(back).join("/").replace(/\/+$/, "").replace(/^\/+/, "");
}

/** The last part of a path: "Documents/Timesheets" -> "Timesheets". */
export function lastPart(p: string): string {
  const parts = normPath(p).split("/");
  return parts[parts.length - 1] ?? "";
}

/** Map a raw simulator event onto the checks' shape. Reads the agreed
 *  field names first, then the likely alternatives, so a small naming
 *  difference does not break a check. */
export function adaptEvent(e: SimEvent): StepEvent {
  const t = typeof e.t === "number" ? e.t : 0;
  const app = (str(e.app) ?? str(e.appId) ?? str(e.target) ?? str(e.source) ?? "") as AppId;
  const text = str(e.text) ?? str(e.value) ?? str(e.content) ?? "";
  const paths = Array.isArray(e.paths) ? (e.paths as unknown[]).filter((x): x is string => typeof x === "string") : [];
  const path = str(e.path) ?? paths[0] ?? "";
  const name = str(e.name) ?? (path ? lastPart(path) : "");
  switch (e.type) {
    case "opened":
      return { type: "opened", app, name: str(e.name) ?? (path ? lastPart(path) : undefined), path: str(e.path), t };
    /* a file double-clicked in File Explorer or on the desktop */
    case "fileOpened":
      return { type: "opened", app: app || "file", name, path, t };
    case "closed":
    case "minimised":
    case "maximised":
    case "restored":
    case "focused":
      return { type: e.type, app, t };
    /* Notepad's typing events carry no app: it is the only typing box */
    case "typed":
    case "undone":
    case "redone":
      return { type: e.type, app: app || "notepad", text, t };
    /* text here is what was pasted; the whole box arrives as "typed" first */
    case "pasted":
      return { type: "pasted", app, text, t };
    case "copied":
    case "cut":
      return { type: e.type, text: str(e.text) ?? paths.map(lastPart).join(", "), t };
    /* path is the file itself; folder is the folder it went into */
    case "saved":
      return { type: "saved", path: normPath(str(e.folder) ?? path.split("/").slice(0, -1).join("/")), name, t };
    case "selected":
      return { type: "selected", name, where: str(e.where), t };
    case "moved":
      return { type: "moved", name, from: normPath(str(e.from) ?? ""), to: normPath(str(e.to) ?? ""), t };
    case "navigated":
      return { type: "navigated", path: normPath(path), t };
    case "searched":
      return { type: "searched", query: str(e.query) ?? text, t };
    /* the simulator names right-click targets like "desktop.icon.Finance" */
    case "rightClicked":
    case "contextMenu":
    case "contextMenuOpened": {
      const raw = str(e.target) ?? name;
      return { type: "contextMenu", target: raw.replace(/^(desktop\.icon|explorer\.item|explorer\.row)\./, ""), t };
    }
    case "startOpened":
      return { type: "startOpened", t };
    case "keyPressed":
      return { type: "keyPressed", key: str(e.key) ?? "", t };
    default:
      return { type: "other", raw: e.type, t };
  }
}

/** What a check sees: the events since the step began (oldest first),
 *  and, for the Outlook steps, the same events as the simulator sent them
 *  (`raw`, every field kept) with the mailbox and file system as they
 *  are now. Never the page. */
export interface StepCtx {
  events: StepEvent[];
  raw?: SimEvent[];
  mail?: MailState;
  fs?: SimFs;
  /** For the Excel steps: a workbook as Excel has it now (the open window
   *  for a path that is open, otherwise the file on disk). */
  book?: (pathOrWindowId?: string) => WorkbookView | null;
  /** For the Word steps: a document as Word has it now (the open window
   *  for a path that is open, otherwise the file on disk). */
  doc?: (pathOrWindowId?: string) => DocView | null;
  /** For the Teams steps: Teams as it is now (chats, channels, the meeting). */
  teams?: TeamsState;
  /** The websites as they are now: courier bookings, holiday requests. */
  web?: WebState;
  /** Copilot as it is now: the chats, prompts and replies. */
  copilot?: CopilotState;
  /** The lesson clock now (ms). */
  now?: number;
  /** The windows on the screen (snapped, maximised, Edge's addresses). */
  screen?: ScreenWin[];
}

/** pass: the step is done. pending: not yet, optionally with a gentle
 *  nudge. fail: the learner did something that does not count, and
 *  `reason` says exactly why. */
export type CheckResult = { status: "pass"; note?: string } | { status: "pending"; nudge?: string; clear?: boolean } | { status: "fail"; reason: string };

export const pass = (note?: string): CheckResult => ({ status: "pass", note });
export const pending = (nudge?: string): CheckResult => ({ status: "pending", nudge });
/** Not yet, and nothing to say: a nudge still on screen from before is out of date. */
export const quiet = (): CheckResult => ({ status: "pending", clear: true });
export const fail = (reason: string): CheckResult => ({ status: "fail", reason });

/** The text in an app's box after the last change, from the events. */
export function lastText(events: StepEvent[], app: AppId, start = ""): string {
  let text = start;
  for (const e of events) {
    if ((e.type === "typed" || e.type === "undone" || e.type === "redone") && e.app === app) text = e.text;
  }
  return text;
}
