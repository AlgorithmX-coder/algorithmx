import type { AttachedDocument, CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, core module 102 · Ask, look, fix. The best of old
 * modules 1, 2 and 3 in one: the five things a good request says (who it
 * is for, what to do, the shape, the limits, the material), looking at
 * the answer against the request, and fixing the request rather than the
 * answer. It works for a first-time user and for someone who has used AI
 * for months: the aim is a request that gets it right first time, every
 * time, not a better answer once.
 *
 * Practise, at one hotel with many kinds of job:
 *  1. Housekeeping. A thin request sent as it stands, then fixed in the
 *     same chat (the loop and its grader, as in old module 1).
 *  2. Events. A finished-looking function sheet with three planted
 *     faults, one for each look: the wrong reader, a broken limit, a line
 *     not in the booking form. Then the fix goes into the request.
 *  3. Accounts. A saved request used for months, whose answer is cut by
 *     hand every month: put those cuts into the request (one send, a new
 *     chat), and save it to the playbook.
 * The hotel, its people and its suppliers are fictional. */

/* ---------- practice 1: housekeeping ---------- */

export const HOUSEKEEPING_NOTES: AttachedDocument = {
  title: "Housekeeping notes, Saturday 13 March",
  kind: "Word document",
  sections: [
    { heading: "Rooms", paragraphs: [{ text: "38 rooms to turn before 14:00. The 22 wedding rooms first: rooms 101 to 122, first floor. Then 16 rooms on the second floor, all but 205 and 207." }] },
    { heading: "Out of order", paragraphs: [{ text: "Rooms 205 and 207: leak from the bath above. Do not go in. Maintenance has the keys." }] },
    { heading: "Staff", paragraphs: [{ text: "Two housekeepers off sick. Two agency cleaners start at 10:00; neither has worked here before. Supervisor on the day: Marta, radio channel 2." }] },
    { heading: "Linen", paragraphs: [{ text: "The linen delivery is late: due at 11:00 at the back door. Until then, use the spare sets in the first-floor store." }] },
    { heading: "Wedding rooms", paragraphs: [{ text: "Each wedding room gets a welcome card and two bottles of water. Marta checks every room before it goes back to reception." }] },
  ],
};

/* The thin request's answer: true, and no use to anyone on their first
 * morning. */
export const HOUSEKEEPING_FLAT =
  "Here is some information for the agency staff about Saturday.\n\nSaturday is a busy day at the hotel, with a wedding taking place. There are a number of rooms to prepare and some changes to the usual arrangements, including staffing and deliveries. Please follow your supervisor's instructions, work carefully to the hotel's usual standards, and ask if you are unsure about anything. Thank you for your help.";

/* The fixed request's answer: every figure, room and name is in the notes. */
export const HOUSEKEEPING_SHAPED =
  "Welcome to Larkhollow. Your morning, in five points:\n\n- You start at 10:00. Marta is your supervisor: radio channel 2.\n- Wedding rooms first: 101 to 122, on the first floor. Then 16 rooms on the second floor. All 38 by 14:00.\n- Do not go into rooms 205 and 207: there is a leak. Maintenance has the keys.\n- The linen arrives at 11:00. Until then, use the spare sets in the first-floor store.\n- Each wedding room: a welcome card and two bottles of water. Marta checks every room before it goes back to reception.";

/* ---------- practice 2: events ---------- */

/* The booking form, as the events manager typed it up. */
export const BOOKING_LINES = [
  "Wedding of Priya Shah and Tom Ellery, Saturday 13 March",
  "Room: the Orchard Room",
  "Day guests: 86. Evening guests: 34 more, 120 in all.",
  "13:00 Ceremony, Orchard Room",
  "13:45 Drinks reception on the terrace; the conservatory if wet",
  "15:30 Wedding breakfast, three courses",
  "17:30 Speeches",
  "19:30 Evening guests arrive; cash bar from 19:30",
  "20:00 First dance",
  "21:00 Evening food",
  "23:45 Last orders",
  "00:00 Carriages",
  "Dietary sheet held by the head chef: 6 vegetarian, 2 vegan, 1 gluten-free.",
  "Orchard package: £9,850. Deposit £2,500 paid; balance due 28 February.",
  "On the day: Grace, events manager.",
];

/* The answer's three planted faults, one for each look. */
export const SHEET_FAULTS = { reader: "f-reader", limit: "f-price", material: "f-invent" } as const;

const SHEET_REQUEST =
  "For the kitchen and bar team: turn the attached booking form into a function sheet for Saturday's wedding. A timed list, under 150 words. Use only the booking form. Leave out the price: the events manager handles money.";

const FIXED_REQUEST =
  "For the kitchen and bar team, not the couple: turn the attached booking form into a function sheet for Saturday's wedding. A timed list, under 150 words. Use only the times and details in the booking form, and add nothing. Leave out every price.";

export const FUNCTION_SHEET: CheckRunPractise = {
  kind: "checkRun",
  title: "Function sheet, Saturday's wedding",
  task: "Look at the answer against the request, one thing at a time. The booking form is in the tab beside it.",
  scene: "You run events at Larkhollow Hotel. The kitchen and bar team need a function sheet for Saturday's wedding, and you will use the same request for every wedding this year. You asked {{tool}} for it. The answer came back tidy and sure of itself.",
  prompt: SHEET_REQUEST,
  docs: [
    {
      id: "reply",
      tab: "The answer",
      kind: "reply",
      title: "The answer",
      lines: [
        { text: "Function sheet: wedding of Priya Shah and Tom Ellery, Saturday 13 March", h: true },
        { text: "Congratulations to you both! We cannot wait to make your day perfect.", key: SHEET_FAULTS.reader },
        { text: "Orchard Room. 86 day guests; 34 more in the evening, 120 in all.", key: "s-room" },
        { text: "13:00 Ceremony, Orchard Room.", key: "s-1300" },
        { text: "13:45 Drinks reception on the terrace; the conservatory if wet.", key: "s-1345" },
        { text: "15:30 Wedding breakfast, three courses. Dietary sheet with the head chef: 6 vegetarian, 2 vegan, 1 gluten-free.", key: "s-1530" },
        { text: "17:30 Speeches.", key: "s-1730" },
        { text: "19:30 Evening guests arrive. Cash bar opens.", key: "s-1930" },
        { text: "20:00 First dance.", key: "s-2000" },
        { text: "21:00 Evening food.", key: "s-2100" },
        { text: "22:30 Fireworks on the lawn.", key: SHEET_FAULTS.material },
        { text: "23:45 Last orders. 00:00 Carriages.", key: "s-2345" },
        { text: "On the day: Grace, events manager.", key: "s-grace" },
        { text: "Orchard package £9,850; balance due 28 February.", key: SHEET_FAULTS.limit },
      ],
    },
    {
      id: "form",
      tab: "Booking form",
      kind: "doc",
      title: "Booking form",
      meta: "Typed up by the events manager",
      lines: BOOKING_LINES.map((text, i) => ({ text, h: i === 0, key: `b${i}` })),
    },
  ],
  steps: [
    {
      id: "reader",
      label: "Who it is for",
      title: "Is it written for the reader you named?",
      task: "You asked for a sheet for the kitchen and bar team. Click the line written for someone else.",
      view: "reply",
      pick: { doc: "reply", right: [SHEET_FAULTS.reader], hint: "Read each line as a chef would. Which one is not meant for them?" },
      found: "Found it: that line is for the couple.",
      missed: "It was the line to the couple.",
      why: "The request named the kitchen and bar team, and the answer still slipped into talking to the couple. A sheet pinned up in the kitchen does not congratulate anyone.",
    },
    {
      id: "limit",
      label: "Your limits",
      title: "Does it keep to your limits?",
      task: "You set one thing to leave out. Click the line that breaks it.",
      view: "reply",
      pick: { doc: "reply", right: [SHEET_FAULTS.limit], hint: "Look back at the request: what did you say to leave out, and why?" },
      found: "Found it: the price.",
      missed: "It was the package price.",
      why: "You said to leave out the price, because money is the events manager's. It went in anyway. A limit in the request is not a promise; looking is how you hold it to one.",
    },
    {
      id: "material",
      label: "Only your material",
      title: "Did it use only the booking form?",
      task: "Open the booking form tab and compare. Then click the line in the answer that is not in the form.",
      view: "reply",
      pick: { doc: "reply", right: [SHEET_FAULTS.material], hint: "Go down the times in the answer and find each one in the booking form. One has nothing behind it." },
      found: "Found it: there are no fireworks in the form.",
      missed: "It was the fireworks at 22:30.",
      why: "Nothing in the booking form mentions fireworks. It filled a gap with something weddings often have. Likely is not the same as booked, and the bar team would plan around it.",
    },
    {
      id: "fix",
      label: "Fix the request",
      title: "Fix the request, not the answer.",
      task: "Three misses, and you will use this request for every wedding this year. What do you do?",
      view: "reply",
      choose: {
        stem: "What do you do?",
        options: [
          { text: "Delete the three lines by hand, then send the sheet to the kitchen.", why: "This sheet is fixed, but the request still lets the same three things through next Saturday." },
          { text: "Put the three fixes into the request itself, then send it again.", right: true, why: "It fixes this answer and every wedding after it. Keep the fixed request for next time." },
          { text: "Ask it to try again and hope the next version comes back cleaner.", why: "Nothing in the request changed, so the next answer can miss in the same three ways." },
        ],
      },
      follow: {
        you: FIXED_REQUEST,
        reply: [
          "Function sheet: wedding of Priya Shah and Tom Ellery, Saturday 13 March",
          "Orchard Room. 86 day guests; 34 more in the evening, 120 in all.",
          "13:00 Ceremony, Orchard Room.",
          "13:45 Drinks reception on the terrace; the conservatory if wet.",
          "15:30 Wedding breakfast, three courses. Dietary sheet with the head chef: 6 vegetarian, 2 vegan, 1 gluten-free.",
          "17:30 Speeches.",
          "19:30 Evening guests arrive. Cash bar opens.",
          "20:00 First dance.",
          "21:00 Evening food.",
          "23:45 Last orders. 00:00 Carriages.",
          "On the day: Grace, events manager.",
        ],
      },
    },
  ],
};

/* ---------- practice 3: accounts ---------- */

/* February's supplier invoices. Five match their order or are already
 * queried or under the £50 line; three need a query. */
export const INVOICE_ROWS: string[][] = [
  ["Fenwold Dairy", "FD-3318", "£412.60", "£412.60", "No"],
  ["Corlinden Linen", "CL-0907", "£1,286.00", "£1,028.80", "No"],
  ["Ashwold Wines", "AW-2210", "£2,940.00", "£2,940.00", "No"],
  ["Ketterby Electrical", "KE-0412", "£186.00", "£150.00", "Yes"],
  ["Fenwold Dairy", "FD-3318", "£412.60", "£412.60", "No"],
  ["Thornmoss Florists", "TF-0118", "£645.00", "£600.00", "No"],
  ["Greyfell Laundry", "GL-5521", "£398.40", "£318.40", "No"],
  ["Penmarrow Print", "PP-7730", "£220.00", "£220.00", "No"],
];

export const INVOICES: AttachedDocument = {
  title: "Supplier invoices, February",
  kind: "Spreadsheet, 8 rows",
  table: { columns: ["Supplier", "Invoice", "Amount", "Order value", "Already queried"], rows: INVOICE_ROWS },
  sections: [
    {
      heading: "Supplier invoices, February",
      paragraphs: INVOICE_ROWS.map(([s, inv, amt, ord, q]) => ({ text: `${s}, invoice ${inv}: ${amt} against an order value of ${ord}. Already queried: ${q}.` })),
    },
  ],
};

/* The saved request's answer: vague, so it gets cut down by hand. */
export const INVOICES_FLAT =
  "Here are some observations on this month's supplier invoices.\n\nMost invoices match their orders. A few show differences between the amount invoiced and the order value, one supplier appears more than once, and one invoice is marked as already queried. You may wish to review these with the suppliers concerned. Let me know if you would like more detail on any of them.";

/* The fixed request's answer: the three that need a query, the two left
 * out and why. Every amount is in the sheet. */
export const INVOICES_SHAPED =
  "Three invoices to query, for the general manager:\n\n- **Corlinden Linen, CL-0907, £1,286.00**: £257.20 over the order value of £1,028.80.\n- **Fenwold Dairy, FD-3318, £412.60**: the same invoice is on the sheet twice.\n- **Greyfell Laundry, GL-5521, £398.40**: £80.00 over the order value of £318.40.\n\nLeft out, as you asked: Ketterby Electrical (already queried) and Thornmoss Florists (£45.00 over, under £50).";

export const SAVED_REQUEST = "Go through this month's supplier invoices and tell me anything odd.";

export const FLUENT_MODULE_102: ModuleManifest = {
  n: 102,
  slug: "ask-look-fix",
  title: "Ask, look, fix",
  minutes: 20,
  course: "ai-fluent",
  keyCards: [5],
  promise: "Ask for what you need, look at the answer against your request, and fix the request, not the output.",
  shuffleOptions: true,
  passMark: 4,
  sim: { company: "Larkhollow Hotel", recents: ["Function sheet for Saturday", "Agency briefing", "February invoices", "Reply to the coach company"] },
  practiseLine: "2 requests to fix and 1 answer to look at",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 20 minutes",
      heading: "A vague request gets an average answer.",
      lead: "Most disappointing answers start with a thin request. This module shows the five things a good request says, how to look at what comes back, and what to do when it misses: fix the request, so the answer is right this time and the next.",
      note: "By the end you will have fixed two requests in {{tool}}, one of them a request someone has used for months.",
      cta: "Show me the five",
    },
    {
      kind: "cards",
      eyebrow: "Learn · five things a good request says",
      heading: "Five things a good request says.",
      lead: "Not a formula to recite. A check for the moment before you press send.",
      cards: [
        { title: "Who it is for", tag: "Care home", body: "\"For families visiting this weekend\" gets a different notice from \"for the night staff\". Say who will read it and what they need to do. Leave it out and you get something written for nobody in particular." },
        { title: "What you want done", tag: "Garage", body: "One clear job: \"write the text to the customer whose car needs a new clutch\", not \"help with this customer\". If you need three things, ask for them one at a time." },
        { title: "The shape", tag: "Warehouse", body: "A list, five bullet points, a text message, a sign for the door. Name it. Leave it out and you get paragraphs, and you turn them into the thing you needed yourself." },
        { title: "The limits", tag: "School office", body: "How long, what tone, what to leave out. \"Under 80 words, friendly, no dates until the head confirms them.\" Limits stop the answer wandering into things that are not yours to say." },
        { title: "The material", tag: "Accounts", body: "Give it the file, the email or the figures it should use, and say \"from this\". Without material it fills the gaps with something likely, and likely is not the same as right." },
      ],
      note: "You rarely need all five. A quick reword needs one or two. Anything someone will act on needs most of them.",
    },
    {
      kind: "beforeAfter",
      eyebrow: "Learn · the same job, two requests",
      heading: "Same tool, same details, two requests.",
      lead: "Before: the request most people type. After: the same request with the five things in it. Read the two answers.",
      sim: { tool: "copilot", tier: "enterprise" },
      before: {
        prompt: "Write an email about check-in for the wedding",
        reply: "Subject: Check-in information\n\nDear guest,\n\nThank you for choosing to stay with us. Check-in is available from our standard check-in time, and our friendly reception team will be happy to help you on arrival. Parking is available. If you have any questions about your stay, please do not hesitate to get in touch. We look forward to welcoming you.",
        note: "Polite, and no use. No time, no day, nothing about bags or where to park, because the request gave it nothing and named no reader.",
      },
      after: {
        prompt: "For the bride's family, who will forward it to the guests staying over: write a short email saying check-in for the wedding rooms is from 14:00 on Saturday 13 March, bags can be left at reception from 11:00, and parking is in the rear car park. Under 100 words, warm but plain, from these details only. Do not mention prices.",
        reply: "Subject: Checking in on Saturday 13 March\n\nHello,\n\nWe are looking forward to seeing you at Larkhollow for the wedding.\n\nYour room will be ready from 14:00 on Saturday 13 March. If you arrive earlier, leave your bags at reception from 11:00 and we will look after them.\n\nPlease park in the rear car park.\n\nSee you on Saturday.",
        note: "Same tool. The second request named the reader, the job, the shape, the limits and the material. Every detail in the answer came from the request.",
      },
      revealLabel: "Show the second request",
      cta: "Now, how to look",
    },
    {
      kind: "cards",
      eyebrow: "Learn · look",
      heading: "Look at it against your request, not against nothing.",
      lead: "A tidy answer looks right. Hold it up to what you asked for, one thing at a time.",
      cards: [
        { title: "Is it for my reader?", tag: "Reader", tint: "I", body: "Would the person you named understand it and know what to do? Watch for a line that talks to someone else: the customer when you wrote for staff, or the reverse." },
        { title: "Is it the shape I asked for?", tag: "Shape and length", tint: "I", body: "The list, the length, the tone. If you said under 100 words and it is 300, the request was not followed. Say so." },
        { title: "Did it use my material, and only that?", tag: "Material", tint: "warn", body: "Find each fact, figure and time in what you gave it. Anything you cannot find there, it added. Treat it as a guess until you check it." },
        { title: "Did it break a limit?", tag: "Limits", tint: "crit", body: "A price you said to leave out. A date you said was not confirmed. A promise that is not yours to make. These are the lines that cause trouble later." },
      ],
      note: "Looking takes a minute. It is the difference between sending a good answer and sending a confident mistake.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · fix",
      heading: "When it misses, fix the request, not the answer.",
      lead: "Editing the answer by hand gets you there once. Fixing the request gets you there every time.",
      cards: [
        { title: "Editing by hand", tag: "Once", tint: "warn", body: "The answer is fixed, but the request that caused the miss is unchanged. Next week it misses the same way, and so does anyone you shared the request with." },
        { title: "Say what was wrong", tag: "This time", tint: "I", body: "Reply in the same chat: \"Too long, and it is for the night staff, not guests.\" It keeps what it understood and changes what you named." },
        { title: "Put the fix in the request", tag: "Every time", tint: "ok", body: "If you will ask again, add the fix to the request: the reader, the limit, the shape it missed. Keep that version. Next time the first answer is right." },
        { title: "Ask why it missed", tag: "Used it for months?", tint: "I", body: "When a request you trust goes wrong, find the part of it that let the miss happen: a missing limit, two jobs in one, material it never had. That is the line to change." },
      ],
      note: "Asking again with nothing added changes the wording, not the result.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "Turning your notes into the shape you asked for. A first draft for a reader you named. Rewording for a different reader. Finding what your request left out, when you ask it to." },
        { title: "Never trust it with", tint: "crit", body: "Facts, prices or times you did not give it. Deciding who the reader is or what they need. Anything from work on a personal account." },
        { title: "Who signs it off", tint: "I", body: "You, for anything that goes out under your name. The person whose job it is, for anything that commits your company: a price, a promise, a date." },
      ],
      note: "Keep this card. The test is the same every time: would you put your name to it?",
    },
  ],
  tracks: {
    general: {
      practises: [
        {
          kind: "loop",
          task: "Send a thin request as it stands, look at what comes back, then fix the request in the same chat.",
          brief: "Saturday at Larkhollow Hotel, with a wedding in. You run housekeeping. Two agency cleaners start at 10:00 and have never been in the building. The notes for the day are in the file, and {{tool}} has it. They will read whatever you send on their phones at the back door.",
          material: HOUSEKEEPING_NOTES,
          starter: "Write something for the agency staff about Saturday.",
          followUp: true,
          turns: [
            {
              instruction: "Send the request as it stands, the way most people type it, and look at what comes back.",
              rubric: { requires: ["task"], goal: "Anything about Saturday." },
              steps: ["Leave the request in the box as it is.", "Press send.", "Look: could someone new act on this at the back door?"],
              hint: "This send is meant to be thin. Notice what the answer cannot do for two people on their first morning; the next send fixes exactly that.",
              scripted: { shaped: HOUSEKEEPING_FLAT, flat: HOUSEKEEPING_FLAT },
              asSent: "Now look at what it could not tell two cleaners on their first morning.",
            },
            {
              instruction: "Now fix the request. Reply in the same chat: who reads it and where, the shape and the length, and from the notes.",
              rubric: { requires: ["reader", "format", "length", "material"], goal: "A short briefing the two agency cleaners can act on from their phones: the order of rooms, the rooms to stay out of, the linen, who to ask, from the notes." },
              placeholder: "This is for the agency staff: two cleaners on their first morning, reading on their phones. From the notes, give me five short bullet points…",
              steps: ["Reply in the same chat; do not start again.", "Say who reads it, and where.", "Ask for a shape and a length.", "Point it at the notes."],
              shape: "This is for [who], reading it [where]. From the [file], give me [number] [shape]: [what they need first].",
              hint: "Most people fix the length and stop. Two people who have never been in the building need the order of rooms and the two rooms to stay out of.",
              scripted: { shaped: HOUSEKEEPING_SHAPED, flat: HOUSEKEEPING_FLAT },
            },
          ],
        },
        FUNCTION_SHEET,
        {
          kind: "loop",
          task: "Fix a request someone has used for months, so its first answer needs no fixing by hand.",
          brief: "You do the books at Larkhollow Hotel. Every month you send the same saved request with the invoice sheet. Then you fix the answer by hand: you cut anything already queried, cut differences under £50, and turn the rest into a list for the general manager with the supplier, invoice, amount and the problem. Fix the request so the first answer needs none of that.",
          material: INVOICES,
          starter: SAVED_REQUEST,
          followUp: false,
          turns: [
            {
              instruction: "Rewrite the saved request so the answer comes back ready for the general manager. Put in it everything you have been doing by hand.",
              rubric: { requires: ["reader", "task", "format", "constraints", "material"], goal: "A list for the general manager of February's invoices that need a query, with supplier, invoice, amount and the problem; leaving out any already queried and any difference under £50; from the sheet." },
              placeholder: "For the general manager: from the attached invoice sheet, list each invoice that needs a query, as a list, one line each, with supplier, invoice, amount and the problem. Leave out any already queried and any difference under £50.",
              steps: ["Name the reader: the general manager.", "Say what needs a query: over the order value, or the same invoice twice.", "Ask for a list, and what each line holds.", "Write the two things you always cut as limits."],
              shape: "For [who]: from the attached [file], list each invoice that [what needs a query], as a list, one line each, with [what each line holds]. Leave out [what you always cut by hand].",
              hint: "The cuts you make by hand every month are limits the request never stated. Put them in, and the answer stops needing you.",
              scripted: { shaped: INVOICES_SHAPED, flat: INVOICES_FLAT },
            },
          ],
          playbook: { workflow: "Monthly invoice check", whenToUse: "The first working day of the month, with the invoice sheet attached.", check: "Find each line in the sheet before it goes to the general manager." },
        },
      ],
      prove: [
        { kind: "choose", scenario: "A colleague asks for \"something about the fire drill\" and gets a long general notice nobody can use.", stem: "What did the request leave out?", options: ["Who it is for, and the shape it should take.", "A polite word or two, such as please.", "A request to check its spelling and grammar."], answer: 0, why: "With no reader and no shape, it wrote for nobody in particular. Politeness and spelling were never the problem." },
        { kind: "choose", scenario: "You have used the same monthly request for a year. Every month you cut the answer down by hand.", stem: "What is the best move?", options: ["Keep cutting by hand: it only takes a while.", "Add what you cut to the request as limits.", "Send it twice and keep the shorter answer."], answer: 1, why: "What you cut every month is a limit the request never stated. Put it in, and the first answer needs no fixing." },
        { kind: "choose", scenario: "The answer to your customer letter mentions a 10% discount. You never gave it a discount.", stem: "What is that line?", options: ["A useful idea to keep in the letter.", "Something it added: take it out.", "Proof that it read your price list."], answer: 1, why: "Anything you cannot find in what you gave it, it added. A discount is a promise that is not the tool's to make." },
        { kind: "choose", stem: "Which of these is a limit?", options: ["Under 100 words, and no prices.", "For the night staff on ward 4.", "From the rota I have attached."], answer: 0, why: "A limit says how long, what tone, or what to leave out. The others are the reader and the material." },
        { kind: "choose", scenario: "The answer is written for guests. You asked for a note for the night staff, and you will not need it again.", stem: "What is the quickest good fix?", options: ["Rewrite the whole note for the night staff by hand.", "Reply: this is for the night staff, not guests.", "Start a new chat with the same request."], answer: 1, why: "For a one-off, say what was wrong in the same chat. It keeps what it understood and changes what you named." },
      ],
    },
  },
};
