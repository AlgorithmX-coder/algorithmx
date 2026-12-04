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

export const SCRIPTS: Record<string, MeetingScript> = { [HARLOW_SCRIPT]: harlowScript(HARLOW_DAYS) };
