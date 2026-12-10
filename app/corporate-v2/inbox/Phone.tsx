"use client";

/* An iPhone on iOS 26, in Messages: the conversation list and a thread.
 * An unknown number shows as the number, with iOS's "Report Spam" link
 * under the message; pressing and holding a link brings up the link
 * menu with the full address; tapping the name at the top opens the
 * contact. Layout and wording from Apple's iPhone User Guide ("Report spam
 * and block senders", "Screen and filter texts"). */

import "./phone.css";
import { useEffect, useRef, useState } from "react";
import { byApp, initials, type Msg } from "./data";

export type PhoneView = { open: number | null };

function Avatar({ m, s }: { m: Msg; s: number }) {
  return (
    <span className="ibp-av" style={{ width: s, height: s, fontSize: Math.round(s * 0.4) }} aria-hidden="true">
      {m.saved ? (
        initials(m.from)
      ) : (
        <svg width={s * 0.62} height={s * 0.62} viewBox="0 0 24 24" fill="#fff">
          <circle cx="12" cy="8.2" r="4.6" />
          <path d="M3.2 21.5c.9-4.6 4.4-7.2 8.8-7.2s7.9 2.6 8.8 7.2z" />
        </svg>
      )}
    </span>
  );
}

const Chev = ({ s = 14, dir = "right" as "right" | "left" }) => (
  <svg width={s} height={s} viewBox="0 0 16 16" aria-hidden="true" style={{ transform: dir === "left" ? "scaleX(-1)" : undefined }}>
    <path d="M5.5 2.5L11 8l-5.5 5.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export function Phone({
  view,
  setView,
  read,
  deleted,
  onOpen,
  onReport,
  onLink,
}: {
  view: PhoneView;
  setView: (v: PhoneView) => void;
  read: Record<number, true>;
  deleted: Record<number, unknown>;
  onOpen: (i: number) => void;
  onReport: (i: number) => void;
  onLink: (i: number, href: string) => void;
}) {
  const threads = byApp("phone")
    .filter((m) => !deleted[m.i])
    .sort((a, b) => b.time.localeCompare(a.time));
  const open = view.open !== null && !deleted[view.open] ? threads.find((m) => m.i === view.open) ?? null : null;
  return (
    <div className="ibp" aria-label="iPhone">
      <div className="ibp-frame">
        <span className="ibp-btn ibp-btn-action" />
        <span className="ibp-btn ibp-btn-up" />
        <span className="ibp-btn ibp-btn-down" />
        <span className="ibp-btn ibp-btn-side" />
        <div className="ibp-screen">
          <div className="ibp-status" aria-hidden="true">
            <span className="ibp-clock">11:45</span>
            <span className="ibp-icons">
              <svg width="17" height="11" viewBox="0 0 17 11">
                <rect x="0" y="7" width="3" height="4" rx=".8" fill="currentColor" />
                <rect x="4.6" y="5" width="3" height="6" rx=".8" fill="currentColor" />
                <rect x="9.2" y="2.6" width="3" height="8.4" rx=".8" fill="currentColor" />
                <rect x="13.8" y="0" width="3" height="11" rx=".8" fill="currentColor" />
              </svg>
              <svg width="15" height="11" viewBox="0 0 15 11">
                <path d="M7.5 2.3c2.1 0 4 .8 5.5 2.1l1.1-1.2A9.6 9.6 0 0 0 7.5.6 9.6 9.6 0 0 0 .9 3.2L2 4.4a8 8 0 0 1 5.5-2.1z" fill="currentColor" />
                <path d="M7.5 5.6c1.2 0 2.3.4 3.2 1.2l1.1-1.2a6.4 6.4 0 0 0-8.6 0l1.1 1.2c.9-.8 2-1.2 3.2-1.2z" fill="currentColor" />
                <path d="M7.5 8.4c.5 0 .9.2 1.3.5L7.5 10.4 6.2 8.9c.4-.3.8-.5 1.3-.5z" fill="currentColor" />
              </svg>
              <svg width="25" height="12" viewBox="0 0 25 12">
                <rect x=".5" y=".5" width="21" height="11" rx="3.4" fill="none" stroke="currentColor" strokeOpacity=".4" />
                <rect x="2" y="2" width="15" height="8" rx="2" fill="currentColor" />
                <path d="M23 4v4a2 2 0 0 0 0-4z" fill="currentColor" fillOpacity=".45" />
              </svg>
            </span>
          </div>
          {open ? (
            <Thread key={open.i} m={open} onBack={() => setView({ open: null })} onReport={() => onReport(open.i)} onLink={(href) => onLink(open.i, href)} />
          ) : (
            <List
              threads={threads}
              read={read}
              onOpen={(i) => {
                setView({ open: i });
                onOpen(i);
              }}
            />
          )}
          <span className="ibp-island" />
          <span className="ibp-home" />
        </div>
      </div>
    </div>
  );
}

function List({ threads, read, onOpen }: { threads: Msg[]; read: Record<number, true>; onOpen: (i: number) => void }) {
  return (
    <div className="ibp-app">
      <div className="ibp-navrow">
        <span className="ibp-glass ibp-pill" data-sim-label="Edit">Edit</span>
        <span className="ibp-glass ibp-round" aria-hidden="true" data-sim-label="Filter">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
            <path d="M2.5 4.5h11M4.5 8h7M6.5 11.5h3" />
          </svg>
        </span>
      </div>
      <h1 className="ibp-title">Messages</h1>
      <div className="ibp-rows">
        {threads.map((m) => (
          <button type="button" key={m.i} className="ibp-row" data-unread={!read[m.i]} onClick={() => onOpen(m.i)}>
            <Avatar m={m} s={40} />
            <span className="ibp-row-main">
              <span className="ibp-row-l1">
                <b>{m.from}</b>
                <span className="ibp-row-time">
                  {m.time}
                  <Chev s={10} />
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
        <span className="ibp-glass ibp-searchbar" data-sim-label="Search">
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <circle cx="7" cy="7" r="4.8" />
            <path d="M10.6 10.6L14 14" />
          </svg>
          <span>Search</span>
          <svg width="12" height="14" viewBox="0 0 12 16" fill="currentColor" style={{ marginLeft: "auto" }}>
            <rect x="3.5" y="0.5" width="5" height="9.5" rx="2.5" />
            <path d="M1.2 7.5a4.8 4.8 0 0 0 9.6 0" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            <path d="M6 12.5V15" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
        </span>
        <span className="ibp-glass ibp-round ibp-newmsg" aria-hidden="true" data-sim-label="New message">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M8.5 2.5H4a1.5 1.5 0 0 0-1.5 1.5v8A1.5 1.5 0 0 0 4 13.5h8a1.5 1.5 0 0 0 1.5-1.5V7.5" />
            <path d="M12.2 1.8l2 2L8.6 9.4l-2.6.6.6-2.6z" />
          </svg>
        </span>
      </div>
    </div>
  );
}

function Thread({ m, onBack, onReport, onLink }: { m: Msg; onBack: () => void; onReport: () => void; onLink: (href: string) => void }) {
  const [menu, setMenu] = useState(false);
  const [contact, setContact] = useState(false);
  const [sheet, setSheet] = useState(false);
  const holdT = useRef<ReturnType<typeof setTimeout> | null>(null);
  const held = useRef(false);
  useEffect(() => () => {
    if (holdT.current) clearTimeout(holdT.current);
  }, []);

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
      onLink(m.link!.href);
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
          <Chev s={14} dir="left" />
        </button>
        <button type="button" className="ibp-who" onClick={() => setContact(true)}>
          <Avatar m={m} s={40} />
          <span className="ibp-glass ibp-whopill">
            {m.from}
            <Chev s={8} />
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
          <b>Text Message • SMS</b>
          <span>Today {m.time}</span>
        </div>
        <div className="ibp-bubble">
          {m.text}
          {m.link && (
            <>
              {" "}
              <a href={m.link.href} className="ibp-link" draggable={false} {...linkHandlers}>
                {m.link.label}
              </a>
            </>
          )}
        </div>
        {!m.saved && (
          <div className="ibp-unknown">
            The sender is not in your contact list.
            <button type="button" className="ibp-reportlink" onClick={() => setSheet(true)}>
              Report Spam
            </button>
          </div>
        )}
      </div>
      <div className="ibp-compose" aria-hidden="true">
        <span className="ibp-glass ibp-round ibp-plus" data-sim-label="Apps">
          <svg width="14" height="14" viewBox="0 0 14 14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <path d="M7 1.5v11M1.5 7h11" />
          </svg>
        </span>
        <span className="ibp-glass ibp-input" data-sim-label="Text message">
          Text Message • SMS
          <svg width="11" height="14" viewBox="0 0 12 16" fill="currentColor" style={{ marginLeft: "auto" }}>
            <rect x="3.5" y="0.5" width="5" height="9.5" rx="2.5" />
            <path d="M1.2 7.5a4.8 4.8 0 0 0 9.6 0" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            <path d="M6 12.5V15" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
        </span>
      </div>

      {menu && m.link && (
        <div className="ibp-peek" onClick={() => setMenu(false)}>
          <div className="ibp-peek-card" onClick={(e) => e.stopPropagation()}>
            <span className="ibp-peek-url">{m.link.href}</span>
          </div>
          <div className="ibp-peek-menu" role="menu" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenu(false);
                onLink(m.link!.href);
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
              <Chev s={14} dir="left" />
            </button>
          </div>
          <Avatar m={m} s={76} />
          <div className="ibp-contact-name">{m.saved ? m.from : m.address}</div>
          <div className="ibp-contact-acts" aria-hidden="true">
            {["message", "call", "video", "mail"].map((k) => (
              <span key={k} className="ibp-contact-act" data-sim-label={k[0].toUpperCase() + k.slice(1)}>
                <svg width="18" height="18" viewBox="0 0 20 20" fill="currentColor">
                  {k === "message" && <path d="M10 3c4.4 0 8 2.8 8 6.4s-3.6 6.4-8 6.4c-.8 0-1.6-.1-2.3-.3L4 17l.9-3.1C3.1 12.7 2 11.1 2 9.4 2 5.8 5.6 3 10 3z" />}
                  {k === "call" && <path d="M6 2.5l2 3.6-1.4 1.6a9 9 0 0 0 5.7 5.7l1.6-1.4 3.6 2-1 2.8c-7.2.4-13.2-5.6-12.8-12.8z" />}
                  {k === "video" && <path d="M2 6.5A2 2 0 0 1 4 4.5h7.5a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2zM14.5 8.5l3.5-2.3v7.6l-3.5-2.3z" />}
                  {k === "mail" && <path d="M2.5 5.5A1.5 1.5 0 0 1 4 4h12a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 16 16H4a1.5 1.5 0 0 1-1.5-1.5zm1.6.3L10 10.4l5.9-4.6z" />}
                </svg>
                <small>{k}</small>
              </span>
            ))}
          </div>
          <div className="ibp-contact-card">
            <small>mobile</small>
            <span className="ibp-contact-num">{m.address}</span>
          </div>
          {!m.saved && (
            <div className="ibp-contact-card ibp-contact-list">
              <span data-sim-label="Create New Contact">Create New Contact</span>
              <span data-sim-label="Add to Existing Contact">Add to Existing Contact</span>
            </div>
          )}
          <div className="ibp-contact-card ibp-contact-list">
            <span className="ibp-red" data-sim-label="Block Caller">Block Caller</span>
          </div>
        </div>
      )}
    </div>
  );
}
