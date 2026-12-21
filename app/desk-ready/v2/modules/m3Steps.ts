/* Module 3 Do-it steps: the Harlow Packaging visit, on the ONE remembered
 * practice computer (desk2:pc). Pure data plus the pure checks in
 * m3Checks.ts, so the tests can read it without React.
 *
 * The day: Daniel invites Jordan to a Teams call with Tom Hale from Harlow
 * Packaging at 14:00. In the morning Jordan answers invitations and books a
 * planning meeting (Lesson 1). At 13:46 the reminder pops up and Jordan
 * joins the way the invite asks (Lesson 2), then takes part in the call
 * with their own hands (Lesson 3). Afterwards come four messages, each to
 * be sent the right way (Lesson 4), and the actions from the call, written
 * up and sent round (Lesson 5). Each step says what it needs; the
 * simulator adds what is missing and leaves the rest alone (ensure.ts). */

import type { DoIt, SimStep } from "../shell/types";
import type { SimSeed } from "../shell/sim";
import type { Needs } from "../win11/ensure";
import { MAIL_PEOPLE as P } from "../win11/seed";
import { ME, msg, type ReplyRule } from "../win11/outlook/mail";
import { at, inviteMessage, type CalEvent, type FreeBusy } from "../win11/outlook/cal";
import { HARLOW_DAYS, HARLOW_SCRIPT } from "../win11/teams/scripts";
import { meetingChatId } from "../win11/teams/teamsNeeds";
import type { ChatRule, TeamsNeeds } from "../win11/teams/tmState";
import {
  ADDR3,
  actionsEmailHold,
  actionsEmailStep,
  askThenLeaveStep,
  bookStep,
  dayRe,
  harlowActions,
  inviteStep,
  joinStep,
  meetingChatStep,
  ownReminderStep,
  peopleStep,
  prejoinStep,
  recapStep,
  removeCancelledStep,
  sendWayStep,
  shareStep,
  speakStep,
  stopThenHandStep,
  toldStep,
} from "./m3Checks";

/* ── the day ───────────────────────────────────────────────────────── */

/* Always a working day: on a Saturday or Sunday the practice day is the
 * Monday after, and every deadline is a working day named with its date
 * (scripts.ts harlowDays). The lesson clock moves to the same day. */
export const DAYS = HARLOW_DAYS;
export const TODAY = DAYS.today;
/** The next working day. */
export const TOMORROW = DAYS.tomorrow;
/** "Monday 7 December". */
export const TOMORROW_NAME = DAYS.name.tomorrow;
const DENTIST = DAYS.name.dentist;
const t = (h: number, m = 0) => at(TODAY, h, m);

const SIG = {
  daniel: "Daniel Okafor\nOffice Manager | Northfield Supplies\n01632 960 400",
  sarah: "Sarah Patel\nWarehouse Supervisor | Northfield Supplies\n01632 960 412",
  emma: "Emma Clarke\nHR Advisor | Northfield Supplies\n01632 960 407",
};

/* ── the calendar ──────────────────────────────────────────────────── */

const ev = (e: Partial<CalEvent> & Pick<CalEvent, "id" | "title" | "start" | "end" | "organiser">): CalEvent => ({ required: [ME], location: "", teams: false, body: "", response: "accepted", reminder: 15, ...e });

export const HARLOW_ASK = "Please join with your camera on and your microphone muted: the office will be busy. Jordan, please have the rota open in Excel, so we can show Tom our delivery mornings.";

export const EV = {
  huddle: ev({ id: "m3-ev-huddle", title: "Morning huddle", start: t(9), end: t(9, 15), organiser: P.daniel, required: [ME, P.sarah, P.priya], location: "Front office" }),
  induction: ev({ id: "m3-ev-induction", title: "Health and safety induction", start: t(11, 30), end: t(12, 30), organiser: P.emma, location: "Training room" }),
  harlow: ev({
    id: "m3-ev-harlow",
    title: "Harlow Packaging visit",
    start: t(14),
    end: t(14, 45),
    organiser: P.daniel,
    required: [ME, P.sarah, P.priya, P.tom],
    location: "Microsoft Teams Meeting",
    teams: true,
    script: HARLOW_SCRIPT,
    response: "none",
    body: `Hi all,\n\nTom Hale from Harlow Packaging is joining us on Teams to set up weekly deliveries.\n\n${HARLOW_ASK}\n\nThanks,\nDaniel`,
  }),
  walk: ev({ id: "m3-ev-walk", title: "Warehouse walk-round", start: t(11, 30), end: t(12), organiser: P.sarah, location: "Warehouse, bay A", response: "none", body: "Hi Jordan,\n\nI'd like to show you round the warehouse before Harlow's first delivery.\n\nSarah" }),
  fire: ev({ id: "m3-ev-fire", title: "Fire marshal briefing", start: t(16, 30), end: t(17), organiser: P.emma, location: "Training room", cancelled: true }),
};

/** Sarah's and Priya's afternoons: only 15:00 to 15:30 is free for all three. */
export const BUSY: FreeBusy[] = [
  { address: P.sarah.address, start: t(12, 30), end: t(13, 30) },
  { address: P.sarah.address, start: t(15, 30), end: t(16, 30) },
  { address: P.priya.address, start: t(13, 30), end: t(14) },
  { address: P.priya.address, start: t(16, 30), end: t(17, 30) },
];

/* ── the emails ────────────────────────────────────────────────────── */

export const M3_MAIL = {
  invHarlow: inviteMessage(EV.harlow, "m3-inv-harlow", t(9, 40), { from: P.daniel, to: [ME, P.sarah, P.priya, P.tom] }),
  invWalk: inviteMessage(EV.walk, "m3-inv-walk", t(9, 52), { from: P.sarah, to: [ME] }),
  book: msg({
    id: "m3-daniel-book",
    from: P.daniel,
    subject: "Planning meeting for the Harlow deliveries",
    time: t(9, 56),
    body: `Hi Jordan,\n\nCould you book 30 minutes this afternoon with Sarah and Priya, to plan the Harlow deliveries? Make it a Teams meeting, at a time all three of you are free.\n\nThanks,\nDaniel\n\n${SIG.daniel}`,
  }),
  cancel: msg({
    id: "m3-cancel-fire",
    from: P.emma,
    subject: "Canceled: Fire marshal briefing",
    time: t(9, 58),
    body: `Hi Jordan,\n\nSorry, I need to cancel this afternoon's fire marshal briefing. I'll send a new date soon.\n\nEmma\n\n${SIG.emma}`,
    invite: { eventId: "m3-ev-fire", kind: "cancelled" },
  }),
};

const answer = (id: string, from: { name: string; address: string }, body: string, when: ReplyRule["when"]): ReplyRule => ({ id, when, delayMs: 6000, once: false, reply: { id: `${id}-reply`, from, body } });

export const M3_RULES = {
  tomCredit: answer("r-m3-tom-credit", P.tom, "Hi Jordan,\n\nSorry about that. I'll send a credit note for the 2 pallets today.\n\nKind regards,\nTom Hale\nAccount Manager, Harlow Packaging", { to: P.tom.address, bodyIncludes: "credit" }),
  sarahActions: answer("r-m3-sarah-actions", P.sarah, `Thanks Jordan, bay C will be clear by ${DAYS.name.sarahBy}.\n\nSarah\n\n${SIG.sarah}`, { to: P.sarah.address, subjectIncludes: "harlow" }),
};

/* ── Teams ─────────────────────────────────────────────────────────── */

const chatRule = (id: string, chat: string, from: string, text: string, any?: string[]): ChatRule => ({ id, when: { chat, ...(any ? { any } : {}) }, delayMs: 4000, once: false, reply: { from, text } });
const channelRule = (id: string, channel: string, from: string, text: string, any?: string[]): ChatRule => ({ id, when: { channel, ...(any ? { any } : {}) }, delayMs: 5000, once: false, reply: { from, text } });

export const DANIEL_FOUR = "Four things before you go home, please. Send each one the right way.\n1. Ask Sarah if the warehouse printer is fixed.\n2. Ask Tom at Harlow for a credit note for invoice HP-2291: 2 pallets were missing.\n3. Let the warehouse team know Harlow's van now comes on Thursday mornings, by 9am.\n4. And book your dentist time off with Emma. That one's private, of course.";

export const M3_TEAMS = {
  four: { chatId: "chat-daniel", msg: { id: "m3-daniel-four", from: P.daniel.address, text: DANIEL_FOUR, time: t(15, 8) }, unread: true },
  thanks: { chatId: "chat-daniel", msg: { id: "m3-daniel-actions", from: P.daniel.address, text: "Thanks for today, Jordan. Don't forget to send the actions round.", time: t(15, 16) }, unread: true },
  sarahPrinter: chatRule("r-m3-sarah-printer", P.sarah.address, P.sarah.address, "Yes, it's working again since this morning. Thanks for checking!"),
  emmaPrivate: chatRule("r-m3-emma-private", P.emma.address, P.emma.address, "Of course, thanks for letting me know. I've put it in the diary."),
  danielDone: chatRule("r-m3-daniel-done", P.daniel.address, P.daniel.address, "Brilliant, thanks Jordan."),
  deliveries: channelRule("r-m3-ch-deliveries", "ch-deliveries", P.sarah.address, "Thanks Jordan, I'll keep the bay clear on Thursday mornings.", ["harlow", "thursday"]),
};

const MEETING = (state: "in" | "left", part: string): NonNullable<TeamsNeeds["meeting"]> => ({ eventId: EV.harlow.id, title: EV.harlow.title, script: HARLOW_SCRIPT, state, part, camera: true, mic: false });

/* ── seeds ─────────────────────────────────────────────────────────── */

const CAL_EVENTS = [EV.huddle, EV.induction, EV.harlow, EV.walk, EV.fire];
const accepted = (e: CalEvent): CalEvent => ({ ...e, response: "accepted" });

const morning = (needs: Needs): SimSeed => ({ open: ["outlook"], clock: "10:05", needs: { events: CAL_EVENTS, busy: BUSY, ...needs } });

/* ── Lesson 1: invitations ─────────────────────────────────────────── */

const ACCEPT_SAY = "Daniel has invited you to the Harlow Packaging visit at 14:00 today. Open his invitation in your Inbox, look at your day beside it, then press Accept.";
const WALK_SAY = "Sarah has invited you to a Warehouse walk-round at 11:30. Open her invitation: it clashes with your Health and safety induction. Sarah wants you there, so press Propose new time and offer a time today when you are free, such as 16:00.";
const BOOK_SAY = "Daniel's email asks you to book 30 minutes this afternoon with Sarah and Priya, as a Teams meeting, when all three of you are free. Open Calendar, press New event, add a title, invite them, switch on Teams meeting, find a clear time with the Scheduling Assistant, then press Send.";
const CANCEL_SAY = "Emma has cancelled this afternoon's Fire marshal briefing. Open her cancellation email in your Inbox and press Remove from calendar.";

export const INVITES_DO: DoIt = {
  format: "Answer and book",
  intro: "Four real calendar jobs in the practice Outlook: accept, propose a new time for a clash, book a meeting when everyone is free, and clear a cancelled meeting.",
  steps: [
    {
      kind: "sim",
      id: "m3-inv-accept",
      say: ACCEPT_SAY,
      hints: ["Invitations arrive in your Inbox like emails. The answer buttons sit on the invitation, with your day drawn beside it.", "Click Harlow Packaging visit in your Inbox. Your day shows you are free at 14:00, so press Accept."],
      didIt: "I opened Daniel's invitation, saw I was free at 14:00, and pressed Accept. Daniel gets an Accepted answer.",
      done: "Accepted. It is in your calendar, and Daniel knows you are coming.",
      seed: morning({ messages: [M3_MAIL.invHarlow] }),
      showMe: "outlook.msg.m3-inv-harlow",
      perform: [{ action: "respondInvite", arg: { msgId: "m3-inv-harlow", answer: "accepted" } }],
      commit: "auto",
      check: inviteStep({ eventId: EV.harlow.id, title: EV.harlow.title, organiser: "Daniel", want: "accept" }),
    },
    {
      kind: "sim",
      id: "m3-inv-clash",
      say: WALK_SAY,
      hints: ["Look at your day beside the invitation: two blocks at 11:30 means a clash, and the line under the time says so.", "Press Propose new time, choose a start time you are free, such as 16:00, and press Send."],
      didIt: "I opened Sarah's invitation, saw it clashed with the induction, pressed Propose new time, chose 16:00 to 16:30, and sent it.",
      done: "Sarah has a new time from you, and your induction stays put.",
      seed: morning({ messages: [M3_MAIL.invWalk] }),
      showMe: "outlook.msg.m3-inv-walk",
      perform: [{ action: "respondInvite", arg: { msgId: "m3-inv-walk", answer: "proposed", start: "16:00", end: "16:30" } }],
      commit: "auto",
      check: inviteStep({ eventId: EV.walk.id, title: EV.walk.title, organiser: "Sarah", want: "propose", day: TODAY }),
    },
    {
      kind: "sim",
      id: "m3-inv-book",
      say: BOOK_SAY,
      hints: ["New event is at the top left of the Calendar. The Scheduling Assistant puts everyone's day on one line, so you can see the gap.", "Title: Harlow deliveries planning. Invite Sarah Patel and Priya Shah. Today, 15:00 to 15:30 is the only time all three of you are free. Switch on Teams meeting, then Send."],
      didIt: "I opened Calendar, pressed New event, typed Harlow deliveries planning, invited Sarah and Priya, chose 15:00 to 15:30 when everyone is free, switched on Teams meeting and pressed Send.",
      done: "Booked at the one time everyone is free. Their answers will arrive in your Inbox.",
      seed: morning({ messages: [M3_MAIL.book], events: [accepted(EV.harlow), EV.huddle, EV.induction, EV.walk, EV.fire] }),
      showMe: "outlook.rail.calendar",
      perform: [
        {
          action: "newEvent",
          arg: { title: "Harlow deliveries planning", to: [{ text: "sar", address: P.sarah.address }, { text: "pri", address: P.priya.address }], day: TODAY, start: "15:00", end: "15:30", teams: true, body: "Plan the weekly Harlow deliveries.", send: true },
        },
      ],
      commit: "auto",
      check: bookStep({ people: [P.sarah.address, P.priya.address], day: TODAY, minutes: 30, from: 12, to: 17.5, teams: true, about: /harlow|deliver|plan/i, aboutSay: "Harlow deliveries planning", free: "15:00 to 15:30" }),
    },
    {
      kind: "sim",
      id: "m3-inv-cancel",
      say: CANCEL_SAY,
      hints: ["A cancelled meeting stays in your calendar, crossed out, until you remove it.", "Click Canceled: Fire marshal briefing in your Inbox, then press Remove from calendar on it."],
      didIt: "I opened Emma's cancellation and pressed Remove from calendar.",
      done: "Gone from your calendar, so the time is free again.",
      seed: morning({ messages: [M3_MAIL.cancel] }),
      showMe: "outlook.msg.m3-cancel-fire",
      perform: [{ action: "removeCancelled", arg: { msgId: "m3-cancel-fire" } }],
      commit: "auto",
      check: removeCancelledStep(EV.fire.id, "m3-cancel-fire", EV.fire.title),
    },
  ],
};

/* ── Lesson 2: joining ─────────────────────────────────────────────── */

const JOIN_EVENTS = [accepted(EV.harlow), EV.huddle, EV.induction];
const joining: SimSeed = { open: ["outlook"], clock: "13:46", needs: { events: JOIN_EVENTS, busy: BUSY, remind: [EV.harlow.id], teams: { meeting: { ...MEETING("in", "arrive"), state: "none" } } } };

export const JOIN_DO: DoIt = {
  format: "Join the call",
  intro: "The Harlow call starts at 14:00. Join it the way Daniel's invitation asks, then say hello and check who is there. Everything happens in the practice Teams.",
  steps: [
    {
      kind: "sim",
      id: "m3-join-open",
      say: "It's 13:46. A reminder pops up at the bottom right: Harlow Packaging visit, in 14 minutes. Press Join on the reminder. Join opens the setup screen, not the call, so you can get ready in good time. (Dismissed it? Open the meeting in your calendar and press Join there.)",
      hints: ["Reminders appear above the clock, 15 minutes before a meeting. A Teams meeting's reminder has a Join button.", "Press Join on the reminder at the bottom right of the screen."],
      didIt: "I pressed Join on the reminder, which opened the screen before the meeting in Teams.",
      done: "This is the screen before you go in. Nobody can see or hear you yet.",
      seed: joining,
      showMe: "toast.reminder.join",
      perform: [{ action: "joinMeeting", arg: { eventId: EV.harlow.id, from: "reminder" } }],
      commit: "auto",
      check: prejoinStep(EV.harlow.id, EV.harlow.title),
    },
    {
      kind: "sim",
      id: "m3-join-set",
      say: "Daniel's invite says: camera on, microphone muted. On this screen switch the camera on and the microphone off, and keep Computer audio chosen. At work you would wait here and press Join now a minute or two before it starts. Here the call is ready for you, so press Join now when you are set.",
      hints: ["The camera switch is under your picture. The microphone switch is under Computer audio, on the right. Teams starts with the microphone on.", "Click the camera switch so it turns purple, click the microphone switch so it turns grey, then press Join now."],
      didIt: "I switched the camera on and the microphone off, kept Computer audio, and pressed Join now.",
      done: "In the call, muted, with your camera on, as Daniel asked.",
      showMe: "meeting.prejoin.camera",
      perform: [{ action: "prejoin", arg: { camera: true, mic: false } }, { action: "joinNow" }],
      commit: "auto",
      check: joinStep({ eventId: EV.harlow.id, camera: true, mic: false, lateBy: 5, who: "Daniel" }),
    },
    {
      kind: "sim",
      id: "m3-join-chat",
      say: "Tom's sound is patchy, so he's typing. When Daniel asks, say hello to Tom in the meeting chat: press Chat at the top of the meeting, type a hello, and press Enter.",
      hints: ["Chat is the first button along the top of the meeting. It opens on the right, and everyone in the call can read it.", "Press Chat, type Hi Tom, nice to meet you, and press Enter."],
      didIt: "I opened the meeting chat and sent Hi Tom, nice to meet you.",
      done: "Everyone in the call can see your hello.",
      showMe: "meeting.chat",
      perform: [{ action: "waitAsk", arg: { kind: "chat" } }, { action: "meetingChat", arg: "Hi Tom, nice to meet you." }],
      commit: "auto",
      check: meetingChatStep(ADDR3.tom, "Tom"),
    },
    {
      kind: "sim",
      id: "m3-join-people",
      say: "Daniel asks whether Sarah has joined. Press People at the top of the meeting to see who is in it.",
      hints: ["People is next to Chat at the top. It lists everyone in the meeting, with their microphones.", "Press People. Sarah Patel is in the list."],
      didIt: "I pressed People and checked the list: Sarah is there.",
      done: "Everyone's here. Sarah was just on mute.",
      showMe: "meeting.people",
      perform: [{ action: "waitAsk", arg: { kind: "people" } }, { action: "openPeople" }],
      commit: "auto",
      check: peopleStep(),
    },
  ],
};

/* ── Lesson 3: in the call ─────────────────────────────────────────── */

const inCall: SimSeed = { open: ["outlook", "excel:Documents/Rotas/Rota 2026.xlsx"], clock: "14:02", needs: { events: JOIN_EVENTS, teams: { meeting: MEETING("in", "run") } } };

export const CALL_DO: DoIt = {
  format: "Run the call",
  intro: "You're in the Harlow call, muted, with the rota open in Excel behind it. Do what Daniel asks with the buttons in the call: talk, share the rota, stop, raise your hand, and leave at the end.",
  steps: [
    {
      kind: "sim",
      id: "m3-call-speak",
      say: "Daniel asks you to introduce yourself. You are muted, so first click Mic at the top of the meeting to unmute, then press Talk to say your line.",
      hints: ["A microphone with a line through it means nobody can hear you.", "Click Mic at the top (it turns purple), then press Talk on the card in the middle of the call."],
      didIt: "I clicked Mic to unmute, then pressed Talk to say hello to Tom.",
      done: "Tom heard you. Mute again when you've finished talking, if it's noisy.",
      seed: inCall,
      showMe: "meeting.mic",
      perform: [{ action: "talk" }],
      commit: "auto",
      check: speakStep,
    },
    {
      kind: "sim",
      id: "m3-call-share",
      say: "Daniel asks you to share the rota. Press Share at the top, then under Window choose the Excel window called Rota 2026 (not Screen, and not Outlook).",
      hints: ["Screen shows everything on your screen, email included. A window shows only that window.", "Press Share. Under Window, click the Excel picture labelled Rota 2026. A red border shows what everyone can see."],
      didIt: "I pressed Share and chose the Excel window with Rota 2026. Only the rota is on show.",
      done: "Only the rota is on show, with the red border round it. Tom can see your delivery mornings.",
      showMe: "meeting.share",
      perform: [{ action: "shareWindow", arg: { match: "Rota 2026" } }],
      commit: "auto",
      check: shareStep({ match: "Rota 2026", what: "the rota" }),
    },
    {
      kind: "sim",
      id: "m3-call-stop",
      say: "Tom has seen the rota. Press Stop sharing on the bar at the top of the screen. Then, when Daniel asks for questions, press Raise at the top of the meeting.",
      hints: ["While you share, a bar sits at the top of the screen. Stop sharing is the red button on it.", "Press Stop sharing. The meeting comes back. When Daniel asks for questions, press Raise."],
      didIt: "I pressed Stop sharing, then Raise when Daniel asked for questions.",
      done: "Not sharing any more, and your hand is up. Daniel will ask you to speak.",
      showMe: "presenter.stop",
      perform: [{ action: "stopShare" }, { action: "raiseHand" }],
      commit: "auto",
      check: stopThenHandStep,
    },
    {
      kind: "sim",
      id: "m3-call-leave",
      say: "Wait for Daniel to say go ahead, then press Talk to ask Tom your question (unmute first if you need to). When Daniel thanks everyone, press Leave at the top right.",
      hints: ["Talk only works with your microphone on. Leave is the red button at the far right of the top bar.", "Wait for Daniel to say go ahead. Unmute if needed, press Talk, wait for Tom's answer and Daniel's thanks, then press Leave."],
      didIt: "I pressed Talk to ask Tom about Thursday mornings, waited for Daniel to finish, then pressed Leave.",
      done: "You asked your question and left at the end, properly.",
      showMe: "meeting.talk",
      perform: [{ action: "talk" }, { action: "leaveMeeting" }],
      commit: "auto",
      check: askThenLeaveStep,
    },
  ],
};

/* ── Lesson 4: chat or email ───────────────────────────────────────── */

const afternoon = (needs: Needs): SimSeed => ({ open: ["teams"], clock: "15:10", needs: { events: JOIN_EVENTS, teams: { meeting: MEETING("left", "run"), messages: [M3_TEAMS.four], rules: [M3_TEAMS.sarahPrinter, M3_TEAMS.emmaPrivate, M3_TEAMS.deliveries] }, ...needs } });

export const CHAT_DO: DoIt = {
  format: "Chat or email?",
  intro: "Daniel has sent four things to do in his Teams chat. For each one, choose Teams chat, email or a channel, and send it there for real.",
  steps: [
    {
      kind: "sim",
      id: "m3-chat-printer",
      say: "First on Daniel's list: ask Sarah if the warehouse printer is fixed. It's a quick question nobody needs to keep, so send it in a Teams chat to Sarah.",
      hints: ["Quick, and nobody needs it next week? Chat.", "In Teams, click Sarah Patel in the chat list, type your question about the printer, and press Enter."],
      didIt: "I opened Sarah's chat in Teams and asked if the warehouse printer is fixed.",
      done: "Quick question, quick answer, no inbox clutter.",
      seed: afternoon({}),
      showMe: "teams.chat.row.chat-sarah",
      perform: [{ action: "sendChat", arg: { chat: P.sarah.address, text: "Hi Sarah, is the warehouse printer fixed yet?" } }],
      commit: "auto",
      check: sendWayStep({ how: "chat", to: P.sarah.address, toName: "Sarah", needs: [{ re: /printer/i, say: "ask about the warehouse printer" }], topic: /printer/i, why: "A quick yes-or-no question goes in a chat: it pops up for her straight away, and nobody needs a record of it." }),
    },
    {
      kind: "sim",
      id: "m3-chat-credit",
      say: "Next: ask Tom Hale at Harlow Packaging for a credit note for invoice HP-2291, because 2 pallets were missing. Money needs a record, and Tom works for another company, so email him from Outlook.",
      hints: ["Money, other companies and anything people need to find again: email.", "Open Outlook, click New mail, choose Tom Hale, put the invoice number in the subject, ask for a credit note for the 2 missing pallets, and Send."],
      didIt: "I emailed Tom Hale from Outlook asking for a credit note for invoice HP-2291 and the 2 missing pallets.",
      done: "In writing, with the invoice number, so both companies have a record.",
      seed: afternoon({ rules: [M3_RULES.tomCredit] }),
      showMe: "taskbar.outlook",
      perform: [
        { action: "openOutlook" },
        { action: "newMail" },
        { action: "addRecipient", arg: { text: "tom", field: "to", address: P.tom.address } },
        { action: "typeSubject", arg: "Invoice HP-2291: credit note for 2 pallets" },
        { action: "typeBody", arg: "Hi Tom,\nInvoice HP-2291 charges us for 12 pallets, but only 10 arrived. Could you send a credit note for the 2 missing pallets?\nKind regards,\nJordan" },
        { action: "sendMail" },
      ],
      commit: "auto",
      check: sendWayStep({
        how: "email",
        to: P.tom.address,
        toName: "Tom",
        needs: [
          { re: /HP\s*-?\s*2291/i, say: "say which invoice, HP-2291" },
          { re: /\bcredit/i, say: "ask for a credit note" },
        ],
        topic: /credit|2291/i,
        why: "Tom works for another company, and money needs a record both sides can find.",
      }),
    },
    {
      kind: "sim",
      id: "m3-chat-channel",
      say: "Next: the whole warehouse team needs to know that Harlow's van now comes on Thursday mornings, by 9am. In Teams, open the Northfield Supplies team, choose the Deliveries channel, press Start a post, and post it there.",
      hints: ["A channel is for news the whole team needs. Teams is on the left rail; Deliveries is one of the channels.", "Click Teams on the left, then Deliveries, then Start a post. Say Harlow's van comes on Thursday mornings by 9am, and press Enter."],
      didIt: "I opened the Deliveries channel, pressed Start a post, and posted that Harlow's van now comes on Thursday mornings by 9am.",
      done: "The whole team can see it in the channel where they look for deliveries.",
      seed: afternoon({}),
      showMe: "teams.rail.teams",
      perform: [{ action: "postChannel", arg: { channel: "Deliveries", text: "From this week, Harlow's van comes on Thursday mornings, by 9am." } }],
      commit: "auto",
      check: sendWayStep({
        how: "channel",
        to: "Deliveries",
        toName: "the Deliveries channel",
        needs: [
          { re: /harlow/i, say: "say it's about Harlow's van" },
          { re: /\bthu(r|rs)?(day|sday)?s?\b/i, say: "say the day, Thursday" },
          { re: /\b0?9\s*(am|a\.m\.)|\b09[:.]00\b|\bnine\b|\b9\b/i, say: "say the time, by 9am" },
        ],
        topic: /harlow|thursday|van/i,
        why: "Delivery news for the whole team goes in the Deliveries channel, where everyone in the warehouse looks for it.",
      }),
    },
    {
      kind: "sim",
      id: "m3-chat-private",
      say: `Last: you have a dentist appointment on ${DENTIST} at 3pm and need to leave early. That's private, just for Emma in HR. Tell her in a one-to-one Teams chat (an email to her is fine too), not in a channel or a group chat.`,
      hints: ["Private things go to the one person who needs them, never to a channel or a group.", `Click Emma Clarke in the chat list (not Office team), say you have a dentist appointment on ${DENTIST} at 3pm and need to leave early, and press Enter.`],
      didIt: `I opened Emma's own chat and told her about the dentist appointment on ${DENTIST} at 3pm.`,
      done: "Only Emma knows, which is how it should be.",
      seed: afternoon({}),
      showMe: "teams.chat.row.chat-emma",
      perform: [{ action: "sendChat", arg: { chat: P.emma.address, text: `Hi Emma, I have a dentist appointment on ${DENTIST} at 3pm, so I'd like to leave early that day. Is that OK?` } }],
      commit: "auto",
      check: sendWayStep({
        how: "private",
        to: P.emma.address,
        toName: "Emma",
        needs: [
          { re: /dentist|appointment/i, say: "say it's for a dentist appointment" },
          { re: dayRe(DAYS.dentist), say: `say which day, ${DENTIST}` },
        ],
        topic: /dentist|appointment/i,
        why: "A private matter goes to the one person who needs it.",
      }),
    },
  ],
};

/* ── Lesson 5: the actions ─────────────────────────────────────────── */

const after = (needs: Needs): SimSeed => ({ open: ["teams"], clock: "15:20", needs: { events: JOIN_EVENTS, teams: { meeting: MEETING("left", "run"), messages: [M3_TEAMS.thanks], rules: [M3_TEAMS.danielDone] }, ...needs } });
export const MEET_CHAT = meetingChatId(EV.harlow.id);

export const ACTIONS_WANT = {
  people: [P.sarah.address, P.priya.address],
  allowed: [P.daniel.address],
  subject: /harlow/i,
  subjectSay: "Actions from the Harlow Packaging visit",
  actions: harlowActions(DAYS),
};

export const ACTIONS_DO: DoIt = {
  format: "Write up the actions",
  intro: "The Harlow call is over. Read what was said, email the actions to the people who have them, put your own in your calendar, and tell Daniel it's done.",
  steps: [
    {
      kind: "sim",
      id: "m3-act-recap",
      say: "In Teams, open the Harlow Packaging visit chat in your chat list, then choose Recap to read what was said in the call.",
      hints: ["A meeting has its own chat, named after the meeting. After the call it holds the transcript.", "Click Harlow Packaging visit in the chat list, then the Recap tab at the top (or the card in the chat)."],
      didIt: "I opened the Harlow Packaging visit chat and chose Recap, the transcript of the call.",
      done: "Every action said in the call is in the transcript. Keep it open while you write.",
      seed: after({}),
      showMe: `teams.chat.row.${MEET_CHAT}`,
      perform: [{ action: "openChat", arg: MEET_CHAT }, { action: "openRecap" }],
      commit: "auto",
      check: recapStep(MEET_CHAT),
    },
    {
      kind: "sim",
      id: "m3-act-email",
      say: `Email the actions from the call to everyone who has one: Sarah and Priya (Daniel on Cc if you like). Name the meeting in the subject. One line per action: who, what and by when. Your own action goes in too (by ${TOMORROW_NAME}).`,
      hints: ["Read the Recap for three things: who, what, by when. Sarah, Priya and you each have one. Tom has none.", `To: Sarah Patel and Priya Shah. Subject: Actions from the Harlow Packaging visit. Then: Sarah: clear bay C by ${DAYS.name.sarahBy}. Priya: set Harlow up on the payment system by ${DAYS.name.priyaBy}. Me: update the delivery rota by ${TOMORROW_NAME}.`],
      didIt: `I emailed Sarah and Priya, Daniel on Cc, with the subject Actions from the Harlow Packaging visit and one line each: Sarah, bay C by ${DAYS.name.sarahBy}; Priya, the payment system by ${DAYS.name.priyaBy}; me, the delivery rota by ${TOMORROW_NAME}.`,
      done: "Everyone with an action has it in writing, with a date.",
      seed: after({ rules: [M3_RULES.sarahActions] }),
      showMe: "taskbar.outlook",
      perform: [
        { action: "openOutlook" },
        { action: "newMail" },
        { action: "addRecipient", arg: { text: "sar", field: "to", address: P.sarah.address } },
        { action: "addRecipient", arg: { text: "pri", field: "to", address: P.priya.address } },
        { action: "addRecipient", arg: { text: "dan", field: "cc", address: P.daniel.address } },
        { action: "typeSubject", arg: "Actions from the Harlow Packaging visit" },
        { action: "typeBody", arg: `Hi Sarah and Priya,\nHere are the actions from today's call with Tom:\nSarah: clear bay C for Harlow's Thursday delivery by ${DAYS.name.sarahBy}.\nPriya: set Harlow up on the payment system by ${DAYS.name.priyaBy}.\nMe: update the delivery rota with Harlow on Thursday mornings by ${TOMORROW_NAME}.\nThanks,\nJordan` },
        { action: "sendMail" },
      ],
      commit: "auto",
      check: actionsEmailStep(ACTIONS_WANT),
      holdSend: actionsEmailHold(ACTIONS_WANT),
    },
    {
      kind: "sim",
      id: "m3-act-calendar",
      say: `Put your own action in your calendar so it gets done: open Outlook's Calendar, press New event, title it Update the delivery rota, set it for ${TOMORROW_NAME} in the morning, 30 minutes, with nobody invited, and press Save.`,
      hints: ["An event with nobody invited is a reminder just for you. The button says Save instead of Send.", `Calendar, New event, title Update the delivery rota, ${TOMORROW_NAME}, 09:30 to 10:00, then Save.`],
      didIt: `I made an event for ${TOMORROW_NAME}, 09:30 to 10:00, called Update the delivery rota, and saved it.`,
      done: "Your own action has a slot in your calendar, and a reminder.",
      seed: after({}),
      showMe: "outlook.rail.calendar",
      perform: [{ action: "newEvent", arg: { title: "Update the delivery rota", to: [], day: TOMORROW, start: "09:30", end: "10:00", send: false } }],
      commit: "auto",
      check: ownReminderStep(TOMORROW, /rota/i, "Update the delivery rota"),
    },
    {
      kind: "sim",
      id: "m3-act-tell",
      say: "Daniel asked you to send the actions round. Tell him it's done, in one line, in his Teams chat.",
      hints: ["Closing the loop is quick: a chat, not an email.", "In Teams, click Daniel Okafor in the chat list, type Done, I've emailed the actions round, and press Enter."],
      didIt: "I told Daniel in his Teams chat: Done, I've emailed the actions round.",
      done: "Daniel knows it's done without having to ask.",
      seed: after({}),
      showMe: "teams.chat.row.chat-daniel",
      perform: [{ action: "sendChat", arg: { chat: P.daniel.address, text: "Done, I've emailed the actions round." } }],
      commit: "auto",
      check: toldStep,
    },
  ],
};

export const M3_DO = [INVITES_DO, JOIN_DO, CALL_DO, CHAT_DO, ACTIONS_DO];
export const M3_SIM_STEPS = M3_DO.flatMap((d) => d.steps).filter((s): s is SimStep => s.kind === "sim");
