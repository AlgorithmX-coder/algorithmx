"use client";

/* A WhatsApp chat on iOS, light mode. Layout, colours and wording from
 * WhatsApp's own App Store screenshots (Dec 2026): white header with back
 * chevron, picture, name and the video and voice call buttons; the beige
 * doodle wallpaper; the yellow end-to-end encryption notice; white received
 * bubbles with the time inside; the composer with plus, sticker, camera
 * and microphone. A sender who is not in your contacts shows as their
 * number in international format, with the name they gave themselves after
 * a tilde, and WhatsApp's safety tools (Block, Add; Report) per its help
 * centre ("How to block and report someone"). Once blocked, the chat says
 * so as WhatsApp does ("You blocked this contact. Tap to unblock.") and
 * Block becomes Unblock. */

import { useEffect, useRef, useState } from "react";
import { Glyph, NoContact } from "./icons";
import { waNumber } from "./logic";

export type WaMessage = { id: string; from: "them" | "me"; text: string; time: string };

export function WhatsAppChat({
  number,
  name,
  saved = false,
  messages,
  dateLabel = "Today",
  backCount,
  onBack,
  onBlock,
  onUnblock,
  blocked,
  onReport,
  onAdd,
  onCall,
}: {
  /** The sender's number as written in the course, "07700 900631". */
  number: string;
  /** Saved contacts: the contact name. Unknown senders: the name they set
   * on their own profile, shown after a tilde. */
  name?: string;
  saved?: boolean;
  messages: WaMessage[];
  dateLabel?: string;
  /** Unread chats waiting, shown next to the back chevron. */
  backCount?: number;
  onBack?: () => void;
  onBlock?: () => void;
  onUnblock?: () => void;
  /** Whether the sender is blocked, for a practice that keeps it while the
   * chat is closed. Left out, the chat keeps it itself. */
  blocked?: boolean;
  onReport?: () => void;
  onAdd?: () => void;
  onCall?: (number: string) => void;
}) {
  const [sheet, setSheet] = useState<null | "safety" | "block" | "report">(null);
  const [ownBlocked, setOwnBlocked] = useState(false);
  const isBlocked = blocked ?? ownBlocked;
  const block = () => {
    setOwnBlocked(true);
    onBlock?.();
  };
  const unblock = () => {
    setOwnBlocked(false);
    onUnblock?.();
  };
  /* the notice lands at the foot of the chat: bring it into view */
  const scroll = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = scroll.current;
    if (isBlocked && el) el.scrollTop = el.scrollHeight;
  }, [isBlocked]);
  const title = saved && name ? name : waNumber(number);
  return (
    <div className="iph-wa">
      <div className="iph-wa-head">
        <button type="button" className="iph-wa-back" aria-label="Back" onClick={() => onBack?.()}>
          <Glyph.chevronLeft s={15} />
          {backCount ? <span>{backCount}</span> : null}
        </button>
        <NoContact s={26} />
        <span className="iph-wa-who">
          <b>{title}</b>
          {!saved && <small>tap here for contact info</small>}
        </span>
        <span className="iph-wa-hic" aria-hidden="true">
          <Glyph.videoOutline s={19} />
        </span>
        <button type="button" className="iph-wa-hic" aria-label="Voice call" onClick={() => onCall?.(number)}>
          <Glyph.phoneOutline s={17} />
        </button>
      </div>

      <div className="iph-wa-body">
        <div className="iph-wa-scroll" ref={scroll}>
          <span className="iph-wa-chip">{dateLabel}</span>
          <div className="iph-wa-e2e">
            <Glyph.lock s={8} /> Messages and calls are end-to-end encrypted. No one outside of this chat, not even WhatsApp, can read or listen to them. <b>Learn more</b>
          </div>
          {!saved && (
            <div className="iph-wa-card">
              <NoContact s={40} />
              {name && <b>~{name}</b>}
              <span>{waNumber(number)}</span>
              <small>Not a contact &middot; No groups in common</small>
              <button type="button" className="iph-wa-safety" onClick={() => setSheet("safety")}>
                Safety tools
              </button>
            </div>
          )}
          {messages.map((m, i) => {
            const first = i === 0 || messages[i - 1].from !== m.from;
            return (
              <div key={m.id} className="iph-wa-msg" data-from={m.from} data-first={first}>
                <span className="iph-wa-text">{m.text}</span>
                <span className="iph-wa-time">
                  {m.time}
                  {m.from === "me" && (
                    <svg width="13" height="8" viewBox="0 0 16 10" aria-hidden="true">
                      <path d="M1 5.4l2.6 2.6L9.4 1.6M6.6 7.4l.6.6L13 1.6" fill="none" stroke="#53BDEB" strokeWidth="1.5" strokeLinecap="round" />
                    </svg>
                  )}
                </span>
              </div>
            );
          })}
          {isBlocked && (
            <button type="button" className="iph-wa-chip iph-wa-blocked" onClick={unblock}>
              You blocked this contact. Tap to unblock.
            </button>
          )}
        </div>
      </div>

      {!saved && (
        <div className="iph-wa-unknown">
          {isBlocked ? (
            <button type="button" onClick={unblock}>
              Unblock
            </button>
          ) : (
            <button type="button" className="iph-wa-red" onClick={() => setSheet("block")}>
              Block
            </button>
          )}
          <button type="button" onClick={() => onAdd?.()}>
            Add
          </button>
        </div>
      )}
      <div className="iph-wa-compose" aria-hidden="true">
        <Glyph.plus s={15} />
        <span className="iph-wa-input">
          <Glyph.sticker s={15} style={{ marginLeft: "auto", color: "#8e8e93" }} />
        </span>
        <Glyph.cameraOutline s={18} />
        <Glyph.mic s={17} />
      </div>

      {sheet && (
        <div className="iph-wa-dim" onClick={() => setSheet(null)}>
          <div className="iph-wa-sheet" onClick={(e) => e.stopPropagation()}>
            {sheet === "safety" && (
              <>
                <div className="iph-wa-sheet-group">
                  <span className="iph-wa-sheet-note">This sender is not in your contacts. Only reply if you know them.</span>
                  <button type="button" className="iph-wa-red" onClick={() => setSheet("report")}>
                    Report
                  </button>
                  <button type="button" className="iph-wa-red" onClick={() => setSheet("block")}>
                    Block
                  </button>
                </div>
              </>
            )}
            {sheet === "block" && (
              <div className="iph-wa-sheet-group">
                <span className="iph-wa-sheet-note">Block {waNumber(number)}? Blocked contacts will no longer be able to call you or send you messages.</span>
                <button
                  type="button"
                  className="iph-wa-red"
                  onClick={() => {
                    setSheet(null);
                    block();
                    onReport?.();
                  }}
                >
                  Report and block
                </button>
                <button
                  type="button"
                  className="iph-wa-red"
                  onClick={() => {
                    setSheet(null);
                    block();
                  }}
                >
                  Block
                </button>
              </div>
            )}
            {sheet === "report" && (
              <div className="iph-wa-sheet-group">
                <span className="iph-wa-sheet-note">Report {waNumber(number)} to WhatsApp? The last 5 messages from this contact will be forwarded to WhatsApp.</span>
                <button
                  type="button"
                  className="iph-wa-red"
                  onClick={() => {
                    setSheet(null);
                    block();
                    onReport?.();
                  }}
                >
                  Report and block
                </button>
                <button
                  type="button"
                  className="iph-wa-red"
                  onClick={() => {
                    setSheet(null);
                    onReport?.();
                  }}
                >
                  Report
                </button>
              </div>
            )}
            <div className="iph-wa-sheet-group">
              <button type="button" className="iph-wa-cancel" onClick={() => setSheet(null)}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
