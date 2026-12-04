/* A plain read view of Teams for checks and debugging (handle.state().teams). */

import type { Win } from "../wm";
import { chatTitle, myPresence, type TeamsState } from "./tmState";

export function teamsView(t: TeamsState, wins: Win[]) {
  const m = t.meeting;
  return {
    presence: myPresence(t),
    chats: t.chats.map((c) => ({ id: c.id, kind: c.kind, title: chatTitle(c), unread: c.unread, messages: c.messages.length })),
    channels: t.teams.flatMap((tm) => tm.channels.map((c) => ({ id: c.id, name: c.name, posts: c.posts.length, unread: c.unread }))),
    meeting: m
      ? {
          eventId: m.eventId,
          title: m.title,
          stage: m.stage,
          camera: m.camera,
          mic: m.mic,
          hand: m.hand,
          share: m.share ? { kind: m.share.kind, title: m.share.title, app: m.share.app, open: !!wins.find((w) => w.id === m.share!.windowId) || m.share.kind === "screen" } : null,
          panel: m.panel,
          part: m.part,
          cue: m.cue,
          said: m.said.length,
        }
      : null,
  };
}
