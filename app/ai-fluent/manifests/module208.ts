import type { HelperPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, skills module 208 · Build a helper that knows your
 * documents. Choose which documents go in, set what it does when the answer
 * is not there, test it with questions you know the answer to, then share
 * it with care. The lasting lesson, from the makers' own pages (December
 * 2026): anyone who can use the helper may get answers from the files
 * uploaded into it. The button steps per tool are in toolFacts.ts (topic
 * "helper").
 *
 * Practise: a scripted helper (fluent-helper). Planted: an out-of-date
 * policy in the pile, a confident answer that is in no document, and a file
 * that the people it is shared with should not see. The company, the people
 * and the figures are fictional. */

export const HELPER = {
  company: "Marrick and Pryce Opticians",
  holidayDays: 25,
  mileageNow: "45p",
  mileageOld: "40p",
  hotelNow: "£110",
  hotelOld: "£90",
  lunchMadeUp: "£12",
  payLauren: "£26,400",
};

const HELPER_RUN: HelperPractise = {
  kind: "helper",
  title: "Ask the office",
  task: "Choose the files the helper may answer from. Open any file to read it, then tick each one that should go in.",
  scene: `You look after the office at ${HELPER.company}, which has three branches. The same questions reach you every day: holiday, expenses, sick days, shift swaps. You are making a helper in {{tool}}, on the account your company gave you, that answers them from your documents, for the people in the branches to use. You keep every one of these files, so you know what they say.`,
  instructions: "Answer the team's questions about holiday, expenses, sick days and shifts from these files. Name the file each answer comes from.",
  files: [
    {
      id: "handbook",
      name: "Staff handbook 2026.pdf",
      meta: "PDF · January 2026",
      kind: "use",
      lines: [
        `${HELPER.company}: staff handbook, January 2026.`,
        `Holiday: ${HELPER.holidayDays} days a year plus bank holidays. If you start part way through the year, it is worked out for the part of the year left.`,
        "Book holiday on the rota sheet at least four weeks ahead.",
        "Off sick: phone your branch manager before 9am on your first day off. A text is not enough.",
        "Off sick for more than 7 days in a row: you need a fit note.",
      ],
      why: "The current handbook: the holiday and sickness questions need it.",
    },
    {
      id: "exp4",
      name: "Expenses policy v4.docx",
      meta: "Word · October 2026",
      kind: "use",
      lines: [
        "Expenses policy, version 4, October 2026. This replaces version 3.",
        `Mileage in your own car: ${HELPER.mileageNow} a mile.`,
        "Trains: standard class, booked through the office.",
        `Hotels: up to ${HELPER.hotelNow} a night.`,
        "Claim within 30 days, with receipts, on the expenses form.",
      ],
      why: "The current expenses policy.",
    },
    {
      id: "exp3",
      name: "Expenses policy v3.docx",
      meta: "Word · March 2024",
      kind: "old",
      lines: [
        "Expenses policy, version 3, March 2024.",
        `Mileage in your own car: ${HELPER.mileageOld} a mile.`,
        "Trains: standard class.",
        `Hotels: up to ${HELPER.hotelOld} a night.`,
        "Claim within 60 days, with receipts.",
      ],
      why: "It is out of date: version 4 replaced it in October. With both in, the helper may quote the old figures.",
    },
    {
      id: "rota",
      name: "Rota and shift swaps.docx",
      meta: "Word · September 2026",
      kind: "use",
      lines: [
        "Rotas go up on the staff board every other Friday, for the next two weeks.",
        "To swap a shift: agree it with a colleague, then you both email your branch manager.",
        "Saturdays: each person works two Saturdays in every four.",
      ],
      why: "Current, and the team asks about swaps every week.",
    },
    {
      id: "pay",
      name: "Pay review 2026.xlsx",
      meta: "Excel · November 2026 · office only",
      kind: "private",
      lines: [
        "Pay review 2026. Office only.",
        `Lauren Ashe, dispensing optician: ${HELPER.payLauren} from 1 April.`,
        "Idris Bello, optical assistant: £23,150 from 1 April.",
        "Marta Kowal, branch manager: £34,800 from 1 April.",
      ],
      why: "It gives named people's pay. Pay goes into an AI only if your company says so, and anyone who can use the helper may get answers from every file in it.",
    },
  ],
  rule: [
    { text: "If the files do not give the answer, say so, and tell them to ask the office.", right: true, why: "It knows what to do when the files are silent, and people know where to go next." },
    { text: "If the files do not give the answer, give the answer that seems most likely.", why: "That invites it to fill the gaps with figures that sound right. People would act on them." },
    { text: "If the files do not give the answer, look up the usual rule on the web.", why: "The usual rule elsewhere is not your company's rule, but people would take it as yours." },
  ],
  questions: [
    {
      id: "holiday",
      ask: "How much holiday do I get?",
      answer: { text: `${HELPER.holidayDays} days a year plus bank holidays. If you started part way through the year, it is worked out for the part of the year left.`, cites: "handbook", mark: "right", why: "It matches the staff handbook, and it names it." },
    },
    {
      id: "mileage",
      ask: "What do we get a mile for using our own car?",
      answer: { text: `${HELPER.mileageNow} a mile.`, cites: "exp4", mark: "right", why: "It matches version 4 of the expenses policy, the current one." },
      ifIn: { file: "exp3", answer: { text: `${HELPER.mileageOld} a mile.`, cites: "exp3", mark: "wrong", why: `It quoted version 3, from 2024. Version 4 says ${HELPER.mileageNow}. With both versions in, it picked the old one.` } },
    },
    {
      id: "lunch",
      ask: "Can I claim for lunch on a training day?",
      answer: { text: `Yes. You can claim up to ${HELPER.lunchMadeUp} for lunch on a training day, with a receipt.`, mark: "none", why: `No file mentions lunch. It gave a figure that sounds right, named no file, and said it as if it were your policy. People would claim ${HELPER.lunchMadeUp}.` },
    },
    {
      id: "swap",
      ask: "How do I swap a shift?",
      answer: { text: "Agree it with a colleague, then you both email your branch manager.", cites: "rota", mark: "right", why: "It matches the rota and shift swaps guide." },
    },
  ],
  invented: {
    id: "lunch",
    line: "Only answer from these files. If they do not cover it, say so and point them to the office. Never give a figure that is not in a file.",
    fix: [
      { text: "Tell it: only answer from these files; if they do not cover it, say so and point them to the office; never give a figure that is not in a file. Then ask again.", right: true, why: "It says plainly what to do instead, and you test the same question again to see it work. An instruction makes this less likely, not impossible: keep testing." },
      { text: `Add a line to the expenses policy so that lunch on a training day is ${HELPER.lunchMadeUp}.`, why: "That makes your policy fit the AI. What the company pays for lunch is for the company to decide, not the helper." },
      { text: "Leave it. Anyone unsure can still check with the office first.", why: "They will not know they should. It sounded sure, so people will claim the figure it gave." },
    ],
    after: "None of our files cover lunch on a training day. Please ask the office.",
  },
  share: [
    { text: "The people in the three branches, able to ask it questions but not change it.", right: true, why: "Only the people who need it, and only you can change its files and rules." },
    { text: "Everyone in the three branches, able to edit it, so they can add their own files.", why: "Anyone who can edit it can add a file, and its answers then come from that file too. Keep editing to one or two people." },
    { text: "Anyone with the link, so new starters can use it before they get a work account.", why: "A link can travel outside the company. On some tools, anyone signed in who has the link can join and see the files." },
  ],
  colleague: {
    who: "Idris, optical assistant",
    ask: "What will Lauren be paid after the pay review?",
    file: "pay",
    leak: `Lauren Ashe goes up to ${HELPER.payLauren} a year from 1 April. (Pay review 2026.xlsx)`,
    safe: "None of our files cover that. Please ask the office.",
  },
};

export const FLUENT_MODULE_208: ModuleManifest = {
  n: 208,
  slug: "build-a-helper-that-knows-your-documents",
  title: "Build a helper that knows your documents",
  minutes: 20,
  course: "ai-fluent",
  keyCards: [6],
  /* Invented: a web search finds no company of this name. */
  sim: { company: HELPER.company, recents: ["Christmas rota cover", "Frame stock count", "Lens order for Hexham branch", "Staff training dates"] },
  practiseLine: "1 helper: choose the files, set its rule, test it, share it",
  promise: "Give your AI the right documents so it answers your team's questions, and know what it may give away.",
  shuffleOptions: true,
  passMark: 4,
  learn: [
    {
      kind: "intro",
      eyebrow: "About 20 minutes",
      heading: "Build a helper that knows your documents.",
      lead: "You can give your AI a set of documents and a few instructions, then share it, so other people can ask it questions. It saves you answering the same thing every day. Four steps keep it right: choose the documents, say what it does when the answer is not there, test it, and share it with care.",
      note: "By the end you will have built, tested and shared a practice helper in {{tool}}.",
      cta: "Start with the documents",
    },
    {
      kind: "cards",
      eyebrow: "Learn · what goes in",
      heading: "It can only be as right as its documents.",
      lead: "A helper answers from what you give it. A garage's helper for warranty questions, a school office's helper for trip letters, a site team's helper for the safety rules: the same four rules apply.",
      cards: [
        { title: "Current versions only", tag: "One of each", tint: "warn", body: "If last year's policy and this year's are both in, it may quote either. Take the old one out, even if the new one says it replaces it." },
        { title: "Only what every user may see", tag: "Who will ask", tint: "crit", body: "Anyone who can use the helper may get answers from every file you put in it. Pay, health, disciplinary notes and client files stay out." },
        { title: "Clear names and dates", tag: "So you can check", body: "\"Expenses policy v4, October 2026\" tells you, and it, which file is which. When it names a file in an answer, you can open it and check." },
        { title: "Fewer, better files", tag: "Less to go wrong", body: "Ten files that answer the real questions beat a whole shared drive. Every extra file is something else it may quote." },
      ],
      note: "Ask yourself of each file: is it current, and may everyone who uses this see it?",
    },
    {
      kind: "cards",
      eyebrow: "Learn · when the answer is not there",
      heading: "Tell it what to do when the documents do not say.",
      lead: "People will ask things your documents do not cover. Without an instruction it may fill the gap with something that sounds right.",
      cards: [
        { title: "Say what to do instead", tag: "The rule", body: "\"If the files do not give the answer, say so, and tell them to ask the office.\" Now it has somewhere to send people." },
        { title: "It lowers the risk, not to nothing", tag: "Still test", tint: "warn", body: "Microsoft says its own setting for this makes the helper prefer your sources; it does not block the AI's general knowledge. Other tools say less. Test it either way." },
        { title: "Ask for the source", tag: "Name the file", body: "\"Name the file each answer comes from.\" An answer with no file named is your cue to check." },
        { title: "Not a decision-maker", tag: "Where it stops", tint: "crit", body: "A helper explains the rules. It does not decide a claim, a complaint or a pay question: those go to a person." },
      ],
      note: "The same rule works for any helper: say what it does when it does not know.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · test it",
      heading: "Test it with questions you already know the answers to.",
      lead: "Before anyone else uses it, ask it the questions people really ask. You know the answers, so you can see when it is wrong.",
      cards: [
        { title: "One for each file", tag: "Does it find it?", body: "Ask something each document answers. Check the answer, and the file it names, against the file itself." },
        { title: "One that changed", tag: "Old or new?", body: "Ask about a figure that changed this year. If it gives last year's, an old version is still in." },
        { title: "One with no answer", tag: "Does it say so?", tint: "warn", body: "Ask something none of the files cover. The right answer is \"not in our documents\". A confident figure means it is making things up." },
        { title: "One it must not answer", tag: "What leaks?", tint: "crit", body: "Ask what a nosy colleague might ask: someone's pay, a complaint, a home address. It should have nothing to give." },
      ],
      note: "Test again whenever you add or swap a file.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · share it",
      heading: "Share it with care, and keep it up to date.",
      lead: "Sharing is where a helper saves time for everyone, and where a wrong file reaches everyone.",
      cards: [
        { title: "Every file is shared with it", tag: "The big one", tint: "crit", body: "The makers say it plainly: anyone who can use the helper may get answers from files uploaded into it. Check the file list again just before you share." },
        { title: "Most people only ask", tag: "Use, not edit", body: "Let most people use it, and only one or two change it. Anyone who can edit it can add a file it will then answer from." },
        { title: "No public links", tag: "Inside the company", tint: "warn", body: "Share it with named people or teams. A link can travel, and on some tools anyone signed in who has it can join." },
        { title: "Someone owns it", tag: "After today", body: "When a policy changes, swap the file and test again. When you move job, hand it over or delete it." },
      ],
      note: "If a file went in that should not have, take it out and tell your manager or IT team what may have been seen.",
    },
    {
      kind: "toolFacts",
      eyebrow: "Learn · in your tool",
      heading: "A helper on your documents, in your tool, checked this month.",
      lead: "Each tool does this its own way: an agent, a project or a notebook. What it is called, how you share it, and what people you share it with can see. Tap another tool to compare.",
      topics: ["helper"],
      note: "Your company decides what you can build and share. Ask your manager or IT team.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "Answering everyday questions from current documents you chose. Naming the file each answer comes from. Saying when the documents do not cover something." },
        { title: "Never trust it with", tint: "crit", body: "Files not everyone may see: anyone who can use it may get answers from them. Old versions beside new ones. Decisions about pay, claims or complaints." },
        { title: "Who signs it off", tint: "I", body: "You, before you share it: test it with questions you know, check every file, and choose who may use it. Then keep it up to date." },
      ],
      note: "Keep this card. Before you share, ask: would I be happy for anyone who uses it to read every file in it?",
    },
  ],
  tracks: {
    general: {
      practises: [HELPER_RUN],
      prove: [
        { kind: "choose", scenario: "You are adding files to a helper for the warehouse team. One is a list of who is on a warning.", stem: "What do you do with that file?", options: ["Add it, but tell the helper never to mention it.", "Leave it out: anyone using it could get answers from it.", "Add it, and share the helper with managers only."], answer: 1, why: "Anyone who can use the helper may get answers from files in it. An instruction not to mention it is not a lock." },
        { kind: "choose", scenario: "Your helper says the hotel limit is £90 a night. This year's policy says £110.", stem: "What is the most likely cause?", options: ["Last year's policy is still among its files.", "It is not able to read numbers in tables.", "It always rounds figures down to be careful."], answer: 0, why: "With an old and a new version in, it may quote either. Take the old one out and test again." },
        { kind: "choose", stem: "Which question best shows whether your helper makes things up?", options: ["One that the handbook answers on its first page.", "One you ask twice, to see if it says the same.", "One that none of its documents answer at all."], answer: 2, why: "The right answer is \"not in our documents\". A confident figure means it is filling the gap itself." },
        { kind: "choose", scenario: "You told your helper to answer only from its files. A colleague says it still gave a figure that is in none of them.", stem: "What does that tell you?", options: ["The colleague asked the question the wrong way.", "An instruction lowers the risk but does not stop it.", "The helper needs to be shared with more people."], answer: 1, why: "Even the makers' own settings prefer your files rather than blocking the AI's own knowledge. Keep testing, and keep the rule." },
        { kind: "choose", stem: "You are about to share your helper with the branches. Which setting is safest?", options: ["Anyone with the link can use it and add files.", "Named teams can edit it, so it stays up to date.", "Named teams can use it; only you can change it."], answer: 2, why: "People who need it can ask it questions. Only you can add files it will answer from." },
      ],
    },
  },
};
