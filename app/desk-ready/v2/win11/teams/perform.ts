/* "Do it for me" for Teams and the Calendar: each action moves the pretend
 * pointer to the real control, presses it, types where typing is needed,
 * and waits, as the Outlook actions do. Every event these cause carries
 * auto: true. */

import type { PerformKit } from "../outlook/perform";
import type { OutlookState, TeamsWinState } from "../types";
import { calOf, dayStart } from "../outlook/cal";
import { findByPath } from "../fs";
import { F } from "../outlook/mail";
import { currentAsk, type Want } from "./tmMeeting";
import { SCRIPTS } from "./scripts";
import { chatWith, findChannel, nameOf, type Presence, type ReactionKind } from "./tmState";
import { lineFor } from "./voicemail";

export const TEAMS_ACTIONS = new Set([
  "openTeams", //            view? ("chat" | "teams" | "calendar" ...)
  "openChat", //             address | chat id
  "openRecap", //            no argument (the Recap tab of the open meeting chat)
  "newChat", //              { to: [address], text }
  "sendChat", //             { text, chat?: address | chat id }  (types it, presses Enter)
  "editLastChat", //         { text, chat }
  "deleteLastChat", //       { chat }
  "reactChat", //            { chat, kind }
  "attachTeams", //          { path, chat? }
  "openChannel", //          name
  "openTeamFile", //         { channel: channel id, name }  (the channel's Shared tab, then the file)
  "postChannel", //          { channel, text }
  "replyPost", //            { postId, text }
  "setStatus", //            presence
  "joinMeeting", //          { eventId, from?: "reminder" | "outlook" | "teams" }
  "prejoin", //              { camera, mic, name?, bg? }   (name: a guest's; bg: "blur")
  "joinNow", //              no argument
  "setMic", //               true (on) | false (muted)
  "setCamera", //            true | false
  "waitAsk", //              { kind, timeout? }  (until someone in the call asks for it)
  "talk", //                 no argument (waits for the ask, then Talk)
  "shareWindow", //          { match }  (Share, then the window whose title has it)
  "shareScreen", //          no argument
  "stopShare", //            no argument
  "raiseHand", //            no argument
  "meetingReact", //         kind
  "meetingChat", //          text
  "openPeople", //           no argument
  "leaveMeeting", //         no argument
  "openCalendar", //         no argument (Outlook's Calendar)
  "calView", //              "day" | "workweek" | "week" | "month"
  "openCalEvent", //         eventId
  "respondInvite", //        { msgId, answer: "accepted" | "tentative" | "declined" | "proposed", start?, end? }
  "newEvent", //             { title, to: [{ text, address }], day (ms), start, end, teams?, location?, body?, send? }
  "removeCancelled", //      { msgId }
  "dismissReminder", //      eventId
  "joinFromReminder", //     eventId
  "openCalls", //            "history" | "voicemail" | "contacts"  (Calls on the rail, then the tab)
  "playVoicemail", //        voicemail id  (opens it, Play, and hurries it to the end)
  "placeCall", //            "01632 960 552" | { number, hangUp?: false }  (Calls, types the number, Call, hurries the call to the end, End call)
]);

type A = Record<string, unknown>;

export async function performTeams(action: string, arg: unknown, k: PerformKit) {
  const { ctl, point, settle, sleep, st } = k;
  const t = ctl.teams;
  const a = (arg && typeof arg === "object" ? arg : {}) as A;
  const str = typeof arg === "string" ? arg : "";
  const s = (key: string) => (typeof a[key] === "string" ? (a[key] as string) : "");
  const tm = (w: string) => st().apps[w] as TeamsWinState;
  const run = () => st().teams.meeting;

  const ensureTeams = async (): Promise<string> => {
    const id = t.mainId();
    const win = id ? st().wm.wins.find((w) => w.id === id) : undefined;
    if (!id || !win) {
      await point("taskbar.teams", "Opening Teams");
      const w = t.open();
      await settle();
      return w;
    }
    if (win.minimised || st().wm.focus !== id) {
      await point("taskbar.teams", "Bringing Teams to the front");
      ctl.focusWin(id);
      await settle();
    }
    if (tm(id).note) t.closeNote(id);
    return id;
  };
  const ensureMeeting = async (): Promise<string> => {
    const id = t.meetingWinId();
    if (!id) throw new Error("No meeting window is open.");
    if (st().wm.focus !== id && !run()?.share) {
      ctl.focusWin(id);
      await settle();
    }
    if (tm(id).mini && !["stopShare", "talk", "setMic", "waitAsk"].includes(action)) {
      await point("meeting.expand", "Back to the meeting");
      t.expand();
      await settle();
    }
    return id;
  };
  const typeChars = async (text: string, put: (x: string) => void, ms = 45) => {
    let x = "";
    for (const ch of text) {
      x += ch;
      put(x);
      await sleep(ms);
    }
  };
  const chatId = (who: string) => st().teams.chats.find((c) => c.id === who)?.id ?? chatWith(st().teams, who)?.id;
  const openChat = async (w: string, who: string) => {
    const id = chatId(who);
    if (!id) throw new Error(`No chat with ${who}`);
    if (tm(w).view !== "chat") {
      await point("teams.rail.chat", "Opening Chat");
      t.setView(w, "chat");
      await settle();
    }
    if (tm(w).chatId !== id || tm(w).newChat) {
      await point(`teams.chat.row.${id}`, `Opening the chat with ${nameOf(who.includes("@") ? who : st().teams.chats.find((c) => c.id === id)?.members[0] ?? who)}`);
      t.openChat(w, id);
      await settle();
    }
    return id;
  };
  const waitFor = async (want: Want["kind"], ms = 40_000) => {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      const ask = run() ? currentAsk(run()!, SCRIPTS) : undefined;
      if (ask?.want.kind === want) return ask;
      await sleep(300);
    }
    return undefined;
  };
  const olMain = async () => {
    const w = ctl.mail.open();
    await settle();
    return w;
  };

  const openCalls = async (w: string, tab: "history" | "voicemail" | "contacts") => {
    if (tm(w).view !== "calls") {
      await point("teams.rail.calls", "Opening Calls");
      t.setView(w, "calls");
      await settle();
    }
    if ((tm(w).vm?.tab ?? "history") !== tab) {
      await point(`calls.tab.${tab}`, `Choosing ${tab[0].toUpperCase()}${tab.slice(1)}`);
      t.callsTab(w, tab);
      await settle();
    }
  };

  switch (action) {
    case "placeCall": {
      const w = await ensureTeams();
      const number = str || s("number");
      if (tm(w).view !== "calls") {
        await point("teams.rail.calls", "Opening Calls");
        t.setView(w, "calls");
        await settle();
      }
      if (tm(w).call) {
        await point("calls.hangup", "Ending the call that was on");
        t.hangUp(w);
        await settle();
      }
      await point("calls.dial", `Typing ${number}`);
      await typeChars(number, (x) => t.setDial(w, x), 40);
      await point("calls.call", "Choosing Call");
      t.dial(w, number);
      await settle();
      const line = lineFor(st().teams, number);
      if (!line) return;
      /* the call plays quickly here, about four seconds in all, so every line shows */
      const steps = 16;
      for (let i = 0; i < steps && tm(w).call && !tm(w).call!.ended; i++) {
        await sleep(250);
        t.callAdvance(w, line.seconds / steps + 0.01);
      }
      await settle();
      if (a.hangUp !== false) {
        await point("calls.hangup", "Choosing End call");
        t.hangUp(w);
        await settle();
      }
      return;
    }
    case "openCalls": {
      const w = await ensureTeams();
      const tab = str === "voicemail" || str === "contacts" ? str : "history";
      await openCalls(w, tab);
      return;
    }
    case "playVoicemail": {
      const w = await ensureTeams();
      const id = str || s("id");
      const v = st().teams.voicemails?.find((x) => x.id === id);
      if (!v) throw new Error(`No voicemail ${id}`);
      await openCalls(w, "voicemail");
      if (tm(w).vm?.open !== id) {
        await point(`vm.item.${id}`, `Opening the voicemail from ${v.name}`);
        t.openVoicemail(w, id);
        await settle();
      }
      await point("vm.play", "Choosing Play");
      if (tm(w).vm?.pos && tm(w).vm!.pos >= v.seconds) t.vmRestart(w);
      else if (!tm(w).vm?.playing) t.vmPlay(w);
      /* The message plays quickly here, about three seconds in all, so every line shows. */
      const steps = 12;
      for (let i = 0; i < steps && tm(w).vm?.playing; i++) {
        await sleep(250);
        t.vmAdvance(w, v.seconds / steps + 0.01);
      }
      await settle();
      return;
    }
    case "openTeams": {
      const w = await ensureTeams();
      if (str) {
        await point(`teams.rail.${str}`, `Opening ${str}`);
        t.setView(w, str as never);
      }
      return;
    }
    case "openChat": {
      const w = await ensureTeams();
      await openChat(w, str || s("chat"));
      return;
    }
    case "openRecap": {
      const w = await ensureTeams();
      await point("teams.chat.tab.recap", "Choosing Recap");
      t.setChatTab(w, "recap");
      return;
    }
    case "newChat": {
      const w = await ensureTeams();
      if (tm(w).view !== "chat") {
        await point("teams.rail.chat", "Opening Chat");
        t.setView(w, "chat");
        await settle();
      }
      await point("teams.chat.new", "Choosing New message");
      t.startNewChat(w);
      await settle();
      for (const addr of (a.to as string[]) ?? []) {
        const first = nameOf(addr).split(" ")[0];
        await point("teams.to", `Typing ${first}`);
        await typeChars(first.slice(0, 4), (x) => t.setNewInput(w, x), 70);
        await point(`teams.to.pick.${addr}`, `Choosing ${nameOf(addr)}`);
        t.addTo(w, addr);
        await settle();
      }
      if (s("text")) {
        await point("teams.compose.new", "Typing the message");
        await typeChars(s("text"), (x) => t.setDraft(w, "new", x));
        await point("teams.send.new", "Pressing Enter to send");
        t.send(w, "new");
      }
      return;
    }
    case "sendChat": {
      const w = await ensureTeams();
      const id = s("chat") ? await openChat(w, s("chat")) : tm(w).chatId;
      if (!id) throw new Error("No chat is open");
      await point(`teams.compose.${id}`, "Typing the message");
      await typeChars(s("text") || str, (x) => t.setDraft(w, id, x));
      await sleep(250);
      await point(`teams.send.${id}`, "Pressing Enter to send");
      t.send(w, id);
      return;
    }
    case "editLastChat":
    case "deleteLastChat":
    case "reactChat": {
      const w = await ensureTeams();
      const id = await openChat(w, s("chat"));
      const msgs = st().teams.chats.find((c) => c.id === id)!.messages;
      const mine = [...msgs].reverse().find((m) => m.from.startsWith("jordan.miles") && !m.deleted);
      const last = msgs[msgs.length - 1];
      if (action === "reactChat") {
        const kind = (s("kind") || "like") as ReactionKind;
        await point(`teams.msg.${last.id}`, "Pointing at the message");
        await point(`teams.react.${last.id}.${kind}`, "Choosing a reaction");
        t.reactTo({ chatId: id }, last.id, kind);
        return;
      }
      if (!mine) throw new Error("No message of yours to change");
      await point(`teams.msg.${mine.id}`, "Pointing at your message");
      await point(`teams.msg.more.${mine.id}`, "Choosing More options");
      if (action === "deleteLastChat") {
        t.deleteMsg(w, id, mine.id);
        return;
      }
      t.startEdit(w, id, mine.id);
      await settle();
      await point("teams.edit", "Changing the words");
      await typeChars(s("text"), (x) => t.setEdit(w, x), 35);
      await point("teams.edit.done", "Choosing Done");
      t.saveEdit(w);
      return;
    }
    case "attachTeams": {
      const w = await ensureTeams();
      const id = s("chat") ? await openChat(w, s("chat")) : tm(w).chatId;
      if (!id) throw new Error("No chat is open");
      await point(`teams.attach.${id}`, "Choosing Attach file");
      t.browseToAttach(w, id);
      await settle();
      const path = s("path");
      const parts = path.split("/");
      const name = parts.pop() ?? "";
      const folder = findByPath(st().fs, parts.join("/"));
      if (folder) {
        await point(`saveas.nav.${parts[0]}`, `Opening ${parts[0]}`);
        ctl.fdNavigate(folder.id);
        await settle();
      }
      await point(`saveas.item.${name}`, `Choosing ${name}`);
      ctl.fdSetName(name);
      await point("saveas.save", "Choosing Open");
      ctl.fdCommit();
      return;
    }
    case "openTeamFile": {
      const w = await ensureTeams();
      const ch = findChannel(st().teams, s("channel"));
      const team = st().teams.teams.find((x) => x.channels.some((c) => c.id === ch?.id));
      if (!ch || !team) throw new Error(`No channel ${s("channel")}`);
      if (tm(w).view !== "teams") {
        await point("teams.rail.teams", "Opening Teams");
        t.setView(w, "teams");
        await settle();
      }
      const sim = team.id === st().teams.teams[0]?.id ? `teams.channel.${ch.name}` : `teams.channel.${team.name}.${ch.name}`;
      await point(sim, `Opening ${ch.name} in ${team.name}`);
      t.openChannel(w, ch.id);
      await settle();
      await point("teams.channel.tab.files", team.library ? "Choosing Shared" : "Choosing Files");
      t.setChannelTab(w, "files");
      await settle();
      const name = s("name");
      await point(`teams.fileOpen.${name}`, `Opening ${name}`);
      t.openPath(`${team.library ?? ""}/${ch.name}/${name}`);
      await settle();
      return;
    }
    case "openChannel": {
      const w = await ensureTeams();
      const ch = findChannel(st().teams, str || s("channel"));
      if (!ch) throw new Error(`No channel ${str}`);
      if (tm(w).view !== "teams") {
        await point("teams.rail.teams", "Opening Teams");
        t.setView(w, "teams");
        await settle();
      }
      await point(`teams.channel.${ch.name}`, `Opening ${ch.name}`);
      t.openChannel(w, ch.id);
      return;
    }
    case "postChannel": {
      await performTeams("openChannel", s("channel"), k);
      const w = t.mainId()!;
      const ch = findChannel(st().teams, s("channel"))!;
      await point("teams.channel.startPost", "Choosing Start a post");
      t.startPost(w);
      await settle();
      const box = `post:${ch.id}`;
      await point(`teams.compose.${box}`, "Typing the post");
      await typeChars(s("text"), (x) => t.setDraft(w, box, x), 35);
      await point(`teams.send.${box}`, "Pressing Enter to post");
      t.send(w, box);
      return;
    }
    case "replyPost": {
      const w = await ensureTeams();
      const postId = s("postId");
      await point(`teams.post.reply.${postId}`, "Choosing Reply");
      t.openReply(w, postId);
      await settle();
      const box = `reply:${postId}`;
      await typeChars(s("text"), (x) => t.setDraft(w, box, x), 35);
      await point(`teams.send.${box}`, "Sending the reply");
      t.send(w, box);
      return;
    }
    case "setStatus": {
      await ensureTeams();
      await point("teams.me", "Opening your profile picture");
      await point(`teams.status.${str}`, "Choosing a status");
      t.setStatus(str as Presence);
      return;
    }
    case "joinMeeting": {
      const eventId = s("eventId") || str;
      const from = s("from") || "teams";
      if (from === "reminder" && st().toasts.some((x) => x.eventId === eventId)) {
        await point("toast.reminder.join", "Choosing Join on the reminder");
        ctl.cal.joinFromReminder(eventId);
        await settle();
        return;
      }
      if (from === "outlook") {
        const w = await olMain();
        ctl.cal.openCalendar(w);
        await settle();
        ctl.cal.openEvent(w, eventId);
        await point("outlook.cal.card.join", "Choosing Join");
        ctl.cal.join(eventId, "outlook");
        await settle();
        return;
      }
      const w = await ensureTeams();
      await point("teams.rail.calendar", "Opening the calendar in Teams");
      t.setView(w, "calendar");
      await settle();
      await point(`teams.cal.join.${eventId}`, "Choosing Join");
      t.prejoin(eventId, "teams calendar");
      await settle();
      return;
    }
    case "prejoin": {
      await ensureMeeting();
      const r = run();
      if (!r || r.stage !== "prejoin") throw new Error("Not on the screen before the meeting");
      if (r.guest && typeof a.name === "string" && (r.pre.name ?? "") !== a.name) {
        await point("meeting.prejoin.name", "Typing your name");
        for (let i = 1; i <= a.name.length; i++) {
          t.prejoinSet("name", a.name.slice(0, i));
          await sleep(45);
        }
        await settle();
      }
      if (typeof a.bg === "string" && r.pre.bg !== a.bg) {
        await point("meeting.prejoin.effects", a.bg === "blur" ? "Effects and avatars: choosing Standard blur" : "Effects and avatars: choosing a background");
        await sleep(300);
        t.setBackground(a.bg as "none" | "blur" | "office" | "plain");
        await settle();
      }
      if (typeof a.camera === "boolean" && r.pre.camera !== a.camera) {
        await point("meeting.prejoin.camera", a.camera ? "Turning the camera on" : "Turning the camera off");
        t.prejoinSet("camera", a.camera);
        await settle();
      }
      if (r.pre.audio !== "computer") {
        await point("meeting.prejoin.audio.computer", "Choosing Computer audio");
        t.prejoinSet("audio", "computer");
        await settle();
      }
      if (typeof a.mic === "boolean" && run()!.pre.mic !== a.mic) {
        await point("meeting.prejoin.mic", a.mic ? "Turning the microphone on" : "Turning the microphone off");
        t.prejoinSet("mic", a.mic);
        await settle();
      }
      return;
    }
    case "joinNow": {
      await ensureMeeting();
      await point("meeting.prejoin.join", "Choosing Join now");
      t.joinNow();
      await settle();
      return;
    }
    case "setMic":
    case "setCamera": {
      await ensureMeeting();
      const want = arg === true || a.on === true;
      const r = run()!;
      const now = action === "setMic" ? r.mic : r.camera;
      if (now === want) return;
      const where = r.share ? (action === "setMic" ? "presenter.mic" : "presenter.camera") : action === "setMic" ? "meeting.mic" : "meeting.camera";
      await point(where, action === "setMic" ? (want ? "Unmuting the microphone" : "Muting the microphone") : want ? "Turning the camera on" : "Turning the camera off");
      if (action === "setMic") t.toggleMic();
      else t.toggleCamera();
      return;
    }
    case "waitAsk": {
      const ask = await waitFor((s("kind") || str) as Want["kind"], Number(a.timeout ?? 40_000));
      if (!ask) throw new Error(`Nobody asked for ${s("kind") || str}`);
      return;
    }
    case "talk": {
      await ensureMeeting();
      const ask = await waitFor("speak");
      if (!ask || ask.want.kind !== "speak") throw new Error("Nobody asked Jordan to speak");
      if (!run()!.mic) {
        await point("meeting.mic", "Unmuting the microphone first");
        t.toggleMic();
        await settle();
      }
      await point("meeting.talk", "Pressing Talk");
      t.talk(ask.want.line);
      await sleep(900);
      return;
    }
    case "shareWindow": {
      await ensureMeeting();
      await waitFor("share", 30_000);
      const match = (s("match") || str).toLowerCase();
      const win = st().wm.wins.find((w) => w.title.toLowerCase().includes(match) && w.app !== "teams");
      if (!win) throw new Error(`No window called ${match}`);
      if (!run()!.tray) {
        await point("meeting.share", "Choosing Share");
        t.setTray(true);
        await settle();
      }
      await point(`meeting.tray.window.${win.id}`, `Choosing the window ${win.title}`);
      t.shareWindow(win.id);
      await settle();
      return;
    }
    case "shareScreen": {
      await ensureMeeting();
      await point("meeting.share", "Choosing Share");
      t.setTray(true);
      await settle();
      await point("meeting.tray.screen", "Choosing Screen");
      t.shareScreen();
      return;
    }
    case "stopShare": {
      await waitFor("stopShare", 20_000);
      await point("presenter.stop", "Choosing Stop sharing");
      t.stopShare();
      await settle();
      return;
    }
    case "raiseHand": {
      await ensureMeeting();
      await waitFor("hand", 30_000);
      if (run()!.hand) return;
      await point("meeting.raise", "Choosing Raise");
      t.toggleHand();
      return;
    }
    case "meetingReact": {
      await ensureMeeting();
      await point("meeting.react", "Choosing React");
      t.meetingReact(str || "like");
      return;
    }
    case "meetingChat": {
      const w = await ensureMeeting();
      if (run()!.panel !== "chat") {
        await point("meeting.chat", "Opening the meeting chat");
        t.setPanel("chat");
        await settle();
      }
      await point("meeting.chat.input", "Typing in the chat");
      await sleep(400);
      await point("meeting.chat.send", "Sending it");
      t.meetingChat(str || s("text"));
      void w;
      return;
    }
    case "openPeople": {
      await ensureMeeting();
      if (run()!.panel === "people") return;
      await point("meeting.people", "Choosing People");
      t.setPanel("people");
      return;
    }
    case "leaveMeeting": {
      await ensureMeeting();
      await waitFor("leave", 60_000);
      await point("meeting.leave", "Choosing Leave");
      t.leave("leave");
      await settle();
      return;
    }

    /* ----- the Calendar in Outlook ----- */

    case "openCalendar": {
      const w = await olMain();
      await point("outlook.rail.calendar", "Opening the Calendar");
      ctl.cal.openCalendar(w);
      return;
    }
    case "calView": {
      const w = await olMain();
      if ((st().apps[w] as OutlookState).module !== "calendar") ctl.cal.openCalendar(w);
      await point(`outlook.cal.view.${str}`, `Choosing ${str}`);
      ctl.cal.setView(w, str as never);
      return;
    }
    case "openCalEvent": {
      const w = await olMain();
      if ((st().apps[w] as OutlookState).module !== "calendar") {
        await point("outlook.rail.calendar", "Opening the Calendar");
        ctl.cal.openCalendar(w);
        await settle();
      }
      const ev = calOf(st().mail).events.find((e) => e.id === str);
      if (ev) ctl.cal.goDay(w, ev.start);
      await settle();
      await point(`outlook.cal.event.${str}`, "Opening the event");
      ctl.cal.openEvent(w, str);
      return;
    }
    case "respondInvite": {
      const w = await olMain();
      const msgId = s("msgId");
      const msg = st().mail.messages.find((m) => m.id === msgId);
      if (!msg?.invite) throw new Error(`No invite ${msgId}`);
      const o = st().apps[w] as OutlookState;
      if (o.module !== "mail" || o.folder !== F.inbox) {
        await point("outlook.rail.mail", "Opening Mail");
        ctl.mail.setModule(w, "mail");
        ctl.mail.selectFolder(w, F.inbox);
        await settle();
      }
      if (!msg.focused) ctl.mail.setTab(w, "other");
      await point(`outlook.msg.${msgId}`, "Opening the invitation");
      ctl.mail.openMessage(w, msgId);
      await settle();
      const answer = s("answer") as "accepted" | "tentative" | "declined" | "proposed";
      if (answer === "proposed") {
        await point("outlook.invite.propose", "Choosing Propose new time");
        ctl.cal.openPropose(w, msg.invite.eventId, msgId);
        await settle();
        await point("outlook.propose.start", "Choosing the new start time");
        ctl.cal.setPropose(w, { start: s("start") });
        await sleep(300);
        if (s("end")) ctl.cal.setPropose(w, { end: s("end") });
        await point("outlook.propose.send", "Choosing Send");
        ctl.cal.sendPropose(w);
        return;
      }
      await point(`outlook.invite.${answer === "accepted" ? "accept" : answer === "tentative" ? "tentative" : "decline"}`, answer === "accepted" ? "Choosing Accept" : answer === "tentative" ? "Choosing Tentative" : "Choosing Decline");
      ctl.cal.answer(msg.invite.eventId, answer, { msgId });
      return;
    }
    case "newEvent": {
      const w = await olMain();
      if ((st().apps[w] as OutlookState).module !== "calendar") {
        await point("outlook.rail.calendar", "Opening the Calendar");
        ctl.cal.openCalendar(w);
        await settle();
      }
      await point("outlook.cal.new", "Choosing New event");
      ctl.cal.newEvent(w);
      await settle();
      await point("outlook.ev.title", "Typing a title");
      await typeChars(s("title"), (x) => ctl.cal.setDraft(w, { title: x }), 40);
      for (const p of (a.to as { text: string; address: string }[]) ?? []) {
        await point("outlook.ev.to", `Typing ${p.text}`);
        await typeChars(p.text, (x) => ctl.cal.setInput(w, x), 70);
        await point(`outlook.ev.pick.${p.address}`, "Choosing the person");
        ctl.cal.addAttendee(w, { name: nameOf(p.address), address: p.address });
        await settle();
      }
      if (typeof a.day === "number") {
        await point("outlook.ev.day", "Choosing the day");
        ctl.cal.setDraft(w, { day: dayStart(a.day as number) });
      }
      await point("outlook.ev.start", "Choosing the start time");
      ctl.cal.setDraft(w, { start: s("start") });
      await sleep(250);
      await point("outlook.ev.end", "Choosing the end time");
      ctl.cal.setDraft(w, { end: s("end") });
      if (a.teams) {
        await point("outlook.ev.teams", "Turning on Teams meeting");
        ctl.cal.setDraft(w, { teams: true });
      }
      if (s("location")) {
        await point("outlook.ev.location", "Adding the location");
        ctl.cal.setDraft(w, { location: s("location") });
      }
      if (s("body")) {
        await point("outlook.ev.body", "Writing a line about what it is for");
        await typeChars(s("body"), (x) => ctl.cal.setDraft(w, { body: x }), 25);
      }
      const send = a.send !== false && ((a.to as unknown[]) ?? []).length > 0;
      await point(send ? "outlook.ev.send" : "outlook.ev.save", send ? "Choosing Send" : "Choosing Save");
      ctl.cal.saveDraft(w, send);
      return;
    }
    case "removeCancelled": {
      const w = await olMain();
      const msgId = s("msgId") || str;
      const msg = st().mail.messages.find((m) => m.id === msgId);
      if (!msg?.invite) throw new Error(`No cancellation ${msgId}`);
      const o = st().apps[w] as OutlookState;
      if (o.module !== "mail") {
        await point("outlook.rail.mail", "Opening Mail");
        ctl.mail.setModule(w, "mail");
        await settle();
      }
      await point(`outlook.msg.${msgId}`, "Opening the cancellation");
      ctl.mail.openMessage(w, msgId);
      await settle();
      await point("outlook.invite.remove", "Choosing Remove from calendar");
      ctl.cal.removeFromCalendar(msg.invite.eventId, msgId);
      return;
    }
    case "dismissReminder": {
      await point("toast.reminder.dismiss", "Choosing Dismiss");
      ctl.cal.dismiss(str);
      return;
    }
    case "joinFromReminder": {
      await point("toast.reminder.join", "Choosing Join");
      ctl.cal.joinFromReminder(str);
      return;
    }
  }
  throw new Error(`Teams cannot "${action}" yet`);
}
