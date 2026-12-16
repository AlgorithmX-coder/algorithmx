"use client";

/* Copilot in Excel for Windows (Microsoft 365, 2026): the Copilot button
 * that floats in the corner of the sheet, and the Copilot pane on the
 * right. Drawn from Microsoft's own support captures (in the build's refs
 * folder): "Get started with Copilot in Excel" (the pane with a sent
 * prompt, the mode chip over the pill composer, "Edit with Copilot", the
 * dark round button; the mode menu), "The Copilot Dynamic Action Button"
 * (the white round button in the sheet's corner), the April 2026 Microsoft
 * 365 blog (the pane header with "Auto" and the app-coloured new-chat
 * button, the empty pane's composer and suggestion cards with coloured
 * fill-ins), and "Get direct answers to your data analysis questions" (a
 * reply with a small table, "Add results to sheet", the follow-up chips,
 * the "AI-generated content may be incorrect" note).
 *
 * Props in, callbacks out. The caller owns the thread and the draft. */

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ComposerStop, Md, sendKeys, useAutoGrow } from "@/app/corporate-v2/tools/shared";
import type { StopNote } from "@/app/corporate-v2/tools/types";
import { FXL } from "./fluent-xl";
import { suggestionParts, suggestionText } from "./sheet";

export type XlCopilotAction = {
  id: string;
  /** The button's words, as Copilot writes them ("Add results to sheet"). */
  label: string;
  /** add: a plus (the default); column: Insert column; sheet: a new sheet. */
  icon?: "add" | "column" | "sheet";
};

export type XlCopilotBlock =
  /** Prose with **bold**, "- " bullets and "1. " lists. */
  | { kind: "text"; text: string }
  /** One paragraph whose sentences can be picked. Sentence numbers run on
   * across every `sentences` block of the message, from 0. */
  | { kind: "sentences"; sentences: string[] }
  /** A small table, as Copilot draws an answer drawn from the sheet. */
  | { kind: "table"; head: string[]; rows: string[][] }
  /** Buttons under a reply: "Add results to sheet", "Insert column". */
  | { kind: "actions"; actions: XlCopilotAction[] };

export type XlCopilotMessage = {
  id: string;
  role: "user" | "assistant";
  /** A user message's words; for a reply, plain prose (or use blocks). */
  text?: string;
  /** A reply's step heading, as Copilot shows its work ("Reading the sheet"). */
  title?: string;
  blocks?: XlCopilotBlock[];
  /** Still thinking: the pane shows its working indicator. */
  pending?: boolean;
};

export type XlCopilotMode = "edit" | "plan" | "chat";

export type XlCopilotProps = {
  /** Whether the pane is open. Closed, the Copilot button floats in the
   * sheet's corner. */
  open: boolean;
  /** The button opens the pane (true); the pane's close button shuts it. */
  onOpen?: (open: boolean) => void;
  messages: XlCopilotMessage[];
  /** Prompts Copilot offers: cards under the composer when the thread is
   * empty, chips over it afterwards. Wrap a fill-in in braces to colour
   * it: "Add a column for {description}". */
  suggestions?: string[];
  draft: string;
  onDraftChange: (v: string) => void;
  onSend: () => void;
  /** Default: the draft is not blank and nothing is pending. */
  canSend?: boolean;
  onSuggestion?: (text: string, index: number) => void;
  /** A click on a sentence of a `sentences` block. */
  onPickSentence?: (messageId: string, index: number) => void;
  onAction?: (messageId: string, actionId: string) => void;
  onNewChat?: () => void;
  /** Why the last send was stopped, right above the composer (a course
   * line, not Excel's; ComposerStop in tools/shared.tsx). */
  stop?: StopNote;
  /** The mode chip over the composer. Default "edit", as Excel opens. */
  mode?: XlCopilotMode;
  onMode?: (m: XlCopilotMode) => void;
  /** Where the Copilot button lives: floating in the sheet (the default
   * since April 2026) or moved to the ribbon. */
  button?: "floating" | "ribbon";
};

const LOGO = "/corporate-v2/brand/copilot.png";

/* Fluent System Icons, verbatim (fluent-xl.ts). */
export function Fl({ n, s = 20 }: { n: string; s?: number }) {
  const icon = FXL[n];
  if (!icon) return null;
  return <svg width={s} height={s} viewBox={icon[0]} fill="currentColor" aria-hidden="true" focusable="false" dangerouslySetInnerHTML={{ __html: icon[1] }} />;
}

export function CopilotMark({ s = 20 }: { s?: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={LOGO} alt="" width={s} height={s} className="xlx-cp-mark" draggable={false} />;
}

/* The Copilot button: a white round button floating in the bottom-right
 * corner of the sheet (the Dynamic Action Button). */
export function CopilotButton({ onOpen }: { onOpen: () => void }) {
  return (
    <button type="button" className="xlx-dab" aria-label="Copilot" title="Copilot (Alt+C)" onClick={onOpen}>
      <CopilotMark s={24} />
    </button>
  );
}

const MODES: { id: XlCopilotMode; chip: string; label: string; sub: string; icon: string }[] = [
  { id: "edit", chip: "Edit", label: "Allow editing", sub: "Copilot can edit your workbook directly.", icon: "edit_20_regular" },
  { id: "plan", chip: "Plan", label: "Plan", sub: "Come up with a plan before editing.", icon: "clipboard_task_list_ltr_20_regular" },
  { id: "chat", chip: "Chat", label: "Chat only", sub: "Copilot will respond in chat only.", icon: "chat_20_regular" },
];

const PLACEHOLDER: Record<XlCopilotMode, string> = {
  edit: "Edit with Copilot",
  plan: "Plan with Copilot",
  chat: "Message Copilot",
};

export function CopilotPane(p: XlCopilotProps) {
  const mode = p.mode ?? "edit";
  const busy = p.messages.some((m) => m.pending);
  const canSend = p.canSend ?? (!!p.draft.trim() && !busy);
  const empty = p.messages.length === 0;
  const log = useRef<HTMLDivElement>(null);
  const [modeMenu, setModeMenu] = useState(false);
  const [rated, setRated] = useState<Record<string, "up" | "down">>({});

  /* A new prompt scrolls to the top of the pane, and its reply reads down
   * from there, as the 2026 Copilot pane does; the reply does not drag the
   * view down as it arrives. */
  const lastUser = [...p.messages].reverse().find((m) => m.role === "user")?.id;
  useLayoutEffect(() => {
    const el = log.current;
    const u = lastUser ? el?.querySelector<HTMLElement>(`[data-u="${CSS.escape(lastUser)}"]`) : null;
    if (el && u) el.scrollTop = u.offsetTop - 8;
  }, [lastUser]);

  useEffect(() => {
    if (!modeMenu) return;
    const away = (e: PointerEvent) => {
      if (!(e.target as HTMLElement).closest?.(".xlx-cp-modes, .xlx-cp-modechip")) setModeMenu(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setModeMenu(false);
    document.addEventListener("pointerdown", away, true);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away, true);
      document.removeEventListener("keydown", esc);
    };
  }, [modeMenu]);

  const pick = (s: string, i: number) => p.onSuggestion?.(suggestionText(s), i);

  const composer = (
    <div className="xlx-cp-compose" data-empty={empty || undefined}>
      <div className="xlx-cp-moderow">
        <button type="button" className="xlx-cp-modechip" aria-haspopup="menu" aria-expanded={modeMenu} onClick={() => setModeMenu((v) => !v)}>
          {MODES.find((m) => m.id === mode)?.chip}
          <Fl n="chevron_down_12_regular" s={12} />
        </button>
        {modeMenu && (
          <div className="xlx-cp-modes" role="menu">
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                role="menuitemradio"
                aria-checked={m.id === mode}
                className="xlx-cp-mode"
                data-on={m.id === mode || undefined}
                onClick={() => {
                  setModeMenu(false);
                  p.onMode?.(m.id);
                }}
              >
                <span className="xlx-cp-mode-ico">
                  <Fl n={m.icon} s={20} />
                </span>
                <span className="xlx-cp-mode-txt">
                  <b>{m.label}</b>
                  <span>{m.sub}</span>
                </span>
                {m.id === mode && (
                  <span className="xlx-cp-mode-tick">
                    <Fl n="checkmark_20_regular" s={18} />
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
      </div>
      <Composer draft={p.draft} onDraftChange={p.onDraftChange} onSend={p.onSend} canSend={canSend} busy={busy} placeholder={PLACEHOLDER[mode]} tall={empty} stop={p.stop} />
      {!empty && <div className="xlx-cp-note">AI-generated content may be incorrect</div>}
    </div>
  );

  return (
    <aside className="xlx-cp" aria-label="Copilot">
      <header className="xlx-cp-head">
        <span className="xlx-cp-title">Copilot</span>
        <span className="xlx-cp-auto" title="Choose a model">
          Auto
          <Fl n="chevron_down_12_regular" s={12} />
        </span>
        <button type="button" className="xlx-cp-new" aria-label="New chat" title="New chat" onClick={p.onNewChat}>
          <Fl n="compose_20_regular" s={18} />
        </button>
        <button type="button" className="xlx-cp-x" aria-label="Close" title="Close" onClick={() => p.onOpen?.(false)}>
          <Fl n="dismiss_20_regular" s={18} />
        </button>
      </header>

      {empty ? (
        <div className="xlx-cp-welcome">
          {composer}
          {!!p.suggestions?.length && (
            <div className="xlx-cp-cards">
              {p.suggestions.map((s, i) => (
                <button key={s} type="button" className="xlx-cp-card" onClick={() => pick(s, i)}>
                  {suggestionParts(s).map((x, j) =>
                    x.slot ? (
                      <span key={j} className="xlx-cp-slot">
                        {x.t}
                      </span>
                    ) : (
                      <span key={j}>{x.t}</span>
                    ),
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="xlx-cp-log" ref={log}>
            {p.messages.map((m) =>
              m.role === "user" ? (
                <div key={m.id} className="xlx-cp-user" data-u={m.id}>
                  <div className="xlx-cp-bubble">{m.text}</div>
                </div>
              ) : (
                <Reply key={m.id} m={m} rated={rated[m.id]} onRate={(v) => setRated((r) => ({ ...r, [m.id]: v }))} onPickSentence={p.onPickSentence} onAction={p.onAction} />
              ),
            )}
            {!busy && !!p.suggestions?.length && (
              <div className="xlx-cp-chips">
                {p.suggestions.map((s, i) => (
                  <button key={s} type="button" className="xlx-cp-chip" onClick={() => pick(s, i)}>
                    {suggestionText(s)}
                  </button>
                ))}
              </div>
            )}
          </div>
          {composer}
        </>
      )}
    </aside>
  );
}

function Composer({
  draft,
  onDraftChange,
  onSend,
  canSend,
  busy,
  placeholder,
  tall,
  stop,
}: {
  draft: string;
  onDraftChange: (v: string) => void;
  onSend: () => void;
  canSend: boolean;
  busy: boolean;
  placeholder: string;
  tall: boolean;
  stop?: StopNote;
}) {
  const ta = useRef<HTMLTextAreaElement>(null);
  useAutoGrow(ta, draft, 140);
  const typed = !!draft.trim();
  return (
    <>
      <ComposerStop note={stop} focus={ta} />
      <div className="xlx-cp-box" data-tall={tall || undefined} onClick={() => ta.current?.focus()}>
        <button type="button" className="xlx-cp-ib xlx-cp-plus" aria-label="Add content" title="Add content">
          <Fl n="add_20_regular" s={20} />
        </button>
        <textarea
          ref={ta}
          className="xlx-cp-ta"
          rows={1}
          value={draft}
          placeholder={placeholder}
          aria-label={placeholder}
          onChange={(e) => onDraftChange(e.target.value)}
          onKeyDown={sendKeys(canSend, onSend)}
        />
        <span className="xlx-cp-send-slot">
          {busy ? (
            <button type="button" className="xlx-cp-send" aria-label="Stop" title="Stop">
              <Fl n="stop_16_filled" s={14} />
            </button>
          ) : typed ? (
            <button type="button" className="xlx-cp-send" aria-label="Send" title="Send" disabled={!canSend} onClick={onSend}>
              <Fl n="arrow_up_20_regular" s={18} />
            </button>
          ) : (
            <button type="button" className="xlx-cp-ib" aria-label="Dictate" title="Dictate">
              <Fl n="mic_20_regular" s={20} />
            </button>
          )}
        </span>
      </div>
    </>
  );
}

function Reply({
  m,
  rated,
  onRate,
  onPickSentence,
  onAction,
}: {
  m: XlCopilotMessage;
  rated?: "up" | "down";
  onRate: (v: "up" | "down") => void;
  onPickSentence?: (messageId: string, index: number) => void;
  onAction?: (messageId: string, actionId: string) => void;
}) {
  let n = 0;
  const blocks: ReactNode[] = [];
  if (m.text) blocks.push(<Md key="t" text={m.text} />);
  (m.blocks ?? []).forEach((b, i) => {
    if (b.kind === "text") blocks.push(<Md key={i} text={b.text} />);
    else if (b.kind === "sentences") {
      const from = n;
      n += b.sentences.length;
      blocks.push(
        <p key={i}>
          {b.sentences.map((s, j) => (
            <span key={j}>
              {j > 0 && " "}
              <span
                className="xlx-cp-sent"
                role="button"
                tabIndex={0}
                data-i={from + j}
                onClick={() => onPickSentence?.(m.id, from + j)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onPickSentence?.(m.id, from + j);
                  }
                }}
              >
                {s}
              </span>
            </span>
          ))}
        </p>,
      );
    } else if (b.kind === "table")
      blocks.push(
        <div key={i} className="xlx-cp-tablewrap">
          <table className="xlx-cp-table">
            <thead>
              <tr>
                {b.head.map((h, j) => (
                  <th key={j}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {b.rows.map((r, j) => (
                <tr key={j}>
                  {r.map((c, k) => (
                    <td key={k}>{c}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
    else if (b.kind === "actions")
      blocks.push(
        <div key={i} className="xlx-cp-actions">
          {b.actions.map((a) => (
            <button key={a.id} type="button" className="xlx-cp-action" onClick={() => onAction?.(m.id, a.id)}>
              <Fl n={a.icon === "column" ? "table_insert_column_20_regular" : a.icon === "sheet" ? "table_add_20_regular" : "add_20_regular"} s={16} />
              {a.label}
            </button>
          ))}
        </div>,
      );
  });
  return (
    <div className="xlx-cp-reply">
      {m.title && (
        <div className="xlx-cp-step">
          {m.title}
          <Fl n="chevron_right_12_regular" s={12} />
        </div>
      )}
      {m.pending && !blocks.length ? (
        <div className="xlx-cp-thinking" aria-label="Copilot is working">
          Thinking
        </div>
      ) : (
        <div className="xlx-cp-md">{blocks}</div>
      )}
      {!m.pending && blocks.length > 0 && (
        <div className="xlx-cp-acts">
          <button type="button" className="xlx-cp-ib sm" aria-label="Copy" title="Copy">
            <Fl n="copy_20_regular" s={16} />
          </button>
          <button type="button" className="xlx-cp-ib sm" aria-label="Like" title="Like" data-on={rated === "up" || undefined} onClick={() => onRate("up")}>
            <Fl n="thumb_like_20_regular" s={16} />
          </button>
          <button type="button" className="xlx-cp-ib sm" aria-label="Dislike" title="Dislike" data-on={rated === "down" || undefined} onClick={() => onRate("down")}>
            <Fl n="thumb_dislike_20_regular" s={16} />
          </button>
        </div>
      )}
    </div>
  );
}
