"use client";

/* The new Microsoft Teams for Windows, practice copy: the app bar on the
 * left (Activity, Chat, Teams, Calendar, Calls, OneDrive), search, your
 * picture and status, chats with a compose box (Enter sends, Shift+Enter
 * starts a new line, @mentions, attach a file, edit and delete your own
 * messages, reactions), the Northfield Supplies team and its channels with
 * posts, replies and a Files tab, and the calendar the meetings are joined
 * from. Meetings open in their own window (Meeting.tsx). */

import "./teams.css";
import { useEffect, useRef, useState, type KeyboardEvent as RKeyboardEvent, type MouseEvent as RMouseEvent } from "react";
import { useSim } from "../ctx";
import { Frame } from "../Frame";
import type { MenuItem, TeamsView, TeamsWinState } from "../types";
import type { Win } from "../wm";
import { ME } from "../outlook/mail";
import { DAY, addDays, calOf, dayStart, eventsBetween, hm, layoutDay, weekStart, type CalEvent } from "../outlook/cal";
import { findByPath, childrenOf, knownFolderId, typeName, formatSize } from "../fs";
import { AppGlyph, NodeGlyph } from "../icons";
import { webUrlFor } from "../cloud";
import { MeetingWin, MiniAvatar, PresenterBar, ScreenShareFrame } from "./MeetingWindow";
import { PRESENCE_LABEL, REACTIONS, TEAMS_PEOPLE, chatTitle, findChannel, myPresence, nameOf, sortedChats, suggestPeople, unreadChannels, unreadChats, type Presence, type ReactionKind, type TChat, type TMessage, type TPost } from "./tmState";
import { ReactionGlyph, TeamsMark, TI } from "./tmIcons";
import { callsOf, clockOf, lengthOf, linesAt, reachedEnd, saidAt, unheard, voicemailsOf } from "./voicemail";

export { PresenterBar, ScreenShareFrame };

const PRESENCE_COLOUR: Record<Presence, string> = { available: "#13A10E", busy: "#C4314B", dnd: "#C4314B", brb: "#F8C21C", away: "#F8C21C", offline: "#8A8886", meeting: "#C4314B" };

export function PresenceDot({ p, size = 10 }: { p: Presence; size?: number }) {
  return <span className="tm-dot" data-p={p} style={{ width: size, height: size, background: p === "offline" ? "#fff" : PRESENCE_COLOUR[p] }} aria-label={PRESENCE_LABEL[p]} />;
}

const when = (t: number, now: number) => {
  if (dayStart(t) === dayStart(now)) return hm(t);
  return new Date(t).toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit" });
};

/** Message text with @mentions highlighted. */
function Rich({ text }: { text: string }) {
  const names = TEAMS_PEOPLE.map((p) => p.name).concat(["Jordan Miles"]);
  const parts: React.ReactNode[] = [];
  let rest = text;
  let k = 0;
  while (rest) {
    const i = rest.indexOf("@");
    if (i < 0) {
      parts.push(rest);
      break;
    }
    parts.push(rest.slice(0, i));
    const after = rest.slice(i + 1);
    const hit = names.find((n) => after.toLowerCase().startsWith(n.toLowerCase())) ?? names.map((n) => n.split(" ")[0]).find((n) => after.toLowerCase().startsWith(n.toLowerCase()));
    if (hit) {
      parts.push(
        <span key={k++} className="tm-mention">
          {after.slice(0, hit.length)}
        </span>,
      );
      rest = after.slice(hit.length);
    } else {
      parts.push("@");
      rest = after;
    }
  }
  return <>{parts}</>;
}

export function Teams({ win }: { win: Win }) {
  const { s } = useSim();
  const st = s.apps[win.id] as TeamsWinState | undefined;
  if (!st || st.kind !== "teams") return null;
  if (st.role === "meeting") return <MeetingWin win={win} st={st} />;
  return <MainTeams win={win} st={st} />;
}

const RAIL: { k: TeamsView; label: string }[] = [
  { k: "activity", label: "Activity" },
  { k: "chat", label: "Chat" },
  { k: "teams", label: "Teams" },
  { k: "calendar", label: "Calendar" },
  { k: "calls", label: "Calls" },
  { k: "onedrive", label: "OneDrive" },
];

function MainTeams({ win, st }: { win: Win; st: TeamsWinState }) {
  const { ctl, s } = useSim();
  const t = ctl.teams;
  const id = win.id;
  const [statusOpen, setStatusOpen] = useState(false);
  const [q, setQ] = useState("");
  const pres = myPresence(s.teams);
  const badges: Partial<Record<TeamsView, number>> = { chat: unreadChats(s.teams), teams: unreadChannels(s.teams), calls: unheard(s.teams) };
  return (
    <Frame
      win={win}
      className="tm-win"
      bar={(drag, caps) => (
        <div className="tm-titlebar" onPointerDown={drag.onPointerDown} onDoubleClick={drag.onDoubleClick}>
          <div className="tm-tb-left" onPointerDown={(e) => e.stopPropagation()}>
            <button className="tm-ibtn" aria-label="Back" title="Back" data-sim="teams.back" onClick={() => t.setView(id, "chat")}>
              {TI.back(16)}
            </button>
            <button className="tm-ibtn" aria-label="Forward" title="Forward" data-sim="teams.forward" disabled>
              {TI.forward(16)}
            </button>
          </div>
          <div className="tm-search" onPointerDown={(e) => e.stopPropagation()} onDoubleClick={(e) => e.stopPropagation()}>
            {TI.search(15)}
            <input
              data-sim="teams.search"
              placeholder="Search"
              value={q}
              spellCheck={false}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  const p = suggestPeople(q)[0];
                  if (p) {
                    const c = s.teams.chats.find((x) => x.kind === "one" && x.members[0] === p.address);
                    if (c) t.openChat(id, c.id);
                    else {
                      t.startNewChat(id);
                      t.addTo(id, p.address);
                    }
                  }
                  setQ("");
                }
              }}
            />
            {q && (
              <div className="tm-search-drop">
                {suggestPeople(q).map((p) => (
                  <button
                    key={p.address}
                    className="tm-sd-row"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      const c = s.teams.chats.find((x) => x.kind === "one" && x.members[0] === p.address);
                      if (c) t.openChat(id, c.id);
                      else {
                        t.startNewChat(id);
                        t.addTo(id, p.address);
                      }
                      setQ("");
                    }}
                  >
                    <MiniAvatar address={p.address} size={24} />
                    <span>
                      {p.name} <span className="tm-muted">{p.title}</span>
                    </span>
                  </button>
                ))}
                {!suggestPeople(q).length && <div className="tm-muted" style={{ padding: "8px 12px" }}>No people match {q}.</div>}
              </div>
            )}
          </div>
          <div className="tm-tb-right" onPointerDown={(e) => e.stopPropagation()} onDoubleClick={(e) => e.stopPropagation()}>
            <button className="tm-ibtn" aria-label="Settings and more" title="Settings and more" data-sim="teams.settings" onClick={() => t.note(id, "Settings and more", "Settings change how Teams looks and which notifications you get. Your IT team has set this practice copy up for you.")}>
              {TI.more(18)}
            </button>
            <button className="tm-me" aria-label={`Your profile, ${PRESENCE_LABEL[pres]}`} data-sim="teams.me" onClick={() => setStatusOpen((x) => !x)}>
              <span className="tm-me-av">JM</span>
              <PresenceDot p={pres} />
            </button>
          </div>
          {caps}
        </div>
      )}
    >
      <div className="tm" data-view={st.view}>
        <nav className="tm-rail" aria-label="Apps">
          {RAIL.map((r) => (
            <button key={r.k} className="tm-rail-btn" data-active={st.view === r.k} data-sim={`teams.rail.${r.k}`} onClick={() => t.setView(id, r.k)}>
              <span className="tm-rail-ico">
                {TI[r.k](22, st.view === r.k)}
                {badges[r.k] ? <i className="tm-badge">{badges[r.k]}</i> : null}
              </span>
              <span>{r.label}</span>
            </button>
          ))}
          <button className="tm-rail-btn" data-sim="teams.rail.apps" onClick={() => t.note(id, "Apps", "Apps adds tools to Teams, such as forms, planners and wikis. At work, your IT team chooses which ones you can use.")}>
            <span className="tm-rail-ico">{TI.apps(22)}</span>
            <span>Apps</span>
          </button>
        </nav>
        <div className="tm-main">
          {st.view === "chat" ? <ChatView id={id} st={st} /> : st.view === "teams" ? <TeamsTab id={id} st={st} /> : st.view === "calendar" ? <TeamsCalendar id={id} st={st} /> : st.view === "calls" ? <Calls id={id} st={st} /> : st.view === "onedrive" ? <OneDrive /> : <Activity id={id} />}
        </div>
        {statusOpen && <StatusCard onClose={() => setStatusOpen(false)} />}
        {st.note && (
          <div className="tm-notecard" role="dialog" data-sim="teams.note">
            <b>{st.note.title}</b>
            <p>{st.note.body}</p>
            <button className="tm-btn" data-primary="true" data-sim="teams.note.ok" onClick={() => t.closeNote(id)}>
              OK
            </button>
          </div>
        )}
      </div>
    </Frame>
  );
}

function StatusCard({ onClose }: { onClose: () => void }) {
  const { ctl, s } = useSim();
  const pres = myPresence(s.teams);
  const list: Presence[] = ["available", "busy", "dnd", "brb", "away", "offline"];
  return (
    <div className="tm-status" data-sim="teams.statusCard" onPointerDown={(e) => e.stopPropagation()}>
      <div className="tm-status-me">
        <span className="tm-me-av tm-me-av-lg">JM</span>
        <div>
          <b>Jordan Miles</b>
          <span className="tm-muted">{ME.address}</span>
        </div>
        <button className="tm-ibtn" aria-label="Close" onClick={onClose} style={{ marginLeft: "auto" }}>
          {TI.close(14)}
        </button>
      </div>
      <div className="tm-status-now">
        <PresenceDot p={pres} /> {PRESENCE_LABEL[pres]}
      </div>
      <div className="tm-status-list">
        {list.map((p) => (
          <button
            key={p}
            className="tm-status-row"
            data-on={pres === p}
            data-sim={`teams.status.${p}`}
            onClick={() => {
              ctl.teams.setStatus(p);
              onClose();
            }}
          >
            <PresenceDot p={p} /> {PRESENCE_LABEL[p]}
          </button>
        ))}
        <button
          className="tm-status-row"
          data-sim="teams.status.reset"
          onClick={() => {
            ctl.teams.setStatus("reset");
            onClose();
          }}
        >
          {TI.clock(14)} Reset status
        </button>
      </div>
    </div>
  );
}

/* ---------- chat ---------- */

function GroupAvatar({ chat, size = 32 }: { chat: TChat; size?: number }) {
  const { s } = useSim();
  if (chat.kind === "one") {
    const p = TEAMS_PEOPLE.find((x) => x.address === chat.members[0]);
    return (
      <span className="tm-avwrap">
        <MiniAvatar address={chat.members[0]} size={size} />
        {p && <PresenceDot p={p.presence} size={10} />}
      </span>
    );
  }
  if (chat.kind === "meeting")
    return (
      <span className="tm-av tm-av-meet" style={{ width: size, height: size }}>
        {TI.calendar(Math.round(size * 0.55))}
      </span>
    );
  void s;
  return (
    <span className="tm-av tm-av-group" style={{ width: size, height: size }}>
      {TI.people(Math.round(size * 0.55))}
    </span>
  );
}

function ChatView({ id, st }: { id: string; st: TeamsWinState }) {
  const { ctl, s, clock } = useSim();
  const t = ctl.teams;
  const chats = sortedChats(s.teams);
  const open = st.chatId ? s.teams.chats.find((c) => c.id === st.chatId) : undefined;
  return (
    <div className="tm-chatview">
      <section className="tm-list" aria-label="Chats">
        <div className="tm-list-h">
          <b>Chat</b>
          <span style={{ flex: 1 }} />
          <button className="tm-ibtn" title="More options" aria-label="More options" data-sim="teams.chat.more" onClick={() => t.note(id, "More options", "Here you can mark every chat as read, or change how the list is sorted.")}>
            {TI.more(18)}
          </button>
          <button className="tm-ibtn" title="Filter" aria-label="Filter" data-sim="teams.chat.filter" onClick={() => t.note(id, "Filter", "Filter shows just unread chats, chats, or meeting chats, when the list gets long.")}>
            {TI.filter(18)}
          </button>
          <button className="tm-ibtn" title="New message (Ctrl+N)" aria-label="New message" data-sim="teams.chat.new" onClick={() => t.startNewChat(id)}>
            {TI.compose(18)}
          </button>
        </div>
        <div className="tm-list-sec">Recent</div>
        <div className="tm-list-body">
          {chats.map((c) => {
            const last = [...c.messages].reverse().find((m) => !m.deleted);
            return (
              <button key={c.id} className="tm-row" data-active={st.chatId === c.id} data-unread={c.unread > 0} data-sim={`teams.chat.row.${c.id}`} onClick={() => t.openChat(id, c.id)}>
                <GroupAvatar chat={c} />
                <span className="tm-row-text">
                  <span className="tm-row-top">
                    <span className="tm-row-name">{chatTitle(c)}</span>
                    <span className="tm-row-time">{last ? when(last.time, clock) : ""}</span>
                  </span>
                  <span className="tm-row-prev">{last ? `${last.from === ME.address ? "You: " : ""}${last.text || (last.files?.length ? `Sent a file: ${last.files[0].name}` : "")}` : c.kind === "meeting" ? "Meeting chat" : ""}</span>
                </span>
                {c.unread > 0 && <i className="tm-row-badge">{c.unread}</i>}
              </button>
            );
          })}
        </div>
      </section>
      <section className="tm-conv">
        {st.newChat ? <NewChat id={id} st={st} /> : open ? <Conversation id={id} st={st} chat={open} /> : <div className="tm-empty">Choose a chat on the left, or press New message to start one.</div>}
      </section>
    </div>
  );
}

function NewChat({ id, st }: { id: string; st: TeamsWinState }) {
  const { ctl } = useSim();
  const t = ctl.teams;
  const nc = st.newChat!;
  const sug = suggestPeople(nc.input, nc.to);
  const [ix, setIx] = useState(0);
  return (
    <>
      <div className="tm-conv-h tm-newchat-h">
        <span className="tm-to-k">To:</span>
        <div className="tm-to">
          {nc.to.map((a) => (
            <span key={a} className="tm-chip">
              {nameOf(a)}
              <button aria-label={`Remove ${nameOf(a)}`} onClick={() => t.removeTo(id, a)}>
                {TI.close(10)}
              </button>
            </span>
          ))}
          <input
            autoFocus
            data-sim="teams.to"
            placeholder={nc.to.length ? "" : "Enter name, chat, channel or email"}
            value={nc.input}
            spellCheck={false}
            onChange={(e) => {
              t.setNewInput(id, e.target.value);
              setIx(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") setIx((i) => Math.min(sug.length - 1, i + 1));
              else if (e.key === "ArrowUp") setIx((i) => Math.max(0, i - 1));
              else if ((e.key === "Enter" || e.key === "Tab") && sug[ix]) {
                e.preventDefault();
                t.addTo(id, sug[ix].address);
              } else if (e.key === "Backspace" && !nc.input && nc.to.length) t.removeTo(id, nc.to[nc.to.length - 1]);
            }}
          />
          {nc.input.trim() && (
            <div className="tm-to-drop" data-sim="teams.to.suggestions">
              {sug.map((p, i) => (
                <button key={p.address} className="tm-sd-row" data-active={i === ix} data-sim={`teams.to.pick.${p.address}`} onMouseDown={(e) => e.preventDefault()} onClick={() => t.addTo(id, p.address)}>
                  <MiniAvatar address={p.address} size={28} />
                  <span>
                    {p.name}
                    <span className="tm-muted">{p.title}</span>
                  </span>
                </button>
              ))}
              {!sug.length && <div className="tm-muted" style={{ padding: "8px 12px" }}>We couldn&apos;t find anyone called {nc.input}.</div>}
            </div>
          )}
        </div>
      </div>
      <div className="tm-msgs">
        <div className="tm-empty">{nc.to.length ? `You're starting a new conversation with ${nc.to.map(nameOf).join(", ")}. Type your first message below.` : "Type a name in the To box, choose the person, then type your message."}</div>
      </div>
      <Compose id={id} st={st} box="new" members={nc.to} />
    </>
  );
}

function Conversation({ id, st, chat }: { id: string; st: TeamsWinState; chat: TChat }) {
  const { ctl, clock } = useSim();
  const t = ctl.teams;
  const list = useRef<HTMLDivElement>(null);
  const n = chat.messages.length;
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [n, chat.id]);
  const p = chat.kind === "one" ? TEAMS_PEOPLE.find((x) => x.address === chat.members[0]) : undefined;
  return (
    <>
      <div className="tm-conv-h">
        <GroupAvatar chat={chat} size={32} />
        <div className="tm-conv-title">
          <b>{chatTitle(chat)}</b>
          {p && <span className="tm-muted">{PRESENCE_LABEL[p.presence]}</span>}
        </div>
        <div className="tm-tabs">
          <button className="tm-tab" data-active={st.chatTab === "chat"} data-sim="teams.chat.tab.chat" onClick={() => t.setChatTab(id, "chat")}>
            Chat
          </button>
          <button className="tm-tab" data-active={st.chatTab === "files"} data-sim="teams.chat.tab.files" onClick={() => t.setChatTab(id, "files")}>
            Files
          </button>
          {chat.transcript?.length ? (
            <button className="tm-tab" data-active={st.chatTab === ("recap")} data-sim="teams.chat.tab.recap" onClick={() => t.setChatTab(id, "recap")}>
              Recap
            </button>
          ) : null}
        </div>
        <span style={{ flex: 1 }} />
        <button className="tm-ibtn" title="Video call" aria-label="Video call" data-sim="teams.chat.video" onClick={() => t.note(id, "Video call", `This would ring ${chatTitle(chat)} with your camera on. For a planned conversation, book a meeting in your calendar instead.`)}>
          {TI.video(20)}
        </button>
        <button className="tm-ibtn" title="Audio call" aria-label="Audio call" data-sim="teams.chat.audio" onClick={() => t.note(id, "Audio call", `This would ring ${chatTitle(chat)} on Teams, like a phone call.`)}>
          {TI.calls(20)}
        </button>
      </div>
      {st.chatTab === "files" ? (
        <ChatFiles chat={chat} />
      ) : st.chatTab === "recap" ? (
        <Recap chat={chat} />
      ) : (
        <div className="tm-msgs" ref={list} data-sim="teams.messages">
          {chat.kind === "meeting" && chat.transcript?.length ? (
            <button className="tm-recapcard" data-sim="teams.chat.recapcard" onClick={() => t.setChatTab(id, "recap")}>
              {TI.notes(18)}
              <span>
                <b>Meeting ended: {chat.title}</b>
                <span className="tm-muted">The transcript is ready. Open Recap to read what was said.</span>
              </span>
            </button>
          ) : null}
          {chat.messages.map((m, i) => (
            <Message key={m.id} id={id} st={st} chat={chat} m={m} showName={chat.kind !== "one" && (i === 0 || chat.messages[i - 1].from !== m.from)} clock={clock} />
          ))}
          {st.undo && st.undo.chatId === chat.id && (
            <div className="tm-undo">
              This message has been deleted.
              <button className="tm-link" data-sim="teams.undo" onClick={() => t.undoDelete(id)}>
                Undo
              </button>
            </div>
          )}
        </div>
      )}
      <Compose id={id} st={st} box={chat.id} members={chat.members} />
    </>
  );
}

function Recap({ chat }: { chat: TChat }) {
  return (
    <div className="tm-msgs tm-recap" data-sim="teams.recap">
      <h3>Transcript</h3>
      <p className="tm-muted">What was said in {chat.title}, as Teams wrote it down.</p>
      {(chat.transcript ?? []).map((l, i) => (
        <div key={i} className="tm-tline">
          <MiniAvatar address={l.who} size={26} />
          <div>
            <b>{l.who === ME.address ? "Jordan Miles" : nameOf(l.who)}</b>
            <p>{l.text}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

function ChatFiles({ chat }: { chat: TChat }) {
  const { ctl } = useSim();
  const files = chat.messages.flatMap((m) => (m.files ?? []).map((f) => ({ ...f, by: m.from, time: m.time })));
  return (
    <div className="tm-files">
      {files.length === 0 ? (
        <div className="tm-empty">Files shared in this chat show here.</div>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Shared by</th>
            </tr>
          </thead>
          <tbody>
            {files.map((f, i) => (
              <tr key={i} onDoubleClick={() => f.path && ctl.teams.openPath(f.path)}>
                <td>
                  <AppGlyph app={f.name.endsWith(".xlsx") ? "excel" : "notepad"} size={16} /> {f.name}
                </td>
                <td>{nameOf(f.by)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function Reactions({ m, onReact }: { m: TMessage; onReact: (k: string) => void }) {
  if (!m.reactions?.length) return null;
  return (
    <span className="tm-reacts">
      {m.reactions.map((r) => (
        <button key={r.kind} className="tm-react" data-mine={r.by.includes(ME.address)} title={r.by.map(nameOf).join(", ")} onClick={() => onReact(r.kind)}>
          <ReactionGlyph kind={r.kind} size={14} />
          {r.by.length}
        </button>
      ))}
    </span>
  );
}

function Message({ id, st, chat, m, showName, clock }: { id: string; st: TeamsWinState; chat: TChat; m: TMessage; showName: boolean; clock: number }) {
  const { ctl, toDesign } = useSim();
  const t = ctl.teams;
  const mine = m.from === ME.address;
  const editing = st.editing?.msgId === m.id && st.editing.chatId === chat.id;
  const more = (e: RMouseEvent) => {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const p = toDesign(r.left, r.bottom);
    const items: MenuItem[] = mine
      ? [
          { id: "msg.edit", label: "Edit", icon: "rename", run: () => t.startEdit(id, chat.id, m.id) },
          { id: "msg.delete", label: "Delete", icon: "delete", run: () => t.deleteMsg(id, chat.id, m.id) },
          { id: "msg.sep", sep: true },
          { id: "msg.copy", label: "Copy text", icon: "copy", run: () => ctl.copyText(m.text, "outlook") },
        ]
      : [{ id: "msg.copy", label: "Copy text", icon: "copy", run: () => ctl.copyText(m.text, "outlook") }];
    ctl.openMenu({ name: "teams.msg", x: p.x - 120, y: p.y + 2, items, dropdown: true });
  };
  if (m.deleted) return <div className="tm-msg" data-mine={mine}><div className="tm-bubble tm-deleted">This message has been deleted.</div></div>;
  return (
    <div className="tm-msg" data-mine={mine} data-sim={`teams.msg.${m.id}`}>
      {!mine && (showName || chat.kind === "one") ? <MiniAvatar address={m.from} size={32} /> : !mine ? <span style={{ width: 32 }} /> : null}
      <div className="tm-bubble">
        <div className="tm-bubble-meta">
          {!mine && <b>{nameOf(m.from)}</b>}
          <span>{when(m.time, clock)}</span>
          {m.edited && <span>Edited</span>}
        </div>
        {editing ? (
          <div className="tm-edit">
            <textarea
              autoFocus
              data-sim="teams.edit"
              value={st.editing!.text}
              onChange={(e) => t.setEdit(id, e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  t.saveEdit(id);
                } else if (e.key === "Escape") {
                  e.stopPropagation();
                  t.cancelEdit(id);
                }
              }}
            />
            <div className="tm-edit-row">
              <button className="tm-btn" onClick={() => t.cancelEdit(id)}>
                Cancel
              </button>
              <button className="tm-btn" data-primary="true" data-sim="teams.edit.done" onClick={() => t.saveEdit(id)}>
                Done
              </button>
            </div>
          </div>
        ) : (
          <div className="tm-bubble-text">
            <Rich text={m.text} />
          </div>
        )}
        {m.files?.map((f) => (
          <button key={f.name} className="tm-filecard" onDoubleClick={() => f.path && t.openPath(f.path)} onClick={() => f.path && t.openPath(f.path)}>
            <AppGlyph app={f.name.endsWith(".xlsx") ? "excel" : f.name.endsWith(".txt") ? "notepad" : "word"} size={22} />
            <span>
              <b>{f.name}</b>
              <span className="tm-muted">{f.bytes ? `${Math.max(1, Math.round(f.bytes / 1024))} KB` : "File"}</span>
            </span>
          </button>
        ))}
        <Reactions m={m} onReact={(k) => t.reactTo({ chatId: chat.id }, m.id, k as ReactionKind)} />
      </div>
      {!editing && (
        <div className="tm-hoverbar" data-mine={mine}>
          {REACTIONS.map((r) => (
            <button key={r.kind} title={r.label} aria-label={r.label} data-sim={`teams.react.${m.id}.${r.kind}`} onClick={() => t.reactTo({ chatId: chat.id }, m.id, r.kind)}>
              <ReactionGlyph kind={r.kind} size={18} />
            </button>
          ))}
          <button title="More options" aria-label="More options" data-sim={`teams.msg.more.${m.id}`} onClick={more}>
            {TI.more(16)}
          </button>
        </div>
      )}
    </div>
  );
}

/** The box at the bottom: Enter sends, Shift+Enter is a new line, @ mentions. */
function Compose({ id, st, box, members, placeholder = "Type a message" }: { id: string; st: TeamsWinState; box: string; members: string[]; placeholder?: string }) {
  const { ctl, toDesign } = useSim();
  const t = ctl.teams;
  const text = st.drafts[box] ?? "";
  const files = st.files[box] ?? [];
  const m = st.mention?.box === box ? st.mention : null;
  const pool = members.length ? TEAMS_PEOPLE.filter((p) => members.includes(p.address)) : TEAMS_PEOPLE;
  const sug = m ? pool.filter((p) => !m.query || p.name.toLowerCase().split(" ").some((w) => w.startsWith(m.query.toLowerCase()))) : [];
  const ref = useRef<HTMLTextAreaElement>(null);
  const onKey = (e: RKeyboardEvent<HTMLTextAreaElement>) => {
    if (m && sug.length) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        t.setMentionIndex(id, Math.max(0, Math.min(sug.length - 1, m.index + (e.key === "ArrowDown" ? 1 : -1))));
        return;
      }
      if (e.key === "Enter" || e.key === "Tab") {
        e.preventDefault();
        t.pickMention(id, box, sug[m.index]?.address ?? sug[0].address);
        return;
      }
      if (e.key === "Escape") {
        e.stopPropagation();
        t.closeMention(id);
        return;
      }
    }
    if (e.key === "Enter" && !e.shiftKey && !e.ctrlKey) {
      e.preventDefault();
      t.send(id, box);
    }
  };
  const attachMenu = (e: RMouseEvent) => {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const p = toDesign(r.left, r.top);
    ctl.openMenu({
      name: "teams.attach",
      x: p.x - 10,
      y: p.y - 78,
      dropdown: true,
      items: [
        { id: "attach.cloud", label: "Attach cloud files", icon: "olCloud", run: () => t.note(id, "Attach cloud files", "This shares a file that is already in OneDrive or a team's Files tab, as a link everyone can open.") },
        { id: "attach.device", label: "Upload from this device", icon: "olComputer", run: () => t.browseToAttach(id, box) },
      ],
    });
  };
  return (
    <div className="tm-compose" data-sim={`teams.composebox.${box}`}>
      {m && sug.length > 0 && (
        <div className="tm-mentions" data-sim="teams.mentions">
          <div className="tm-mentions-h">Suggestions</div>
          {sug.map((p, i) => (
            <button key={p.address} className="tm-sd-row" data-active={i === m.index} data-sim={`teams.mention.pick.${p.address}`} onMouseDown={(e) => e.preventDefault()} onClick={() => t.pickMention(id, box, p.address)}>
              <MiniAvatar address={p.address} size={24} />
              <span>{p.name}</span>
            </button>
          ))}
        </div>
      )}
      <div className="tm-compose-box">
        {files.length > 0 && (
          <div className="tm-compose-files">
            {files.map((f) => (
              <span key={f.name} className="tm-chip tm-filechip">
                <AppGlyph app={f.name.endsWith(".xlsx") ? "excel" : f.name.endsWith(".txt") ? "notepad" : "word"} size={14} />
                {f.name}
                <button aria-label={`Remove ${f.name}`} onClick={() => t.removeFile(id, box, f.name)}>
                  {TI.close(10)}
                </button>
              </span>
            ))}
          </div>
        )}
        <textarea ref={ref} data-sim={`teams.compose.${box}`} placeholder={placeholder} value={text} rows={1} onChange={(e) => t.setDraft(id, box, e.target.value)} onKeyDown={onKey} />
        <div className="tm-compose-tools">
          <button className="tm-ibtn" title="Format" aria-label="Format" onClick={() => t.note(id, "Format", "Format opens a bigger box with bold, lists and a subject line, for longer messages.")}>
            {TI.format(18)}
          </button>
          <button className="tm-ibtn" title="Emoji" aria-label="Emoji" onClick={() => t.note(id, "Emoji", "Emoji adds small pictures to a message. Keep them for friendly notes to colleagues.")}>
            {TI.emoji(18)}
          </button>
          <button className="tm-ibtn" title="Attach file" aria-label="Attach file" data-sim={`teams.attach.${box}`} onClick={attachMenu}>
            {TI.attach(18)}
          </button>
          <button className="tm-ibtn" title="Actions and apps" aria-label="Actions and apps" onClick={(e) => attachMenu(e)}>
            {TI.plus(18)}
          </button>
          <span className="tm-vsep" />
          <button className="tm-sendbtn" title="Send (Enter)" aria-label="Send" data-sim={`teams.send.${box}`} data-on={!!text.trim() || files.length > 0} onClick={() => t.send(id, box)}>
            {TI.send(18, !!text.trim() || files.length > 0)}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------- teams and channels ---------- */

function TeamsTab({ id, st }: { id: string; st: TeamsWinState }) {
  const { ctl, s, clock } = useSim();
  const t = ctl.teams;
  const ch = st.channelId ? findChannel(s.teams, st.channelId) : s.teams.teams[0]?.channels[0];
  const team = s.teams.teams.find((x) => x.channels.some((c) => c.id === ch?.id)) ?? s.teams.teams[0];
  const list = useRef<HTMLDivElement>(null);
  const n = ch?.posts.reduce((k, p) => k + 1 + p.replies.length, 0) ?? 0;
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [n, ch?.id]);
  if (!team) return <div className="tm-empty">You are not in any teams yet.</div>;
  const tile = (x: { name: string; tile?: string }) => x.tile ?? "NS";
  return (
    <div className="tm-chatview">
      <section className="tm-list" aria-label="Teams and channels">
        <div className="tm-list-h">
          <b>Teams</b>
          <span style={{ flex: 1 }} />
          <button className="tm-ibtn" title="Join or create a team" aria-label="Join or create a team" onClick={() => t.note(id, "Join or create a team", "Teams are set up by your manager or IT team. Ask them if you need to join one.")}>
            {TI.plus(18)}
          </button>
        </div>
        <div className="tm-list-sec">Your teams</div>
        {s.teams.teams.map((tm) => (
          <div key={tm.id} style={{ display: "flex", flexDirection: "column" }}>
            <div className="tm-team" data-sim={`teams.team.${tm.name}`}>
              <span className="tm-team-ico" data-tile={tile(tm)}>
                {tile(tm)}
              </span>
              <b>{tm.name}</b>
            </div>
            {tm.channels.map((c) => (
              <button key={c.id} className="tm-chan" data-active={ch?.id === c.id} data-unread={c.unread > 0} data-sim={tm.id === s.teams.teams[0]?.id ? `teams.channel.${c.name}` : `teams.channel.${tm.name}.${c.name}`} onClick={() => t.openChannel(id, c.id)}>
                {c.name}
              </button>
            ))}
          </div>
        ))}
      </section>
      {ch && (
        <section className="tm-conv">
          <div className="tm-conv-h">
            <span className="tm-team-ico" data-tile={tile(team)}>
              {tile(team)}
            </span>
            <div className="tm-conv-title">
              <b>{ch.name}</b>
              <span className="tm-muted">{team.name}</span>
            </div>
            <div className="tm-tabs">
              <button className="tm-tab" data-active={st.channelTab === "posts"} data-sim="teams.channel.tab.posts" onClick={() => t.setChannelTab(id, "posts")}>
                Posts
              </button>
              <button className="tm-tab" data-active={st.channelTab === "files"} data-sim="teams.channel.tab.files" onClick={() => t.setChannelTab(id, "files")}>
                {team.library ? "Shared" : "Files"}
              </button>
            </div>
            <span style={{ flex: 1 }} />
            <button className="tm-btn tm-meetbtn" data-sim="teams.channel.meet" onClick={() => t.note(id, "Meet", `Meet starts a call in the ${ch.name} channel that anyone in the team can join.`)}>
              {TI.video(16)} Meet
            </button>
          </div>
          {st.channelTab === "files" && team.library ? (
            <LibraryFiles id={id} folder={`${team.library}/${ch.name}`} />
          ) : st.channelTab === "files" ? (
            <div className="tm-files" data-sim="teams.channel.files">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Modified</th>
                    <th>Size</th>
                  </tr>
                </thead>
                <tbody>
                  {team.files.map((f) => {
                    const node = f.path ? findByPath(s.fs, f.path) : undefined;
                    return (
                      <tr key={f.name} data-sim={`teams.file.${f.name}`} onDoubleClick={() => f.path && t.openPath(f.path)}>
                        <td>
                          <button className="tm-filelink" onClick={() => f.path && t.openPath(f.path)}>
                            <AppGlyph app="excel" size={16} /> {f.name}
                          </button>
                        </td>
                        <td>{node ? new Date(node.modified).toLocaleDateString("en-GB") : ""}</td>
                        <td>{node ? formatSize(node) : ""}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <>
              <div className="tm-msgs tm-posts" ref={list} data-sim="teams.posts">
                {ch.posts.map((p) => (
                  <Post key={p.id} id={id} st={st} channelId={ch.id} p={p} clock={clock} />
                ))}
              </div>
              {st.posting ? (
                <div className="tm-postbox">
                  <Compose id={id} st={st} box={`post:${ch.id}`} members={[]} placeholder={`Post in ${ch.name}. Type @ to mention someone.`} />
                  <button className="tm-link" style={{ marginLeft: 16 }} onClick={() => t.startPost(id, false)}>
                    Cancel
                  </button>
                </div>
              ) : (
                <div className="tm-startpost">
                  <button className="tm-btn" data-primary="true" data-sim="teams.channel.startPost" onClick={() => t.startPost(id)}>
                    {TI.compose(16)} Start a post
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      )}
    </div>
  );
}

/** A channel's Shared tab: the channel's folder in the team's SharePoint
 * library, the same files File Explorer shows under Northfield Supplies. */
function LibraryFiles({ id, folder }: { id: string; folder: string }) {
  const { ctl, s } = useSim();
  const t = ctl.teams;
  const [menu, setMenu] = useState<string | null>(null);
  const node = findByPath(s.fs, folder);
  const items = node ? childrenOf(s.fs, node.id).sort((a, b) => (a.kind === b.kind ? a.name.localeCompare(b.name) : a.kind === "folder" ? -1 : 1)) : [];
  const inSp = () => {
    const u = node ? webUrlFor(s.fs, node.id) : null;
    if (u) ctl.edge.open(u);
  };
  const tell = (title: string, body: string) => t.note(id, title, body);
  return (
    <div className="tm-files tm-lib" data-sim="teams.channel.files">
      <div className="tm-lib-bar">
        <button className="tm-lib-btn" data-sim="teams.files.new" onClick={() => tell("New", "New makes a folder, or a new Word, Excel or PowerPoint file, straight into this channel's files.")}>
          {TI.plus(16)} New
        </button>
        <button className="tm-lib-btn" data-sim="teams.files.upload" onClick={() => tell("Upload", "Upload puts a copy of a file from your PC into this channel's files, where the whole team can open it.")}>
          Upload
        </button>
        <button className="tm-lib-btn" data-sim="teams.files.sync" onClick={() => tell("Sync", "Sync puts these files in File Explorer on your PC. They are already synced here: look under Northfield Supplies in File Explorer.")}>
          Sync
        </button>
        <span style={{ flex: 1 }} />
        <button className="tm-lib-btn" data-sim="teams.files.openSp" onClick={inSp}>
          Open in SharePoint
        </button>
      </div>
      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>Modified</th>
            <th>Modified By</th>
            <th>File size</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 && (
            <tr>
              <td colSpan={4} className="tm-muted">
                No files here yet. Files shared in the channel&apos;s posts show here.
              </td>
            </tr>
          )}
          {items.map((f) => (
            <tr key={f.id} data-sim={`teams.file.${f.name}`} onDoubleClick={() => (f.kind === "folder" ? inSp() : t.openPath(`${folder}/${f.name}`))}>
              <td>
                <button className="tm-filelink" data-sim={`teams.fileOpen.${f.name}`} onClick={() => (f.kind === "folder" ? inSp() : t.openPath(`${folder}/${f.name}`))}>
                  <NodeGlyph node={f} size={18} /> {f.name}
                </button>
                <span className="tm-lib-more">
                  <button className="tm-ibtn" aria-label={`More options for ${f.name}`} title="More options" data-sim={`teams.fileMore.${f.name}`} onClick={() => setMenu(menu === f.id ? null : f.id)}>
                    {TI.more(16)}
                  </button>
                  {menu === f.id && (
                    <span className="tm-lib-menu" role="menu">
                      {[
                        { k: "open", label: "Open in app", run: () => (f.kind === "folder" ? inSp() : t.openPath(`${folder}/${f.name}`)) },
                        { k: "share", label: "Share", run: () => ctl.cloud.openShare(f.id, "teams") },
                        {
                          k: "copyLink",
                          label: "Copy link",
                          run: () => {
                            ctl.cloud.openShare(f.id, "teams");
                            ctl.cloud.copyLink();
                          },
                        },
                        { k: "download", label: "Download", run: () => tell("Download", `Download saves a copy of ${f.name} in your Downloads folder. Changes to a downloaded copy do not reach the team's file.`) },
                        { k: "openSp", label: "Open in SharePoint", run: inSp },
                      ].map((x) => (
                        <button
                          key={x.k}
                          role="menuitem"
                          data-sim={`teams.fileMenu.${x.k}`}
                          onClick={() => {
                            setMenu(null);
                            x.run();
                          }}
                        >
                          {x.label}
                        </button>
                      ))}
                    </span>
                  )}
                </span>
              </td>
              <td>{new Date(f.modified).toLocaleDateString("en-GB", { day: "numeric", month: "long" })}</td>
              <td>{f.by ?? "Daniel Okafor"}</td>
              <td>{f.kind === "file" ? formatSize(f) : ""}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Post({ id, st, channelId, p, clock }: { id: string; st: TeamsWinState; channelId: string; p: TPost; clock: number }) {
  const { ctl, toDesign } = useSim();
  const t = ctl.teams;
  const mine = p.from === ME.address;
  if (p.deleted)
    return (
      <article className="tm-post" data-sim={`teams.post.${p.id}`}>
        <div className="tm-post-main tm-deleted">This post has been deleted.</div>
      </article>
    );
  const more = (e: RMouseEvent) => {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const pt = toDesign(r.left, r.bottom);
    ctl.openMenu({ name: "teams.post", x: pt.x - 120, y: pt.y + 2, dropdown: true, items: [{ id: "post.delete", label: "Delete", icon: "delete", run: () => t.deletePost(channelId, p.id) }, { id: "post.copy", label: "Copy text", icon: "copy", run: () => ctl.copyText(p.text, "outlook") }] });
  };
  return (
    <article className="tm-post" data-sim={`teams.post.${p.id}`}>
      <div className="tm-post-main">
        <MiniAvatar address={p.from} size={32} />
        <div className="tm-post-body">
          <div className="tm-bubble-meta">
            <b>{p.from === ME.address ? "Jordan Miles" : nameOf(p.from)}</b>
            <span>{when(p.time, clock)}</span>
          </div>
          {p.subject && <div className="tm-post-subj">{p.subject}</div>}
          <div className="tm-bubble-text">
            <Rich text={p.text} />
          </div>
          <Reactions m={p} onReact={(k) => t.reactTo({ channelId }, p.id, k as ReactionKind)} />
        </div>
        <div className="tm-hoverbar">
          {REACTIONS.slice(0, 3).map((r) => (
            <button key={r.kind} title={r.label} aria-label={r.label} onClick={() => t.reactTo({ channelId }, p.id, r.kind)}>
              <ReactionGlyph kind={r.kind} size={18} />
            </button>
          ))}
          {mine && (
            <button title="More options" aria-label="More options" data-sim={`teams.post.more.${p.id}`} onClick={more}>
              {TI.more(16)}
            </button>
          )}
        </div>
      </div>
      {p.replies.length > 0 && (
        <div className="tm-replies">
          {p.replies.map((r) => (
            <div key={r.id} className="tm-reply">
              <MiniAvatar address={r.from} size={24} />
              <div>
                <div className="tm-bubble-meta">
                  <b>{r.from === ME.address ? "Jordan Miles" : nameOf(r.from)}</b>
                  <span>{when(r.time, clock)}</span>
                </div>
                <div className="tm-bubble-text">
                  <Rich text={r.text} />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      {st.replyTo === p.id ? (
        <div className="tm-replybox">
          <Compose id={id} st={st} box={`reply:${p.id}`} members={[]} placeholder="Reply" />
        </div>
      ) : (
        <button className="tm-replylink" data-sim={`teams.post.reply.${p.id}`} onClick={() => t.openReply(id, p.id)}>
          {TI.reply(14)} Reply
        </button>
      )}
    </article>
  );
}

/* ---------- calendar ---------- */

const HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17];

function TeamsCalendar({ id, st }: { id: string; st: TeamsWinState }) {
  const { ctl, s, clock } = useSim();
  const t = ctl.teams;
  const cal = calOf(s.mail);
  const week = st.calWeek ?? weekStart(clock);
  const days = [0, 1, 2, 3, 4].map((i) => addDays(week, i));
  const open = st.calOpen ? cal.events.find((e) => e.id === st.calOpen) : undefined;
  const H = 46;
  const top = (ms: number) => ((new Date(ms).getHours() + new Date(ms).getMinutes() / 60 - 8) * H);
  return (
    <div className="tm-cal" data-sim="teams.calendar">
      <div className="tm-cal-h">
        <b>{TI.calendar(20)} Calendar</b>
        <button className="tm-btn" data-sim="teams.cal.today" onClick={() => t.setCalWeek(id, null)}>
          Today
        </button>
        <button className="tm-ibtn" aria-label="Previous week" onClick={() => t.setCalWeek(id, addDays(week, -7))}>
          {TI.back(16)}
        </button>
        <button className="tm-ibtn" aria-label="Next week" onClick={() => t.setCalWeek(id, addDays(week, 7))}>
          {TI.forward(16)}
        </button>
        <span className="tm-cal-month">{new Date(week).toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</span>
        <span style={{ flex: 1 }} />
        <span className="tm-cal-view">Work week {TI.chevron(10)}</span>
        <button className="tm-btn" data-sim="teams.cal.meetnow" onClick={() => t.note(id, "Meet now", "Meet now starts a video call straight away, without booking it. You then invite people into it.")}>
          {TI.meetNow(16)} Meet now
        </button>
        <button className="tm-btn" data-primary="true" data-sim="teams.cal.new" onClick={() => {
          const w = ctl.cal.openCalendar();
          ctl.cal.newEvent(w);
        }}>
          {TI.plus(16)} New meeting
        </button>
      </div>
      <div className="tm-cal-days">
        <span />
        {days.map((d) => (
          <span key={d} className="tm-cal-day" data-today={dayStart(d) === dayStart(clock)}>
            <b>{new Date(d).getDate()}</b> {new Date(d).toLocaleDateString("en-GB", { weekday: "long" })}
          </span>
        ))}
      </div>
      <div className="tm-cal-grid" style={{ height: HOURS.length * H }}>
        <div className="tm-cal-hours">
          {HOURS.map((h) => (
            <span key={h} style={{ top: (h - 8) * H }}>
              {String(h).padStart(2, "0")}:00
            </span>
          ))}
        </div>
        {days.map((d) => (
          <div key={d} className="tm-cal-col" data-today={dayStart(d) === dayStart(clock)}>
            {HOURS.map((h) => (
              <i key={h} style={{ top: (h - 8) * H }} />
            ))}
            {layoutDay(eventsBetween(cal, dayStart(d), dayStart(d) + DAY)).map(({ ev, col, cols }) => (
              <button
                key={ev.id}
                className="tm-ev"
                data-tentative={ev.response === "none" || ev.response === "tentative"}
                data-cancelled={ev.cancelled}
                data-short={(ev.end - ev.start) / 3_600_000 < 0.75 || undefined}
                data-sim={`teams.cal.event.${ev.id}`}
                style={{ top: Math.max(0, top(ev.start)), height: Math.max(20, ((ev.end - ev.start) / 3_600_000) * H - 2), left: `calc(${(col / cols) * 100}% + 2px)`, width: `calc(${100 / cols}% - 4px)` }}
                onClick={() => t.openCalEvent(id, ev.id)}
              >
                <b>{ev.title}</b>
                <span>{ev.teams ? "Microsoft Teams Meeting" : ev.location}</span>
                {ev.teams && ev.end > clock && ev.start - clock < 30 * 60_000 && !ev.cancelled && (
                  <span
                    className="tm-ev-join"
                    role="button"
                    data-sim={`teams.cal.join.${ev.id}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      t.prejoin(ev.id, "teams calendar");
                    }}
                  >
                    Join
                  </span>
                )}
              </button>
            ))}
            {dayStart(d) === dayStart(clock) && clock >= dayStart(d) + 8 * 3_600_000 && clock < dayStart(d) + 18 * 3_600_000 && <span className="tm-cal-now" style={{ top: top(clock) }} />}
          </div>
        ))}
      </div>
      {open && <TeamsEventCard id={id} ev={open} />}
    </div>
  );
}

function TeamsEventCard({ id, ev }: { id: string; ev: CalEvent }) {
  const { ctl } = useSim();
  const t = ctl.teams;
  return (
    <div className="tm-evcard" data-sim="teams.cal.card">
      <div className="tm-evcard-h">
        <b>{ev.title}</b>
        <button className="tm-ibtn" aria-label="Close" onClick={() => t.openCalEvent(id, null)}>
          {TI.close(14)}
        </button>
      </div>
      <p>
        {TI.clock(14)} {new Date(ev.start).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}, {hm(ev.start)} to {hm(ev.end)}
      </p>
      <p>
        {TI.location(14)} {ev.teams ? "Microsoft Teams Meeting" : ev.location || "No location"}
      </p>
      <p>
        {TI.people(14)} {nameOf(ev.organiser.address)} (organiser){ev.required.length ? `, ${ev.required.map((p) => p.name).join(", ")}` : ""}
      </p>
      {ev.body && <p className="tm-evcard-body">{ev.body}</p>}
      {ev.teams && !ev.cancelled && (
        <button className="tm-btn" data-primary="true" data-sim="teams.cal.card.join" onClick={() => t.prejoin(ev.id, "teams calendar")}>
          Join
        </button>
      )}
    </div>
  );
}

/* ---------- calls, activity, OneDrive ---------- */

/* The desk phone (Teams Phone): make a call, speed dial, History,
 * Voicemail with a player and its transcript, and Contacts. There is no
 * phone line and no sound: calling explains itself, and a voicemail plays
 * as its transcript, line by line, on a real timer. */

const SPEED_DIAL: { name: string; ext: string }[] = [
  { name: "Daniel Okafor", ext: "Ext 401" },
  { name: "Priya Shah", ext: "Ext 405" },
  { name: "Sarah Patel", ext: "Ext 412" },
  { name: "Emma Clarke", ext: "Ext 420" },
];
const MY_NUMBER = "01632 960 418";
const avatarFor = (name: string) => TEAMS_PEOPLE.find((p) => p.name === name)?.address ?? name;
const NO_LINE = "The practice computer has no phone line, so nothing rings. At work, this button rings the number from your desk phone or headset.";
const dayWhen = (t: number, now: number) => {
  if (dayStart(t) === dayStart(now)) return hm(t);
  if (dayStart(t) === dayStart(now) - DAY) return `Yesterday ${hm(t)}`;
  return `${new Date(t).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })} ${hm(t)}`;
};
const callLength = (sec: number) => (sec >= 60 ? `${Math.floor(sec / 60)}m ${sec % 60}s` : `${sec}s`);

function CallWay({ way }: { way: "in" | "out" | "missed" }) {
  const d = way === "out" ? "M5 15 15 5M8 5h7v7" : "M15 5 5 15M12 15H5V8";
  return (
    <svg className="tm-ph-way" data-way={way} width="14" height="14" viewBox="0 0 20 20" aria-label={way === "in" ? "Incoming" : way === "out" ? "Outgoing" : "Missed"}>
      <path d={d} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Calls({ id, st }: { id: string; st: TeamsWinState }) {
  const { ctl, s, clock } = useSim();
  const t = ctl.teams;
  const vm = st.vm ?? { tab: "history" as const, open: null, playing: false, pos: 0 };
  const num = st.dial ?? "";
  const setNum = (f: string | ((x: string) => string)) => t.setDial(id, typeof f === "function" ? f(num) : f);
  const [pad, setPad] = useState(false);
  const badge = unheard(s.teams);
  const tabs: { k: "history" | "voicemail" | "contacts"; label: string }[] = [
    { k: "history", label: "History" },
    { k: "voicemail", label: "Voicemail" },
    { k: "contacts", label: "Contacts" },
  ];
  return (
    <div className="tm-calls tm-phone" data-sim="calls">
      <section className="tm-list tm-ph-side">
        <div className="tm-list-h">
          <b>Calls</b>
        </div>
        <div className="tm-ph-make">
          <label className="tm-ph-label" htmlFor={`${id}-dial`}>
            Make a call
          </label>
          <div className="tm-ph-field">
            <input id={`${id}-dial`} data-sim="calls.dial" placeholder="Type a name or number" value={num} spellCheck={false} onChange={(e) => setNum(e.target.value)}
              onKeyDown={(e) => {
                e.stopPropagation();
                if (e.key === "Enter") t.dial(id, num);
              }}
            />
            <button className="tm-ibtn" aria-label="Dial pad" title="Dial pad" data-sim="calls.dialpad" data-on={pad || undefined} onClick={() => setPad((x) => !x)}>
              <svg width="16" height="16" viewBox="0 0 20 20" aria-hidden="true">
                {[5, 10, 15].flatMap((y) => [5, 10, 15].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y - 1} r="1.4" fill="currentColor" />))}
                <circle cx="10" cy="18.4" r="1.4" fill="currentColor" />
              </svg>
            </button>
          </div>
          {pad && (
            <div className="tm-ph-pad" data-sim="calls.pad">
              {["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"].map((k) => (
                <button key={k} data-sim={`calls.key.${k}`} onClick={() => setNum((x) => x + k)}>
                  {k}
                </button>
              ))}
            </div>
          )}
          <button className="tm-btn" data-primary="true" data-sim="calls.call" onClick={() => t.dial(id, num)}>
            {TI.calls(16)} Call
          </button>
        </div>
        <div className="tm-list-sec">Speed dial</div>
        <div className="tm-list-body">
          {SPEED_DIAL.map((p) => (
            <button key={p.name} className="tm-row tm-ph-speed" data-sim={`calls.speed.${p.name}`} onClick={() => t.note(id, `Call ${p.name}`, `Speed dial rings a colleague with one click. ${NO_LINE}`)}>
              <MiniAvatar address={avatarFor(p.name)} size={28} />
              <span className="tm-row-text">
                <span className="tm-row-name">{p.name}</span>
                <span className="tm-row-prev">{p.ext}</span>
              </span>
              <span className="tm-ph-speedcall">{TI.calls(15)}</span>
            </button>
          ))}
        </div>
        <div className="tm-ph-mine">
          Your number <b>{MY_NUMBER}</b>
        </div>
      </section>
      <section className="tm-conv tm-ph-main">
        <div className="tm-conv-h tm-ph-tabs" role="tablist">
          {tabs.map((x) => (
            <button key={x.k} role="tab" aria-selected={vm.tab === x.k} className="tm-ph-tab" data-on={vm.tab === x.k || undefined} data-sim={`calls.tab.${x.k}`} onClick={() => t.callsTab(id, x.k)}>
              {x.label}
              {x.k === "voicemail" && badge > 0 && <i className="tm-ph-count">{badge}</i>}
            </button>
          ))}
        </div>
        {st.call ? (
          <CallPanel id={id} call={st.call} />
        ) : vm.tab === "history" ? (
          <div className="tm-ph-history" data-sim="calls.history">
            {callsOf(s.teams).length === 0 && <div className="tm-empty">No calls yet.</div>}
            {callsOf(s.teams).map((c) => (
              <div key={c.id} className="tm-ph-call" data-way={c.way} data-sim={`calls.item.${c.id}`}>
                <MiniAvatar address={avatarFor(c.name)} size={32} />
                <span className="tm-ph-who">
                  <b>{c.name}</b>
                  <span className="tm-muted">{[c.company, c.number].filter(Boolean).join(" · ")}</span>
                </span>
                <span className="tm-ph-what">
                  <CallWay way={c.way} />
                  {c.way === "missed" ? "Missed" : `${c.way === "in" ? "Incoming" : "Outgoing"}, ${callLength(c.seconds)}`}
                </span>
                <span className="tm-ph-when">{dayWhen(c.at, clock)}</span>
                <button className="tm-ibtn" aria-label={`Call back ${c.name}`} title="Call back" data-sim={`calls.callback.${c.id}`} onClick={() => t.dial(id, c.number)}>
                  {TI.calls(16)}
                </button>
              </div>
            ))}
          </div>
        ) : vm.tab === "voicemail" ? (
          <VoicemailTab id={id} vm={vm} />
        ) : (
          <div className="tm-ph-history" data-sim="calls.contacts">
            {TEAMS_PEOPLE.map((p) => (
              <div key={p.address} className="tm-ph-call">
                <MiniAvatar address={p.address} size={32} />
                <span className="tm-ph-who">
                  <b>{p.name}</b>
                  <span className="tm-muted">{p.title}</span>
                </span>
                <span className="tm-ph-what">{SPEED_DIAL.find((x) => x.name === p.name)?.ext ?? ""}</span>
                <span className="tm-ph-when" />
                <button className="tm-ibtn" aria-label={`Call ${p.name}`} title="Call" data-sim={`calls.contact.${p.name}`} onClick={() => t.note(id, `Call ${p.name}`, NO_LINE)}>
                  {TI.calls(16)}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function VoicemailTab({ id, vm }: { id: string; vm: NonNullable<TeamsWinState["vm"]> }) {
  const { ctl, s, clock } = useSim();
  const t = ctl.teams;
  const list = voicemailsOf(s.teams);
  const v = list.find((x) => x.id === vm.open);
  /* Playback: a real timer at normal speed. Pause keeps the place. */
  useEffect(() => {
    if (!vm.playing) return;
    let last = performance.now();
    const timer = setInterval(() => {
      const nowMs = performance.now();
      t.vmAdvance(id, (nowMs - last) / 1000);
      last = nowMs;
    }, 200);
    return () => clearInterval(timer);
  }, [vm.playing, id, t]);
  const shown = v ? linesAt(v, vm.pos) : [];
  const ended = !!v && reachedEnd(v, vm.pos);
  const transcript = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = transcript.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [shown.length]);
  return (
    <div className="tm-ph-vm">
      <div className="tm-ph-vmlist" data-sim="vm.list">
        {list.length === 0 && <div className="tm-empty">No voicemail.</div>}
        {list.map((x) => (
          <button key={x.id} className="tm-ph-vmrow" data-on={x.id === vm.open || undefined} data-unheard={!x.heard || undefined} data-sim={`vm.item.${x.id}`} onClick={() => t.openVoicemail(id, x.id)}>
            <span className="tm-ph-dot" aria-label={x.heard ? undefined : "Not played"} />
            <MiniAvatar address={avatarFor(x.name)} size={32} />
            <span className="tm-ph-who">
              <b>{x.name}</b>
              <span className="tm-muted">{[x.company, x.number].filter(Boolean).join(" · ")}</span>
            </span>
            <span className="tm-ph-vmmeta">
              <span>{dayWhen(x.at, clock)}</span>
              <span className="tm-muted">{lengthOf(x)}</span>
            </span>
          </button>
        ))}
      </div>
      {v ? (
        <div className="tm-ph-player" data-sim="vm.player" data-playing={vm.playing || undefined} data-ended={ended || undefined}>
          <div className="tm-ph-phead">
            <MiniAvatar address={avatarFor(v.name)} size={44} />
            <span className="tm-ph-who">
              <b>{v.name}</b>
              <span className="tm-muted">{[v.company, v.number].filter(Boolean).join(" · ")}</span>
              <span className="tm-muted">Left {dayWhen(v.at, clock)}</span>
            </span>
            <span className="tm-ph-pacts">
              <button className="tm-btn" data-sim={`calls.callback.${v.id}`} onClick={() => t.dial(id, v.number)}>
                {TI.calls(15)} Call back
              </button>
              <button className="tm-btn" data-sim="vm.forward" onClick={() => t.note(id, "Forward", "Forward sends the voicemail on to a colleague in Teams. When you take a message for someone, an email with the facts written out is easier for them to act on.")}>
                Forward
              </button>
              <button className="tm-btn" data-sim="vm.delete" onClick={() => t.note(id, "Delete", "Delete removes the voicemail from your phone. Keep it until the message has reached the right person, so the practice keeps it here.")}>
                Delete
              </button>
            </span>
          </div>
          <div className="tm-ph-controls">
            {vm.playing ? (
              <button className="tm-ph-play" aria-label="Pause" title="Pause" data-sim="vm.pause" onClick={() => t.vmPause(id)}>
                <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true">
                  <rect x="5" y="4" width="3.4" height="12" rx="1" fill="currentColor" />
                  <rect x="11.6" y="4" width="3.4" height="12" rx="1" fill="currentColor" />
                </svg>
              </button>
            ) : (
              <button className="tm-ph-play" aria-label={ended ? "Play again" : "Play"} title={ended ? "Play again" : "Play"} data-sim="vm.play" onClick={() => (ended ? t.vmRestart(id) : t.vmPlay(id))}>
                <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true">
                  <path d="M6 4.2v11.6L15.5 10z" fill="currentColor" />
                </svg>
              </button>
            )}
            <span className="tm-ph-time" data-sim="vm.time">
              {clockOf(vm.pos)} / {lengthOf(v)}
            </span>
            <span className="tm-ph-bar" aria-hidden="true">
              <i style={{ width: `${Math.min(100, (vm.pos / Math.max(1, v.seconds)) * 100)}%` }} />
            </span>
            <button className="tm-btn" data-sim="vm.restart" onClick={() => t.vmRestart(id)}>
              {ended ? "Play again" : "Restart"}
            </button>
          </div>
          <p className="tm-ph-hint">Read the transcript as it plays.</p>
          <div className="tm-ph-transcript" data-sim="vm.transcript" ref={transcript}>
            <b>Transcript</b>
            {shown.length === 0 && <p className="tm-muted">{vm.pos > 0 ? "..." : "Press Play to hear the message. The words show here as it plays."}</p>}
            {shown.map((l, i) => (
              <p key={i} data-sim={`vm.line.${i}`}>
                <span className="tm-ph-at">{clockOf(l.at)}</span>
                {l.text}
              </p>
            ))}
          </div>
        </div>
      ) : (
        <div className="tm-ph-player tm-ph-none">
          <p className="tm-muted">{list.length ? "Choose a voicemail to play it." : "When someone leaves you a message, it shows here."}</p>
        </div>
      )}
    </div>
  );
}

/** A call in progress: who answered, the time on the call, what each side
 *  says as it is said (there is no sound), and End call. */
function CallPanel({ id, call }: { id: string; call: NonNullable<TeamsWinState["call"]> }) {
  const { ctl, s } = useSim();
  const t = ctl.teams;
  const line = call.lineId ? s.teams.lines?.find((l) => l.id === call.lineId) : undefined;
  useEffect(() => {
    if (call.ended) return;
    let last = performance.now();
    const timer = setInterval(() => {
      const nowMs = performance.now();
      t.callAdvance(id, (nowMs - last) / 1000);
      last = nowMs;
    }, 200);
    return () => clearInterval(timer);
  }, [call.ended, id, t]);
  const said = line ? saidAt(line, call.pos) : [];
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [said.length]);
  const who = line?.name ?? call.number;
  return (
    <div className="tm-ph-player tm-ph-incall" data-sim="calls.inCall" data-ended={call.ended || undefined}>
      <div className="tm-ph-phead">
        <MiniAvatar address={avatarFor(who)} size={44} />
        <span className="tm-ph-who">
          <b>{who}</b>
          <span className="tm-muted">{[line?.company, call.number].filter(Boolean).join(" · ")}</span>
          <span className="tm-muted" data-sim="calls.inCall.time">
            {call.ended ? "They have finished. End the call when you are ready." : `On the call ${clockOf(call.pos)}`}
          </span>
        </span>
        <span className="tm-ph-pacts">
          <button className="tm-btn tm-ph-hang" data-sim="calls.hangup" onClick={() => t.hangUp(id)}>
            End call
          </button>
        </span>
      </div>
      <p className="tm-ph-hint">There is no sound on the practice computer: what each of you says shows here as the call goes on.</p>
      <div className="tm-ph-transcript" data-sim="calls.transcript" ref={box}>
        <b>On the call</b>
        {said.length === 0 && <p className="tm-muted">Ringing...</p>}
        {said.map((l, i) => (
          <p key={i} data-sim={`calls.line.${i}`} data-who={l.who}>
            <span className="tm-ph-at">{l.who === "me" ? "You" : (line?.name.split(" ")[0] ?? "Them")}</span>
            {l.text}
          </p>
        ))}
      </div>
    </div>
  );
}

function Activity({ id }: { id: string }) {
  const { ctl, s, clock } = useSim();
  const items = s.teams.chats
    .flatMap((c) => c.messages.filter((m) => m.from !== ME.address && !m.deleted && (m.mentions?.includes(ME.address) || c.unread > 0)).map((m) => ({ c, m })))
    .sort((a, b) => b.m.time - a.m.time)
    .slice(0, 12);
  return (
    <div className="tm-activity">
      <section className="tm-list" style={{ width: "100%" }}>
        <div className="tm-list-h">
          <b>Activity</b>
        </div>
        {items.length === 0 && <div className="tm-empty">You're all caught up. Mentions, replies and reactions to your messages show here.</div>}
        {items.map(({ c, m }) => (
          <button key={m.id} className="tm-row" onClick={() => ctl.teams.openChat(id, c.id)}>
            <MiniAvatar address={m.from} size={32} />
            <span className="tm-row-text">
              <span className="tm-row-top">
                <span className="tm-row-name">{nameOf(m.from)}</span>
                <span className="tm-row-time">{when(m.time, clock)}</span>
              </span>
              <span className="tm-row-prev">{m.text}</span>
            </span>
          </button>
        ))}
      </section>
    </div>
  );
}

function OneDrive() {
  const { ctl, s } = useSim();
  const docs = knownFolderId(s.fs, "Documents");
  const items = docs ? childrenOf(s.fs, docs) : [];
  return (
    <div className="tm-files tm-onedrive" data-sim="teams.onedrive">
      <h3>My files</h3>
      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>Modified</th>
            <th>Type</th>
          </tr>
        </thead>
        <tbody>
          {items.map((n) => (
            <tr key={n.id} onDoubleClick={() => ctl.openItem(n.id)}>
              <td>
                {n.kind === "folder" ? TI.folder(16) : TI.file(16)} {n.name}
              </td>
              <td>{new Date(n.modified).toLocaleDateString("en-GB")}</td>
              <td>{typeName(n)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="tm-muted">Double-click a file or folder to open it. These are the files in your Documents folder.</p>

    </div>
  );
}
