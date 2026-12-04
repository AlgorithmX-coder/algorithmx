"use client";

/* Messages, the conversation list and a thread: the approved inbox phone
 * (app/corporate-v2/inbox/Phone.tsx) with its content passed in as props,
 * so any module can use it. Same markup and the same phone.css classes, so
 * it looks exactly like the approved one; only the data source changed. */

import { useEffect, useRef, useState } from "react";
import { Glyph } from "./icons";
import { monogram } from "./logic";

export type SmsThread = {
  id: string;
  /** Contact name, or the number for a sender who is not a contact. */
  from: string;
  number: string;
  saved: boolean;
  time: string;
  text: string;
  link?: { label: string; href: string };
  unread?: boolean;
  /** "Text Message • SMS" by default. */
  service?: string;
};

function Avatar({ t, s }: { t: SmsThread; s: number }) {
  return (
    <span className="ibp-av" style={{ width: s, height: s, fontSize: Math.round(s * 0.4) }} aria-hidden="true">
      {t.saved && monogram(t.from) ? (
        monogram(t.from)
      ) : (
        <svg width={s * 0.62} height={s * 0.62} viewBox="0 0 24 24" fill="#fff">
          <circle cx="12" cy="8.2" r="4.6" />
          <path d="M3.2 21.5c.9-4.6 4.4-7.2 8.8-7.2s7.9 2.6 8.8 7.2z" />
        </svg>
      )}
    </span>
  );
}

export function Messages({
  threads,
  open,
  onOpen,
  onBack,
  onReport,
  onLink,
  onCall,
}: {
  threads: SmsThread[];
  /** The open thread's id, or null for the list. */
  open: string | null;
  onOpen: (id: string) => void;
  onBack: () => void;
  /** "Delete and Report Spam" confirmed. */
  onReport?: (id: string) => void;
  /** A link tapped (never followed). */
  onLink?: (id: string, href: string) => void;
  /** The number tapped on the contact screen's call button. */
  onCall?: (number: string) => void;
}) {
  const t = open ? threads.find((x) => x.id === open) ?? null : null;
  return (
    <div className="iph-msgs">
      {t ? (
        <Thread key={t.id} t={t} onBack={onBack} onReport={() => onReport?.(t.id)} onLink={(href) => onLink?.(t.id, href)} onCall={onCall} />
      ) : (
        <List threads={threads} onOpen={onOpen} />
      )}
    </div>
  );
}

function List({ threads, onOpen }: { threads: SmsThread[]; onOpen: (id: string) => void }) {
  return (
    <div className="ibp-app">
      <div className="ibp-navrow">
        <span className="ibp-glass ibp-pill">Edit</span>
        <span className="ibp-glass ibp-round" aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
            <path d="M2.5 4.5h11M4.5 8h7M6.5 11.5h3" />
          </svg>
        </span>
      </div>
      <h1 className="ibp-title">Messages</h1>
      <div className="ibp-rows">
        {threads.map((m) => (
          <button type="button" key={m.id} className="ibp-row" data-unread={!!m.unread} onClick={() => onOpen(m.id)}>
            <Avatar t={m} s={40} />
            <span className="ibp-row-main">
              <span className="ibp-row-l1">
                <b>{m.from}</b>
                <span className="ibp-row-time">
                  {m.time}
                  <Glyph.chevronRight s={10} />
                </span>
              </span>
              <span className="ibp-row-prev">
                {m.text}
                {m.link ? ` ${m.link.label}` : ""}
              </span>
            </span>
          </button>
        ))}
      </div>
      <div className="ibp-bottom">
        <span className="ibp-glass ibp-searchbar">
          <Glyph.search s={14} />
          <span>Search</span>
          <Glyph.mic s={14} style={{ marginLeft: "auto" }} />
        </span>
        <span className="ibp-glass ibp-round ibp-newmsg" aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M8.5 2.5H4a1.5 1.5 0 0 0-1.5 1.5v8A1.5 1.5 0 0 0 4 13.5h8a1.5 1.5 0 0 0 1.5-1.5V7.5" />
            <path d="M12.2 1.8l2 2L8.6 9.4l-2.6.6.6-2.6z" />
          </svg>
        </span>
      </div>
    </div>
  );
}

function Thread({ t, onBack, onReport, onLink, onCall }: { t: SmsThread; onBack: () => void; onReport: () => void; onLink: (href: string) => void; onCall?: (n: string) => void }) {
  const [menu, setMenu] = useState(false);
  const [contact, setContact] = useState(false);
  const [sheet, setSheet] = useState(false);
  const holdT = useRef<ReturnType<typeof setTimeout> | null>(null);
  const held = useRef(false);
  useEffect(
    () => () => {
      if (holdT.current) clearTimeout(holdT.current);
    },
    [],
  );
  const service = t.service ?? "Text Message • SMS";

  const linkHandlers = {
    onPointerDown: (e: React.PointerEvent) => {
      if (e.button !== 0) return;
      held.current = false;
      holdT.current = setTimeout(() => {
        held.current = true;
        setMenu(true);
      }, 480);
    },
    onPointerUp: () => holdT.current && clearTimeout(holdT.current),
    onPointerLeave: () => holdT.current && clearTimeout(holdT.current),
    onClick: (e: React.MouseEvent) => {
      e.preventDefault();
      if (held.current) return;
      onLink(t.link!.href);
    },
    onContextMenu: (e: React.MouseEvent) => {
      e.preventDefault();
      setMenu(true);
    },
  };

  return (
    <div className="ibp-app ibp-thread">
      <div className="ibp-thead">
        <button type="button" className="ibp-glass ibp-round" aria-label="Back" onClick={onBack}>
          <Glyph.chevronLeft s={14} />
        </button>
        <button type="button" className="ibp-who" onClick={() => setContact(true)}>
          <Avatar t={t} s={40} />
          <span className="ibp-glass ibp-whopill">
            {t.from}
            <Glyph.chevronRight s={8} />
          </span>
        </button>
        <span className="ibp-glass ibp-round" aria-hidden="true">
          <svg width="18" height="14" viewBox="0 0 20 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
            <rect x="1" y="2" width="12" height="10" rx="2.5" />
            <path d="M13 6l5-3v8l-5-3" />
          </svg>
        </span>
      </div>
      <div className="ibp-msgs">
        <div className="ibp-stamp">
          <b>{service}</b>
          <span>Today {t.time}</span>
        </div>
        <div className="ibp-bubble">
          {t.text}
          {t.link && (
            <>
              {" "}
              <a href={t.link.href} className="ibp-link" draggable={false} {...linkHandlers}>
                {t.link.label}
              </a>
            </>
          )}
        </div>
        {!t.saved && (
          <div className="ibp-unknown">
            The sender is not in your contact list.
            <button type="button" className="ibp-reportlink" onClick={() => setSheet(true)}>
              Report Spam
            </button>
          </div>
        )}
      </div>
      <div className="ibp-compose" aria-hidden="true">
        <span className="ibp-glass ibp-round ibp-plus">
          <Glyph.plus s={14} />
        </span>
        <span className="ibp-glass ibp-input">
          {service}
          <Glyph.mic s={13} style={{ marginLeft: "auto" }} />
        </span>
      </div>

      {menu && t.link && (
        <div className="ibp-peek" onClick={() => setMenu(false)}>
          <div className="ibp-peek-card" onClick={(e) => e.stopPropagation()}>
            <span className="ibp-peek-url">{t.link.href}</span>
          </div>
          <div className="ibp-peek-menu" role="menu" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenu(false);
                onLink(t.link!.href);
              }}
            >
              Open Link
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3">
                <circle cx="8" cy="8" r="6.5" />
                <path d="M10.6 5.4L9 9 5.4 10.6 7 7z" fill="currentColor" />
              </svg>
            </button>
            <button type="button" role="menuitem" onClick={() => setMenu(false)}>
              Add to Reading List
              <svg width="18" height="12" viewBox="0 0 18 12" fill="none" stroke="currentColor" strokeWidth="1.3">
                <circle cx="4.5" cy="7" r="3.3" />
                <circle cx="13.5" cy="7" r="3.3" />
                <path d="M7.8 6.6c.8-.6 1.6-.6 2.4 0" />
              </svg>
            </button>
            <button type="button" role="menuitem" onClick={() => setMenu(false)}>
              Copy Link
              <svg width="15" height="16" viewBox="0 0 15 16" fill="none" stroke="currentColor" strokeWidth="1.3">
                <rect x="4.5" y="1" width="9.5" height="11" rx="2" />
                <path d="M3 4.2H2.6A1.6 1.6 0 0 0 1 5.8v7.6A1.6 1.6 0 0 0 2.6 15h6.8A1.6 1.6 0 0 0 11 13.4V13" />
              </svg>
            </button>
            <button type="button" role="menuitem" onClick={() => setMenu(false)}>
              Share…
              <svg width="14" height="17" viewBox="0 0 14 17" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M7 1v10M3.8 4.2L7 1l3.2 3.2" />
                <path d="M4.5 7H3a2 2 0 0 0-2 2v5a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2H9.5" />
              </svg>
            </button>
            <button type="button" role="menuitem" onClick={() => setMenu(false)}>
              Show Link Previews
              <svg width="16" height="14" viewBox="0 0 16 14" fill="none" stroke="currentColor" strokeWidth="1.3">
                <rect x="1" y="1" width="14" height="12" rx="2.5" />
                <path d="M1 5h14" />
              </svg>
            </button>
          </div>
        </div>
      )}

      {sheet && (
        <div className="ibp-dim" onClick={() => setSheet(false)}>
          <div className="ibp-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="ibp-sheet-group">
              <button
                type="button"
                className="ibp-sheet-red"
                onClick={() => {
                  setSheet(false);
                  onReport();
                }}
              >
                Delete and Report Spam
              </button>
            </div>
            <div className="ibp-sheet-group">
              <button type="button" className="ibp-sheet-cancel" onClick={() => setSheet(false)}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {contact && (
        <div className="ibp-contact">
          <div className="ibp-contact-top">
            <button type="button" className="ibp-glass ibp-round" aria-label="Back" onClick={() => setContact(false)}>
              <Glyph.chevronLeft s={14} />
            </button>
          </div>
          <Avatar t={t} s={76} />
          <div className="ibp-contact-name">{t.saved ? t.from : t.number}</div>
          <div className="ibp-contact-acts">
            {(["message", "call", "video", "mail"] as const).map((k) => (
              <button key={k} type="button" className="ibp-contact-act" onClick={() => k === "call" && onCall?.(t.number)}>
                <svg width="18" height="18" viewBox="0 0 20 20" fill="currentColor">
                  {k === "message" && <path d="M10 3c4.4 0 8 2.8 8 6.4s-3.6 6.4-8 6.4c-.8 0-1.6-.1-2.3-.3L4 17l.9-3.1C3.1 12.7 2 11.1 2 9.4 2 5.8 5.6 3 10 3z" />}
                  {k === "call" && <path d="M6 2.5l2 3.6-1.4 1.6a9 9 0 0 0 5.7 5.7l1.6-1.4 3.6 2-1 2.8c-7.2.4-13.2-5.6-12.8-12.8z" />}
                  {k === "video" && <path d="M2 6.5A2 2 0 0 1 4 4.5h7.5a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2zM14.5 8.5l3.5-2.3v7.6l-3.5-2.3z" />}
                  {k === "mail" && <path d="M2.5 5.5A1.5 1.5 0 0 1 4 4h12a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 16 16H4a1.5 1.5 0 0 1-1.5-1.5zm1.6.3L10 10.4l5.9-4.6z" />}
                </svg>
                <small>{k}</small>
              </button>
            ))}
          </div>
          <div className="ibp-contact-card">
            <small>mobile</small>
            <span className="ibp-contact-num">{t.number}</span>
          </div>
          {!t.saved && (
            <div className="ibp-contact-card ibp-contact-list">
              <span>Create New Contact</span>
              <span>Add to Existing Contact</span>
            </div>
          )}
          <div className="ibp-contact-card ibp-contact-list">
            <span className="ibp-red">Block Caller</span>
          </div>
        </div>
      )}
    </div>
  );
}
