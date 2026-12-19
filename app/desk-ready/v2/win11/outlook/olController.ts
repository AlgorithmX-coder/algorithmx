/* Outlook's controller: every user-level action in the app (open a message,
 * reply, add a recipient, attach a file, send, delete, report, search) as a
 * method that updates the mailbox through the pure reducer in mail.ts and
 * writes the event log. No React here. */

import { findByPath, getNode, isInBin, knownFolderId, pathOf, type SimFs } from "../fs";
import { applyShare, linkRoleOf, placeOf, scopeOf, sharingOf } from "../cloud";
import type { WmAction } from "../wm";
import type { ComposeState, EventInput, FileDialog, OutlookPrompt, OutlookSettings, OutlookState, Recipient, RecipientField, SendCheck, SendPreview, SettingsSection, SimState, Toast } from "../types";
import {
  F,
  ME,
  SIGNATURE,
  applyMail,
  deleteSignature,
  draftFor,
  folderName,
  isExternal,
  isValidAddress,
  listMessages,
  mentionsAttachment,
  resolveTyped,
  saveSignature,
  searchMail,
  sigFor,
  sigsOf,
  type Attachment,
  type CloudAccess,
  type ComposeMode,
  type MailAction,
  type MailLink,
  type MailState,
  type Message,
  type Person,
} from "./mail";
import { openerFor } from "./openWith";

type Get = () => SimState;
type SetS = (fn: (s: SimState) => SimState) => void;
type Emit = (e: EventInput) => void;

export interface MailBase {
  get: Get;
  set: SetS;
  emit: Emit;
  now: () => number;
  wm: (a: WmAction) => void;
  focusWin: (id: string) => void;
  closeWin: (id: string, force?: boolean) => void;
  closeTransient: () => void;
  openNotepadText: (name: string, text: string) => void;
  openExcelText: (name: string, content: string | undefined) => void;
  openWordText: (name: string, content: string | undefined) => void;
  openEdgeText?: (name: string, content: string | undefined) => void;
  /** Open an address in Edge (a link that really opens a page). */
  openUrl?: (url: string) => void;
}

const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const lines = (t: string) => t.split("\n").map((l) => `<div>${l ? esc(l) : "<br>"}</div>`).join("");

/** The signature block in the editor ("" when the message has none). */
export function sigHtml(sig: string): string {
  return sig ? `<div data-sig="1" class="olk-sig"><br>${sig.split("\n").map(esc).join("<br>")}</div>` : "";
}

/** The editor HTML for what you typed, your signature and the quote. */
export function composeHtml(own: string, quote: string, sig: string = SIGNATURE): string {
  const q = quote ? `<div data-quote="1" class="olk-quote"><hr>${lines(quote)}</div>` : "";
  return `<div data-own="1">${lines(own || "")}</div>${sigHtml(sig)}${q}`;
}

/** Put a different signature into an editor's HTML, keeping everything
 * else that was written and formatted. */
export function swapSigHtml(html: string, sig: string): string {
  const block = sigHtml(sig);
  const re = /<div data-sig="1"[^>]*>[\s\S]*?<\/div>/;
  if (re.test(html)) return html.replace(re, block);
  const q = html.indexOf("<div data-quote=");
  return q >= 0 ? html.slice(0, q) + block + html.slice(q) : html + block;
}

/** The line Outlook draws above a quoted original. */
export const RULE = "_".repeat(32);
const RULE_NL = `${RULE}\n`;

/** Plain text the way the editor reads it out. */
export function composeText(own: string, quote: string, sig: string = SIGNATURE): string {
  return [own, ...(sig ? ["", sig] : []), ...(quote ? ["", RULE, quote] : [])].join("\n");
}

/** The pages of Outlook Settings, as the new Outlook lists them. */
export const SETTINGS_PAGES: Record<SettingsSection, { label: string; pages: string[] }> = {
  accounts: { label: "Accounts", pages: ["Email accounts", "Signatures", "Categories", "Storage"] },
  general: { label: "General", pages: ["Language and time", "Appearance", "Notifications", "Privacy and data"] },
  mail: { label: "Mail", pages: ["Layout", "Compose and reply", "Junk email", "Rules"] },
  calendar: { label: "Calendar", pages: ["View", "Events and invitations"] },
  people: { label: "People", pages: ["Contacts"] },
};

let seq = 0;

export function newOutlookState(role: "main" | "compose" = "main"): OutlookState {
  return {
    kind: "outlook",
    role,
    module: "mail",
    folder: F.inbox,
    tab: "focused",
    selection: [],
    anchor: null,
    open: null,
    search: { text: "", active: null },
    compose: null,
    ribbon: role === "compose" ? "message" : "home",
    folderPane: true,
    readingPane: "right",
    focusedInbox: true,
    favOpen: true,
    accountOpen: true,
    newFolder: null,
    renaming: null,
    toast: null,
    prompt: null,
    preview: null,
    linkTip: null,
  };
}

/** The messages the list shows right now (search results or a folder). */
export function visibleMessages(mail: MailState, ol: OutlookState): Message[] {
  if (ol.search.active) return searchMail(mail, ol.search.active);
  return listMessages(mail, ol.folder, ol.folder === F.inbox && ol.focusedInbox ? ol.tab : undefined);
}

export type MailController = ReturnType<typeof createMailController>;

export function createMailController(b: MailBase) {
  const { get, set, emit, now } = b;
  const saveTimers = new Map<string, ReturnType<typeof setTimeout>>();
  /** Set by a lesson step (SimHandle.holdSend): asked before an email goes. */
  let sendCheck: SendCheck | null = null;
  /** Drafts kept back at Send in this session: the step's own wrong email. */
  const heldIds = new Set<string>();
  function holdSend(check: SendCheck | null) {
    sendCheck = check;
  }
  /** Set by a lesson step (SimHandle.answerOnly): the ids of the reply rules
   *  that may answer an email sent now. A colleague from another step or
   *  module stays quiet, however closely the email matches their rule. */
  let answers: (() => string[]) | null = null;
  function answerOnly(only: (() => string[]) | null) {
    answers = only;
  }

  /* ----- state helpers ----- */

  const olOf = (id: string) => {
    const a = get().apps[id];
    return a?.kind === "outlook" ? a : undefined;
  };
  const patch = (id: string, fn: (o: OutlookState) => OutlookState) =>
    set((s) => {
      const a = s.apps[id];
      return a?.kind === "outlook" ? { ...s, apps: { ...s.apps, [id]: fn(a) } } : s;
    });
  const patchCompose = (id: string, fn: (c: ComposeState) => ComposeState) => patch(id, (o) => (o.compose ? { ...o, compose: fn(o.compose) } : o));
  const mainId = () => get().wm.wins.find((w) => w.app === "outlook" && olOf(w.id)?.role === "main")?.id;
  const msgOf = (id: string) => get().mail.messages.find((x) => x.id === id);
  const fname = (id: string) => folderName(get().mail, id);

  function mailDo(a: MailAction) {
    const r = applyMail(get().mail, a);
    if (r.ok && r.mail !== get().mail) set((s) => ({ ...s, mail: r.mail }));
    return r;
  }

  function prompt(winId: string, p: Omit<OutlookPrompt, "id">) {
    patch(winId, (o) => ({ ...o, prompt: { ...p, id: `p${++seq}` } }));
  }
  function closePrompt(winId: string, buttonId?: string) {
    const p = olOf(winId)?.prompt;
    patch(winId, (o) => ({ ...o, prompt: null }));
    if (!p) return;
    if (p.kind !== "info") emit({ type: "outlookPrompt", prompt: p.kind, choice: buttonId ?? "close" });
    p.buttons.find((x) => x.id === buttonId)?.run?.();
  }
  function note(winId: string, title: string, body: string) {
    prompt(winId, { kind: "info", title, body, buttons: [{ id: "ok", label: "OK", primary: true }] });
  }

  function toast(winId: string, text: string, undo?: { mail: MailState; what: string }) {
    const id = ++seq;
    patch(winId, (o) => ({ ...o, toast: { id, text, undo } }));
    setTimeout(() => patch(winId, (o) => (o.toast?.id === id ? { ...o, toast: null } : o)), 7000);
  }

  /* ----- windows ----- */

  function open(): string {
    b.closeTransient();
    const existing = mainId();
    if (existing) {
      b.focusWin(existing);
      return existing;
    }
    const id = `outlook-${get().wm.opened + 1}`;
    set((s) => ({ ...s, apps: { ...s.apps, [id]: newOutlookState("main") }, anim: { ...s.anim, [id]: "open" } }));
    b.wm({ type: "open", id, app: "outlook", title: "Mail - Jordan Miles - Outlook", bounds: { x: 44, y: 10, w: 1192, h: 640 } });
    emit({ type: "opened", app: "outlook", windowId: id });
    return id;
  }

  /* ----- moving around ----- */

  function setModule(winId: string, module: OutlookState["module"]) {
    patch(winId, (o) => ({ ...o, module }));
  }
  function setRibbon(winId: string, ribbon: OutlookState["ribbon"]) {
    patch(winId, (o) => ({ ...o, ribbon }));
  }

  function selectFolder(winId: string, folder: string) {
    const o = olOf(winId);
    if (!o) return;
    if (o.compose) parkCompose(winId);
    patch(winId, (x) => ({ ...x, module: "mail", folder, selection: [], anchor: null, open: null, preview: null, search: { text: "", active: null }, newFolder: null, ribbon: x.ribbon === "message" || x.ribbon === "insert" ? "home" : x.ribbon }));
    b.wm({ type: "setTitle", id: winId, title: `${fname(folder)} - Jordan Miles - Outlook` });
  }
  function setTab(winId: string, tab: "focused" | "other") {
    patch(winId, (o) => ({ ...o, tab, selection: [], open: null }));
  }

  /** Click on a message in the list. */
  function openMessage(winId: string, id: string, mode: "single" | "toggle" | "range" = "single") {
    const o = olOf(winId);
    const m = msgOf(id);
    if (!o || !m) return;
    if (mode === "toggle") {
      const selection = o.selection.includes(id) ? o.selection.filter((x) => x !== id) : [...o.selection, id];
      patch(winId, (x) => ({ ...x, selection, anchor: id, open: selection.length === 1 ? selection[0] : null }));
      return;
    }
    if (mode === "range" && o.anchor) {
      const ids = visibleMessages(get().mail, o).map((x) => x.id);
      const a = ids.indexOf(o.anchor);
      const c = ids.indexOf(id);
      if (a >= 0 && c >= 0) {
        const selection = ids.slice(Math.min(a, c), Math.max(a, c) + 1);
        patch(winId, (x) => ({ ...x, selection, open: selection.length === 1 ? selection[0] : null }));
        return;
      }
    }
    if (o.compose && o.compose.id !== id) parkCompose(winId);
    if (m.folder === F.drafts) {
      patch(winId, (x) => ({ ...x, selection: [id], anchor: id, open: id }));
      resumeDraft(winId, m);
      return;
    }
    patch(winId, (x) => ({ ...x, selection: [id], anchor: id, open: id, linkTip: null, preview: null, ribbon: x.ribbon === "message" || x.ribbon === "insert" ? "home" : x.ribbon }));
    emit({ type: "mailOpened", id, subject: m.subject, folder: fname(m.folder) });
    if (m.unread) {
      mailDo({ type: "markRead", ids: [id], unread: false });
      emit({ type: "mailRead", id, unread: false });
    }
  }

  function selectAll(winId: string) {
    const o = olOf(winId);
    if (!o) return;
    const ids = visibleMessages(get().mail, o).map((x) => x.id);
    const all = ids.length > 0 && ids.every((x) => o.selection.includes(x));
    patch(winId, (x) => ({ ...x, selection: all ? [] : ids, open: null }));
  }

  /** Arrow keys in the list. */
  function step(winId: string, delta: number, extend = false) {
    const o = olOf(winId);
    if (!o) return;
    const ids = visibleMessages(get().mail, o).map((x) => x.id);
    if (!ids.length) return;
    const cur = o.open ?? o.selection[o.selection.length - 1];
    const i = cur ? ids.indexOf(cur) : -1;
    const j = Math.max(0, Math.min(ids.length - 1, i < 0 ? 0 : i + delta));
    openMessage(winId, ids[j], extend ? "range" : "single");
  }

  /** What an action on "the selection" means. */
  function targets(winId: string, ids?: string[]) {
    const o = olOf(winId);
    if (ids?.length) return ids;
    if (!o) return [];
    return o.selection.length ? o.selection : o.open ? [o.open] : [];
  }

  /** After messages leave the list, show the next one, as Outlook does. */
  function afterRemove(winId: string, removed: string[], listBefore: string[]) {
    const o = olOf(winId);
    if (!o) return;
    const lastIdx = Math.max(...removed.map((r) => listBefore.indexOf(r)));
    const rest = listBefore.filter((x) => !removed.includes(x));
    const next = rest.find((x) => listBefore.indexOf(x) > lastIdx) ?? rest[rest.length - 1];
    const openNow = o.open && removed.includes(o.open);
    patch(winId, (x) => ({ ...x, selection: [], open: openNow ? null : x.open }));
    if (openNow && next) openMessage(winId, next);
  }

  /* ----- marking ----- */

  function markRead(winId: string, unread?: boolean, ids?: string[]) {
    const t = targets(winId, ids);
    if (!t.length) return;
    const want = unread ?? !t.some((x) => msgOf(x)?.unread);
    mailDo({ type: "markRead", ids: t, unread: want });
    for (const id of t) emit({ type: "mailRead", id, unread: want });
  }
  function flag(winId: string, on?: boolean, ids?: string[]) {
    const t = targets(winId, ids);
    if (!t.length) return;
    const want = on ?? !t.every((x) => msgOf(x)?.flagged);
    mailDo({ type: "flag", ids: t, on: want });
    for (const id of t) emit({ type: "mailFlagged", id, on: want });
  }
  function pin(winId: string, on?: boolean, ids?: string[]) {
    const t = targets(winId, ids);
    if (!t.length) return;
    const want = on ?? !t.every((x) => msgOf(x)?.pinned);
    mailDo({ type: "pin", ids: t, on: want });
    for (const id of t) emit({ type: "mailPinned", id, on: want });
  }

  /* ----- delete, move, archive, report, undo ----- */

  const listIds = (winId: string) => {
    const o = olOf(winId);
    return o ? visibleMessages(get().mail, o).map((x) => x.id) : [];
  };

  function del(winId: string, ids?: string[]) {
    const t = targets(winId, ids).filter((x) => msgOf(x));
    if (!t.length) return;
    const msgs = t.map((x) => msgOf(x)!);
    const forever = msgs.every((x) => x.folder === F.deleted);
    const before = get().mail;
    const list = listIds(winId);
    const run = () => {
      mailDo({ type: "delete", ids: t });
      for (const x of msgs) emit({ type: "mailDeleted", id: x.id, from: fname(x.folder), permanent: forever });
      afterRemove(winId, t, list);
      if (!forever) toast(winId, t.length === 1 ? "1 item deleted" : `${t.length} items deleted`, { mail: before, what: "delete" });
    };
    if (forever) {
      prompt(winId, {
        kind: "deleteForever",
        title: "Permanently delete",
        body: t.length === 1 ? "You're about to permanently delete this message. You won't be able to get it back." : `You're about to permanently delete ${t.length} messages. You won't be able to get them back.`,
        buttons: [
          { id: "ok", label: "OK", primary: true, run },
          { id: "cancel", label: "Cancel" },
        ],
      });
      return;
    }
    run();
  }

  function move(winId: string, to: string, ids?: string[], how: "menu" | "drag" | "archive" = "menu") {
    const t = targets(winId, ids).filter((x) => msgOf(x) && msgOf(x)!.folder !== to);
    if (!t.length || !get().mail.folders.some((f) => f.id === to)) return;
    const msgs = t.map((x) => msgOf(x)!);
    const before = get().mail;
    const list = listIds(winId);
    mailDo({ type: "move", ids: t, to });
    for (const x of msgs) emit({ type: "mailMoved", id: x.id, from: fname(x.folder), to: fname(to), fromId: x.folder, toId: to, how });
    afterRemove(winId, t, list);
    toast(winId, how === "archive" ? (t.length === 1 ? "1 item archived" : `${t.length} items archived`) : `${t.length === 1 ? "1 item" : `${t.length} items`} moved to ${fname(to)}`, { mail: before, what: how === "archive" ? "archive" : "move" });
  }
  const archive = (winId: string, ids?: string[]) => move(winId, F.archive, ids, "archive");

  function report(winId: string, as: "phishing" | "junk", ids?: string[], confirm = true) {
    const t = targets(winId, ids).filter((x) => msgOf(x));
    if (!t.length) return;
    const run = () => {
      const before = get().mail;
      const list = listIds(winId);
      mailDo({ type: "report", ids: t, as });
      for (const id of t) emit({ type: "mailReported", id, as });
      afterRemove(winId, t, list);
      toast(winId, as === "phishing" ? "Reported as phishing and moved to Junk Email" : "Reported as junk and moved to Junk Email", { mail: before, what: "report" });
    };
    if (!confirm) return run();
    prompt(winId, {
      kind: "report",
      title: as === "phishing" ? "Report as phishing?" : "Report as junk?",
      body:
        as === "phishing"
          ? "This message will be moved to your Junk Email folder, and a copy will be sent to your IT team so they can stop scams like it reaching anyone else."
          : "This message will be moved to your Junk Email folder, and messages like it will go there in future.",
      buttons: [
        { id: "report", label: "Report", primary: true, run },
        { id: "cancel", label: "Cancel" },
      ],
    });
  }

  function notJunk(winId: string, ids?: string[]) {
    const t = targets(winId, ids).filter((x) => msgOf(x)?.folder === F.junk);
    if (!t.length) return;
    const msgs = t.map((x) => msgOf(x)!);
    const list = listIds(winId);
    mailDo({ type: "notJunk", ids: t });
    for (const x of msgs) {
      const now2 = msgOf(x.id)!;
      emit({ type: "mailMoved", id: x.id, from: fname(F.junk), to: fname(now2.folder), fromId: F.junk, toId: now2.folder, how: "restore" });
    }
    afterRemove(winId, t, list);
  }

  function undo(winId: string) {
    const t = olOf(winId)?.toast;
    if (!t?.undo) return;
    const snap = t.undo.mail;
    const cur = get().mail;
    // Keep anything that arrived or was sent since.
    const extra = cur.messages.filter((x) => !snap.messages.some((y) => y.id === x.id));
    set((s) => ({ ...s, mail: { ...snap, messages: [...extra, ...snap.messages], pending: cur.pending, rules: cur.rules, contacts: cur.contacts, nextId: Math.max(cur.nextId, snap.nextId) } }));
    patch(winId, (o) => ({ ...o, toast: null }));
    emit({ type: "mailUndone", what: t.undo.what });
  }

  /* ----- folders ----- */

  function startNewFolder(winId: string, parent: string | null = null) {
    patch(winId, (o) => ({ ...o, newFolder: { parent }, accountOpen: true }));
  }
  function cancelNewFolder(winId: string) {
    patch(winId, (o) => ({ ...o, newFolder: null }));
  }
  function createFolder(winId: string, name: string, parent: string | null = null): string | undefined {
    if (!name.trim()) {
      cancelNewFolder(winId);
      return undefined;
    }
    const r = mailDo({ type: "createFolder", name, parent });
    patch(winId, (o) => ({ ...o, newFolder: null }));
    if (!r.ok) {
      note(winId, "Create new folder", r.error ?? "That name can't be used.");
      return undefined;
    }
    emit({ type: "folderCreated", name: name.trim(), id: r.ids[0], parent: parent ? fname(parent) : null });
    return r.ids[0];
  }
  function renameFolder(winId: string, id: string, name: string) {
    patch(winId, (o) => ({ ...o, renaming: null }));
    const f = get().mail.folders.find((x) => x.id === id);
    if (!f || f.name === name.trim()) return;
    const r = mailDo({ type: "renameFolder", id, name });
    if (!r.ok) note(winId, "Rename", r.error ?? "That name can't be used.");
  }
  function deleteFolder(winId: string, id: string) {
    const f = get().mail.folders.find((x) => x.id === id);
    if (!f) return;
    if (f.system) return note(winId, "Delete folder", `${f.name} is a standard folder, so it can't be deleted.`);
    prompt(winId, {
      kind: "deleteForever",
      title: "Delete folder",
      body: `Are you sure you want to delete "${f.name}" and move all its contents to Deleted Items?`,
      buttons: [
        {
          id: "ok",
          label: "OK",
          primary: true,
          run: () => {
            mailDo({ type: "deleteFolder", id });
            if (olOf(winId)?.folder === id) selectFolder(winId, F.inbox);
          },
        },
        { id: "cancel", label: "Cancel" },
      ],
    });
  }
  function emptyFolder(winId: string, id: string) {
    const n = get().mail.messages.filter((x) => x.folder === id).length;
    if (!n) return;
    prompt(winId, {
      kind: "deleteForever",
      title: "Empty folder",
      body: `All ${n} items in ${fname(id)} will be permanently deleted.`,
      buttons: [
        {
          id: "ok",
          label: "Delete all",
          primary: true,
          run: () => {
            for (const x of get().mail.messages.filter((m) => m.folder === id)) emit({ type: "mailDeleted", id: x.id, from: fname(id), permanent: true });
            mailDo({ type: "emptyFolder", id });
            patch(winId, (o) => ({ ...o, selection: [], open: null }));
          },
        },
        { id: "cancel", label: "Cancel" },
      ],
    });
  }

  /* ----- search ----- */

  function setSearchText(winId: string, text: string) {
    patch(winId, (o) => ({ ...o, search: { ...o.search, text } }));
  }
  function runSearch(winId: string, q?: string) {
    const o = olOf(winId);
    if (!o) return;
    const query = (q ?? o.search.text).trim();
    if (!query) return clearSearch(winId);
    if (o.compose) parkCompose(winId);
    const results = searchMail(get().mail, query);
    patch(winId, (x) => ({ ...x, module: "mail", search: { text: query, active: query }, selection: [], open: null }));
    emit({ type: "mailSearched", query, results: results.length });
  }
  function clearSearch(winId: string) {
    const o = olOf(winId);
    if (!o) return;
    const was = !!o.search.active;
    patch(winId, (x) => ({ ...x, search: { text: "", active: null }, selection: [], open: null }));
    if (was) emit({ type: "searchCleared" });
  }

  /* ----- writing ----- */

  function newDraftId() {
    const n = get().mail.nextId;
    set((s) => ({ ...s, mail: { ...s.mail, nextId: s.mail.nextId + 1 } }));
    return `d${n}`;
  }

  function freshCompose(id: string, mode: ComposeMode, src: Message | undefined, own = ""): ComposeState {
    const d = draftFor(mode, src, ME, (p) => `${p}${++seq}`);
    const sig = sigFor(get().mail, mode);
    return {
      id,
      mode,
      sourceId: d.sourceId,
      to: d.to,
      cc: d.cc,
      bcc: [],
      showBcc: false,
      subject: d.subject,
      sig,
      html: composeHtml(own, d.quote, sig),
      body: composeText(own, d.quote, sig),
      ownBody: own,
      attachments: d.attachments,
      rev: 1,
      savedAt: null,
      dirty: false,
      input: { to: "", cc: "", bcc: "" },
      suggest: null,
    };
  }

  /** New mail, Reply, Reply all or Forward. Opens inline in the reading
   * pane of the main window. */
  function compose(winId: string, mode: ComposeMode, sourceId?: string): string | undefined {
    const o = olOf(winId);
    if (!o) return undefined;
    const src = mode === "new" ? undefined : msgOf(sourceId ?? o.open ?? o.selection[0] ?? "");
    if (mode !== "new" && !src) return undefined;
    if (o.compose) parkCompose(winId);
    const id = newDraftId();
    const c = freshCompose(id, mode, src);
    patch(winId, (x) => ({ ...x, compose: c, ribbon: "message", prompt: null, preview: null }));
    emit({ type: "composeStarted", mode, sourceId: src?.id, draftId: id });
    for (const a of c.attachments) emit({ type: "attachmentAdded", name: a.name, draftId: id, via: "forward" });
    return id;
  }

  function resumeDraft(winId: string, d: Message) {
    const quoteStart = d.body.indexOf(RULE_NL);
    const quote = quoteStart >= 0 ? d.body.slice(quoteStart + RULE_NL.length) : "";
    const own = d.ownBody ?? "";
    /* the signature it was written with sits between the message and the quote */
    const head = quoteStart >= 0 ? d.body.slice(0, quoteStart) : d.body;
    const sig = head.startsWith(own) ? head.slice(own.length).replace(/^\n+/, "").replace(/\s+$/, "") : SIGNATURE;
    const c: ComposeState = {
      id: d.id,
      mode: d.draft?.mode ?? "new",
      sourceId: d.draft?.sourceId,
      to: d.to,
      cc: d.cc,
      bcc: d.bcc,
      showBcc: d.bcc.length > 0,
      subject: d.subject,
      sig,
      html: d.html ?? composeHtml(own, quote, sig),
      body: d.body,
      ownBody: own,
      attachments: d.attachments,
      rev: (olOf(winId)?.compose?.rev ?? 0) + 1,
      savedAt: d.draft?.savedAt ?? d.time,
      dirty: false,
      input: { to: "", cc: "", bcc: "" },
      suggest: null,
      ...(d.draft?.held ? { held: true } : {}),
    };
    patch(winId, (x) => ({ ...x, compose: c, ribbon: "message" }));
    emit({ type: "composeStarted", mode: c.mode, sourceId: c.sourceId, draftId: c.id });
  }

  const hasContent = (c: ComposeState) => !!(c.to.length || c.cc.length || c.bcc.length || c.subject.trim() || c.ownBody.trim() || c.attachments.length || c.input.to.trim());

  function draftMessage(c: ComposeState): Message {
    const src = c.sourceId ? msgOf(c.sourceId) : undefined;
    return {
      id: c.id,
      folder: F.drafts,
      from: ME,
      to: c.to.map(({ name, address }) => ({ name, address })),
      cc: c.cc.map(({ name, address }) => ({ name, address })),
      bcc: c.bcc.map(({ name, address }) => ({ name, address })),
      subject: c.subject,
      body: c.body,
      ownBody: c.ownBody,
      html: c.html,
      time: now(),
      unread: false,
      flagged: false,
      pinned: false,
      attachments: c.attachments,
      inReplyTo: c.mode === "reply" || c.mode === "replyAll" ? src?.id ?? c.sourceId : undefined,
      forwardOf: c.mode === "forward" ? src?.id ?? c.sourceId : undefined,
      external: false,
      focused: true,
      draft: { mode: c.mode, sourceId: c.sourceId, savedAt: now(), ...(c.held ? { held: true } : {}) },
    };
  }

  /** Save the draft now (auto-save calls this). */
  function saveDraft(winId: string) {
    const c = olOf(winId)?.compose;
    if (!c) return;
    const t = saveTimers.get(c.id);
    if (t) clearTimeout(t);
    saveTimers.delete(c.id);
    if (!hasContent(c)) return;
    mailDo({ type: "saveDraft", draft: draftMessage(c) });
    patchCompose(winId, (x) => (x.id === c.id ? { ...x, dirty: false, savedAt: now() } : x));
    emit({ type: "draftSaved", id: c.id, subject: c.subject });
  }

  /** Close the compose but keep what was written in Drafts. */
  function parkCompose(winId: string) {
    const c = olOf(winId)?.compose;
    if (!c) return;
    if (c.dirty || (hasContent(c) && !get().mail.messages.some((x) => x.id === c.id))) saveDraft(winId);
    patch(winId, (o) => ({ ...o, compose: null, ribbon: o.ribbon === "message" || o.ribbon === "insert" ? "home" : o.ribbon }));
  }

  function changed(winId: string) {
    const c = olOf(winId)?.compose;
    if (!c) return;
    const old = saveTimers.get(c.id);
    if (old) clearTimeout(old);
    saveTimers.set(
      c.id,
      setTimeout(() => {
        saveTimers.delete(c.id);
        const cur = olOf(winId)?.compose;
        if (cur?.id === c.id && cur.dirty) saveDraft(winId);
      }, 2000),
    );
  }

  function updateCompose(winId: string, p: Partial<Pick<ComposeState, "subject" | "html" | "body" | "ownBody" | "showBcc">>) {
    patchCompose(winId, (c) => ({ ...c, ...p, dirty: true }));
    changed(winId);
  }

  /** Type text into the body from outside the editor ("Do it for me"). */
  function typeBody(winId: string, text: string) {
    patchCompose(winId, (c) => {
      const own = c.ownBody + text;
      const quote = c.body.includes(RULE_NL) ? c.body.slice(c.body.indexOf(RULE_NL) + RULE_NL.length) : "";
      const sig = c.sig ?? SIGNATURE;
      return { ...c, ownBody: own, html: composeHtml(own, quote, sig), body: composeText(own, quote, sig), rev: c.rev + 1, dirty: true };
    });
    changed(winId);
  }

  function setInput(winId: string, field: RecipientField, text: string) {
    patchCompose(winId, (c) => ({ ...c, input: { ...c.input, [field]: text }, suggest: text.trim() ? { field, index: 0 } : null }));
  }
  function setSuggest(winId: string, s: ComposeState["suggest"]) {
    patchCompose(winId, (c) => ({ ...c, suggest: s }));
  }

  function addRecipient(winId: string, field: RecipientField, p: Person, via: "suggestion" | "typed" | "card", typed?: string) {
    const c = olOf(winId)?.compose;
    if (!c) return;
    const r: Recipient = { name: p.name, address: p.address.trim(), ...(isValidAddress(p.address) ? {} : { invalid: true }) };
    if (c[field].some((x) => x.address.toLowerCase() === r.address.toLowerCase())) {
      patchCompose(winId, (x) => ({ ...x, input: { ...x.input, [field]: "" }, suggest: null }));
      return;
    }
    patchCompose(winId, (x) => ({ ...x, [field]: [...x[field], r], input: { ...x.input, [field]: "" }, suggest: null, dirty: true }));
    changed(winId);
    /* what was in the box when the name was chosen ("pri", or a whole address) */
    const said = typed ?? (via === "suggestion" ? c.input[field] : undefined);
    emit({ type: "recipientAdded", field, address: r.address, name: r.name, via, external: isExternal(r.address), draftId: c.id, ...(said ? { typed: said } : {}) });
  }
  /** Enter, Tab, ; or leaving the box turns what was typed into a chip. */
  function commitTyped(winId: string, field: RecipientField) {
    const c = olOf(winId)?.compose;
    if (!c) return;
    const parts = c.input[field].split(/[;,]/).map((x) => x.trim()).filter(Boolean);
    if (!parts.length) {
      if (c.suggest) setSuggest(winId, null);
      return;
    }
    for (const part of parts) {
      const p = resolveTyped(get().mail.contacts, part);
      if (p) addRecipient(winId, field, p, "typed", part);
    }
  }
  function removeRecipient(winId: string, field: RecipientField, address: string) {
    const c = olOf(winId)?.compose;
    if (!c) return;
    patchCompose(winId, (x) => ({ ...x, [field]: x[field].filter((r) => r.address !== address), dirty: true }));
    changed(winId);
    emit({ type: "recipientRemoved", field, address, draftId: c.id });
  }

  /* ----- attachments ----- */

  /** Attach file > Browse this computer: the Open dialog, in Documents. */
  function browseToAttach(winId: string) {
    const fs = get().fs;
    const folder = knownFolderId(fs, "Documents") ?? "root";
    const fd: FileDialog = {
      mode: "open",
      purpose: { kind: "attach", winId },
      ownerId: winId,
      tabId: "",
      folder,
      history: [folder],
      index: 0,
      fileName: "",
      type: "all",
      selection: null,
      confirm: null,
      error: null,
      renaming: null,
      search: "",
    };
    b.closeTransient();
    set((s) => ({ ...s, fileDialog: fd }));
  }
  function attachNode(winId: string, nodeId: string, via: "computer" | "share" = "computer") {
    const fs = get().fs;
    const n = getNode(fs, nodeId);
    const c = olOf(winId)?.compose;
    if (!n || n.kind !== "file" || !c) return;
    const a: Attachment = { id: `a${++seq}`, name: n.name, path: pathOf(fs, n.id), ...(typeof n.content === "string" ? { content: n.content } : { bytes: n.bytes ?? 0 }) };
    patchCompose(winId, (x) => ({ ...x, attachments: [...x.attachments, a], dirty: true }));
    changed(winId);
    emit({ type: "attachmentAdded", name: a.name, path: a.path, draftId: c.id, via });
  }
  /** Attach file > a suggested file from OneDrive or the team's library: a
   * link to it, with who it works for from the file's own link settings. */
  function attachCloud(winId: string, nodeId: string) {
    const fs = get().fs;
    const n = getNode(fs, nodeId);
    const c = olOf(winId)?.compose;
    if (!n || n.kind !== "file" || !c || placeOf(fs, n.id) === "pc") return;
    const sh = sharingOf(n);
    const access: CloudAccess = scopeOf(sh) === "people" ? "recipientsEdit" : linkRoleOf(sh) === "view" ? "orgView" : "orgEdit";
    const a: Attachment = { id: `a${++seq}`, name: n.name, path: pathOf(fs, n.id), bytes: n.bytes ?? 0, cloud: { access } };
    patchCompose(winId, (x) => ({ ...x, attachments: [...x.attachments, a], dirty: true }));
    changed(winId);
    emit({ type: "attachmentAdded", name: a.name, path: a.path, draftId: c.id, via: "cloud", access });
  }
  /** The chip's Manage access: who the link works for. */
  function setCloudAccess(winId: string, attId: string, access: CloudAccess) {
    const c = olOf(winId)?.compose;
    const a = c?.attachments.find((x) => x.id === attId);
    if (!c || !a?.cloud) return;
    patchCompose(winId, (x) => ({ ...x, attachments: x.attachments.map((y) => (y.id === attId ? { ...y, cloud: { access } } : y)), dirty: true }));
    changed(winId);
    emit({ type: "cloudAccessSet", name: a.name, path: a.path, draftId: c.id, access });
  }
  /** The chip's Attach as a copy: the file itself goes, as it is now. */
  function attachAsCopy(winId: string, attId: string) {
    const c = olOf(winId)?.compose;
    const a = c?.attachments.find((x) => x.id === attId);
    if (!c || !a?.cloud || !a.path) return;
    const n = findByPath(get().fs, a.path);
    if (!n) return;
    const copy: Attachment = { id: a.id, name: n.name, path: a.path, ...(typeof n.content === "string" ? { content: n.content } : { bytes: n.bytes ?? 0 }) };
    patchCompose(winId, (x) => ({ ...x, attachments: x.attachments.map((y) => (y.id === attId ? copy : y)), dirty: true }));
    changed(winId);
    emit({ type: "attachedAsCopy", name: a.name, path: a.path, draftId: c.id });
  }
  /** Suggested files for Attach file: the newest in OneDrive and the team's library. */
  function suggestedFiles(): { id: string; name: string; where: string }[] {
    const fs = get().fs;
    return Object.values(fs.nodes)
      .filter((n) => n.kind === "file" && placeOf(fs, n.id) !== "pc" && !isInBin(fs, n.id))
      .sort((p, q) => q.modified - p.modified)
      .slice(0, 10)
      .map((n) => ({ id: n.id, name: n.name, where: pathOf(fs, n.id) }));
  }

  function removeAttachment(winId: string, attId: string) {
    const c = olOf(winId)?.compose;
    const a = c?.attachments.find((x) => x.id === attId);
    if (!c || !a) return;
    patchCompose(winId, (x) => ({ ...x, attachments: x.attachments.filter((y) => y.id !== attId), dirty: true }));
    changed(winId);
    emit({ type: "attachmentRemoved", name: a.name, draftId: c.id });
  }

  const findAtt = (msgId: string, attId: string, winId?: string): Attachment | undefined => {
    const c = winId ? olOf(winId)?.compose : undefined;
    return msgOf(msgId)?.attachments.find((a) => a.id === attId) ?? (c?.id === msgId ? c.attachments.find((a) => a.id === attId) : undefined);
  };

  function previewAttachment(winId: string, msgId: string, attId: string) {
    const a = findAtt(msgId, attId, winId);
    if (!a) return;
    patch(winId, (o) => ({ ...o, preview: { msgId, attId, fromCompose: o.compose?.id === msgId } }));
    emit({ type: "attachmentOpened", name: a.name, id: msgId, how: "preview" });
  }
  function closePreview(winId: string) {
    patch(winId, (o) => ({ ...o, preview: null }));
  }
  function openAttachment(winId: string, msgId: string, attId: string) {
    const a = findAtt(msgId, attId, winId);
    if (!a) return;
    const opener = openerFor(a.name);
    if (!opener) return previewAttachment(winId, msgId, attId);
    emit({ type: "attachmentOpened", name: a.name, id: msgId, how: "open" });
    patch(winId, (o) => ({ ...o, preview: null }));
    opener(a, { notepad: (name, text) => b.openNotepadText(name, text), excel: (name, content) => b.openExcelText(name, content), word: (name, content) => b.openWordText(name, content), edge: (name, content) => (b.openEdgeText ? b.openEdgeText(name, content) : previewAttachment(winId, msgId, attId)), preview: () => previewAttachment(winId, msgId, attId) });
  }

  /** Download: the Save As dialog, in Downloads. */
  function saveAttachment(winId: string, msgId: string, attId: string) {
    const a = findAtt(msgId, attId, winId);
    if (!a) return;
    const fs = get().fs;
    const folder = knownFolderId(fs, "Downloads") ?? knownFolderId(fs, "Documents") ?? "root";
    b.closeTransient();
    set((s) => ({
      ...s,
      fileDialog: {
        mode: "save",
        purpose: { kind: "saveAttachment", winId, msgId, attId },
        ownerId: winId,
        tabId: "",
        folder,
        history: [folder],
        index: 0,
        fileName: a.name,
        type: "all",
        selection: null,
        confirm: null,
        error: null,
        renaming: null,
        search: "",
      },
    }));
  }
  /** The file the Save As dialog should write for an attachment. */
  function attachmentFile(msgId: string, attId: string, winId?: string) {
    const a = findAtt(msgId, attId, winId);
    return a ? { name: a.name, content: a.content ?? "", bytes: typeof a.content === "string" ? undefined : a.bytes ?? 0 } : undefined;
  }
  function attachmentSaved(msgId: string, name: string, fs: SimFs, nodeId: string) {
    const n = getNode(fs, nodeId);
    if (!n) return;
    emit({ type: "attachmentSaved", name, path: pathOf(fs, nodeId), folder: n.parent ? pathOf(fs, n.parent) : "", id: msgId });
  }

  /* ----- send and discard ----- */

  function send(winId: string, skip: { subject?: boolean; attach?: boolean } = {}) {
    // Anything still typed in a recipient box counts, as in Outlook.
    for (const f of ["to", "cc", "bcc"] as const) if (olOf(winId)?.compose?.input[f].trim()) commitTyped(winId, f);
    const c = olOf(winId)?.compose;
    if (!c) return;
    if (!c.to.length && !c.cc.length && !c.bcc.length) {
      prompt(winId, { kind: "noRecipients", title: "Add a recipient", body: "This message must have at least one recipient. Type a name or an email address in the To box.", buttons: [{ id: "ok", label: "OK", primary: true }] });
      return;
    }
    const bad = [...c.to, ...c.cc, ...c.bcc].filter((r) => r.invalid);
    if (bad.length) {
      prompt(winId, {
        kind: "badAddress",
        title: "Check the address",
        body: `${bad[0].address} isn't a valid email address. Remove it, or fix it and try again.`,
        buttons: [{ id: "ok", label: "OK", primary: true }],
      });
      return;
    }
    if (!c.subject.trim() && !skip.subject) {
      prompt(winId, {
        kind: "noSubject",
        title: "Send without a subject?",
        body: "This message doesn't have a subject. Do you want to send it anyway?",
        buttons: [
          { id: "send", label: "Send", primary: true, run: () => send(winId, { ...skip, subject: true }) },
          { id: "dontSend", label: "Don't send" },
        ],
      });
      return;
    }
    if (!c.attachments.length && mentionsAttachment(c.ownBody) && !skip.attach) {
      prompt(winId, {
        kind: "forgotAttachment",
        title: "Did you mean to attach files?",
        body: "You mentioned an attachment in your message, but there isn't one attached. Do you want to send it anyway?",
        buttons: [
          { id: "send", label: "Send", run: () => send(winId, { ...skip, attach: true }) },
          { id: "dontSend", label: "Don't send", primary: true },
        ],
      });
      return;
    }
    const m = draftMessage(c);
    const preview: SendPreview = {
      id: m.id,
      mode: c.mode,
      to: m.to.map((p) => p.address),
      cc: m.cc.map((p) => p.address),
      bcc: m.bcc.map((p) => p.address),
      subject: m.subject,
      body: m.body,
      ownBody: m.ownBody ?? "",
      attachments: m.attachments.map((a) => a.name),
      files: m.attachments.map((a) => ({ name: a.name, path: a.path ?? "", kind: a.cloud ? "link" : "copy", ...(a.cloud ? { access: a.cloud.access } : {}) })),
      ...(m.inReplyTo ? { inReplyTo: m.inReplyTo } : {}),
      ...(m.forwardOf ? { forwardOf: m.forwardOf } : {}),
    };
    // A step that teaches putting it right before it goes keeps it back:
    // the draft stays open, just as it was, and the step says what to change.
    const held = sendCheck?.(preview);
    if (held) {
      heldIds.add(c.id);
      // Marked on the draft as well, so it is still known after a reload.
      patchCompose(winId, (x) => (x.id === c.id ? { ...x, held: true } : x));
      // Saved to Drafts the usual way: "Draft saved at" shows, as it does
      // for any save (no step's check reads draftSaved).
      saveDraft(winId);
      emit({ type: "sendHeld", draftId: c.id, reason: held });
      return;
    }
    heldIds.delete(c.id);
    const t = saveTimers.get(c.id);
    if (t) clearTimeout(t);
    saveTimers.delete(c.id);
    // A link attached from OneDrive or the library: sending it shares the file
    // with the recipients, or makes the company-wide link, as the chip said.
    const links = m.attachments.filter((a) => a.cloud && a.path);
    for (const a of links) {
      const node = findByPath(get().fs, a.path!);
      if (!node) continue;
      const acc = a.cloud!.access;
      if (acc === "recipientsEdit" || acc === "recipientsView") {
        const people = [...m.to, ...m.cc, ...m.bcc].map((p) => ({ address: p.address, name: p.name }));
        const r = applyShare(get().fs, { type: "grant", id: node.id, people, role: acc === "recipientsEdit" ? "edit" : "view", now: now() });
        if (r.ok) set((s) => ({ ...s, fs: r.fs }));
      } else {
        const role = acc === "orgEdit" ? "edit" : "view";
        const sh = sharingOf(node);
        if (!sh.links.some((l) => l.scope === "org" && l.role === role)) {
          const before = { scope: sh.linkScope, role: sh.linkRole };
          let fs2 = applyShare(get().fs, { type: "setLinkScope", id: node.id, scope: "org", role }).fs;
          fs2 = applyShare(fs2, { type: "copyLink", id: node.id, now: now() }).fs;
          const n2 = fs2.nodes[node.id];
          // The file's own link settings stay as they were.
          if (n2?.share) {
            const share = { ...n2.share };
            if (before.scope) share.linkScope = before.scope;
            else delete share.linkScope;
            if (before.role) share.linkRole = before.role;
            else delete share.linkRole;
            fs2 = { ...fs2, nodes: { ...fs2.nodes, [node.id]: { ...n2, share } } };
          }
          set((s) => ({ ...s, fs: fs2 }));
        }
      }
    }
    mailDo({ type: "send", message: m, now: now(), ...(answers ? { only: answers() } : {}) });
    emit({ type: "mailSent", ...preview });
    finishCompose(winId);
  }

  function finishCompose(winId: string) {
    const o = olOf(winId);
    if (!o) return;
    if (o.role === "compose") {
      b.closeWin(winId, true);
      return;
    }
    patch(winId, (x) => ({ ...x, compose: null, ribbon: "home", open: x.open && msgOf(x.open)?.folder !== F.drafts ? x.open : null, selection: x.open && msgOf(x.open)?.folder !== F.drafts ? x.selection : [] }));
  }

  function discard(winId: string, confirm = true) {
    const c = olOf(winId)?.compose;
    if (!c) return;
    const run = () => {
      const t = saveTimers.get(c.id);
      if (t) clearTimeout(t);
      saveTimers.delete(c.id);
      mailDo({ type: "discardDraft", id: c.id });
      emit({ type: "draftDiscarded", id: c.id });
      finishCompose(winId);
    };
    if (!confirm || !hasContent(c)) return run();
    prompt(winId, {
      kind: "discard",
      title: "Discard message?",
      body: "Are you sure you want to discard this message? You won't be able to get it back.",
      buttons: [
        { id: "discard", label: "Discard", primary: true, run },
        { id: "cancel", label: "Cancel" },
      ],
    });
  }

  /** "Put this step back" (and "Do it for me", which puts a wrong go back
   *  first): a draft that Send kept back goes, from its window and from
   *  Drafts, so no stray copy of the wrong email is left behind. */
  function dropHeld() {
    // Ones held before a reload carry the mark on the window or the draft.
    for (const w of get().wm.wins) {
      const c = olOf(w.id)?.compose;
      if (c?.held) heldIds.add(c.id);
    }
    for (const x of get().mail.messages) if (x.folder === F.drafts && x.draft?.held) heldIds.add(x.id);
    for (const id of heldIds) {
      for (const w of get().wm.wins) if (olOf(w.id)?.compose?.id === id) discard(w.id, false);
      const t = saveTimers.get(id);
      if (t) clearTimeout(t);
      saveTimers.delete(id);
      if (get().mail.messages.some((x) => x.id === id && x.folder === F.drafts)) mailDo({ type: "discardDraft", id });
    }
    heldIds.clear();
  }

  /** Open the message being written in its own window. */
  function popOut(winId: string): string | undefined {
    const o = olOf(winId);
    const c = o?.compose;
    if (!o || !c || o.role === "compose") return undefined;
    const id = `outlook-c${get().wm.opened + 1}`;
    const st: OutlookState = { ...newOutlookState("compose"), compose: { ...c, rev: c.rev + 1 } };
    patch(winId, (x) => ({ ...x, compose: null, ribbon: "home" }));
    set((s) => ({ ...s, apps: { ...s.apps, [id]: st }, anim: { ...s.anim, [id]: "open" } }));
    b.wm({ type: "open", id, app: "outlook", title: c.subject || "Untitled - Message", bounds: { x: 230, y: 24, w: 820, h: 600 } });
    emit({ type: "composePoppedOut", draftId: c.id });
    return id;
  }

  /** A pop-out window closing with its X: Outlook keeps the draft. */
  function closingComposeWindow(winId: string) {
    const c = olOf(winId)?.compose;
    if (c && hasContent(c)) saveDraft(winId);
  }

  /* ----- links ----- */

  function hoverLink(winId: string, msgId: string, link: MailLink) {
    if (olOf(winId)?.linkTip === link.href) return;
    patch(winId, (o) => ({ ...o, linkTip: link.href }));
    emit({ type: "linkHovered", id: msgId, linkId: link.id, href: link.href });
  }
  function leaveLink(winId: string) {
    patch(winId, (o) => (o.linkTip ? { ...o, linkTip: null } : o));
  }
  function clickLink(winId: string, msgId: string, link: MailLink) {
    mailDo({ type: "clickLink", id: msgId, linkId: link.id });
    emit({ type: "linkClicked", id: msgId, linkId: link.id, href: link.href, safe: link.safe });
    if (link.opens && b.openUrl) {
      leaveLink(winId);
      return b.openUrl(link.opens);
    }
    note(winId, "This link didn't open", `On a work computer this would open ${link.href.replace(/^https?:\/\//, "").split("/")[0]} in your web browser. Links never open on this practice computer.`);
  }

  /* ----- new mail arriving ----- */

  function tick() {
    const m = get().mail;
    if (!m.pending.length) return;
    const r = mailDo({ type: "tick", now: now() });
    for (const id of r.ids) {
      const x = msgOf(id);
      if (!x) continue;
      emit({ type: "mailReceived", id, from: x.from.address, subject: x.subject });
      const t: Toast = { id: `t${++seq}`, app: "outlook", title: x.from.name, body: x.subject, msgId: id, at: now() };
      set((s) => ({ ...s, toasts: [...s.toasts, t].slice(-3) }));
      setTimeout(() => dismissToast(t.id), 8000);
    }
  }
  function dismissToast(id: string) {
    set((s) => (s.toasts.some((t) => t.id === id) ? { ...s, toasts: s.toasts.filter((t) => t.id !== id) } : s));
  }
  function toastClick(id: string) {
    const t = get().toasts.find((x) => x.id === id);
    dismissToast(id);
    if (!t?.msgId) return;
    const w = open();
    const m = msgOf(t.msgId);
    if (!m) return;
    selectFolder(w, m.folder);
    if (m.folder === F.inbox) setTab(w, m.focused ? "focused" : "other");
    openMessage(w, m.id);
  }

  /* ----- Explorer's Share ----- */

  function shareFiles(nodeIds: string[]) {
    const w = open();
    compose(w, "new");
    for (const id of nodeIds) attachNode(w, id, "share");
  }

  /* ----- view ----- */

  function setView(winId: string, p: Partial<Pick<OutlookState, "folderPane" | "readingPane" | "focusedInbox" | "favOpen" | "accountOpen">>) {
    patch(winId, (o) => ({ ...o, ...p }));
  }

  /* ----- Settings, and the signatures in it ----- */

  const patchSettings = (winId: string, fn: (x: OutlookSettings) => OutlookSettings) => patch(winId, (o) => (o.settings ? { ...o, settings: fn(o.settings) } : o));

  /** The cog at the top right: Settings opens on Accounts, as in the new Outlook. */
  function openSettings(winId: string, section: SettingsSection = "accounts", page?: string) {
    const p = page ?? SETTINGS_PAGES[section].pages[0];
    b.closeTransient();
    patch(winId, (o) => ({ ...o, settings: { section, page: p, edit: null } }));
    emit({ type: "settingsOpened", section: SETTINGS_PAGES[section].label, page: p });
  }
  function settingsGo(winId: string, section: SettingsSection, page?: string) {
    const st = olOf(winId)?.settings;
    if (!st) return openSettings(winId, section, page);
    const p = page ?? SETTINGS_PAGES[section].pages[0];
    if (st.section === section && st.page === p) return;
    patchSettings(winId, (x) => ({ ...x, section, page: p, edit: null }));
    emit({ type: "settingsOpened", section: SETTINGS_PAGES[section].label, page: p });
  }
  function sigUnsaved(winId: string): boolean {
    const e = olOf(winId)?.settings?.edit;
    if (!e) return false;
    const s = sigsOf(get().mail);
    const x = e.orig !== null ? s.list.find((y) => y.name === e.orig) : undefined;
    if (!x) return !!(e.name.trim() || e.text.trim());
    return x.name !== e.name || x.text !== e.text || (s.onNew === x.name) !== e.forNew || (s.onReply === x.name) !== e.forReply;
  }
  function closeSettings(winId: string) {
    if (!olOf(winId)?.settings) return;
    const unsaved = sigUnsaved(winId);
    patch(winId, (o) => ({ ...o, settings: null }));
    emit({ type: "settingsClosed", unsaved });
  }
  /** Edit a saved signature (the pencil), or Add signature (null). */
  function sigEdit(winId: string, name: string | null) {
    const s = sigsOf(get().mail);
    const x = name !== null ? s.list.find((y) => y.name === name) : undefined;
    patchSettings(winId, (st) => ({
      ...st,
      edit: x ? { orig: x.name, name: x.name, text: x.text, forNew: s.onNew === x.name, forReply: s.onReply === x.name } : { orig: null, name: "", text: "", forNew: false, forReply: false },
    }));
  }
  function sigPatch(winId: string, p: Partial<Pick<NonNullable<OutlookSettings["edit"]>, "name" | "text" | "forNew" | "forReply">>) {
    patchSettings(winId, (st) => (st.edit ? { ...st, edit: { ...st.edit, ...p, error: undefined } } : st));
  }
  function sigCancel(winId: string) {
    patchSettings(winId, (st) => ({ ...st, edit: null }));
  }
  function sigSave(winId: string) {
    const e = olOf(winId)?.settings?.edit;
    if (!e) return;
    const r = saveSignature(get().mail, e.orig, { name: e.name, text: e.text }, e.forNew, e.forReply);
    if (r.error) return patchSettings(winId, (st) => (st.edit ? { ...st, edit: { ...st.edit, error: r.error } } : st));
    mailDo({ type: "setSignatures", sigs: r.sigs });
    patchSettings(winId, (st) => ({ ...st, edit: null, savedAt: now() }));
    const name = e.name.trim();
    emit({ type: "signatureSaved", name, text: r.sigs.list.find((x) => x.name === name)?.text ?? e.text, forNew: r.sigs.onNew === name, forReply: r.sigs.onReply === name });
  }
  function sigDelete(winId: string, name: string) {
    prompt(winId, {
      kind: "deleteForever",
      title: "Delete signature?",
      body: `The signature "${name}" will be deleted. Messages you have already sent keep it.`,
      buttons: [
        {
          id: "ok",
          label: "Delete",
          primary: true,
          run: () => {
            mailDo({ type: "setSignatures", sigs: deleteSignature(get().mail, name) });
            emit({ type: "signatureDeleted", name });
          },
        },
        { id: "cancel", label: "Cancel" },
      ],
    });
  }
  /** Message > Signature: put a saved signature into the message being written. */
  function insertSignature(winId: string, name: string) {
    const c = olOf(winId)?.compose;
    const x = sigsOf(get().mail).list.find((y) => y.name === name);
    if (!c || !x) return;
    patchCompose(winId, (cc) => {
      const quote = cc.body.includes(RULE_NL) ? cc.body.slice(cc.body.indexOf(RULE_NL) + RULE_NL.length) : "";
      return { ...cc, sig: x.text, html: swapSigHtml(cc.html, x.text), body: composeText(cc.ownBody, quote, x.text), rev: cc.rev + 1, dirty: true };
    });
    changed(winId);
    emit({ type: "signatureInserted", name, draftId: c.id });
  }

  /* ----- keyboard ----- */

  /** Outlook's shortcuts. Returns true when the key was used. */
  function onKey(winId: string, e: { key: string; ctrlKey: boolean; shiftKey: boolean; altKey: boolean }, inField: boolean): boolean {
    const o = olOf(winId);
    if (o?.settings && !o.prompt) {
      if (e.key === "Escape") {
        if (o.settings.edit) sigCancel(winId);
        else closeSettings(winId);
        return true;
      }
      return false;
    }
    if (!o || o.prompt || o.preview) {
      if (o?.preview && e.key === "Escape") {
        closePreview(winId);
        return true;
      }
      return false;
    }
    const k = e.key.toLowerCase();
    const ctrl = e.ctrlKey;
    if (o.compose && ctrl && e.key === "Enter") {
      send(winId);
      return true;
    }
    if (o.compose && ctrl && k === "s") {
      saveDraft(winId);
      return true;
    }
    if (inField) return false;
    if (o.role === "compose") return false;
    if (ctrl && k === "n" && !e.shiftKey) compose(winId, "new");
    else if (ctrl && e.shiftKey && k === "r") compose(winId, "replyAll");
    else if (ctrl && k === "r") compose(winId, "reply");
    else if (ctrl && k === "f" && !e.shiftKey) compose(winId, "forward");
    else if (ctrl && k === "q") markRead(winId, false);
    else if (ctrl && k === "u") markRead(winId, true);
    else if (ctrl && k === "a") selectAll(winId);
    else if (e.key === "Insert") flag(winId);
    else if (e.key === "Delete" && !o.compose) del(winId);
    else if (e.key === "ArrowDown" && !o.compose) step(winId, 1, e.shiftKey);
    else if (e.key === "ArrowUp" && !o.compose) step(winId, -1, e.shiftKey);
    else if (e.key === "Escape" && o.search.active) clearSearch(winId);
    else return false;
    return true;
  }

  return {
    olOf,
    mainId,
    open,
    setModule,
    setRibbon,
    selectFolder,
    setTab,
    openMessage,
    selectAll,
    step,
    markRead,
    flag,
    pin,
    del,
    move,
    archive,
    report,
    notJunk,
    undo,
    toast,
    prompt,
    closePrompt,
    note,
    startNewFolder,
    cancelNewFolder,
    createFolder,
    renameFolder,
    startRenameFolder: (winId: string, id: string) => patch(winId, (o) => ({ ...o, renaming: id })),
    deleteFolder,
    emptyFolder,
    setSearchText,
    runSearch,
    clearSearch,
    compose,
    saveDraft,
    parkCompose,
    updateCompose,
    typeBody,
    setInput,
    setSuggest,
    addRecipient,
    commitTyped,
    removeRecipient,
    browseToAttach,
    attachNode,
    removeAttachment,
    attachCloud,
    setCloudAccess,
    attachAsCopy,
    suggestedFiles,
    previewAttachment,
    closePreview,
    openAttachment,
    saveAttachment,
    attachmentFile,
    attachmentSaved,
    answerOnly,
    send,
    holdSend,
    dropHeld,
    discard,
    popOut,
    closingComposeWindow,
    hoverLink,
    leaveLink,
    clickLink,
    tick,
    dismissToast,
    toastClick,
    shareFiles,
    setView,
    onKey,
    openSettings,
    settingsGo,
    closeSettings,
    sigEdit,
    sigPatch,
    sigCancel,
    sigSave,
    sigDelete,
    insertSignature,
    visible: (winId: string) => {
      const o = olOf(winId);
      return o ? visibleMessages(get().mail, o) : [];
    },
  };
}
