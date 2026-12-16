"use client";

/* The new Microsoft Teams on Chat, as a props-driven surface. It draws the
 * approved inbox Teams' own markup and stylesheet (app/corporate-v2/inbox/
 * Teams.tsx and teams.css, not edited), so the two cannot look different:
 * the app rail with the unread count, the chat list with unread chats, the
 * conversation, and the compose box. On top of that it carries what the
 * rollout needs:
 *
 *  - Messages from the other person (one bubble per line) and from the
 *    learner (right-aligned on Teams' brand tint, with the Sent tick).
 *  - Links in a message: the true address in Teams' tooltip and the status
 *    line on hover; a click goes back to the caller and opens nothing.
 *  - A shared file card.
 *  - Someone outside the firm: the External tag in the list, the header and
 *    the message, and Teams' "Replying to external participants." banner.
 *  - The profile card on hover or click of the name.
 *  - A compose box the caller fills, with Teams' Send arrow (and Enter).
 *  - Report: More options (...) on a message, Report this message, then the
 *    "Report message as security risk" dialog, when the caller asks for it.
 *
 * Content and every decision come from the caller; no course wording. */

import "@/app/corporate-v2/inbox/teams.css";
import "./teams-x.css";
import { useEffect, useRef, useState } from "react";
import { WinCaps } from "@/app/corporate-v2/inbox/Desktop";
import { AppIcon, Emoji, Fl, WordFile } from "@/app/corporate-v2/inbox/icons";
import { avatarColour } from "@/app/corporate-v2/inbox/Outlook";
import { initials } from "@/app/corporate-v2/inbox/data";

export type TeamsPerson = {
  name: string;
  address: string;
  /** Outside the firm: the External tag and banner. */
  external?: boolean;
  /** Under the name on the profile card for a colleague (default: the firm). */
  dept?: string;
  /** The Organisation line on the profile card (default: the firm, or the
   * address's domain for someone external). */
  org?: string;
};

export type TeamsLink = { label: string; href: string };

export type TeamsMessage = {
  id: string;
  /** Sent by the learner. */
  mine?: boolean;
  /** "13:30". */
  time: string;
  /** One bubble per line from the other person; one bubble of paragraphs from the learner. */
  lines: string[];
  link?: TeamsLink;
  /** A file shared in the message: its name, and where it lives ("Sam's OneDrive"). */
  file?: { name: string; where: string };
};

export type TeamsChat = {
  id: string;
  who: TeamsPerson;
  /** Shown in the chat list; defaults to the last message's time. */
  time?: string;
  /** Oldest first. */
  messages: TeamsMessage[];
  unread?: boolean;
};

export type TeamsSurfaceProps = {
  me: { name: string };
  firmName: string;
  /** Newest first. */
  chats: TeamsChat[];
  openId: string | null;
  onOpen?: (id: string) => void;
  /** What is in the compose box of the open chat, one entry per line. */
  draft?: string[];
  /** The Send arrow (and Enter). Called only when there is text. */
  onSend?: () => void;
  /** Offers Report this message on the other person's messages; called
   * when the learner presses Report in Teams' dialog. */
  onReport?: (chatId: string, messageId: string) => void;
  /** Messages already reported (their Report item is greyed out). */
  reported?: Record<string, boolean>;
  /** A link in a message was clicked. Nothing opens. */
  onLink?: (chatId: string, href: string) => void;
};

function Av({ p, s, presence }: { p: { name: string; address: string }; s: number; presence?: boolean }) {
  return (
    <span className="ibt-av" style={{ width: s, height: s, background: avatarColour(p.address), fontSize: Math.round(s * 0.38) }} aria-hidden="true">
      {initials(p.name)}
      {presence && <i className="ibt-presence" />}
    </span>
  );
}

/** Teams' avatar on its own, for the Windows notification Teams sends. */
export function TeamsAvatar({ name, seed, s }: { name: string; seed: string; s: number }) {
  return <Av p={{ name, address: seed }} s={s} />;
}

const hostOf = (address: string) => address.split("@")[1] ?? address;

/** The chat list's preview line, as Teams writes it. */
export function previewOf(c: TeamsChat, draft?: string[]): string {
  const last = c.messages[c.messages.length - 1];
  if (last) {
    const text = [...last.lines, ...(last.link ? [last.link.label] : [])].join(" ") || last.file?.name || "";
    return last.mine ? `You: ${text}` : text;
  }
  if (draft?.some((l) => l.trim())) return `Draft: ${draft.join(" ")}`;
  return " ";
}

export function TeamsSurface({ me, firmName, chats, openId, onOpen, draft, onSend, onReport, reported = {}, onLink }: TeamsSurfaceProps) {
  const open = chats.find((c) => c.id === openId) ?? null;
  const [status, setStatus] = useState<string | null>(null);
  /* A window as narrow as a phone shows one pane at a time, as the Teams
   * phone app does: the open chat filling the width with a back arrow to
   * the chat list, or the list, where a row opens its chat. The CSS decides
   * by width (inbox/teams.css); this says which pane is in front. Back
   * holds for the chat it was pressed on, so a chat the caller opens next
   * comes to the front by itself. */
  const [backOn, setBackOn] = useState<string | null>(null);
  const show = open && backOn !== open.id ? "chat" : "list";
  return (
    <div className="ibt tmx" data-show={show}>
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
          <span className="ibt-tbi">
            <Fl n="more_horizontal_20_regular" s={18} />
          </span>
          <span className="ibt-me">
            <span className="ibt-me-org">{firmName}</span>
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
          <RailBtn icon="chat_24_filled" label="Chat" active badge={chats.filter((c) => c.unread).length} />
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
          {chats.map((c) => (
            <button
              type="button"
              key={c.id}
              className="ibt-row"
              data-unread={!!c.unread}
              data-active={open?.id === c.id}
              onClick={() => {
                setBackOn(null);
                onOpen?.(c.id);
              }}
            >
              <Av p={c.who} s={32} presence={!c.who.external} />
              <span className="ibt-row-main">
                <span className="ibt-row-l1">
                  <span className="ibt-row-name">
                    {c.who.name}
                    {c.who.external && <span className="ibt-row-ext"> (External)</span>}
                  </span>
                  <span className="ibt-row-time">{c.time ?? c.messages[c.messages.length - 1]?.time ?? ""}</span>
                </span>
                <span className="ibt-row-prev">{previewOf(c, open?.id === c.id ? draft : undefined)}</span>
              </span>
            </button>
          ))}
        </section>
        <section className="ibt-conv" aria-label="Conversation">
          {open ? (
            <Conversation
              key={open.id}
              c={open}
              onBack={() => setBackOn(open.id)}
              firmName={firmName}
              draft={draft ?? []}
              onSend={onSend}
              onReport={onReport ? (mid) => onReport(open.id, mid) : undefined}
              reported={reported}
              onLink={(href) => onLink?.(open.id, href)}
              onStatus={setStatus}
            />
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

function ProfileCard({ p, firmName, onEnter, onLeave }: { p: TeamsPerson; firmName: string; onEnter: () => void; onLeave: () => void }) {
  const org = p.org ?? (p.external ? hostOf(p.address) : firmName);
  return (
    <div className="ibt-pcard" role="dialog" aria-label={`Profile card for ${p.name}`} onPointerEnter={onEnter} onPointerLeave={onLeave}>
      <div className="ibt-pcard-top">
        <Av p={p} s={56} presence={!p.external} />
        <div className="ibt-pcard-who">
          <b>{p.name}</b>
          {p.external ? <span className="ibt-ext ibt-ext-sm">External</span> : <span>{p.dept ?? firmName}</span>}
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
            <span className="ibt-pcard-link">{p.address}</span>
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
  c,
  onBack,
  firmName,
  draft,
  onSend,
  onReport,
  reported,
  onLink,
  onStatus,
}: {
  c: TeamsChat;
  onBack: () => void;
  firmName: string;
  draft: string[];
  onSend?: () => void;
  onReport?: (messageId: string) => void;
  reported: Record<string, boolean>;
  onLink: (href: string) => void;
  onStatus: (s: string | null) => void;
}) {
  const who = c.who;
  const [card, setCard] = useState<null | string>(null);
  const [menu, setMenu] = useState<string | null>(null);
  const [dialog, setDialog] = useState<TeamsMessage | null>(null);
  const [tip, setTip] = useState<{ msg: string; href: string } | null>(null);
  const hoverT = useRef<ReturnType<typeof setTimeout> | null>(null);
  const leaveT = useRef<ReturnType<typeof setTimeout> | null>(null);
  const thread = useRef<HTMLDivElement>(null);
  useEffect(
    () => () => {
      if (hoverT.current) clearTimeout(hoverT.current);
      if (leaveT.current) clearTimeout(leaveT.current);
      onStatus(null);
    },
    [], // eslint-disable-line react-hooks/exhaustive-deps
  );

  /* A new message scrolls the thread to the bottom, as Teams does. */
  const count = c.messages.length;
  useEffect(() => {
    const el = thread.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [count]);

  useEffect(() => {
    if (!menu && !card) return;
    const away = (e: PointerEvent) => {
      const t = e.target as HTMLElement;
      if (menu && !t.closest?.("[data-ibt-menu]")) setMenu(null);
      if (card && !t.closest?.(".ibt-pcard, .ibt-name")) setCard(null);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenu(null);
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

  const enter = (where: string) => () => {
    if (leaveT.current) clearTimeout(leaveT.current);
    hoverT.current = setTimeout(() => setCard(where), 450);
  };
  const leave = () => {
    if (hoverT.current) clearTimeout(hoverT.current);
    leaveT.current = setTimeout(() => setCard(null), 400);
  };
  const keep = () => leaveT.current && clearTimeout(leaveT.current);
  const click = (where: string) => () => {
    if (hoverT.current) clearTimeout(hoverT.current);
    if (leaveT.current) clearTimeout(leaveT.current);
    setCard(where);
  };

  const name = (where: string, head?: boolean) => (
    <span className="ibt-name-wrap">
      <button type="button" className={head ? "ibt-name ibt-name-head" : "ibt-name"} onPointerEnter={enter(where)} onPointerLeave={leave} onClick={click(where)}>
        {who.name}
      </button>
      {card === where && <ProfileCard p={who} firmName={firmName} onEnter={keep} onLeave={leave} />}
    </span>
  );

  const has = draft.some((l) => l.trim());
  const reactBar = (m: TeamsMessage) => (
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
      <button type="button" title="More options" aria-label="More options" aria-haspopup="menu" aria-expanded={menu === m.id} data-open={menu === m.id} onClick={() => setMenu(menu === m.id ? null : m.id)}>
        <Fl n="more_horizontal_20_regular" s={18} />
      </button>
      {menu === m.id && (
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
            disabled={!onReport || !!reported[m.id]}
            onClick={() => {
              setMenu(null);
              setDialog(m);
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
  );

  const theirs = (m: TeamsMessage) => {
    const parts = m.lines.length ? m.lines : [""];
    return (
      <div className="ibt-msg" key={m.id} data-menu={menu === m.id}>
        <Av p={who} s={32} presence={!who.external} />
        <div className="ibt-msg-col tmx-col">
          <div className="ibt-msg-meta">
            {name(`msg-${m.id}`)}
            {who.external && <span className="ibt-ext-word">(External)</span>}
            <span className="ibt-msg-time">{m.time}</span>
          </div>
          {parts.map((line, i) => {
            const last = i === parts.length - 1;
            return (
              <div className="ibt-bubble" key={i}>
                {line && <p>{line}</p>}
                {last && m.link && (
                  <p>
                    <a
                      href={m.link.href}
                      className="ibt-link"
                      onPointerEnter={() => {
                        setTip({ msg: m.id, href: m.link!.href });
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
                      onAuxClick={(e) => e.preventDefault()}
                      onContextMenu={(e) => e.preventDefault()}
                      draggable={false}
                    >
                      {m.link.label}
                    </a>
                    {tip?.msg === m.id && (
                      <span className="ibt-tip" role="tooltip">
                        {tip.href}
                      </span>
                    )}
                  </p>
                )}
                {last && m.file && (
                  <div className="ibt-file">
                    <WordFile s={32} />
                    <span className="ibt-file-name">
                      <b>{m.file.name}</b>
                      <small>{m.file.where}</small>
                    </span>
                    <span className="ibt-ibtn">
                      <Fl n="more_horizontal_20_regular" s={16} />
                    </span>
                  </div>
                )}
                {last && reactBar(m)}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const mine = (m: TeamsMessage) => (
    <div key={m.id} className="tmx-mine">
      <span className="ibt-msg-time">{m.time}</span>
      <div className="tmx-bubble">
        {m.lines.map((l, i) => (
          <p key={i}>{l}</p>
        ))}
      </div>
      <span className="tmx-seen" aria-label="Sent" title="Sent">
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
          <circle cx="6" cy="6" r="5.25" fill="none" stroke="currentColor" />
          <path d="M3.6 6.1l1.7 1.7 3.2-3.4" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    </div>
  );

  return (
    <>
      <header className="ibt-conv-head">
        <button type="button" className="ibt-ibtn ibt-back" title="Back to Chat" aria-label="Back to Chat" onClick={onBack}>
          <Fl n="arrow_forward_20_regular" s={20} style={{ transform: "scaleX(-1)" }} />
        </button>
        <Av p={who} s={32} presence={!who.external} />
        {name("head", true)}
        {who.external && (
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
          <span className="ibt-pillbtn">
            <Fl n="video_20_regular" s={18} />
            <Fl n="chevron_down_12_regular" s={10} />
          </span>
          <span className="ibt-ibtn">
            <Fl n="call_20_regular" s={18} />
          </span>
          <span className="ibt-ibtn">
            <Fl n="more_horizontal_20_regular" s={18} />
          </span>
        </span>
      </header>
      <div className="ibt-thread" ref={thread}>
        {c.messages.length > 0 ? (
          <>
            <div className="ibt-day">
              <span>Today</span>
            </div>
            {c.messages.map((m) => (m.mine ? mine(m) : theirs(m)))}
          </>
        ) : (
          <div className="tmx-start">
            <Av p={who} s={64} />
            <b>{who.name}</b>
            <span>{who.address}</span>
          </div>
        )}
      </div>
      <div className="ibt-compose">
        {who.external && <div className="ibt-extbanner">Replying to external participants.</div>}
        <div className="ibt-box tmx-box" data-filled={has}>
          <div
            className="ibt-box-input tmx-input"
            role="textbox"
            aria-multiline="true"
            aria-label="Type a message"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && has && onSend) {
                e.preventDefault();
                onSend();
              }
            }}
          >
            {has ? draft.map((l, i) => <p key={i}>{l}</p>) : "Type a message"}
          </div>
          <span className="ibt-box-tools">
            <span aria-hidden="true">
              <Fl n="emoji_20_regular" s={18} />
            </span>
            <span aria-hidden="true">
              <Fl n="attach_20_regular" s={18} />
            </span>
            <span aria-hidden="true">
              <Fl n="add_circle_20_regular" s={18} />
            </span>
            <i />
            <button type="button" className="tmx-send" data-on={has && !!onSend} disabled={!has || !onSend} aria-label="Send" title="Send (Enter)" onClick={() => has && onSend?.()}>
              <Fl n="send_24_regular" s={18} />
            </button>
          </span>
        </div>
      </div>
      {dialog && (
        <div className="ibt-modal" onPointerDown={(e) => e.target === e.currentTarget && setDialog(null)}>
          <div className="ibt-dialog" role="dialog" aria-label="Report message as security risk">
            <div className="ibt-dialog-head">
              <h2>Report message as security risk</h2>
              <button type="button" className="ibt-ibtn" aria-label="Close" onClick={() => setDialog(null)}>
                <Fl n="dismiss_20_regular" s={16} />
              </button>
            </div>
            <p>Examples of security risks include spam, phishing, and malicious content.</p>
            <div className="ibt-quote">
              <small>{who.name}</small>
              <span>
                {dialog.lines.join(" ")}
                {dialog.link ? ` ${dialog.link.label}` : ""}
              </span>
            </div>
            <p>This message will be shared for review (the sender will not be notified). The review process is fully determined by your organisation.</p>
            <div className="ibt-dialog-foot">
              <button type="button" className="ibt-btn" onClick={() => setDialog(null)}>
                Cancel
              </button>
              <button
                type="button"
                className="ibt-btn"
                data-primary="true"
                onClick={() => {
                  const id = dialog.id;
                  setDialog(null);
                  onReport?.(id);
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
