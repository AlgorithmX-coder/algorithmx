import { describe, expect, it } from "vitest";
import type { CheckResult, SimEvent, StepCtx } from "../shell/sim";
import { ensure } from "../win11/ensure";
import { createController, freshState } from "../win11/controller";
import type { EventInput, SendPreview, SimState } from "../win11/types";
import { northfieldFs, northfieldMail } from "../win11/seed";
import { at } from "../win11/outlook/cal";
import { MAIL_ACTIONS } from "../win11/outlook/perform";
import { TEAMS_ACTIONS } from "../win11/teams/perform";
import { northfieldTeams, type TeamsState } from "../win11/teams/tmState";
import { ADDR3, actionReason, pieces } from "./m3Checks";
import { ACTIONS_WANT, DAYS, EV, M3_DO, M3_SIM_STEPS, MEET_CHAT, TODAY, TOMORROW } from "./m3Steps";

/* The call's deadlines as people write them: the weekday, a short weekday, the date. */
const wd = (t: number) => new Date(t).toLocaleDateString("en-GB", { weekday: "long" });
const dm = (t: number) => new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "long" });
const SW = wd(DAYS.sarahBy);
const PW = wd(DAYS.priyaBy);
const TW = wd(DAYS.tomorrow);
const DW = wd(DAYS.dentist);

/* Module 3's checks: every careless attempt the brief names is refused with
 * a reason that says what is wrong; good attempts, in a person's own words,
 * pass. */

const NOW = Date.now();
const step = (id: string) => M3_SIM_STEPS.find((s) => s.id === id)!;
let tick = 0;
const ev = (type: string, x: Record<string, unknown> = {}): SimEvent => ({ t: ++tick, type, ...x });
const ctx = (raw: SimEvent[], teams?: TeamsState): StepCtx => ({ events: [], raw, teams });
const run = (id: string, raw: SimEvent[], teams?: TeamsState): CheckResult => step(id).check(ctx(raw, teams));
const why = (r: CheckResult) => (r.status === "fail" ? r.reason : r.status === "pending" ? (r.nudge ?? "") : (r.note ?? ""));
const t = (h: number, m = 0) => at(TODAY, h, m);

describe("Module 3 steps are wired up", () => {
  it("has five lessons of four steps, each with hints, a target and Do it for me actions the simulator knows", () => {
    expect(M3_DO.map((d) => d.steps.length)).toEqual([4, 4, 4, 4, 4]);
    for (const s of M3_SIM_STEPS) {
      expect(s.hints).toHaveLength(2);
      expect(s.perform.length).toBeGreaterThan(0);
      for (const p of s.perform) expect(MAIL_ACTIONS.has(p.action) || TEAMS_ACTIONS.has(p.action)).toBe(true);
    }
  });
  it("no step text uses an em-dash", () => {
    for (const s of M3_SIM_STEPS) for (const x of [s.say, ...s.hints, s.didIt, s.done]) expect(x).not.toMatch(/—/);
  });
  it("every step's needs can be put on one computer", () => {
    let pc = { fs: northfieldFs(), mail: northfieldMail(NOW), teams: northfieldTeams(NOW) };
    for (const s of M3_SIM_STEPS) if (s.seed?.needs) pc = ensure(pc, s.seed.needs, NOW) as typeof pc;
    expect(pc.mail.cal!.events.some((e) => e.id === EV.harlow.id)).toBe(true);
    expect(pc.teams.chats.some((c) => c.id === MEET_CHAT && c.transcript?.length)).toBe(true);
  });
});

describe("Lesson 1: invitations", () => {
  const ans = (eventId: string, answer: string, extra: Record<string, unknown> = {}) => ev("inviteAnswered", { eventId, title: eventId === EV.harlow.id ? EV.harlow.title : EV.walk.title, answer, clashes: [], ...extra });

  it("accepting the free Harlow invite passes; tentative or declining is refused", () => {
    expect(run("m3-inv-accept", [ans(EV.harlow.id, "accepted")]).status).toBe("pass");
    expect(why(run("m3-inv-accept", [ans(EV.harlow.id, "tentative")]))).toMatch(/might not come/);
    expect(why(run("m3-inv-accept", [ans(EV.harlow.id, "declined")]))).toMatch(/free/);
    expect(why(run("m3-inv-accept", [ans(EV.walk.id, "accepted")]))).toMatch(/This step is about Daniel's invitation/);
  });

  it("accepting a clashing invite is refused, naming the clash", () => {
    const r = run("m3-inv-clash", [ans(EV.walk.id, "accepted", { clashes: ["Health and safety induction"] })]);
    expect(r.status).toBe("fail");
    expect(why(r)).toMatch(/clashes with Health and safety induction/);
  });

  it("declining or tentative is refused: Sarah wants you there", () => {
    expect(why(run("m3-inv-clash", [ans(EV.walk.id, "declined")]))).toMatch(/don't just decline/);
    expect(why(run("m3-inv-clash", [ans(EV.walk.id, "tentative", { clashes: ["Health and safety induction"] })]))).toMatch(/guessing/);
  });

  it("proposing a time you are busy, or another day, is refused; a free time today passes", () => {
    expect(why(run("m3-inv-clash", [ans(EV.walk.id, "proposed", { proposal: { start: t(14), end: t(14, 30) }, proposalClashes: ["Harlow Packaging visit"] })]))).toMatch(/busy at 14:00 to 14:30 too: Harlow Packaging visit/);
    expect(why(run("m3-inv-clash", [ans(EV.walk.id, "proposed", { proposal: { start: t(16) + 86_400_000, end: t(16, 30) + 86_400_000 }, proposalClashes: [] })]))).toMatch(/different day/);
    expect(why(run("m3-inv-clash", [ans(EV.walk.id, "proposed", { proposal: { start: t(19), end: t(19, 30) }, proposalClashes: [] })]))).toMatch(/working hours/);
    for (const [h, m] of [
      [16, 0],
      [13, 0],
      [10, 30],
    ])
      expect(run("m3-inv-clash", [ans(EV.walk.id, "proposed", { proposal: { start: t(h, m), end: t(h, m + 30) }, proposalClashes: [] })]).status).toBe("pass");
  });

  const saved = (x: Record<string, unknown>) => ev("eventSaved", { id: "e1", title: "Harlow deliveries planning", start: t(15), end: t(15, 30), attendees: [ADDR3.sarah, ADDR3.priya], teams: true, location: "Microsoft Teams Meeting", body: "", sent: true, clashes: [], ...x });

  it("booking at the free time with both invited passes, in several titles", () => {
    for (const title of ["Harlow deliveries planning", "Plan Harlow deliveries", "Delivery planning (Harlow)", "Planning: Harlow"]) expect(run("m3-inv-book", [saved({ title })]).status).toBe("pass");
  });

  it("a clash, a missing person, the wrong length, no Teams, or saving without sending is refused", () => {
    expect(why(run("m3-inv-book", [saved({ start: t(13), end: t(13, 30), clashes: [{ who: ADDR3.sarah }] })]))).toMatch(/Sarah is busy.*Only 15:00 to 15:30 works/);
    expect(why(run("m3-inv-book", [saved({ start: t(14), end: t(14, 30), clashes: [{ who: ADDR3.me, title: "Harlow Packaging visit" }] })]))).toMatch(/you have Harlow Packaging visit/);
    expect(why(run("m3-inv-book", [saved({ attendees: [ADDR3.sarah] })]))).toMatch(/Priya is not invited/);
    expect(why(run("m3-inv-book", [saved({ end: t(16) })]))).toMatch(/60 minutes/);
    expect(why(run("m3-inv-book", [saved({ teams: false })]))).toMatch(/Teams meeting/);
    expect(why(run("m3-inv-book", [saved({ sent: false, attendees: [] })]))).toMatch(/own calendar only/);
    expect(why(run("m3-inv-book", [saved({ title: "Meeting" })]))).toMatch(/title/);
    expect(why(run("m3-inv-book", [saved({ start: t(10), end: t(10, 30) })]))).toMatch(/afternoon/);
  });

  it("removing the cancelled meeting passes; only deleting the email is refused", () => {
    expect(run("m3-inv-cancel", [ev("cancelledRemoved", { eventId: EV.fire.id })]).status).toBe("pass");
    const mail = ensure({ fs: northfieldFs(), mail: northfieldMail(NOW) }, step("m3-inv-cancel").seed!.needs!, NOW).mail;
    const r = step("m3-inv-cancel").check({ events: [], raw: [ev("mailDeleted", { id: "m3-cancel-fire" })], mail });
    expect(why(r)).toMatch(/still in your calendar/);
  });
});

describe("Lesson 2: joining", () => {
  const joined = (x: Record<string, unknown>) => ev("meetingJoined", { eventId: EV.harlow.id, title: EV.harlow.title, camera: true, mic: false, audio: "computer", minutesLate: -12, ...x });

  it("opening the screen before the call passes", () => {
    expect(run("m3-join-open", [ev("meetingPrejoin", { eventId: EV.harlow.id })]).status).toBe("pass");
    expect(why(run("m3-join-open", [ev("reminderDismissed", { eventId: EV.harlow.id })]))).toMatch(/calendar/);
  });

  it("joining muted with the camera on, early, passes", () => {
    expect(run("m3-join-set", [joined({})]).status).toBe("pass");
  });

  it("joining with the mic on (asked to join muted) is refused, and a rejoin done right passes", () => {
    const r = run("m3-join-set", [joined({ mic: true })]);
    expect(why(r)).toMatch(/microphone on.*asked everyone to join muted/);
    expect(why(r)).toMatch(/Rejoin/);
    expect(run("m3-join-set", [joined({ mic: true }), ev("meetingLeft", {}), joined({})]).status).toBe("pass");
  });

  it("camera off, no audio, or joining late is refused", () => {
    expect(why(run("m3-join-set", [joined({ camera: false })]))).toMatch(/camera off/);
    expect(why(run("m3-join-set", [joined({ audio: "none", mic: false })]))).toMatch(/Don't use audio/);
    expect(why(run("m3-join-set", [joined({ minutesLate: 9 })]))).toMatch(/9 minutes after/);
  });

  it("hello in the meeting chat passes in many wordings; to Tom's own chat is refused", () => {
    for (const text of ["Hi Tom, nice to meet you", "Hello everyone!", "Good to meet you Tom", "Morning all", "Welcome Tom"]) expect(run("m3-join-chat", [ev("meetingChatSent", { text })]).status).toBe("pass");
    expect(why(run("m3-join-chat", [ev("meetingChatSent", { text: "ok" })]))).toMatch(/doesn't say hello/);
    expect(why(run("m3-join-chat", [ev("chatSent", { kind: "one", to: [ADDR3.tom], text: "Hi Tom" })]))).toMatch(/Tom's own chat/);
  });

  it("opening People passes", () => {
    expect(run("m3-join-people", [ev("meetingPanel", { panel: "people" })]).status).toBe("pass");
    expect(run("m3-join-people", [ev("meetingPanel", { panel: "chat" })]).status).toBe("pending");
  });
});

describe("Lesson 3: in the call", () => {
  it("talking while muted is refused; unmuted passes", () => {
    expect(why(run("m3-call-speak", [ev("meetingSpoke", { muted: true })]))).toMatch(/muted/);
    expect(run("m3-call-speak", [ev("meetingSpoke", { muted: true }), ev("micToggled", { on: true }), ev("meetingSpoke", { muted: false })]).status).toBe("pass");
  });

  it("sharing the whole screen, or the inbox, is refused; the rota window passes", () => {
    expect(why(run("m3-call-share", [ev("shareStarted", { kind: "screen", title: "Screen 1" })]))).toMatch(/whole screen.*inbox/);
    const wrong = run("m3-call-share", [ev("shareStarted", { kind: "window", title: "Mail - Jordan Miles - Outlook", app: "outlook" })]);
    expect(why(wrong)).toMatch(/You shared Mail - Jordan Miles - Outlook, so everyone saw your email/);
    expect(why(run("m3-call-share", [ev("shareStarted", { kind: "window", title: "Stock November - Excel", app: "excel" })]))).toMatch(/Stock November/);
    expect(run("m3-call-share", [ev("shareStarted", { kind: "window", title: "Rota 2026 - Excel", app: "excel" })]).status).toBe("pass");
  });

  const sharing = (on: boolean): TeamsState => ({ ...northfieldTeams(NOW), meeting: on ? ({ share: { kind: "window", title: "Rota 2026 - Excel", sound: false } } as never) : null });

  it("never stopping sharing is refused when the hand goes up; stop then hand passes", () => {
    expect(why(run("m3-call-stop", [ev("handRaised")], sharing(true)))).toMatch(/still sharing/);
    expect(run("m3-call-stop", [ev("shareStopped", { title: "Rota 2026 - Excel" }), ev("handRaised")], sharing(false)).status).toBe("pass");
    expect(why(run("m3-call-stop", [ev("handRaised"), ev("shareStopped", { title: "x" })], sharing(false)))).toMatch(/still sharing/);
    expect(run("m3-call-stop", [ev("shareStopped", { title: "Rota 2026 - Excel" })], sharing(false)).status).toBe("pending");
  });

  it("leaving early, or without the question, is refused; asking then leaving at the end passes", () => {
    expect(why(run("m3-call-leave", [ev("meetingSpoke", { muted: false }), ev("meetingLeft", { early: true })]))).toMatch(/before Daniel finished/);
    expect(why(run("m3-call-leave", [ev("meetingLeft", { early: false })]))).toMatch(/without asking/);
    expect(why(run("m3-call-leave", [ev("meetingSpoke", { muted: true })]))).toMatch(/muted/);
    expect(run("m3-call-leave", [ev("meetingSpoke", { muted: false }), ev("meetingLeft", { early: false, how: "leave" })]).status).toBe("pass");
  });
});

describe("Lesson 4: chat or email", () => {
  const chat = (to: string, text: string, kind = "one", title = "") => ev("chatSent", { kind, to: [to], text, title });
  const mail = (to: string[], subject: string, own: string) => ev("mailSent", { to, cc: [], bcc: [], subject, ownBody: own, body: own });
  const post = (channel: string, text: string) => ev("channelPosted", { channel, channelId: `ch-${channel.toLowerCase()}`, text });

  it("the printer question: chat passes; email or the channel is refused", () => {
    for (const text of ["Is the printer fixed?", "Hi Sarah, has the warehouse printer been sorted?", "Quick one: printer working again?"]) expect(run("m3-chat-printer", [chat(ADDR3.sarah, text)]).status).toBe("pass");
    expect(why(run("m3-chat-printer", [mail([ADDR3.sarah], "Printer", "Is the printer fixed?")]))).toMatch(/You emailed it/);
    expect(why(run("m3-chat-printer", [post("Warehouse", "Is the printer fixed?")]))).toMatch(/everyone in the Warehouse channel/);
    expect(why(run("m3-chat-printer", [chat(ADDR3.sarah, "Hello")]))).toMatch(/printer/);
  });

  it("the credit note: email to Tom passes; a Teams chat or a missing invoice number is refused", () => {
    expect(run("m3-chat-credit", [mail([ADDR3.tom], "Invoice HP-2291", "Hi Tom, could you send a credit note for the 2 missing pallets? Thanks, Jordan")]).status).toBe("pass");
    expect(run("m3-chat-credit", [mail([ADDR3.tom], "Credit note please", "Hello Tom, invoice HP 2291 was 2 pallets short. Please could we have a credit? Kind regards, Jordan")]).status).toBe("pass");
    expect(why(run("m3-chat-credit", [chat(ADDR3.tom, "Can I have a credit note for HP-2291?")]))).toMatch(/Teams chat.*another company/);
    expect(why(run("m3-chat-credit", [mail([ADDR3.tom], "Credit note", "Could you send a credit note for the missing pallets?")]))).toMatch(/HP-2291/);
  });

  it("the team news: the Deliveries channel passes; General or an email to everyone is refused", () => {
    for (const text of ["From this week Harlow's van comes on Thursday mornings by 9am.", "Heads up: Harlow now deliver Thursdays, 09:00 latest.", "Harlow van: every Thursday morning, by nine."]) expect(run("m3-chat-channel", [post("Deliveries", text)]).status).toBe("pass");
    expect(why(run("m3-chat-channel", [post("General", "Harlow's van comes on Thursday by 9am")]))).toMatch(/You posted it in General/);
    expect(why(run("m3-chat-channel", [mail([ADDR3.allStaff], "Harlow", "Harlow's van comes on Thursday by 9am")]))).toMatch(/emailed it to All Staff/);
    expect(why(run("m3-chat-channel", [post("Deliveries", "Harlow's van is coming on Thursdays")]))).toMatch(/9am/);
  });

  it("the private matter: Emma's own chat or an email passes; the channel or the group chat is refused", () => {
    expect(run("m3-chat-private", [chat(ADDR3.emma, `Hi Emma, I've got a dentist appointment on ${DW} at 3pm, could I leave early?`)]).status).toBe("pass");
    expect(run("m3-chat-private", [mail([ADDR3.emma], `Leaving early on ${DW}`, `Hi Emma, I have a dental appointment on ${dm(DAYS.dentist)} in the afternoon.`)]).status).toBe("pass");
    expect(why(run("m3-chat-private", [post("General", `I have a dentist appointment on ${DW} at 3pm`)]))).toMatch(/everyone in the General channel.*one-to-one/);
    expect(why(run("m3-chat-private", [chat(ADDR3.emma, `Dentist appointment ${DW} 3pm`, "group", "Office team")]))).toMatch(/group chat Office team/);
    expect(why(run("m3-chat-private", [chat(ADDR3.emma, "Hi Emma, I have a dentist appointment, can I leave early?")]))).toMatch(new RegExp(`say which day, ${DAYS.name.dentist}`));
    const leaked = { ...post("Deliveries", `Dentist appointment on ${DW} at 3pm`), postId: "tp9" };
    expect(why(run("m3-chat-private", [leaked, chat(ADDR3.emma, `Hi Emma, dentist appointment on ${DW}, can I leave early?`)]))).toMatch(/Delete the post straight away/);
    expect(run("m3-chat-private", [leaked, ev("channelPostDeleted", { postId: "tp9" }), chat(ADDR3.emma, `Hi Emma, dentist appointment on ${DW}, can I leave early?`)]).status).toBe("pass");
  });
});

describe("Lesson 5: the actions", () => {
  const sent = (to: string[], subject: string, own: string, cc: string[] = []) => ev("mailSent", { to, cc, bcc: [], subject, ownBody: own, body: own });
  const S = ADDR3.sarah;
  const P = ADDR3.priya;

  it("opening the Recap passes; the chat alone is a nudge", () => {
    expect(run("m3-act-recap", [ev("chatOpened", { chatId: MEET_CHAT })]).status).toBe("pending");
    expect(run("m3-act-recap", [ev("recapOpened", { chatId: MEET_CHAT })]).status).toBe("pass");
  });

  it("good actions emails pass, in several natural phrasings", () => {
    const good = [
      `Hi both,\nActions from today:\nSarah: clear bay C by ${SW}\nPriya: set Harlow up on the payment system by ${PW}\nMe: update the delivery rota by ${TW}\nThanks,\nJordan`,
      `Hello Sarah and Priya,\n- Sarah will clear bay C for the Harlow delivery by ${DAYS.name.sarahBy}.\n- Priya will set up Harlow on our payment system by ${DAYS.name.priyaBy}.\n- I'll update the delivery rota with Harlow on Thursdays by ${DAYS.name.tomorrow}.\nKind regards,\nJordan`,
      `Hi all, thanks for today. Sarah, please clear bay C by ${SW.slice(0, 3)}. Priya, please set Harlow up on the payment system by ${PW.slice(0, 3)}. I will update the rota by ${dm(DAYS.tomorrow)}. Thanks, Jordan`,
      `Hi,\nBay C cleared for Harlow: Sarah, by ${dm(DAYS.sarahBy)}\nPayment system set-up for Harlow: Priya, by ${new Date(DAYS.priyaBy).getDate()}/${new Date(DAYS.priyaBy).getMonth() + 1}\nDelivery rota updated: Jordan, by ${TW}\nJordan`,
    ];
    for (const own of good) expect(why(run("m3-act-email", [sent([S, P], "Actions from the Harlow Packaging visit", own)])) || "pass").toBe("pass");
    expect(run("m3-act-email", [sent([S, P], "Harlow call: actions", good[0], [ADDR3.daniel])]).status).toBe("pass");
  });

  const own = `Hi both,\nSarah: clear bay C by ${SW}\nPriya: set Harlow up on the payment system by ${PW}\nMe: update the delivery rota by ${TW}\nJordan`;

  it("an action with no owner is refused", () => {
    const r = run("m3-act-email", [sent([S, P], "Harlow actions", own.replace("Sarah: clear bay C", "Clear bay C"))]);
    expect(why(r)).toMatch(/does not say who.*Sarah/);
  });

  it("an action with no date, or the wrong date, is refused, naming the date agreed", () => {
    expect(why(run("m3-act-email", [sent([S, P], "Harlow actions", own.replace(`payment system by ${PW}`, "payment system soon"))]))).toContain(`Priya's action has no date. Add when it is due: by ${DAYS.name.priyaBy}`);
    expect(why(run("m3-act-email", [sent([S, P], "Harlow actions", own.replace(`bay C by ${SW}`, `bay C by ${PW}`))]))).toContain(`Sarah's date is not the one agreed in the call. Sarah said by ${DAYS.name.sarahBy}`);
  });

  it("a missing action, the wrong people, or no meeting in the subject is refused", () => {
    expect(why(run("m3-act-email", [sent([S, P], "Harlow actions", own.replace(`Me: update the delivery rota by ${TW}\n`, ""))]))).toMatch(/action is missing/);
    expect(why(run("m3-act-email", [sent([S], "Harlow actions", own)]))).toMatch(/Priya has an action but is not on it/);
    expect(why(run("m3-act-email", [sent([S, P, ADDR3.tom], "Harlow actions", own)]))).toMatch(/Tom works for Harlow/);
    expect(why(run("m3-act-email", [sent([ADDR3.allStaff, S, P], "Harlow actions", own)]))).toMatch(/whole company/);
    expect(why(run("m3-act-email", [sent([S, P], "Actions", own)]))).toMatch(/Name the meeting/);
    expect(why(run("m3-act-email", [ev("chatSent", { kind: "group", to: [S, P], text: `Sarah: bay C by ${SW}` })]))).toMatch(/record/);
  });

  it("splits a message into lines and sentences", () => {
    expect(pieces("Sarah: bay C. Priya: payments.\n- Me: rota")).toEqual(["Sarah: bay C.", "Priya: payments.", "Me: rota"]);
    expect(actionReason(`Sarah will clear bay C by ${SW}`, ACTIONS_WANT.actions[0])).toBeNull();
  });

  const saved = (x: Record<string, unknown>) => ev("eventSaved", { id: "e2", title: "Update the delivery rota", start: at(TOMORROW, 9, 30), end: at(TOMORROW, 10), attendees: [], teams: false, location: "", body: "", sent: false, clashes: [], ...x });

  it("your own reminder tomorrow morning passes; inviting people, today, or the afternoon is refused", () => {
    expect(run("m3-act-calendar", [saved({})]).status).toBe("pass");
    expect(run("m3-act-calendar", [saved({ title: "Rota update" })]).status).toBe("pass");
    expect(why(run("m3-act-calendar", [saved({ sent: true, attendees: [S] })]))).toMatch(/just for you/);
    expect(why(run("m3-act-calendar", [saved({ start: t(16), end: t(16, 30) })]))).toMatch(/wrong day/);
    expect(why(run("m3-act-calendar", [saved({ start: at(TOMORROW, 14), end: at(TOMORROW, 14, 30) })]))).toMatch(/morning/);
  });

  it("telling Daniel in chat passes; an email to him is refused", () => {
    for (const text of ["Done, I've emailed the actions round.", "Actions sent!", "All sorted, they've gone out"]) expect(run("m3-act-tell", [ev("chatSent", { kind: "one", to: [ADDR3.daniel], text })]).status).toBe("pass");
    expect(why(run("m3-act-tell", [ev("mailSent", { to: [ADDR3.daniel], cc: [], subject: "Done", ownBody: "Done" })]))).toMatch(/chat, not an email/);
  });
});

/* ── Hold-open rollout 21 Dec: a wrong actions email is kept back, not sent ── */

describe("Lesson 5: Send keeps a wrong actions email back, draft open", () => {
  const S = ADDR3.sarah;
  const P = ADDR3.priya;
  const draft = (to: string[], subject: string, own: string, cc: string[] = []): SendPreview => ({ id: "d1", mode: "new", to, cc, bcc: [], subject, body: own, ownBody: own, attachments: [] });
  const hold = (d: SendPreview) => step("m3-act-email").holdSend!(ctx([]), d);
  const own = `Hi both,\nSarah: clear bay C by ${SW}\nPriya: set Harlow up on the payment system by ${PW}\nMe: update the delivery rota by ${TW}\nJordan`;

  it("the actions step holds; the teaching step in lesson 4 still does not", () => {
    expect(step("m3-act-email").holdSend).toBeTypeOf("function");
    expect(step("m3-chat-credit").holdSend).toBeUndefined();
  });
  it("a wrong email is kept back, saying what to change in the draft", () => {
    expect(hold(draft([S], "Harlow actions", own))).toBe("Not sent yet. Priya has an action but is not on it. Everyone with an action needs it in writing: add Priya in To, then press Send.");
    expect(hold(draft([S, P, ADDR3.tom], "Harlow actions", own))).toMatch(/^Not sent yet\. It would go to Tom as well\. Tom works for Harlow.*Take Tom off, so it goes to just the people with actions \(Daniel on Cc is fine\), then press Send\.$/);
    expect(hold(draft([S, P], "Actions", own))).toMatch(/^Not sent yet\. Name the meeting in the subject/);
    expect(hold(draft([S, P], "Harlow actions", own.replace(`payment system by ${PW}`, "payment system soon")))).toContain(`Not sent yet. Priya's action has no date. Add when it is due: by ${DAYS.name.priyaBy}`);
    expect(hold(draft([], "", ""))).toMatch(/^Not sent yet\. Sarah and Priya have actions but are not on it/);
  });
  it("the right email goes, Daniel on Cc or not", () => {
    expect(hold(draft([S, P], "Actions from the Harlow Packaging visit", own))).toBeNull();
    expect(hold(draft([S, P], "Harlow call: actions", own, [ADDR3.daniel]))).toBeNull();
  });
  it("while a draft is held the step says why; once the right one goes it passes", () => {
    const why = hold(draft([S], "Harlow actions", own))!;
    expect(why).toMatch(/^Not sent yet/);
    expect(run("m3-act-email", [ev("sendHeld", { draftId: "d1", reason: why })])).toEqual({ status: "fail", reason: why });
    expect(run("m3-act-email", [ev("sendHeld", { draftId: "d1", reason: why }), ev("mailSent", { ...draft([S, P], "Harlow actions", own) })]).status).toBe("pass");
  });
  it("a wrong email that really went (no hold) keeps the old wording", () => {
    expect(why(run("m3-act-email", [ev("mailSent", { ...draft([S], "Harlow actions", own) })]))).toMatch(/send it again with Priya in To\.$/);
  });
});

describe("Lesson 5 in the practice Outlook: a wrong actions email is not sent; Sarah answers the right one once", () => {
  function play() {
    const s0 = step("m3-act-email");
    let st: SimState = freshState({ fs: northfieldFs(), open: [], desktopIcons: [] });
    const pc = ensure({ fs: st.fs, mail: st.mail, teams: st.teams }, s0.seed!.needs!, NOW);
    st = { ...st, fs: pc.fs, mail: pc.mail, teams: pc.teams ?? st.teams };
    const log: SimEvent[] = [];
    const clock = { now: NOW };
    const ctl = createController(
      () => st,
      (fn) => {
        st = fn(st);
      },
      (e: EventInput) => log.push({ t: log.length + 1, ...(e as object) } as SimEvent),
      () => clock.now,
    );
    ctl.mail.holdSend((d) => s0.holdSend!({ events: [], raw: log, mail: st.mail }, d));
    const w = ctl.mail.open();
    ctl.mail.compose(w, "new");
    const person = (a: string) => st.mail.contacts.find((c) => c.address === a)!;
    ctl.mail.addRecipient(w, "to", person(ADDR3.sarah), "suggestion");
    ctl.mail.updateCompose(w, { subject: "Actions from the Harlow Packaging visit" });
    ctl.mail.typeBody(w, `Hi both,\nSarah: clear bay C by ${SW}\nPriya: set Harlow up on the payment system by ${PW}\nMe: update the delivery rota by ${TW}\nJordan`);
    return {
      s0,
      ctl,
      w,
      log,
      person,
      st: () => st,
      sends: () => log.filter((e) => e.type === "mailSent").length,
      compose: () => (st.apps[w] as { compose: { id: string; held?: boolean } | null }).compose,
      drafts: () => st.mail.messages.filter((m) => m.folder === "drafts"),
      sent: () => st.mail.messages.filter((m) => m.folder === "sent" && /harlow/i.test(m.subject)),
      sarah: () => st.mail.messages.filter((m) => m.folder === "inbox" && m.from.address === ADDR3.sarah && /harlow/i.test(m.subject)).length + st.mail.pending.filter((p) => p.ruleId === "r-m3-sarah-actions").length,
      later: () => {
        clock.now += 60_000;
        ctl.mail.tick();
      },
    };
  }

  it("Priya left off is held, draft open, nothing in Sent Items; with her added it goes and Sarah answers once", () => {
    const p = play();
    p.ctl.mail.send(p.w);
    expect(p.sends()).toBe(0);
    expect(p.sent()).toHaveLength(0);
    expect(p.compose()?.held).toBe(true);
    expect(p.drafts()).toHaveLength(1);
    p.later();
    expect(p.sarah()).toBe(0);
    expect(p.log.find((e) => e.type === "sendHeld")?.reason).toMatch(/^Not sent yet\. Priya has an action/);
    expect(p.s0.check({ events: [], raw: p.log }).status).toBe("fail");
    p.ctl.mail.addRecipient(p.w, "to", p.person(ADDR3.priya), "suggestion");
    p.ctl.mail.send(p.w);
    expect(p.sends()).toBe(1);
    expect(p.compose()).toBeNull();
    expect(p.s0.check({ events: [], raw: p.log }).status).toBe("pass");
    expect(p.sent()).toHaveLength(1);
    expect(p.drafts()).toHaveLength(0);
    p.later();
    expect(p.sarah()).toBe(1);
  });
  it("the right email first time simply goes", () => {
    const p = play();
    p.ctl.mail.addRecipient(p.w, "to", p.person(ADDR3.priya), "suggestion");
    p.ctl.mail.send(p.w);
    expect(p.log.some((e) => e.type === "sendHeld")).toBe(false);
    expect(p.sends()).toBe(1);
  });
  it("Put back, and Do it for me, clear a held draft: no spare copy in Drafts, nothing sent", () => {
    const p = play();
    p.ctl.mail.send(p.w);
    p.ctl.mail.dropHeld();
    expect(p.compose()).toBeNull();
    expect(p.drafts()).toHaveLength(0);
    const q = play();
    q.ctl.mail.send(q.w);
    q.ctl.mail.compose(q.w, "new");
    expect(q.drafts()).toHaveLength(1);
    q.ctl.mail.dropHeld();
    expect(q.drafts()).toHaveLength(0);
    expect(q.sent()).toHaveLength(0);
  });
});
