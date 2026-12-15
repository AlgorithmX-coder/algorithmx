import type { AttachedDocument, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, core module 101 · What your AI can do now. The change
 * of the year: from answering to doing. Six things it can do, quick answer
 * or deeper thinking, which version the learner is in (the data rule), and
 * the per-tool block (toolFacts.ts). Practise: twelve requests from many
 * kinds of work sorted into four bins, then one of them run in the
 * learner's tool and its reply checked against the file.
 *
 * Planted mistakes: two lookalike requests in the sort (a "quick" question
 * whose answer is in a contract, a "job" that is a sacking decision) and
 * one wrong count in the reply. One block for every desk: the examples
 * come from many jobs, not one office. Practice files are fictional. */

/* The site manager's file: the order and the delivery note, typed up. */
const DELIVERY_CHECK: AttachedDocument = {
  title: "Plot 7 delivery check",
  kind: "Word document",
  sections: [
    {
      heading: "Purchase order PO-2291, Plot 7",
      paragraphs: [
        { text: "Plasterboard 12.5 mm, 2400 x 1200: 120 sheets" },
        { text: "Jointing compound, 25 kg: 10 bags" },
        { text: "Drywall screws, 38 mm: 20 boxes" },
        { text: "Insulation roll, 100 mm: 40 rolls" },
        { text: "Corner bead, 3 m: 50 lengths" },
        { text: "Timber, 47 x 100, 4.8 m: 60 lengths" },
      ],
    },
    {
      heading: "Delivery note DN-4471, 10 December",
      paragraphs: [
        { text: "Plasterboard 12.5 mm, 2400 x 1200: 100 sheets" },
        { text: "Jointing compound, 25 kg: 6 bags" },
        { text: "Drywall screws, 38 mm: 20 boxes" },
        { text: "Insulation roll, 100 mm: 34 rolls" },
        { text: "Corner bead, 3 m: 50 lengths" },
        { text: "Timber, 47 x 100, 4.8 m: 60 lengths" },
        { text: "Driver's note: balance of plasterboard to follow Friday." },
      ],
    },
  ],
};

/* The reply to the run, as lines: the planted mistake is line 4 (the note
 * says 34 rolls, so 6 are short, not 4). */
const SHORTAGE_LINES = [
  "Three lines on delivery note DN-4471 are short against order PO-2291.",
  "Plasterboard 12.5 mm: 120 ordered, 100 delivered, 20 short. The driver noted the balance follows on Friday.",
  "Jointing compound 25 kg: 10 ordered, 6 delivered, 4 short.",
  "Insulation roll 100 mm: 40 ordered, 36 delivered, 4 short.",
  "Screws, corner bead and timber arrived in full.",
];

export const FLUENT_MODULE_101: ModuleManifest = {
  n: 101,
  slug: "what-your-ai-can-do-now",
  title: "What your AI can do now",
  minutes: 20,
  course: "ai-fluent",
  keyCards: [5],
  promise: "Know what your AI can do this week, which version you are in, and which jobs to give it, keep, or check.",
  shuffleOptions: true,
  passMark: 4,
  sim: { company: "Tarnbrook Building Services", recents: ["Plot 7 delivery check", "Rota for next week", "Reply about the late parcel", "Gas check letters"] },
  practiseLine: "12 requests to sort, 1 to send, then 1 mistake to find",
  learn: [
    {
      kind: "intro",
      eyebrow: "Core 1 of 5 · about 20 minutes",
      heading: "It used to answer. Now it does the work.",
      lead: "Not long ago you typed a question and read the reply. Now your AI can read the files you give it, make the finished document, work inside your email and spreadsheets, and carry out a job with several steps. This module shows what yours can do this week, which version you are in, and what stays with you.",
      note: "By the end you will have sorted twelve real requests and run one of them in {{tool}}.",
      cta: "Show me the six",
    },
    {
      kind: "cards",
      eyebrow: "Learn · six things it can do now",
      heading: "Six things it can do now, with a job for each.",
      lead: "You can use each one this week. Each one still needs you to check what comes back.",
      cards: [
        { title: "Reads what you give it", tag: "Site", body: "Photograph the delivery note in the site cabin and ask which lines are short against the order. It reads photos, scans, PDFs and spreadsheets. Check each count against the paper before you chase the supplier." },
        { title: "Looks things up", tag: "Kitchen", body: "Ask what changed in the latest guidance on allergen labelling, with links. It searches the web and lists its sources. Open two of them before you change a menu card." },
        { title: "Makes a finished file", tag: "Shop", body: "Ask for next week's staff rota as an Excel file, with each person's hours added up. You get a file to open and check, not text to copy and tidy. Some tools do this only on paid plans." },
        { title: "Works inside your apps", tag: "Office", body: "In Outlook it can sum up a long thread and draft the reply in the same window. In Excel it can write the formula you could not remember. Which apps depends on your version." },
        { title: "Remembers how you like things", tag: "Workshop", body: "Tell it once: job cards start with the registration, then the fault, then the time taken. It uses that every time. Look at what it remembers now and then, and delete what is out of date." },
        { title: "Carries out a job with several steps", tag: "Lettings", body: "\"Collect this week's repair requests from my inbox, group them by property and draft a job sheet for each contractor.\" It makes a plan, works through it and asks before it sends anything." },
      ],
      note: "One thing has not changed: it can be wrong and sound sure. Each of these ends with you checking.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · quick answer or deeper thinking",
      heading: "Quick answer or deeper thinking: choose per job.",
      lead: "Most tools now let you choose how hard it thinks. Deeper is slower and uses more of your allowance, so save it for work that has to hold up.",
      cards: [
        { title: "Quick", tag: "Seconds", tint: "ok", body: "Rewording a notice, a polite reply to a customer, a first list of ideas. Quick is fine when you can see at a glance whether it is right." },
        { title: "Deeper", tag: "A minute or more", tint: "I", body: "Comparing two contractor quotes line by line, checking a long document against a policy, working through figures. It reads more carefully. Use it when a wrong answer would cost you." },
        { title: "Not sure?", tag: "Leave it on automatic", tint: "warn", body: "Some tools pick for you. That is a fine default. Go deeper by hand when someone will act on the answer: an order, a price, a reply to a complaint." },
      ],
      note: "The setting has a different name in each tool: effort, thinking, or a choice of model. We teach the habit, not the name, because the names change.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · which version you are in",
      heading: "Which version are you in? It decides what can go in.",
      lead: "The same tool comes as a personal account and as one your company gives you. The rule follows the account, not the tool.",
      cards: [
        { title: "A personal account, free or paid", tag: "Nothing from work", tint: "crit", body: "Nothing from work goes in, ever: not the rota, not a customer's email, not the delivery note. Paying for it yourself does not change this." },
        { title: "The account your company gave you", tag: "Work data can go in", tint: "ok", body: "Work data can go in. That is what the licence is for: the delivery note, the job sheets, the thread you need summed up." },
        { title: "Even there", tag: "Only if your company says so", tint: "warn", body: "Client secrets, health records, pay and bank details go in only if your company says so. Passwords never." },
        { title: "Not sure which one?", tag: "Look for the name", tint: "I", body: "Look for your company's name or a work label on the account. Still not sure: treat it as personal. A client's workspace belongs to the client, not to you." },
      ],
      note: "We never ask about your company's tools or rules. If you cannot tell which account is yours, ask {{firm.contact}}.",
    },
    {
      kind: "toolFacts",
      eyebrow: "Learn · what yours can do",
      heading: "What yours can do now, checked this month.",
      lead: "Your tool first. Which version you are in, then the six things, each with a one-line answer for your tool. Tap another tool to compare.",
      topics: ["version", "can"],
      note: "Tap a row to see the detail, the kind of plan that has it, and where we checked.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "First drafts. Summaries of what you gave it. Turning notes, photos and lists into a tidy file. Finding where to look. Repeating a job you have already checked once." },
        { title: "Never trust it with", tint: "crit", body: "An allergy, a dose or a safety answer. A sign-off. A decision about someone's job or pay. Anything from work on a personal account." },
        { title: "Who signs it off", tint: "I", body: "You, for anything that leaves your hands. A safety, money or people decision: the person whose job that is, never the AI." },
      ],
      note: "Keep this card. The test is the same every time: would you put your name to it?",
    },
  ],
  tracks: {
    general: {
      practises: [
        {
          kind: "bins",
          task: "Twelve real requests from different jobs. Sort each one: what kind of job is it for your AI?",
          bins: [
            { id: "quick", label: "Quick ask", hint: "A sentence or two from you is enough" },
            { id: "files", label: "Give it files", hint: "It needs your document, photo or sheet" },
            { id: "job", label: "Hand over the job", hint: "Several steps, across files or apps" },
            { id: "not", label: "Not a job for AI", hint: "A person must decide or sign" },
          ],
          requests: [
            { id: "parcel", who: "Shop assistant", bin: "quick", text: "Turn these three points into a polite text to a customer whose parcel is two days late: sorry, new date Thursday, call us if that does not suit.", why: "Everything it needs is in your message. Read it once, then send it yourself." },
            { id: "delivery", who: "Site manager", bin: "files", text: "Compare order PO-2291 with this morning's delivery note and list what is short.", why: "It can only answer from the two documents. Give it both, then check the counts against the paper." },
            { id: "sesame", who: "Café manager", bin: "not", text: "A customer asks if the flapjack is safe for someone with a sesame allergy. Is it?", why: "An allergy answer comes from the label and your allergen records, checked by a person. A wrong guess can put someone in hospital." },
            { id: "repairs", who: "Lettings coordinator", bin: "job", text: "Every Monday, collect the repair requests from the shared inbox, group them by property and draft a job sheet for each contractor.", why: "Several steps across email and files, every week. Hand it over with a clear brief, and read its plan before you say yes." },
            { id: "cleaners", who: "Office manager", bin: "files", trap: true, text: "What did we agree with the cleaning company about bank holidays?", why: "The answer is in your contract and emails, not in the AI. Without them it guesses, and the guess sounds sure. Give it the contract and ask for the clause." },
            { id: "handgel", who: "Ward sister", bin: "quick", text: "Write a short, friendly sign for the ward door asking visitors to use the hand gel.", why: "Nothing to look up and no patient details. A quick ask; read it before it goes on the door." },
            { id: "warnings", who: "Warehouse supervisor", bin: "not", trap: true, text: "Read the two disciplinary files and decide which picker we let go.", why: "Who loses their job is a decision for people, with HR. The AI can help lay out the facts on your company account; it never makes the call." },
            { id: "whiteboard", who: "Workshop supervisor", bin: "files", text: "Here is a photo of this morning's whiteboard: type it up as a job list with who is on each car.", why: "It needs the photo. Check every registration and name against the board: handwriting is where it slips." },
            { id: "gas", who: "Facilities coordinator", bin: "job", text: "Book the January gas safety checks for our 14 flats using the engineer's free dates, and draft a letter to each tenant for me to check.", why: "Dates, a booking list and fourteen letters: several steps. Hand it over, and check the letters before any go out." },
            { id: "scaffold", who: "Site supervisor", bin: "not", text: "Sign off the scaffold inspection so the team can start at seven.", why: "A sign-off means a competent person looked. The AI can help you write up what you saw; it cannot be the one who checked." },
            { id: "fuseboard", who: "Electrician", bin: "quick", text: "Give me three plain ways to tell a customer their fuse board needs replacing, without scaring them.", why: "Wording help from one sentence. You know at once whether the words are right." },
            { id: "training", who: "Care home administrator", bin: "job", text: "Gather this month's training records from the shared folder, list who is overdue, and draft a reminder to each line manager.", why: "Gather, list, draft: a job with several steps. On the account your company gave you, the records can go in." },
          ],
        },
        {
          kind: "loop",
          task: "Run one: the site manager's request. The order and the delivery note are in the file. Ask {{tool}} for what is short, in a form the buying team can act on today.",
          brief: "Plot 7, Thursday morning. The plasterboard gang starts tomorrow. The purchase order and this morning's delivery note are typed up in one file, and {{tool}} has it. The buying team needs to know what to chase today.",
          material: DELIVERY_CHECK,
          followUp: false,
          turns: [
            {
              instruction: "One send: who it is for, what to list, the shape, from the file.",
              rubric: { requires: ["reader", "task", "format", "material"], goal: "Each line that is short on the delivery note against the order, with ordered, delivered and short, for the buying team, from the file." },
              placeholder: "For the buying team: list, as a table, each line on the delivery note that is short against the order, with ordered, delivered and short, from the file…",
              steps: ["Say it is for the buying team.", "Ask for each short line: ordered, delivered, short.", "Point it at the file, and ask for the driver's note."],
              shape: "For [who]: list, as a [format], each line on [document] that is short against [document], with [what each line needs], from the file. Include [anything else on the note].",
              hint: "Say who it is for. \"The buying team\" turns a summary into a list someone can chase.",
              scripted: {
                shaped: SHORTAGE_LINES.join("\n\n"),
                flat: "This file holds purchase order PO-2291 and delivery note DN-4471 for Plot 7. Most items were delivered. A few quantities differ between the two documents, and the driver left a note about the plasterboard. Let me know if you would like more detail on any line.",
              },
            },
          ],
        },
        {
          kind: "spot",
          task: "Here is the reply to that request. One line does not match the delivery note. Check it against the file, then click that line.",
          prompt: "For the buying team: list, as a table, each line on the delivery note that is short against the order, with ordered, delivered and short, from the file.",
          sentences: SHORTAGE_LINES,
          errorIndex: 3,
          why: "The delivery note says 34 rolls of insulation, not 36, so 6 are short, not 4. A wrong count reads exactly like a right one: only the paper catches it.",
          material: DELIVERY_CHECK,
        },
      ],
      prove: [
        { kind: "choose", scenario: "A colleague pays for a personal ChatGPT Plus account and wants to paste in next week's rota, with phone numbers.", stem: "What is the rule?", options: ["Fine: a paid plan keeps the data private.", "Not on a personal account, paid or free.", "Fine once the phone numbers are taken out."], answer: 1, why: "A personal account, free or paid, takes nothing from work. Paying for it yourself does not change that." },
        { kind: "choose", stem: "You cannot tell which account the tool is signed in to. What do you do?", options: ["Look for your company's name; if unsure, treat it as personal.", "Treat it as a work account, because you are at work today.", "Ask the tool itself which account you are signed in to."], answer: 0, why: "Your company's name or a work label tells you. No label you can find: treat it as personal." },
        { kind: "choose", scenario: "A customer asks whether the flapjack is safe for someone with a sesame allergy.", stem: "Where does the answer come from?", options: ["The tool, once you upload the recipe.", "The label and allergen records, by a person.", "The tool, then a colleague double-checks it."], answer: 1, why: "An allergy answer is never a job for AI. It comes from the label and your records, checked by a person." },
        { kind: "choose", stem: "Which request is worth deeper thinking rather than a quick answer?", options: ["Comparing two contractor quotes line by line.", "A friendlier way to word the staff notice.", "Three titles for this month's newsletter."], answer: 0, why: "A comparison someone will act on has to hold up. Wording you can judge at a glance does not need it." },
        { kind: "choose", scenario: "You asked for the order checked against the delivery note. The table that came back looks tidy and complete.", stem: "What do you do before you chase the supplier?", options: ["Ask the tool to confirm its counts are right.", "Check each count against the delivery note.", "Send it on: a tidy table means it read the note."], answer: 1, why: "A wrong count looks exactly like a right one. The delivery note is the check; the tool's own word is not." },
      ],
    },
  },
};
