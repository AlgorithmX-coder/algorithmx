/* Shared types for the Windows 11 simulator: the event log, the runtime
 * state the React layer keeps, and the public handle. No React imports
 * beyond types, so checks can import this anywhere. */

import type { SimFs, SortKey } from "./fs";
import type { NoteDoc } from "./notepadDoc";
import type { AppKind, WmState } from "./wm";
import type { Attachment, CloudAccess, ComposeMode, MailSeed, MailState, Person } from "./outlook/mail";
import type { Needs } from "./ensure";
import type { ExcelEvent, ExcelState } from "./excel/state";
import type { Presence, ReactionKind, TFile, TeamsState } from "./teams/tmState";
import type { WordEvent, WordState } from "./word/state";
import type { EdgeEvent, EdgeState } from "./edge/state";
import type { CloudEvent, ShareBoxState, VersionsBoxState } from "./cloudState";
import type { WebEvent, WebState } from "./web/webState";
import type { CopilotState } from "./copilot/cpState";
import type { CopilotWinState } from "./copilot/cpController";

/* ---------- events ---------- */

/** Every event carries a time and, when "Do it for me" caused it, auto. */
interface Base {
  t: number;
  auto?: boolean;
}

export type Win11Event = Base &
  (
    | { type: "opened"; app: AppKind; windowId: string; appKey?: string; path?: string }
    | { type: "closed"; app: AppKind; windowId: string }
    | { type: "minimised" | "maximised" | "restored" | "focused"; app: AppKind; windowId: string }
    | { type: "windowMoved"; app: AppKind; windowId: string; x: number; y: number; snapped?: "max" }
    | { type: "windowResized"; app: AppKind; windowId: string; w: number; h: number }
    /** Snapped to half the screen; "none" when Windows + the other arrow put it back. */
    | { type: "windowSnapped"; app: AppKind; windowId: string; side: "left" | "right" | "none"; via: "keyboard" | "keycap" | "drag" | "assist" }
    /** Notepad text changed by the user. `text` is the whole text now. */
    | { type: "typed"; windowId: string; text: string; inserted: string; removed: string }
    | { type: "undone" | "redone"; app: "notepad" | "explorer"; windowId?: string; text?: string; before?: string; what?: string }
    | { type: "copied" | "cut"; source: "notepad" | "explorer" | "desktop" | "outlook" | "excel" | "copilot"; text?: string; paths?: string[] }
    | { type: "pasted"; target: "notepad" | "explorer" | "desktop" | "outlook" | "excel" | "copilot"; text?: string; paths?: string[]; to?: string; mode?: "copy" | "cut" }
    | { type: "saved"; path: string; name: string; folder: string; content: string; replaced: boolean; via: "save" | "saveAs" }
    | { type: "renamed"; from: string; to: string; path: string; folder: string }
    | { type: "moved"; name: string; from: string; to: string; path: string; how: "drag" | "paste" | "copy" }
    | { type: "deleted"; name: string; path: string; permanent: boolean }
    | { type: "restoredFromBin"; name: string; path: string }
    | { type: "emptiedBin"; count: number }
    | { type: "createdFolder"; name: string; path: string; folder: string }
    | { type: "createdFile"; name: string; path: string; folder: string }
    | { type: "navigated"; windowId: string; location: string; path: string }
    | { type: "selected"; where: "explorer" | "desktop" | "saveas"; paths: string[]; windowId?: string }
    | { type: "fileOpened"; path: string; name: string; app: AppKind | "none" }
    | { type: "startOpened" | "startClosed" }
    | { type: "searched"; where: "start" | "explorer"; query: string; windowId?: string }
    | { type: "keyPressed"; key: string; combo: string; via: "keyboard" | "keycap" }
    | { type: "clicked" | "doubleClicked" | "rightClicked"; target: string }
    | { type: "dragged"; what: string; to: string }
    | { type: "menuChosen"; menu: string; item: string }
    | { type: "power"; action: "lock" | "sleep" | "shutdown" | "restart" | "signIn" | "wake" | "powerOn" }
    | { type: "savePrompt"; choice: "save" | "dontSave" | "cancel"; name: string }
    | { type: "replacePrompt"; choice: "yes" | "no"; name: string }
    | { type: "altTab"; windowId: string | null; app?: AppKind }
    | { type: "selectAll"; app: "notepad" | "explorer" | "desktop" }
    | { type: "showDesktop" }
    | { type: "infoShown"; topic: string }
    /* ----- Outlook (each carries auto: true when "Do it for me" caused it) ----- */
    | { type: "mailOpened"; id: string; subject: string; folder: string }
    | { type: "mailRead"; id: string; unread: boolean }
    | { type: "composeStarted"; mode: ComposeMode; sourceId?: string; draftId: string }
    | { type: "composePoppedOut"; draftId: string }
    | { type: "recipientAdded"; field: RecipientField; address: string; name: string; via: "suggestion" | "typed" | "card"; external: boolean; draftId: string; /** What was in the box: typed by hand, or the letters a suggestion was chosen from. */ typed?: string }
    /** A name on an email's From / To / Cc line was selected: its contact card opened. */
    | { type: "personOpened"; id: string; address: string; name: string; field: "from" | "to" | "cc" }
    | { type: "recipientRemoved"; field: RecipientField; address: string; draftId: string }
    | { type: "attachmentAdded"; name: string; path?: string; draftId: string; via: "computer" | "forward" | "share" | "cloud"; access?: CloudAccess }
    | { type: "cloudAccessSet"; name: string; path?: string; draftId: string; access: CloudAccess }
    | { type: "attachedAsCopy"; name: string; path?: string; draftId: string }
    | { type: "attachmentRemoved"; name: string; draftId: string }
    | {
        type: "mailSent";
        id: string;
        mode: ComposeMode;
        to: string[];
        cc: string[];
        bcc: string[];
        subject: string;
        body: string;
        ownBody: string;
        attachments: string[];
        /** Each attachment: a copy of the file, or a link to it in OneDrive or the library. */
        files?: { name: string; path: string; kind: "copy" | "link"; access?: CloudAccess }[];
        inReplyTo?: string;
        forwardOf?: string;
      }
    /** Send was pressed but the step kept the email back (SimHandle.holdSend):
     *  the draft is still open, and `reason` says what to change. */
    | { type: "sendHeld"; draftId: string; reason: string }
    | { type: "draftSaved"; id: string; subject: string }
    | { type: "draftDiscarded"; id: string }
    | { type: "mailDeleted"; id: string; from: string; permanent: boolean }
    | { type: "mailMoved"; id: string; from: string; to: string; fromId: string; toId: string; how: "menu" | "drag" | "archive" | "undo" | "restore" }
    | { type: "mailFlagged"; id: string; on: boolean }
    | { type: "mailPinned"; id: string; on: boolean }
    | { type: "mailReported"; id: string; as: "phishing" | "junk" }
    | { type: "folderCreated"; name: string; id: string; parent: string | null }
    | { type: "mailSearched"; query: string; results: number }
    | { type: "searchCleared" }
    | { type: "attachmentSaved"; name: string; path: string; folder: string; id: string }
    | { type: "attachmentOpened"; name: string; id: string; how: "preview" | "open" }
    | { type: "linkHovered"; id: string; linkId: string; href: string }
    | { type: "linkClicked"; id: string; linkId: string; href: string; safe: boolean }
    | { type: "mailReceived"; id: string; from: string; subject: string }
    | { type: "mailUndone"; what: string }
    /** Outlook Settings opened, or moved to a page ("Accounts", "Signatures"). */
    | { type: "settingsOpened"; section: string; page: string }
    | { type: "settingsClosed"; unsaved: boolean }
    /** A signature saved in Settings > Accounts > Signatures, and where it now goes. */
    | { type: "signatureSaved"; name: string; text: string; forNew: boolean; forReply: boolean }
    | { type: "signatureDeleted"; name: string }
    /** A signature put into the message from the ribbon (Message > Signature). */
    | { type: "signatureInserted"; name: string; draftId: string }
    | { type: "outlookPrompt"; prompt: "forgotAttachment" | "noSubject" | "noRecipients" | "badAddress" | "discard" | "report" | "deleteForever"; choice: string }
    /* ----- Calendar (Outlook and Teams share it) ----- */
    | { type: "calendarOpened"; app: "outlook" | "teams"; view: CalView }
    | { type: "calViewChanged"; view: CalView }
    | { type: "eventOpened"; id: string; title: string }
    | { type: "inviteAnswered"; eventId: string; title: string; answer: "accepted" | "tentative" | "declined" | "proposed"; start: number; end: number; proposal?: { start: number; end: number }; clashes: string[]; proposalClashes?: string[] }
    | { type: "eventSaved"; id: string; title: string; start: number; end: number; attendees: string[]; teams: boolean; location: string; body: string; sent: boolean; clashes: { who: string; title?: string }[] }
    | { type: "eventDeleted"; id: string; title: string }
    | { type: "cancelledRemoved"; eventId: string; title: string }
    | { type: "reminderShown"; eventId: string; title: string }
    | { type: "reminderDismissed"; eventId: string }
    /* ----- Teams ----- */
    | { type: "chatOpened"; chatId: string; title: string; kind: string }
    | { type: "recapOpened"; chatId: string; title: string }
    | { type: "chatSent"; chatId: string; kind: "one" | "group" | "meeting"; to: string[]; title: string; text: string; mentions: string[]; files: string[]; newChat?: boolean; msgId: string }
    | { type: "chatEdited"; chatId: string; msgId: string; text: string }
    | { type: "chatDeleted"; chatId: string; msgId: string; undo?: boolean }
    | { type: "chatReacted"; chatId?: string; channelId?: string; msgId: string; kind: ReactionKind }
    | { type: "chatReceived"; chatId?: string; channelId?: string; from: string; text: string }
    | { type: "channelOpened"; channelId: string; name: string }
    | { type: "channelPosted"; channelId: string; channel: string; postId: string; text: string; subject?: string; mentions: string[] }
    | { type: "channelReplied"; channelId: string; channel: string; postId: string; text: string }
    | { type: "channelPostDeleted"; channelId: string; channel: string; postId: string }
    | { type: "teamsFileAttached"; name: string; path?: string }
    | { type: "statusSet"; presence: Presence | "reset" }
    | { type: "teamsView"; view: TeamsView }
    | { type: "meetingPrejoin"; eventId: string; title: string; from: string }
    | { type: "prejoinSet"; what: "camera" | "mic" | "audio" | "bg"; value: string | boolean }
    | { type: "meetingJoined"; eventId: string; title: string; camera: boolean; mic: boolean; audio: string; minutesLate: number; bg?: string; name?: string }
    | { type: "micToggled"; on: boolean }
    | { type: "cameraToggled"; on: boolean }
    | { type: "meetingSpoke"; muted: boolean; line: string }
    | { type: "shareTrayOpened" }
    | { type: "shareStarted"; kind: "screen" | "window"; windowId?: string; title: string; app?: string; sound: boolean }
    | { type: "shareStopped"; title: string }
    | { type: "handRaised" | "handLowered" }
    | { type: "meetingReacted"; kind: string }
    | { type: "meetingChatSent"; text: string }
    | { type: "meetingPanel"; panel: "chat" | "people" | null }
    | { type: "captionsToggled"; on: boolean }
    | { type: "meetingView"; view: string }
    | { type: "meetingHeard"; who: string; text: string; aside: boolean; chat: boolean }
    | { type: "meetingLeft"; eventId: string; early: boolean; how: "leave" | "close" }
    /* ----- the desk phone in Teams (Calls) ----- */
    | { type: "voicemailOpened"; id: string; name: string }
    | { type: "voicemailPlayed"; id: string; name: string; number: string }
    | { type: "voicemailHeard"; id: string; name: string; number: string }
    /** A number rung from the desk phone; lineId when someone answers. */
    | { type: "callPlaced"; number: string; lineId?: string; name?: string }
    /** A call heard to the end of what the other person says. */
    | { type: "callHeard"; number: string; lineId: string; name: string }
    | { type: "callEnded"; number: string; lineId?: string; seconds: number }
    /* ----- Copilot (see copilot/cpController.ts) ----- */
    | { type: "copilotNewChat" }
    | { type: "copilotShield" }
    | { type: "copilotAttached"; name: string }
    /** A prompt sent: the lesson job it was taken as, how good a prompt, and what it left out. */
    | { type: "copilotAsked"; chatId: string; msgId: string; replyId: string; prompt: string; files: string[]; job?: string; quality: string; missing: string[] }
    /** A prompt the practice copy held back: the guarded details it saw. */
    | { type: "copilotHeld"; prompt: string; found: string[] }
    | { type: "copilotReplied"; msgId: string; job?: string }
    | { type: "copilotCopied"; msgId: string; job?: string; code: boolean; text: string }
    | { type: "copilotRegenerated"; msgId: string }
    /* ----- Excel (see excel/state.ts) ----- */
    | ExcelEvent
    /* ----- Word (see word/state.ts) ----- */
    | WordEvent
    /* ----- Microsoft Edge (see edge/state.ts) ----- */
    | EdgeEvent
    /* ----- OneDrive and SharePoint: sharing and versions (see cloudState.ts) ----- */
    | CloudEvent
    /* ----- Northfield's websites: the courier and HR (see web/webState.ts) ----- */
    | WebEvent
    | { type: "explorerSorted"; windowId: string; key: SortKey; dir: "asc" | "desc"; path: string }
  );

/** The loose public event shape the shell's checks consume. */
export type SimEvent = { t: number; type: string; [k: string]: unknown };

type DistributiveOmit<T, K extends keyof never> = T extends unknown ? Omit<T, K> : never;
export type EventInput = DistributiveOmit<Win11Event, "t" | "auto">;

/** An email as it would go if Send went ahead: the same fields as mailSent. */
export type SendPreview = Omit<Extract<EventInput, { type: "mailSent" }>, "type">;
/** Asked when Send is pressed: a reason keeps the email back, with the
 *  draft still open; null lets it go. */
export type SendCheck = (draft: SendPreview) => string | null;

/* ---------- runtime state ---------- */

/** Where an Explorer tab is: a folder id, or a special page. */
export type Loc = string; // "home" | "gallery" | "thispc" | "bin" | <folder node id>

export interface ExplorerTab {
  id: string;
  history: Loc[];
  index: number;
  selection: string[];
  anchor: string | null;
  search: string;
  renaming: string | null;
  /** Id a just-created folder gets selected and renamed in place. */
}

export interface ExplorerState {
  kind: "explorer";
  tabs: ExplorerTab[];
  active: number;
  view: "details" | "tiles" | "list";
  sort: { key: SortKey; dir: "asc" | "desc" };
  detailsPane: boolean;
}

export interface NoteTab {
  id: string;
  doc: NoteDoc;
}

export interface NotepadState {
  kind: "notepad";
  tabs: NoteTab[];
  active: number;
  zoom: number;
  wrap: boolean;
  statusBar: boolean;
  /** Close after the save prompts finish ("window" or a tab id). */
  closing: string | null;
  prompt: { tabId: string } | null;
}

export interface AppState {
  kind: "app";
  /** Photos: the picture it shows. */
  path?: string;
}

export type RecipientField = "to" | "cc" | "bcc";
export type Recipient = Person & { invalid?: boolean };

/** A message being written, inline or in its own window. */
export interface ComposeState {
  /** The draft message id (it keeps it when sent). */
  id: string;
  mode: ComposeMode;
  sourceId?: string;
  to: Recipient[];
  cc: Recipient[];
  bcc: Recipient[];
  showBcc: boolean;
  subject: string;
  /** The signature this message carries (as it was when it was started,
   * or as chosen from the ribbon). Left out: the first-day default. */
  sig?: string;
  /** The editor HTML, the plain text of all of it, and the plain text of
   * just what was typed (no signature, no quoted original). */
  html: string;
  body: string;
  ownBody: string;
  attachments: Attachment[];
  /** Bumps when the HTML is replaced from outside the editor. */
  rev: number;
  savedAt: number | null;
  /** Changed since the last auto-save. */
  dirty: boolean;
  /** What is typed in each recipient box but not yet a chip. */
  input: Record<RecipientField, string>;
  /** The suggestion list under a recipient box. */
  suggest: { field: RecipientField; index: number } | null;
  /** Send kept this one back (a step said what to change). Kept on the
   *  saved draft too, so "Put back" still clears it after a reload. */
  held?: boolean;
}

export interface OutlookPrompt {
  id: string;
  kind: "forgotAttachment" | "noSubject" | "noRecipients" | "badAddress" | "discard" | "report" | "deleteForever" | "info";
  title: string;
  body: string;
  buttons: { id: string; label: string; primary?: boolean; run?: () => void }[];
}

export interface OutlookState {
  kind: "outlook";
  /** The main window, or a message popped out into its own window. */
  role: "main" | "compose";
  module: "mail" | "calendar" | "people" | "todo";
  folder: string;
  tab: "focused" | "other";
  selection: string[];
  anchor: string | null;
  /** The message in the reading pane. */
  open: string | null;
  /** What is typed in the search box, and the search that was run. */
  search: { text: string; active: string | null };
  compose: ComposeState | null;
  ribbon: "home" | "view" | "help" | "message" | "insert";
  folderPane: boolean;
  readingPane: "right" | "hidden";
  focusedInbox: boolean;
  favOpen: boolean;
  accountOpen: boolean;
  /** The "Create new folder" box, under a parent (null: the mailbox). */
  newFolder: { parent: string | null } | null;
  renaming: string | null;
  toast: { id: number; text: string; undo?: { mail: MailState; what: string } } | null;
  prompt: OutlookPrompt | null;
  preview: { msgId: string; attId: string; fromCompose?: boolean } | null;
  /** The real address of the link under the pointer. */
  linkTip: string | null;
  /** The Settings window, when it is open. */
  settings?: OutlookSettings | null;
  /** The Calendar: its view, the day it is on, and what is open in it. */
  cal?: OutlookCal;
}

/** A new event (or one of yours being edited) in Outlook's Calendar. */
export interface EventDraft {
  id: string;
  title: string;
  required: Recipient[];
  input: string;
  suggest: number | null;
  /** Day (ms at midnight) and times as "HH:MM". */
  day: number;
  start: string;
  end: string;
  location: string;
  teams: boolean;
  body: string;
  /** The Scheduling Assistant is showing. */
  assistant: boolean;
  error: string | null;
  /** Editing one already in the calendar. */
  existing: boolean;
}

export interface OutlookCal {
  view: CalView;
  /** Any time on the day the view is on. */
  day: number;
  /** The event whose card is open. */
  open: string | null;
  draft: EventDraft | null;
  /** Propose new time: the box, for which event. */
  propose: { eventId: string; msgId?: string; day: number; start: string; end: string; error: string | null } | null;
}

export type SettingsSection = "accounts" | "general" | "mail" | "calendar" | "people";

/** Outlook Settings: which page is showing, and a signature being edited. */
export interface OutlookSettings {
  section: SettingsSection;
  page: string;
  /** Adding (orig null) or editing a signature. */
  edit: { orig: string | null; name: string; text: string; forNew: boolean; forReply: boolean; error?: string } | null;
  /** When the last Save happened, for the "Saved" note. */
  savedAt?: number;
}

export type CalView = "day" | "workweek" | "week" | "month";
export type TeamsView = "activity" | "chat" | "teams" | "calendar" | "calls" | "onedrive";

/** A Teams window: the main app, or a meeting in its own window. */
export interface TeamsWinState {
  kind: "teams";
  role: "main" | "meeting";
  view: TeamsView;
  chatId: string | null;
  chatTab: "chat" | "files" | "recap";
  /** "New message": the To box and the people chosen. */
  newChat: { to: string[]; input: string } | null;
  channelId: string | null;
  channelTab: "posts" | "files";
  /** What is typed, per box: a chat id, "new", "post:<channel>" or "reply:<post>". */
  drafts: Record<string, string>;
  /** Files attached to a box, waiting to go. */
  files: Record<string, TFile[]>;
  editing: { chatId: string; msgId: string; text: string } | null;
  /** The @mention picker under a box. */
  mention: { box: string; query: string; index: number } | null;
  /** The reply box open under a channel post. */
  replyTo: string | null;
  /** "Start a post" open in a channel. */
  posting: boolean;
  /** Undo for a message just deleted. */
  undo: { chatId: string; msgId: string } | null;
  /** The Monday of the week the calendar shows. */
  calWeek: number | null;
  /** The event open in the Teams calendar. */
  calOpen: string | null;
  /** The meeting window when it has shrunk to the small window while sharing. */
  mini?: boolean;
  /** A small card saying what a control does at work. */
  note: { title: string; body: string } | null;
  /** Calls: the tab showing, the voicemail open, and where playback is (seconds). */
  vm?: { tab: "history" | "voicemail" | "contacts"; open: string | null; playing: boolean; pos: number };
  /** Calls: what is typed in Make a call. */
  dial?: string;
  /** A call in progress from the desk phone: the line it reached (null when
   *  nobody the practice knows answers), and how far into it (seconds). */
  call?: { number: string; lineId: string | null; pos: number; ended: boolean };
}

export type WinAppState = ExplorerState | NotepadState | OutlookState | ExcelState | TeamsWinState | WordState | EdgeState | CopilotWinState | AppState;

/** A Windows notification (bottom right, above the clock). */
export interface Toast {
  id: string;
  app: "outlook" | "teams" | "reminder";
  /** For a reminder: the event; for Teams: the chat or channel. */
  eventId?: string;
  chatId?: string;
  channelId?: string;
  title: string;
  body: string;
  msgId?: string;
  at: number;
}

/** Copied cells travel as text too, so Notepad and Outlook can paste them. */
export type Clip = { kind: "text"; text: string; excel?: import("./excel/workbook").Clip & { winId: string }; word?: import("./word/doc").Para[] } | { kind: "files"; ids: string[]; mode: "copy" | "cut" } | null;

/** What a file dialog is for, when it is not Notepad's. */
export type FilePurpose = { kind: "attach"; winId: string } | { kind: "teamsAttach"; winId: string; box: string } | { kind: "saveAttachment"; winId: string; msgId: string; attId: string } | { kind: "excelSave"; winId: string } | { kind: "excelOpen"; winId: string } | { kind: "excelPicture"; winId: string } | { kind: "excelPdf"; winId: string } | { kind: "wordSave"; winId: string } | { kind: "wordOpen"; winId: string } | { kind: "wordPicture"; winId: string } | { kind: "wordPdf"; winId: string } | { kind: "edgeUpload"; winId: string; tabId: string } | { kind: "webUpload"; winId: string; tabId: string };

export interface FileDialog {
  mode: "save" | "open";
  purpose?: FilePurpose;
  ownerId: string;
  tabId: string;
  folder: string;
  history: string[];
  index: number;
  fileName: string;
  type: "txt" | "all" | "xlsx" | "csv" | "excel" | "img" | "pdf" | "docx" | "dotx" | "word";
  selection: string | null;
  confirm: { name: string } | null;
  error: string | null;
  renaming: string | null;
  search: string;
}

export type MenuItem =
  | {
      id: string;
      label: string;
      icon?: string;
      shortcut?: string;
      disabled?: boolean;
      checked?: boolean;
      submenu?: MenuItem[];
      run?: () => void;
    }
  | { id: string; sep: boolean };

export interface ContextMenu {
  x: number;
  y: number;
  /** The icon row at the top (Windows 11 style). */
  iconRow?: { id: string; label: string; icon: string; disabled?: boolean; run: () => void }[];
  items: MenuItem[];
  /** Name for events, e.g. "explorer.item". */
  name: string;
  /** Classic drop-down (menu bar / command bar) rather than a context menu. */
  dropdown?: boolean;
}

export interface Dialog {
  id: string;
  title: string;
  icon?: "warning" | "info" | "error" | "question" | "bin";
  heading?: string;
  body: string;
  buttons: { id: string; label: string; primary?: boolean; run?: () => void }[];
}

export type Power = "on" | "locked" | "sleep" | "off" | "shuttingDown" | "restarting" | "booting";

export type Flyout = null | "quick" | "calendar" | "overflow" | "widgets" | "user" | "power" | "taskview";

export interface DragState {
  kind: "files" | "icon";
  ids: string[];
  label: string;
  x: number;
  y: number;
  over: string | null;
  overLabel: string | null;
  copy: boolean;
}

export interface SimState {
  fs: SimFs;
  fsUndo: { fs: SimFs; what: string }[];
  wm: WmState;
  apps: Record<string, WinAppState>;
  clip: Clip;
  start: { open: boolean; query: string; page: "pinned" | "all" | "recent" };
  flyout: Flyout;
  menu: ContextMenu | null;
  dialogs: Dialog[];
  fileDialog: FileDialog | null;
  altTab: { index: number } | null;
  power: Power;
  desktop: { selection: string[]; renaming: string | null; positions: Record<string, { col: number; row: number }> };
  drag: DragState | null;
  /** Ids of windows mid-minimise or mid-restore animation. */
  anim: Record<string, "min" | "restore" | "open">;
  quick: { wifi: boolean; bluetooth: boolean; airplane: boolean; saver: boolean; volume: number; brightness: number };
  marquee: { x0: number; y0: number; x1: number; y1: number } | null;
  /** Extra desktop shortcuts from the seed ("This PC", "Documents"). */
  desktopExtra: string[];
  /** The mailbox Outlook shows, kept beside the file system. */
  mail: MailState;
  toasts: Toast[];
  /** Teams: chats, channels, status and the meeting. */
  teams: TeamsState;
  /** The lesson clock: added to the real time (ms). */
  clockOffset: number;
  /** The Share box (and Manage access), when it is open. */
  shareBox?: ShareBoxState | null;
  /** Version history, when it is open. */
  versionsBox?: VersionsBoxState | null;
  /** What the websites remember: courier bookings, holiday requests. */
  web: WebState;
  /** Copilot: the chats, and this lesson's jobs (see copilot/cpState.ts). */
  copilot: CopilotState;
  /** Snap Assist: the other windows offered for the empty half. */
  snapAssist?: { side: "left" | "right"; from: string } | null;
}

/* ---------- public handle ---------- */

export interface SimHandle {
  events(): SimEvent[];
  fs(): SimFs;
  /** The mailbox: folders, messages, contacts, rules and pending replies. */
  mail(): MailState;
  /** Teams: chats, channels, status and the meeting (see teams/teams.ts). */
  teams(): TeamsState;
  /** The websites: courier bookings, holiday requests, the leave calendar. */
  web(): WebState;
  /** Copilot: the chats and their prompts and replies. */
  copilot(): CopilotState;
  /** The windows on the screen: snapped, maximised, and Edge's addresses. */
  screen(): import("./screen").ScreenWin[];
  /** The lesson clock now (ms). */
  now(): number;
  /** A workbook: an open Excel window by id, a file by path (open or not),
   * or with no argument the Excel window in front. See excel/state.ts. */
  workbook(pathOrWindowId?: string): import("./excel/state").WorkbookView | null;
  /** A document: an open Word window by id, a file by path (open or not),
   * or with no argument the Word window in front. See word/state.ts. */
  document(pathOrWindowId?: string): import("./word/state").DocView | null;
  /** Windows, focus, clipboard and the open documents. */
  state(): unknown;
  /** "Show me where": pulse a named target, e.g. "taskbar.explorer". */
  pulse(target: string): void;
  /** "Do it for me": slowly perform a named action. */
  perform(action: string, arg?: unknown): Promise<void>;
  reset(): void;
  /** "Put this step back to the start": put back what a step needs on the
   * remembered computer (see ensure.ts restore), leaving the rest alone. */
  restore(needs: Needs): void;
  /** While set, says which lesson step the learner is on: an answer a send
   * sets off remembers it, so a reload of that step lets the answer come
   * in as usual, pop-up and all (see stepMark.ts). Null clears it. */
  stepMark(mark: (() => string) | null): void;
  /** While set, only the reply rules it names may answer an email sent in
   * Outlook (a lesson step's own colleagues). Null: any rule may. */
  answerOnly(only: (() => string[]) | null): void;
  /** While set, every Send in Outlook is asked first: a reason keeps the
   * email back with the draft still open (a step that teaches putting it
   * right before it goes). Null clears it. */
  holdSend(check: SendCheck | null): void;
  /** Clears every draft Send kept back (from its window and from Drafts). */
  dropHeld(): void;
}

export interface Win11Seed {
  fs: SimFs;
  /** Opened at start: "explorer", "explorer:Documents/Timesheets",
   * "notepad", "notepad:Documents/To do list.txt", "start", "bin". */
  open: string[];
  /** Extra desktop shortcuts besides the Recycle Bin and the Desktop
   * folder's own items: "This PC" or a folder path such as "Documents". */
  desktopIcons: string[];
  /** The mailbox at the start (defaults to Northfield's Monday inbox). */
  mail?: MailSeed | MailState;
  /** What this lesson needs on the remembered computer: added if missing,
   * leaving the learner's own work alone (see ensure.ts). */
  needs?: Needs;
  /** Start with no Excel windows from before: workbooks left open on the
   * remembered computer are put away unsaved (what was saved stays saved),
   * so the step starts on a clear desk. Without it they come back, as
   * Excel's Document Recovery would bring them. */
  closeExcel?: boolean;
  /** The same for Word: documents left open are put away (saved work stays). */
  closeWord?: boolean;
  /** The same for Edge: tabs left open from before are put away. */
  closeEdge?: boolean;
  /** Maximise the windows the seed opens (a big sheet at 1366x768). */
  maximise?: boolean;
  /** Set the lesson clock to this time today ("13:46"), for meetings and reminders. */
  clock?: string;
}

export type { AppKind };
