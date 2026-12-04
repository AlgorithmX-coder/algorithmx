"use client";

/* "Draft with Copilot" at the top of a blank page. Drawn from Microsoft's
 * Learn illustration of Copilot in Word: the Copilot mark, "What do you
 * want Copilot to draft?", the info button, the round arrow that generates,
 * and the close button. After a draft is written the support article's
 * choices follow: Keep it, Regenerate, Discard, or refine it with a
 * follow-up prompt. */

import { useEffect, useRef } from "react";
import { CopilotMark, Wx } from "./icons";
import type { WordDraftBoxProps } from "./types";

export function DraftBox({ d }: { d: WordDraftBoxProps }) {
  const input = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = input.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(120, el.scrollHeight)}px`;
  }, [d.prompt]);
  const go = () => {
    if (d.prompt.trim() && !d.pending) d.onGenerate();
  };
  return (
    <div className="wdx-draft" role="dialog" aria-label="Draft with Copilot" data-done={d.done || undefined}>
      <div className="wdx-draft-bar">
        <span className="wdx-draft-mark">
          <CopilotMark s={22} />
        </span>
        <textarea
          ref={input}
          rows={1}
          value={d.prompt}
          placeholder={d.done ? "Ask Copilot to refine the draft" : "What do you want Copilot to draft?"}
          aria-label="Draft with Copilot"
          disabled={d.pending}
          onChange={(e) => d.onPromptChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              go();
            }
          }}
        />
        <span className="wdx-draft-ib" title="Copilot uses AI. Check for mistakes." aria-hidden="true">
          <Wx n="info_16_regular" s={20} />
        </span>
        {d.pending ? (
          <button type="button" className="wdx-draft-go" data-stop="true" aria-label="Stop generating" title="Stop generating">
            <i />
          </button>
        ) : (
          <button type="button" className="wdx-draft-go" aria-label="Generate" title="Generate" disabled={!d.prompt.trim()} onClick={go}>
            <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="10.4" fill="none" stroke="currentColor" strokeWidth="1.2" />
              <path d="M7.5 12h8.5M12.5 8.2 16.3 12l-3.8 3.8" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        )}
        <i className="wdx-draft-sep" />
        <button type="button" className="wdx-draft-ib" aria-label="Close" title="Close" onClick={d.onClose}>
          <Wx n="dismiss_20_regular" s={20} />
        </button>
      </div>
      {d.pending && (
        <div className="wdx-draft-status">
          <span className="wdx-cp-think" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          Generating
        </div>
      )}
      {d.done && !d.pending && (
        <div className="wdx-draft-acts">
          <button type="button" className="wdx-cp-btn" data-primary="true" onClick={d.onKeep}>
            Keep it
          </button>
          <button type="button" className="wdx-cp-btn" onClick={d.onRegenerate}>
            <Wx n="arrow_clockwise_20_regular" s={16} />
            Regenerate
          </button>
          <button type="button" className="wdx-cp-btn" onClick={d.onDiscard}>
            <Wx n="delete_20_regular" s={16} />
            Discard
          </button>
          <span className="wdx-draft-note">AI-generated content may be incorrect</span>
        </div>
      )}
    </div>
  );
}
