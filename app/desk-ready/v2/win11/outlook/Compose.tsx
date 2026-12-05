"use client";

/* Writing a message: Send, Discard, pop out, From, the "outside your
 * organisation" MailTip, To / Cc / Bcc with suggestions as you type and
 * removable chips, Subject, attachments, and a formatted body with the
 * signature and any quoted original. */

import { useEffect, useLayoutEffect, useRef, type KeyboardEvent as RKeyboardEvent } from "react";
import { useSim } from "../ctx";
import type { ComposeState, MenuItem, RecipientField } from "../types";
import { AttachmentChip, Avatar } from "./bits";
import { CLOUD_ACCESS_LABEL, ME, isExternal, suggest, type Attachment, type CloudAccess } from "./mail";
import { OI } from "./olIcons";

/* The live editor per window, so the ribbon's Bold / Italic can reach it. */
const EDITORS = new Map<string, HTMLDivElement>();

/** Run a formatting command (bold, italic, underline, lists) on the body. */
export function formatCmd(winId: string, cmd: string) {
  const el = EDITORS.get(winId);
  if (!el) return;
  if (!el.contains(document.activeElement) && document.activeElement !== el) {
    el.focus();
    const own = el.querySelector("[data-own]") ?? el;
    const r = document.createRange();
    r.selectNodeContents(own);
    r.collapse(false);
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(r);
  }
  document.execCommand(cmd, false);
  el.dispatchEvent(new Event("input", { bubbles: true }));
}

/** The typed part: every line above the signature and the quoted email.
 * Usually one block; after Ctrl+A, Delete and retyping, the browser splits
 * it into a block per line, and every one of them is the learner's. */
function ownLines(el: HTMLDivElement): string {
  const STOP = "[data-sig], [data-quote]";
  const lines: string[] = [];
  let cur: string | null = null;
  const flush = () => {
    if (cur !== null) lines.push(cur);
    cur = null;
  };
  for (const n of Array.from(el.childNodes)) {
    if (n instanceof HTMLElement) {
      if (n.matches(STOP)) break;
      const inner = n.querySelector(STOP);
      if (inner) {
        const r = document.createRange();
        r.selectNodeContents(n);
        r.setEndBefore(inner);
        cur = (cur ?? "") + r.toString();
        break;
      }
      if (n.tagName === "BR") {
        lines.push(cur ?? "");
        cur = null;
      } else if (n.tagName === "DIV" || n.tagName === "P") {
        flush();
        lines.push(n.innerText);
      } else cur = (cur ?? "") + n.innerText;
    } else if (n.nodeType === Node.TEXT_NODE) cur = (cur ?? "") + (n.textContent ?? "");
  }
  flush();
  return lines.join("\n").replace(/\n{3,}/g, "\n\n");
}

/** Read the editor: its HTML, all its text, and just the typed part. */
function readEditor(el: HTMLDivElement) {
  const own = el.querySelector<HTMLElement>("[data-own]");
  let ownBody = "";
  if (own) ownBody = ownLines(el);
  else {
    const stop = el.querySelector("[data-sig], [data-quote]");
    const r = document.createRange();
    r.selectNodeContents(el);
    if (stop) r.setEndBefore(stop);
    ownBody = r.toString();
  }
  return { html: el.innerHTML, body: el.innerText.replace(/\n{3,}/g, "\n\n"), ownBody: ownBody.replace(/\n+$/, "") };
}

const LABEL: Record<RecipientField, string> = { to: "To", cc: "Cc", bcc: "Bcc" };

export function Compose({ winId, c, popped }: { winId: string; c: ComposeState; popped?: boolean }) {
  const { ctl, s, toDesign } = useSim();
  const m = ctl.mail;
  const ed = useRef<HTMLDivElement>(null);
  const inputs = useRef<Partial<Record<RecipientField, HTMLInputElement | null>>>({});

  useLayoutEffect(() => {
    const el = ed.current;
    if (!el) return;
    EDITORS.set(winId, el);
    el.innerHTML = c.html;
    return () => {
      if (EDITORS.get(winId) === el) EDITORS.delete(winId);
    };
  }, [winId, c.id, c.rev]); // eslint-disable-line react-hooks/exhaustive-deps

  // Where the cursor starts: To for a new message or a forward, the top of
  // the body for a reply.
  useEffect(() => {
    const t = setTimeout(() => {
      if (c.mode === "new" || c.mode === "forward") inputs.current.to?.focus();
      else {
        const el = ed.current;
        const own = el?.querySelector("[data-own]");
        if (!el || !own) return;
        el.focus();
        const r = document.createRange();
        r.selectNodeContents(own.firstChild ?? own);
        r.collapse(true);
        window.getSelection()?.removeAllRanges();
        window.getSelection()?.addRange(r);
      }
    }, 40);
    return () => clearTimeout(t);
  }, [c.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const all = [...c.to, ...c.cc, ...c.bcc];
  const outside = all.filter((r) => isExternal(r.address) && !r.invalid);
  const cantOpen = c.attachments.filter((a) => a.cloud && (a.cloud.access === "orgEdit" || a.cloud.access === "orgView"));
  /** The cloud chip's menu, as new Outlook has it. */
  const cloudMenu = (e: React.MouseEvent, a: Attachment) => {
    e.preventDefault();
    e.stopPropagation();
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const p = toDesign(r.left, r.bottom);
    const acc = (k: CloudAccess): MenuItem => ({ id: `cloud.access.${k}`, label: CLOUD_ACCESS_LABEL[k], checked: a.cloud?.access === k, run: () => m.setCloudAccess(winId, a.id, k) });
    ctl.openMenu({
      name: "outlook.cloudAttachment",
      x: p.x,
      y: p.y + 2,
      dropdown: true,
      items: [
        { id: "cloud.preview", label: "Preview", icon: "olEye", run: () => m.previewAttachment(winId, c.id, a.id) },
        { id: "cloud.access", label: "Manage access", icon: "olCloud", submenu: [acc("recipientsEdit"), acc("recipientsView"), acc("orgEdit"), acc("orgView")] },
        { id: "cloud.copy", label: "Attach as a copy", icon: "file:" + a.name, run: () => m.attachAsCopy(winId, a.id) },
        { id: "cloud.copyLink", label: "Copy link", icon: "olCloud", run: () => m.note(winId, "Copy link", "Copy link puts the link to this file on the clipboard, to paste into a chat or another message.") },
        { id: "cloud.download", label: "Download", icon: "olDownload", run: () => m.note(winId, "Download", "Download saves a copy of the file in your Downloads folder.") },
        { id: "s1", sep: true },
        { id: "cloud.remove", label: "Remove attachment", icon: "delete", run: () => m.removeAttachment(winId, a.id) },
      ],
    });
  };
  const sugField = c.suggest?.field;
  const sugList = sugField ? suggest(s.mail.contacts, c.input[sugField], all.map((r) => r.address)) : [];

  const onKey = (field: RecipientField) => (e: RKeyboardEvent<HTMLInputElement>) => {
    const open = c.suggest?.field === field && sugList.length > 0;
    if (e.key === "ArrowDown" && open) {
      e.preventDefault();
      m.setSuggest(winId, { field, index: Math.min(sugList.length - 1, (c.suggest?.index ?? 0) + 1) });
    } else if (e.key === "ArrowUp" && open) {
      e.preventDefault();
      m.setSuggest(winId, { field, index: Math.max(0, (c.suggest?.index ?? 0) - 1) });
    } else if ((e.key === "Enter" || e.key === "Tab") && open) {
      e.preventDefault();
      const p = sugList[c.suggest?.index ?? 0];
      if (p) m.addRecipient(winId, field, p, "suggestion");
    } else if (e.key === "Enter" || e.key === ";" || e.key === ",") {
      if (c.input[field].trim()) {
        e.preventDefault();
        m.commitTyped(winId, field);
      } else if (e.key === "Enter") e.preventDefault();
    } else if (e.key === "Tab" && c.input[field].trim()) {
      m.commitTyped(winId, field);
    } else if (e.key === "Backspace" && !c.input[field] && c[field].length) {
      e.preventDefault();
      m.removeRecipient(winId, field, c[field][c[field].length - 1].address);
    }
  };

  const row = (field: RecipientField) => (
    <div className="olk-c-row" data-field={field} key={field}>
      <button className="olk-c-label" data-sim={`outlook.compose.${field}.label`} onClick={() => inputs.current[field]?.focus()}>
        {LABEL[field]}
      </button>
      <div className="olk-c-chips" onClick={() => inputs.current[field]?.focus()}>
        {c[field].map((r) => (
          <span key={r.address} className="olk-chip" data-external={isExternal(r.address) && !r.invalid} data-invalid={!!r.invalid} data-sim={`outlook.compose.chip.${r.address}`} title={r.invalid ? `${r.address} isn't a valid email address` : r.address}>
            <Avatar p={r} size={20} />
            <span className="olk-ellipsis">{r.name}</span>
            <button
              className="olk-chip-x"
              aria-label={`Remove ${r.name}`}
              data-sim={`outlook.compose.chip.${r.address}.remove`}
              onClick={(e) => {
                e.stopPropagation();
                m.removeRecipient(winId, field, r.address);
              }}
            >
              {OI.close(10)}
            </button>
          </span>
        ))}
        <input
          ref={(el) => {
            inputs.current[field] = el;
          }}
          className="olk-c-input"
          data-sim={`outlook.compose.${field}`}
          aria-label={LABEL[field]}
          spellCheck={false}
          autoComplete="off"
          value={c.input[field]}
          onChange={(e) => m.setInput(winId, field, e.target.value)}
          onKeyDown={onKey(field)}
          onBlur={() => setTimeout(() => m.commitTyped(winId, field), 120)}
        />
      </div>
      {field === "to" && !c.showBcc && (
        <button className="olk-c-toggle" data-sim="outlook.compose.bccToggle" onClick={() => m.updateCompose(winId, { showBcc: true })}>
          Bcc
        </button>
      )}
      {sugField === field && sugList.length > 0 && (
        <div className="olk-suggest" data-sim="outlook.compose.suggestions" role="listbox">
          <div className="olk-suggest-head">Suggested contacts</div>
          {sugList.map((p, i) => (
            <button
              key={p.address}
              className="olk-suggest-row"
              role="option"
              aria-selected={i === c.suggest?.index}
              data-active={i === c.suggest?.index}
              data-sim={`outlook.compose.suggest.${p.address}`}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => m.addRecipient(winId, field, p, "suggestion")}
            >
              <Avatar p={p} size={32} />
              <span className="olk-suggest-text">
                <b>{p.name}</b>
                <span className="olk-muted olk-ellipsis">{p.address}</span>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className="olk-compose" data-popped={!!popped} data-sim="outlook.compose">
      <div className="olk-c-top">
        <span className="olk-send">
          <button className="olk-send-main" data-sim="outlook.compose.send" title="Send (Ctrl+Enter)" onClick={() => m.send(winId)}>
            {OI.send(16)}
            <span>Send</span>
          </button>
          <button
            className="olk-send-chev"
            aria-label="More send options"
            data-sim="outlook.compose.send.menu"
            onClick={(e) => {
              const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
              const p = toDesign(r.left, r.bottom);
              ctl.openMenu({ name: "outlook.send", x: p.x, y: p.y + 2, dropdown: true, items: [{ id: "send.schedule", label: "Schedule send", icon: "olClock", run: () => m.note(winId, "Schedule send", "Schedule send writes the message now and sends it at a time you choose, such as 8am tomorrow.") }] });
            }}
          >
            {OI.chevronDown(10)}
          </button>
        </span>
        <button className="olk-ibtn" title="Discard" aria-label="Discard" data-sim="outlook.compose.discard" onClick={() => m.discard(winId)}>
          {OI.trash(18)}
        </button>
        <span style={{ flex: 1 }} />
        {c.savedAt && <span className="olk-muted olk-c-saved">Draft saved at {new Date(c.savedAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</span>}
        {!popped && (
          <button className="olk-ibtn" title="Open in new window" aria-label="Open in new window" data-sim="outlook.compose.popout" onClick={() => m.popOut(winId)}>
            {OI.popout(16)}
          </button>
        )}
      </div>
      <div className="olk-c-scroll">
        <div className="olk-c-row olk-c-from">
          <button className="olk-c-label" data-sim="outlook.compose.from" onClick={() => m.note(winId, "From", "From shows which email address the message comes from. You only have one, so it is always yours.")}>
            From: {OI.chevronDown(10)}
          </button>
          <span className="olk-c-fromaddr">{ME.address}</span>
        </div>
        {outside.length > 0 && cantOpen.length > 0 && (
          <div className="olk-mailtip" data-tone="warn" data-sim="outlook.compose.linktip" role="note">
            {OI.info(16)}
            <span>
              <b>{outside.map((r) => r.name || r.address).join(", ")} can't open {cantOpen.map((a) => a.name).join(", ")}.</b> The link only works for people in Northfield Supplies. Change who it works for, or attach a copy.
            </span>
          </div>
        )}
        {outside.length > 0 && (
          <div className="olk-mailtip" data-sim="outlook.compose.mailtip" role="note">
            {OI.info(16)}
            <span>
              <b>Some recipients are outside your organisation.</b> {outside.map((r) => r.address).join(", ")}
            </span>
          </div>
        )}
        {row("to")}
        {row("cc")}
        {c.showBcc && row("bcc")}
        <div className="olk-c-row olk-c-subject">
          <input
            data-sim="outlook.compose.subject"
            placeholder="Add a subject"
            aria-label="Subject"
            spellCheck={false}
            value={c.subject}
            onChange={(e) => {
              m.updateCompose(winId, { subject: e.target.value });
              if (popped) ctl.wm({ type: "setTitle", id: winId, title: e.target.value || "Untitled - Message" });
            }}
          />
        </div>
        {c.attachments.length > 0 && (
          <div className="olk-atts olk-c-atts" data-sim="outlook.compose.attachments">
            {c.attachments.map((a) => (
              <AttachmentChip key={a.id} a={a} sim={`outlook.compose.att.${a.name}`} onOpen={() => m.previewAttachment(winId, c.id, a.id)} onMenu={a.cloud ? (e) => cloudMenu(e, a) : undefined} onRemove={a.cloud ? undefined : () => m.removeAttachment(winId, a.id)} />
            ))}
          </div>
        )}
        <div
          ref={ed}
          className="olk-c-body"
          contentEditable
          suppressContentEditableWarning
          role="textbox"
          aria-multiline="true"
          aria-label="Message body"
          data-sim="outlook.compose.body"
          spellCheck
          onInput={(e) => m.updateCompose(winId, readEditor(e.currentTarget))}
          onMouseDown={(e) => {
            // A click on the empty space under the text puts the cursor at
            // the end of what you are writing, above the signature. So does
            // a click on the signature or the quoted email below it: a
            // beginner clicking "in the middle of the box" means to write
            // their message, and typing into the signature or the quote
            // would leave the message itself empty.
            const t = e.target as HTMLElement;
            const below = !!t.closest?.("[data-sig], [data-quote]");
            if (t !== e.currentTarget && !below) return;
            const own = e.currentTarget.querySelector("[data-own]");
            if (!own) return;
            e.preventDefault();
            e.currentTarget.focus();
            const r = document.createRange();
            r.selectNodeContents(own.lastChild ?? own);
            r.collapse(false);
            window.getSelection()?.removeAllRanges();
            window.getSelection()?.addRange(r);
          }}
          onKeyDown={(e) => {
            const k = e.key.toLowerCase();
            if ((e.ctrlKey || e.metaKey) && (k === "b" || k === "i" || k === "u")) {
              e.preventDefault();
              formatCmd(winId, k === "b" ? "bold" : k === "i" ? "italic" : "underline");
            }
            // Paste what was copied on the practice computer (Notepad, Excel),
            // as Outlook pastes copied cells as a small table.
            if ((e.ctrlKey || e.metaKey) && k === "v") {
              const clip = ctl.get().clip;
              if (clip?.kind === "text" && clip.text) {
                e.preventDefault();
                if (clip.excel) {
                  const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
                  const rows = clip.text.split("\r\n").map((r) => `<tr>${r.split("\t").map((c) => `<td style="border:1px solid #c8c8c8;padding:2px 6px">${esc(c)}</td>`).join("")}</tr>`);
                  document.execCommand("insertHTML", false, `<table style="border-collapse:collapse">${rows.join("")}</table><br>`);
                } else document.execCommand("insertText", false, clip.text);
                ctl.emit({ type: "pasted", target: "outlook", text: clip.text });
              }
            }
          }}
        />
      </div>
    </div>
  );
}
