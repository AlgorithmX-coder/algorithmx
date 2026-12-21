/* Module 3 Do-it checks: meetings and messages, judged on what was really
 * done on the practice computer: the answer sent to an invitation, the
 * meeting booked, how Jordan joined the call (camera, microphone, on time),
 * what was shared and stopped, the hand, leaving, which app each message
 * went in and to whom, and the actions email measured against what was
 * actually said in the call.
 *
 * Pure functions of the events since the step began (StepCtx.raw) and the
 * computer as it is now (StepCtx.mail, StepCtx.teams). Never the page. Every
 * careless attempt the brief names is refused with a kind, specific reason,
 * and good answers in several natural wordings pass (m3Checks.test.ts). */

import { fail, pass, pending, type CheckResult, type SimEvent, type StepCtx } from "../shell/sim";
import type { HarlowDays } from "../win11/teams/scripts";
import { workdayName } from "../win11/outlook/cal";
import type { SendPreview } from "../win11/types";
import { lastHeld } from "./m1Checks";

/** A day as people write it: its weekday (Wed, Weds, Wednesday), its date
 *  (9 December, 9th Dec, 9/12), and "tomorrow" when that is what it is. */
export function dayRe(t: number, tomorrow = false): RegExp {
  const d = new Date(t);
  const wd = d.toLocaleDateString("en-GB", { weekday: "long" }).toLowerCase();
  const month = d.toLocaleDateString("en-GB", { month: "long" }).toLowerCase();
  const n = d.getDate();
  const m = d.getMonth() + 1;
  const extra: Record<string, string> = { tuesday: "tues", wednesday: "weds", thursday: "thurs?" };
  const parts = [
    "\\b" + wd.slice(0, 3) + "(" + wd.slice(3) + ")?\\b",
    ...(extra[wd] ? ["\\b" + extra[wd] + "\\b"] : []),
    "\\b" + n + "(st|nd|rd|th)?\\s+(of\\s+)?" + month.slice(0, 3),
    "\\b0?" + n + "[/.]0?" + m + "\\b",
    ...(tomorrow ? ["\\btomorrow\\b"] : []),
  ];
  return new RegExp(parts.join("|"), "i");
}

/* ── reading the event log ─────────────────────────────────────────── */

type E = SimEvent & Record<string, unknown>;
export const of = (ctx: StepCtx, type: string): E[] => ((ctx.raw ?? []) as E[]).filter((e) => e.type === type);
const lastOf = (ctx: StepCtx, type: string): E | undefined => of(ctx, type).slice(-1)[0];
const str = (v: unknown) => (typeof v === "string" ? v : "");
const arr = (v: unknown) => (Array.isArray(v) ? (v as unknown[]).filter((x): x is string => typeof x === "string") : []);
const low = (s: string) => s.toLowerCase();
const has = (list: string[], a: string) => list.some((x) => low(x) === low(a));
const pad = (n: number) => String(n).padStart(2, "0");
const hm = (t: number) => `${pad(new Date(t).getHours())}:${pad(new Date(t).getMinutes())}`;
const span = (a: number, b: number) => `${hm(a)} to ${hm(b)}`;
const dayStart = (t: number) => {
  const d = new Date(t);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
};

export const ADDR3 = {
  daniel: "daniel.okafor@northfieldsupplies.example",
  sarah: "sarah.patel@northfieldsupplies.example",
  priya: "priya.shah@northfieldsupplies.example",
  emma: "emma.clarke@northfieldsupplies.example",
  tom: "tom.hale@harlowpackaging.example",
  allStaff: "all.staff@northfieldsupplies.example",
  me: "jordan.miles@northfieldsupplies.example",
};
const NAME: Record<string, string> = {
  [ADDR3.daniel]: "Daniel",
  [ADDR3.sarah]: "Sarah",
  [ADDR3.priya]: "Priya",
  [ADDR3.emma]: "Emma",
  [ADDR3.tom]: "Tom",
  [ADDR3.allStaff]: "All Staff",
};
const nameOf = (a: string) => NAME[low(a)] ?? a;

/* ── Lesson 1: invitations and booking ─────────────────────────────── */

export interface InviteWant {
  eventId: string;
  title: string;
  organiser: string;
  /** "accept": free, so Accept. "propose": it clashes and they want you there. */
  want: "accept" | "propose";
  /** For a proposal: the day it must stay on, and working hours. */
  day?: number;
}

/** Answering an invitation the way your calendar says. */
export function inviteStep(w: InviteWant) {
  return (ctx: StepCtx): CheckResult => {
    const a = of(ctx, "inviteAnswered").filter((e) => e.eventId === w.eventId).slice(-1)[0];
    if (!a) {
      const other = lastOf(ctx, "inviteAnswered");
      if (other) return fail(`You answered ${str(other.title)}. This step is about ${w.organiser}'s invitation, ${w.title}. Open it in your Inbox and answer that one.`);
      return pending();
    }
    const answer = str(a.answer);
    const clashes = arr(a.clashes);
    if (w.want === "accept") {
      if (answer === "accepted") return pass();
      if (answer === "tentative") return fail(`Tentative tells ${w.organiser} you might not come. Your calendar is free then and he wants you there, so press Accept instead.`);
      if (answer === "declined") return fail(`You declined it, but your calendar is free then and ${w.organiser} wants you there. Open the invitation again and press Accept.`);
      return fail(`You proposed a new time, but you are free at the time ${w.organiser} chose. Open the invitation again and press Accept.`);
    }
    if (answer === "accepted") return fail(`You accepted a meeting that clashes with ${clashes.join(" and ") || "something already in your calendar"}. You can't be in two places at once. Open the invitation again, press Propose new time and choose a time you are free.`);
    if (answer === "declined") return fail(`${w.organiser} wants you there, so don't just decline. Open the invitation again and press Propose new time, then choose a time you are free.`);
    if (answer === "tentative") return fail(`Tentative leaves ${w.organiser} guessing, and the time still clashes with ${clashes.join(" and ") || "your calendar"}. Press Propose new time and offer a time you are free.`);
    const p = a.proposal as { start: number; end: number } | undefined;
    if (!p) return fail("Choose a new start and end time, then press Send.");
    if (w.day !== undefined && dayStart(p.start) !== dayStart(w.day)) return fail(`You proposed a different day. ${w.organiser} asked for today: choose a free time today.`);
    const pc = arr(a.proposalClashes);
    if (pc.length) return fail(`You are busy at ${span(p.start, p.end)} too: ${pc.join(" and ")}. Look at your day beside the invitation and pick a clear time.`);
    if (new Date(p.start).getHours() < 8 || new Date(p.end).getHours() + new Date(p.end).getMinutes() / 60 > 18) return fail("That time is outside working hours. Choose a time between 08:00 and 18:00.");
    return pass(`You offered ${span(p.start, p.end)}, a time you are free.`);
  };
}

export interface BookWant {
  /** Who must be invited. */
  people: string[];
  /** The day (any time on it). */
  day: number;
  minutes: number;
  /** Earliest start and latest end, as hours. */
  from: number;
  to: number;
  teams: boolean;
  /** Words the title should have one of. */
  about: RegExp;
  aboutSay: string;
  /** The one free time, for the hint in a refusal. */
  free: string;
}

/** Booking a meeting at a time everyone is free. */
export function bookStep(w: BookWant) {
  return (ctx: StepCtx): CheckResult => {
    const e = lastOf(ctx, "eventSaved");
    if (!e) return pending();
    const att = arr(e.attendees);
    const start = Number(e.start);
    const end = Number(e.end);
    if (!e.sent || !att.length) return fail(`You saved it in your own calendar only, so nobody else knows about it. Open it, add ${w.people.map(nameOf).join(" and ")} in Invite attendees, and press Send.`);
    const missing = w.people.filter((p) => !has(att, p));
    if (missing.length) return fail(`${missing.map(nameOf).join(" and ")} ${missing.length > 1 ? "are" : "is"} not invited. Open the meeting in your calendar, press Edit, add ${missing.length > 1 ? "them" : "them"} in Invite attendees and send it again.`);
    const extra = att.filter((a) => !has(w.people, a) && low(a) !== ADDR3.daniel);
    if (extra.length) return fail(`${extra.map(nameOf).join(" and ")} ${extra.length > 1 ? "were" : "was"} not asked for. Invite just ${w.people.map(nameOf).join(" and ")}.`);
    if (dayStart(start) !== dayStart(w.day)) return fail(`It's on the wrong day. Daniel asked for today, ${new Date(w.day).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}.`);
    const mins = Math.round((end - start) / 60_000);
    if (mins !== w.minutes) return fail(`It's ${mins} minutes long. Daniel asked for ${w.minutes} minutes: set the end time ${w.minutes} minutes after the start.`);
    if (new Date(start).getHours() < w.from || end > dayStart(w.day) + w.to * 3_600_000) return fail(`It's at ${span(start, end)}. Daniel asked for the afternoon, between ${pad(w.from)}:00 and ${Math.floor(w.to)}:${pad(Math.round((w.to % 1) * 60))}.`);
    const clashes = (e.clashes as { who: string; title?: string }[] | undefined) ?? [];
    if (clashes.length) {
      const said = clashes.map((c) => (low(c.who) === ADDR3.me ? `you have ${c.title ?? "something else"}` : `${nameOf(c.who)} is busy`)).join(", and ");
      return fail(`At ${span(start, end)} ${said}. Open the Scheduling Assistant and look for the gap where every row is clear. Only ${w.free} works.`);
    }
    if (w.teams && !e.teams) return fail("Daniel asked for a Teams meeting. Open it, switch on Teams meeting at the top, and send it again.");
    if (!w.about.test(str(e.title))) return fail(`Give it a title that says what it is about, like "${w.aboutSay}".`);
    return pass();
  };
}

/** "Remove from calendar" on a cancelled meeting. */
export function removeCancelledStep(eventId: string, msgId: string, title: string) {
  return (ctx: StepCtx): CheckResult => {
    if (of(ctx, "cancelledRemoved").some((e) => e.eventId === eventId)) return pass();
    if (of(ctx, "mailDeleted").some((e) => e.id === msgId)) {
      const still = ctx.mail?.cal?.events.some((e) => e.id === eventId);
      if (still) return fail(`You deleted the email, but ${title} is still in your calendar. Open the cancellation in Deleted Items, or the meeting in your calendar, and press Remove from calendar.`);
    }
    return pending();
  };
}

/* ── Lesson 2: joining the call ─────────────────────────────────────── */

export function prejoinStep(eventId: string, title: string) {
  return (ctx: StepCtx): CheckResult => {
    if (of(ctx, "meetingPrejoin").some((e) => e.eventId === eventId)) return pass();
    if (of(ctx, "meetingPrejoin").length) return fail(`That's a different meeting. Join ${title}.`);
    if (of(ctx, "reminderDismissed").some((e) => e.eventId === eventId)) return pending("You dismissed the reminder. Join from your calendar instead: open the meeting in Outlook's Calendar or Teams' Calendar and press Join.");
    return pending();
  };
}

export interface JoinWant {
  eventId: string;
  camera: boolean;
  mic: boolean;
  /** Most minutes after the start that still counts as on time. */
  lateBy: number;
  who: string;
}

/** Joining the way the invitation asks. */
export function joinStep(w: JoinWant) {
  return (ctx: StepCtx): CheckResult => {
    const j = of(ctx, "meetingJoined").filter((e) => e.eventId === w.eventId).slice(-1)[0];
    if (!j) return pending();
    const again = "Press Leave at the top right, then Rejoin, and set it on the screen before you go in.";
    if (j.audio === "none") return fail(`You joined with Don't use audio, so you can't hear anyone and nobody can hear you. ${again}`);
    if (Boolean(j.mic) !== w.mic) return fail(w.mic ? `You joined muted, but ${w.who} asked for microphones on. ${again}` : `You joined with your microphone on, and ${w.who} asked everyone to join muted, so the noise around you went into the call. ${again}`);
    if (Boolean(j.camera) !== w.camera) return fail(w.camera ? `You joined with your camera off, and ${w.who} asked for cameras on. ${again}` : `You joined with your camera on, and ${w.who} asked for cameras off. ${again}`);
    const late = Number(j.minutesLate);
    if (late > w.lateBy) return fail(`You joined ${late} minutes after it started. Join a minute or two before the start time, so nobody waits for you.`);
    return pass(late < 0 ? `You were in ${-late} minute${late === -1 ? "" : "s"} early.` : undefined);
  };
}

const HELLO = /\b(hi|hello|hey|hiya|morning|afternoon|welcome|nice to meet|good to meet|pleased to meet|great to meet|tom)\b/i;

/** Saying hello in the meeting chat (not a private chat). */
export function meetingChatStep(to: string, toName: string) {
  return (ctx: StepCtx): CheckResult => {
    const m = lastOf(ctx, "meetingChatSent");
    if (m) return HELLO.test(str(m.text)) ? pass() : fail(`That went to the meeting chat, but it doesn't say hello. Say hello to ${toName}, for example "Hi ${toName}, nice to meet you."`);
    const side = of(ctx, "chatSent").find((e) => has(arr(e.to), to) && e.kind === "one");
    if (side) return fail(`That went to ${toName}'s own chat, not the meeting. Go back to the meeting window, press Chat at the top, and say hello there, where everyone can see it.`);
    return pending();
  };
}

export function peopleStep() {
  return (ctx: StepCtx): CheckResult => (of(ctx, "meetingPanel").some((e) => e.panel === "people") ? pass() : pending());
}

/* ── Lesson 3: running the call ─────────────────────────────────────── */

/** Unmute, then speak. */
export function speakStep(ctx: StepCtx): CheckResult {
  const spoke = of(ctx, "meetingSpoke");
  if (spoke.some((e) => !e.muted)) return pass();
  if (spoke.some((e) => e.muted)) return fail("Nobody heard that: your microphone was muted. Click Mic at the top (or Unmute on the note), then press Talk again.");
  return pending();
}

export interface ShareWant {
  /** Part of the window's title, e.g. "Rota 2026". */
  match: string;
  what: string;
}

/** Share the one window asked for. */
export function shareStep(w: ShareWant) {
  return (ctx: StepCtx): CheckResult => {
    const s = lastOf(ctx, "shareStarted");
    if (!s) return of(ctx, "shareTrayOpened").length ? pending(`Under Window, choose the Excel window with ${w.what}.`) : pending();
    if (s.kind === "screen") return fail(`You shared your whole screen, so everyone could see everything on it, your inbox included. Press Stop sharing, then Share again and choose just the Excel window with ${w.what}, under Window.`);
    const title = str(s.title);
    if (!low(title).includes(low(w.match))) {
      const what = s.app === "outlook" ? "your email" : s.app === "teams" ? "Teams" : title;
      return fail(`You shared ${title}, so everyone saw ${what} instead of ${w.what}. Press Stop sharing, then Share again and choose the Excel window called ${w.match}.`);
    }
    return pass();
  };
}

/** Stop sharing, then raise your hand. */
export function stopThenHandStep(ctx: StepCtx): CheckResult {
  const raw = (ctx.raw ?? []) as E[];
  const sharingNow = !!ctx.teams?.meeting?.share;
  const handAt = raw.map((e) => e.type).lastIndexOf("handRaised");
  const stops = raw.map((e, i) => (e.type === "shareStopped" ? i : -1)).filter((i) => i >= 0);
  const starts = raw.map((e, i) => (e.type === "shareStarted" ? i : -1)).filter((i) => i >= 0);
  if (handAt >= 0) {
    const stopBefore = stops.filter((i) => i < handAt).pop() ?? -1;
    const startBefore = starts.filter((i) => i < handAt).pop() ?? -1;
    /* still sharing when the hand went up: a share since the last stop, or no stop yet and the share still going (or only stopped after) */
    const sharingThen = startBefore > stopBefore || (stopBefore < 0 && (sharingNow || stops.some((i) => i > handAt)));
    if (sharingThen) return fail("You raised your hand while still sharing the rota, so everyone is still looking at it. Press Stop sharing on the bar at the top of the screen first, then Raise.");
    return pass();
  }
  if (sharingNow) return pending();
  return stops.length ? pending("Sharing stopped. Now, when Daniel asks for questions, press Raise at the top of the meeting.") : pending();
}

/** Ask the question out loud, then leave properly at the end. */
export function askThenLeaveStep(ctx: StepCtx): CheckResult {
  const left = lastOf(ctx, "meetingLeft");
  const spoke = of(ctx, "meetingSpoke").filter((e) => !e.muted);
  if (left) {
    if (left.early) return fail("You left before Daniel finished the meeting, so you missed the end. Press Rejoin, ask your question when he says go ahead, and leave once he thanks everyone.");
    if (!spoke.length) return fail("You left without asking your question. Press Rejoin, and when Daniel says go ahead, press Talk.");
    return pass();
  }
  if (of(ctx, "meetingSpoke").some((e) => e.muted) && !spoke.length) return fail("Nobody heard your question: you were muted. Click Mic to unmute, then press Talk again.");
  return spoke.length ? pending("Question asked. When Daniel thanks everyone, press Leave at the top right.") : pending();
}

/* ── Lesson 4: chat or email ───────────────────────────────────────── */

export interface ChannelWant {
  /** Where it should go: a 1:1 Teams chat, an email, or a channel. */
  how: "chat" | "email" | "channel" | "private";
  /** For chat, email and private: the person. For channel: the channel name. */
  to: string;
  toName: string;
  /** Words the message must have (each: any of the patterns). */
  needs: { re: RegExp; say: string }[];
  /** Words that mark it as this message (to spot it sent the wrong way). */
  topic: RegExp;
  /** Why this way. */
  why: string;
}

const textOfMail = (e: E) => `${str(e.subject)}\n${str(e.ownBody) || str(e.body)}`;

/** A post that is still up in its channel (not deleted since). */
const stillUp = (ctx: StepCtx, e: E) => {
  if (of(ctx, "channelPostDeleted").some((x) => x.postId === e.postId)) return false;
  const post = ctx.teams?.teams.flatMap((t) => t.channels).flatMap((c) => c.posts).find((x) => x.id === e.postId);
  return post ? !post.deleted : true;
};

/** Sending a message the right way, in the right app, to the right people. */
export function sendWayStep(w: ChannelWant) {
  return (ctx: StepCtx): CheckResult => {
    const chats = of(ctx, "chatSent");
    const mails = of(ctx, "mailSent");
    const posts = [...of(ctx, "channelPosted"), ...of(ctx, "channelReplied")];
    const facts = (text: string): string | null => {
      const miss = w.needs.find((n) => !n.re.test(text));
      return miss ? miss.say : null;
    };
    // The right way first: if it went the right way, judge its words.
    if (w.how === "chat" || w.how === "private") {
      const right = chats.filter((e) => e.kind === "one" && has(arr(e.to), w.to)).slice(-1)[0];
      const viaMail = w.how === "private" ? mails.filter((e) => has(arr(e.to), w.to)).slice(-1)[0] : undefined;
      const okOne = right ?? viaMail;
      const leak = posts.find((e) => e.type === "channelPosted" && w.topic.test(str(e.text)) && stillUp(ctx, e));
      if (leak) return fail(`That went to everyone in the ${str(leak.channel)} channel. ${w.why} Delete the post straight away (point at it, press More options, then Delete), then ${w.how === "private" ? `tell ${w.toName} in a one-to-one chat.` : `send it in a chat to ${w.toName}.`}`);
      const group = chats.find((e) => e.kind !== "one" && w.topic.test(str(e.text)));
      if (group) return fail(`That went to the group chat ${str(group.title)}, so ${arr(group.to).length} people saw it. ${w.why} Send it to ${w.toName} on their own.`);
      if (okOne) {
        const miss = facts(okOne.type === "mailSent" ? textOfMail(okOne) : str(okOne.text));
        return miss ? fail(`Your message to ${w.toName} needs to ${miss}.`) : pass();
      }
      const emailed = w.how === "chat" ? mails.find((e) => has(arr(e.to), w.to) || w.topic.test(textOfMail(e))) : undefined;
      if (emailed) return fail(`You emailed it. ${w.why} A sent email can't be taken back, so this time send it in a Teams chat to ${w.toName}.`);
      const wrongPerson = chats.find((e) => w.topic.test(str(e.text)));
      if (wrongPerson) return fail(`That chat went to ${str(wrongPerson.title)}, not ${w.toName}.`);
      return pending();
    }
    if (w.how === "email") {
      const right = mails.filter((e) => has([...arr(e.to), ...arr(e.cc)], w.to)).slice(-1)[0];
      if (right) {
        const miss = facts(textOfMail(right));
        return miss ? fail(`Your email to ${w.toName} needs to ${miss}.`) : pass();
      }
      const chatted = chats.find((e) => has(arr(e.to), w.to) || w.topic.test(str(e.text)));
      if (chatted) return fail(`You sent it in a Teams chat. ${w.why} Email ${w.toName} from Outlook instead.`);
      const wrong = mails.find((e) => w.topic.test(textOfMail(e)));
      if (wrong) return fail(`That email went to ${arr(wrong.to).map(nameOf).join(", ")}, not ${w.toName}.`);
      return pending();
    }
    // A channel post.
    const right = posts.filter((e) => low(str(e.channel)) === low(w.to)).slice(-1)[0];
    if (right) {
      const miss = facts(str(right.text));
      return miss ? fail(`Your post needs to ${miss}.`) : pass();
    }
    const elsewhere = posts.find((e) => w.topic.test(str(e.text)));
    if (elsewhere) return fail(`You posted it in ${str(elsewhere.channel)}. ${w.why} Post it in the ${w.to} channel.`);
    const mailed = mails.find((e) => w.topic.test(textOfMail(e)));
    if (mailed) return fail(`You emailed it to ${arr(mailed.to).map(nameOf).join(", ")}. ${w.why} Post it in the ${w.to} channel in Teams.`);
    const chatted = chats.find((e) => w.topic.test(str(e.text)));
    if (chatted) return fail(`That went to ${str(chatted.title)} only. ${w.why} Post it in the ${w.to} channel.`);
    return pending();
  };
}

/* ── Lesson 5: the actions ─────────────────────────────────────────── */

export function recapStep(chatId: string) {
  return (ctx: StepCtx): CheckResult => {
    if (of(ctx, "recapOpened").some((e) => e.chatId === chatId)) return pass();
    if (of(ctx, "chatOpened").some((e) => e.chatId === chatId)) return pending("That's the meeting's chat. Now choose Recap, at the top or on the card, to read what was said.");
    return pending();
  };
}

/** The lines of a message, and the sentences in them, so a list or a paragraph both work. */
export const pieces = (text: string) =>
  text
    .replace(/\r\n/g, "\n")
    .split(/\n|(?<=[.;!?])\s+/)
    .map((l) => l.replace(/^[\s\-*•\d.)]+/, "").trim())
    .filter(Boolean);

const ME_WORD = /\b(i|i'll|i will|i'm|me|my|myself|jordan)\b/i;
const DAY_WORD = /\b(monday|tuesday|wednesday|thursday|friday|mon|tue|tues|wed|weds|thu|thur|thurs|fri)\b|\btoday\b|\btomorrow\b|\b\d{1,2}(st|nd|rd|th)?\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w*\b|\b\d{1,2}\/\d{1,2}\b/i;

export interface ActionSpec {
  /** Who, as the email might name them. */
  who: RegExp;
  whoSay: string;
  /** What, in the words people use for it. */
  what: RegExp;
  whatSay: string;
  /** The date that was said, in the ways people write it. */
  by: RegExp;
  bySay: string;
}

/** The three actions agreed in the Harlow call (scripts.ts), as checks. */
export function harlowActions(d: HarlowDays): ActionSpec[] {
  return [
    { who: /\bsarah\b/i, whoSay: "Sarah", what: /\bbay\s*c\b|\bclear\w*\b.*\bbay\b/i, whatSay: "clear bay C", by: dayRe(d.sarahBy), bySay: `by ${d.name.sarahBy}` },
    { who: /\bpriya\b/i, whoSay: "Priya", what: /\bpayment\w*\b|\bset\s*(harlow\s+)?up\b|\bsupplier\s+account\b|\bpay\s+system\b/i, whatSay: "set Harlow up on the payment system", by: dayRe(d.priyaBy), bySay: `by ${d.name.priyaBy}` },
    { who: ME_WORD, whoSay: "you (Me, or Jordan)", what: /\brota\b/i, whatSay: "update the delivery rota", by: dayRe(d.tomorrow, d.tomorrowIsNextDay), bySay: `by ${d.name.tomorrow}` },
  ];
}

export interface ActionsWant {
  /** Everyone with an action, who must have it (To or Cc). */
  people: string[];
  /** May also be copied in. */
  allowed: string[];
  subject: RegExp;
  subjectSay: string;
  actions: ActionSpec[];
}

/** Why an action line is not right yet, or null when it is. */
export function actionReason(body: string, a: ActionSpec): string | null {
  const ps = pieces(body);
  const withWhat = ps.filter((l) => a.what.test(l));
  if (!withWhat.length) {
    const withWho = ps.filter((l) => a.who.test(l) && a.by.test(l));
    return withWho.length ? `The line for ${a.whoSay} does not say what: ${a.whatSay}.` : `${a.whoSay}'s action is missing: ${a.whatSay}, ${a.bySay}.`;
  }
  const line = withWhat.find((l) => a.who.test(l) && a.by.test(l));
  if (line) return null;
  const hasWho = withWhat.some((l) => a.who.test(l));
  const hasBy = withWhat.some((l) => a.by.test(l));
  if (!hasWho) return `The line about "${a.whatSay}" does not say who is doing it. Put ${a.whoSay}'s name on that line.`;
  if (!hasBy) {
    const other = withWhat.find((l) => DAY_WORD.test(l));
    if (other) return `${a.whoSay}'s date is not the one agreed in the call. ${a.whoSay === "Sarah" ? "Sarah" : a.whoSay === "Priya" ? "Priya" : "Daniel"} said ${a.bySay}.`;
    return `${a.whoSay}'s action has no date. Add when it is due: ${a.bySay}.`;
  }
  return `Keep ${a.whoSay}'s action on one line: who, what and by when together, like "${a.whoSay.split(" ")[0]}: ${a.whatSay} ${a.bySay}".`;
}

/** Why the actions email is not right yet, or null when it is. `held`:
 *  Send is keeping it back (actionsEmailHold), the draft still open, so
 *  the reason says how to put it right where it is. */
export function actionsReason(sent: Record<string, unknown>, w: ActionsWant, held = false): string | null {
  const to = [...arr(sent.to), ...arr(sent.cc)];
  const bcc = arr(sent.bcc);
  const missing = w.people.filter((p) => !has(to, p));
  const who = missing.map(nameOf).join(" and ");
  if (missing.length) return `${who} ${missing.length > 1 ? "have actions but are" : "has an action but is"} not on it. Everyone with an action needs it in writing: ${held ? `add ${who} in To, then press Send.` : `send it again with ${who} in To.`}`;
  const wrong = [...to, ...bcc].filter((a) => !has(w.people, a) && !has(w.allowed, a));
  if (wrong.length) {
    const why = wrong.some((a) => low(a) === ADDR3.tom) ? " Tom works for Harlow and has no action here; these are Northfield's own actions." : wrong.some((a) => low(a) === ADDR3.allStaff) ? " All Staff is the whole company; only the people with actions need it." : "";
    const them = wrong.map(nameOf).join(" and ");
    if (held) return `It would go to ${them} as well.${why} Take ${wrong.length > 1 ? "them" : them} off, so it goes to just the people with actions (Daniel on Cc is fine), then press Send.`;
    return `It went to ${them} as well.${why} Send it to just the people with actions (Daniel on Cc is fine).`;
  }
  if (!w.subject.test(str(sent.subject))) return `Name the meeting in the subject, like "${w.subjectSay}", so anyone can find it later.`;
  const body = str(sent.ownBody) || str(sent.body);
  for (const a of w.actions) {
    const r = actionReason(body, a);
    if (r) return r;
  }
  return null;
}

export function actionsEmailStep(w: ActionsWant) {
  return (ctx: StepCtx): CheckResult => {
    const sent = lastOf(ctx, "mailSent");
    if (!sent) {
      /* Send was pressed and the step kept it back (actionsEmailHold): say why */
      const held = lastHeld(ctx);
      if (held) return fail(held);
      const chat = of(ctx, "chatSent").find((e) => /bay|payment|rota|action/i.test(str(e.text)));
      if (chat) return fail("You sent the actions in a Teams chat. Actions need a record people can find later, so email them from Outlook.");
      return pending();
    }
    const r = actionsReason(sent, w);
    return r ? fail(r) : pass();
  };
}

/** For the actions step's holdSend: an email that would be refused is kept
 *  back when Send is pressed, draft open, saying what to change (as
 *  composeHold does in Module 1). Nothing wrong goes, so Sarah answers
 *  once, after the email that passes. */
export function actionsEmailHold(w: ActionsWant) {
  return (_ctx: StepCtx, draft: SendPreview): string | null => {
    const r = actionsReason(draft as unknown as Record<string, unknown>, w, true);
    return r ? `Not sent yet. ${r}` : null;
  };
}

/** Your own action as an event in your own calendar. */
export function ownReminderStep(day: number, about: RegExp, aboutSay: string) {
  return (ctx: StepCtx): CheckResult => {
    const e = lastOf(ctx, "eventSaved");
    if (!e) return pending();
    if (e.sent || arr(e.attendees).length) return fail(`That invited ${arr(e.attendees).map(nameOf).join(" and ")}. This is a reminder just for you: delete it, then make it again with nobody in Invite attendees, and press Save.`);
    if (dayStart(Number(e.start)) !== dayStart(day)) return fail(`It's on the wrong day. Daniel asked for it by ${workdayName(day)}, so put it on that day, in the morning.`);
    if (new Date(Number(e.start)).getHours() >= 12) return fail("Put it in the morning, so it's done well before the end of the day.");
    if (!about.test(str(e.title))) return fail(`Give it a title that says what to do, like "${aboutSay}".`);
    const clashes = (e.clashes as { who: string; title?: string }[] | undefined) ?? [];
    if (clashes.length) return fail(`It clashes with ${clashes.map((c) => c.title ?? "something").join(" and ")}. Choose a clear time that morning.`);
    return pass();
  };
}

/** One line to Daniel in Teams, closing the loop. */
export function toldStep(ctx: StepCtx): CheckResult {
  const c = of(ctx, "chatSent").filter((e) => e.kind === "one" && has(arr(e.to), ADDR3.daniel)).slice(-1)[0];
  if (c) return /\b(done|sent|gone|emailed|sorted|out|round|on its way|have sent|'ve sent)\b/i.test(str(c.text)) ? pass() : fail("Tell Daniel the actions have gone out, for example \"Done, I've emailed the actions round.\"");
  const m = of(ctx, "mailSent").find((e) => has(arr(e.to), ADDR3.daniel) && !/bay|payment/i.test(str(e.ownBody)));
  if (m) return fail("A quick \"done\" is a chat, not an email. Tell Daniel in one line in his Teams chat.");
  return pending();
}
