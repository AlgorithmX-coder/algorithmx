import { describe, expect, it } from "vitest";
import { applyTeams, chatWith, findChannel, mentionsIn, myPresence, northfieldTeams, settleTeamsPending, sortedChats, suggestPeople, teamsReducer, teamsStoryTimes, type ChatRule, type TeamsState } from "./tmState";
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

/* UAT 18 Dec follow-up: Sarah's answer to the printer question popped up
 * over the next step (Tom's credit-note email), late, because that step's
 * clock started again at 15:10. */
describe("Teams answers on their way when a step starts", () => {
  const at = (h: number, m: number, s = 0) => new Date(2026, 11, 21, h, m, s).getTime();
  const SARAH: ChatRule = { id: "r-sarah", when: { chat: P.sarah.address }, delayMs: 4000, once: false, reply: { from: P.sarah.address, text: "Yes, it's working again." } };
  const DEL: ChatRule = { id: "r-del", when: { channel: "ch-deliveries" }, delayMs: 5000, once: false, reply: { from: P.sarah.address, text: "Thanks Jordan." } };
  const start = (): TeamsState => ({ ...northfieldTeams(at(15, 10)), rules: [SARAH, DEL] });
  const ask = (t: TeamsState, now: number) => applyTeams(t, { type: "send", chatId: chatWith(t, P.sarah.address)!.id, text: "Is the printer fixed?", now }).teams;
  const sarah = (t: TeamsState) => t.chats.find((c) => same(c, P.sarah.address))!;
  const same = (c: TeamsState["chats"][number], a: string) => c.kind === "one" && c.members[0] === a;

  it("the tester's case: asked at 15:10:08, the next step starts at 15:10 with the same rules: it is in the chat at once, unread, with no pop-up later", () => {
    const sent = ask(start(), at(15, 10, 8));
    const t = settleTeamsPending(sent, at(15, 10), ["r-sarah", "r-del"]);
    expect(t.pending).toHaveLength(0);
    const c = sarah(t);
    const reply = c.messages.at(-1)!;
    expect(reply.text).toMatch(/working again/);
    expect(c.unread).toBe(sarah(sent).unread + 1);
    expect(reply.time).toBe(c.messages.at(-2)!.time); // with the question, never before it or later
    expect(applyTeams(t, { type: "tick", now: at(15, 11) }).ids).toEqual([]);
  });
  it("another step's answer already due (a later or real clock) is in, at the time it was due", () => {
    const sent = ask(start(), at(15, 10, 8));
    const t = settleTeamsPending(sent, at(20, 30), []);
    expect(t.pending).toHaveLength(0);
    expect(sarah(t).messages.at(-1)!.time).toBe(at(15, 10, 12));
  });
  it("another step's answer sent before now but due after it is dated now, not later", () => {
    const sent = ask(start(), at(15, 10, 8));
    const t = settleTeamsPending(sent, at(15, 10, 10), []);
    expect(t.pending).toHaveLength(0);
    expect(sarah(t).messages.at(-1)!.time).toBe(at(15, 10, 10));
  });
  it("this step's own answer (the page reloaded just after Send) still comes in the usual way, with its pop-up", () => {
    const sent = ask(start(), at(15, 10, 8));
    const t = settleTeamsPending(sent, at(15, 10, 9), ["r-sarah"]);
    expect(t).toBe(sent);
    const r = applyTeams(t, { type: "tick", now: at(15, 10, 12) });
    expect(r.ids).toHaveLength(1);
    expect(sarah(r.teams).messages.at(-1)!.text).toMatch(/working again/);
  });
  it("a channel answer goes under the post it answers", () => {
    let t = start();
    t = applyTeams(t, { type: "post", channelId: "ch-deliveries", text: "Harlow's van comes on Thursdays by 9am.", now: at(15, 10, 30) }).teams;
    const post = t.teams.flatMap((x) => x.channels).find((c) => c.id === "ch-deliveries")!.posts.at(-1)!;
    const s = settleTeamsPending(t, at(15, 10), ["r-sarah"]);
    expect(s.pending).toHaveLength(0);
    const after = s.teams.flatMap((x) => x.channels).find((c) => c.id === "ch-deliveries")!.posts.find((p) => p.id === post.id)!;
    expect(after.replies.at(-1)!.text).toBe("Thanks Jordan.");
  });
  it("nothing waiting: Teams is left as it is; an answer never arrives twice", () => {
    const t0 = start();
    expect(settleTeamsPending(t0, at(16, 0), [])).toBe(t0);
    const sent = ask(t0, at(15, 10, 8));
    const p = sent.pending[0];
    const twice: TeamsState = { ...sent, chats: sent.chats.map((c) => (c.id === p.chatId ? { ...c, messages: [...c.messages, { ...p.msg, time: p.dueAt }] } : c)) };
    const t = settleTeamsPending(twice, at(16, 0), []);
    expect(sarah(t).messages.filter((m) => m.id === p.msg.id)).toHaveLength(1);
    expect(t.pending).toHaveLength(0);
  });
});

/* UAT 18 Dec follow-up: every step of Module 3 Lesson 4 starts at 15:10, so
 * Jordan's question sent at 15:12 on the first step showed "15:12" on the
 * next one, after its clock. */
describe("Teams messages follow the step's clock", () => {
  const at = (h: number, m: number, s = 0) => new Date(2026, 11, 21, h, m, s).getTime();
  const hm = (t: number) => new Date(t).toTimeString().slice(0, 5);
  const SARAH: ChatRule = { id: "r-sarah", when: { chat: P.sarah.address }, delayMs: 4000, once: false, reply: { from: P.sarah.address, text: "Yes, it's working again." } };
  const DEL: ChatRule = { id: "r-del", when: { channel: "ch-deliveries" }, delayMs: 5000, once: false, reply: { from: P.sarah.address, text: "Thanks Jordan." } };
  const start = (): TeamsState => ({ ...northfieldTeams(at(15, 10)), rules: [SARAH, DEL] });
  const send = (t: TeamsState, who: string, text: string, now: number) => applyTeams(t, { type: "send", chatId: chatWith(t, who)!.id, text, now }).teams;
  const tick = (t: TeamsState, now: number) => applyTeams(t, { type: "tick", now }).teams;
  const chat = (t: TeamsState, who: string) => chatWith(t, who)!;
  const all = (t: TeamsState) => [...t.chats.flatMap((c) => c.messages), ...t.teams.flatMap((tm) => tm.channels.flatMap((c) => c.posts.flatMap((p) => [p, ...p.replies])))].map((m) => m.time);
  const inOrder = (times: number[]) => times.every((x, i) => i === 0 || x >= times[i - 1]);

  it("the tester's case: asked at 15:12 on one step, the next step at 15:10 shows it (and Sarah's answer) before 15:10, in order", () => {
    const played = tick(send(start(), P.sarah.address, "Is the printer fixed?", at(15, 12, 6)), at(15, 12, 10));
    const t = teamsStoryTimes(played, at(15, 10));
    const [before, ask, answer] = chat(t, P.sarah.address).messages.slice(-3);
    expect(ask.text).toMatch(/printer/);
    expect(answer.text).toMatch(/working again/);
    expect([hm(ask.time), hm(answer.time)]).toEqual(["15:08", "15:09"]);
    expect(answer.time).toBeGreaterThanOrEqual(ask.time); // the answer stays after the question
    expect(ask.time).toBeGreaterThanOrEqual(before.time);
    expect(Math.max(...all(t))).toBeLessThan(at(15, 10));
    expect(chat(t, P.sarah.address).unread).toBe(chat(played, P.sarah.address).unread);
  });
  it("a chat keeps its order: a late message never goes above one already before now", () => {
    let t = applyTeams(start(), { type: "send", chatId: "chat-daniel", text: "On it.", now: at(15, 8) }).teams;
    t = send(t, P.daniel.address, "Done, all four sent.", at(15, 12)); // later in the step
    t = send(t, P.emma.address, "Is Thursday OK?", at(19, 0)); // a step on the real clock, that evening
    const s = teamsStoryTimes(t, at(15, 10));
    const daniel = chat(s, P.daniel.address).messages.map((m) => m.time);
    expect(inOrder(daniel)).toBe(true);
    expect(daniel.at(-1)).toBeGreaterThanOrEqual(at(15, 8));
    expect(hm(chat(s, P.emma.address).messages.at(-1)!.time)).toBe("15:09");
    expect(Math.max(...all(s))).toBeLessThan(at(15, 10));
    // the chat list stays in the same order, newest first
    expect(sortedChats(s).map((c) => c.id)).toEqual(sortedChats(t).map((c) => c.id));
  });
  it("a channel post and its answer move back together, the answer under the post, posts in order", () => {
    let t = applyTeams(start(), { type: "post", channelId: "ch-deliveries", text: "Harlow's van comes on Thursdays by 9am.", now: at(15, 13) }).teams;
    t = tick(t, at(15, 13, 5));
    const s = teamsStoryTimes(t, at(15, 10));
    const posts = findChannel(s, "ch-deliveries")!.posts;
    const post = posts.at(-1)!;
    expect(post.replies.at(-1)!.text).toBe("Thanks Jordan.");
    expect(post.replies.every((r) => r.time >= post.time)).toBe(true);
    expect(inOrder(posts.map((p) => p.time))).toBe(true);
    expect(Math.max(...all(s))).toBeLessThan(at(15, 10));
    expect(findChannel(s, "ch-general")).toBe(findChannel(t, "ch-general")); // a channel with nothing late is not touched
  });
  it("a step on the real clock (later than every message) leaves Teams exactly as it is", () => {
    const t = tick(send(start(), P.sarah.address, "Is the printer fixed?", at(15, 12, 6)), at(15, 12, 10));
    expect(teamsStoryTimes(t, at(20, 30))).toBe(t);
  });
});

/* UAT 22 Dec: #1610 only moved Teams times on steps with a story clock. A
 * step on the real clock (Module 4 onwards), opened on a real date earlier
 * than Module 3's practice day, still showed Module 3's messages dated in
 * the future. Win11 now runs teamsStoryTimes on every step, as Outlook's
 * storyTimes does, so these are the times the learner sees. */
describe("Teams on a step that runs on the real clock", () => {
  const on = (d: number, h: number, m: number, s = 0) => new Date(2026, 11, d, h, m, s).getTime();
  const REAL = on(18, 10, 30); // a Module 4 step, opened on Friday 18 December at 10:30
  const SARAH: ChatRule = { id: "r-sarah", when: { chat: P.sarah.address }, delayMs: 4000, once: false, reply: { from: P.sarah.address, text: "Yes, it's working again." } };
  const DEL: ChatRule = { id: "r-del", when: { channel: "ch-deliveries" }, delayMs: 5000, once: false, reply: { from: P.sarah.address, text: "Thanks Jordan." } };
  const all = (t: TeamsState) => [...t.chats.flatMap((c) => c.messages), ...t.teams.flatMap((tm) => tm.channels.flatMap((c) => c.posts.flatMap((p) => [p, ...p.replies])))];
  const inOrder = (times: number[]) => times.every((x, i) => i === 0 || x >= times[i - 1]);
  /** The computer as Module 3 Lesson 4 left it: its chats from before, then
   *  a question to Sarah and a post in Deliveries on the practice day, 21 December. */
  function afterModule3(): TeamsState {
    let t: TeamsState = { ...northfieldTeams(on(17, 9, 0)), rules: [SARAH, DEL] };
    t = applyTeams(t, { type: "send", chatId: chatWith(t, P.sarah.address)!.id, text: "Is the printer fixed?", now: on(21, 15, 12, 6) }).teams;
    t = applyTeams(t, { type: "tick", now: on(21, 15, 12, 10) }).teams;
    t = applyTeams(t, { type: "post", channelId: "ch-deliveries", text: "Harlow's van comes on Thursdays by 9am.", now: on(21, 15, 13) }).teams;
    return applyTeams(t, { type: "tick", now: on(21, 15, 13, 5) }).teams;
  }

  it("the tester's case: Module 3's messages, dated after the real clock, move back before it, in order", () => {
    const t = afterModule3();
    expect(all(t).filter((m) => m.time > REAL).length).toBeGreaterThan(0); // future dates, as the tester saw
    const s = teamsStoryTimes(t, REAL);
    expect(Math.max(...all(s).map((m) => m.time))).toBeLessThan(REAL);
    const sarah = chatWith(s, P.sarah.address)!.messages;
    expect(inOrder(sarah.map((m) => m.time))).toBe(true);
    const [ask, answer] = sarah.slice(-2);
    expect(ask.text).toMatch(/printer/);
    expect(answer.text).toMatch(/working again/);
    expect(answer.time).toBeGreaterThanOrEqual(ask.time);
    expect(new Date(ask.time).toDateString()).toBe(new Date(REAL).toDateString()); // today, not the 21st
    const posts = findChannel(s, "ch-deliveries")!.posts;
    expect(inOrder(posts.map((p) => p.time))).toBe(true);
    expect(posts.at(-1)!.replies.at(-1)!.text).toBe("Thanks Jordan.");
    expect(posts.every((p) => p.replies.every((r) => r.time >= p.time))).toBe(true);
    expect(sortedChats(s).map((c) => c.id)).toEqual(sortedChats(t).map((c) => c.id));
  });
  it("messages already before the real clock keep their time", () => {
    const t = afterModule3();
    const s = teamsStoryTimes(t, REAL);
    const before = new Map(all(t).filter((m) => m.time <= REAL).map((m) => [m.id, m.time]));
    expect(before.size).toBeGreaterThan(0);
    for (const m of all(s)) if (before.has(m.id)) expect(m.time, m.text).toBe(before.get(m.id));
    const past = northfieldTeams(on(17, 9, 0));
    expect(teamsStoryTimes(past, REAL)).toBe(past); // nothing late: left exactly as it is
  });
});
