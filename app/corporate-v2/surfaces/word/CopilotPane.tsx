"use client";

/* The Copilot pane in Word for Windows (Microsoft 365 Copilot, 2025-2026),
 * docked on the right. Drawn from Microsoft's captures: the Learn module's
 * Word demo (pane header, "Let's connect the dots", the composer with + and
 * the tools button, the mic and voice buttons, prompt cards, "See more",
 * the licence line, a reply with headings and bullets, the stop button and
 * "AI-generated content may be incorrect" under the composer) and the
 * support article "Welcome to Copilot in Word" (the 2026 header without the
 * Work/Web switch, the "Allow editing / Chat only" mode chip and its menu,
 * the ... menu). Citation chips and the reply's action row follow
 * Microsoft 365 Copilot's; their exact look in Word is not captured. */

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Md } from "@/app/corporate-v2/tools/shared";
import { CopilotMark, WaveGlyph, WordMark, Wx } from "./icons";
import type { WordCopilotMessage, WordCopilotProps, WordRef } from "./types";

const MODES = {
  edit: { label: "Allow editing", sub: "Copilot can edit your document directly.", icon: "edit_20_regular", ph: "Describe what you'd like to edit" },
  chat: { label: "Chat only", sub: "Copilot will respond in chat only.", icon: "comment_20_regular", ph: "Message Copilot" },
} as const;

function useOutside(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) close();
    };
    const key = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("pointerdown", down, true);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", down, true);
      document.removeEventListener("keydown", key);
    };
  }, [open, close]);
  return ref;
}

export function CopilotPane({ c, fileName, onClose, onCite }: { c: WordCopilotProps; fileName: string; onClose: () => void; onCite: (r: WordRef, messageId: string) => void }) {
  const [ownMode, setOwnMode] = useState<"edit" | "chat">("edit");
  const mode = c.mode ?? ownMode;
  const setMode = (m: "edit" | "chat") => {
    if (c.mode === undefined) setOwnMode(m);
    c.onModeChange?.(m);
  };
  const [modeMenu, setModeMenu] = useState(false);
  const [more, setMore] = useState(false);
  const [allSugs, setAllSugs] = useState(false);
  const modeRef = useOutside(modeMenu, () => setModeMenu(false));
  const moreRef = useOutside(more, () => setMore(false));
  const log = useRef<HTMLDivElement>(null);
  const ta = useRef<HTMLTextAreaElement>(null);

  const empty = c.messages.length === 0;
  const pending = c.messages.some((m) => m.pending);
  const canSend = c.canSend ?? c.draft.trim().length > 0;
  const send = () => {
    if (canSend && !pending) c.onSend();
  };

  const last = c.messages[c.messages.length - 1];
  useEffect(() => {
    const el = log.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [c.messages.length, last?.text.length, last?.pending]);

  useLayoutEffect(() => {
    const el = ta.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(140, el.scrollHeight)}px`;
    el.style.overflowY = el.scrollHeight > 140 ? "auto" : "hidden";
  }, [c.draft]);

  const composer = (
    <div className="wdx-cp-compose-wrap">
      <div className="wdx-cp-modewrap" ref={modeRef}>
        <button type="button" className="wdx-cp-mode" aria-haspopup="menu" aria-expanded={modeMenu} onClick={() => setModeMenu(!modeMenu)}>
          {MODES[mode].label}
          <Wx n="chevron_down_12_regular" s={10} />
        </button>
        {modeMenu && (
          <div className="wdx-cp-menu wdx-cp-modemenu" role="menu">
            {(Object.keys(MODES) as ("edit" | "chat")[]).map((k) => (
              <button
                key={k}
                type="button"
                role="menuitemradio"
                aria-checked={mode === k}
                className="wdx-cp-mi wdx-cp-mi2"
                onClick={() => {
                  setMode(k);
                  setModeMenu(false);
                }}
              >
                <Wx n={MODES[k].icon} s={20} />
                <span className="wdx-cp-mi-t">
                  <b>{MODES[k].label}</b>
                  <small>{MODES[k].sub}</small>
                </span>
                <span className="wdx-cp-mi-check">{mode === k && <Wx n="checkmark_20_regular" s={18} />}</span>
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="wdx-cp-compose" onClick={() => ta.current?.focus()}>
        <textarea
          ref={ta}
          rows={1}
          value={c.draft}
          placeholder={MODES[mode].ph}
          aria-label="Message Copilot"
          onChange={(e) => c.onDraftChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              send();
            }
          }}
        />
        <div className="wdx-cp-tools">
          <button type="button" className="wdx-cp-ib" aria-label="Add content" title="Add content">
            <Wx n="add_20_regular" s={20} />
          </button>
          <button type="button" className="wdx-cp-ib" aria-label="Tools" title="Tools">
            <Wx n="options_20_regular" s={20} />
          </button>
          <span className="wdx-cp-grow" />
          {pending ? (
            <button type="button" className="wdx-cp-go" aria-label="Stop generating" title="Stop generating">
              <i className="wdx-cp-stop" />
            </button>
          ) : c.draft.trim() ? (
            <button type="button" className="wdx-cp-go" aria-label="Send" title="Send" disabled={!canSend} onClick={send}>
              <Wx n="arrow_up_20_filled" s={18} />
            </button>
          ) : (
            <>
              <button type="button" className="wdx-cp-ib" aria-label="Dictate" title="Dictate">
                <Wx n="mic_20_regular" s={20} />
              </button>
              <button type="button" className="wdx-cp-ib" aria-label="Voice" title="Voice">
                <WaveGlyph s={20} />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );

  const sugs = c.suggestions ?? [];
  const shown = allSugs ? sugs : sugs.slice(0, 3);

  return (
    <aside className="wdx-cp" aria-label="Copilot">
      <header className="wdx-cp-head">
        <button type="button" className="wdx-cp-ib" aria-label="Chats" title="Chats">
          <Wx n="navigation_20_regular" s={20} />
        </button>
        <span className="wdx-cp-shield" title="Enterprise data protection applies to this chat">
          <Wx n="shield_checkmark_20_regular" s={20} />
        </span>
        <span className="wdx-cp-grow" />
        <button type="button" className="wdx-cp-new" aria-label="New chat" title="New chat" onClick={c.onNewChat}>
          <Wx n="compose_20_regular" s={18} />
        </button>
        <div className="wdx-cp-morewrap" ref={moreRef}>
          <button type="button" className="wdx-cp-ib" aria-label="More options" aria-expanded={more} onClick={() => setMore(!more)}>
            <Wx n="more_horizontal_20_regular" s={20} />
          </button>
          {more && (
            <div className="wdx-cp-menu wdx-cp-moremenu" role="menu">
              <div className="wdx-cp-mh">Model</div>
              <button type="button" role="menuitem" className="wdx-cp-mi">
                <span className="wdx-cp-mi-lead">
                  <Wx n="checkmark_20_regular" s={16} />
                </span>
                <span className="wdx-cp-mi-l">Auto</span>
                <Wx n="chevron_right_12_regular" s={12} className="wdx-cp-mi-sub" />
              </button>
              <button type="button" role="menuitem" className="wdx-cp-mi">
                <span className="wdx-cp-mi-lead" />
                <span className="wdx-cp-mi-l">Claude</span>
                <Wx n="chevron_right_12_regular" s={12} className="wdx-cp-mi-sub" />
              </button>
              <i className="wdx-cp-sep" />
              {[
                ["open_20_regular", "Open in M365 Copilot app"],
                ["clock_20_regular", "Scheduled prompts"],
                ["person_feedback_20_regular", "Send feedback"],
                ["settings_20_regular", "Settings"],
                ["question_circle_20_regular", "Quick Help"],
              ].map(([ic, l]) => (
                <button key={l} type="button" role="menuitem" className="wdx-cp-mi" onClick={() => setMore(false)}>
                  <span className="wdx-cp-mi-lead">
                    <Wx n={ic} s={18} />
                  </span>
                  <span className="wdx-cp-mi-l">{l}</span>
                  {l === "Quick Help" && <Wx n="chevron_right_12_regular" s={12} className="wdx-cp-mi-sub" />}
                </button>
              ))}
              <i className="wdx-cp-sep" />
              <button type="button" role="menuitem" className="wdx-cp-mi" onClick={() => setMore(false)}>
                <span className="wdx-cp-mi-lead">
                  <Wx n="comment_20_regular" s={18} />
                </span>
                <span className="wdx-cp-mi-l">New temporary chat</span>
              </button>
            </div>
          )}
        </div>
        <button type="button" className="wdx-cp-ib" aria-label="Close Copilot" title="Close" onClick={onClose}>
          <Wx n="dismiss_20_regular" s={20} />
        </button>
      </header>

      {empty ? (
        <div className="wdx-cp-empty">
          <h2 className="wdx-cp-hello">{c.greeting ?? "Let's connect the dots"}</h2>
          {composer}
          {sugs.length > 0 && (
            <div className="wdx-cp-sugs">
              {shown.map((s, i) => (
                <button key={s} type="button" className="wdx-cp-sug" onClick={() => c.onSuggestion?.(s, i)}>
                  {s}
                </button>
              ))}
              {sugs.length > 3 && (
                <button type="button" className="wdx-cp-seemore" aria-expanded={allSugs} onClick={() => setAllSugs(!allSugs)}>
                  {allSugs ? "See less" : "See more"}
                  <Wx n={allSugs ? "chevron_up_12_regular" : "chevron_down_12_regular"} s={10} />
                </button>
              )}
            </div>
          )}
          <span className="wdx-cp-grow" />
          {c.plan && (
            <div className="wdx-cp-plan">
              {c.plan}
              <Wx n="info_16_regular" s={14} />
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="wdx-cp-log" ref={log}>
            {c.messages.map((m) => (m.role === "user" ? <div key={m.id} className="wdx-cp-u">{m.text}</div> : <Reply key={m.id} m={m} c={c} fileName={fileName} onCite={onCite} />))}
          </div>
          <div className="wdx-cp-dock">
            {composer}
            <div className="wdx-cp-disc">AI-generated content may be incorrect</div>
          </div>
        </>
      )}
    </aside>
  );
}

function Reply({ m, c, fileName, onCite }: { m: WordCopilotMessage; c: WordCopilotProps; fileName: string; onCite: (r: WordRef, messageId: string) => void }) {
  const [copied, setCopied] = useState(false);
  const [rated, setRated] = useState<"up" | "down" | null>(null);
  const [refsOpen, setRefsOpen] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(t);
  }, [copied]);

  const byN = new Map((m.refs ?? []).map((r) => [r.n, r]));
  const chip = (ns: number[], key: string) => (
    <span key={key} className="wdx-cp-cites">
      {ns.map((n) => {
        const r = byN.get(n);
        return (
          <button key={n} type="button" className="wdx-cp-cite" title={fileName} disabled={!r} onClick={() => r && onCite(r, m.id)}>
            {n}
          </button>
        );
      })}
    </span>
  );
  const refs = m.refs ?? [];

  if (m.pending && !m.text) {
    return (
      <div className="wdx-cp-a">
        <span className="wdx-cp-think" aria-label="Copilot is working on it">
          <i />
          <i />
          <i />
        </span>
      </div>
    );
  }
  return (
    <div className="wdx-cp-a">
      <div className="wdx-cp-md">
        <Md text={m.text} cite={refs.length ? chip : undefined} />
      </div>
      {!m.pending && (
        <>
          {refs.length > 0 && (
            <div className="wdx-cp-refs">
              <button type="button" className="wdx-cp-refs-t" aria-expanded={refsOpen} onClick={() => setRefsOpen(!refsOpen)}>
                {refs.length === 1 ? "1 reference" : `${refs.length} references`}
                <Wx n={refsOpen ? "chevron_up_12_regular" : "chevron_down_12_regular"} s={10} />
              </button>
              {refsOpen && (
                <div className="wdx-cp-reflist">
                  {refs.map((r) => (
                    <button key={r.n} type="button" className="wdx-cp-ref" onClick={() => onCite(r, m.id)}>
                      <span className="wdx-cp-ref-n">{r.n}</span>
                      <WordMark s={16} />
                      <span className="wdx-cp-ref-name">{fileName}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
          {m.offerKeep && !m.kept && (
            <div className="wdx-cp-keep">
              <button type="button" className="wdx-cp-btn" data-primary="true" onClick={() => c.onKeep?.(m.id)}>
                Keep it
              </button>
              <button type="button" className="wdx-cp-btn" onClick={() => c.onDiscard?.(m.id)}>
                <Wx n="delete_20_regular" s={16} />
                Discard
              </button>
            </div>
          )}
          <div className="wdx-cp-acts">
            <button
              type="button"
              className="wdx-cp-ib sm"
              aria-label="Copy"
              title={copied ? "Copied" : "Copy"}
              onClick={() => {
                try {
                  void navigator.clipboard?.writeText(m.text);
                } catch {
                  /* clipboard blocked: the button still answers */
                }
                setCopied(true);
                c.onCopy?.(m.id, m.text);
              }}
            >
              <Wx n={copied ? "checkmark_20_regular" : "copy_20_regular"} s={16} />
            </button>
            <button type="button" className="wdx-cp-ib sm" data-on={rated === "up" || undefined} aria-label="Like" title="Like" onClick={() => setRated("up")}>
              <Wx n="thumb_like_20_regular" s={16} />
            </button>
            <button type="button" className="wdx-cp-ib sm" data-on={rated === "down" || undefined} aria-label="Dislike" title="Dislike" onClick={() => setRated("down")}>
              <Wx n="thumb_dislike_20_regular" s={16} />
            </button>
          </div>
        </>
      )}
    </div>
  );
}

/** The Copilot button in the bottom corner of the document (2026). */
export function CopilotActionButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="wdx-dab" aria-label="Copilot" title="Copilot" onClick={onClick}>
      <CopilotMark s={26} />
    </button>
  );
}
