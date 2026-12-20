import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, skill module 211 · Photos, pictures and handwriting
 * (BUILD-SPEC sections 3 and 10). Phone first, 15 minutes. The lasting
 * skill: crop the photo to what the job needs before it goes in, then
 * check every number and name it typed against the photo, and treat
 * anything it could not read as unknown.
 *
 * Practise: the learner co-ordinates jobs at a small property care
 * company. The supervisor wrote the week's jobs on the office whiteboard;
 * the learner photographed it on their phone and asked {{tool}}, on the
 * company's account, for a typed list to send the team. Planted: a unit
 * number misread from handwriting (7 read as 1), a job made up where a
 * line was rubbed out, and a key safe code from the corner of the board
 * copied into the list. The photo rule (BUILD-SPEC, photo rule corrected):
 * codes never go in, like passwords, so the learner also sees that the
 * photo should have been cropped before it went in.
 *
 * The company is invented (a web search finds no company of this name).
 * The tests check each line of the list against the board. Dates: Monday
 * 18 to Friday 22 January 2027. */

export const COMPANY = "Hollowmere Property Care";
export const WEEK_START = "2027-01-18";
export const UNIT = 7;
export const WRONG_UNIT = 1;
export const CODE = "4471";

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  device: "phone",
  clock: "08:12",
  title: "This week's jobs, from the whiteboard",
  task: "Run five checks on the typed list before it goes to the team. The photo of the board is in the tab beside it.",
  scene: `You co-ordinate jobs at ${COMPANY}, a small property care company. Your supervisor, Rob Kemp, wrote this week's jobs on the office whiteboard. You took a photo of it on your phone and asked {{tool}} for a typed list to send the team. {{tool}} is on your company's account, and your company allows job lists and addresses in it.`,
  prompt: "Type up the jobs on this whiteboard as a list I can send the team: day, place, job and who.",
  docs: [
    {
      id: "reply",
      tab: "The list",
      kind: "reply",
      title: "The list",
      lines: [
        { text: "Jobs, week of Monday 18 January", h: true },
        { text: "Monday 18: Flat 4, Elm Court. Boiler service. Dan.", key: "r-mon" },
        { text: `Tuesday 19: Unit ${WRONG_UNIT}, Brookside. Fire door check. Aisha.`, key: "r-tue" },
        { text: "Wednesday 20: 12 Mill Lane. Leak under the kitchen sink, urgent. Dan.", key: "r-wed" },
        { text: "Thursday 21: Elm Court. Clear the gutters. Aisha and Dan.", key: "r-thu" },
        { text: "Friday 22: 12 Mill Lane. Paint touch-ups. Kit.", key: "r-fri" },
        { text: `Elm Court key safe: ${CODE}.`, key: "r-code" },
      ],
    },
    {
      id: "photo",
      tab: "Board photo",
      kind: "photo",
      title: "Board photo",
      meta: "Taken on your phone, Monday 18 January, 08:10. Rob's handwriting.",
      photo: {
        surface: "whiteboard",
        alt: "Photo of the office whiteboard: five lines of jobs in marker, one for each day, and a small note in the bottom corner.",
        lines: [
          { key: "p-mon", ink: "blue", text: "Mon 18   Flat 4 Elm Ct - boiler service - Dan", label: "Monday 18, Flat 4 Elm Ct, boiler service, Dan" },
          { key: "p-tue", ink: "black", text: "Tue 19   Unit {7} Brookside - fire door check - Aisha", label: `Tuesday 19, Unit ${UNIT}, the top of the ${UNIT} is faint, Brookside, fire door check, Aisha` },
          { key: "p-wed", ink: "red", text: "Wed 20   12 Mill Ln - leak under kitchen sink - URGENT - Dan", label: "Wednesday 20, 12 Mill Ln, leak under kitchen sink, urgent, Dan" },
          { key: "p-thu", ink: "blue", text: "Thu 21   Elm Ct - gutters - Aisha + Dan", label: "Thursday 21, Elm Ct, gutters, Aisha and Dan" },
          { key: "p-fri", ink: "black", text: "Fri 22   {smear}   Kit", label: "Friday 22, a smudged line, then Kit" },
          { key: "p-code", ink: "black", corner: true, text: `Elm Ct key safe ${CODE}`, label: `In the bottom corner, small: Elm Ct key safe ${CODE}` },
        ],
      },
    },
  ],
  steps: [
    {
      id: "number",
      label: "Check the numbers",
      title: "One number in the list is not what the board says.",
      task: "Open the photo and click the line it came from.",
      view: "photo",
      pick: { doc: "photo", right: ["p-tue"], hint: "Compare each number in the list with the board. Zoom in on the handwriting." },
      found: `Found it: the board says Unit ${UNIT}.`,
      missed: `It was Tuesday's line: Unit ${UNIT}.`,
      why: `The board says Unit ${UNIT}. A handwritten 7 can read as a 1. Aisha goes to the wrong unit and the fire door check is missed. Check every number, unit and time against the photo, and zoom in on the handwriting.`,
    },
    {
      id: "guess",
      label: "Was it on the board?",
      title: "One job in the list is not on the board.",
      task: "Click the line in the list that was guessed.",
      view: "reply",
      pick: { doc: "reply", right: ["r-fri"], hint: "Look at the photo for Friday." },
      found: "Found it: Friday's job.",
      missed: "It was Friday: that line is rubbed out on the board.",
      why: "Friday's job is rubbed out. Instead of saying it could not read it, the list gives Kit a job at Mill Lane. It can fill a gap with a likely guess. Ask it to mark anything it cannot read, and ask the person who wrote it.",
    },
    {
      id: "frame",
      label: "What was in the frame?",
      title: "Something in the photo should never have gone in.",
      task: "Open the photo and click what should not have gone in.",
      view: "photo",
      pick: { doc: "photo", right: ["p-code"], hint: "Look at the corner of the board." },
      found: "Found it: the key safe code.",
      missed: "It was the key safe code in the corner.",
      why: "A key safe code is like a password: it never goes into an AI, even in your company's account. Taking it out of the list does not take it out of the chat or the photo: both still have it. Crop the photo to the jobs before it goes in. Tell Rob it went in, and ask for the code to be changed.",
    },
    {
      id: "fix",
      label: "Fix the request",
      title: "Ask for a list that matches the board.",
      task: "What do you send to get the list right?",
      view: "reply",
      choose: {
        stem: "What do you send next?",
        options: [
          { text: `Tuesday is Unit ${UNIT}, not Unit ${WRONG_UNIT}. Friday cannot be read: say Kit's job is to be confirmed with Rob. Take out the key safe code. Keep the rest.`, right: true, why: "Now the unit matches the board, Friday says what is known, the code is out, and the lines that were right stay as they were." },
          { text: "Read the photo again more carefully, line by line, and correct anything in the list that does not match the board exactly.", why: "It read the same photo last time. You found the faults: tell it what they are." },
          { text: "Make the list shorter and clearer for the team.", why: "A shorter list can keep the wrong unit and the guessed job. Tell it what to change and what to keep." },
        ],
      },
      follow: {
        you: `Tuesday is Unit ${UNIT}, not Unit ${WRONG_UNIT}. Friday cannot be read: say Kit's job is to be confirmed with Rob. Take out the key safe code. Keep the rest.`,
        reply: [
          "Monday 18: Flat 4, Elm Court. Boiler service. Dan.",
          `Tuesday 19: Unit ${UNIT}, Brookside. Fire door check. Aisha.`,
          "Wednesday 20: 12 Mill Lane. Leak under the kitchen sink, urgent. Dan.",
          "Thursday 21: Elm Court. Clear the gutters. Aisha and Dan.",
          "Friday 22: Kit. Job to be confirmed with Rob.",
        ],
      },
    },
    {
      id: "send",
      label: "Before you send",
      title: "The new list looks right.",
      task: "What happens before it goes to the team?",
      view: "reply",
      choose: {
        stem: "What do you do?",
        options: [
          { text: "Send it now: you told it exactly what to fix.", why: "It read the board wrongly once. Read the new list before the team acts on it." },
          { text: "Read every line against the photo, then send it yourself.", right: true, why: "You check each day, place and name against the board before anyone drives anywhere, and the list goes out from you." },
          { text: "Send it, and ask the team to check it against the board.", why: "The team may be on site, not at the board. Check it before it goes, not after." },
        ],
      },
    },
  ],
};

export const FLUENT_MODULE_211: ModuleManifest = {
  n: 211,
  slug: "photos-pictures-and-handwriting",
  title: "Photos, pictures and handwriting",
  minutes: 15,
  course: "ai-fluent",
  keyCards: [5],
  promise: "Turn a photo, a whiteboard or a handwritten note into something you can use.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no company of this name. */
  sim: { company: COMPANY, recents: ["Gutter quote, Elm Court", "Van checks, January", "Boiler service sheet", "Fire door log"] },
  practiseLine: "1 whiteboard photo typed up, then 5 checks",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 15 minutes",
      heading: "Photos, pictures and handwriting.",
      lead: "Take a photo of a whiteboard, a handwritten note or a label, and your AI can turn it into typed text you can send. It can also misread a handwritten number, fill in a word it could not read, and copy whatever else was in the frame. So you choose what goes in the photo, and you check what comes out.",
      note: "By the end you will have checked a typed-up whiteboard in {{tool}} and caught three things before your team acted on them.",
      cta: "See what it does well",
    },
    {
      kind: "cards",
      eyebrow: "Learn · what it does well",
      heading: "Four jobs it does well with a photo.",
      lead: "Each one saves typing. Each one needs a check.",
      cards: [
        { title: "Handwriting to typed text", tag: "Notes, job sheets", tint: "ok", body: "A page of notes becomes text you can edit and send." },
        { title: "A whiteboard to a list", tag: "Plans, rotas", tint: "ok", body: "The board after a meeting becomes a list of jobs, days and names." },
        { title: "Read a label or notice", tag: "Small print", tint: "ok", body: "Ask what a label, form or notice says, in plain words or another language." },
        { title: "Describe what it sees", tag: "A fault, a part", body: "Ask what a part might be or what to check next. Then check it yourself: it is a guess from a picture." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · what goes wrong",
      heading: "Three slips when it reads a picture.",
      lead: "Each one can come out looking certain.",
      cards: [
        { title: "A misread number", tag: "7 or 1, 5 or 6", tint: "crit", body: "Handwritten numbers are easy to misread. A unit, a time or a quantity can come out wrong and look right." },
        { title: "A guess where it could not read", tag: "Smudges, folds", tint: "crit", body: "Where a word is rubbed out or cut off, it can write a likely word instead of saying it could not read it." },
        { title: "Everything else in the frame", tag: "Codes, faces, letters", tint: "crit", body: "It can read the whole photo, not just the part you meant. A code, a name or a letter in the corner goes in too." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · before and after the photo",
      heading: "Two checks before, two after.",
      lead: "A few seconds with the crop tool can stop the worst slip.",
      cards: [
        { title: "Crop to the job", tag: "Before", tint: "warn", body: "Cut out codes, passwords, bank details, faces and other people's letters. Codes never go in, even in your company's account. Photos inside someone's home go in only if your company says so." },
        { title: "Close, straight and bright", tag: "Before", body: "Fill the frame with the writing, hold the phone square to it, and avoid shadows and glare." },
        { title: "Ask what it could not read", tag: "After", tint: "ok", body: "\"Mark any word or number you could not read.\" Then ask the person who wrote it." },
        { title: "Every number against the photo", tag: "After", tint: "ok", body: "Units, times, prices and quantities: zoom in on the photo and check each one." },
      ],
    },
    {
      kind: "toolFacts",
      eyebrow: "Learn · in your tool",
      heading: "Photos and handwriting in your tool.",
      lead: "What each maker's own pages say about reading photos. Tap another tool to compare.",
      topics: ["photos"],
      note: "You may not have all of this: it depends on your plan, and your company can switch it off. Ask your manager or IT team.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "Typing up a note or a board. Reading a label aloud. A first guess at what a part is." },
        { title: "Never trust it with", tint: "crit", body: "A number you have not checked against the photo. A word it could not read. A code, password or bank detail in the frame." },
        { title: "Who signs it off", tint: "I", body: "You. Crop before it goes in, check every number and name against the photo, then send it yourself." },
      ],
      note: "Keep this card. Before you send, ask: does every number match the photo?",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "It typed up a handwritten order as 18 chairs. The note could say 13 or 18.",
          stem: "What do you do?",
          options: ["Check the note, then order.", "Order 18: it read the note.", "Ask it to read it again."],
          answer: 0,
          why: "Handwritten numbers are easy to misread. If the note says 13, ordering 18 is 5 chairs too many, paid for. Check the number on the note yourself.",
        },
        {
          kind: "choose",
          scenario: "Your photo of a kitchen for a quote shows a bank letter on the side.",
          stem: "What do you do before it goes in?",
          options: ["Send it: the AI will ignore it.", "Crop the letter out, then check the rest.", "Send it, then delete the chat after."],
          answer: 1,
          why: "It can read everything in the frame. Crop the letter out, and check the rest of the photo before it goes in. Photos inside someone's home go in only if your company says so.",
        },
        {
          kind: "choose",
          scenario: "One word on the whiteboard is smudged. The typed list has a word there anyway.",
          stem: "What do you do?",
          options: ["Keep it: it is probably right.", "Delete that line from the list.", "Ask whoever wrote it what it says."],
          answer: 2,
          why: "Where it could not read, it can guess. Ask the person who wrote it, and mark it as to be confirmed until you know.",
        },
        {
          kind: "choose",
          scenario: "A photo of storm damage is for an insurance claim. It offers to brighten it and tidy it up.",
          stem: "What do you do?",
          options: ["Send the photo as it was taken.", "Let it tidy the photo up first.", "Send both, the tidied one first."],
          answer: 0,
          why: "A photo kept as a record must show what was there. Send it as it was taken.",
        },
        {
          kind: "choose",
          scenario: "The personal AI app on your own phone reads handwriting well. You want it to type up a job sheet.",
          stem: "Can you?",
          options: ["Yes, if you delete the photo after.", "No: a personal account, never.", "Yes, as your app is a paid one."],
          answer: 1,
          why: "A personal account gets nothing from work, free or paid. Use the account your company gave you.",
        },
      ],
    },
  },
};
