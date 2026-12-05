/* What a step needs in Teams, added to the remembered computer the same way
 * ensure.ts adds files and emails: anything missing is put in, and the
 * learner's own chats, posts and meeting are left as they are. `restore`
 * ("Put this step back to the start") puts the step's own things back. */

import { fullTranscript, newRun, startPart, type MeetingRun } from "./tmMeeting";
import { addCalls, addLines, addVoicemails, putBackVoicemails } from "./voicemail";
import { SCRIPTS } from "./scripts";
import type { TChat, TeamsNeeds, TeamsState } from "./tmState";

export const meetingChatId = (eventId: string) => `chat-meet-${eventId}`;

function inCall(need: NonNullable<TeamsNeeds["meeting"]>, now: number): MeetingRun {
  const r = newRun(need.eventId, need.title, need.script);
  const camera = need.camera ?? true;
  const mic = need.mic ?? false;
  return startPart({ ...r, stage: "in", pre: { ...r.pre, camera, mic }, camera, mic, joinedAt: now, joinedClock: now }, need.part ?? "", now);
}

/** A meeting chat that holds what was said, for a meeting that has happened. */
function withTranscript(t: TeamsState, need: NonNullable<TeamsNeeds["meeting"]>, now: number): TeamsState {
  const id = meetingChatId(need.eventId);
  const script = need.script ? SCRIPTS[need.script] : undefined;
  const have = t.chats.find((c) => c.id === id);
  if (have?.transcript?.length) return t;
  const lines = script ? fullTranscript(script, need.part ?? "run", now - 30 * 60_000).filter((x) => !x.chat).map((x) => ({ who: x.who, text: x.text })) : [];
  const chat: TChat = have ? { ...have, transcript: lines } : { id, kind: "meeting", title: need.title, members: script?.people ?? [], messages: [], unread: 0, eventId: need.eventId, transcript: lines };
  return { ...t, chats: have ? t.chats.map((c) => (c.id === id ? chat : c)) : [chat, ...t.chats] };
}

function setMeeting(t: TeamsState, need: TeamsNeeds["meeting"], now: number, force: boolean): TeamsState {
  if (!need) return t;
  const cur = t.meeting;
  const here = cur && cur.eventId === need.eventId ? cur : null;
  switch (need.state) {
    case "none":
      return cur ? { ...t, meeting: null } : t;
    case "prejoin":
      if (!force && here && (here.stage === "prejoin" || here.stage === "in")) return t;
      return { ...t, meeting: newRun(need.eventId, need.title, need.script) };
    case "in":
      if (!force && here?.stage === "in") return here.part === (need.part ?? "") ? t : { ...t, meeting: startPart(here, need.part ?? "", now) };
      return { ...t, meeting: inCall(need, now) };
    case "left": {
      const left = here && here.stage !== "left" ? { ...t, meeting: { ...here, stage: "left" as const, share: null, tray: false } } : t;
      return withTranscript(left, need, now);
    }
  }
}

export function ensureTeams(t0: TeamsState, needs: TeamsNeeds, now: number): TeamsState {
  let t = t0;
  const addTeams = (needs.teams ?? []).filter((x) => !t.teams.some((y) => y.id === x.id));
  if (addTeams.length) t = { ...t, teams: [...t.teams, ...addTeams.map((x) => ({ ...x, channels: x.channels.map((c) => ({ ...c, posts: [...c.posts] })) }))] };
  const addChats = (needs.chats ?? []).filter((c) => !t.chats.some((x) => x.id === c.id));
  if (addChats.length) t = { ...t, chats: [...addChats.map((c) => ({ ...c })), ...t.chats] };
  for (const m of needs.messages ?? []) {
    const c = t.chats.find((x) => x.id === m.chatId);
    if (!c || c.messages.some((x) => x.id === m.msg.id)) continue;
    t = { ...t, chats: t.chats.map((x) => (x.id === c.id ? { ...x, messages: [...x.messages, { ...m.msg }].sort((a, b) => a.time - b.time), unread: x.unread + (m.unread ? 1 : 0) } : x)) };
  }
  for (const p of needs.posts ?? []) {
    const has = t.teams.some((tm) => tm.channels.some((c) => c.posts.some((x) => x.id === p.post.id)));
    if (has) continue;
    t = { ...t, teams: t.teams.map((tm) => ({ ...tm, channels: tm.channels.map((c) => (c.id === p.channelId ? { ...c, posts: [...c.posts, { ...p.post }].sort((a, b) => a.time - b.time) } : c)) })) };
  }
  for (const r of needs.rules ?? []) {
    const had = t.rules.find((x) => x.id === r.id);
    if (!had) t = { ...t, rules: [...t.rules, { ...r }] };
  }
  t = addVoicemails(t, needs.voicemails);
  t = addCalls(t, needs.calls);
  t = addLines(t, needs.lines);
  return setMeeting(t, needs.meeting, now, false);
}

export function restoreTeams(t0: TeamsState, needs: TeamsNeeds, now: number): TeamsState {
  let t = t0;
  for (const c of needs.chats ?? []) t = { ...t, chats: [{ ...c }, ...t.chats.filter((x) => x.id !== c.id)] };
  for (const m of needs.messages ?? []) {
    t = { ...t, chats: t.chats.map((x) => (x.id === m.chatId ? { ...x, messages: [...x.messages.filter((y) => y.id !== m.msg.id && y.time < m.msg.time), { ...m.msg }], unread: m.unread ? 1 : 0 } : x)) };
  }
  for (const p of needs.posts ?? []) {
    t = { ...t, teams: t.teams.map((tm) => ({ ...tm, channels: tm.channels.map((c) => (c.id === p.channelId ? { ...c, posts: [...c.posts.filter((x) => x.id !== p.post.id && x.time < p.post.time), { ...p.post }] } : c)) })) };
  }
  const ids = new Set((needs.rules ?? []).map((r) => r.id));
  if (ids.size) t = { ...t, rules: [...t.rules.filter((r) => !ids.has(r.id)), ...(needs.rules ?? []).map((r) => ({ ...r, fired: undefined }))], pending: t.pending.filter((p) => !ids.has(p.ruleId)) };
  t = putBackVoicemails(t, needs.voicemails);
  t = addCalls(t, needs.calls);
  t = addLines(t, needs.lines);
  return setMeeting(t, needs.meeting, now, true);
}
