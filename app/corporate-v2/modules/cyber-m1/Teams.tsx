"use client";

/* The new Microsoft Teams on Chat, drawn with the approved inbox Teams'
 * own stylesheet and markup (app/corporate-v2/inbox/Teams.tsx and
 * teams.css, not edited) so the two cannot look different. The inbox's
 * Teams reads Module 2's messages itself; this one takes its chats as
 * props. It has no Report path: in this practice the call is made in the
 * coach. Hovering or clicking a name opens the profile card with the
 * address and the organisation, as the inbox's does. */

import "@/app/corporate-v2/inbox/teams.css";
import { useEffect, useRef, useState } from "react";
import { WinCaps } from "@/app/corporate-v2/inbox/Desktop";
import { AppIcon, Emoji, Fl } from "@/app/corporate-v2/inbox/icons";
import { avatarColour } from "@/app/corporate-v2/inbox/Outlook";
import { initials } from "@/app/corporate-v2/inbox/data";

export type ChatPerson = {
  name: string;
  address: string;
  /** Shown on the profile card under the name. */
  dept?: string;
};

export type Chat = {
  id: string;
  who: ChatPerson;
  /** "09:20". */
  time: string;
  /** One bubble each, oldest first. */
  lines: string[];
  unread: boolean;
};

function Av({ p, s, presence = true }: { p: { name: string; address: string }; s: number; presence?: boolean }) {
  return (
    <span className="ibt-av" style={{ width: s, height: s, background: avatarColour(p.address), fontSize: Math.round(s * 0.38) }} aria-hidden="true">
      {initials(p.name)}
      {presence && <i className="ibt-presence" />}
    </span>
  );
}

/** Teams' avatar on its own, for the Windows toast Teams sends. */
export function TeamsAv({ name, seed, s }: { name: string; seed: string; s: number }) {
  return <Av p={{ name, address: seed }} s={s} presence={false} />;
}

export function TeamsChat({
  me,
  firmName,
  chats,
  openId,
  onOpen,
}: {
  me: string;
  firmName: string;
  /** Newest first. */
  chats: Chat[];
  openId: string | null;
  onOpen: (id: string) => void;
}) {
  const open = chats.find((c) => c.id === openId) ?? null;
  return (
    <div className="ibt">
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
              {initials(me)}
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
            <button type="button" key={c.id} className="ibt-row" data-unread={c.unread} data-active={open?.id === c.id} onClick={() => onOpen(c.id)}>
              <Av p={c.who} s={32} />
              <span className="ibt-row-main">
                <span className="ibt-row-l1">
                  <span className="ibt-row-name">{c.who.name}</span>
                  <span className="ibt-row-time">{c.time}</span>
                </span>
                <span className="ibt-row-prev">{c.lines[c.lines.length - 1]}</span>
              </span>
            </button>
          ))}
        </section>
        <section className="ibt-conv" aria-label="Conversation">
          {open ? (
            <Conversation key={open.id} c={open} firmName={firmName} />
          ) : (
            <div className="ibt-conv-empty">
              <AppIcon app="teams" s={64} />
              <span>Select a chat to start messaging</span>
            </div>
          )}
        </section>
      </div>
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

function ProfileCard({ p, firmName, onEnter, onLeave }: { p: ChatPerson; firmName: string; onEnter: () => void; onLeave: () => void }) {
  return (
    <div className="ibt-pcard" role="dialog" aria-label={`Profile card for ${p.name}`} onPointerEnter={onEnter} onPointerLeave={onLeave}>
      <div className="ibt-pcard-top">
        <Av p={p} s={56} />
        <div className="ibt-pcard-who">
          <b>{p.name}</b>
          <span>{p.dept ?? firmName}</span>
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
            <span>{firmName}</span>
          </span>
        </div>
      </div>
    </div>
  );
}

function Conversation({ c, firmName }: { c: Chat; firmName: string }) {
  const [card, setCard] = useState<null | "head" | "msg">(null);
  const hoverT = useRef<ReturnType<typeof setTimeout> | null>(null);
  const leaveT = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!card) return;
    const away = (e: PointerEvent) => {
      if (!(e.target as HTMLElement).closest?.(".ibt-pcard, .ibt-name")) setCard(null);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setCard(null);
    document.addEventListener("pointerdown", away, true);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away, true);
      document.removeEventListener("keydown", esc);
    };
  }, [card]);

  const enter = (where: "head" | "msg") => () => {
    if (leaveT.current) clearTimeout(leaveT.current);
    hoverT.current = setTimeout(() => setCard(where), 450);
  };
  const leave = () => {
    if (hoverT.current) clearTimeout(hoverT.current);
    leaveT.current = setTimeout(() => setCard(null), 400);
  };
  const keep = () => leaveT.current && clearTimeout(leaveT.current);

  return (
    <>
      <header className="ibt-conv-head">
        <Av p={c.who} s={32} />
        <span className="ibt-name-wrap">
          <button type="button" className="ibt-name ibt-name-head" onPointerEnter={enter("head")} onPointerLeave={leave} onClick={() => setCard("head")}>
            {c.who.name}
          </button>
          {card === "head" && <ProfileCard p={c.who} firmName={firmName} onEnter={keep} onLeave={leave} />}
        </span>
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
      <div className="ibt-thread">
        <div className="ibt-day">
          <span>Today</span>
        </div>
        <div className="ibt-msg">
          <Av p={c.who} s={32} />
          <div className="ibt-msg-col cm1-tm-col">
            <div className="ibt-msg-meta">
              <span className="ibt-name-wrap">
                <button type="button" className="ibt-name" onPointerEnter={enter("msg")} onPointerLeave={leave} onClick={() => setCard("msg")}>
                  {c.who.name}
                </button>
                {card === "msg" && <ProfileCard p={c.who} firmName={firmName} onEnter={keep} onLeave={leave} />}
              </span>
              <span className="ibt-msg-time">{c.time}</span>
            </div>
            {c.lines.map((line, i) => (
              <div className="ibt-bubble" key={i}>
                <p>{line}</p>
                {i === c.lines.length - 1 && (
                  <div className="ibt-react" aria-hidden="true">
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
                    <span title="More options">
                      <Fl n="more_horizontal_20_regular" s={18} />
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="ibt-compose">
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
    </>
  );
}
