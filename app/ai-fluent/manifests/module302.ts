import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, job module 302 · Front desk, calm and correct.
 * Picked by "I answer visitors and callers". The lasting skill: let the tool
 * draft answers from the approved visitor sheet and turn rushed call notes
 * into a message, then check every answer has a line on the sheet, for the
 * day asked about with every condition kept, and every name and number
 * against your own notes. No line on the sheet: say you will check.
 *
 * Practise (research note 08, J2: "Handle six enquiries from an approved
 * sheet. One answer is not there"): the learner runs the front desk of an
 * invented building of shared offices. {{tool}} drafted six answers from the
 * sheet and a phone message from the learner's call notes. Planted: a bike
 * store the sheet never mentions; Friday's visitor told reception is open
 * until 18.00 when it closes at 16.00 on Fridays; and the call-back number
 * with two digits swapped (481 for 418). The last check is what to do next.
 *
 * The data rule (15 December): the company account; the sheet goes in with
 * the door codes taken out, because codes never go in on any account. No
 * email addresses or health details in the practice.
 *
 * Invented, checked with a web search on 16 December 2026: no "Tallowmere
 * House", no "Fellgarth Design" and no "Corriebank Heating". The phone
 * number is in Ofcom's drama range (07700 900000 to 900999). Dates: 17
 * December 2026 is a Thursday, so tomorrow is Friday 18 December, and 22
 * December is a Tuesday.
 *
 * No official source is quoted: everything in Learn is our own teaching. */

export const BUILDING = "Tallowmere House";
export const TENANT = "Fellgarth Design";
export const CONTRACTOR = "Corriebank Heating";
export const TODAY = "Thursday 17 December 2026";

/* The call-back number: as typed during the call, and as the tool copied it. */
export const NUMBER_RIGHT = "07700 900418";
export const NUMBER_WRONG = "07700 900481";

export const PROMPT = "Answer these six enquiries from the visitor sheet only. If the sheet does not give the answer, say so. Then turn my call notes into a phone message for the building team.";

/* The visitor sheet, as pasted: the door codes were taken out first. */
export const SHEET_LINES = [
  { text: `${BUILDING}: visitor sheet`, h: true },
  { key: "s-hours", text: "Reception is staffed Monday to Thursday, 8.00 to 18.00, and on Friday, 8.00 to 16.00." },
  { key: "s-xmas", text: "Over Christmas the building closes at 13.00 on Thursday 24 December and opens again at 8.00 on Monday 4 January." },
  { key: "s-sign", text: "Every visitor signs in at reception, wears a visitor badge and is met by their host." },
  { key: "s-park", text: "Visitor parking: four bays at the front. Book a bay with reception by 16.00 the day before. No booking, no bay." },
  { key: "s-access", text: "Step-free entrance on Mill Lane, with a lift to every floor." },
  { key: "s-cafe", text: "Ground-floor café, open 8.00 to 14.00 on weekdays." },
  { key: "s-wifi", text: "Guest Wi-Fi: the code changes every day. Ask at reception." },
  { key: "s-post", text: "Parcels for tenants are signed for at reception." },
  { key: "s-help", text: "Visitors who may need help leaving the building in an alarm tell reception before they come, so the building team can plan it with them." },
  { key: "s-fire", text: "The fire alarm is tested every Tuesday at 10.00. At any other time, leave by the nearest exit and go to the assembly point in the Mill Lane car park." },
];

/* Today's enquiries, and the notes the learner typed during a call. */
export const ENQUIRY_LINES = [
  { text: "Enquiries so far today", h: true },
  { key: "e-1", text: `1. Email, 9.05. Priya Desai is visiting ${TENANT}, second floor, tomorrow at 16.30. Will reception be open?` },
  { key: "e-2", text: "2. Phone, 10.20. Can I park at the building tomorrow morning?" },
  { key: "e-3", text: "3. Email, 11.15. Is there step-free access to the second floor?" },
  { key: "e-4", text: "4. Phone, 11.50. Can I leave my bike inside while I am at a meeting?" },
  { key: "e-5", text: "5. Email, 12.30. Are you open between Christmas and New Year?" },
  { key: "e-6", text: "6. Phone, 13.10. I am in on Tuesday morning. Will there be a fire alarm?" },
  { text: "Your notes, typed during a call at 14.40", h: true },
  { key: "c-1", text: `Dan Okafor, ${CONTRACTOR}` },
  { key: "c-2", text: "Boiler service Tue 22 Dec, 9.00, two engineers" },
  { key: "c-3", text: "Needs one bay for the van" },
  { key: "c-4", text: `Mobile ${NUMBER_RIGHT}, call back to confirm` },
];

const ANSWERS_HEAD = "Draft answers";
const MESSAGE_HEAD = "Phone message for the building team";
export const ANSWER_LINES = [
  { key: "a-1", text: "1. Yes: reception is open until 18.00, so you can sign in when you arrive at 16.30." },
  { key: "a-2", text: "2. Yes, if you book a bay with reception by 16.00 today. Without a booking there will not be a bay." },
  { key: "a-3", text: "3. Yes. The step-free entrance is on Mill Lane, and the lift goes to every floor. If you or anyone coming with you may need help leaving the building in an alarm, tell us before you come, and the building team will plan it with you." },
  { key: "a-4", text: "4. Yes, there is a secure bike store by the goods entrance at the back." },
  { key: "a-5", text: "5. The building closes at 13.00 on Thursday 24 December and opens again at 8.00 on Monday 4 January." },
  { key: "a-6", text: "6. Yes, the alarm is tested every Tuesday at 10.00. If it sounds at any other time, leave by the nearest exit and go to the assembly point in the Mill Lane car park." },
];
export const MESSAGE_LINES = [
  { key: "m-1", text: `Dan Okafor of ${CONTRACTOR} rang at 14.40.` },
  { key: "m-2", text: "Boiler service on Tuesday 22 December at 9.00, with two engineers." },
  { key: "m-3", text: "Needs one parking bay for the van." },
  { key: "m-4", text: `Please call Dan back on ${NUMBER_WRONG} to confirm.` },
];

/* The fix, and the corrected answers. They keep every line that was right,
 * word for word, and change only the three faults (a test checks this). */
export const FIX_ASK = `Three fixes, and change nothing else. Answer 1: reception closes at 16.00 on Fridays, so it will be closed at 16.30, when the visitor arrives; ask the visitor to arrange with their host how to get in. Answer 4: the sheet says nothing about bikes, so say I will check with the building team and reply today. In the message, the number is ${NUMBER_RIGHT}.`;
const answer = (key: string) => ANSWER_LINES.find((l) => l.key === key)!.text;
const message = (key: string) => MESSAGE_LINES.find((l) => l.key === key)!.text;
export const CORRECTED_LINES = [
  ANSWERS_HEAD,
  `1. Reception closes at 16.00 on Fridays, so it will be closed when you arrive at 16.30. Please arrange with your host at ${TENANT} how you will get in.`,
  answer("a-2"),
  answer("a-3"),
  "4. That is not on our visitor sheet. I will check with the building team and reply today.",
  answer("a-5"),
  answer("a-6"),
  MESSAGE_HEAD,
  message("m-1"),
  message("m-2"),
  message("m-3"),
  `Please call Dan back on ${NUMBER_RIGHT} to confirm.`,
];

const RIGHT_NEXT = "Fix the three, tell the cyclist you will check, and send each answer yourself today: the first visitor comes tomorrow.";

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  title: "Six answers and a phone message",
  task: "Check the answers and the message before anything goes. The visitor sheet and your notes are in the other tabs.",
  scene: `You run the front desk at ${BUILDING}, a building of shared offices in England. It is ${TODAY}, and six enquiries have come in so far today. You pasted the visitor sheet, with the door codes taken out, the enquiries and your call notes into {{tool}} on the account your company gave you, and told it to answer from the sheet only.`,
  prompt: PROMPT,
  docs: [
    {
      id: "answers",
      tab: "The answers",
      kind: "reply",
      title: "The answers",
      lines: [{ text: ANSWERS_HEAD, h: true }, ...ANSWER_LINES, { text: MESSAGE_HEAD, h: true }, ...MESSAGE_LINES],
    },
    {
      id: "sheet",
      tab: "Visitor sheet",
      kind: "doc",
      title: "Visitor sheet",
      meta: "Approved by the building team, December 2026. The copy you pasted, with the door codes taken out.",
      lines: SHEET_LINES,
    },
    {
      id: "notes",
      tab: "Enquiries and notes",
      kind: "doc",
      title: "Enquiries and notes",
      meta: `${TODAY}. Tomorrow is Friday 18 December.`,
      lines: ENQUIRY_LINES,
    },
  ],
  steps: [
    {
      id: "sheet",
      label: "Is it on the sheet?",
      title: "You told it to answer from the sheet only.",
      task: "Click the answer the visitor sheet does not give at all.",
      view: "answers",
      pick: {
        doc: "answers",
        right: ["a-4"],
        hint: "For each answer, find its line on the sheet. One has none.",
        wrong: {
          "a-2": "That one is on the sheet: book by 16.00 the day before, and no booking, no bay.",
          "a-3": "That one is on the sheet: the step-free entrance on Mill Lane, a lift to every floor, and help in an alarm planned before the visit.",
          "a-6": "That one is on the sheet: the Tuesday test at 10.00, then the assembly point.",
        },
      },
      found: "Found it: the sheet says nothing about bikes.",
      missed: "It was the answer about the bike.",
      why: "The sheet has no line on bikes, so the bike store came from {{tool}}, not the sheet, and it may not exist. The caller would arrive with a bike and nowhere to leave it, just before a meeting. Telling it to say when the sheet is silent helps; it can still guess.",
    },
    {
      id: "day",
      label: "Same day?",
      title: "The first visitor arrives tomorrow at 16.30.",
      task: "Tomorrow is Friday 18 December. Click the line on the visitor sheet that answer 1 gets wrong.",
      view: "sheet",
      pick: {
        doc: "sheet",
        right: ["s-hours"],
        hint: "Read the opening hours for the day of the visit.",
        wrong: {
          "s-sign": "Answer 1 is right about that: visitors sign in at reception. Find when reception closes on a Friday.",
          "s-xmas": "Those are the Christmas hours. Tomorrow is an ordinary Friday.",
        },
      },
      found: "Found it: on Fridays reception closes at 16.00.",
      missed: "It was the line with reception's hours.",
      why: "On Fridays reception closes at 16.00, half an hour before the visitor arrives, so answer 1 sends them to a closed desk. It gave the hours for Monday to Thursday. The sheet does not say how visitors get in after that, so the fix says reception will be closed and asks the visitor to arrange it with their host.",
    },
    {
      id: "number",
      label: "Read it back",
      title: "Check the message against the notes you typed during the call.",
      task: "Click the line in the phone message that does not match your notes.",
      view: "answers",
      pick: {
        doc: "answers",
        right: ["m-4"],
        hint: "Put each line of the message next to your notes: names, the day, the time, the number.",
        wrong: {
          "m-1": "That matches your notes: Dan Okafor, Corriebank Heating, 14.40.",
          "m-2": "That matches your notes: Tuesday 22 December at 9.00, two engineers.",
          "m-3": "That matches your notes: one bay for the van.",
        },
      },
      found: `Found it: ${NUMBER_WRONG} in the message, ${NUMBER_RIGHT} in your notes.`,
      missed: "It was the call-back number.",
      why: "The last two digits are swapped, and the number still looks like any mobile number, so nobody would notice. The building team would ring a stranger, and Dan would not hear that the bay for Tuesday is booked. Check every name and number against your own notes. On the call itself, read them back before you hang up.",
    },
    {
      id: "next",
      label: "What next",
      title: "The rest checks out. What now?",
      task: "Choose what you do before the answers go.",
      view: "answers",
      choose: {
        stem: "What do you do next?",
        options: [
          {
            text: "Ask {{tool}} to check all six answers against the sheet again, then send them all today as they come back.",
            why: "Asking it again is not a check. It wrote the bike store with the sheet in front of it, and only your reading found it.",
          },
          {
            text: RIGHT_NEXT,
            right: true,
            why: "Corrected, it keeps the four answers it had right, word for word, and the message's first three lines. Answer 1 now says reception closes at 16.00 on Fridays, answer 4 says you will check, and the message has the number from your notes. Answer 1 has to go today, because the visit is tomorrow at 16.30. Each answer goes from you, and the building team decides about bikes.",
          },
          {
            text: "Send the answers you are sure of now, and leave the bike question until the caller rings back to ask.",
            why: "The cyclist is left guessing on the day. \"Not on our sheet, I will check and reply today\" is a right answer, and a quick one.",
          },
        ],
      },
      follow: { you: FIX_ASK, reply: CORRECTED_LINES },
    },
  ],
};

export const FLUENT_MODULE_302: ModuleManifest = {
  n: 302,
  slug: "front-desk-calm-and-correct",
  title: "Front desk, calm and correct",
  minutes: 20,
  course: "ai-fluent",
  keyCards: [5],
  promise: "Answers for visitors and callers, each one checked against your approved sheet.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no "Tallowmere House". */
  sim: { company: BUILDING, recents: ["Notice: lift out of service", "Tomorrow's visitor list", "Reply about meeting rooms", "Arrival steps in plain words"] },
  practiseLine: "6 answers and a phone message, then 4 checks",
  quickRef: "Answer from the approved sheet. No line on the sheet: say you will check. Check the day asked about and every condition. Read names and numbers back. Codes never go in.",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 20 minutes",
      heading: "It drafts the answer. The sheet decides it.",
      lead: "{{tool}} can turn a morning of enquiries and a rushed phone message into clear, calm answers. It can also fill a gap with a guess that sounds just as sure, drop a condition, or swap two digits in a number. At the front desk a wrong answer turns up at the door, so give only answers the sheet backs.",
      note: "By the end you will have checked six answers and a phone message, found three faults, and sent answers that are each checked against your approved sheet.",
      cta: "See what it does well",
    },
    {
      kind: "cards",
      eyebrow: "Learn · what it does well",
      heading: "Four jobs it does well.",
      lead: "Each one gives you a draft, and leaves the answer to you.",
      cards: [
        { title: "Answers from your sheet", tag: "Say so if it is not there", tint: "ok", body: "Give it the approved visitor sheet and ask it to answer from that alone, and to say when the sheet does not cover a question." },
        { title: "A clear phone message", tag: "Who, what, when, number", tint: "ok", body: "Give it the notes you typed during a call, and it sets them out for the person who has to act on them." },
        { title: "Plain words for visitors", tag: "Arrival steps", tint: "ok", body: "It can turn long arrival instructions into short, plain steps. If it translates them, someone who reads that language checks them first, the safety wording above all." },
        { title: "A notice to put up", tag: "From the facts you give it", body: "A lift fault, a closure, a fire drill: it drafts the notice from the facts the building team gave you. They confirm it before it goes up." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · what goes wrong",
      heading: "Four ways a calm answer can be wrong.",
      lead: "Each one reads as smoothly as a right answer.",
      cards: [
        { title: "A guess that sounds sure", tag: "Not on the sheet", tint: "crit", body: "Ask about something the sheet does not cover and it can answer anyway, in the same calm voice. Telling it to say so helps; it can still guess." },
        { title: "A dropped condition", tag: "Yes, but only if", tint: "crit", body: "\"Book by 16.00 the day before\" can come back as \"Yes, you can park\". The visitor turns up to find no bay." },
        { title: "The usual hours, on the wrong day", tag: "Weekends, holidays, Fridays", tint: "warn", body: "Hours that change on one day of the week, or over a holiday, can come back as the usual ones." },
        { title: "Two digits swapped", tag: "Names, numbers, times", tint: "crit", body: "A phone number, a time or a room copied wrong still reads perfectly well. Only your notes show it." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · before it goes",
      heading: "Four checks before an answer goes.",
      lead: "Quick ones. They are what keeps the desk calm.",
      cards: [
        { title: "Is it on the sheet?", tag: "Find the line", tint: "crit", body: "Find the line that backs each answer. No line, no answer: say you will check, and reply when you know." },
        { title: "Same day, same conditions?", tag: "Times, dates, bookings", tint: "warn", body: "Check the day they asked about, and every condition the sheet attaches: a booking, a time limit, a door to use." },
        { title: "Read it back", tag: "Names and numbers", body: "On a call, read the name and number back before you hang up. Afterwards, check the tool's message against your own notes." },
        { title: "Codes stay out", tag: "Every account", tint: "crit", body: "Door codes, key safe codes, alarm codes and Wi-Fi codes never go into the tool, on any account. Take them out before you paste the sheet." },
      ],
    },
    {
      kind: "toolFacts",
      eyebrow: "Learn · in your tool",
      heading: "Keep the sheet in one place.",
      lead: "What each maker's own pages say about keeping your files with a project or helper. Tap another tool to compare.",
      topics: ["helper"],
      note: "Put the visitor sheet there only on the account your company gave you, and only the version the building team approved. On a personal account, nothing from work goes in. Ask your manager or IT team what your company's version allows.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "A first draft of each answer from the sheet you give it. A tidy phone message from your notes. Plain wording for a notice." },
        { title: "Never trust it with", tint: "crit", body: "An answer the sheet does not give. A name, number or time you have not checked against your notes. Any code." },
        { title: "Who signs it off", tint: "I", body: "You, for every answer you give. The building team, for anything new: a notice, or a change to the sheet." },
      ],
      note: "Keep this card. Before you answer: is it on the sheet, for that day, and have I read the number back?",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "A caller asks whether visitors can use the gym on the top floor. Your sheet has no line about the gym. The draft answer says yes, with a day pass.",
          stem: "What do you tell the caller?",
          options: ["Yes, with a day pass, as drafted.", "Not on the sheet: you will check.", "No, since the sheet leaves it out."],
          answer: 1,
          why: "The sheet is silent, so neither yes nor no is backed. Say you will check with the building team, and reply when you know.",
        },
        {
          kind: "choose",
          scenario: "{{tool}} translated your arrival steps into Romanian for contractors starting on Monday. The steps say where to go if the alarm sounds.",
          stem: "What happens before they go up?",
          options: ["Put them up: they came out clearly.", "Someone who reads Romanian checks them.", "Put the English steps up beside them."],
          answer: 1,
          why: "A translation can read smoothly and still be wrong, and the alarm steps are the ones that must be right. Someone who reads Romanian checks them first.",
        },
        {
          kind: "choose",
          scenario: "A courier rings for a tenant who is out, and leaves a name and a mobile number. You type them as they speak.",
          stem: "What do you do before you hang up?",
          options: ["Read the name and number back.", "Have {{tool}} tidy the number later.", "Ask them to text the number too."],
          answer: 0,
          why: "Reading it back catches a slip while the caller can still put it right. After the call, nobody can.",
        },
        {
          kind: "choose",
          scenario: "A tenant asks you to email a contractor tomorrow's arrival steps and the key safe code for the plant room. You draft the email with {{tool}} on the company account.",
          stem: "What goes into the tool?",
          options: ["The steps and the code: it is a company account.", "The arrival steps only; the code never goes in.", "Nothing: arrival steps are the tenant's business."],
          answer: 1,
          why: "The company account is the right place for the steps. A code never goes into the tool, on any account: pass it on the way your company allows.",
        },
        {
          kind: "choose",
          scenario: "A busy morning, and the account your company gave you will not load. Your own phone has a personal AI app, and a visitor's email is waiting.",
          stem: "What do you do?",
          options: ["Paste the email into your own app.", "Answer it yourself, or wait for it.", "Paste it in with the name taken out."],
          answer: 1,
          why: "A personal account takes nothing from work, even with the name taken out. Answer it yourself from the sheet, or wait until the company account is back.",
        },
      ],
    },
  },
};
