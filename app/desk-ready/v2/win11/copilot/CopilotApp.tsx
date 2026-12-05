"use client";

/* The Microsoft 365 Copilot app at work, practice copy, in a window on the
 * practice computer. The layout follows the 2026 app: the left pane (the
 * name set in type, New chat, Search, Library, the chats, the account row),
 * Work IQ and Auto top-left, the green data-protection shield top-right, a
 * centred greeting with the prompt box and the Files, Emails, People and
 * Meetings pills under it, replies in a plain thread with no avatar and
 * Copy, thumbs and Regenerate under each, and "AI-generated content may be
 * incorrect" under the box. No real AI: every reply is scripted (brain.ts).
 * No vendor artwork: the mark is a neutral sparkle (icons.tsx). */

import "./copilot.css";
import { useEffect, useRef, type ClipboardEvent as RClipboardEvent, type ReactNode } from "react";
import { useSim } from "../ctx";
import { Frame } from "../Frame";
import { AppGlyph, CopilotGlyph } from "../icons";
import { ME } from "../outlook/mail";
import type { Win } from "../wm";
import type { CopilotWinState } from "./cpController";
import type { CpMsg } from "./cpState";

const P = {
  plus: "M12 5v14M5 12h14",
  search: "M11 4a7 7 0 1 1 0 14 7 7 0 0 1 0-14zM20 20l-3.5-3.5",
  chat: "M4 5h16v11H8l-4 4V5z",
  copy: "M9 9h10v11H9V9zM5 15V4h11",
  thumbUp: "M7 11v9H4v-9h3zm0 0l4-7a2 2 0 0 1 2 2v4h5a2 2 0 0 1 2 2l-1.5 7a2 2 0 0 1-2 1.5H7",
  thumbDown: "M17 13V4h3v9h-3zm0 0l-4 7a2 2 0 0 1-2-2v-4H6a2 2 0 0 1-2-2l1.5-7A2 2 0 0 1 7.5 3.5H17",
  refresh: "M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5",
  more: "M5 12h.01M12 12h.01M19 12h.01",
  waffle: "M5 5h.01M12 5h.01M19 5h.01M5 12h.01M12 12h.01M19 12h.01M5 19h.01M12 19h.01M19 19h.01",
  sidebar: "M4 5h16v14H4V5zM9 5v14",
  plusCircle: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8v8M8 12h8",
  library: "M4 4h3v16H4V4zM10 4h3v16h-3V4zM15.5 4.6l2.9-.8 4.1 15.4-2.9.8-4.1-15.4z",
  shieldCheck: "M12 3l8 3v6c0 4.8-3.4 8-8 9-4.6-1-8-4.2-8-9V6l8-3zM9 12l2 2 4-4",
  mic: "M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM6 11a6 6 0 0 0 12 0M12 17v4",
  arrowUp: "M12 19V5M6 11l6-6 6 6",
  chevron: "M6 9l6 6 6-6",
  settings: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 12h2M18 12h2M12 4v2M12 18v2M6.3 6.3l1.4 1.4M16.3 16.3l1.4 1.4M6.3 17.7l1.4-1.4M16.3 7.7l1.4-1.4",
  check: "M5 12l4 4 10-10",
  close: "M6 6l12 12M18 6L6 18",
  wave: "M4 10v4M8 7v10M12 4v16M16 7v10M20 10v4",
  alert: "M12 4l9 16H3L12 4zM12 10v4M12 17h.01",
};

function I({ d, size = 18, w = 1.6, dash }: { d: string; size?: number; w?: number; dash?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w} strokeDasharray={dash} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

const PILLS = ["Files", "Emails", "People", "Meetings"];

/* ---------- the reply: paragraphs, lists, bold, and formulas with their own Copy ---------- */

function Inline({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith("**") && p.endsWith("**") ? (
          <strong key={i}>{p.slice(2, -2)}</strong>
        ) : p.startsWith("`") && p.endsWith("`") && p.length > 2 ? (
          <code key={i} className="cop-code-in">
            {p.slice(1, -1)}
          </code>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}

function Reply({ text, codeCopy }: { text: string; codeCopy?: (code: string, i: number) => ReactNode }) {
  const blocks = text.split(/\n{2,}/);
  return (
    <div className="cop-reply-body">
      {blocks.map((b, i) => {
        const lines = b.split("\n").filter((l) => l.trim().length);
        if (!lines.length) return null;
        // A formula on its own: a code block with its own Copy.
        const code = lines.length === 1 ? /^`([^`]+)`$/.exec(lines[0].trim()) : null;
        if (code)
          return (
            <div key={i} className="cop-codeblock">
              <div className="cop-codehead">
                <span>Excel</span>
                {codeCopy?.(code[1], i)}
              </div>
              <pre>{code[1]}</pre>
            </div>
          );
        const numbered = lines.every((l) => /^\s*\d+[.)]\s/.test(l));
        const bulleted = lines.every((l) => /^\s*[-*]\s/.test(l));
        if (numbered || bulleted) {
          const items = lines.map((l) => l.replace(/^\s*(\d+[.)]|[-*])\s/, ""));
          const Tag = numbered ? "ol" : "ul";
          return (
            <Tag key={i}>
              {items.map((it, j) => (
                <li key={j}>
                  <Inline text={it} />
                </li>
              ))}
            </Tag>
          );
        }
        return (
          <p key={i}>
            {lines.map((l, j) => (
              <span key={j}>
                {j > 0 && <br />}
                <Inline text={l} />
              </span>
            ))}
          </p>
        );
      })}
    </div>
  );
}

/** A reply part-way through typing: cut at a word, with any half-open marks closed. */
function partial(text: string, shown: number): string {
  let cut = text.slice(0, shown);
  const sp = cut.lastIndexOf(" ");
  if (sp > 0 && shown < text.length) cut = cut.slice(0, sp);
  if ((cut.match(/\*\*/g)?.length ?? 0) % 2) cut += "**";
  if ((cut.match(/`/g)?.length ?? 0) % 2) cut += "`";
  return cut;
}

/* ---------- the window ---------- */

export function CopilotApp({ win }: { win: Win }) {
  const { ctl, s } = useSim();
  const c = ctl.copilot;
  const id = win.id;
  const st = s.apps[id] as CopilotWinState | undefined;
  const box = useRef<HTMLTextAreaElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const chat = st?.chatId ? s.copilot.chats.find((x) => x.id === st.chatId) : undefined;
  const msgs = chat?.msgs ?? [];
  const lastShown = msgs.length ? `${msgs.length}:${msgs[msgs.length - 1].shown ?? "done"}` : "";
  const busy = msgs.some((m) => m.shown !== undefined);

  useEffect(() => {
    const el = log.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lastShown, st?.chatId]);

  if (!st) return null;
  const chats = [...s.copilot.chats].sort((a, b) => b.at - a.at);
  const first = ME.name.split(" ")[0];
  const canSend = !busy && (st.draft.trim().length > 0 || st.files.length > 0);
  const choices = st.picker ? c.fileChoices() : [];

  const onPaste = (e: RClipboardEvent<HTMLTextAreaElement>) => {
    const clip = ctl.get().clip;
    if (clip?.kind !== "text") return;
    e.preventDefault();
    const el = e.currentTarget;
    const at = { start: el.selectionStart, end: el.selectionEnd };
    c.paste(id, at);
    const caret = at.start + clip.text.length;
    requestAnimationFrame(() => box.current?.setSelectionRange(caret, caret));
  };

  const composer = (
    <div className="cop-composer-wrap">
      {st.held && (
        <div className="cop-held" role="alert" data-sim="copilot.held">
          <I d={P.alert} size={18} />
          <div>
            <b>Not sent: practice check</b>
            <span>
              Your prompt has {st.held.length > 1 ? "these" : "this"} in it: <b>{st.held.join(", ")}</b>. Take {st.held.length > 1 ? "them" : "it"} out, then send again. At work, check before you press send: nothing stops you there.
            </span>
          </div>
          <button className="cop-ibtn" aria-label="Close" data-sim="copilot.held.close" onClick={() => c.setDraft(id, st.draft)}>
            <I d={P.close} size={14} />
          </button>
        </div>
      )}
      {st.picker && (
        <div className="cop-picker" data-sim="copilot.picker">
          <div className="cop-picker-h">Add a file</div>
          {choices.length ? (
            choices.map((f) => (
              <button key={f.path} className="cop-picker-row" data-sim={`copilot.file.${f.name}`} onClick={() => c.attach(id, f.name)}>
                <AppGlyph app={/\.xlsx$|\.csv$/i.test(f.name) ? "excel" : /\.txt$/i.test(f.name) ? "notepad" : "word"} size={18} />
                <span className="cop-picker-name">{f.name}</span>
                <span className="cop-picker-path">{f.path.split("/").slice(0, -1).join(" > ")}</span>
              </button>
            ))
          ) : (
            <div className="cop-picker-empty">No files to add yet.</div>
          )}
        </div>
      )}
      <div className="cop-composer" data-sim="copilot.composer">
        {st.files.length > 0 && (
          <div className="cop-files">
            {st.files.map((f) => (
              <span key={f} className="cop-filechip" data-sim={`copilot.attached.${f}`}>
                <AppGlyph app={/\.xlsx$|\.csv$/i.test(f) ? "excel" : /\.txt$/i.test(f) ? "notepad" : "word"} size={16} />
                <span>{f}</span>
                <button aria-label={`Remove ${f}`} onClick={() => c.removeFile(id, f)}>
                  <I d={P.close} size={11} w={2} />
                </button>
              </span>
            ))}
          </div>
        )}
        <textarea
          ref={box}
          data-sim="copilot.input"
          aria-label="Message Copilot"
          placeholder="Message Copilot"
          value={st.draft}
          rows={Math.min(5, Math.max(1, st.draft.split("\n").length))}
          spellCheck={false}
          onChange={(e) => c.setDraft(id, e.target.value)}
          onPaste={onPaste}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.ctrlKey) {
              e.preventDefault();
              if (canSend) c.send(id);
            }
            if (e.key === "Escape" && st.picker) c.togglePicker(id);
          }}
        />
        <div className="cop-tools">
          <button className="cop-ibtn" title="Add content" aria-label="Add content" data-sim="copilot.add" onClick={() => c.togglePicker(id)}>
            <I d={P.plus} />
          </button>
          <span className="cop-seg" aria-hidden>
            <span data-on="true">Chat</span>
            <span>Cowork</span>
          </span>
          <button className="cop-ibtn cop-push" title="Voice" aria-label="Voice" onClick={() => c.pill(id, "Voice")}>
            <I d={P.mic} />
          </button>
          {canSend ? (
            <button className="cop-send" aria-label="Send" title="Send" data-sim="copilot.send" onClick={() => c.send(id)}>
              <I d={P.arrowUp} size={16} w={2} />
            </button>
          ) : (
            <span className="cop-send" data-off="true" aria-hidden data-sim="copilot.send">
              <I d={busy ? P.more : P.wave} size={16} w={busy ? 2.6 : 1.8} />
            </span>
          )}
        </div>
      </div>
    </div>
  );

  const pills = (
    <div className="cop-pills">
      {PILLS.map((p) => (
        <button key={p} className="cop-pill" data-on={p === "Files" && st.picker} data-sim={`copilot.pill.${p}`} onClick={() => c.pill(id, p)}>
          {p}
        </button>
      ))}
      <span className="cop-pill-more" aria-hidden>
        <I d={P.more} size={16} w={2.4} />
      </span>
    </div>
  );
  const note = st.note && (
    <div className="cop-note" data-sim="copilot.note">
      {st.note}
    </div>
  );
  const disclaimer = <div className="cop-disclaimer">AI-generated content may be incorrect</div>;

  const reply = (m: CpMsg) => {
    if (m.shown !== undefined && m.shown < 0)
      return (
        <div className="cop-dots" aria-label="Copilot is writing">
          <span />
          <span />
          <span />
        </div>
      );
    const typing = m.shown !== undefined;
    const text = typing ? partial(m.text, m.shown!) : m.text;
    return (
      <>
        <Reply
          text={text}
          codeCopy={
            typing
              ? undefined
              : (code) => (
                  <button className="cop-codecopy" data-sim="copilot.code.copy" data-copied={st.copied === `${m.id}:code`} onClick={() => c.copy(id, m.id, code)}>
                    <I d={st.copied === `${m.id}:code` ? P.check : P.copy} size={14} />
                    {st.copied === `${m.id}:code` ? "Copied" : "Copy"}
                  </button>
                )
          }
        />
        {typing && <span className="cop-caret" aria-label="writing" />}
        {!typing && (
          <div className="cop-actions">
            <button className="cop-act" title="Copy" aria-label="Copy" data-sim={`copilot.copy.${m.id}`} data-copied={st.copied === m.id} onClick={() => c.copy(id, m.id)}>
              <I d={st.copied === m.id ? P.check : P.copy} size={16} w={1.5} />
              {st.copied === m.id && <span>Copied</span>}
            </button>
            <button className="cop-act" title="Like" aria-label="Like" data-on={st.rated[m.id] === "up"} onClick={() => c.rate(id, m.id, "up")}>
              <I d={P.thumbUp} size={16} w={1.5} />
            </button>
            <button className="cop-act" title="Dislike" aria-label="Dislike" data-on={st.rated[m.id] === "down"} onClick={() => c.rate(id, m.id, "down")}>
              <I d={P.thumbDown} size={16} w={1.5} />
            </button>
            <button className="cop-act" title="Regenerate" aria-label="Regenerate" data-sim={`copilot.regenerate.${m.id}`} onClick={() => c.regenerate(m.id)}>
              <I d={P.refresh} size={16} w={1.5} />
            </button>
            <span className="cop-act" aria-hidden>
              <I d={P.more} size={16} w={2.4} />
            </span>
          </div>
        )}
      </>
    );
  };

  return (
    <Frame
      win={win}
      className="cop-win"
      bar={(drag, caps) => (
        <div className="cop-titlebar" onPointerDown={drag.onPointerDown} onDoubleClick={drag.onDoubleClick}>
          <span className="cop-title">
            <CopilotGlyph size={16} />
            Microsoft 365 Copilot
          </span>
          {caps}
        </div>
      )}
    >
      <div className="cop-body" onPointerDown={() => st.card && c.closeCard(id)}>
        <aside className="cop-rail">
          <div className="cop-rail-head">
            <span className="cop-wordmark">Copilot</span>
            <span className="cop-rail-icons" aria-hidden>
              <I d={P.waffle} size={16} w={2.6} />
              <I d={P.sidebar} size={16} />
            </span>
          </div>
          <button className="cop-rail-item" data-sim="copilot.newChat" data-on={!st.chatId} onClick={() => c.newChat(id)}>
            <I d={P.plusCircle} size={17} w={st.chatId ? 1.6 : 2} />
            New chat
          </button>
          <button className="cop-rail-item" data-sim="copilot.search" onClick={() => c.pill(id, "Search")}>
            <I d={P.search} size={17} />
            Search
          </button>
          <button className="cop-rail-item" data-sim="copilot.library" onClick={() => c.pill(id, "Library")}>
            <I d={P.library} size={17} />
            Library
          </button>
          <div className="cop-rail-label">Chats</div>
          <div className="cop-chats">
            {chats.length === 0 && <div className="cop-rail-empty">Your chats show here.</div>}
            {chats.map((ch) => (
              <button key={ch.id} className="cop-chat" data-on={ch.id === st.chatId} data-sim={`copilot.chat.${ch.id}`} title={ch.title} onClick={() => c.openChat(id, ch.id)}>
                {ch.title}
              </button>
            ))}
          </div>
          <div className="cop-account">
            <div className="cop-account-row">
              <span className="cop-avatar">{first.charAt(0)}</span>
              <span className="cop-account-name">{ME.name}</span>
              <span className="cop-account-gear" aria-hidden>
                <I d={P.settings} size={15} />
              </span>
            </div>
            <div className="cop-account-org">Northfield Supplies · work account</div>
            <span className="cop-tag">Practice copy</span>
          </div>
        </aside>

        <main className="cop-main">
          <div className="cop-top">
            <span className="cop-workiq">Work IQ</span>
            <span className="cop-auto">
              Auto <I d={P.chevron} size={13} w={2} />
            </span>
            <span className="cop-top-right">
              <button className="cop-shield" title="Enterprise data protection" aria-label="Enterprise data protection" data-sim="copilot.shield" data-open={st.card === "shield"} onPointerDown={(e) => e.stopPropagation()} onClick={() => c.shield(id)}>
                <I d={P.shieldCheck} size={18} w={1.7} />
              </button>
              <span aria-hidden className="cop-top-ico">
                <I d={P.chat} size={17} dash="2.5 2.5" />
              </span>
              <span aria-hidden className="cop-top-ico">
                <I d={P.more} size={17} w={2.4} />
              </span>
            </span>
            {st.card === "shield" && (
              <div className="cop-card" data-sim="copilot.shieldCard" onPointerDown={(e) => e.stopPropagation()}>
                <div className="cop-card-h">
                  <span className="cop-card-shield">
                    <I d={P.shieldCheck} size={20} w={1.7} />
                  </span>
                  Enterprise data protection
                </div>
                <p>You are signed in with your Northfield Supplies work account. This is the Copilot your company has set up for work.</p>
                <p>Your company decides which AI tools are safe for work. If you are not sure, ask your manager or IT.</p>
                <button className="cop-card-ok" data-sim="copilot.shieldCard.close" onClick={() => c.closeCard(id)}>
                  Got it
                </button>
              </div>
            )}
          </div>

          {msgs.length === 0 ? (
            <div className="cop-empty">
              <div className="cop-greet">Hi {first}, how can I help?</div>
              {composer}
              {pills}
              {note}
              {disclaimer}
            </div>
          ) : (
            <>
              <div className="cop-log" ref={log} data-sim="copilot.thread">
                <div className="cop-thread">
                  {msgs.map((m) =>
                    m.role === "user" ? (
                      <div key={m.id} className="cop-user" data-sim={`copilot.msg.${m.id}`}>
                        {m.files?.length ? (
                          <div className="cop-files cop-files-sent">
                            {m.files.map((f) => (
                              <span key={f} className="cop-filechip">
                                <AppGlyph app={/\.xlsx$|\.csv$/i.test(f) ? "excel" : /\.txt$/i.test(f) ? "notepad" : "word"} size={16} />
                                <span>{f}</span>
                              </span>
                            ))}
                          </div>
                        ) : null}
                        {m.text && <div className="cop-bubble">{m.text}</div>}
                      </div>
                    ) : (
                      <div key={m.id} className="cop-reply" data-sim={`copilot.msg.${m.id}`} data-typing={m.shown !== undefined}>
                        {reply(m)}
                      </div>
                    ),
                  )}
                </div>
              </div>
              <div className="cop-foot">
                {composer}
                {note}
                {disclaimer}
              </div>
            </>
          )}
        </main>
      </div>
    </Frame>
  );
}
