/* What Teams knows on the practice computer: Jordan's status, the chats
 * (one to one, groups and meeting chats), the Northfield Supplies team and
 * its channels, colleagues' seeded answers, and the meeting Jordan is in.
 * The people are the same Northfield cast Outlook has. Pure: no React, no
 * DOM, no clock (callers pass `now`). Safe to import from the checks. */

import { MAIL_PEOPLE as P } from "../seed";
import { ME, type Person } from "../outlook/mail";
import { storyShift } from "../outlook/storyTimes";
import { splitPending, unchanged } from "../stepMark";
import type { MeetingRun } from "./tmMeeting";

export type Presence = "available" | "busy" | "dnd" | "brb" | "away" | "offline" | "meeting";

export const PRESENCE_LABEL: Record<Presence, string> = {
  available: "Available",
  busy: "Busy",
  dnd: "Do not disturb",
  brb: "Be right back",
  away: "Appear away",
  offline: "Appear offline",
  meeting: "In a meeting",
};

export interface TeamsPerson extends Person {
  /** The portrait file id (public/desk-ready/v2/people/<id>.webp). */
  photo?: string;
  title: string;
  presence: Presence;
}

/** The people Teams shows, from the Northfield cast. */
export const TEAMS_PEOPLE: TeamsPerson[] = [
  { ...P.daniel, photo: "daniel-okafor", title: "Office Manager", presence: "available" },
  { ...P.sarah, photo: "sarah-patel", title: "Warehouse Supervisor", presence: "available" },
  { ...P.priya, photo: "priya-shah", title: "Accounts", presence: "busy" },
  { ...P.emma, photo: "emma-clarke", title: "HR Advisor", presence: "away" },
  { ...P.tom, photo: "tom-hale", title: "Account Manager, Harlow Packaging (External)", presence: "available" },
];

/** People from other firms who only meet Jordan in a call (Module 13's
 *  interviewer, who has the same practice portrait as Tom). Not in Northfield's lists. */
export const GUEST_PEOPLE: TeamsPerson[] = [{ name: "Neil Barton", address: "neil.barton@marloweproperty.example", photo: "tom-hale", title: "Office Manager, Marlowe Property Services (External)", presence: "available" }];

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
export const personOf = (address: string): TeamsPerson | Person => TEAMS_PEOPLE.find((p) => same(p.address, address)) ?? GUEST_PEOPLE.find((p) => same(p.address, address)) ?? (same(address, ME.address) ? { ...ME } : { name: address, address });
export const nameOf = (address: string) => personOf(address).name;
export const firstName = (address: string) => nameOf(address).split(" ")[0];

export type ReactionKind = "like" | "heart" | "laugh" | "surprised" | "sad" | "angry";
export const REACTIONS: { kind: ReactionKind; label: string }[] = [
  { kind: "like", label: "Like" },
  { kind: "heart", label: "Heart" },
  { kind: "laugh", label: "Laugh" },
  { kind: "surprised", label: "Surprised" },
  { kind: "sad", label: "Sad" },
  { kind: "angry", label: "Angry" },
];

export interface TFile {
  name: string;
  /** Where it is on the practice computer. */
  path?: string;
  bytes?: number;
}

export interface TMessage {
  id: string;
  from: string;
  text: string;
  time: number;
  edited?: boolean;
  deleted?: boolean;
  reactions?: { kind: ReactionKind; by: string[] }[];
  /** Addresses @mentioned. */
  mentions?: string[];
  files?: TFile[];
}

export interface TChat {
  id: string;
  kind: "one" | "group" | "meeting";
  /** Group and meeting chats have a name. */
  title?: string;
  /** Everyone in it but Jordan. */
  members: string[];
  messages: TMessage[];
  unread: number;
  /** A meeting chat's meeting. */
  eventId?: string;
  /** A meeting chat's transcript, once the meeting has happened. */
  transcript?: { who: string; text: string }[];
}

export interface TPost extends TMessage {
  subject?: string;
  replies: TMessage[];
}

export interface TChannel {
  id: string;
  name: string;
  posts: TPost[];
  unread: number;
}

export interface TTeam {
  id: string;
  name: string;
  channels: TChannel[];
  /** The Files tab: shared files, by their place on the practice computer. */
  files: TFile[];
  /** A team with its own SharePoint library (the file system path of it):
   * each channel's Shared tab is that channel's folder in the library. */
  library?: string;
  /** Two letters on the team's tile. */
  tile?: string;
}

/** A colleague who answers: when Jordan's message matches, `reply` arrives
 * `delayMs` later in the same chat (or as a reply to the post). */
export interface ChatRule {
  id: string;
  when: {
    /** A chat id, or a person's address for their one-to-one chat. */
    chat?: string;
    /** A channel id (a new post or a reply in it). */
    channel?: string;
    /** Any of these words, without case. */
    any?: string[];
  };
  delayMs: number;
  reply: { from: string; text: string };
  /** Answer only once (default). */
  once?: boolean;
  fired?: number;
}

export interface TPending {
  ruleId: string;
  dueAt: number;
  chatId?: string;
  channelId?: string;
  postId?: string;
  msg: TMessage;
  /** The lesson step it was sent on (see stepMark.ts). */
  step?: string;
}

/** A voicemail left on Jordan's desk phone (Teams Phone). There is no
 * sound in the practice course: the transcript shows line by line as it plays. */
export interface Voicemail {
  id: string;
  name: string;
  company?: string;
  number: string;
  /** When it was left (ms). */
  at: number;
  /** How long the message is (seconds). */
  seconds: number;
  /** The transcript: each line shows once playback passes `at` seconds. */
  lines: { at: number; text: string }[];
  /** Played to the end at least once. */
  heard: boolean;
}

/** One call in the desk phone's History. */
export interface CallRecord {
  id: string;
  name: string;
  company?: string;
  number: string;
  at: number;
  way: "in" | "out" | "missed";
  seconds: number;
}

/** Someone the desk phone really reaches on this practice computer: ringing
 * the number plays the call, its words shown line by line as it goes.
 * "me" lines are what Jordan says, scripted. */
export interface PhoneLine {
  id: string;
  /** As written: "01632 960 552". Matched on the digits only. */
  number: string;
  name: string;
  company?: string;
  seconds: number;
  lines: { at: number; who: "them" | "me"; text: string }[];
}

export interface TeamsState {
  v: 1;
  me: { presence: Presence; auto: boolean };
  chats: TChat[];
  teams: TTeam[];
  rules: ChatRule[];
  pending: TPending[];
  nextId: number;
  meeting: MeetingRun | null;
  /** The desk phone: voicemails and call history. */
  voicemails?: Voicemail[];
  calls?: CallRecord[];
  /** Numbers that answer when rung. */
  lines?: PhoneLine[];
}

/* ---------- the Northfield team ---------- */

export const TEAM_ID = "team-northfield";

export function emptyTeams(): TeamsState {
  return { v: 1, me: { presence: "available", auto: true }, chats: [], teams: [], rules: [], pending: [], nextId: 1, meeting: null };
}

/** Jordan's Teams on day one: a few chats and the Northfield Supplies team. */
export function northfieldTeams(now: number): TeamsState {
  const ago = (m: number) => now - m * 60_000;
  const day = (d: number, h: number, m = 0) => {
    const x = new Date(now);
    return new Date(x.getFullYear(), x.getMonth(), x.getDate() - d, h, m).getTime();
  };
  return {
    ...emptyTeams(),
    chats: [
      {
        id: "chat-daniel",
        kind: "one",
        members: [P.daniel.address],
        unread: 0,
        messages: [
          { id: "d1", from: P.daniel.address, text: "Welcome aboard, Jordan! Shout here if you need anything. Teams is quickest for quick questions.", time: day(2, 9, 5) },
          { id: "d2", from: ME.address, text: "Thanks Daniel, will do.", time: day(2, 9, 12) },
        ],
      },
      { id: "chat-sarah", kind: "one", members: [P.sarah.address], unread: 0, messages: [{ id: "s1", from: P.sarah.address, text: "I've put you down for order desk shadowing tomorrow afternoon. See you at 2.", time: day(1, 14, 40) }] },
      { id: "chat-priya", kind: "one", members: [P.priya.address], unread: 0, messages: [{ id: "p1", from: P.priya.address, text: "Hi! I'm on extension 405 if you need me for anything invoice-y.", time: day(2, 11, 2) }] },
      { id: "chat-emma", kind: "one", members: [P.emma.address], unread: 0, messages: [{ id: "e1", from: P.emma.address, text: "Hi Jordan, your induction pack is on its way. Any questions about holidays or pay, message me here.", time: day(1, 10, 20) }] },
      {
        id: "chat-office",
        kind: "group",
        title: "Office team",
        members: [P.daniel.address, P.sarah.address, P.priya.address, P.emma.address],
        unread: 0,
        messages: [
          { id: "o1", from: P.emma.address, text: "Cake in the kitchen for Sarah's birthday!", time: day(1, 15, 2) },
          { id: "o2", from: P.sarah.address, text: "Thank you all, help yourselves.", time: day(1, 15, 9), reactions: [{ kind: "heart", by: [P.daniel.address, P.priya.address] }] },
        ],
      },
    ],
    teams: [
      {
        id: TEAM_ID,
        name: "Northfield Supplies",
        files: [
          { name: "Rota 2026.xlsx", path: "Documents/Rotas/Rota 2026.xlsx" },
          { name: "Delivery log.xlsx", path: "Documents/Deliveries/Delivery log.xlsx" },
          { name: "Stock November.xlsx", path: "Documents/Stock/Stock November.xlsx" },
          { name: "Customer contacts.xlsx", path: "Documents/Customer contacts.xlsx" },
        ],
        channels: [
          {
            id: "ch-general",
            name: "General",
            unread: 0,
            posts: [
              { id: "g1", from: P.daniel.address, subject: "Welcome Jordan", text: "Please welcome Jordan Miles, our new office administrator, who started this week.", time: day(2, 9, 0), replies: [{ id: "g1r1", from: P.priya.address, text: "Welcome Jordan!", time: day(2, 9, 20) }], reactions: [{ kind: "like", by: [P.sarah.address, P.emma.address] }] },
              { id: "g2", from: P.emma.address, text: "Reminder: Christmas holiday requests to me by Friday, please.", time: day(1, 16, 30), replies: [] },
            ],
          },
          {
            id: "ch-deliveries",
            name: "Deliveries",
            unread: 0,
            posts: [
              { id: "dl1", from: P.sarah.address, text: "Kent Flour Mills are delivering 40 sacks on Thursday between 07:00 and 09:00. Please keep the side door clear.", time: day(1, 11, 25), replies: [{ id: "dl1r1", from: P.daniel.address, text: "Thanks Sarah.", time: day(1, 11, 40) }] },
              { id: "dl2", from: P.daniel.address, text: "Van 2 is booked in for its tyres on Thursday, so Van 1 does all the drops that day.", time: ago(120), replies: [] },
            ],
          },
          { id: "ch-warehouse", name: "Warehouse", unread: 0, posts: [{ id: "w1", from: P.sarah.address, text: "Bay C recount is done and on the stock sheet.", time: day(1, 8, 40), replies: [] }] },
        ],
      },
    ],
  };
}

/* ---------- reading ---------- */

export const unreadChats = (t: TeamsState) => t.chats.reduce((n, c) => n + (c.unread > 0 ? 1 : 0), 0);
export const unreadChannels = (t: TeamsState) => t.teams.reduce((n, tm) => n + tm.channels.reduce((k, c) => k + (c.unread > 0 ? 1 : 0), 0), 0);

/** The one-to-one chat with someone, if there is one. */
export const chatWith = (t: TeamsState, address: string) => t.chats.find((c) => c.kind === "one" && c.members.length === 1 && same(c.members[0], address));

export const chatTitle = (c: TChat) => c.title ?? c.members.map((a) => (c.kind === "one" ? nameOf(a) : firstName(a))).join(", ");

export const lastTime = (c: TChat) => c.messages[c.messages.length - 1]?.time ?? 0;

/** Chats newest first, as the chat list shows them. */
export const sortedChats = (t: TeamsState) => [...t.chats].sort((a, b) => lastTime(b) - lastTime(a));

export function findChannel(t: TeamsState, idOrName: string): TChannel | undefined {
  for (const tm of t.teams) for (const c of tm.channels) if (c.id === idOrName || c.name.toLowerCase() === idOrName.toLowerCase()) return c;
  return undefined;
}

/** People Jordan can start a chat with: names or addresses starting with what is typed. */
export function suggestPeople(query: string, exclude: string[] = []): TeamsPerson[] {
  const q = query.trim().toLowerCase().replace(/^@/, "");
  if (!q) return [];
  return TEAMS_PEOPLE.filter((p) => !exclude.some((x) => same(x, p.address))).filter((p) => p.name.toLowerCase().startsWith(q) || p.name.toLowerCase().split(/\s+/).some((w) => w.startsWith(q)) || p.address.toLowerCase().startsWith(q));
}

/** Names mentioned in a message ("@Sarah Patel" or "@Sarah"). */
export function mentionsIn(text: string, people: string[]): string[] {
  const out: string[] = [];
  for (const a of people) {
    const n = nameOf(a);
    const first = n.split(" ")[0];
    const re = new RegExp(`@(${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}|${first})\\b`, "i");
    if (re.test(text)) out.push(a);
  }
  return out;
}

/* ---------- the reducer ---------- */

export type TeamsAction =
  | { type: "send"; chatId: string; text: string; files?: TFile[]; now: number }
  | { type: "newChat"; members: string[]; text: string; files?: TFile[]; now: number; title?: string }
  | { type: "edit"; chatId: string; msgId: string; text: string }
  | { type: "delete"; chatId: string; msgId: string; undo?: boolean }
  | { type: "react"; chatId?: string; channelId?: string; msgId: string; kind: ReactionKind }
  | { type: "post"; channelId: string; text: string; subject?: string; files?: TFile[]; now: number }
  | { type: "reply"; channelId: string; postId: string; text: string; now: number }
  | { type: "deletePost"; channelId: string; postId: string }
  | { type: "read"; chatId?: string; channelId?: string }
  | { type: "presence"; presence: Presence | "reset" }
  | { type: "tick"; now: number }
  | { type: "meeting"; run: MeetingRun | null };

export interface TeamsResult {
  teams: TeamsState;
  ok: boolean;
  error?: string;
  /** Ids made or touched (the new chat, the message, the delivered answers). */
  ids: string[];
}

const fail = (teams: TeamsState, error: string): TeamsResult => ({ teams, ok: false, error, ids: [] });

const patchChat = (t: TeamsState, id: string, fn: (c: TChat) => TChat): TeamsState => ({ ...t, chats: t.chats.map((c) => (c.id === id ? fn(c) : c)) });
const patchChannel = (t: TeamsState, id: string, fn: (c: TChannel) => TChannel): TeamsState => ({ ...t, teams: t.teams.map((tm) => ({ ...tm, channels: tm.channels.map((c) => (c.id === id ? fn(c) : c)) })) });

/** Which seeded answers a message sets off. */
function fire(t: TeamsState, where: { chat?: TChat; channelId?: string; postId?: string }, text: string, now: number): TeamsState {
  let rules = t.rules;
  const pending = [...t.pending];
  let nextId = t.nextId;
  for (const r of t.rules) {
    if (r.once !== false && r.fired) continue;
    const w = r.when;
    if (w.chat && (!where.chat || !(where.chat.id === w.chat || (where.chat.kind === "one" && same(where.chat.members[0], w.chat))))) continue;
    if (w.channel && where.channelId !== w.channel) continue;
    if (!w.chat && !w.channel) continue;
    if (w.any?.length && !w.any.some((x) => text.toLowerCase().includes(x.toLowerCase()))) continue;
    rules = rules.map((x) => (x.id === r.id ? { ...x, fired: now } : x));
    pending.push({ ruleId: r.id, dueAt: now + r.delayMs, chatId: where.chat?.id, channelId: where.channelId, postId: where.postId, msg: { id: `tm${nextId++}`, from: r.reply.from, text: r.reply.text, time: 0 } });
  }
  return { ...t, rules, pending, nextId };
}

export function applyTeams(t: TeamsState, a: TeamsAction): TeamsResult {
  switch (a.type) {
    case "send": {
      const c = t.chats.find((x) => x.id === a.chatId);
      if (!c) return fail(t, "That chat can't be found.");
      if (!a.text.trim() && !a.files?.length) return fail(t, "Type a message first.");
      const id = `tm${t.nextId}`;
      const m: TMessage = { id, from: ME.address, text: a.text.replace(/\s+$/, ""), time: a.now, mentions: mentionsIn(a.text, c.members), ...(a.files?.length ? { files: a.files } : {}) };
      let teams = patchChat({ ...t, nextId: t.nextId + 1 }, c.id, (x) => ({ ...x, messages: [...x.messages, m], unread: 0 }));
      teams = fire(teams, { chat: c }, a.text, a.now);
      return { teams, ok: true, ids: [id] };
    }
    case "newChat": {
      const members = a.members.filter((m, i) => !same(m, ME.address) && a.members.findIndex((x) => same(x, m)) === i);
      if (!members.length) return fail(t, "Add a name in the To box.");
      const existing = members.length === 1 ? chatWith(t, members[0]) : t.chats.find((c) => c.kind === "group" && c.members.length === members.length && members.every((m) => c.members.some((x) => same(x, m))));
      if (existing) {
        const r = applyTeams(t, { type: "send", chatId: existing.id, text: a.text, files: a.files, now: a.now });
        return { ...r, ids: [existing.id, ...r.ids] };
      }
      const id = `chat-${t.nextId}`;
      const chat: TChat = { id, kind: members.length === 1 ? "one" : "group", ...(a.title ? { title: a.title } : {}), members, messages: [], unread: 0 };
      const r = applyTeams({ ...t, nextId: t.nextId + 1, chats: [chat, ...t.chats] }, { type: "send", chatId: id, text: a.text, files: a.files, now: a.now });
      return { ...r, ids: [id, ...r.ids] };
    }
    case "edit": {
      const c = t.chats.find((x) => x.id === a.chatId);
      const m = c?.messages.find((x) => x.id === a.msgId);
      if (!c || !m) return fail(t, "That message can't be found.");
      if (!same(m.from, ME.address)) return fail(t, "You can only edit your own messages.");
      if (!a.text.trim()) return fail(t, "A message can't be empty. Delete it instead.");
      return { teams: patchChat(t, c.id, (x) => ({ ...x, messages: x.messages.map((y) => (y.id === m.id ? { ...y, text: a.text, edited: true, mentions: mentionsIn(a.text, c.members) } : y)) })), ok: true, ids: [m.id] };
    }
    case "delete": {
      const c = t.chats.find((x) => x.id === a.chatId);
      const m = c?.messages.find((x) => x.id === a.msgId);
      if (!c || !m) return fail(t, "That message can't be found.");
      if (!same(m.from, ME.address)) return fail(t, "You can only delete your own messages.");
      return { teams: patchChat(t, c.id, (x) => ({ ...x, messages: x.messages.map((y) => (y.id === m.id ? { ...y, deleted: !a.undo } : y)) })), ok: true, ids: [m.id] };
    }
    case "react": {
      const toggle = (rs: TMessage["reactions"] = []) => {
        const have = rs.find((r) => r.kind === a.kind);
        const mine = have?.by.some((b) => same(b, ME.address));
        const next = have ? rs.map((r) => (r.kind === a.kind ? { ...r, by: mine ? r.by.filter((b) => !same(b, ME.address)) : [...r.by, ME.address] } : r)) : [...rs, { kind: a.kind, by: [ME.address] }];
        return next.filter((r) => r.by.length);
      };
      if (a.chatId) return { teams: patchChat(t, a.chatId, (c) => ({ ...c, messages: c.messages.map((m) => (m.id === a.msgId ? { ...m, reactions: toggle(m.reactions) } : m)) })), ok: true, ids: [a.msgId] };
      if (a.channelId)
        return {
          teams: patchChannel(t, a.channelId, (c) => ({ ...c, posts: c.posts.map((p) => (p.id === a.msgId ? { ...p, reactions: toggle(p.reactions) } : { ...p, replies: p.replies.map((r) => (r.id === a.msgId ? { ...r, reactions: toggle(r.reactions) } : r)) })) })),
          ok: true,
          ids: [a.msgId],
        };
      return fail(t, "Nothing to react to.");
    }
    case "post": {
      const ch = findChannel(t, a.channelId);
      if (!ch) return fail(t, "That channel can't be found.");
      if (!a.text.trim()) return fail(t, "Type your post first.");
      const id = `tp${t.nextId}`;
      const p: TPost = { id, from: ME.address, text: a.text.replace(/\s+$/, ""), time: a.now, replies: [], mentions: mentionsIn(a.text, TEAMS_PEOPLE.map((x) => x.address)), ...(a.subject?.trim() ? { subject: a.subject.trim() } : {}), ...(a.files?.length ? { files: a.files } : {}) };
      let teams = patchChannel({ ...t, nextId: t.nextId + 1 }, ch.id, (c) => ({ ...c, posts: [...c.posts, p], unread: 0 }));
      teams = fire(teams, { channelId: ch.id, postId: id }, a.text, a.now);
      return { teams, ok: true, ids: [id] };
    }
    case "reply": {
      const ch = findChannel(t, a.channelId);
      const post = ch?.posts.find((p) => p.id === a.postId);
      if (!ch || !post) return fail(t, "That post can't be found.");
      if (!a.text.trim()) return fail(t, "Type your reply first.");
      const id = `tm${t.nextId}`;
      const r: TMessage = { id, from: ME.address, text: a.text.replace(/\s+$/, ""), time: a.now, mentions: mentionsIn(a.text, TEAMS_PEOPLE.map((x) => x.address)) };
      let teams = patchChannel({ ...t, nextId: t.nextId + 1 }, ch.id, (c) => ({ ...c, posts: c.posts.map((p) => (p.id === post.id ? { ...p, replies: [...p.replies, r] } : p)) }));
      teams = fire(teams, { channelId: ch.id, postId: post.id }, a.text, a.now);
      return { teams, ok: true, ids: [id] };
    }
    case "deletePost": {
      const ch = findChannel(t, a.channelId);
      const post = ch?.posts.find((x) => x.id === a.postId);
      if (!ch || !post) return fail(t, "That post can't be found.");
      if (!same(post.from, ME.address)) return fail(t, "You can only delete your own posts.");
      return { teams: patchChannel(t, ch.id, (c) => ({ ...c, posts: c.posts.map((x) => (x.id === post.id ? { ...x, deleted: true } : x)) })), ok: true, ids: [post.id] };
    }
    case "read":
      if (a.chatId) return { teams: patchChat(t, a.chatId, (c) => (c.unread ? { ...c, unread: 0 } : c)), ok: true, ids: [] };
      if (a.channelId) return { teams: patchChannel(t, a.channelId, (c) => (c.unread ? { ...c, unread: 0 } : c)), ok: true, ids: [] };
      return { teams: t, ok: true, ids: [] };
    case "presence":
      return { teams: { ...t, me: a.presence === "reset" ? { presence: "available", auto: true } : { presence: a.presence, auto: false } }, ok: true, ids: [] };
    case "tick": {
      const due = t.pending.filter((p) => p.dueAt <= a.now);
      if (!due.length) return { teams: t, ok: true, ids: [] };
      return { ...deliver({ ...t, pending: t.pending.filter((p) => p.dueAt > a.now) }, due, (p) => p.dueAt), ok: true };
    }
    case "meeting":
      return { teams: { ...t, meeting: a.run }, ok: true, ids: [] };
  }
}

/** Answers put in their chat (or under their channel post), each unread. */
function deliver(t: TeamsState, list: TPending[], time: (p: TPending) => number): { teams: TeamsState; ids: string[] } {
  let teams = t;
  const ids: string[] = [];
  for (const p of list) {
    const msg = { ...p.msg, time: time(p) };
    if (p.chatId) teams = patchChat(teams, p.chatId, (c) => ({ ...c, messages: [...c.messages, msg], unread: c.unread + 1 }));
    else if (p.channelId && p.postId) teams = patchChannel(teams, p.channelId, (c) => ({ ...c, unread: c.unread + 1, posts: c.posts.map((x) => (x.id === p.postId ? { ...x, replies: [...x.replies, msg] } : x)) }));
    ids.push(msg.id);
  }
  return { teams, ids };
}

/* The Teams side of Outlook's settlePending (outlook/storyTimes.ts). A
 * colleague's answer still on its way when the learner moved on popped up
 * over the next step (Sarah's printer answer over Tom's credit-note email),
 * and late: the new step's clock starts again, so it waited as long as the
 * learner took on the step before. So when a step starts, every answer that
 * is not this step's own, and any sent after this step's now, is put
 * straight in its chat, unread but with no pop-up, as if it came in between
 * the steps. It is dated when it was due, or now if that is later than now,
 * but never before the message it answers. An answer to this step's own
 * message (the page reloaded mid-step) keeps coming as it would, and so
 * does one marked with this step (`step`, see stepMark.ts), with its
 * pop-up, even when the reload started the step's clock again after it was
 * sent. `own`: the ids of the chat rules this step brings. */
export function settleTeamsPending(t: TeamsState, now: number, own: readonly string[], step?: string): TeamsState {
  if (!t.pending.length) return t;
  const sentAt = (p: TPending) => p.dueAt - (t.rules.find((r) => r.id === p.ruleId)?.delayMs ?? 0);
  const { keep, settle } = splitPending(t.pending, sentAt, now, own, step);
  if (unchanged(t.pending, keep)) return t;
  const has = (id: string) => t.chats.some((c) => c.messages.some((m) => m.id === id)) || t.teams.some((tm) => tm.channels.some((c) => c.posts.some((x) => x.replies.some((m) => m.id === id))));
  const arrived = settle.filter((p) => !has(p.msg.id));
  return deliver({ ...t, pending: keep }, arrived, (p) => Math.max(sentAt(p), Math.min(p.dueAt, now))).teams;
}

/* The Teams side of Outlook's storyTimes. Messages keep the time they were
 * sent at, by whatever clock was running then, and a step's story clock
 * starts again (every step of Module 3 Lesson 4 is at 15:10): a message
 * sent at 15:12 on one step showed "15:12" on the next, after its "now".
 * So when a step starts, every chat message, channel post and reply dated
 * after now is moved back to just before it, the way storyTimes moves
 * emails. That is on every step, not only one with a story clock: a step on
 * the real clock, opened on a real date earlier than Module 3's practice
 * day, showed Module 3's messages dated in the future (UAT 22 Dec). In a
 * chat or channel that had one, each message is then kept no earlier than
 * the one before it, and each reply no earlier than its post, so nothing
 * changes places. Anything dated before now is left as it is. */
export function teamsStoryTimes(t: TeamsState, now: number): TeamsState {
  const late: number[] = [];
  for (const c of t.chats) for (const m of c.messages) if (m.time > now) late.push(m.time);
  for (const tm of t.teams) for (const c of tm.channels) for (const p of c.posts) for (const m of [p, ...p.replies]) if (m.time > now) late.push(m.time);
  if (!late.length) return t;
  const shift = storyShift(late, now);
  /* in order, each no earlier than the one before it (or `floor`) */
  const inOrder = <M extends TMessage>(list: M[], floor = -Infinity): M[] => {
    let prev = floor;
    return list.map((m) => {
      const time = Math.max(m.time > now ? shift(m.time) : m.time, prev);
      prev = time;
      return time === m.time ? m : { ...m, time };
    });
  };
  const isLate = (m: TMessage) => m.time > now;
  return {
    ...t,
    chats: t.chats.map((c) => (c.messages.some(isLate) ? { ...c, messages: inOrder(c.messages) } : c)),
    teams: t.teams.map((tm) => ({
      ...tm,
      channels: tm.channels.map((c) => (c.posts.some((p) => isLate(p) || p.replies.some(isLate)) ? { ...c, posts: inOrder(c.posts).map((p) => ({ ...p, replies: inOrder(p.replies, p.time) })) } : c)),
    })),
  };
}

export function teamsReducer(t: TeamsState, a: TeamsAction): TeamsState {
  return applyTeams(t, a).teams;
}

/** Jordan's status as others see it: "In a meeting" during a call unless set by hand. */
export function myPresence(t: TeamsState): Presence {
  if (t.me.auto && t.meeting?.stage === "in") return "meeting";
  return t.me.presence;
}

/* ---------- what a step needs ---------- */

export interface TeamsNeeds {
  /** Chats by id: added when missing (one the learner wrote in stays theirs). */
  chats?: TChat[];
  /** Messages added to a chat when missing (by id), e.g. Daniel's new ask. */
  messages?: { chatId: string; msg: TMessage; unread?: boolean }[];
  /** Posts added to a channel when missing. */
  posts?: { channelId: string; post: TPost }[];
  rules?: ChatRule[];
  /** Teams Jordan is in, added when missing (by id). */
  teams?: TTeam[];
  /** The meeting the step starts in: "in" puts Jordan in the call (camera
   * and microphone as given) on that part of the script, unless already
   * there; "left" means it has happened; "none" means no meeting is open. */
  meeting?: { eventId: string; title: string; script?: string; state: "prejoin" | "in" | "left" | "none"; part?: string; camera?: boolean; mic?: boolean };
  /** Voicemails on the desk phone, added when missing (by id). Putting the
   * step back makes them unheard again. */
  voicemails?: Voicemail[];
  /** Calls in the phone's History, added when missing (by id). */
  calls?: CallRecord[];
  /** Numbers that answer when rung, kept up to date (by id). */
  lines?: PhoneLine[];
}
