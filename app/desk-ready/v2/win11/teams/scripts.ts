/* The meetings on the practice computer that have people in them, and what
 * they say. Module 3's call is the Harlow Packaging visit: Tom Hale from
 * Harlow meets Daniel, Sarah, Priya and Jordan to set up weekly deliveries.
 * Part "arrive" is the start of the call (Lesson 2); part "run" is the call
 * itself (Lesson 3). The actions agreed in "run" are the ones Lesson 5
 * writes up, so its checks read them from here. Pure data. */

import { MAIL_PEOPLE as P } from "../seed";
import { addWorkdays, practiceDay, workdayName } from "../outlook/cal";
import type { MeetingScript } from "./tmMeeting";

export const HARLOW_SCRIPT = "harlow";

/** The practice day and the deadlines agreed on it. The practice day is
 * always a working day (a Saturday or Sunday becomes the Monday after),
 * and every deadline is a working day, named with its date. */
export function harlowDays(real: number) {
  const today = practiceDay(real);
  const tomorrow = addWorkdays(today, 1);
  const sarahBy = addWorkdays(today, 2);
  const dentist = addWorkdays(today, 3);
  const priyaBy = addWorkdays(today, 4);
  return {
    today,
    /** The next working day (Monday after a Friday). */
    tomorrow,
    sarahBy,
    priyaBy,
    dentist,
    /** The next working day really is the next day (not across a weekend). */
    tomorrowIsNextDay: tomorrow - today < 36 * 3_600_000,
    name: { today: workdayName(today), tomorrow: workdayName(tomorrow), sarahBy: workdayName(sarahBy), priyaBy: workdayName(priyaBy), dentist: workdayName(dentist) },
  };
}
export type HarlowDays = ReturnType<typeof harlowDays>;

/** The Harlow call's script for a practice day. */
export function harlowScript(d: HarlowDays): MeetingScript {
  return {
    id: HARLOW_SCRIPT,
    organiser: P.daniel.address,
    people: [P.daniel.address, P.tom.address, P.sarah.address, P.priya.address],
    wrong: {
      screen: { who: P.priya.address, text: "Jordan, we can see your whole screen, emails and all. Could you stop sharing and share just the rota window?" },
      window: { who: P.sarah.address, text: "Jordan, I don't think that's the rota. Could you stop sharing and pick the Excel window with the rota?" },
      leftEarly: { who: P.daniel.address, text: "Jordan seems to have dropped out of the call." },
    },
    parts: {
      arrive: [
        { who: P.daniel.address, text: "Hi Jordan, welcome. Tom from Harlow Packaging is joining us today." },
        { who: P.tom.address, text: "Hello everyone. My sound might be a bit patchy, I'm in the van." },
        { who: P.tom.address, text: "Hi all, Tom here. I'll type in the chat if my sound drops.", chat: true, ms: 2500 },
        {
          who: P.daniel.address,
          text: "Jordan, would you say hello to Tom in the meeting chat?",
          ask: { id: "hello-chat", want: { kind: "chat" }, nudge: "Jordan, press Chat at the top of the meeting, type hello to Tom, and press Enter." },
        },
        { who: P.tom.address, text: "Hi Jordan, good to meet you!", chat: true, ms: 2500 },
        {
          who: P.daniel.address,
          text: "Before we start, can you check Sarah is with us? Press People at the top to see who's here.",
          ask: { id: "people", want: { kind: "people" }, nudge: "Press People at the top, Jordan. It lists everyone in the meeting." },
        },
        { who: P.sarah.address, text: "I'm here, sorry, I was on mute!" },
        { who: P.daniel.address, text: "Great, everyone's here. Let's begin." },
      ],
      run: [
        { who: P.daniel.address, text: "Right, thanks for coming, Tom. We'd like Harlow to deliver to us every week." },
        {
          who: P.daniel.address,
          text: "Jordan, you'll be ordering from Tom. Could you say hello and introduce yourself?",
          ask: { id: "intro", want: { kind: "speak", line: "Hello Tom, I'm Jordan, the new office administrator. I'll be placing our orders." }, nudge: "Jordan, I think you're on mute. Click Mic at the top, then try again." },
        },
        { who: P.tom.address, text: "Nice to meet you, Jordan. Which mornings can you take deliveries?" },
        {
          who: P.daniel.address,
          text: "Jordan, could you share the rota, so Tom can see our delivery mornings? It's open in Excel.",
          ask: { id: "share-rota", want: { kind: "share", match: "Rota 2026", app: "excel" }, nudge: "Press Share at the top, then pick the Excel window with the rota, Jordan." },
        },
        { who: P.tom.address, text: "Thanks, I can see the rota. Thursday mornings look clear, so Thursdays work for our vans." },
        {
          who: P.daniel.address,
          text: "Perfect. You can stop sharing now, Jordan.",
          ask: { id: "stop-share", want: { kind: "stopShare" }, nudge: "Jordan, press Stop sharing on the bar at the top of your screen." },
        },
        { who: P.sarah.address, text: `I'll clear bay C for Harlow's Thursday delivery. I'll have that done by ${d.name.sarahBy}.` },
        { who: P.priya.address, text: `And I'll set Harlow up on our payment system by ${d.name.priyaBy}.` },
        {
          who: P.daniel.address,
          text: "Any questions before we wrap up? Raise your hand if you have one.",
          ask: { id: "hand", want: { kind: "hand" }, nudge: "Jordan, you said you had a question about the delivery time. Press Raise at the top." },
        },
        {
          who: P.daniel.address,
          text: "Yes, Jordan, go ahead.",
          ask: { id: "question", want: { kind: "speak", line: "Tom, can your van arrive before 10am on Thursdays?" }, nudge: "Jordan, you're muted. Click Mic, then ask your question." },
        },
        { who: P.tom.address, text: "Yes, we can be with you by 9am. I'll confirm that by email." },
        { who: P.daniel.address, text: `Lovely. Jordan, can you update the delivery rota with Harlow on Thursday mornings, by ${d.name.tomorrow}? And please send the actions round to everyone after this.` },
        {
          who: P.daniel.address,
          text: "That's everything. Thanks all, have a good afternoon.",
          ask: { id: "leave", want: { kind: "leave" }, nudge: "The meeting's finished, Jordan. Press Leave at the top right." },
        },
      ],
    },
  };
}

/** Today's practice day and its deadlines (what the lessons and checks use). */
export const HARLOW_DAYS = harlowDays(Date.now());

/** The actions agreed in the Harlow call: who, what, by when. */
export const HARLOW_ACTIONS = [
  { who: "Sarah Patel", what: "clear bay C for Harlow's Thursday delivery", by: HARLOW_DAYS.name.sarahBy },
  { who: "Priya Shah", what: "set Harlow up on the payment system", by: HARLOW_DAYS.name.priyaBy },
  { who: "Jordan Miles", what: "update the delivery rota with Harlow on Thursday mornings", by: HARLOW_DAYS.name.tomorrow },
];

/* ── Module 13: a video interview ─────────────────────────────────── */

export const INTERVIEW_SCRIPT = "interview";
export const NEIL = "neil.barton@marloweproperty.example";

/** The three questions, each with a stronger answer (a real example and a
 *  result) and three weaker ones, each weak for its own reason. `strongAt`
 *  is where the stronger answer sits among the four on screen, so it is not
 *  always in the same place. */
export const INTERVIEW_QS = [
  {
    id: "q-customer",
    q: "First question. Tell me about a time you dealt with an unhappy customer.",
    strong: "At Coopers, a customer's order arrived with items missing and she was upset. I listened, said sorry, refunded the missing items there and then, and booked a delivery for the next morning. She wrote in to thank my manager.",
    weak: "I'm a real people person, so I'm always good with customers. I just stay calm and polite.",
    reply: "Could you give me a real example, Jordan? A time it actually happened, and how it turned out.",
    strongAt: 2,
    /** Why the step does not accept `weak`. */
    weakWhy: "That only says you're good with customers, with nothing to show it. Neil asked for a real example: a time it happened, and how it turned out. Choose the answer that gives one.",
    /** More answers to choose from, each weaker than `strong`, with Neil's
     *  reply and why the step does not accept it. */
    more: [
      {
        line: "At Coopers, a customer shouted at me about a late order. It wasn't my fault, the drivers were always late, so I told her to take it up with them.",
        reply: "I see. And what did you do to help her, Jordan? How did it turn out?",
        why: "That blames someone else, and the customer got no help. Neil wants to hear what you did to put it right, and how it turned out. Choose the answer that does.",
      },
      {
        line: "There was a customer at Coopers once who wasn't happy about something. I sorted it out in the end.",
        reply: "Thank you. Can you tell me a bit more? What was wrong, what did you do, and how did it turn out?",
        why: "That's a real time, but it doesn't say what was wrong, what you did or how it ended, so Neil can't picture it. Choose the answer that tells him all three.",
      },
    ],
  },
  {
    id: "q-busy",
    q: "Thank you. Next: how do you keep track of lots of jobs at once?",
    strong: "I keep one list and check it twice a day. On my placement at Northfield I logged about 12 deliveries a day in Excel and flagged the late ones, and none were missed in the whole placement.",
    weak: "I'm very organised, so I never forget anything.",
    reply: "Everyone says they're organised. Can you tell me how you actually do it, with an example?",
    strongAt: 3,
    weakWhy: "Everyone says they're organised, so it tells Neil nothing. He wants to hear how you do it, with a real example. Choose the answer that shows it.",
    more: [
      {
        line: "On my placement at Northfield I learned to use Excel, and I really enjoyed it.",
        reply: "That's good to hear. But how do you keep track of lots of jobs at once? Can you give me an example?",
        why: "That's about Excel, not about how you keep track of lots of jobs. Answer the question Neil asked: how you do it, with an example. Choose the answer that does.",
      },
      {
        line: "Honestly, I just do whatever is shouting loudest. Coopers was chaos, so I'm used to rushing about.",
        reply: "It sounds busy! But how do you make sure nothing gets missed? Can you tell me how you do it?",
        why: "That says you rush from job to job, and it speaks badly of your old job. Neil wants a way of working that stops jobs being missed, and how it went. Choose the answer that does.",
      },
    ],
  },
  {
    id: "q-why",
    q: "And why do you want this job?",
    strong: "I enjoyed the office work on my placement most of all: by the end I was running the delivery log. Your advert asks for customer care and Excel, and I've done both every day.",
    weak: "I need a job, and your office is near my house.",
    reply: "That's honest! But what is it about this job, and this kind of work, that suits you?",
    strongAt: 1,
    weakWhy: "That's honest, but it says why you need a job, not why this one suits you. Neil wants to hear what you did on your placement and how it fits the advert. Choose the answer that says so.",
    more: [
      {
        line: "It looks like a nice, steady job, and I'm keen to get back into work.",
        reply: "I'm glad you're keen! But what is it about this job in particular that suits you?",
        why: "That could be said about any job. Neil wants to hear why this one suits you: what you did on your placement, and what the advert asks for. Choose the answer that says so.",
      },
      {
        line: "I'm a hard worker and I always give 110 per cent.",
        reply: "Lots of people say that, Jordan. What is it about this job, and this kind of work, that suits you?",
        why: "That only says you're good, with nothing to show it. Neil wants to hear why this job suits you, from what you've done. Choose the answer that says so.",
      },
    ],
  },
] as const;

export function interviewScript(): MeetingScript {
  const ask = (x: (typeof INTERVIEW_QS)[number]) => ({
    id: x.id,
    want: { kind: "speak" as const, line: x.strong, weaker: { line: x.weak, reply: x.reply, at: x.strongAt, more: x.more.map(({ line, reply }) => ({ line, reply })) } },
    nudge: "Take your time, Jordan. Unmute if you need to, then choose your answer.",
    nudgeAfter: 40_000,
  });
  return {
    id: INTERVIEW_SCRIPT,
    organiser: NEIL,
    people: [NEIL],
    wrong: {
      screen: { who: NEIL, text: "Jordan, I can see your whole screen, emails and all. Could you stop sharing and share just the delivery log window?" },
      window: { who: NEIL, text: "I don't think that's the delivery log, Jordan. Could you stop sharing and pick the Excel window with the log?" },
      leftEarly: { who: NEIL, text: "Jordan seems to have dropped out of the call." },
    },
    parts: {
      interview: [
        { who: NEIL, text: "Hello Jordan, I'm Neil Barton, the office manager at Marlowe Property Services. Thanks for joining." },
        {
          who: NEIL,
          text: "Can you hear me all right?",
          ask: { id: "hello", want: { kind: "speak", line: "Hello Neil, yes, I can hear you clearly. Thank you for inviting me." }, nudge: "Jordan, can you hear me? Press Talk to answer." },
        },
        {
          who: NEIL,
          text: "Great. There's a little echo on your line, though. Could you mute while I tell you about the job? Then unmute to answer each question.",
          ask: { id: "mute", want: { kind: "mic", on: false }, nudge: "Jordan, could you press Mic at the top to mute, please?" },
        },
        { who: NEIL, text: "Thank you. We look after 400 rented homes in Leicester. Our office administrator answers tenants, keeps our records and books the repair jobs." },
        { who: NEIL, text: INTERVIEW_QS[0].q, ask: ask(INTERVIEW_QS[0]) },
        { who: NEIL, text: "That's a good example, thank you." },
        { who: NEIL, text: INTERVIEW_QS[1].q, ask: ask(INTERVIEW_QS[1]) },
        {
          who: NEIL,
          text: "You mentioned a delivery log. Could you share it on screen so I can see it? Just that window, please.",
          ask: { id: "share-log", want: { kind: "share", match: "Delivery log", app: "excel" }, nudge: "Press Share at the top, Jordan, then pick the Excel window with the delivery log." },
        },
        {
          who: NEIL,
          text: "That's very clear, thank you. You can stop sharing now.",
          ask: { id: "stop-share", want: { kind: "stopShare" }, nudge: "Jordan, press Stop sharing on the bar at the top of your screen." },
        },
        { who: NEIL, text: INTERVIEW_QS[2].q, ask: ask(INTERVIEW_QS[2]) },
        {
          who: NEIL,
          text: "That's everything from me. We'll let you know by Friday. Thanks for your time, Jordan.",
          ask: { id: "leave", want: { kind: "leave" }, nudge: "The interview has finished, Jordan. Press Leave at the top right." },
        },
      ],
    },
  };
}

/* ── The final task: Monday morning catch-up ───────────────────────── */

export const MONDAY_SCRIPT = "monday";
export const MONDAY_PART = "catchup";

/** Daniel, Sarah and Emma at 10:00 on Monday. Emma asks for the rota on
 *  screen; Daniel ends the call. The final task judges what Jordan did. */
export function mondayScript(): MeetingScript {
  return {
    id: MONDAY_SCRIPT,
    organiser: P.daniel.address,
    people: [P.daniel.address, P.sarah.address, P.emma.address],
    wrong: {
      screen: { who: P.emma.address, text: "Jordan, we can see your whole screen, emails and all. Could you stop sharing and share just the rota window?" },
      window: { who: P.emma.address, text: "Jordan, I don't think that's the rota. Could you stop sharing and pick the Excel window with Rota 2026?" },
      leftEarly: { who: P.daniel.address, text: "Jordan seems to have dropped out of the call." },
    },
    parts: {
      [MONDAY_PART]: [
        { who: P.daniel.address, text: "Morning, everyone. A quick one today: what's on this week." },
        { who: P.sarah.address, text: "Two Harlow deliveries this week, and Kent Bakery's cups are still out of stock." },
        {
          who: P.emma.address,
          text: "Jordan, could you share the rota on screen, so we can check the Christmas cover? It's Rota 2026, in Documents, Rotas.",
          ask: { id: "share-rota", want: { kind: "share", match: "Rota 2026", app: "excel" }, nudge: "Press Share at the top, Jordan, then pick the Excel window with Rota 2026. Open it from Documents, Rotas first if it isn't open.", nudgeAfter: 45_000 },
        },
        { who: P.emma.address, text: "Thanks, I can see it. Sarah, can you check your days on there by Wednesday?" },
        { who: P.sarah.address, text: "Will do." },
        {
          who: P.daniel.address,
          text: "Great. You can stop sharing now, Jordan.",
          ask: { id: "stop-share", want: { kind: "stopShare" }, nudge: "Jordan, press Stop sharing on the bar at the top of your screen." },
        },
        {
          who: P.daniel.address,
          text: "That's everything. Thanks, all.",
          ask: { id: "leave", want: { kind: "leave" }, nudge: "The meeting's finished, Jordan. Press Leave at the top right." },
        },
      ],
    },
  };
}

export const SCRIPTS: Record<string, MeetingScript> = { [HARLOW_SCRIPT]: harlowScript(HARLOW_DAYS), [INTERVIEW_SCRIPT]: interviewScript(), [MONDAY_SCRIPT]: mondayScript() };
