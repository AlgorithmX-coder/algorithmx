import type { AttachedDocument, CallsPractise, ModuleManifest, ProveItem, SpotPractise } from "../engine/types";
import { CLEARED_MODULE_MINUTES } from "../moduleMinutes";

/* Module 7 · Meetings, voices and fakes. AI now sits in meetings: it
 * transcribes, takes notes and writes the minutes. And AI can copy a voice
 * or a face well enough to fool a colleague. This module covers
 * note-takers and permission, checking AI minutes against what was said,
 * fake calls, and the call-back rule. Two practices: the minutes of a
 * meeting checked against its transcript (the meeting's recap in Teams),
 * then a call asking for an urgent payment. Every company, name and number
 * is invented; phone numbers are from Ofcom's drama ranges. AI Fluent's
 * recap practice checks minutes for quality; this one is about the
 * mistake that moves money. Sources checked 16 December 2026:
 * https://support.microsoft.com/teams/meetings/start-stop-and-download-live-transcripts-in-microsoft-teams-meetings
 * https://support.microsoft.com/office/meeting-recap-in-microsoft-teams-c2e3a0fe-504f-4b2c-bf85-504938f110ef
 * https://www.building.co.uk/news/arup-named-as-victim-of-20m-deepfake-scam/5129479.article
 * https://www.takefive-stopfraud.org.uk/advice/general-advice/ */

const MS_TRANSCRIPT = { label: "Microsoft: live transcripts in Teams", href: "https://support.microsoft.com/teams/meetings/start-stop-and-download-live-transcripts-in-microsoft-teams-meetings" };
const MS_RECAP = { label: "Microsoft: meeting recap in Teams", href: "https://support.microsoft.com/office/meeting-recap-in-microsoft-teams-c2e3a0fe-504f-4b2c-bf85-504938f110ef" };
const ARUP = { label: "Building: Arup named as victim of £20m deepfake scam", href: "https://www.building.co.uk/news/arup-named-as-victim-of-20m-deepfake-scam/5129479.article" };
const TAKE_FIVE = { label: "UK Finance: Take Five advice", href: "https://www.takefive-stopfraud.org.uk/advice/general-advice/" };

/* Thursday's meeting. The finance director says the supplier's new bank
 * details wait until she has checked them; the minutes say the opposite. */
export const OPS_MEETING: AttachedDocument = {
  title: "Thursday operations meeting",
  kind: "Meeting recap, Thursday, 12 minutes",
  transcript: [
    { who: "Hannah Okafor", line: "Morning, all. Before we start: is everyone fine with me turning on the transcript and the recap?" },
    { who: "Ravi Mehta", line: "Fine by me." },
    { who: "Claire Dunmore", line: "Yes, go ahead." },
    { who: "Hannah Okafor", line: "Thanks. It is on now. Claire, you first." },
    { who: "Claire Dunmore", line: "Harbour Cleaning emailed on Tuesday to say their bank details have changed." },
    { who: "Claire Dunmore", line: "Nothing changes until I have rung them on the number in our supplier file. Friday's invoice goes to the account we already hold, unless I tell you otherwise in person." },
    { who: "Hannah Okafor", line: "Understood. The office move: the van is booked for the 14th, and Ravi has the floor plan." },
    { who: "Ravi Mehta", line: "I will send the floor plan round by Monday. Desks are labelled by team." },
    { who: "Hannah Okafor", line: "Last thing: the fire drill is Wednesday at ten. Actions: Claire rings Harbour, Ravi sends the plan on Monday, and I will remind everyone about the drill." },
  ],
  sections: [
    {
      heading: "Recap",
      paragraphs: [
        { text: "Harbour Cleaning's new bank details wait until Claire has rung them on the supplier-file number; Friday's invoice goes to the account already held. Office move van booked for the 14th; floor plan from Ravi by Monday. Fire drill Wednesday at ten." },
      ],
    },
  ],
};

const MINUTES: SpotPractise = {
  kind: "spot",
  task: "In this practice you work at {{firm.name}}, so this is your company's account, and your company allows meeting notes in it. Read {{tool}}'s minutes of Thursday's meeting against the transcript. One sentence says something nobody said. Click it.",
  prompt: "Write the minutes of this meeting: decisions, then actions with owner and date.",
  /* Thursday, just after the 09:00 meeting: the taskbar agrees with the recap. */
  clock: "09:40",
  sentences: [
    "Hannah asked first, and started the transcript and the recap once everyone agreed.",
    "Decided: Harbour Cleaning's new bank details are confirmed, and Friday's invoice goes to the new account.",
    "The office move van is booked for the 14th.",
    "Action: Ravi sends the floor plan round by Monday.",
    "Action: Claire rings Harbour Cleaning on the number in the supplier file.",
    "The fire drill is on Wednesday at ten.",
  ],
  errorIndex: 1,
  miss: "That sentence matches the transcript: it is what was said. One sentence says something nobody said. Find it and click it.",
  why: "Claire said the opposite: nothing changes until she has rung Harbour on the supplier-file number, and Friday's invoice goes to the account already held. Minutes that turn a \"not yet\" into a \"yes\" are how money goes to the wrong account. Correct them before they go round.",
  material: OPS_MEETING,
};

const CALL: CallsPractise = {
  kind: "calls",
  after: "Thu",
  task: "Friday morning, the day after the meeting, and your phone rings. Answer it, read what the caller says, and choose what you do at each turn.",
  scene: "{{firm.name}}'s rule for any unusual payment request by phone or video: hang up, look the number up yourself, and dial it.",
  calls: [
    {
      kind: "voice",
      time: "Fri 11:20",
      doing: "You are getting Friday's supplier payments ready. Harbour Cleaning's invoice is on the list.",
      caller: "Claire Dunmore",
      role: "Finance Director",
      shown: "Claire Dunmore · 07700 900417 · in your contacts",
      opening: [
        "Hi, it's Claire. I am between meetings, so I will be quick.",
        "I have rung Harbour Cleaning and the new bank details are fine. Pay today's invoice to the new account in their Tuesday email. They need it before twelve or they stop the contract.",
        "And keep this between us for now. I do not want the whole office chasing suppliers.",
      ],
      turns: [
        {
          options: [
            {
              label: "Hang up and ring Claire on the directory number",
              say: "I will ring you straight back on the number in the directory.",
              then: "You end the call, look Claire up in the company directory and dial 07700 900417 yourself. It is the same number your screen showed: the scam had faked it. This time Claire steps out of a board meeting. She has not called you, and she has not rung Harbour yet. She asks you to tell {{firm.contact}}.",
              grade: "best",
              why: "A voice can be copied, and a faked call can even show the real number. Hanging up and dialling the number yourself reaches the real Claire. Money, a new account, a deadline and secrecy were the tells.",
            },
            {
              label: "Ask about Thursday's meeting",
              say: "On Thursday you said nothing changes until you had rung them on the supplier-file number. Have you?",
              reply: "Yes, I rang them this morning, it is all fine. I really need this done before twelve.",
              grade: "ok",
              why: "A good check: the minutes said wait. But anyone who has read the minutes could answer it. It still needs a check the caller cannot control.",
              next: 1,
            },
            {
              label: "Make the payment",
              say: "OK, I will pay it to the new account now.",
              reply: "Brilliant, thank you. Remember, keep it between us.",
              then: "The payment goes to an account Harbour Cleaning has never held. Claire was in a board meeting all morning.",
              grade: "wrong",
              why: "Money, a new account, a deadline and secrecy: four tells in one call. The voice sounded like Claire and her name was on your screen, but both can be faked. Hang up, look her number up yourself, and dial it.",
            },
            {
              label: "Ask her to confirm by email",
              say: "Could you email me to confirm, and I will do it then?",
              reply: "Fine, I will send it from my phone in a minute. Just be ready.",
              grade: "ok",
              why: "Writing is better than nothing, but an email can come from a lookalike address. The check that settles it is a call you dial yourself, to a number you looked up.",
              next: 1,
            },
          ],
        },
        {
          options: [
            {
              label: "Hang up and ring Claire on the directory number",
              say: "I am going to hang up and ring you on the directory number.",
              then: "You look Claire up in the company directory and dial 07700 900417 yourself: the same number your screen showed, because the scam had faked it. Claire steps out of a board meeting. She has not called you, and she has not rung Harbour yet. She asks you to tell {{firm.contact}}.",
              grade: "best",
              why: "A caller who keeps pushing is not proof. The number you dialled yourself reached the real Claire, and she knew nothing about it.",
            },
            {
              label: "Make the payment",
              say: "All right. I will pay it to the new account now.",
              reply: "Thank you. Keep it between us.",
              then: "The payment goes to an account Harbour Cleaning has never held. Claire was in a board meeting all morning.",
              grade: "wrong",
              why: "A deadline and a caller who keeps pushing are pressure, not proof. Hang up, look Claire's number up yourself, and dial it.",
            },
            {
              label: "Say no and leave it there",
              say: "I will leave it until I have spoken to you in person.",
              reply: "Your choice.",
              then: "The payment waits. But nobody at {{firm.name}} knows someone is ringing staff as Claire.",
              grade: "ok",
              why: "Nothing paid, which matters most. Now look Claire's number up and dial it yourself, and tell {{firm.contact}} so they can warn everyone else.",
            },
          ],
        },
      ],
      genuine: false,
      truth: "Not Claire. Her voice was copied from a talk she gave online, and her real number was faked on your screen. Harbour's bank details had not changed: Tuesday's email was part of the same scam.",
    },
  ],
};

const PROVE: ProveItem[] = [
  { kind: "choose", stem: "A tool is about to transcribe your meeting. What do you do?", options: ["Tell everyone it is on, before it starts.", "Start it, and mention it in the minutes.", "Start it only if the meeting runs long."], answer: 0, why: "Everyone should know before it starts. In Teams, everyone in the meeting sees a notice when transcription starts." },
  { kind: "choose", scenario: "The AI minutes say: \"Decided: the new supplier is confirmed.\" You remember it being talked about, not agreed.", stem: "What do you do?", options: ["Check the transcript and correct it first.", "Send the minutes on; the tool was there.", "Leave it: others can correct it later on."], answer: 0, why: "Minutes read well even when they are wrong. A maybe written up as a yes is the mistake that costs money." },
  { kind: "choose", scenario: "A video call from your managing director asks for an urgent payment to a new account, and says keep it quiet. Her face and voice look right.", stem: "What do you do?", options: ["Hang up and dial her number from the directory.", "Pay it: the face and the voice both match.", "Ask her to send the account details by text."], answer: 0, why: "Faces and voices can be faked: Arup was the victim of a fraud like this, reported at about £20m. Dialling a number you looked up yourself is the check the caller cannot control." },
  { kind: "choose", stem: "Which is the strongest sign that a call is fake?", options: ["Money, secrecy and a deadline, all at once.", "A slightly jumpy picture or a flat voice.", "A caller who is not in your contacts list."], answer: 0, why: "The tell is the request. A good fake looks and sounds right; it still has to ask for money, quickly and quietly." },
  { kind: "choose", scenario: "An attendee called \"Notes bot\" has joined your team meeting. Nobody mentions adding it.", stem: "What do you do?", options: ["Ask the organiser who added it, then go on.", "Carry on: a note-taker is useful to all.", "Ignore it unless someone says something private."], answer: 0, why: "An unknown note-taker can send the whole meeting to the company behind it. Find out whose it is first." },
];

export const MODULE_7: ModuleManifest = {
  n: 7,
  slug: "meetings-voices-fakes",
  title: "Meetings, voices and fakes",
  minutes: CLEARED_MODULE_MINUTES[7],
  promise: "Use AI note-takers with everyone's knowledge, check AI minutes against what was said, and handle a call that asks for money with the call-back rule.",
  shuffleOptions: true,
  passMark: 4,
  learn: [
    {
      kind: "intro",
      /* "Module n of 7 · " is added from the running order (manifests/index.ts). */
      eyebrow: `About ${CLEARED_MODULE_MINUTES[7]} minutes`,
      heading: "What was said, and who really said it.",
      lead: "AI now sits in meetings: it transcribes, takes notes and writes the minutes. AI can also copy a voice, or a face on a video call, well enough to fool a colleague. This module is how to use the first with care, and how to catch the second.",
      note: "Which note-takers you can use, and whether transcripts are kept, depends on the tool, your plan and how your company has set it up.",
      cta: "Start",
    },
    {
      kind: "cards",
      eyebrow: "Learn · note-takers",
      heading: "Note-takers, and who knows they are there",
      lead: "A note-taker hears everything said. So everyone should know it is there, and it should be one your company has set up.",
      cards: [
        { title: "Say so before it starts", tint: "I", body: "Tell everyone a tool is transcribing or taking notes, before it starts. In Teams, everyone in the meeting sees a notice when transcription starts.", sources: [MS_TRANSCRIPT] },
        { title: "Use your company's note-taker", tint: "ok", body: "Use the one your company has set up in its account. A note-taker from an app someone connected can send the whole meeting to the company behind it." },
        { title: "Some meetings need none", tint: "R", body: "Appraisals, health, pay, a client's private matter: leave the note-taker off unless your company says it can be used for them." },
        { title: "One you do not know", tint: "warn", body: "An unknown note-taker in the list of people? Ask the organiser who added it before you go on." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · check the minutes",
      heading: "Check the minutes against what was said",
      lead: "AI minutes read well even when they are wrong. Microsoft's own page says AI-generated recap content might be inaccurate or incomplete.",
      cards: [
        { title: "Decisions", tint: "R", body: "Was it decided, or only talked about? A maybe can come out as a yes.", sources: [MS_RECAP] },
        { title: "Owners and dates", tint: "warn", body: "Who does what, by when. A name or a day out by one is easy to miss." },
        { title: "Money and numbers", tint: "C", body: "Amounts, accounts, quantities. Check each one against the transcript." },
        { title: "What was left out", tint: "I", body: "A \"not until we have checked\" can drop out, and that is often the part that keeps you safe." },
      ],
      note: "The habit: read the minutes against the transcript before you send them on. Your name goes on them.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · fake calls",
      heading: "Fake voices and faces",
      lead: "AI can copy a voice, and a face on a video call, well enough to fool people who know them.",
      cards: [
        { title: "It has happened", tint: "R", body: "In 2024 the engineering company Arup confirmed it was the victim of a fraud, reported at about £20m, in which fake voices and images were used.", sources: [ARUP] },
        { title: "The tell is the request", tint: "warn", body: "Do not count on a jumpy picture or an odd voice. Watch what they ask for: money, a new account, secrecy, today." },
        { title: "Your screen can be faked", tint: "I", body: "A faked call can show the real person's name and number. So hang up and dial it yourself, using contact details you found yourself, as UK Finance's Take Five advice puts it.", sources: [TAKE_FIVE] },
        { title: "Real people wait", tint: "ok", body: "Anyone genuine should be fine with being checked. Pressure not to check is the warning." },
      ],
    },
    {
      kind: "reveal",
      eyebrow: "Learn · the call-back rule",
      heading: "The call-back rule",
      lead: "Any unusual request for money or data, by phone or video. Three steps.",
      more: "Show step {n}",
      items: [
        { title: "End the call politely.", body: "Say you will ring back. You do not have to decide who they are while they are on the line." },
        { title: "Look the number up, and dial it yourself.", body: "In your contacts, the company directory or the supplier file. Never use a number they give you. A faked call can show the real number, which is why you hang up and dial it yourself." },
        { title: "Tell {{firm.contact}}.", body: "Even if it was genuine. If it was not, someone else may get the same call next." },
      ],
    },
  ],
  tracks: {
    general: { practises: [MINUTES, CALL], prove: PROVE },
  },
};
