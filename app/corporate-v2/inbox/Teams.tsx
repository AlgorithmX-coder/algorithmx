"use client";

/* The new Microsoft Teams, light theme, maximised, on Chat: the app rail,
 * the chat list with unread chats, and the conversation. An account from
 * outside the firm carries Teams' own External tag and the compose box
 * shows Teams' "Replying to external participants." banner. Reporting is
 * Teams' own path: More options (...) on the message, Report this message,
 * then the "Report message as security risk" dialog (Microsoft Defender
 * for Office 365 docs, "User reported message settings in Teams"). */

import "./teams.css";
import { useEffect, useRef, useState } from "react";
import { FIRM, LEARNER, byApp, hostOf, initials, type Learner, type Msg } from "./data";
import { WinCaps } from "./Desktop";
import { AppIcon, Emoji, Fl, WordFile } from "./icons";
import { avatarColour } from "./Outlook";

export type TeamsView = { open: number | null };

function Av({ m, s, presence }: { m: { from: string; address: string }; s: number; presence?: boolean }) {
  return (
    <span className="ibt-av" style={{ width: s, height: s, background: avatarColour(m.address), fontSize: Math.round(s * 0.38) }} aria-hidden="true">
      {initials(m.from)}
      {presence && <i className="ibt-presence" />}
    </span>
  );
}

export function Teams({
  view,
  setView,
  read,
  reported,
  onOpen,
  onReport,
  onLink,
  me = LEARNER,
}: {
  view: TeamsView;
  setView: (v: TeamsView) => void;
  read: Record<number, true>;
  reported: Record<number, unknown>;
  onOpen: (i: number) => void;
  onReport: (i: number) => void;
  onLink: (i: number, href: string) => void;
  /** The learner signed in (inbox/data.ts learnerOf). */
  me?: Learner;
}) {
  const chats = byApp("teams").sort((a, b) => b.time.localeCompare(a.time));
  const open = chats.find((m) => m.i === view.open) ?? null;
  const [status, setStatus] = useState<string | null>(null);
  /* A window as narrow as a phone shows one pane at a time (teams.css):
   * the open chat with a back arrow to the list, or the list. */
  return (
    <div className="ibt" data-show={open ? "chat" : "list"}>
      <div className="ibt-titlebar">
        <span className="ibt-tb-nav" aria-hidden="true">
          <Fl n="arrow_forward_20_regular" s={16} style={{ transform: "scaleX(-1)" }} />
          <Fl n="arrow_forward_20_regular" s={16} />
        </span>
        <span className="ibt-search" aria-hidden="true">
          <Fl n="search_20_regular" s={16} />
          Search
        </span>
        <span className="ibt-tb-right" aria-hidden="true">
          <span className="ibt-tbi" data-sim-label="More options">
            <Fl n="more_horizontal_20_regular" s={18} />
          </span>
          <span className="ibt-me" data-sim-label="Your profile">
            <span className="ibt-me-org">{FIRM.name}</span>
            <span className="ibt-av" style={{ width: 28, height: 28, background: "#5b5fc7", fontSize: 11 }}>
              {initials(me.name)}
              <i className="ibt-presence" />
            </span>
          </span>
        </span>
        <WinCaps />
      </div>
      <div className="ibt-body">
        <nav className="ibt-rail" aria-label="Apps">
          <RailBtn icon="alert_24_regular" label="Activity" />
          <RailBtn icon="chat_24_filled" label="Chat" active badge={chats.filter((m) => !read[m.i]).length} />
          <RailBtn icon="people_team_24_regular" label="Teams" />
          <RailBtn icon="calendar_24_regular" label="Calendar" />
          <RailBtn icon="call_24_regular" label="Calls" />
          <RailBtn icon="apps_24_regular" label="Apps" />
        </nav>
        <section className="ibt-list" aria-label="Chat list">
          <div className="ibt-list-head">
            <b>Chat</b>
            <span className="ibt-ibtn" title="Filter">
              <Fl n="filter_20_regular" s={18} />
            </span>
            <span className="ibt-ibtn" title="Meet now">
              <Fl n="video_20_regular" s={18} />
            </span>
            <span className="ibt-ibtn" title="New message">
              <Fl n="compose_20_regular" s={18} />
            </span>
          </div>
          <div className="ibt-list-sec">
            <Fl n="chevron_down_12_regular" s={10} />
            Recent
          </div>
          {chats.map((m) => (
            <button
              type="button"
              key={m.i}
              className="ibt-row"
              data-unread={!read[m.i]}
              data-active={open?.i === m.i}
              onClick={() => {
                setView({ open: m.i });
                onOpen(m.i);
              }}
            >
              <Av m={m} s={32} presence={!m.external} />
              <span className="ibt-row-main">
                <span className="ibt-row-l1">
                  <span className="ibt-row-name">
                    {m.from}
                    {m.external && <span className="ibt-row-ext"> (External)</span>}
                  </span>
                  <span className="ibt-row-time">{m.time}</span>
                </span>
                <span className="ibt-row-prev">{m.file ? `${m.text}` : m.text}</span>
              </span>
            </button>
          ))}
        </section>
        <section className="ibt-conv" aria-label="Conversation">
          {open ? (
            <Conversation key={open.i} m={open} onBack={() => setView({ open: null })} reported={!!reported[open.i]} onReport={() => onReport(open.i)} onLink={(href) => onLink(open.i, href)} onStatus={setStatus} />
          ) : (
            <div className="ibt-conv-empty">
              <AppIcon app="teams" s={64} />
              <span>Select a chat to start messaging</span>
            </div>
          )}
        </section>
      </div>
      {status && <div className="ibt-status">{status}</div>}
    </div>
  );
}

function RailBtn({ icon, label, active, badge }: { icon: string; label: string; active?: boolean; badge?: number }) {
  return (
    <span className="ibt-rail-btn" data-active={!!active} title={label}>
      <span className="ibt-rail-ico">
        <Fl n={icon} s={22} />
        {!!badge && <i className="ibt-rail-badge">{badge}</i>}
      </span>
      <span className="ibt-rail-label">{label}</span>
    </span>
  );
}

function ProfileCard({ m, onEnter, onLeave }: { m: Msg; onEnter: () => void; onLeave: () => void }) {
  const org = m.external ? hostOf(`https://${m.address.split("@")[1]}`) : FIRM.name;
  return (
    <div className="ibt-pcard" role="dialog" aria-label={`Profile card for ${m.from}`} onPointerEnter={onEnter} onPointerLeave={onLeave}>
      <div className="ibt-pcard-top">
        <Av m={m} s={56} presence={!m.external} />
        <div className="ibt-pcard-who">
          <b>{m.from}</b>
          {m.external ? <span className="ibt-ext ibt-ext-sm">External</span> : <span>{FIRM.name}</span>}
        </div>
      </div>
      <div className="ibt-pcard-acts">
        <span title="Chat">
          <Fl n="chat_20_regular" s={20} />
        </span>
        <span title="Email">
          <Fl n="mail_20_regular" s={20} />
        </span>
        <span title="Video call">
          <Fl n="video_20_regular" s={20} />
        </span>
        <span title="Audio call">
          <Fl n="call_20_regular" s={20} />
        </span>
      </div>
      <div className="ibt-pcard-sec">
        <b>Contact information</b>
        <div className="ibt-pcard-row">
          <Fl n="mail_20_regular" s={16} />
          <span>
            <small>Email</small>
            <span className="ibt-pcard-link">{m.address}</span>
          </span>
        </div>
        <div className="ibt-pcard-row">
          <Fl n="people_20_regular" s={16} />
          <span>
            <small>Organisation</small>
            <span>{org}</span>
          </span>
        </div>
      </div>
    </div>
  );
}

function Conversation({
  m,
  onBack,
  reported,
  onReport,
  onLink,
  onStatus,
}: {
  m: Msg;
  onBack: () => void;
  reported: boolean;
  onReport: () => void;
  onLink: (href: string) => void;
  onStatus: (s: string | null) => void;
}) {
  const [card, setCard] = useState<null | "head" | "msg">(null);
  const [menu, setMenu] = useState(false);
  const [dialog, setDialog] = useState(false);
  const [tip, setTip] = useState<string | null>(null);
  const hoverT = useRef<ReturnType<typeof setTimeout> | null>(null);
  const leaveT = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => onStatus(null), []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!menu && !card) return;
    const away = (e: PointerEvent) => {
      const t = e.target as HTMLElement;
      if (menu && !t.closest?.("[data-ibt-menu]")) setMenu(false);
      if (card && !t.closest?.(".ibt-pcard, .ibt-name")) setCard(null);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenu(false);
        setCard(null);
      }
    };
    document.addEventListener("pointerdown", away, true);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away, true);
      document.removeEventListener("keydown", esc);
    };
  }, [menu, card]);

  const enter = (where: "head" | "msg") => () => {
    if (leaveT.current) clearTimeout(leaveT.current);
    hoverT.current = setTimeout(() => setCard(where), 450);
  };
  const leave = () => {
    if (hoverT.current) clearTimeout(hoverT.current);
    leaveT.current = setTimeout(() => setCard(null), 400);
  };
  const keep = () => leaveT.current && clearTimeout(leaveT.current);
  /* A tap or click opens the card at once and keeps it: on a touch screen
   * the pointer leaves before the click, and that pending close must not
   * land after it. */
  const click = (where: "head" | "msg") => () => {
    if (hoverT.current) clearTimeout(hoverT.current);
    if (leaveT.current) clearTimeout(leaveT.current);
    setCard(where);
  };

  return (
    <>
      <header className="ibt-conv-head">
        <button type="button" className="ibt-ibtn ibt-back" title="Back to Chat" aria-label="Back to Chat" onClick={onBack}>
          <Fl n="arrow_forward_20_regular" s={20} style={{ transform: "scaleX(-1)" }} />
        </button>
        <Av m={m} s={32} presence={!m.external} />
        <span className="ibt-name-wrap">
          <button type="button" className="ibt-name ibt-name-head" onPointerEnter={enter("head")} onPointerLeave={leave} onClick={click("head")}>
            {m.from}
          </button>
          {card === "head" && <ProfileCard m={m} onEnter={keep} onLeave={leave} />}
        </span>
        {m.external && (
          <span className="ibt-ext">
            <Fl n="people_20_regular" s={14} />
            External
          </span>
        )}
        <span className="ibt-conv-tabs">
          <span className="ibt-conv-tab" data-active="true">
            Chat
          </span>
          <span className="ibt-conv-tab">Shared</span>
        </span>
        <span className="ibt-conv-acts" aria-hidden="true">
          <span className="ibt-pillbtn" data-sim-label="Video call">
            <Fl n="video_20_regular" s={18} />
            <Fl n="chevron_down_12_regular" s={10} />
          </span>
          <span className="ibt-ibtn" data-sim-label="Audio call">
            <Fl n="call_20_regular" s={18} />
          </span>
          <span className="ibt-ibtn" data-sim-label="More options">
            <Fl n="more_horizontal_20_regular" s={18} />
          </span>
        </span>
      </header>
      <div className="ibt-thread">
        <div className="ibt-day">
          <span>Today</span>
        </div>
        <div className="ibt-msg" data-menu={menu}>
          <Av m={m} s={32} presence={!m.external} />
          <div className="ibt-msg-col">
            <div className="ibt-msg-meta">
              <span className="ibt-name-wrap">
                <button type="button" className="ibt-name" onPointerEnter={enter("msg")} onPointerLeave={leave} onClick={click("msg")}>
                  {m.from}
                </button>
                {card === "msg" && <ProfileCard m={m} onEnter={keep} onLeave={leave} />}
              </span>
              {m.external && <span className="ibt-ext-word">(External)</span>}
              <span className="ibt-msg-time">{m.time}</span>
            </div>
            <div className="ibt-bubble">
              <p>{m.text}</p>
              {m.link && (
                <p>
                  <a
                    href={m.link.href}
                    className="ibt-link"
                    onPointerEnter={() => {
                      setTip(m.link!.href);
                      onStatus(m.link!.href);
                    }}
                    onPointerLeave={() => {
                      setTip(null);
                      onStatus(null);
                    }}
                    onClick={(e) => {
                      e.preventDefault();
                      onLink(m.link!.href);
                    }}
                    onContextMenu={(e) => e.preventDefault()}
                    draggable={false}
                  >
                    {m.link.label}
                  </a>
                  {tip && (
                    <span className="ibt-tip" role="tooltip">
                      {tip}
                    </span>
                  )}
                </p>
              )}
              {m.file && (
                <div className="ibt-file">
                  <WordFile s={32} />
                  <span className="ibt-file-name">
                    <b>{m.file}</b>
                    <small>{m.from.split(" ")[0]}&apos;s OneDrive</small>
                  </span>
                  <span className="ibt-ibtn" data-sim-label="File options">
                    <Fl n="more_horizontal_20_regular" s={16} />
                  </span>
                </div>
              )}
              <div className="ibt-react" data-ibt-menu="">
                <span title="Like">
                  <Emoji name="thumbs_up_flat_default" s={20} />
                </span>
                <span title="Heart">
                  <Emoji name="red_heart_flat" s={20} />
                </span>
                <span title="Laugh">
                  <Emoji name="grinning_squinting_face_flat" s={20} />
                </span>
                <span title="Surprised">
                  <Emoji name="face_with_open_mouth_flat" s={20} />
                </span>
                <span title="More reactions">
                  <Fl n="emoji_add_20_regular" s={18} />
                </span>
                <i />
                <span title="Reply">
                  <Fl n="text_quote_20_regular" s={18} />
                </span>
                <button type="button" title="More options" aria-label="More options" aria-haspopup="menu" aria-expanded={menu} data-open={menu} onClick={() => setMenu(!menu)}>
                  <Fl n="more_horizontal_20_regular" s={18} />
                </button>
                {menu && (
                  <div className="ibt-menu" role="menu">
                    <span className="ibt-mi">
                      <Fl n="arrow_forward_20_regular" s={18} />
                      Forward
                    </span>
                    <span className="ibt-mi">
                      <Fl n="link_20_regular" s={18} />
                      Copy link
                    </span>
                    <span className="ibt-mi">
                      <Fl n="pin_20_regular" s={18} />
                      Pin
                    </span>
                    <i className="ibt-mi-sep" />
                    <span className="ibt-mi">
                      <Fl n="mail_unread_20_regular" s={18} />
                      Mark as unread
                    </span>
                    <span className="ibt-mi">
                      <Fl n="mail_20_regular" s={18} />
                      Share to Outlook
                    </span>
                    <span className="ibt-mi">
                      <Fl n="translate_20_regular" s={18} />
                      Translation
                      <Fl n="chevron_right_12_regular" s={12} className="ibt-mi-chev" />
                    </span>
                    <i className="ibt-mi-sep" />
                    <button
                      type="button"
                      role="menuitem"
                      className="ibt-mi"
                      disabled={reported}
                      onClick={() => {
                        setMenu(false);
                        setDialog(true);
                      }}
                    >
                      <Fl n="shield_error_20_regular" s={18} />
                      Report this message
                    </button>
                    <span className="ibt-mi">
                      <Fl n="more_horizontal_20_regular" s={18} />
                      More actions
                      <Fl n="chevron_right_12_regular" s={12} className="ibt-mi-chev" />
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="ibt-compose">
        {m.external && <div className="ibt-extbanner">Replying to external participants.</div>}
        <div className="ibt-box">
          <span className="ibt-box-input">Type a message</span>
          <span className="ibt-box-tools" aria-hidden="true">
            <Fl n="emoji_20_regular" s={18} />
            <Fl n="attach_20_regular" s={18} />
            <Fl n="add_circle_20_regular" s={18} />
            <i />
            <Fl n="send_24_regular" s={18} />
          </span>
        </div>
      </div>
      {dialog && (
        <div className="ibt-modal" onPointerDown={(e) => e.target === e.currentTarget && setDialog(false)}>
          <div className="ibt-dialog" role="dialog" aria-label="Report message as security risk">
            <div className="ibt-dialog-head">
              <h2>Report message as security risk</h2>
              <button type="button" className="ibt-ibtn" aria-label="Close" onClick={() => setDialog(false)}>
                <Fl n="dismiss_20_regular" s={16} />
              </button>
            </div>
            <p>Examples of security risks include spam, phishing, and malicious content.</p>
            <div className="ibt-quote">
              <small>{m.from}</small>
              <span>
                {m.text}
                {m.link ? ` ${m.link.label}` : ""}
              </span>
            </div>
            <p>This message will be shared for review (the sender will not be notified). The review process is fully determined by your organization.</p>
            <div className="ibt-dialog-foot">
              <button type="button" className="ibt-btn" onClick={() => setDialog(false)}>
                Cancel
              </button>
              <button
                type="button"
                className="ibt-btn"
                data-primary="true"
                onClick={() => {
                  setDialog(false);
                  onReport();
                }}
              >
                Report
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
