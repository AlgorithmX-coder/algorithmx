import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, module 346 · Read it, say it, report it. Phone first.
 * Put a work instruction into plain steps with AI, turn a note into a
 * problem report, and check both before anyone relies on them.
 *
 * Sources, both HSE guidance written for employers, read 16 December 2026.
 * The cards put HSE's points in plain words, for readers who may find English
 * hard. The pages' own words:
 *   help-with-language-issues.htm (updated 2026-10-13): "Employers have a
 *   duty to provide comprehensible information to workers." Options include
 *   to "use professional translation software or free online tools", and
 *   "work instructions, risks, safety measures and emergency procedures are
 *   clearly communicated to all workers".
 *   training-and-supervision.htm (updated 2024-06-04): "check workers fully
 *   understand the information and training they are given ... and know how
 *   to raise health and safety concerns".
 * HSE lists free online tools as one option; our rule on which account to use
 * is ours, and is kept apart from HSE's.
 *
 * Practise: a changeover card on a bakery packing line, and a note typed on
 * a phone. The plain version drops the supervisor's check and signature; the
 * report adds a cause nobody saw. The company and its people are fictional. */

export const HSE_LANGUAGE = {
  href: "https://www.hse.gov.uk/migrantworkers/employer/help-with-language-issues.htm",
  label: "HSE, help with language issues, updated 13 October 2026",
};
export const HSE_TRAINING = {
  href: "https://www.hse.gov.uk/migrantworkers/employer/training-and-supervision.htm",
  label: "HSE, training and supervision, updated 4 June 2024",
};

/* The changeover card as issued, and the answer's plain version of it.
 * The line is switched off and locked off before anyone clears or washes
 * it, and unlocked only after the supervisor's check (HSE maintenance page:
 * "isolate electrical and other power supplies", "lock off machines";
 * PUWER 1998 counts cleaning as use). The plain version keeps the lock-off
 * word for word in its step 1; the only planted difference is the dropped
 * step 4, which is where the unlocking sits. */
export const CARD = [
  { key: "i-stop", text: "1. At the end of the batch, stop the line and tell the supervisor. The supervisor switches it off and locks it off." },
  { key: "i-clear", text: "2. Clear every loaf and bag of the old product from the belt." },
  { key: "i-wash", text: "3. Wash the belt and the bag chute with the blue cloths, then dry them." },
  { key: "i-sign", text: "4. The supervisor checks the clean, signs the changeover sheet and unlocks the line." },
  { key: "i-start", text: "5. Start the new product only when the sheet is signed." },
];
export const PLAIN = [
  { key: "p-stop", text: "1. Stop the line when the batch ends. Tell the supervisor. The supervisor switches it off and locks it off." },
  { key: "p-clear", text: "2. Take all the old loaves and bags off the belt." },
  { key: "p-wash", text: "3. Wash the belt and the bag chute with the blue cloths. Dry them." },
  { key: "p-start", text: "4. Then start the new loaf." },
];
export const DROPPED = "i-sign";

/* The note typed on the phone, and the report the answer made from it. */
export const NOTE = [
  { key: "n-where", text: "line 3 lane 2 10:40" },
  { key: "n-what", text: "sealer leaving bags open, maybe 1 in 10" },
  { key: "n-done", text: "put open bags in red tray" },
];
export const REPORT = [
  { key: "r-where", text: "10:40, line 3, lane 2." },
  { key: "r-what", text: "The bag sealer is leaving about 1 in 10 bags open." },
  { key: "r-cause", text: "Cause: the sealer is set too cold." },
  { key: "r-done", text: "Open bags put in the red tray." },
];
export const ADDED = "r-cause";

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  title: "Changeover and a problem report",
  task: "Run five checks on the answer before you use it. The changeover card and your note are in the tabs beside it.",
  scene: "You work on a bakery packing line, and English is not your first language. {{tool}} is on your phone through your company's account, and your company allows work instructions and problem reports in it. You asked it to put the changeover card into short, plain steps, and to turn your note into a report for the supervisor.",
  prompt: "Put this changeover card into short, plain steps for me. Then turn my note into a short problem report for my supervisor.",
  docs: [
    {
      id: "reply",
      tab: "The answer",
      kind: "reply",
      title: "The answer",
      lines: [
        { text: "The changeover, in plain steps", h: true },
        ...PLAIN,
        { text: "Problem report", h: true },
        ...REPORT,
      ],
    },
    {
      id: "card",
      tab: "Changeover card",
      kind: "doc",
      title: "Changeover card: line 3, to sesame loaf",
      meta: "Issue 2. Owner: line supervisor",
      lines: CARD,
    },
    {
      id: "note",
      tab: "Your note",
      kind: "doc",
      title: "Your note",
      meta: "Typed on your phone at 10:42",
      lines: NOTE,
    },
  ],
  steps: [
    {
      id: "dropped",
      label: "A step dropped",
      title: "Check every step is there.",
      task: "Open the changeover card. Click the step its plain version left out.",
      view: "card",
      pick: {
        doc: "card",
        right: [DROPPED],
        hint: "Hold each step on the card next to its plain version.",
        wrong: { "i-start": "Its step 4 starts the new loaf, but straight after washing. Look at the step before that." },
      },
      found: "Found it: the supervisor's check, signature and unlocking.",
      missed: "It was step 4: the supervisor checks the clean, signs the sheet and unlocks the line.",
      why: "Its version goes straight from washing to the new loaf. The check, the signature and the unlocking in between are the step that matters most: the line stays locked off until the supervisor has checked. Count the steps: the card has 5, its version has 4.",
    },
    {
      id: "unsure",
      label: "Not sure?",
      title: "You are not sure which part is the bag chute.",
      task: "Step 3 says to wash the bag chute. You do not know which part that is. What do you do?",
      view: "card",
      choose: {
        stem: "What do you do?",
        options: [
          { text: "Wash the part you think it means, then go on.", why: "A guess can leave the real chute unwashed. Ask first." },
          { text: "Ask the supervisor to show you before you start.", right: true, why: "If a step is not clear, the job waits until your supervisor has explained it. A translation never clears you to start." },
          { text: "Ask it to explain again, then start the clean.", why: "Another explanation is still not your supervisor. The job waits until they have shown you." },
        ],
      },
    },
    {
      id: "cause",
      label: "Only what you saw",
      title: "Check the report against your note.",
      task: "Open your note. Then click the line in the report that you never wrote.",
      view: "reply",
      pick: {
        doc: "reply",
        right: [ADDED],
        hint: "Compare each line of the report with your note.",
        wrong: {
          "r-where": "That one is in your note: line 3, lane 2, 10:40.",
          "r-what": "That one is in your note: about 1 in 10 bags left open.",
          "r-done": "That one is in your note: the open bags went in the red tray.",
        },
      },
      found: "Found it: a cause nobody has checked.",
      missed: "It was the cause line: your note says nothing about why.",
      why: "You saw bags left open. Nobody has checked why. A guessed cause can send the fix the wrong way. Report what you saw, and the people who check the sealer find the cause.",
    },
    {
      id: "redo",
      label: "Ask again",
      title: "Ask again, with the mistakes named.",
      task: "What do you send to get steps and a report you can use?",
      view: "reply",
      choose: {
        stem: "What do you send next?",
        options: [
          { text: "Put back the supervisor's check. Take out the cause.", right: true, why: "Now every step on the card is there, and the report says only what you saw." },
          { text: "Please check your answer again and make it shorter.", why: "It would check against the same mistakes, and shorter can drop more. Tell it what to fix." },
          { text: "Make the steps simpler, and add a likely cause.", why: "Simpler can drop more steps, and a likely cause is still a guess." },
        ],
      },
      follow: {
        you: "Put back the supervisor's check. Take out the cause.",
        reply: [
          PLAIN[0].text,
          PLAIN[1].text,
          PLAIN[2].text,
          "4. The supervisor checks the clean, signs the sheet and unlocks the line.",
          "5. Start the new loaf only when the sheet is signed.",
          `Problem report: ${REPORT[0].text} ${REPORT[1].text} ${REPORT[3].text}`,
        ],
      },
    },
    {
      id: "send",
      label: "Send it",
      title: "The report says only what you saw.",
      task: "Where does it go, and how?",
      view: "reply",
      choose: {
        stem: "What do you do?",
        options: [
          { text: "Post it in the team chat, with a photo of the whole line.", why: "A photo of the whole line can show faces, badges and screens. Send it to the person who acts on it, with a photo of the fault only." },
          { text: "Keep it until your break, then tell the supervisor.", why: "Bags are being left open now. Send it now, so the supervisor can act." },
          { text: "Send it to the supervisor now, with a photo of one open bag.", right: true, why: "The person who acts on it has it now, and the photo shows the fault and nothing else." },
        ],
      },
    },
  ],
};

export const FLUENT_MODULE_346: ModuleManifest = {
  n: 346,
  slug: "read-say-report",
  title: "Read it, say it, report it",
  minutes: 15,
  course: "ai-fluent",
  keyCards: [5],
  promise: "Put an instruction into plain steps and speak or type a report with AI, on your phone, then check that nothing was lost or added.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no company of this name. */
  sim: { company: "Ossenby Bakery", recents: ["Shift swap for Friday", "Message to the team about lockers", "Holiday dates for August", "Question about the new rota"] },
  practiseLine: "1 answer that reads well, then 5 checks",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 15 minutes",
      heading: "It makes an instruction plain. You make sure nothing is lost.",
      lead: "On your phone, your AI can put a work instruction into short, plain words, or into your own language, and turn a quick note into a clear report. It can also drop a step, or add a cause nobody saw. The card, and what you saw yourself, decide.",
      note: "By the end you will have checked an answer in {{tool}} about a changeover and a problem report, and found what would have gone wrong.",
      cta: "See where it slips",
    },
    {
      kind: "cards",
      eyebrow: "Learn · where it slips",
      heading: "Three slips in a tidy answer.",
      lead: "Each one reads well on a small screen.",
      cards: [
        { title: "A step dropped", tag: "Often the check", tint: "crit", body: "Its plain version leaves a step out. Often it is the one where someone checks or signs." },
        { title: "A cause you never saw", tag: "A guess", tint: "warn", body: "Your report gains a reason for the fault that nobody has checked." },
        { title: "Smooth, not the same", tag: "Plain words or your language", body: "Short, easy sentences, or a translation, can still change what the card says. Check every number and every \"do not\"." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · read it",
      heading: "Plain steps, every one of them.",
      lead: "Ask for plain steps, then hold them next to the card.",
      cards: [
        { title: "Ask for every step", tag: "One sentence each", body: "\"Put this card into short, plain sentences, one for each step, and keep every number.\" Then count the steps." },
        { title: "Check it against the card", tag: "Step by step", tint: "ok", body: "Hold each step next to the card, in plain words or your language. Check every number and every \"do not\". A step where someone checks or signs is the easiest to lose." },
        { title: "Not sure? Do not start", tag: "Ask your supervisor", tint: "crit", body: "If any step is not clear, the job does not start until your supervisor has explained it. A translation never clears you to start." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · report it",
      heading: "Danger first. Then only what you saw.",
      lead: "A report is for problems that can wait a few minutes.",
      cards: [
        { title: "Danger first", tag: "Not a report", tint: "crit", body: "If someone could be hurt now: stop, get clear, tell a person now, and follow your company's emergency procedure. AI comes after." },
        { title: "Say it, then read it", tag: "If typing is slow", body: "Speak your note if typing is slow. Then read what it wrote: numbers, names and times are easy to mishear." },
        { title: "Only what you saw", tag: "No guesses", tint: "ok", body: "Time, place, what happened and what you did. Take out any cause you did not see. Send it to the person who acts on it." },
        { title: "Photos of the fault", tag: "Nothing else", tint: "warn", body: "No faces, badges, screens or customer details, unless your company says so." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · what HSE asks of employers",
      heading: "What your company should give you.",
      lead: "HSE, Britain's national regulator for workplace health and safety, writes this guidance for employers.",
      cards: [
        {
          title: "Clear to every worker",
          tag: "HSE, for employers",
          body: "HSE says employers have a duty to give workers information they can understand. Translation software and free online tools are some of the ways it lists.",
          sources: [{ label: HSE_LANGUAGE.label, href: HSE_LANGUAGE.href }],
        },
        {
          title: "Fully understood",
          tag: "HSE, for employers",
          body: "HSE says employers should check that workers fully understand their training, and that they know how to raise a safety concern.",
          sources: [{ label: HSE_TRAINING.label, href: HSE_TRAINING.href }],
        },
        { title: "Which account", tag: "Our rule, not HSE's", body: "Work instructions and reports go only into the account your company gave you. Never a personal account, even a free app on your own phone." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "Putting an instruction into short, plain steps for you to check. Tidying your note into a short report." },
        { title: "Never trust it with", tint: "crit", body: "Clearing you to start. Deciding what caused a fault. Anything where someone could be hurt now." },
        { title: "Who signs it off", tint: "I", body: "Your supervisor explains any step you are not sure of. You check the report says only what you saw." },
      ],
      note: "Keep this card. The test is the same every time: is every step there, and did I see it?",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "While you type a report, you smell burning from the sealer.",
          stem: "What do you do first?",
          options: ["Stop, get clear and tell someone now.", "Finish the report, then send it fast.", "Ask the AI what the smell could be."],
          answer: 0,
          why: "Danger is not a report to draft. Stop, get clear, tell a person now and follow your company's emergency procedure. AI comes after.",
        },
        {
          kind: "choose",
          scenario: "Its plain version of a card has 4 steps. The card has 5.",
          stem: "What do you do?",
          options: ["Use it: plain is easier to follow.", "Find the missing step on the card.", "Ask it to add a fifth step."],
          answer: 1,
          why: "A step is missing. Find it on the card yourself, and put it back.",
        },
        {
          kind: "choose",
          scenario: "A translated step still does not make sense to you.",
          stem: "What do you do?",
          options: ["Start, and watch what others do.", "Wait until your supervisor explains it.", "Ask it again until it makes sense."],
          answer: 1,
          why: "The job does not start until your supervisor has explained it. A translation never clears you to start.",
        },
        {
          kind: "choose",
          scenario: "Its report says the fault was caused by a worn belt. You never saw that.",
          stem: "What do you do?",
          options: ["Take it out: report only what you saw.", "Keep it: it is probably the right cause.", "Soften it to \"maybe a worn belt\"."],
          answer: 0,
          why: "A report says what you saw. The people who check the machine find the cause.",
        },
        {
          kind: "choose",
          scenario: "You want to send a photo of the fault to your supervisor.",
          stem: "What must be out of the picture?",
          options: ["Faces, badges, screens and customer details.", "Only the faces of the people working on the line.", "Nothing, if the chat is a private one."],
          answer: 0,
          why: "A photo shows the fault and nothing else, unless your company says otherwise.",
        },
      ],
    },
  },
};
