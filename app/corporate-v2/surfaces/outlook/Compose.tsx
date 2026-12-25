"use client";

/* The new Outlook compose form, in the reading pane or in its own window.
 * MailTips above the Send bar (as Outlook on the web and the new Outlook
 * draw them), Send with its dropdown, Discard, From, To / Cc and Bcc (Bcc
 * appears when its button is pressed), recipient pills with the external
 * styling, the suggestion list under a recipient line, Subject, attachment
 * chips and the body. Every click on a pill (its name or its ×), the "+N"
 * of a folded line, a line or an attachment (the file or its ×) goes back
 * to the caller through onPick; Send goes back through onSend.
 * Nothing is sent and nothing is decided here. */

import { useEffect, useState } from "react";
import { AttachmentChip, Av } from "./bits";
import { DraftWithCopilot, HelpMeWrite } from "./Copilot";
import { Fx } from "./icons";
import type { ComposeDraft, ComposeHandlers, CopilotDraft, CopilotDraftHandlers, MailItem, MailPara, Recipient, RecipientField } from "./types";

const LABEL: Record<RecipientField, string> = { to: "To", cc: "Cc", bcc: "Bcc" };

/** The default large-audience size in Exchange Online (more than 25). */
export const LARGE_AUDIENCE = 25;

/** Outlook's MailTips for a draft, in Outlook's own words (en-GB build).
 * External recipients: "The following recipient is outside your
 * organisation: x." Large audience: a count of the recipients. */
export function mailTipsFor(d: Pick<ComposeDraft, "to" | "cc" | "bcc">, largeAudience = LARGE_AUDIENCE): { id: string; text: string }[] {
  const all = [...d.to, ...d.cc, ...d.bcc];
  const out: { id: string; text: string }[] = [];
  const ext = all.filter((r) => r.external);
  if (ext.length === 1) out.push({ id: "external", text: `The following recipient is outside your organisation: ${ext[0].address}.` });
  else if (ext.length > 1) {
    const shown = ext.slice(0, 3).map((r) => r.address);
    const more = ext.length - shown.length;
    out.push({ id: "external", text: `The following recipients are outside your organisation: ${shown.join(", ")}${more > 0 ? ` and ${more} more` : ""}.` });
  }
  if (all.length > largeAudience) out.push({ id: "large", text: `This message will be sent to ${all.length} recipients.` });
  return out;
}

export function Compose({
  draft,
  handlers = {},
  popped,
  collapseAfter = 6,
  largeAudience = LARGE_AUDIENCE,
  initialMenu = false,
  expandMore = true,
  copilot,
  quoted,
}: {
  draft: ComposeDraft;
  handlers?: ComposeHandlers;
  popped?: boolean;
  /** With more pills than this, the line shows the first few and "+N". */
  collapseAfter?: number;
  /** "+N" unfolds the line, as Outlook does (default). False keeps it
   * folded; the click is still reported through onPick. */
  expandMore?: boolean;
  largeAudience?: number;
  initialMenu?: boolean;
  /** O2: Draft with Copilot in this form. Only when the tool is Copilot. */
  copilot?: { draft?: CopilotDraft | null; handlers?: CopilotDraftHandlers; helpMeWrite?: boolean };
  /** A reply: the original message, quoted under the body as Outlook adds it. */
  quoted?: MailItem;
}) {
  const h = handlers;
  const [bcc, setBcc] = useState(!!draft.bccOpen || draft.bcc.length > 0);
  const [menu, setMenu] = useState(initialMenu);
  const [expanded, setExpanded] = useState<Partial<Record<RecipientField, boolean>>>({});
  const [hidden, setHidden] = useState<Record<string, true>>({});
  useEffect(() => setBcc(!!draft.bccOpen || draft.bcc.length > 0), [draft.bccOpen, draft.bcc.length]);

  useEffect(() => {
    if (!menu) return;
    const away = (e: PointerEvent) => {
      if (!(e.target as HTMLElement).closest?.("[data-olx-send]")) setMenu(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    document.addEventListener("pointerdown", away, true);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away, true);
      document.removeEventListener("keydown", esc);
    };
  }, [menu]);

  const tips = mailTipsFor({ to: draft.to, cc: draft.cc, bcc: bcc ? draft.bcc : [] }, largeAudience).filter((t) => !hidden[t.id]);

  const pill = (field: RecipientField, r: Recipient) => (
    <span key={r.id} className="olx-pill" data-external={!!r.external} title={r.name ? `${r.name} <${r.address}>` : r.address}>
      <button type="button" className="olx-pill-main" onClick={() => h.onPick?.({ kind: "recipient", field, id: r.id, part: "pill" })}>
        {r.name || r.address}
      </button>
      <button
        type="button"
        className="olx-pill-x"
        aria-label={`Remove ${r.name || r.address}`}
        onClick={() => h.onPick?.({ kind: "recipient", field, id: r.id, part: "remove" })}
      >
        <Fx n="dismiss_12_regular" s={10} />
      </button>
    </span>
  );

  const line = (field: RecipientField) => {
    const list = draft[field];
    const open = expanded[field] || list.length <= collapseAfter;
    const shown = open ? list : list.slice(0, collapseAfter);
    const typing = draft.typing?.field === field ? draft.typing : null;
    return (
      <div className="olx-c-row" data-field={field} key={field}>
        <button type="button" className="olx-c-label" onClick={() => h.onPick?.({ kind: "field", field })}>
          {LABEL[field]}
        </button>
        <div className="olx-c-wells">
          {shown.map((r) => pill(field, r))}
          {!open && (
            <button
              type="button"
              className="olx-c-more"
              onClick={() => {
                if (expandMore) setExpanded((e) => ({ ...e, [field]: true }));
                h.onPick?.({ kind: "more", field, hidden: list.length - collapseAfter });
              }}
            >
              +{list.length - collapseAfter}
            </button>
          )}
          <span className="olx-c-input" data-typing={!!typing}>
            {typing ? typing.text : ""}
            {typing && <i className="olx-caret" />}
          </span>
        </div>
        {field === "to" && !bcc && (
          <button
            type="button"
            className="olx-c-toggle"
            onClick={() => {
              setBcc(true);
              h.onShowBcc?.();
            }}
          >
            Bcc
          </button>
        )}
        {typing && typing.suggestions.length > 0 && (
          <div className="olx-suggest" role="listbox" aria-label="Suggested contacts">
            <div className="olx-suggest-head">Suggested contacts</div>
            {typing.suggestions.map((s, i) => (
              <button
                key={s.id}
                type="button"
                role="option"
                aria-selected={i === (typing.active ?? 0)}
                className="olx-suggest-row"
                data-active={i === (typing.active ?? 0)}
                onClick={() => h.onSuggestion?.(field, s)}
              >
                <Av name={s.name || s.address} seed={s.address} s={32} />
                <span className="olx-suggest-text">
                  <b>{s.name || s.address}</b>
                  <span>{s.address}</span>
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="olx-compose" data-popped={!!popped}>
      {tips.length > 0 && (
        <div className="olx-tips">
          {tips.map((t) => (
            <div key={t.id} className="olx-tip" role="note">
              <Fx n="info_20_regular" s={16} />
              <span>{t.text}</span>
              <button type="button" className="olx-tip-x" aria-label="Dismiss" title="Dismiss" onClick={() => setHidden((x) => ({ ...x, [t.id]: true }))}>
                <Fx n="dismiss_16_regular" s={12} />
              </button>
            </div>
          ))}
        </div>
      )}
      <div className="olx-c-top">
        <span className="olx-send" data-olx-send="">
          <button type="button" className="olx-send-main" title="Send (Ctrl+Enter)" onClick={() => h.onSend?.()}>
            <Fx n="send_20_regular" s={16} />
            <span>Send</span>
          </button>
          <button type="button" className="olx-send-chev" aria-label="More send options" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu(!menu)}>
            <Fx n="chevron_down_12_regular" s={12} />
          </button>
          {menu && (
            <div className="ibo-menu" role="menu">
              <button type="button" role="menuitem" className="ibo-mi" onClick={() => setMenu(false)}>
                <Fx n="send_clock_20_regular" s={20} />
                Schedule send
              </button>
            </div>
          )}
        </span>
        <button type="button" className="ibo-ibtn" title="Discard" aria-label="Discard" onClick={() => h.onDiscard?.()}>
          <Fx n="delete_20_regular" s={20} />
        </button>
        <span className="olx-grow" />
        {draft.savedAt && <span className="olx-c-saved">Draft saved at {draft.savedAt}</span>}
        {!popped && (
          <button type="button" className="ibo-ibtn" title="Open in new window" aria-label="Open in new window" onClick={() => h.onPopOut?.()}>
            <Fx n="open_20_regular" s={20} />
          </button>
        )}
      </div>
      <div className="olx-c-scroll">
        <div className="olx-c-row olx-c-from">
          <button type="button" className="olx-c-fromlabel" onClick={() => h.onPick?.({ kind: "from" })}>
            From:
            <Fx n="chevron_down_12_regular" s={12} />
          </button>
          <span className="olx-c-fromaddr">{draft.from}</span>
        </div>
        {line("to")}
        {line("cc")}
        {bcc && line("bcc")}
        <div className="olx-c-row olx-c-subject">
          <button type="button" className="olx-c-subjtext" data-empty={!draft.subject} onClick={() => h.onPick?.({ kind: "subject" })}>
            {draft.subject || "Add a subject"}
          </button>
        </div>
        {draft.attachments.length > 0 && (
          <div className="olx-atts">
            {draft.attachments.map((a) => (
              <AttachmentChip
                key={a.id}
                a={a}
                end="remove"
                onOpen={() => h.onPick?.({ kind: "attachment", id: a.id, part: "open" })}
                onEnd={() => h.onPick?.({ kind: "attachment", id: a.id, part: "remove" })}
              />
            ))}
          </div>
        )}
        {h.onBody ? (
          /* An editable body: the learner types or pastes into it. */
          <textarea className="olx-c-body olx-c-edit" aria-label="Message body" value={draft.body.join("\n")} onChange={(e) => h.onBody?.(e.target.value)} autoFocus />
        ) : (
        <div className="olx-c-body" role="textbox" aria-multiline="true" aria-label="Message body">
          {copilot && draft.body.every((p) => !p.trim())
            ? null
            : draft.body.map((p, i) => (
                <p key={i} onClick={() => h.onPick?.({ kind: "body", line: i })}>
                  {p || <br />}
                </p>
              ))}
        </div>
        )}
        {copilot?.draft ? (
          <DraftWithCopilot d={copilot.draft} h={copilot.handlers} />
        ) : copilot && copilot.helpMeWrite !== false && draft.body.every((p) => !p.trim()) ? (
          <HelpMeWrite onOpen={copilot.handlers?.onOpen} />
        ) : null}
        {quoted && <Quoted m={quoted} />}
      </div>
    </div>
  );
}

const paraText = (p: MailPara) => (typeof p === "string" ? p : p.label);

/** The original under a reply, with the header block Outlook writes. */
function Quoted({ m }: { m: MailItem }) {
  const names = (rs: Recipient[]) => rs.map((r) => r.name || r.address).join("; ");
  return (
    <div className="olc-quote" aria-label="Original message">
      <div className="olc-quote-head">
        <div>
          <b>From:</b> {m.from.name} &lt;{m.from.address}&gt;
        </div>
        <div>
          <b>Sent:</b> {m.when}
        </div>
        <div>
          <b>To:</b> {names(m.to)}
        </div>
        {m.cc && m.cc.length > 0 && (
          <div>
            <b>Cc:</b> {names(m.cc)}
          </div>
        )}
        <div>
          <b>Subject:</b> {m.subject}
        </div>
      </div>
      {m.body.map((p, i) => (
        <p key={i}>{paraText(p)}</p>
      ))}
    </div>
  );
}
