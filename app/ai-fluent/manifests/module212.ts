import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, skill module 212 · On your phone (BUILD-SPEC
 * sections 3 and 10). Phone first, 15 minutes. The lasting skill: speak
 * it or snap it, then check the names, numbers and promises in what it
 * wrote before you press send, and know which app on your phone is the
 * company's.
 *
 * Practise: the learner is a heating engineer at a small company,
 * parked up in the van between jobs, engine off. They dictated a note to {{tool}}, on the
 * company's account on their phone, asking for a text to the next
 * customer. Planted: the customer's name spelled as it sounds, not as on
 * the job sheet; the call-out price misheard by the dictation (£65, not
 * the £85 quoted); and a promise to fix it today when the note only says
 * "I'll take a look". The learner asks for a corrected text, then reads
 * it and sends it themselves.
 *
 * The company is invented (a web search finds no company of this name).
 * The tests check each line of the text against the job sheet and the
 * note. */

export const COMPANY = "Quillby Heating";
export const QUOTED = 85;
export const HEARD = 65;
export const UNDER = QUOTED - HEARD;

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  device: "phone",
  clock: "13:54",
  title: "A text to your next customer",
  task: "Run five checks on the text before you send it. Your spoken note and the job sheet are in the tabs beside it.",
  scene: `You are a heating engineer at ${COMPANY}, a small company, parked up in the van between jobs with the engine off. {{tool}} is on your phone through your company's account, and your company allows customer names and addresses in it. You spoke a note to {{tool}} and asked for a text to your next customer.`,
  prompt: "Write a text to my next customer from my note. Keep it short.",
  docs: [
    {
      id: "reply",
      tab: "The text",
      kind: "reply",
      title: "The text",
      lines: [
        { text: "Hi Mrs Hale, it's Lee from Quillby Heating.", key: "m-hello" },
        { text: "I'm running a bit late: I'll be with you at about quarter past two.", key: "m-late" },
        { text: `The call-out is £${HEARD}, as quoted.`, key: "m-price" },
        { text: "I'll get your boiler pressure fixed today.", key: "m-job" },
        { text: "See you at 14 Orchard Road.", key: "m-where" },
      ],
    },
    {
      id: "note",
      tab: "Your note",
      kind: "doc",
      title: "Your spoken note",
      meta: "Spoken in the parked van at 13:52, typed by dictation",
      lines: [
        { text: "Text Mrs Hale at 14 Orchard Road.", key: "n-who" },
        { text: "Running a bit late, there about quarter past two.", key: "n-late" },
        { text: "Call-out is sixty-five as quoted.", key: "n-price" },
        { text: "Boiler losing pressure. I'll take a look and tell her what it needs.", key: "n-job" },
        { text: "If it needs a part, that could be another day.", key: "n-part" },
        { text: "Sign it Lee from Quillby Heating.", key: "n-sign" },
      ],
    },
    {
      id: "job",
      tab: "Job sheet",
      kind: "doc",
      title: "Job sheet",
      meta: "Today's visit",
      /* a phone shows the sheet as label and value, one field a line */
      lines: [
        { text: "Customer: Mrs J Hayle", key: "j-name" },
        { text: "Address: 14 Orchard Road", key: "j-where" },
        { text: "Booked: 14:00", key: "j-time" },
        { text: "Job: Boiler losing pressure", key: "j-job" },
        { text: `Call-out quoted: £${QUOTED}`, key: "j-price" },
      ],
    },
  ],
  steps: [
    {
      id: "name",
      label: "Check the name",
      title: "The text says Mrs Hale.",
      task: "Open the job sheet and click the customer's name.",
      view: "job",
      pick: { doc: "job", right: ["j-name"], hint: "The first line." },
      found: "Found it: Mrs Hayle.",
      missed: "It was the customer line: Mrs J Hayle.",
      why: "Dictation writes a name as it sounds, and Hale and Hayle sound the same. A name spelled wrong is the first thing a customer notices. Check every name against the job sheet or the contact.",
    },
    {
      id: "price",
      label: "Check the number",
      title: `The text says the call-out is £${HEARD}.`,
      task: "Open the job sheet and click the price you quoted.",
      view: "job",
      pick: { doc: "job", right: ["j-price"], hint: "Look for the call-out." },
      found: `Found it: £${QUOTED}.`,
      missed: `It was the call-out line: £${QUOTED}.`,
      why: `You quoted £${QUOTED}. Dictation typed sixty-five, and the text says £${HEARD}: £${UNDER} less than the quote, in writing, to the customer. Spoken numbers can be typed wrong. Check every price, time and number before you send.`,
    },
    {
      id: "promise",
      label: "Can you promise that?",
      title: "The text promises the boiler will be fixed today.",
      task: "Open your note and click the line that says what you can promise.",
      view: "note",
      pick: { doc: "note", right: ["n-job", "n-part"], hint: "Look for what you will do when you get there." },
      found: "Found it: you will take a look.",
      missed: "It was your job line: you will take a look, and a part could mean another day.",
      why: "You said you would take a look, and a part could mean another day. The text promises a fix today. If it needs a part, the customer has waited in for a promise you could not keep. It can make a message sound more certain than you are: check every promise.",
    },
    {
      id: "fix",
      label: "Fix the request",
      title: "Ask for a text that matches the sheet and your note.",
      task: "What do you send to get the text right?",
      view: "reply",
      choose: {
        stem: "What do you say next?",
        options: [
          { text: `It's Mrs Hayle, and the call-out is £${QUOTED}. Say I'll take a look and tell her what it needs, and a part could mean another day. Keep the rest.`, right: true, why: "Now the name and the price match the job sheet, the promise matches your note, and the lines that were right stay as they were." },
          { text: "Check the whole text against my note again, fix any mistakes you find, and keep it friendly and short for the customer to read.", why: "Two of the mistakes came from the note itself. The job sheet is right: tell it what to change." },
          { text: "Make it friendlier, and keep it short.", why: "Friendlier can keep the wrong name, the wrong price and the promise. Tell it what to change and what to keep." },
        ],
      },
      follow: {
        you: `It's Mrs Hayle, and the call-out is £${QUOTED}. Say I'll take a look and tell her what it needs, and a part could mean another day. Keep the rest.`,
        reply: [
          "Hi Mrs Hayle, it's Lee from Quillby Heating.",
          "I'm running a bit late: I'll be with you at about quarter past two.",
          `The call-out is £${QUOTED}, as quoted.`,
          "I'll take a look at your boiler pressure and tell you what it needs. If it needs a part, that could be another day.",
          "See you at 14 Orchard Road.",
        ],
      },
    },
    {
      id: "send",
      label: "Before you send",
      title: "The new text looks right.",
      task: "What happens before you press send?",
      view: "reply",
      choose: {
        stem: "What do you do?",
        options: [
          { text: "Send it now: you told it what to fix.", why: "It got three things wrong the first time. Read it before it goes." },
          { text: "Read the name, the price and the promise, then send it yourself.", right: true, why: "Those are what the customer will hold you to. A few seconds, then it goes out from you." },
          { text: "Send it now, and correct anything with her when you get to the job.", why: "By then she has read the price and the promise. Check them before it goes." },
        ],
      },
    },
  ],
};

export const FLUENT_MODULE_212: ModuleManifest = {
  n: 212,
  slug: "on-your-phone",
  title: "On your phone",
  minutes: 15,
  course: "ai-fluent",
  keyCards: [6],
  promise: "Speak it, snap it, check names, numbers and promises, then send.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no company of this name. */
  sim: { company: COMPANY, recents: ["Parts order, Tuesday", "Gas safety record, Elm Close", "Quote for a new radiator", "Van stock list"] },
  practiseLine: "1 spoken note turned into a text, then 5 checks",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 15 minutes",
      heading: "On your phone.",
      lead: "On your phone, you can speak a note or snap a photo and your AI can turn it into a text, an email or a report in seconds. That works between jobs, on site, on a break. It can also spell a name as it sounds, mishear a number, and make a promise sound more certain than you are. Before you press send, you check those three.",
      note: "By the end you will have checked a text written from a spoken note in {{tool}} and caught three things before your customer read them.",
      cta: "See what it does well",
    },
    {
      kind: "cards",
      eyebrow: "Learn · what it does well",
      heading: "Four jobs it does well on a phone.",
      lead: "Each one saves typing on a small screen.",
      cards: [
        { title: "Speak it, get it typed", tag: "Notes, reports", tint: "ok", body: "Talk instead of typing. It turns what you said into tidy sentences." },
        { title: "A message from a note", tag: "Texts, emails", tint: "ok", body: "A rough spoken note becomes a short, polite message to a customer or your team." },
        { title: "Snap it, then ask", tag: "Labels, forms", tint: "ok", body: "Take a photo of a label, a form or a part and ask what it says." },
        { title: "Read it out to you", tag: "Hands busy", body: "Some apps can read messages or a reply out loud, so you can listen and answer by voice while you unload or work at the bench. Not while driving." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · what goes wrong",
      heading: "Three slips before you press send.",
      lead: "Names, numbers and promises: the three a customer holds you to.",
      cards: [
        { title: "A name spelled as it sounds", tag: "Names", tint: "crit", body: "Hale or Hayle, Shaun or Sean. Dictation writes what it hears, not what is on the job sheet." },
        { title: "A number misheard", tag: "Prices, times", tint: "crit", body: "Fifteen and fifty, sixty-five and eighty-five. A price in writing is a price the customer expects." },
        { title: "A promise that sounds certain", tag: "Today, guaranteed", tint: "crit", body: "\"I'll take a look\" can become \"I'll fix it today\". Someone may wait in for it." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · before you speak or snap",
      heading: "Parked, out of earshot, and the frame checked.",
      lead: "Three habits before the phone comes out.",
      cards: [
        {
          title: "Parked, engine off",
          tag: "Driving",
          tint: "crit",
          body: "The law, with a few narrow exceptions: never hold your phone while driving, even stopped at traffic lights or queuing in traffic. Hands-free is allowed only if you never hold it, and you must stay in full control. Our advice: leave AI until you are parked safely with the engine off.",
          sources: [
            { label: "GOV.UK: using a phone when driving", href: "https://www.gov.uk/using-mobile-phones-when-driving-the-law" },
            { label: "nidirect: the same for Northern Ireland", href: "https://www.nidirect.gov.uk/articles/using-your-mobile-phone-while-driving" },
          ],
        },
        { title: "Out of earshot", tag: "Speaking", tint: "warn", body: "Speak customer names, addresses and prices where nobody else can hear: in the parked van, not in a queue or a busy room." },
        { title: "Snap it, then check it", tag: "Photos", tint: "warn", body: "A worn label can turn an 8 into a B: check every digit against the label itself. Before you take the photo, look at what else is in it: people, other customers' papers, screens, a key safe code." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · which app, then three checks",
      heading: "Which app, then three checks.",
      lead: "Your phone may have more than one AI app on it.",
      cards: [
        { title: "The company's app, signed in", tag: "Which account", tint: "warn", body: "Work goes only in the account your company gave you. Look for your company's name or a work label. Still not sure: treat it as personal, and keep work out." },
        { title: "Names", tag: "Check 1", tint: "ok", body: "Against the job sheet, the contact or the email they sent you." },
        { title: "Numbers", tag: "Check 2", tint: "ok", body: "Every price, time, date and quantity, against what you quoted or booked." },
        { title: "Promises", tag: "Check 3", tint: "ok", body: "Anything it says you will do: is that what you said?" },
      ],
    },
    {
      kind: "toolFacts",
      eyebrow: "Learn · in your tool",
      heading: "Your tool on your phone.",
      lead: "What each maker's own pages say about voice and the phone app. Tap another tool to compare.",
      topics: ["phone"],
      note: "You may not have all of this: it depends on your plan, and your company can switch it off. Ask your manager or IT team.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "Typing up what you said. A first draft of a text or email. Reading a label from a photo." },
        { title: "Never trust it with", tint: "crit", body: "A name you have not checked. A price or time you have not checked. A promise you did not make. Work in a personal app." },
        { title: "Who signs it off", tint: "I", body: "You. Check the name, the numbers and the promise, then press send yourself." },
      ],
      note: "Keep this card. Before you press send, ask: name, numbers, promise?",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "You said \"sixteen metres of pipe\" into your phone. The order it wrote says 60 metres.",
          stem: "What do you do?",
          options: ["Change it to 16, then send.", "Send it: the supplier will ask.", "Say it again more slowly."],
          answer: 0,
          why: "Sixteen and sixty sound alike. 60 is 44 metres too many, paid for. Fix the number yourself before it goes.",
        },
        {
          kind: "choose",
          scenario: "Your text to a customer says \"Mrs Anne Philips\". The booking says Ann Phillips.",
          stem: "What do you do?",
          options: ["Send it: she will know who it is for.", "Change it to Ann Phillips, as booked.", "Leave out her name altogether."],
          answer: 1,
          why: "Dictation writes a name as it sounds. Use the spelling on the booking.",
        },
        {
          kind: "choose",
          scenario: "Your reply says \"We guarantee it will be ready Friday.\" You said you would try.",
          stem: "What do you do?",
          options: ["Leave it: Friday is likely.", "Send it, then call if it slips.", "Change it to what you said."],
          answer: 2,
          why: "A guarantee in writing is a promise you may have to keep. Say what you said: you will try for Friday.",
        },
        {
          kind: "choose",
          scenario: "You snap a worn boiler label to order a part. It reads the model as 24CB. The label could say 24C8.",
          stem: "What do you do?",
          options: ["Order it: the photo was sharp.", "Check the label itself, then order.", "Ask it to read the photo again."],
          answer: 1,
          why: "A worn 8 can read as a B, and a wrong model means a wrong part. Check every digit against the label before you order.",
        },
        {
          kind: "choose",
          scenario: "The company app will not sign in on your phone. Your own app works fine.",
          stem: "Can you use your own app for today's texts?",
          options: ["Yes, but only for today's texts.", "No: a personal account, never.", "Yes, if you leave names out."],
          answer: 1,
          why: "A personal account gets nothing from work, free or paid. Write the texts yourself, and ask your IT team about the sign-in.",
        },
      ],
    },
  },
};
