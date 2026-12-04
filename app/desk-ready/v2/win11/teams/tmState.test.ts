import { describe, expect, it } from "vitest";
import { applyTeams, chatWith, mentionsIn, myPresence, northfieldTeams, suggestPeople, teamsReducer, type ChatRule } from "./tmState";
import { ensureTeams, meetingChatId, restoreTeams } from "./teamsNeeds";
import { MAIL_PEOPLE as P } from "../seed";

const NOW = 1_700_000_000_000;

describe("Teams chat", () => {
  it("sends in a chat, and a colleague answers after a delay", () => {
    const rule: ChatRule = { id: "r1", when: { chat: P.sarah.address, any: ["printer"] }, delayMs: 4000, reply: { from: P.sarah.address, text: "Yes, it's working again." } };
    let t = { ...northfieldTeams(NOW), rules: [rule] };
    const c = chatWith(t, P.sarah.address)!;
    t = applyTeams(t, { type: "send", chatId: c.id, text: "Is the warehouse printer fixed?", now: NOW }).teams;
    expect(t.pending).toHaveLength(1);
    expect(applyTeams(t, { type: "tick", now: NOW + 3000 }).ids).toEqual([]);
    const r = applyTeams(t, { type: "tick", now: NOW + 4000 });
    const msgs = r.teams.chats.find((x) => x.id === c.id)!.messages;
    expect(msgs[msgs.length - 1].text).toMatch(/working again/);
    expect(r.teams.chats.find((x) => x.id === c.id)!.unread).toBe(1);
  });

  it("starts a new chat, or reuses the one that exists", () => {
    const t = northfieldTeams(NOW);
    const r = applyTeams(t, { type: "newChat", members: [P.tom.address], text: "Hello Tom", now: NOW });
    expect(r.teams.chats.length).toBe(t.chats.length + 1);
    const again = applyTeams(t, { type: "newChat", members: [P.sarah.address], text: "Hi", now: NOW });
    expect(again.teams.chats.length).toBe(t.chats.length);
    expect(applyTeams(t, { type: "newChat", members: [], text: "x", now: NOW }).ok).toBe(false);
  });

  it("edits and deletes your own messages only", () => {
    let t = northfieldTeams(NOW);
    t = applyTeams(t, { type: "send", chatId: "chat-daniel", text: "Typo here", now: NOW }).teams;
    const mine = t.chats.find((c) => c.id === "chat-daniel")!.messages.at(-1)!;
    const edited = applyTeams(t, { type: "edit", chatId: "chat-daniel", msgId: mine.id, text: "Fixed" });
    expect(edited.teams.chats.find((c) => c.id === "chat-daniel")!.messages.at(-1)!.edited).toBe(true);
    expect(applyTeams(t, { type: "edit", chatId: "chat-daniel", msgId: "d1", text: "Not mine" }).ok).toBe(false);
    const del = applyTeams(t, { type: "delete", chatId: "chat-daniel", msgId: mine.id }).teams;
    expect(del.chats.find((c) => c.id === "chat-daniel")!.messages.at(-1)!.deleted).toBe(true);
    const undo = applyTeams(del, { type: "delete", chatId: "chat-daniel", msgId: mine.id, undo: true }).teams;
    expect(undo.chats.find((c) => c.id === "chat-daniel")!.messages.at(-1)!.deleted).toBe(false);
  });

  it("reacts, and a second press takes it off", () => {
    let t = northfieldTeams(NOW);
    t = teamsReducer(t, { type: "react", chatId: "chat-sarah", msgId: "s1", kind: "like" });
    expect(t.chats.find((c) => c.id === "chat-sarah")!.messages[0].reactions).toEqual([{ kind: "like", by: ["jordan.miles@northfieldsupplies.example"] }]);
    t = teamsReducer(t, { type: "react", chatId: "chat-sarah", msgId: "s1", kind: "like" });
    expect(t.chats.find((c) => c.id === "chat-sarah")!.messages[0].reactions).toEqual([]);
  });

  it("finds @mentions and suggests people by name", () => {
    expect(mentionsIn("Thanks @Sarah Patel, see you", [P.sarah.address, P.priya.address])).toEqual([P.sarah.address]);
    expect(mentionsIn("@Priya can you check?", [P.sarah.address, P.priya.address])).toEqual([P.priya.address]);
    expect(suggestPeople("pri").map((p) => p.name)).toEqual(["Priya Shah"]);
    expect(suggestPeople("hale").map((p) => p.name)).toEqual(["Tom Hale"]);
  });

  it("posts and replies in a channel", () => {
    let t = northfieldTeams(NOW);
    const r = applyTeams(t, { type: "post", channelId: "ch-deliveries", text: "Harlow's van now comes on Thursdays by 9am.", now: NOW });
    t = r.teams;
    const post = t.teams[0].channels.find((c) => c.id === "ch-deliveries")!.posts.at(-1)!;
    expect(post.id).toBe(r.ids[0]);
    t = applyTeams(t, { type: "reply", channelId: "ch-deliveries", postId: post.id, text: "Noted", now: NOW }).teams;
    expect(t.teams[0].channels.find((c) => c.id === "ch-deliveries")!.posts.at(-1)!.replies).toHaveLength(1);
    expect(applyTeams(t, { type: "deletePost", channelId: "ch-deliveries", postId: "dl1" }).ok).toBe(false);
    t = applyTeams(t, { type: "deletePost", channelId: "ch-deliveries", postId: post.id }).teams;
    expect(t.teams[0].channels.find((c) => c.id === "ch-deliveries")!.posts.at(-1)!.deleted).toBe(true);
  });

  it("shows In a meeting during a call unless a status was set", () => {
    let t = northfieldTeams(NOW);
    t = ensureTeams(t, { meeting: { eventId: "e1", title: "Call", state: "in" } }, NOW);
    expect(myPresence(t)).toBe("meeting");
    t = teamsReducer(t, { type: "presence", presence: "dnd" });
    expect(myPresence(t)).toBe("dnd");
  });
});

describe("what a step needs in Teams", () => {
  it("puts Jordan in the call once, and keeps the call going on a second visit", () => {
    const need = { meeting: { eventId: "e-visit", title: "Harlow Packaging visit", script: "harlow", state: "in" as const, part: "run" } };
    const a = ensureTeams(northfieldTeams(NOW), need, NOW);
    expect(a.meeting?.stage).toBe("in");
    const moved = { ...a, meeting: { ...a.meeting!, cue: 4 } };
    expect(ensureTeams(moved, need, NOW + 5000).meeting!.cue).toBe(4);
    expect(restoreTeams(moved, need, NOW + 5000).meeting!.cue).toBe(0);
  });

  it("a meeting that has happened has its transcript in the meeting chat", () => {
    const t = ensureTeams(northfieldTeams(NOW), { meeting: { eventId: "e-visit", title: "Harlow Packaging visit", script: "harlow", state: "left", part: "run" } }, NOW);
    const chat = t.chats.find((c) => c.id === meetingChatId("e-visit"))!;
    expect(chat.kind).toBe("meeting");
    expect(chat.transcript!.some((l) => /payment system/.test(l.text))).toBe(true);
  });

  it("adds a message to a chat only once", () => {
    const need = { messages: [{ chatId: "chat-daniel", msg: { id: "d-new", from: P.daniel.address, text: "Four things", time: NOW }, unread: true }] };
    const once = ensureTeams(northfieldTeams(NOW), need, NOW);
    const twice = ensureTeams(once, need, NOW);
    expect(twice.chats.find((c) => c.id === "chat-daniel")!.messages.filter((m) => m.id === "d-new")).toHaveLength(1);
  });
});
