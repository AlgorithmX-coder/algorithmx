"use client";

/* A one-to-one chat in the new Microsoft Teams, driven by props: the chat
 * list, the conversation with the learner's own sent messages, and a
 * compose box holding the message being written, with Teams' Send arrow.
 *
 * The approved Teams (app/corporate-v2/inbox/Teams.tsx) draws Module 2's
 * own messages and has no compose text or Send, and it may not be edited
 * here. So this draws the same window with the same classes and stylesheet
 * (inbox/teams.css), and adds only the sent-message bubble and the filled
 * compose box (reports.css, cm8-tm-). It carries no course wording. If a
 * shared Teams surface lands in app/corporate-v2/surfaces, this should
 * move onto it. */

import "@/app/corporate-v2/inbox/teams.css";
import { WinCaps } from "@/app/corporate-v2/inbox/Desktop";
import { Fl } from "@/app/corporate-v2/inbox/icons";
import { avatarColour } from "@/app/corporate-v2/inbox/Outlook";
import { initials } from "@/app/corporate-v2/inbox/data";

export type TeamsSent = { id: string; time: string; lines: string[] };

function Av({ name, seed, s, presence }: { name: string; seed: string; s: number; presence?: boolean }) {
  return (
    <span className="ibt-av" style={{ width: s, height: s, background: avatarColour(seed), fontSize: Math.round(s * 0.38) }} aria-hidden="true">
      {initials(name)}
      {presence && <i className="ibt-presence" />}
    </span>
  );
}

function RailBtn({ icon, label, active }: { icon: string; label: string; active?: boolean }) {
  return (
    <span className="ibt-rail-btn" data-active={!!active} title={label}>
      <span className="ibt-rail-ico">
        <Fl n={icon} s={22} />
      </span>
      <span className="ibt-rail-label">{label}</span>
    </span>
  );
}

export function TeamsChat({
  org,
  me,
  contact,
  sent,
  draft,
  onSend,
}: {
  /** The learner's organisation, shown beside their picture. */
  org: string;
  me: { name: string; address: string };
  /** The person the chat is with. */
  contact: { name: string; address: string };
  /** Messages the learner has sent, oldest first. */
  sent: TeamsSent[];
  /** What is in the compose box, one entry per line. */
  draft: string[];
  /** The Send arrow (and Ctrl+Enter). Called only when there is text. */
  onSend?: () => void;
}) {
  const has = draft.some((l) => l.trim());
  const last = sent[sent.length - 1];
  return (
    <div className="ibt cm8-tm">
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
            <span className="ibt-me-org">{org}</span>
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
          <RailBtn icon="chat_24_filled" label="Chat" active />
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
          <button type="button" className="ibt-row" data-unread="false" data-active="true">
            <Av name={contact.name} seed={contact.address} s={32} presence />
            <span className="ibt-row-main">
              <span className="ibt-row-l1">
                <span className="ibt-row-name">{contact.name}</span>
                {last && <span className="ibt-row-time">{last.time}</span>}
              </span>
              <span className="ibt-row-prev">{last ? `You: ${last.lines.join(" ")}` : has ? `Draft: ${draft.join(" ")}` : " "}</span>
            </span>
          </button>
        </section>
        <section className="ibt-conv" aria-label="Conversation">
          <header className="ibt-conv-head">
            <Av name={contact.name} seed={contact.address} s={32} presence />
            <span className="ibt-name-wrap">
              <span className="ibt-name ibt-name-head">{contact.name}</span>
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
            {sent.length > 0 ? (
              <>
                <div className="ibt-day">
                  <span>Today</span>
                </div>
                {sent.map((m) => (
                  <div key={m.id} className="cm8-tm-mine">
                    <span className="ibt-msg-time">{m.time}</span>
                    <div className="cm8-tm-bubble">
                      {m.lines.map((l, i) => (
                        <p key={i}>{l}</p>
                      ))}
                    </div>
                    <span className="cm8-tm-seen" aria-label="Sent" title="Sent">
                      <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                        <circle cx="6" cy="6" r="5.25" fill="none" stroke="currentColor" />
                        <path d="M3.6 6.1l1.7 1.7 3.2-3.4" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </span>
                  </div>
                ))}
              </>
            ) : (
              <div className="cm8-tm-start">
                <Av name={contact.name} seed={contact.address} s={64} />
                <b>{contact.name}</b>
                <span>{contact.address}</span>
              </div>
            )}
          </div>
          <div className="ibt-compose">
            <div className="ibt-box cm8-tm-box" data-filled={has}>
              <div
                className="ibt-box-input cm8-tm-input"
                role="textbox"
                aria-multiline="true"
                aria-label="Type a message"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.ctrlKey || !e.shiftKey) && has) {
                    e.preventDefault();
                    onSend?.();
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
                <button type="button" className="cm8-tm-send" data-on={has} disabled={!has} aria-label="Send" title="Send (Enter)" onClick={() => has && onSend?.()}>
                  <Fl n="send_24_regular" s={18} />
                </button>
              </span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
