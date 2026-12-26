/* "Do it for me" for Outlook: each action moves the pretend pointer to the
 * real control, presses it, types where typing is needed, and waits, as
 * the File Explorer and Notepad actions do. Every event these cause
 * carries auto: true. */

import type { Controller } from "../controller";
import { findByPath, knownFolderId, type KnownFolder } from "../fs";
import type { OutlookState, RecipientField, SettingsSection, SimState } from "../types";
import { CLOUD_ACCESS_LABEL, F, folderId, folderName, sigsOf, suggest, type CloudAccess } from "./mail";
import { SETTINGS_PAGES } from "./olController";

export interface PerformKit {
  ctl: Controller;
  point: (sim: string, label: string) => Promise<boolean>;
  settle: () => Promise<void>;
  sleep: (ms: number) => Promise<void>;
  setGhost: (g: null | { x: number; y: number; label: string; press: boolean } | ((g: { x: number; y: number; label: string; press: boolean } | null) => { x: number; y: number; label: string; press: boolean } | null)) => void;
  find: (sim: string) => HTMLElement | null;
  st: () => SimState;
  root: HTMLElement;
  last: () => { x: number; y: number };
  setLast: (p: { x: number; y: number }) => void;
  toDesign: (x: number, y: number) => { x: number; y: number };
}

/** The action names, and what each takes. */
export const MAIL_ACTIONS = new Set([
  "openOutlook", //                       no argument
  "selectFolder", //                      "Deliveries" | { folder }
  "setMailTab", //                        "focused" | "other"
  "openMail", //                          id | { id }
  "newMail", //                           no argument
  "reply", //                             id? | { id? }   (the open message when left out)
  "replyAll", //                          id? | { id? }
  "forward", //                           id? | { id? }
  "addRecipient", //                      { text, field?: "to"|"cc"|"bcc", via?: "suggestion"|"typed", address? }
  "removeRecipient", //                   { address, field? }
  "showBcc", //                           no argument
  "typeSubject", //                       "text" | { text }
  "typeBody", //                          "text" | { text }
  "attachFile", //                        "Documents/Timesheets/Timesheet 23-11-2026.xlsx" | { path }
  "removeAttachment", //                  "name" | { name }
  "sendMail", //                          { confirm?: "send" | "dontSend" } for the prompts
  "discardMail", //                       no argument (answers the confirm with Discard)
  "popOutMail", //                        no argument
  "deleteMail", //                        id? | { id? }
  "undoMail", //                          no argument (the Undo on the toast)
  "archiveMail", //                       id? | { id? }
  "moveMail", //                          { id?, to }     (Move to menu)
  "dragMail", //                          { id, to }      (drag onto the folder)
  "flagMail", //                          id? | { id? }
  "pinMail", //                           id? | { id? }
  "markRead", //                          { id?, unread?: boolean }
  "reportMail", //                        { id?, as: "phishing" | "junk" }
  "createMailFolder", //                  "name" | { name, parent? }
  "searchMail", //                        "query" | { query }
  "clearSearch", //                       no argument
  "previewAttachment", //                 { id, name }
  "openAttachment", //                    { id, name }
  "saveAttachment", //                    { id, name, folder?: "Documents/Invoices", as?: "new name" }
  "hoverLink", //                         { id, linkId }
  "clickLink", //                         { id, linkId }
  "answerPrompt", //                      "send" | "dontSend" | "discard" | "report" | "ok" | "cancel"
  "openToast", //                         no argument (the newest Windows notification)
  "openPerson", //                        { id?, address, field?: "from"|"to"|"cc" }  (the contact card)
  "openSettings", //                      { section?: "accounts", page?: "Signatures" }  (the cog, then the page)
  "editSignature", //                     { name, replace?: { from, to }, text?, forNew?, forReply? }  (the pencil, then the box)
  "saveSignature", //                     no argument (Save)
  "closeSettings", //                     no argument (the X)
  "insertSignature", //                   "name" | { name }  (Message > Signature, then the signature)
  "attachCloud", //                       "name" | { name }  (Attach file > a suggested file: a link)
  "cloudAccess", //                       { name, access }  (the chip's menu > Manage access)
  "attachCopy", //                        "name" | { name }  (the chip's menu > Attach as a copy)
]);

type A = Record<string, unknown>;

export async function performMail(action: string, arg: unknown, k: PerformKit) {
  const { ctl, point, settle, sleep, setGhost, find, st } = k;
  const m = ctl.mail;
  const a = (arg && typeof arg === "object" ? arg : {}) as A;
  const str = typeof arg === "string" ? arg : "";
  const s = (key: string) => (typeof a[key] === "string" ? (a[key] as string) : "");
  const ol = (w: string) => st().apps[w] as OutlookState;

  const ensure = async (): Promise<string> => {
    const id = m.mainId();
    const win = id ? st().wm.wins.find((w) => w.id === id) : undefined;
    if (!id || !win) {
      await point("taskbar.outlook", "Opening Outlook");
      const w = m.open();
      await settle();
      await sleep(300);
      return w;
    }
    if (win.minimised || st().wm.focus !== id) {
      await point("taskbar.outlook", "Bringing Outlook to the front");
      ctl.focusWin(id);
      await settle();
    }
    if (ol(id).preview) {
      await point("outlook.preview.close", "Closing the preview");
      m.closePreview(id);
      await settle();
    }
    if (ol(id).settings && !["openSettings", "editSignature", "saveSignature", "closeSettings"].includes(action)) {
      await point("outlook.settings.close", "Closing Settings");
      m.closeSettings(id);
      await settle();
    }
    return id;
  };
  /** The window to write in: a popped-out message, or the main window.
   *  The Outlook window in front comes first when it has a message open, so
   *  a New mail started in the main window is the one written in, not a
   *  draft the learner popped out earlier (UAT 26 Dec). */
  const composeWin = async (): Promise<string> => {
    const front = st().wm.focus;
    const fw = front ? st().wm.wins.find((w) => w.id === front && w.app === "outlook" && !w.minimised) : undefined;
    if (fw && ol(fw.id)?.compose) return fw.id;
    const pop =st().wm.wins.filter((w) => w.app === "outlook" && (st().apps[w.id] as OutlookState)?.role === "compose").sort((x, y) => y.z - x.z)[0];
    if (pop) {
      if (st().wm.focus !== pop.id) ctl.focusWin(pop.id);
      return pop.id;
    }
    const w = await ensure();
    if (!ol(w).compose) throw new Error("No message is being written. Start one with newMail, reply, replyAll or forward first.");
    return w;
  };
  const typeChars = async (text: string, put: (t: string) => void, ms = 55) => {
    let t = "";
    for (const ch of text) {
      t += ch;
      put(t);
      await sleep(ms);
    }
  };
  const showFolder = async (w: string, folder: string) => {
    const o = ol(w);
    if (o.search.active) {
      await point("outlook.search.clear", "Clearing the search");
      m.clearSearch(w);
      await settle();
    }
    if (ol(w).folder !== folder || ol(w).module !== "mail") {
      if (!ol(w).folderPane) m.setView(w, { folderPane: true });
      const name = folderName(st().mail, folder);
      await point(`outlook.folder.${name}`, `Opening ${name}`);
      m.selectFolder(w, folder);
      await settle();
    }
  };
  const showMsg = async (w: string, id: string) => {
    let x = st().mail.messages.find((y) => y.id === id);
    // an email on its way (an automatic reply) is waited for, up to 8 seconds
    for (let i = 0; !x && i < 40 && st().mail.pending?.some((p) => p.message.id === id); i++) {
      await sleep(200);
      x = st().mail.messages.find((y) => y.id === id);
    }
    if (!x) throw new Error(`There is no email with the id ${id}`);
    const visible = m.visible(w).some((y) => y.id === id);
    if (!visible) {
      await showFolder(w, x.folder);
      if (x.folder === F.inbox && ol(w).focusedInbox && ol(w).tab !== (x.focused ? "focused" : "other")) {
        await point(`outlook.tab.${x.focused ? "focused" : "other"}`, x.focused ? "Choosing Focused" : "Choosing Other");
        m.setTab(w, x.focused ? "focused" : "other");
        await settle();
      }
    }
    return x;
  };
  /** An email by id, or "newest:Booking confirmed" for the newest whose subject starts so
   *  (one that a website sent during the lesson, whose id is not known ahead). */
  const resolveId = (id: string) => {
    if (!id.startsWith("newest:")) return id;
    const want = id.slice(7).toLowerCase();
    const hit = st().mail.messages.filter((y) => y.subject.toLowerCase().startsWith(want) && y.folder === F.inbox).sort((p, q) => q.time - p.time)[0];
    if (!hit) throw new Error(`No email whose subject starts ${id.slice(7)}`);
    return hit.id;
  };
  const openMsg = async (w: string, given: string) => {
    const id = resolveId(given);
    const x = await showMsg(w, id);
    if (ol(w).open !== id || ol(w).selection.length !== 1) {
      await point(`outlook.msg.${id}`, `Opening "${x.subject}"`);
      m.openMessage(w, id);
      await settle();
    }
    return x;
  };
  const target = async (w: string) => {
    const given = str || s("id") || ol(w).open || "";
    if (!given) throw new Error("Say which email, or open one first.");
    return (await openMsg(w, given)).id;
  };
  /** Navigate the Save As / Open dialog to a folder like "Documents/Invoices". */
  const dialogTo = async (path: string) => {
    const parts = path.split("/").filter(Boolean);
    const top = knownFolderId(st().fs, parts[0] as KnownFolder) ?? findByPath(st().fs, parts[0])?.id;
    if (!top) throw new Error(`No folder called ${parts[0]}`);
    if (st().fileDialog?.folder !== top || parts.length > 1) {
      await point(`saveas.nav.${parts[0]}`, `Opening ${parts[0]}`);
      ctl.fdNavigate(top);
      await settle();
    }
    for (let i = 1; i < parts.length; i++) {
      const n = findByPath(st().fs, parts.slice(0, i + 1).join("/"));
      if (!n) throw new Error(`No folder at ${parts.slice(0, i + 1).join("/")}`);
      await point(`saveas.item.${parts[i]}`, `Opening ${parts[i]}`);
      ctl.fdNavigate(n.id);
      await settle();
    }
  };
  /** Press a button in the Outlook prompt now showing. */
  const answer = async (w: string, choice: string) => {
    const p = ol(w)?.prompt;
    if (!p) return false;
    const b = p.buttons.find((x) => x.id === choice);
    if (!b) throw new Error(`The "${p.title}" box has no ${choice} button`);
    await point(`outlook.prompt.${choice}`, `Choosing ${b.label}`);
    m.closePrompt(w, choice);
    await settle();
    return true;
  };

  switch (action) {
    case "openOutlook":
      await ensure();
      return;
    case "selectFolder": {
      const w = await ensure();
      const f = folderId(st().mail, str || s("folder"));
      if (!f) throw new Error(`No mail folder called ${str || s("folder")}`);
      await showFolder(w, f);
      return;
    }
    case "setMailTab": {
      const w = await ensure();
      const tab = (str || s("tab") || "focused") as "focused" | "other";
      await showFolder(w, F.inbox);
      await point(`outlook.tab.${tab}`, tab === "focused" ? "Choosing Focused" : "Choosing Other");
      m.setTab(w, tab);
      return;
    }
    case "openMail": {
      const w = await ensure();
      await openMsg(w, str || s("id"));
      return;
    }
    case "newMail": {
      const w = await ensure();
      if (ol(w).ribbon !== "home") m.setRibbon(w, "home");
      await point("outlook.newMail", "Choosing New mail");
      m.compose(w, "new");
      await settle();
      return;
    }
    case "reply":
    case "replyAll":
    case "forward": {
      const w = await ensure();
      const id = await target(w);
      const label = action === "reply" ? "Reply" : action === "replyAll" ? "Reply all" : "Forward";
      await point(`outlook.read.${action}`, `Choosing ${label}`);
      m.compose(w, action, id);
      await settle();
      return;
    }
    case "addRecipient": {
      const w = await composeWin();
      const field = (s("field") || "to") as RecipientField;
      const text = s("text") || str || s("address");
      const via = s("via") || (s("address") || !text.includes("@") ? "suggestion" : "typed");
      if (field === "bcc" && !ol(w).compose?.showBcc) {
        await point("outlook.compose.bccToggle", "Showing Bcc");
        m.updateCompose(w, { showBcc: true });
        await settle();
      }
      const want = s("address").toLowerCase();
      const chipsNow = () => ol(w).compose?.[field].map((r) => r.address.toLowerCase()) ?? [];
      /* already there (the learner added them, or a go before this one did): nothing to type */
      if (want && chipsNow().includes(want)) {
        if (ol(w).compose?.input[field]) m.setInput(w, field, "");
        return;
      }
      const before = new Set(chipsNow());
      await point(`outlook.compose.${field}`, `Typing in the ${field === "to" ? "To" : field === "cc" ? "Cc" : "Bcc"} box`);
      find(`outlook.compose.${field}`)?.focus({ preventScroll: true });
      await typeChars(text, (t) => m.setInput(w, field, t), 80);
      await sleep(400);
      if (via === "suggestion") {
        const c = ol(w).compose!;
        /* the suggestions for what it typed, even if the box has lost what was in it */
        const list = suggest(st().mail.contacts, text, [...c.to, ...c.cc, ...c.bcc].map((r) => r.address));
        const pick = list.find((p) => p.address.toLowerCase() === want) ?? list[0];
        if (!pick) throw new Error(`No suggestion matches "${text}"`);
        await point(`outlook.compose.suggest.${pick.address}`, `Choosing ${pick.name}`);
        m.addRecipient(w, field, pick, "suggestion", text);
        /* The box turns what is typed in it into an address when it loses
         * the keyboard. If that happened while the pointer moved (a click on
         * the page, another window), the half-typed letters became an
         * address of their own ("pri" beside Priya Shah, UAT 26 Dec): take
         * them off again. */
        const typed = text.toLowerCase();
        for (const r of [...(ol(w).compose?.[field] ?? [])]) {
          const a = r.address.toLowerCase();
          if (before.has(a) || a === pick.address.toLowerCase() || !typed.startsWith(a)) continue;
          await point(`outlook.compose.chip.${r.address}.remove`, `Removing ${r.name}`);
          m.removeRecipient(w, field, r.address);
        }
        if (ol(w).compose?.input[field]) m.setInput(w, field, "");
      } else {
        setGhost((g) => (g ? { ...g, label: "Pressing Enter", press: true } : g));
        await sleep(400);
        m.commitTyped(w, field);
      }
      return;
    }
    case "removeRecipient": {
      const w = await composeWin();
      const address = s("address") || str;
      const field = (s("field") || (["to", "cc", "bcc"] as const).find((f) => ol(w).compose?.[f].some((r) => r.address === address)) || "to") as RecipientField;
      await point(`outlook.compose.chip.${address}.remove`, "Removing them");
      m.removeRecipient(w, field, address);
      return;
    }
    case "showBcc": {
      const w = await composeWin();
      await point("outlook.compose.bccToggle", "Showing Bcc");
      m.updateCompose(w, { showBcc: true });
      return;
    }
    case "typeSubject": {
      const w = await composeWin();
      await point("outlook.compose.subject", "Typing the subject");
      const base = ol(w).compose!.subject;
      await typeChars(str || s("text"), (t) => m.updateCompose(w, { subject: base + t }));
      return;
    }
    case "typeBody": {
      const w = await composeWin();
      await point("outlook.compose.body", "Typing the message");
      for (const ch of str || s("text")) {
        m.typeBody(w, ch);
        await sleep(45);
      }
      return;
    }
    case "attachFile": {
      const w = await composeWin();
      const path = str || s("path");
      const node = findByPath(st().fs, path);
      if (!node || node.kind !== "file") throw new Error(`No file at ${path}`);
      if (ol(w).ribbon !== "message") m.setRibbon(w, "message");
      await point("outlook.rb.attach", "Choosing Attach file");
      const btn = find("outlook.rb.attach");
      btn?.click();
      await settle();
      await point("menu.attach.browse", "Choosing Browse this computer");
      ctl.closeMenu();
      m.browseToAttach(w);
      await settle();
      await dialogTo(path.split("/").slice(0, -1).join("/"));
      await point(`saveas.item.${node.name}`, `Choosing ${node.name}`);
      ctl.fdSelect(node.id);
      await settle();
      await point("saveas.save", "Choosing Open");
      ctl.fdCommit(false);
      await settle();
      return;
    }
    case "removeAttachment": {
      const w = await composeWin();
      const name = str || s("name");
      const att = ol(w).compose?.attachments.find((x) => x.name === name);
      if (!att) throw new Error(`No attachment called ${name}`);
      await point(`outlook.compose.att.${name}.remove`, `Removing ${name}`);
      m.removeAttachment(w, att.id);
      return;
    }
    case "sendMail": {
      const w = await composeWin();
      await point("outlook.compose.send", "Choosing Send");
      m.send(w);
      await settle();
      const confirm = s("confirm");
      if (confirm && ol(w)?.prompt) await answer(w, confirm);
      return;
    }
    case "discardMail": {
      const w = await composeWin();
      await point("outlook.compose.discard", "Choosing Discard");
      m.discard(w);
      await settle();
      if (ol(w)?.prompt?.kind === "discard") await answer(w, "discard");
      return;
    }
    case "popOutMail": {
      const w = await composeWin();
      await point("outlook.compose.popout", "Opening it in its own window");
      m.popOut(w);
      return;
    }
    case "deleteMail": {
      const w = await ensure();
      await target(w);
      await point("outlook.rb.delete", "Choosing Delete");
      m.del(w);
      await settle();
      return;
    }
    case "undoMail": {
      const w = await ensure();
      if (!ol(w).toast?.undo) throw new Error("There is nothing to undo.");
      await point("outlook.toast.undo", "Choosing Undo");
      m.undo(w);
      return;
    }
    case "archiveMail": {
      const w = await ensure();
      await target(w);
      await point("outlook.rb.archive", "Choosing Archive");
      m.archive(w);
      return;
    }
    case "moveMail": {
      const w = await ensure();
      await target(w);
      const to = folderId(st().mail, s("to"));
      if (!to) throw new Error(`No mail folder called ${s("to")}`);
      await point("outlook.rb.move", "Choosing Move to");
      find("outlook.rb.move")?.click();
      await settle();
      await point(`menu.move.${folderName(st().mail, to)}`, `Choosing ${folderName(st().mail, to)}`);
      ctl.closeMenu();
      m.move(w, to);
      return;
    }
    case "dragMail": {
      const w = await ensure();
      const id = s("id") || str;
      const x = await showMsg(w, id);
      const to = folderId(st().mail, s("to"));
      if (!to) throw new Error(`No mail folder called ${s("to")}`);
      await point(`outlook.msg.${id}`, `Pressing and holding on "${x.subject}"`);
      const from = { ...k.last() };
      const dest = find(`outlook.folder.${folderName(st().mail, to)}`);
      if (!dest) throw new Error("That folder is not showing in the folder pane");
      const r = dest.getBoundingClientRect();
      const d = k.toDesign(r.left + Math.min(60, r.width / 2), r.top + r.height / 2);
      for (let i = 1; i <= 16; i++) {
        setGhost({ x: from.x + ((d.x - from.x) * i) / 16, y: from.y + ((d.y - from.y) * i) / 16, label: `Dragging it onto ${folderName(st().mail, to)}`, press: true });
        if (i === 14) dest.setAttribute("data-olk-over", "true");
        await sleep(50);
      }
      await sleep(250);
      dest.removeAttribute("data-olk-over");
      setGhost({ x: d.x, y: d.y, label: "Letting go", press: false });
      k.setLast(d);
      m.move(w, to, [id], "drag");
      await sleep(400);
      return;
    }
    case "flagMail":
    case "pinMail": {
      const w = await ensure();
      await target(w);
      await point(action === "flagMail" ? "outlook.rb.flag" : "outlook.rb.pin", action === "flagMail" ? "Choosing Flag" : "Choosing Pin");
      if (action === "flagMail") m.flag(w);
      else m.pin(w);
      return;
    }
    case "markRead": {
      const w = await ensure();
      const id = s("id") || str;
      const x = id ? await showMsg(w, id) : undefined;
      const unread = a.unread === true;
      const mid = x?.id ?? ol(w).open;
      if (!mid) throw new Error("Say which email");
      await point(`outlook.msg.${mid}`, "Pointing at the email");
      await point(`outlook.msg.${mid}.read`, unread ? "Marking it as unread" : "Marking it as read");
      m.markRead(w, unread, [mid]);
      return;
    }
    case "reportMail": {
      const w = await ensure();
      await target(w);
      const as = (s("as") || "phishing") as "phishing" | "junk";
      await point("outlook.rb.report", "Choosing Report");
      find("outlook.rb.report")?.click();
      await settle();
      await point(`menu.report.${as}`, as === "phishing" ? "Choosing Report phishing" : "Choosing Report junk");
      ctl.closeMenu();
      m.report(w, as);
      await settle();
      await answer(w, "report");
      return;
    }
    case "createMailFolder": {
      const w = await ensure();
      const name = str || s("name");
      const parent = s("parent") ? folderId(st().mail, s("parent")) ?? null : null;
      if (!ol(w).folderPane) m.setView(w, { folderPane: true });
      if (parent) {
        const sim = `outlook.folder.${folderName(st().mail, parent)}`;
        await point(sim, "Right-clicking the folder");
        const el = find(sim);
        if (el) {
          const r = el.getBoundingClientRect();
          el.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: r.left + 40, clientY: r.top + r.height / 2, button: 2 }));
        }
        await settle();
        await point("menu.folder.new", "Choosing Create new subfolder");
        ctl.closeMenu();
      } else {
        await point("outlook.newFolder", "Choosing Create new folder");
      }
      m.startNewFolder(w, parent);
      await settle();
      await point("outlook.newFolder.input", `Typing ${name}`);
      setGhost((g) => (g ? { ...g, press: false } : g));
      const input = find("outlook.newFolder.input") as HTMLInputElement | null;
      for (let i = 1; i <= name.length; i++) {
        if (input) {
          const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
          setter?.call(input, name.slice(0, i));
          input.dispatchEvent(new Event("input", { bubbles: true }));
        }
        await sleep(70);
      }
      setGhost((g) => (g ? { ...g, label: "Pressing Enter", press: true } : g));
      await sleep(350);
      m.createFolder(w, name, parent);
      return;
    }
    case "searchMail": {
      const w = await ensure();
      const q = str || s("query");
      await point("outlook.search", "Typing in the search box");
      await typeChars(q, (t) => m.setSearchText(w, t), 80);
      setGhost((g) => (g ? { ...g, label: "Pressing Enter", press: true } : g));
      await sleep(350);
      m.runSearch(w, q);
      return;
    }
    case "clearSearch": {
      const w = await ensure();
      await point("outlook.search.clear", "Clearing the search");
      m.clearSearch(w);
      return;
    }
    case "previewAttachment":
    case "openAttachment":
    case "saveAttachment": {
      const w = await ensure();
      const id = s("id");
      const x = await openMsg(w, id);
      const att = x.attachments.find((y) => y.name === s("name")) ?? x.attachments[0];
      if (!att) throw new Error(`"${x.subject}" has no attachment called ${s("name")}`);
      if (action === "previewAttachment") {
        await point(`outlook.att.${att.name}.open`, `Opening ${att.name}`);
        m.previewAttachment(w, x.id, att.id);
        return;
      }
      await point(`outlook.att.${att.name}.menu`, "Opening the attachment's menu");
      find(`outlook.att.${att.name}.menu`)?.click();
      await settle();
      if (action === "openAttachment") {
        await point("menu.att.open", "Choosing Open");
        ctl.closeMenu();
        m.openAttachment(w, x.id, att.id);
        return;
      }
      await point("menu.att.download", "Choosing Download");
      ctl.closeMenu();
      m.saveAttachment(w, x.id, att.id);
      await settle();
      if (s("folder")) await dialogTo(s("folder"));
      if (s("as")) {
        await point("saveas.filename", "Typing the file name");
        await typeChars(s("as"), (t) => ctl.fdSetName(t));
      }
      await point("saveas.save", "Choosing Save");
      ctl.fdCommit(false);
      await settle();
      if (st().fileDialog?.confirm) {
        await point("replace.yes", "Choosing Yes to replace it");
        ctl.fdConfirm(true);
      }
      return;
    }
    case "hoverLink":
    case "clickLink": {
      const w = await ensure();
      const x = await openMsg(w, s("id"));
      const link = x.links?.find((l) => l.id === s("linkId")) ?? x.links?.[0];
      if (!link) throw new Error(`"${x.subject}" has no link`);
      await point(`outlook.link.${link.id}`, action === "hoverLink" ? "Pointing at the link, without clicking" : "Clicking the link");
      m.hoverLink(w, x.id, link);
      await sleep(900);
      if (action === "clickLink") m.clickLink(w, x.id, link);
      return;
    }
    case "answerPrompt": {
      const w = st().wm.wins.filter((x) => x.app === "outlook" && (st().apps[x.id] as OutlookState)?.prompt).sort((x, y) => y.z - x.z)[0]?.id;
      if (!w) throw new Error("No Outlook question is showing");
      await answer(w, str || s("choice") || "ok");
      return;
    }
    case "openPerson": {
      const w = await ensure();
      const id = await target(w);
      const x = st().mail.messages.find((y) => y.id === id)!;
      const address = s("address");
      const field = (s("field") || (x.cc.some((p) => p.address === address) ? "cc" : x.to.some((p) => p.address === address) ? "to" : "from")) as "from" | "to" | "cc";
      const sim = `outlook.person.${field}.${address}`;
      await point(sim, "Selecting the name");
      const el = find(sim);
      if (!el) throw new Error(`${address} is not on the ${field} line`);
      el.click();
      await settle();
      return;
    }
    case "openSettings": {
      const w = await ensure();
      const section = (s("section") || "accounts") as SettingsSection;
      const page = s("page") || str || undefined;
      if (!ol(w).settings) {
        await point("outlook.title.settings", "Choosing Settings");
        m.openSettings(w);
        await settle();
      }
      if (ol(w).settings?.section !== section) {
        await point(`outlook.settings.section.${section}`, `Choosing ${SETTINGS_PAGES[section].label}`);
        m.settingsGo(w, section);
        await settle();
      }
      if (page && ol(w).settings?.page !== page) {
        await point(`outlook.settings.page.${page}`, `Choosing ${page}`);
        m.settingsGo(w, section, page);
        await settle();
      }
      return;
    }
    case "attachCloud": {
      const w = await composeWin();
      const name = str || s("name");
      const f = m.suggestedFiles().find((x) => x.name === name);
      if (!f) throw new Error(`${name} is not in Suggested files`);
      if (ol(w).ribbon !== "message") m.setRibbon(w, "message");
      await point("outlook.rb.attach", "Choosing Attach file");
      find("outlook.rb.attach")?.click();
      await settle();
      await point(`menu.attach.suggest.${name}`, `Choosing ${name} in Suggested files`);
      ctl.closeMenu();
      m.attachCloud(w, f.id);
      await settle();
      return;
    }
    case "cloudAccess": {
      const w = await composeWin();
      const name = s("name");
      const att = ol(w).compose?.attachments.find((x) => x.name === name);
      if (!att) throw new Error(`No attachment called ${name}`);
      await point(`outlook.compose.att.${name}.menu`, "Opening the attachment's menu");
      find(`outlook.compose.att.${name}.menu`)?.click();
      await settle();
      await point("menu.cloud.access", "Choosing Manage access");
      await sleep(300);
      const access = s("access") as CloudAccess;
      await point(`menu.cloud.access.${access}`, `Choosing ${CLOUD_ACCESS_LABEL[access]}`);
      ctl.closeMenu();
      m.setCloudAccess(w, att.id, access);
      return;
    }
    case "attachCopy": {
      const w = await composeWin();
      const name = str || s("name");
      const att = ol(w).compose?.attachments.find((x) => x.name === name);
      if (!att) throw new Error(`No attachment called ${name}`);
      await point(`outlook.compose.att.${name}.menu`, "Opening the attachment's menu");
      find(`outlook.compose.att.${name}.menu`)?.click();
      await settle();
      await point("menu.cloud.copy", "Choosing Attach as a copy");
      ctl.closeMenu();
      m.attachAsCopy(w, att.id);
      return;
    }
    case "editSignature": {
      const w = await ensure();
      const name = s("name") || str;
      if (!ol(w).settings || ol(w).settings?.page !== "Signatures") {
        if (!ol(w).settings) {
          await point("outlook.title.settings", "Choosing Settings");
          m.openSettings(w);
          await settle();
        }
        await point("outlook.settings.section.accounts", "Choosing Accounts");
        m.settingsGo(w, "accounts");
        await settle();
        await point("outlook.settings.page.Signatures", "Choosing Signatures");
        m.settingsGo(w, "accounts", "Signatures");
        await settle();
      }
      const edit = ol(w).settings?.edit;
      if (!edit || edit.orig !== name) {
        if (!sigsOf(st().mail).list.some((x) => x.name === name)) throw new Error(`No signature called ${name}`);
        await point(`outlook.sig.edit.${name}`, "Choosing Edit signature (the pencil)");
        m.sigEdit(w, name);
        await settle();
      }
      const rp = a.replace as { from?: string; to?: string } | undefined;
      if (rp?.from && rp.to !== undefined) {
        const cur = ol(w).settings!.edit!.text;
        const at = cur.indexOf(rp.from);
        if (at < 0 && !cur.includes(rp.to)) throw new Error(`The signature does not say ${rp.from}`);
        /* already says the new one (a second go): nothing to type */
        if (at >= 0) {
          await point("outlook.sig.text", `Selecting ${rp.from}`);
          const el = find("outlook.sig.text") as HTMLTextAreaElement | null;
          el?.focus({ preventScroll: true });
          el?.setSelectionRange(at, at + rp.from.length);
          await sleep(700);
          const before = cur.slice(0, at);
          const after = cur.slice(at + rp.from.length);
          setGhost((g) => (g ? { ...g, label: `Typing ${rp.to}`, press: false } : g));
          await typeChars(rp.to, (t) => m.sigPatch(w, { text: before + t + after }), 70);
        }
      } else if (typeof a.text === "string") {
        await point("outlook.sig.text", "Typing the signature");
        await typeChars(a.text as string, (t) => m.sigPatch(w, { text: t }), 40);
      }
      for (const [k, sim, label] of [["forNew", "outlook.sig.forNew", "new messages"], ["forReply", "outlook.sig.forReply", "replies and forwards"]] as const) {
        if (typeof a[k] === "boolean" && ol(w).settings!.edit![k] !== a[k]) {
          await point(sim, `${a[k] ? "Ticking" : "Unticking"} the box for ${label}`);
          m.sigPatch(w, { [k]: a[k] as boolean });
          await settle();
        }
      }
      return;
    }
    case "saveSignature": {
      const w = await ensure();
      if (!ol(w).settings?.edit) throw new Error("No signature is being edited");
      await point("outlook.sig.save", "Choosing Save");
      m.sigSave(w);
      await settle();
      return;
    }
    case "closeSettings": {
      const w = await ensure();
      if (!ol(w).settings) return;
      await point("outlook.settings.close", "Closing Settings");
      m.closeSettings(w);
      await settle();
      return;
    }
    case "insertSignature": {
      const w = await composeWin();
      const name = str || s("name");
      if (ol(w).ribbon !== "message") m.setRibbon(w, "message");
      await point("outlook.rb.signature", "Choosing Signature");
      find("outlook.rb.signature")?.click();
      await settle();
      await point(`menu.sig.${name}`, `Choosing ${name}`);
      ctl.closeMenu();
      m.insertSignature(w, name);
      return;
    }
    case "openToast": {
      const t = st().toasts[st().toasts.length - 1];
      if (!t) throw new Error("No notification is showing");
      await point("toast.open", "Clicking the notification");
      m.toastClick(t.id);
      return;
    }
  }
  throw new Error(`Outlook cannot "${action}" yet`);
}
