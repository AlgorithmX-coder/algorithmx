/* The Teams controller: every user-level action in the practice Teams (chat,
 * channels, status, the screen before a meeting, and everything in the
 * meeting) as a method that updates state through the pure reducers in
 * teams.ts and meeting.ts and writes the event log. No React here. */

import { getNode, knownFolderId, pathOf } from "../fs";
import type { Bounds, WmAction } from "../wm";
import type { EventInput, FileDialog, SimState, TeamsView, TeamsWinState, Toast } from "../types";
import { ME } from "../outlook/mail";
import { MIN, calOf, dismissReminder } from "../outlook/cal";
import { applyTeams, chatTitle, findChannel, nameOf, type Presence, type ReactionKind, type TChat, type TeamsAction, type TFile } from "./tmState";
import { leavingEarly, newRun, react as scriptReact, startPart, tick as scriptTick, type Act, type MeetingRun, type Share } from "./tmMeeting";
import { SCRIPTS } from "./scripts";
import { meetingChatId } from "./teamsNeeds";
import { advance as vmAdvanceBy, lineFor, markHeard } from "./voicemail";

type Get = () => SimState;
type SetS = (fn: (s: SimState) => SimState) => void;
type Emit = (e: EventInput) => void;

export interface TeamsBase {
  get: Get;
  set: SetS;
  emit: Emit;
  /** The lesson clock (message times, joining on time). */
  now: () => number;
  wm: (a: WmAction) => void;
  focusWin: (id: string) => void;
  closeWin: (id: string, force?: boolean) => void;
  closeTransient: () => void;
  openPath: (path: string) => void;
}

const VIEW_TITLE: Record<TeamsView, string> = { activity: "Activity", chat: "Chat", teams: "Teams", calendar: "Calendar", calls: "Calls", onedrive: "OneDrive" };
const MEETING_BOUNDS: Bounds = { x: 120, y: 62, w: 1040, h: 604 };
const MINI_BOUNDS: Bounds = { x: 958, y: 452, w: 310, h: 210 };

export function newTeamsWin(role: "main" | "meeting" = "main"): TeamsWinState {
  return { kind: "teams", role, view: "chat", chatId: null, chatTab: "chat", newChat: null, channelId: null, channelTab: "posts", drafts: {}, files: {}, editing: null, mention: null, replyTo: null, posting: false, undo: null, calWeek: null, calOpen: null, note: null };
}

/** What is said in the call and the reactions it gets: real time, so a reload carries on. */
const real = () => Date.now();

export type TeamsController = ReturnType<typeof createTeamsController>;

let seq = 0;

export function createTeamsController(b: TeamsBase) {
  const { get, set, emit, now } = b;

  const tmOf = (id: string) => {
    const a = get().apps[id];
    return a?.kind === "teams" ? (a as TeamsWinState) : undefined;
  };
  const patch = (id: string, fn: (t: TeamsWinState) => TeamsWinState) =>
    set((s) => {
      const a = s.apps[id];
      return a?.kind === "teams" ? { ...s, apps: { ...s.apps, [id]: fn(a as TeamsWinState) } } : s;
    });
  const mainId = () => get().wm.wins.find((w) => w.app === "teams" && tmOf(w.id)?.role === "main")?.id;
  const meetingWinId = () => get().wm.wins.find((w) => w.app === "teams" && tmOf(w.id)?.role === "meeting")?.id;
  const run = () => get().teams.meeting;

  function teamsDo(a: TeamsAction) {
    const r = applyTeams(get().teams, a);
    if (r.ok && r.teams !== get().teams) set((s) => ({ ...s, teams: r.teams }));
    return r;
  }
  const setRun = (fn: (r: MeetingRun) => MeetingRun) => set((s) => (s.teams.meeting ? { ...s, teams: { ...s.teams, meeting: fn(s.teams.meeting) } } : s));

  function note(winId: string, title: string, body: string) {
    patch(winId, (t) => ({ ...t, note: { title, body } }));
  }
  function closeNote(winId: string) {
    patch(winId, (t) => ({ ...t, note: null }));
  }

  /* ----- windows and moving around ----- */

  function open(view?: TeamsView): string {
    b.closeTransient();
    const existing = mainId();
    if (existing) {
      b.focusWin(existing);
      if (view) setView(existing, view);
      return existing;
    }
    const id = `teams-${get().wm.opened + 1}`;
    const st = { ...newTeamsWin("main"), view: view ?? "chat" };
    set((s) => ({ ...s, apps: { ...s.apps, [id]: st }, anim: { ...s.anim, [id]: "open" } }));
    b.wm({ type: "open", id, app: "teams", title: `${VIEW_TITLE[st.view]} | Microsoft Teams`, bounds: { x: 50, y: 10, w: 1180, h: 640 } });
    emit({ type: "opened", app: "teams", windowId: id });
    return id;
  }
  function setView(winId: string, view: TeamsView) {
    patch(winId, (t) => ({ ...t, view, note: null, calOpen: null }));
    b.wm({ type: "setTitle", id: winId, title: `${VIEW_TITLE[view]} | Microsoft Teams` });
    emit({ type: "teamsView", view });
    if (view === "calendar") emit({ type: "calendarOpened", app: "teams", view: "workweek" });
  }

  /* ----- chat ----- */

  function openChat(winId: string, chatId: string) {
    const c = get().teams.chats.find((x) => x.id === chatId);
    if (!c) return;
    patch(winId, (t) => ({ ...t, view: "chat", chatId, chatTab: "chat", newChat: null, editing: null, mention: null, note: null }));
    if (c.unread) teamsDo({ type: "read", chatId });
    emit({ type: "chatOpened", chatId, title: chatTitle(c), kind: c.kind });
  }
  function setChatTab(winId: string, tab: "chat" | "files" | "recap") {
    patch(winId, (t) => ({ ...t, chatTab: tab }));
    const c = get().teams.chats.find((x) => x.id === tmOf(winId)?.chatId);
    if (tab === "recap" && c) emit({ type: "recapOpened", chatId: c.id, title: chatTitle(c) });
  }
  function startNewChat(winId: string) {
    patch(winId, (t) => ({ ...t, view: "chat", chatId: null, newChat: { to: [], input: "" }, mention: null }));
  }
  function setNewInput(winId: string, input: string) {
    patch(winId, (t) => (t.newChat ? { ...t, newChat: { ...t.newChat, input } } : t));
  }
  function addTo(winId: string, address: string) {
    patch(winId, (t) => (t.newChat && !t.newChat.to.some((x) => x.toLowerCase() === address.toLowerCase()) ? { ...t, newChat: { to: [...t.newChat.to, address], input: "" } } : t.newChat ? { ...t, newChat: { ...t.newChat, input: "" } } : t));
  }
  function removeTo(winId: string, address: string) {
    patch(winId, (t) => (t.newChat ? { ...t, newChat: { ...t.newChat, to: t.newChat.to.filter((x) => x !== address) } } : t));
  }

  /** What is typed in a box. An @ followed by letters opens the people picker. */
  function setDraft(winId: string, box: string, text: string) {
    const m = /(^|\s)@([A-Za-z]*)$/.exec(text);
    patch(winId, (t) => ({ ...t, drafts: { ...t.drafts, [box]: text }, mention: m ? { box, query: m[2], index: 0 } : t.mention?.box === box ? null : t.mention }));
  }
  function setMentionIndex(winId: string, index: number) {
    patch(winId, (t) => (t.mention ? { ...t, mention: { ...t.mention, index } } : t));
  }
  function closeMention(winId: string) {
    patch(winId, (t) => ({ ...t, mention: null }));
  }
  function pickMention(winId: string, box: string, address: string) {
    const t = tmOf(winId);
    const text = t?.drafts[box] ?? "";
    const next = text.replace(/(^|\s)@([A-Za-z]*)$/, `$1@${nameOf(address)} `);
    patch(winId, (x) => ({ ...x, drafts: { ...x.drafts, [box]: next }, mention: null }));
  }

  function chatOfBox(winId: string, box: string): TChat | undefined {
    return get().teams.chats.find((c) => c.id === box);
  }

  /** Enter in a box (or the Send button). */
  function send(winId: string, box: string): boolean {
    const t = tmOf(winId);
    if (!t) return false;
    const text = (t.drafts[box] ?? "").replace(/\s+$/, "");
    const files = t.files[box] ?? [];
    if (!text.trim() && !files.length) return false;
    const clear = () => patch(winId, (x) => ({ ...x, drafts: { ...x.drafts, [box]: "" }, files: { ...x.files, [box]: [] }, mention: null }));
    if (box === "new") {
      const to = t.newChat?.to ?? [];
      if (!to.length) {
        note(winId, "Add someone first", "Type a name in the To box at the top, choose the person, then send your message.");
        return false;
      }
      const r = teamsDo({ type: "newChat", members: to, text, files, now: now() });
      if (!r.ok) return false;
      const chatId = r.ids[0];
      const c = get().teams.chats.find((x) => x.id === chatId)!;
      clear();
      patch(winId, (x) => ({ ...x, newChat: null, chatId }));
      emit({ type: "chatSent", chatId, kind: c.kind === "meeting" ? "meeting" : c.kind, to: c.members, title: chatTitle(c), text, mentions: c.messages[c.messages.length - 1]?.mentions ?? [], files: files.map((f) => f.name), newChat: true, msgId: r.ids[r.ids.length - 1] });
      return true;
    }
    if (box.startsWith("post:")) {
      const channelId = box.slice(5);
      const ch = findChannel(get().teams, channelId);
      const r = teamsDo({ type: "post", channelId, text, files, now: now() });
      if (!r.ok || !ch) return false;
      clear();
      patch(winId, (x) => ({ ...x, posting: false }));
      const post = findChannel(get().teams, channelId)?.posts.find((p) => p.id === r.ids[0]);
      emit({ type: "channelPosted", channelId, channel: ch.name, postId: r.ids[0], text, mentions: post?.mentions ?? [] });
      return true;
    }
    if (box.startsWith("reply:")) {
      const postId = box.slice(6);
      const ch = get().teams.teams.flatMap((tm) => tm.channels).find((c) => c.posts.some((p) => p.id === postId));
      if (!ch) return false;
      const r = teamsDo({ type: "reply", channelId: ch.id, postId, text, now: now() });
      if (!r.ok) return false;
      clear();
      patch(winId, (x) => ({ ...x, replyTo: null }));
      emit({ type: "channelReplied", channelId: ch.id, channel: ch.name, postId, text });
      return true;
    }
    const c = chatOfBox(winId, box);
    if (!c) return false;
    const r = teamsDo({ type: "send", chatId: c.id, text, files, now: now() });
    if (!r.ok) return false;
    clear();
    const sent = get().teams.chats.find((x) => x.id === c.id)?.messages.find((m) => m.id === r.ids[0]);
    emit({ type: "chatSent", chatId: c.id, kind: c.kind, to: c.members, title: chatTitle(c), text, mentions: sent?.mentions ?? [], files: files.map((f) => f.name), msgId: r.ids[0] });
    return true;
  }

  function startEdit(winId: string, chatId: string, msgId: string) {
    const m = get().teams.chats.find((c) => c.id === chatId)?.messages.find((x) => x.id === msgId);
    if (!m || m.from !== ME.address) return;
    patch(winId, (t) => ({ ...t, editing: { chatId, msgId, text: m.text } }));
  }
  function setEdit(winId: string, text: string) {
    patch(winId, (t) => (t.editing ? { ...t, editing: { ...t.editing, text } } : t));
  }
  function saveEdit(winId: string) {
    const e = tmOf(winId)?.editing;
    if (!e) return;
    const r = teamsDo({ type: "edit", chatId: e.chatId, msgId: e.msgId, text: e.text });
    if (!r.ok) {
      note(winId, "Can't save that", r.error ?? "");
      return;
    }
    patch(winId, (t) => ({ ...t, editing: null }));
    emit({ type: "chatEdited", chatId: e.chatId, msgId: e.msgId, text: e.text });
  }
  function cancelEdit(winId: string) {
    patch(winId, (t) => ({ ...t, editing: null }));
  }
  function deleteMsg(winId: string, chatId: string, msgId: string) {
    const r = teamsDo({ type: "delete", chatId, msgId });
    if (!r.ok) return;
    patch(winId, (t) => ({ ...t, undo: { chatId, msgId } }));
    emit({ type: "chatDeleted", chatId, msgId });
  }
  function undoDelete(winId: string) {
    const u = tmOf(winId)?.undo;
    if (!u) return;
    teamsDo({ type: "delete", chatId: u.chatId, msgId: u.msgId, undo: true });
    patch(winId, (t) => ({ ...t, undo: null }));
    emit({ type: "chatDeleted", chatId: u.chatId, msgId: u.msgId, undo: true });
  }
  function reactTo(where: { chatId?: string; channelId?: string }, msgId: string, kind: ReactionKind) {
    teamsDo({ type: "react", ...where, msgId, kind });
    emit({ type: "chatReacted", ...where, msgId, kind });
  }

  /* ----- attaching a file ----- */

  function browseToAttach(winId: string, box: string) {
    const fs = get().fs;
    const folder = knownFolderId(fs, "Documents") ?? "root";
    const fd: FileDialog = { mode: "open", purpose: { kind: "teamsAttach", winId, box }, ownerId: winId, tabId: "", folder, history: [folder], index: 0, fileName: "", type: "all", selection: null, confirm: null, error: null, renaming: null, search: "" };
    b.closeTransient();
    set((s) => ({ ...s, fileDialog: fd }));
  }
  function attachNode(winId: string, box: string, nodeId: string) {
    const fs = get().fs;
    const n = getNode(fs, nodeId);
    if (!n || n.kind !== "file") return;
    const f: TFile = { name: n.name, path: pathOf(fs, n.id), bytes: n.bytes };
    patch(winId, (t) => ({ ...t, files: { ...t.files, [box]: [...(t.files[box] ?? []), f] } }));
    emit({ type: "teamsFileAttached", name: f.name, path: f.path });
  }
  function removeFile(winId: string, box: string, name: string) {
    patch(winId, (t) => ({ ...t, files: { ...t.files, [box]: (t.files[box] ?? []).filter((f) => f.name !== name) } }));
  }

  /* ----- teams and channels ----- */

  function openChannel(winId: string, channelId: string) {
    const ch = findChannel(get().teams, channelId);
    if (!ch) return;
    patch(winId, (t) => ({ ...t, view: "teams", channelId: ch.id, channelTab: "posts", posting: false, replyTo: null, note: null }));
    if (ch.unread) teamsDo({ type: "read", channelId: ch.id });
    b.wm({ type: "setTitle", id: winId, title: `${ch.name} (Northfield Supplies) | Microsoft Teams` });
    emit({ type: "channelOpened", channelId: ch.id, name: ch.name });
  }
  function deletePost(channelId: string, postId: string) {
    const ch = findChannel(get().teams, channelId);
    const r = teamsDo({ type: "deletePost", channelId, postId });
    if (r.ok && ch) emit({ type: "channelPostDeleted", channelId, channel: ch.name, postId });
  }
  function setChannelTab(winId: string, tab: "posts" | "files") {
    patch(winId, (t) => ({ ...t, channelTab: tab }));
  }
  function startPost(winId: string, on = true) {
    patch(winId, (t) => ({ ...t, posting: on, replyTo: null }));
  }
  function openReply(winId: string, postId: string | null) {
    patch(winId, (t) => ({ ...t, replyTo: postId, posting: false }));
  }

  /* ----- status ----- */

  function setStatus(presence: Presence | "reset") {
    teamsDo({ type: "presence", presence });
    emit({ type: "statusSet", presence });
  }

  /* ----- the calendar in Teams ----- */

  function setCalWeek(winId: string, week: number | null) {
    patch(winId, (t) => ({ ...t, calWeek: week }));
  }
  function openCalEvent(winId: string, eventId: string | null) {
    patch(winId, (t) => ({ ...t, calOpen: eventId }));
    const ev = eventId ? calOf(get().mail).events.find((e) => e.id === eventId) : undefined;
    if (ev) emit({ type: "eventOpened", id: ev.id, title: ev.title });
  }

  /* ----- messages arriving ----- */

  function toast(t: Omit<Toast, "id" | "at">) {
    const x: Toast = { ...t, id: `tt${++seq}`, at: now() };
    set((s) => ({ ...s, toasts: [...s.toasts, x].slice(-3) }));
    setTimeout(() => set((s) => (s.toasts.some((y) => y.id === x.id) ? { ...s, toasts: s.toasts.filter((y) => y.id !== x.id) } : s)), 8000);
  }

  function tick() {
    const tm = get().teams;
    if (tm.pending.length) {
      const before = tm;
      const r = teamsDo({ type: "tick", now: now() });
      for (const id of r.ids) {
        const c = get().teams.chats.find((x) => x.messages.some((m) => m.id === id));
        const ch = get().teams.teams.flatMap((t) => t.channels).find((x) => x.posts.some((p) => p.replies.some((m) => m.id === id)));
        const m = c?.messages.find((x) => x.id === id) ?? ch?.posts.flatMap((p) => p.replies).find((x) => x.id === id);
        if (!m) continue;
        emit({ type: "chatReceived", ...(c ? { chatId: c.id } : {}), ...(ch ? { channelId: ch.id } : {}), from: m.from, text: m.text });
        // Read straight away when the chat is open in front of you.
        const w = mainId();
        const open = w && tmOf(w)?.chatId === c?.id && tmOf(w)?.view === "chat" && get().wm.focus === w;
        if (c && open) teamsDo({ type: "read", chatId: c.id });
        else toast({ app: "teams", title: nameOf(m.from), body: m.text, ...(c ? { chatId: c.id } : {}), ...(ch ? { channelId: ch.id } : {}) });
      }
      void before;
    }
    meetingTick();
  }
  function toastClick(id: string) {
    const t = get().toasts.find((x) => x.id === id);
    set((s) => ({ ...s, toasts: s.toasts.filter((x) => x.id !== id) }));
    if (!t) return;
    const w = open();
    if (t.chatId) openChat(w, t.chatId);
    else if (t.channelId) openChannel(w, t.channelId);
  }

  /* ----- the meeting ----- */

  function meetingTick() {
    const r0 = run();
    if (!r0 || r0.stage !== "in") return;
    const r1 = scriptTick(r0, real(), SCRIPTS);
    if (r1 === r0) return;
    set((s) => ({ ...s, teams: { ...s.teams, meeting: r1 } }));
    for (const line of r1.said.slice(r0.said.length)) emit({ type: "meetingHeard", who: line.who, text: line.text, aside: !!line.aside, chat: !!line.chat });
  }
  function act(a: Act) {
    const r0 = run();
    if (!r0) return;
    const r1 = scriptReact(r0, a, real(), SCRIPTS);
    if (r1 !== r0) {
      set((s) => ({ ...s, teams: { ...s.teams, meeting: r1 } }));
      for (const line of r1.said.slice(r0.said.length)) emit({ type: "meetingHeard", who: line.who, text: line.text, aside: !!line.aside, chat: !!line.chat });
    }
  }

  /** The meeting window: opened, or brought to the front. */
  function meetingWindow(): string {
    const existing = meetingWinId();
    const r = run();
    const title = `${r?.title ?? "Meeting"} | Microsoft Teams`;
    if (existing) {
      b.focusWin(existing);
      return existing;
    }
    const id = `teams-m${get().wm.opened + 1}`;
    set((s) => ({ ...s, apps: { ...s.apps, [id]: newTeamsWin("meeting") }, anim: { ...s.anim, [id]: "open" } }));
    // A meeting window can shrink to the small one while you share.
    b.wm({ type: "open", id, app: "teams", title, bounds: MEETING_BOUNDS, minW: 300, minH: 200 });
    emit({ type: "opened", app: "teams", windowId: id });
    return id;
  }

  /** Join on an invite, the calendar, a reminder or Teams: the screen before the call. */
  function prejoin(eventId: string, from: string) {
    b.closeTransient();
    const ev = calOf(get().mail).events.find((e) => e.id === eventId);
    const cur = run();
    if (cur && cur.eventId === eventId && cur.stage === "in") {
      meetingWindow();
      return;
    }
    if (!ev) return;
    // Joining puts the meeting's reminder away.
    set((s) => ({ ...s, mail: dismissReminder(s.mail, eventId), toasts: s.toasts.filter((x) => x.eventId !== eventId) }));
    if (!cur || cur.eventId !== eventId) {
      set((s) => ({ ...s, teams: { ...s.teams, meeting: newRun(eventId, ev.title, ev.script, ev.guest) } }));
    } else if (cur.stage === "left") {
      // Rejoin: back to the screen before the call, the meeting carries on.
      setRun((r) => ({ ...r, stage: "prejoin", pre: { ...r.pre, camera: r.camera, mic: r.mic }, panel: null, tray: false }));
    }
    meetingWindow();
    emit({ type: "meetingPrejoin", eventId, title: ev.title, from });
  }
  function prejoinSet(what: "camera" | "mic" | "audio" | "bg" | "name", value: boolean | string) {
    setRun((r) => ({ ...r, pre: { ...r.pre, [what]: value } }));
    if (what !== "name") emit({ type: "prejoinSet", what, value });
  }
  function joinNow() {
    const r = run();
    if (!r || r.stage !== "prejoin") return;
    // A guest cannot go in without a name: Join now waits for one.
    if (r.guest && !(r.pre.name ?? "").trim()) return;
    const ev = calOf(get().mail).events.find((e) => e.id === r.eventId);
    const noAudio = r.pre.audio === "none";
    const script = r.script ? SCRIPTS[r.script] : undefined;
    const firstPart = script ? Object.keys(script.parts)[0] : "";
    setRun((x) => {
      const joined: MeetingRun = { ...x, stage: "in", camera: x.pre.camera, mic: noAudio ? false : x.pre.mic, bg: x.pre.bg, joinedAt: real(), joinedClock: now(), hand: false, share: null, panel: null, tray: false };
      return joined.part ? { ...joined, cueAt: Math.max(joined.cueAt, real()) } : startPart(joined, firstPart, real() + 1200);
    });
    ensureMeetingChat();
    const minutesLate = ev ? Math.round((now() - ev.start) / MIN) : 0;
    emit({ type: "meetingJoined", eventId: r.eventId, title: r.title, camera: r.pre.camera, mic: noAudio ? false : r.pre.mic, audio: r.pre.audio, minutesLate, bg: r.pre.bg, ...(r.guest ? { name: (r.pre.name ?? "").trim() } : {}) });
  }
  function cancelPrejoin() {
    const w = meetingWinId();
    const r = run();
    if (r?.stage === "prejoin" && !r.joinedAt) set((s) => ({ ...s, teams: { ...s.teams, meeting: null } }));
    else if (r?.stage === "prejoin") setRun((x) => ({ ...x, stage: "left" }));
    if (w) b.closeWin(w, true);
  }

  function ensureMeetingChat() {
    const r = run();
    if (!r) return;
    const id = meetingChatId(r.eventId);
    if (get().teams.chats.some((c) => c.id === id)) return;
    const script = r.script ? SCRIPTS[r.script] : undefined;
    const ev = calOf(get().mail).events.find((e) => e.id === r.eventId);
    const members = script?.people ?? [ev?.organiser.address, ...(ev?.required ?? []).map((p) => p.address)].filter((x): x is string => !!x && x !== ME.address);
    const chat: TChat = { id, kind: "meeting", title: r.title, members, messages: [], unread: 0, eventId: r.eventId };
    set((s) => ({ ...s, teams: { ...s.teams, chats: [chat, ...s.teams.chats] } }));
  }
  /** Copy the meeting's chat and what was said into its chat in Teams. */
  function syncMeetingChat() {
    const r = run();
    if (!r) return;
    ensureMeetingChat();
    const id = meetingChatId(r.eventId);
    set((s) => ({
      ...s,
      teams: {
        ...s.teams,
        chats: s.teams.chats.map((c) =>
          c.id === id
            ? {
                ...c,
                messages: [...c.messages.filter((m) => !r.chat.some((x) => x.id === m.id)), ...r.chat.map((x) => ({ id: x.id, from: x.from, text: x.text, time: now() - Math.max(0, real() - x.at) }))].sort((a, b2) => a.time - b2.time),
                transcript: r.said.filter((x) => !x.chat).map((x) => ({ who: x.who, text: x.text })),
              }
            : c,
        ),
      },
    }));
  }

  function toggleMic() {
    const r = run();
    if (!r) return;
    if (r.stage === "prejoin") return prejoinSet("mic", !r.pre.mic);
    setRun((x) => ({ ...x, mic: !x.mic, mutedTalkAt: undefined }));
    emit({ type: "micToggled", on: !r.mic });
    act({ kind: "mic", on: !r.mic });
  }
  function toggleCamera() {
    const r = run();
    if (!r) return;
    if (r.stage === "prejoin") return prejoinSet("camera", !r.pre.camera);
    setRun((x) => ({ ...x, camera: !x.camera }));
    emit({ type: "cameraToggled", on: !r.camera });
  }
  function setBackground(bg: MeetingRun["bg"]) {
    const r = run();
    if (!r) return;
    if (r.stage === "prejoin") return prejoinSet("bg", bg);
    setRun((x) => ({ ...x, bg }));
  }
  /** Jordan says their line out loud (the Talk button). */
  function talk(line: string) {
    const r = run();
    if (!r || r.stage !== "in") return;
    if (!r.mic) {
      setRun((x) => ({ ...x, mutedTalkAt: real() }));
      emit({ type: "meetingSpoke", muted: true, line });
      return;
    }
    setRun((x) => ({ ...x, talkingAt: real(), mutedTalkAt: undefined }));
    emit({ type: "meetingSpoke", muted: false, line });
    act({ kind: "speak", muted: false, line });
    // Your hand goes down by itself once you have spoken.
    if (run()?.hand) {
      setRun((x) => ({ ...x, hand: false }));
      emit({ type: "handLowered" });
    }
  }
  function dismissMuted() {
    setRun((x) => ({ ...x, mutedTalkAt: undefined }));
  }

  function setTray(open: boolean) {
    const r = run();
    if (!r || r.stage !== "in") return;
    setRun((x) => ({ ...x, tray: open }));
    if (open) emit({ type: "shareTrayOpened" });
  }
  function setSound(on: boolean) {
    setRun((x) => ({ ...x, share: x.share ? { ...x.share, sound: on } : x.share, pre: x.pre }));
    soundPref = on;
  }
  let soundPref = false;
  const getSoundPref = () => soundPref;
  function setSoundPref(on: boolean) {
    soundPref = on;
  }

  function shrink(on: boolean) {
    const w = meetingWinId();
    if (!w) return;
    patch(w, (t) => ({ ...t, mini: on }));
    b.wm({ type: "resize", id: w, bounds: on ? MINI_BOUNDS : MEETING_BOUNDS });
  }

  function startShare(share: Share) {
    const r = run();
    if (!r || r.stage !== "in") return;
    setRun((x) => ({ ...x, share, tray: false }));
    emit({ type: "shareStarted", kind: share.kind, ...(share.windowId ? { windowId: share.windowId } : {}), title: share.title, ...(share.app ? { app: share.app } : {}), sound: share.sound });
    shrink(true);
    if (share.windowId) b.focusWin(share.windowId);
    act({ kind: "share", share });
  }
  function shareScreen() {
    startShare({ kind: "screen", title: "Screen 1", sound: soundPref });
  }
  function shareWindow(windowId: string) {
    const w = get().wm.wins.find((x) => x.id === windowId);
    if (!w) return;
    const app = w.app === "app" ? w.appKey ?? "app" : w.app;
    startShare({ kind: "window", windowId, title: w.title, app, sound: soundPref });
  }
  function stopShare() {
    const r = run();
    if (!r?.share) return;
    const title = r.share.title;
    setRun((x) => ({ ...x, share: null }));
    emit({ type: "shareStopped", title });
    shrink(false);
    const w = meetingWinId();
    if (w) b.focusWin(w);
    act({ kind: "stopShare" });
  }
  /** Back to the full meeting window from the small one. */
  function expand() {
    shrink(false);
    const w = meetingWinId();
    if (w) b.focusWin(w);
  }

  function toggleHand() {
    const r = run();
    if (!r || r.stage !== "in") return;
    setRun((x) => ({ ...x, hand: !x.hand }));
    emit({ type: r.hand ? "handLowered" : "handRaised" });
    act({ kind: "hand", up: !r.hand });
  }
  function meetingReact(kind: string) {
    const r = run();
    if (!r || r.stage !== "in") return;
    setRun((x) => ({ ...x, reactions: [...x.reactions, { id: `r${x.nextId}`, kind, by: ME.address, at: real() }], nextId: x.nextId + 1 }));
    emit({ type: "meetingReacted", kind });
  }
  function setPanel(panel: "chat" | "people" | null) {
    const r = run();
    if (!r) return;
    const next = r.panel === panel ? null : panel;
    setRun((x) => ({ ...x, panel: next }));
    emit({ type: "meetingPanel", panel: next });
    if (next === "people") act({ kind: "people" });
  }
  function setCaptions(on: boolean) {
    setRun((x) => ({ ...x, captions: on }));
    emit({ type: "captionsToggled", on });
  }
  function setMeetingView(view: "gallery" | "speaker") {
    setRun((x) => ({ ...x, view }));
    emit({ type: "meetingView", view });
  }
  function meetingChat(text: string) {
    const r = run();
    const t = text.replace(/\s+$/, "");
    if (!r || !t.trim()) return;
    setRun((x) => ({ ...x, chat: [...x.chat, { id: `mc${x.nextId}`, from: ME.address, text: t, at: real() }], nextId: x.nextId + 1 }));
    emit({ type: "meetingChatSent", text: t });
    act({ kind: "chat", text: t });
  }

  function leave(how: "leave" | "close" = "leave") {
    const r = run();
    if (!r || r.stage !== "in") return;
    const early = leavingEarly(r, SCRIPTS);
    if (r.share) stopShare();
    act({ kind: "leave" });
    setRun((x) => ({ ...x, stage: "left", share: null, tray: false, panel: null, hand: false, leftEarly: early }));
    syncMeetingChat();
    emit({ type: "meetingLeft", eventId: r.eventId, early, how });
    const w = meetingWinId();
    if (w) {
      patch(w, (t) => ({ ...t, mini: false }));
      b.wm({ type: "resize", id: w, bounds: MEETING_BOUNDS });
    }
  }
  /** The meeting window's X: leaves the call first, as Teams does. */
  function closingMeetingWindow() {
    const r = run();
    if (r?.stage === "in") leave("close");
    else if (r?.stage === "prejoin" && !r.joinedAt) set((s) => ({ ...s, teams: { ...s.teams, meeting: null } }));
  }
  function rejoin() {
    const r = run();
    if (!r) return;
    prejoin(r.eventId, "rejoin");
  }

  /** After a reload: the meeting window comes back if Jordan was in a call. */
  function restoreMeeting() {
    const r = run();
    if (!r || r.stage === "left") return;
    // A share of a window that is gone after the reload stops; Excel's windows come back with new ids.
    if (r.share?.kind === "window") {
      const w = get().wm.wins.find((x) => x.id === r.share!.windowId) ?? get().wm.wins.find((x) => x.title === r.share!.title);
      if (!w) setRun((x) => ({ ...x, share: null }));
      else if (w.id !== r.share.windowId) setRun((x) => ({ ...x, share: x.share ? { ...x.share, windowId: w.id } : null }));
    }
    meetingWindow();
    if (run()?.share) shrink(true);
  }

  /* ----- Calls: the desk phone and its voicemail ----- */

  type VmView = NonNullable<TeamsWinState["vm"]>;
  const vmOf = (winId: string): VmView => tmOf(winId)?.vm ?? { tab: "history", open: null, playing: false, pos: 0 };
  const patchVm = (winId: string, fn: (v: VmView) => VmView) => patch(winId, (t) => ({ ...t, vm: fn(t.vm ?? { tab: "history", open: null, playing: false, pos: 0 }) }));
  const voicemail = (id: string | null) => (id ? get().teams.voicemails?.find((v) => v.id === id) : undefined);

  function callsTab(winId: string, tab: VmView["tab"]) {
    patchVm(winId, (v) => ({ ...v, tab, playing: false }));
  }
  /** Choose a voicemail in the list: the player shows it, ready to play. */
  function openVoicemail(winId: string, id: string) {
    const v = voicemail(id);
    if (!v) return;
    patchVm(winId, (x) => ({ ...x, tab: "voicemail", open: id, playing: false, pos: 0 }));
    emit({ type: "voicemailOpened", id, name: v.name });
  }
  function vmPlay(winId: string) {
    const x = vmOf(winId);
    const v = voicemail(x.open);
    if (!v) return;
    const from = x.pos >= v.seconds ? 0 : x.pos;
    patchVm(winId, (y) => ({ ...y, playing: true, pos: from }));
    emit({ type: "voicemailPlayed", id: v.id, name: v.name, number: v.number });
  }
  function vmPause(winId: string) {
    patchVm(winId, (y) => ({ ...y, playing: false }));
  }
  /** Back to the start and play again. */
  function vmRestart(winId: string) {
    patchVm(winId, (y) => ({ ...y, pos: 0 }));
    vmPlay(winId);
  }
  /** Playback moves on (the window's timer, or "Do it for me" hurrying it). */
  function vmAdvance(winId: string, dt: number) {
    const x = vmOf(winId);
    const v = voicemail(x.open);
    if (!v || !x.playing) return;
    const r = vmAdvanceBy(v, x.pos, dt);
    patchVm(winId, (y) => ({ ...y, pos: r.pos, playing: !r.ended }));
    if (r.ended) {
      set((s) => ({ ...s, teams: markHeard(s.teams, v.id) }));
      emit({ type: "voicemailHeard", id: v.id, name: v.name, number: v.number });
    }
  }

  /* ----- Calls: ringing a number ----- */

  function setDial(winId: string, text: string) {
    patch(winId, (t) => ({ ...t, dial: text }));
  }
  /** Ring a number from the desk phone. A number the practice knows is
   *  answered, and the call plays with its words on screen; any other
   *  rings out with the card saying the practice has no phone line. */
  function dial(winId: string, number: string) {
    const n = number.trim();
    if (!n) return note(winId, "Call", "Type a number first, or choose someone from Speed dial.");
    if (tmOf(winId)?.call && !tmOf(winId)!.call!.ended) return;
    const line = lineFor(get().teams, n);
    emit({ type: "callPlaced", number: n, ...(line ? { lineId: line.id, name: line.name } : {}) });
    if (!line) return note(winId, "Call", `Calling ${n}: nobody answers on the practice computer. At work, this button rings the number from your desk phone or headset.`);
    patch(winId, (t) => ({ ...t, dial: n, call: { number: n, lineId: line.id, pos: 0, ended: false }, vm: { ...(t.vm ?? { tab: "history", open: null, playing: false, pos: 0 }), playing: false } }));
  }
  /** The call moves on (the window's timer, or "Do it for me" hurrying it). */
  function callAdvance(winId: string, dt: number) {
    const c = tmOf(winId)?.call;
    if (!c || c.ended || !c.lineId) return;
    const line = get().teams.lines?.find((l) => l.id === c.lineId);
    if (!line) return;
    const pos = Math.min(line.seconds, c.pos + dt);
    const ended = pos >= line.seconds;
    patch(winId, (t) => ({ ...t, call: t.call && { ...t.call, pos, ended } }));
    if (ended) emit({ type: "callHeard", number: c.number, lineId: line.id, name: line.name });
  }
  /** End call: it goes in the History. */
  function hangUp(winId: string) {
    const c = tmOf(winId)?.call;
    if (!c) return;
    const line = c.lineId ? get().teams.lines?.find((l) => l.id === c.lineId) : undefined;
    const seconds = Math.round(c.pos);
    patch(winId, (t) => ({ ...t, call: undefined, dial: "" }));
    set((s) => ({ ...s, teams: { ...s.teams, calls: [...(s.teams.calls ?? []), { id: `call-out-${now()}`, name: line?.name ?? c.number, company: line?.company, number: c.number, at: now(), way: "out" as const, seconds }] } }));
    emit({ type: "callEnded", number: c.number, ...(c.lineId ? { lineId: c.lineId } : {}), seconds });
  }

  return {
    setDial,
    dial,
    callAdvance,
    hangUp,
    callsTab,
    openVoicemail,
    vmPlay,
    vmPause,
    vmRestart,
    vmAdvance,
    tmOf,
    mainId,
    meetingWinId,
    open,
    setView,
    note,
    closeNote,
    openChat,
    setChatTab,
    startNewChat,
    setNewInput,
    addTo,
    removeTo,
    setDraft,
    setMentionIndex,
    closeMention,
    pickMention,
    send,
    startEdit,
    setEdit,
    saveEdit,
    cancelEdit,
    deleteMsg,
    undoDelete,
    reactTo,
    browseToAttach,
    attachNode,
    removeFile,
    openChannel,
    deletePost,
    setChannelTab,
    startPost,
    openReply,
    setStatus,
    setCalWeek,
    openCalEvent,
    openPath: b.openPath,
    tick,
    toastClick,
    prejoin,
    prejoinSet,
    joinNow,
    cancelPrejoin,
    toggleMic,
    toggleCamera,
    setBackground,
    talk,
    dismissMuted,
    setTray,
    setSound,
    getSoundPref,
    setSoundPref,
    shareScreen,
    shareWindow,
    stopShare,
    expand,
    toggleHand,
    meetingReact,
    setPanel,
    setCaptions,
    setMeetingView,
    meetingChat,
    leave,
    closingMeetingWindow,
    rejoin,
    restoreMeeting,
    meetingTick,
  };
}
