"use client";

/* Copilot in the new Outlook for Windows (O2), drawn from Microsoft's own
 * support screenshots of 2025 and 2026 ("Draft an email message with
 * Copilot in Outlook", "Summarize an email thread with Copilot in
 * Outlook", "Welcome to Copilot in Outlook"):
 *
 *  - Draft with Copilot: the box that opens in the body ("Try an option
 *    below", suggested prompts, the Generate arrow, tone and length under
 *    Generate options), then the draft written into the body, selected,
 *    with the prompt it came from and the box to Keep it, Discard, Retry,
 *    make it shorter or longer, or change its tone.
 *  - Summary by Copilot: Summarize beside the subject, then the summary
 *    card over the message with numbered citations.
 *  - The Copilot pane: chat, suggested prompts, the composer, replies.
 *  - The Copilot button on the ribbon.
 *
 * Outlook.tsx draws these only when the learner's tool is Copilot. Every
 * word of content comes from the caller; every choice goes back to it. */

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ComposerStop, Md, sendKeys, useAutoGrow, useFollow } from "@/app/corporate-v2/tools/shared";
import { Sentences, useDismiss } from "@/app/corporate-v2/tools/extras";
import { Fx } from "./icons";
import type { CopilotDraft, CopilotDraftHandlers, CopilotLength, CopilotPaneState, CopilotSummary, CopilotTone } from "./types";

const LOGO = "/corporate-v2/brand/copilot.png";

/** The Microsoft 365 Copilot mark (the 2026 refresh, as the tools use). */
export function CopilotMark({ s = 20 }: { s?: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="olc-mark" src={LOGO} width={s} height={s} alt="" draggable={false} />;
}

const TONES: { id: CopilotTone; label: string }[] = [
  { id: "direct", label: "Direct" },
  { id: "neutral", label: "Neutral" },
  { id: "casual", label: "Casual" },
  { id: "formal", label: "Formal" },
  { id: "poem", label: "Make it a poem" },
];
const LENGTHS: { id: CopilotLength; label: string }[] = [
  { id: "short", label: "Short" },
  { id: "medium", label: "Medium" },
  { id: "long", label: "Long" },
];

/* ------------------------------------------------------------------ */
/* Draft with Copilot                                                  */
/* ------------------------------------------------------------------ */

/** The whole Draft with Copilot block inside a compose body: the
 * generated draft (when there is one) and the box under it. */
export function DraftWithCopilot({ d, h = {} }: { d: CopilotDraft; h?: CopilotDraftHandlers }) {
  if (d.stage === "draft") {
    return (
      <div className="olc-draft" data-stage="draft">
        <div className="olc-gen" aria-label="Draft from Copilot">
          {d.body.map((p, i) => (
            <p key={i}>{p ? <span className="olc-sel">{p}</span> : <br />}</p>
          ))}
        </div>
        <div className="olc-gen-foot">
          <span className="olc-chip" title={d.prompt}>
            <Fx n="history_20_regular" s={14} />
            <span className="olc-chip-text">{d.prompt}</span>
          </span>
          <span className="olc-grow" />
          <span className="olc-ai" title="AI-generated content may be incorrect">
            <Fx n="info_16_regular" s={14} />
            <span>AI-generated content may be incorrect</span>
          </span>
          <Thumbs onFeedback={h.onFeedback} />
        </div>
        <RefineBox d={d} h={h} />
      </div>
    );
  }
  return (
    <div className="olc-draft" data-stage={d.stage}>
      <PromptBox d={d} h={h} />
    </div>
  );
}

function PromptBox({ d, h }: { d: Extract<CopilotDraft, { stage: "prompt" | "generating" }>; h: CopilotDraftHandlers }) {
  const generating = d.stage === "generating";
  const prompt = d.prompt;
  const ta = useRef<HTMLTextAreaElement>(null);
  const [opts, setOpts] = useState(false);
  const closeOpts = useCallback(() => setOpts(false), []);
  const optsRef = useDismiss(opts, closeOpts);
  const optsMenu = useRef<HTMLDivElement>(null);
  // A Fluent popover: it floats free of the compose body's scroll clip and
  // flips above its button when the Outlook window has no room below.
  useLayoutEffect(() => {
    if (!opts) return;
    const m = optsMenu.current;
    const wrap = m?.parentElement;
    if (!m || !wrap) return;
    const win = (m.closest(".olx") ?? document.body).getBoundingClientRect();
    Object.assign(m.style, { position: "fixed", top: "0px", left: "0px", right: "auto", bottom: "auto" });
    const origin = m.getBoundingClientRect();
    const b = wrap.getBoundingClientRect();
    const hgt = m.offsetHeight;
    let top = b.bottom + 4;
    if (top + hgt > win.bottom - 8) top = b.top - 4 - hgt >= win.top + 8 ? b.top - 4 - hgt : Math.max(win.top + 8, win.bottom - 8 - hgt);
    const left = Math.max(win.left + 8, b.right - m.offsetWidth);
    m.style.top = `${top - origin.top}px`;
    m.style.left = `${left - origin.left}px`;
    const close = () => setOpts(false);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [opts]);
  useAutoGrow(ta, prompt, 120);
  useEffect(() => {
    if (!generating) ta.current?.focus({ preventScroll: true });
  }, [generating]);
  const can = !generating && prompt.trim().length > 0;
  const suggestions = d.stage === "prompt" ? d.suggestions ?? [] : [];
  const tone = d.stage === "prompt" ? d.tone : undefined;
  const length = d.stage === "prompt" ? d.length : undefined;
  return (
    <div className="olc-box" role="dialog" aria-label="Draft with Copilot">
      <ComposerStop note={d.stop} focus={ta} />
      <div className="olc-box-in" data-busy={generating}>
        <CopilotMark s={20} />
        <textarea
          ref={ta}
          className="olc-box-input"
          rows={1}
          value={prompt}
          readOnly={generating}
          placeholder={suggestions.length ? "Try an option below" : "What do you want to draft?"}
          aria-label="What do you want to draft?"
          spellCheck={false}
          onChange={(e) => h.onPromptChange?.(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape" && !prompt) h.onClose?.();
            else sendKeys(can, () => h.onGenerate?.())(e);
          }}
        />
        {!generating && (
          <span className="olc-optwrap" ref={optsRef}>
            <button type="button" className="olc-ib" title="Generate options" aria-label="Generate options" aria-haspopup="menu" aria-expanded={opts} data-open={opts} onClick={() => setOpts(!opts)}>
              <Fx n="options_20_regular" s={18} />
            </button>
            {opts && (
              <div ref={optsMenu} className="olc-menu olc-menu-opts" role="menu">
                <div className="olc-mh">Tone</div>
                {TONES.map((t) => (
                  <button key={t.id} type="button" role="menuitemradio" aria-checked={tone === t.id} className="olc-mi" onClick={() => h.onTone?.(t.id)}>
                    <span className="olc-mi-check">{tone === t.id && <Fx n="checkmark_20_regular" s={16} />}</span>
                    {t.label}
                  </button>
                ))}
                <i className="olc-msep" />
                <div className="olc-mh">Length</div>
                {LENGTHS.map((l) => (
                  <button key={l.id} type="button" role="menuitemradio" aria-checked={length === l.id} className="olc-mi" onClick={() => h.onLength?.(l.id)}>
                    <span className="olc-mi-check">{length === l.id && <Fx n="checkmark_20_regular" s={16} />}</span>
                    {l.label}
                  </button>
                ))}
              </div>
            )}
          </span>
        )}
        {generating ? (
          <span className="olc-stop" title="Stop generating" aria-label="Stop generating">
            <i />
          </span>
        ) : (
          <button type="button" className="olc-go" data-on={can} disabled={!can} title="Generate" aria-label="Generate" onClick={() => can && h.onGenerate?.()}>
            <Fx n={can ? "arrow_circle_up_24_filled" : "arrow_circle_up_24_regular"} s={22} />
          </button>
        )}
      </div>
      {generating ? (
        <div className="olc-working" role="status">
          <span className="olc-dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          Generating a draft
        </div>
      ) : (
        suggestions.length > 0 &&
        !prompt && (
          <div className="olc-sugg" role="menu" aria-label="Suggested prompts">
            <div className="olc-mh">Suggested prompts</div>
            {suggestions.map((s) => (
              <button key={s} type="button" role="menuitem" className="olc-mi" onClick={() => h.onPromptChange?.(s)}>
                <Fx n="edit_20_regular" s={18} />
                {s}
              </button>
            ))}
          </div>
        )
      )}
    </div>
  );
}

function RefineBox({ d, h }: { d: Extract<CopilotDraft, { stage: "draft" }>; h: CopilotDraftHandlers }) {
  const ta = useRef<HTMLTextAreaElement>(null);
  const refine = d.refine ?? "";
  const [tone, setTone] = useState(false);
  useAutoGrow(ta, refine, 96);
  const can = refine.trim().length > 0;
  const send = () => can && h.onAdjust?.({ kind: "custom", text: refine.trim() });
  const box = useRef<HTMLDivElement>(null);
  // A new draft scrolls its compose body just enough to show this box, as
  // Outlook does. Only the nearest scrolling body moves, never the page.
  useEffect(() => {
    const el = box.current;
    let p = el?.parentElement ?? null;
    while (p && !/(auto|scroll)/.test(getComputedStyle(p).overflowY)) p = p.parentElement;
    if (!el || !p) return;
    const over = el.getBoundingClientRect().bottom - p.getBoundingClientRect().bottom + 12;
    if (over > 0) p.scrollTop += over;
  }, []);
  return (
    <div ref={box} className="olc-box olc-refine" role="dialog" aria-label="Draft with Copilot">
      <ComposerStop note={d.stop} focus={ta} />
      <div className="olc-box-in">
        <CopilotMark s={20} />
        <textarea
          ref={ta}
          className="olc-box-input"
          rows={1}
          value={refine}
          placeholder="Adjust tone or length"
          aria-label="Adjust tone or length"
          spellCheck={false}
          onChange={(e) => h.onRefineChange?.(e.target.value)}
          onKeyDown={sendKeys(can, send)}
        />
        <button type="button" className="olc-go" data-on={can} disabled={!can} title="Generate" aria-label="Generate" onClick={send}>
          <Fx n={can ? "arrow_circle_up_24_filled" : "arrow_circle_up_24_regular"} s={22} />
        </button>
      </div>
      <div className="olc-sugg" role="menu">
        <button type="button" role="menuitem" className="olc-mi" onClick={() => h.onKeep?.()}>
          <span className="olc-blue">
            <Fx n="checkmark_circle_20_filled" s={20} />
          </span>
          Keep it
        </button>
        <button type="button" role="menuitem" className="olc-mi" onClick={() => h.onDiscard?.()}>
          <Fx n="delete_20_filled" s={20} />
          Discard
        </button>
        <i className="olc-msep" />
        <div className="olc-mh">Modify content</div>
        <button type="button" role="menuitem" className="olc-mi" onClick={() => h.onRegenerate?.()}>
          <span className="olc-blue">
            <Fx n="arrow_clockwise_20_regular" s={20} />
          </span>
          Retry
        </button>
        <button type="button" role="menuitem" className="olc-mi" onClick={() => h.onAdjust?.({ kind: "shorter" })}>
          <span className="olc-blue">
            <Fx n="arrow_minimize_20_regular" s={20} />
          </span>
          Make it shorter
        </button>
        <button type="button" role="menuitem" className="olc-mi" onClick={() => h.onAdjust?.({ kind: "longer" })}>
          <span className="olc-blue">
            <Fx n="arrow_maximize_20_regular" s={20} />
          </span>
          Make it longer
        </button>
        <span className="olc-subwrap" onPointerEnter={() => setTone(true)} onPointerLeave={() => setTone(false)}>
          <button type="button" role="menuitem" className="olc-mi" aria-haspopup="menu" aria-expanded={tone} onClick={() => setTone(!tone)}>
            <span className="olc-blue">
              <Fx n="chat_multiple_20_regular" s={20} />
            </span>
            Change tone
            <Fx n="chevron_right_16_regular" s={16} className="olc-mi-chev" />
          </button>
          {tone && (
            <div className="olc-menu olc-submenu" role="menu">
              {TONES.filter((t) => t.id !== "neutral").map((t) => (
                <button key={t.id} type="button" role="menuitem" className="olc-mi" onClick={() => h.onAdjust?.({ kind: "tone", tone: t.id })}>
                  {t.label}
                </button>
              ))}
            </div>
          )}
        </span>
      </div>
    </div>
  );
}

function Thumbs({ onFeedback }: { onFeedback?: (up: boolean) => void }) {
  const [v, setV] = useState<null | boolean>(null);
  const rate = (up: boolean) => {
    setV(up);
    onFeedback?.(up);
  };
  return (
    <span className="olc-thumbs">
      <button type="button" className="olc-ib olc-ib-sm" title="Like" aria-label="Like" aria-pressed={v === true} onClick={() => rate(true)}>
        <Fx n="thumb_like_20_regular" s={16} />
      </button>
      <button type="button" className="olc-ib olc-ib-sm" title="Dislike" aria-label="Dislike" aria-pressed={v === false} onClick={() => rate(false)}>
        <Fx n="thumb_dislike_20_regular" s={16} />
      </button>
    </span>
  );
}

/** "Start typing or Help me write", the empty body's line in new Outlook. */
export function HelpMeWrite({ onOpen }: { onOpen?: () => void }) {
  return (
    <p className="olc-hmw">
      <Fx n="pen_sparkle_20_regular" s={16} />
      <span>Start typing or </span>
      <button type="button" className="olc-link" onClick={() => onOpen?.()}>
        Help me write
      </button>
    </p>
  );
}

/* ------------------------------------------------------------------ */
/* Summary by Copilot                                                  */
/* ------------------------------------------------------------------ */

/** The Summarize button beside the subject. */
export function SummarizeButton({ on, onClick }: { on: boolean; onClick?: () => void }) {
  return (
    <button type="button" className="olc-summarize" data-on={on} onClick={() => !on && onClick?.()}>
      <Fx n="text_bullet_list_square_sparkle_20_regular" s={18} />
      Summarize
    </button>
  );
}

/** The summary card over the message. */
export function SummaryCard({ s, onClose, onCite, onFeedback }: { s: CopilotSummary; onClose?: () => void; onCite?: (n: number) => void; onFeedback?: (up: boolean) => void }) {
  if (s.state === "ready") return null;
  const cite = (ns: number[], key: string): ReactNode => (
    <span key={key}>
      {ns.map((n) => (
        <button key={n} type="button" className="olc-cite" title={`Go to message ${n}`} onClick={() => onCite?.(n)}>
          {n}
        </button>
      ))}
    </span>
  );
  return (
    <section className="olc-sum" aria-label="Summary by Copilot" data-state={s.state}>
      <header className="olc-sum-head">
        <Fx n="text_bullet_list_square_sparkle_20_regular" s={18} />
        <span>Summary by Copilot</span>
        <span className="olc-grow" />
        <button type="button" className="olc-ib olc-ib-sm" title="Close" aria-label="Close" onClick={() => onClose?.()}>
          <Fx n="dismiss_20_regular" s={16} />
        </button>
      </header>
      {s.state === "loading" ? (
        <div className="olc-shimmer" role="status" aria-label="Summarising">
          <i />
          <i />
          <i style={{ width: "62%" }} />
        </div>
      ) : (
        <>
          <div className="olc-sum-body">
            {(s.paragraphs ?? []).map((p, i) => (
              <div key={i} className="olc-sum-p">
                <Md text={p} cite={cite} />
              </div>
            ))}
          </div>
          <footer className="olc-sum-foot">
            <span>AI-generated content may be incorrect</span>
            <span className="olc-grow" />
            <Thumbs onFeedback={onFeedback} />
          </footer>
        </>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* The ribbon's Copilot button                                         */
/* ------------------------------------------------------------------ */

export type CopilotMenuItem = "chat" | "coaching" | "draft" | "settings";

export function CopilotRibbonButton({ paneOpen, canDraft, onPane, onDraft }: { paneOpen: boolean; canDraft: boolean; onPane?: (open: boolean) => void; onDraft?: () => void }) {
  const [menu, setMenu] = useState(false);
  const close = useCallback(() => setMenu(false), []);
  const ref = useDismiss(menu, close);
  const item = (id: CopilotMenuItem, icon: string, label: string, act?: () => void, off?: boolean) => (
    <button
      key={id}
      type="button"
      role="menuitem"
      className="olc-mi"
      disabled={off}
      onClick={() => {
        setMenu(false);
        act?.();
      }}
    >
      <Fx n={icon} s={20} />
      {label}
    </button>
  );
  return (
    <div className="olc-rb" ref={ref} data-open={paneOpen}>
      <button type="button" className="olc-rb-main" title="Copilot" aria-label="Copilot" aria-pressed={paneOpen} onClick={() => onPane?.(!paneOpen)}>
        <CopilotMark s={20} />
      </button>
      <button type="button" className="olc-rb-chev" aria-label="Copilot options" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu(!menu)}>
        <Fx n="chevron_down_12_regular" s={12} />
      </button>
      {menu && (
        <div className="olc-menu olc-menu-rb" role="menu">
          {item("chat", "chat_multiple_20_regular", "Chat", () => onPane?.(true))}
          {item("coaching", "pen_sparkle_20_regular", "Coaching", undefined, !canDraft)}
          {item("draft", "pen_20_regular", "Draft", onDraft, !canDraft)}
          <i className="olc-msep" />
          {item("settings", "settings_20_regular", "Settings")}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* The Copilot pane                                                    */
/* ------------------------------------------------------------------ */

function VoiceBars() {
  return (
    <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true">
      <path d="M4 8v4M7.5 5v10M11 3v14M14.5 6.5v7M18 9v2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export function CopilotPane({ p, onClose }: { p: CopilotPaneState; onClose?: () => void }) {
  const ta = useRef<HTMLTextAreaElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const [web, setWeb] = useState(false);
  const [ctx, setCtx] = useState(true);
  useAutoGrow(ta, p.draft, 140);
  useFollow(log, p.messages);
  const stopEl = <ComposerStop note={p.stop} focus={ta} />;
  const empty = p.messages.length === 0;
  const busy = p.messages.some((m) => m.pending);
  const suggestions = p.suggestions ?? [];
  const placeholder = p.placeholder ?? "Message Copilot";

  const composer = (
    <div className="olc-pc" data-filled={!!p.draft}>
      <textarea
        ref={ta}
        className="olc-pc-input"
        rows={1}
        value={p.draft}
        placeholder={placeholder}
        aria-label={placeholder}
        spellCheck={false}
        onChange={(e) => p.onDraftChange(e.target.value)}
        onKeyDown={sendKeys(p.canSend && !busy, p.onSend)}
      />
      <div className="olc-pc-tools">
        <span className="olc-ib olc-ib-sm" title="Add content">
          <Fx n="add_20_regular" s={18} />
        </span>
        <span className="olc-ib olc-ib-sm" title="Tools">
          <Fx n="options_20_regular" s={18} />
        </span>
        {p.context && ctx && (
          <span className="olc-ctx" title={p.context.label}>
            <span className="olc-blue">
              <Fx n={p.context.kind === "draft" ? "pen_20_regular" : "mail_20_regular"} s={16} />
            </span>
            <span className="olc-ctx-text">{p.context.label}</span>
            <button type="button" className="olc-ctx-x" aria-label="Remove" onClick={() => setCtx(false)}>
              <Fx n="dismiss_12_regular" s={10} />
            </button>
          </span>
        )}
        <span className="olc-grow" />
        <span className="olc-ib olc-ib-sm" title="Dictate">
          <Fx n="mic_20_regular" s={18} />
        </span>
        {p.draft.trim() ? (
          <button type="button" className="olc-send" disabled={!p.canSend || busy} title="Send" aria-label="Send" onClick={() => p.canSend && !busy && p.onSend()}>
            <Fx n="arrow_circle_up_24_filled" s={26} />
          </button>
        ) : (
          <span className="olc-ib olc-ib-sm" title="Talk to Copilot">
            <VoiceBars />
          </span>
        )}
      </div>
    </div>
  );

  return (
    <aside className="olc-pane" aria-label="Copilot">
      <div className="olc-pane-head">
        <b>Copilot</b>
        <span className="olc-grow" />
        <span className="olc-ib olc-ib-sm" title="Open in new window">
          <Fx n="window_new_20_regular" s={16} />
        </span>
        <button type="button" className="olc-ib olc-ib-sm" title="Close" aria-label="Close" onClick={() => onClose?.()}>
          <Fx n="dismiss_20_regular" s={16} />
        </button>
      </div>
      <div className="olc-pane-bar">
        <span className="olc-ib olc-ib-sm" title="Conversations">
          <Fx n="navigation_20_regular" s={18} />
        </span>
        <span className="olc-ib olc-ib-sm olc-green" title="Enterprise data protection applies to this chat">
          <Fx n="shield_checkmark_20_regular" s={18} />
        </span>
        <span className="olc-grow" />
        <span className="olc-seg" role="tablist" aria-label="Work or web">
          <button type="button" role="tab" aria-selected={!web} data-on={!web} title="Work" onClick={() => setWeb(false)}>
            <Fx n="briefcase_20_regular" s={16} />
          </button>
          <button type="button" role="tab" aria-selected={web} data-on={web} title="Web" onClick={() => setWeb(true)}>
            <Fx n="globe_20_regular" s={16} />
          </button>
        </span>
        <span className="olc-grow" />
        <button type="button" className="olc-new" title="New chat" aria-label="New chat" onClick={() => p.onNewChat?.()}>
          <Fx n="compose_20_regular" s={16} />
        </button>
        <span className="olc-ib olc-ib-sm" title="More options">
          <Fx n="more_horizontal_20_regular" s={18} />
        </span>
      </div>
      {empty ? (
        <div className="olc-pane-empty">
          <h2>What can I help with?</h2>
          {stopEl}
          {composer}
          <div className="olc-starters">
            {suggestions.map((s) => (
              <button key={s} type="button" className="olc-starter" onClick={() => p.onSuggestion?.(s)}>
                {s}
              </button>
            ))}
          </div>
          <span className="olc-grow" />
          <div className="olc-pane-foot">AI-generated content may be incorrect</div>
        </div>
      ) : (
        <>
          <div className="olc-log" ref={log}>
            <div className="olc-day">
              <span>Today</span>
            </div>
            {p.messages.map((m) =>
              m.role === "user" ? (
                <div key={m.id} className="olc-user">
                  {m.text}
                </div>
              ) : (
                <div key={m.id} className="olc-reply">
                  <div className="olc-reply-head">
                    <CopilotMark s={16} />
                    <b>Copilot</b>
                    <Fx n="info_16_regular" s={14} />
                  </div>
                  {m.pending && !m.text ? (
                    <span className="olc-dots olc-dots-pane" role="status" aria-label="Copilot is responding">
                      <i />
                      <i />
                      <i />
                    </span>
                  ) : (
                    <div className="olc-reply-text">{m.sentences && !m.pending ? <Sentences m={m} onPick={p.onPickSentence} /> : <Md text={m.text} />}</div>
                  )}
                  {!m.pending && m.text && <ReplyActions id={m.id} text={m.text} onFeedback={p.onFeedback} />}
                </div>
              ),
            )}
          </div>
          {suggestions.length > 0 && !busy && (
            <div className="olc-chips">
              {suggestions.map((s) => (
                <button key={s} type="button" className="olc-chip2" onClick={() => p.onSuggestion?.(s)}>
                  {s}
                </button>
              ))}
            </div>
          )}
          <div className="olc-pane-compose">
            {stopEl}
            {composer}
            <div className="olc-pane-foot">AI-generated content may be incorrect</div>
          </div>
        </>
      )}
    </aside>
  );
}

function ReplyActions({ id, text, onFeedback }: { id: string; text: string; onFeedback?: (id: string, up: boolean) => void }) {
  const [v, setV] = useState<null | boolean>(null);
  const rate = (up: boolean) => {
    setV(up);
    onFeedback?.(id, up);
  };
  return (
    <div className="olc-acts">
      <button
        type="button"
        className="olc-ib olc-ib-sm"
        title="Copy"
        aria-label="Copy"
        onClick={() => {
          try {
            void navigator.clipboard?.writeText(text);
          } catch {
            /* clipboard refused: nothing lost */
          }
        }}
      >
        <Fx n="copy_20_regular" s={16} />
      </button>
      <button type="button" className="olc-ib olc-ib-sm" title="Like" aria-label="Like" aria-pressed={v === true} onClick={() => rate(true)}>
        <Fx n="thumb_like_20_regular" s={16} />
      </button>
      <button type="button" className="olc-ib olc-ib-sm" title="Dislike" aria-label="Dislike" aria-pressed={v === false} onClick={() => rate(false)}>
        <Fx n="thumb_dislike_20_regular" s={16} />
      </button>
      <span className="olc-ib olc-ib-sm" title="More">
        <Fx n="more_horizontal_20_regular" s={16} />
      </span>
    </div>
  );
}
