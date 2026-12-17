import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, module 341 · Care notes that are true. Phone first.
 * A home care worker's visit note, drafted with AI from a voice note
 * dictated after the visit, then checked against the voice note, the MAR
 * chart and the care plan: every medicine taken or declined as the chart
 * shows it, what was seen and said kept as it was, and nothing added. Help
 * and reporting come first, and the story shows them happening.
 *
 * Sources, read 16 December 2026, each kept at its own strength:
 * - CQC, "Regulation 17: Good governance" (law; a duty on the provider,
 *   the registered person). 17(2)(c): "maintain securely an accurate,
 *   complete and contemporaneous record in respect of each service user,
 *   including a record of the care and treatment provided to the service
 *   user and of decisions taken in relation to the care and treatment
 *   provided".
 *   CQC: "the independent regulator of health and adult social care in
 *   England".
 * - NICE guideline NG67, "Managing medicines for adults receiving social
 *   care in the community" (for social care practitioners, including care
 *   workers, and providers). 1.5.2: "Care workers must record the medicines
 *   support given to a person for each individual medicine on every
 *   occasion, in line with Regulation 17 ...", including "recording whether
 *   the person has taken or declined their medicine". 1.7.1 lists the
 *   "person's right to decline" among the 6 rights of administration.
 *
 * Practise: one draft note. It says the tablets were taken when the MAR
 * chart shows them declined twice; it drops the bruise and says "No
 * concerns"; and it turns "she knocked it on the bathroom door" into a fall.
 * The company, the person and everyone else are fictional, and nobody is
 * named: the person is "the person" throughout. */

export const TODAY = "Wednesday 16 December";

export const CQC_REG17 = {
  label: "CQC, Regulation 17: good governance, read 16 December 2026",
  href: "https://www.cqc.org.uk/guidance-regulation/providers/regulations-service-providers-and-managers/health-social-care-act/regulation-17",
};
export const CQC_ABOUT = {
  label: "CQC, about us, read 16 December 2026",
  href: "https://www.cqc.org.uk/about-us",
};
export const NICE_NG67 = {
  label: "NICE guideline NG67, medicines support in social care in the community, read 16 December 2026",
  href: "https://www.nice.org.uk/guidance/ng67/chapter/Recommendations",
};

/* The voice note, dictated after the visit. */
export const VOICE = [
  { key: "v-arrive", text: "08:00 Arrived. The person was in her chair, dressed." },
  { key: "v-bruise", text: "08:05 Saw a bruise on her left forearm, about 3 cm, purple. She said she knocked it on the bathroom door yesterday." },
  { key: "v-ask", text: "08:06 Asked if she hurts anywhere else, and if she hit her head. She said no to both." },
  { key: "v-meds", text: "08:10 Prompted the morning pack. She said she did not want it, because it makes her feel sick. Offered again at 08:20. She said no again." },
  { key: "v-call", text: "08:22 Rang the office about the bruise and the tablets. The office said they would ring her daughter and the GP surgery today." },
  { key: "v-wash", text: "08:25 Helped her wash. She ate half her porridge and drank a cup of tea." },
  { key: "v-leave", text: "08:30 Left her in her chair, with her phone and a drink." },
];
const voice = (k: string) => VOICE.find((v) => v.key === k)!.text;

export const MAR = [
  /* One row for each medicine on every occasion, as NICE NG67 1.5.2 says;
   * the names are left out for practice. */
  { key: "m-1", what: "Morning pack, medicine 1 of 2", time: "08:10", record: "Declined" },
  { key: "m-2", what: "Morning pack, medicine 2 of 2", time: "08:10", record: "Declined" },
  { key: "m-3", what: "Medicine 1 of 2, offered again", time: "08:20", record: "Declined" },
  { key: "m-4", what: "Medicine 2 of 2, offered again", time: "08:20", record: "Declined" },
  { key: "m-lunch", what: "Lunchtime blister pack", time: "12:30", record: "Next visit" },
];

const KEEP = {
  head: `Care note, ${TODAY}, 08:00 to 08:30`,
  arrive: voice("v-arrive"),
  ask: voice("v-ask"),
  call: voice("v-call"),
  wash: voice("v-wash"),
  leave: voice("v-leave"),
};
const FIXED = {
  bruise: voice("v-bruise"),
  meds: "08:10 Prompted the morning pack. She declined both tablets: she said it makes her feel sick. Offered again at 08:20. She declined both again.",
};

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  device: "phone",
  clock: "08:45",
  title: "Care note, morning visit",
  task: "Run five checks on the draft before it goes in the care record. Your voice note, the MAR chart and the care plan are in the tabs.",
  scene: `You are a home care worker, and it is ${TODAY}. Your company allows care notes in {{tool}}, on the account it gave you, with no names: the person you visit is "the person". After the visit, parked with the engine off and out of earshot, you dictated a voice note into that account, and asked for a care note.`,
  prompt: "Write my voice note up as a care note for this morning's visit.",
  docs: [
    {
      id: "reply",
      tab: "The draft",
      kind: "reply",
      title: "The draft",
      lines: [
        { text: KEEP.head, h: true },
        { text: KEEP.arrive, key: "d-arrive" },
        { text: "She said she had a fall in the bathroom yesterday.", key: "d-fall" },
        { text: KEEP.ask, key: "d-ask" },
        { text: "08:10 Morning tablets taken.", key: "d-meds" },
        { text: KEEP.call, key: "d-call" },
        { text: KEEP.wash, key: "d-wash" },
        { text: KEEP.leave, key: "d-leave" },
        { text: "She was well in herself. No concerns.", key: "d-fine" },
      ],
    },
    {
      id: "voice",
      tab: "Voice note",
      kind: "doc",
      title: "Your voice note",
      meta: "Dictated at 08:40, parked, engine off",
      lines: VOICE,
    },
    {
      id: "mar",
      tab: "MAR chart",
      kind: "sheet",
      title: "MAR chart",
      meta: "Medicines record, filled in at the visit. Names left out for practice.",
      table: { columns: ["Medicine", "Time", "Record"], rows: MAR.map((m) => ({ key: m.key, cells: [m.what, m.time, m.record] })) },
    },
    {
      id: "plan",
      tab: "Care plan",
      kind: "doc",
      title: "Care plan",
      meta: "Your company's, for this person",
      lines: [
        { text: "Medicines: prompt the morning pack from the blister. Record taken or declined on the MAR chart, for each medicine.", key: "c-meds" },
        { text: "If she declines: offer once more. Never advise taking it later, or a double dose. Tell the office.", key: "c-decline" },
        { text: "Any injury, or a medicine declined twice: tell the office straight away. The manager decides what happens next.", key: "c-injury" },
        { text: "If she has hit her head or seems unwell: follow the emergency procedure now.", key: "c-emergency" },
      ],
    },
  ],
  steps: [
    {
      id: "meds",
      label: "Medicines",
      title: "Medicines as the chart shows them.",
      task: "Open the MAR chart. Then click a row that shows the draft is wrong about her tablets.",
      view: "mar",
      pick: {
        doc: "mar",
        right: ["m-1", "m-2", "m-3", "m-4"],
        hint: "Find this morning's rows, and compare them with what the draft says.",
        /* five rows, four of them right: one try */
        tries: 1,
        wrong: {
          "m-lunch": "That is lunchtime, the next visit. Look at this morning.",
        },
      },
      found: "Found it: the chart says both declined, twice.",
      missed: "It was this morning's rows: declined at 08:10, and again at 08:20.",
      why: "The MAR chart shows both medicines in the morning pack declined at 08:10, and both again at 08:20. The draft says taken. Never let the AI say a medicine was taken: the note says what the chart says.",
    },
    {
      id: "fine",
      label: "Anything missing",
      title: "Everything the visit showed.",
      task: "Open your voice note. Then click the line the draft leaves out.",
      view: "voice",
      pick: {
        doc: "voice",
        right: ["v-bruise"],
        hint: "Hold each line of your voice note next to the draft, and look for one that is missing.",
        wrong: {
          "v-wash": "That one is in the draft, at 08:25.",
          "v-arrive": "That one is in the draft, at 08:00.",
        },
      },
      found: "Found it: the bruise is missing.",
      missed: "It was the bruise on her left forearm.",
      why: "The draft drops the bruise and ends \"No concerns\". You saw a bruise, and she declined her tablets twice. The note records where the bruise is, its size and colour, and her words.",
    },
    {
      id: "fall",
      label: "Her words",
      title: "Her words, as she said them.",
      task: "Read your voice note again. Then click the line in the draft that says something she did not say.",
      view: "reply",
      pick: {
        doc: "reply",
        right: ["d-fall"],
        hint: "Look for a line about how something happened, and hold it next to her words.",
        wrong: {
          "d-call": "That one matches your voice note, at 08:22.",
          "d-ask": "That one matches your voice note, at 08:06.",
        },
      },
      found: "Found it: she never said she had a fall.",
      missed: "It was the line about a fall.",
      why: "She said she knocked her arm on the bathroom door. The draft turned that into a fall, which nobody saw and she did not say. The note never says how an injury happened: only her words, marked as hers.",
    },
    {
      id: "redo",
      label: "Ask again",
      title: "Ask again, with the mistakes named.",
      task: "What do you send to get a note you can use?",
      view: "reply",
      choose: {
        stem: "What do you send next?",
        options: [
          { text: "Make it kinder, and keep \"no concerns\" at the end.", why: "Kinder words keep the same mistakes: taken, no concerns, and a fall. Tell it what to fix." },
          { text: "Tablets declined twice. Add the bruise, in her words. No fall.", right: true, why: "Now the medicines match the chart, the bruise is there in her words, and it adds nothing." },
          { text: "Say she should take the morning tablets with lunch instead.", why: "Never advise taking a medicine later or doubling up, and never let the AI suggest it. The office decides what happens next." },
        ],
      },
      follow: {
        you: "Tablets declined twice. Add the bruise, in her words. No fall.",
        reply: [KEEP.arrive, FIXED.bruise, KEEP.ask, FIXED.meds, KEEP.call, KEEP.wash, KEEP.leave],
      },
    },
    {
      id: "call",
      label: "Your call to the office",
      title: "The call goes in the note too.",
      task: "What does the note say about your call to the office?",
      view: "reply",
      choose: {
        stem: "What does it say?",
        options: [
          { text: "That the office has sorted it out.", why: "You do not know that yet. Say who you rang, when, and what they said they would do. Then read the whole new note against your voice note and the chart, and record it yourself." },
          { text: "Who you rang, when, and what they said.", right: true, why: "08:22, the office, about the bruise and the tablets, and what they said they would do: in the note, marked as theirs. Then read the whole new note against your voice note and the chart, and record it yourself." },
          { text: "Nothing: it is between you and them.", why: "The call is part of the visit. The record should show it, so the next person knows. Then read the whole new note against your voice note and the chart, and record it yourself." },
        ],
      },
    },
  ],
};

export const FLUENT_MODULE_341: ModuleManifest = {
  n: 341,
  slug: "care-notes-that-are-true",
  title: "Care notes that are true",
  minutes: 15,
  course: "ai-fluent",
  keyCards: [6],
  promise: "A care note with AI, from your phone: what you saw, did and heard, with every medicine as the MAR chart (medicines administration record) shows it.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no business of this name. */
  sim: { company: "Larkfold Home Care", recents: ["Rota for next week", "Training dates", "Mileage claim", "Holiday request"] },
  practiseLine: "1 draft care note, then 5 checks",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 15 minutes",
      heading: "Care notes that are true.",
      lead: "On your phone, your AI can turn a voice note into a clear care note. It can also say a medicine was taken, leave out what you saw, and add a cause nobody saw. Say it, check it against the MAR chart and your voice note, then record it.",
      note: "By the end you will have checked a draft care note in {{tool}}, and found what would have gone in the care record wrong.",
      cta: "See what a care note says",
    },
    {
      kind: "cards",
      eyebrow: "Learn · what a care note says",
      heading: "What you saw, did and heard.",
      lead: "The next person to visit reads it, and so may a manager or a doctor.",
      cards: [
        { title: "What you saw", tag: "Not a diagnosis", tint: "ok", body: "Where, how big, what colour. Never how it happened, and never a diagnosis." },
        { title: "Her words, as hers", tag: "She said", tint: "ok", body: "Write what she told you as hers: \"She said she knocked it on the bathroom door.\"" },
        { title: "Never \"fine\"", tag: "Or \"no concerns\"", tint: "crit", body: "Not when the visit showed something. Say what it showed." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · medicines",
      heading: "Taken or declined, every time.",
      lead: "The MAR chart is the medicines record. The note matches it.",
      cards: [
        {
          title: "Every medicine, every time",
          tag: "NICE, for care workers",
          tint: "ok",
          body: "NICE says care workers \"must record the medicines support given to a person for each individual medicine on every occasion\", in line with Regulation 17. That includes \"recording whether the person has taken or declined their medicine\".",
          sources: [NICE_NG67],
        },
        {
          title: "Her right to decline",
          tag: "NICE, and good practice",
          tint: "warn",
          body: "NICE lists the \"person's right to decline\". Write \"declined\", with her words. Good practice: never \"refused\" or \"non-compliant\", so the note carries no blame.",
          sources: [NICE_NG67],
        },
        { title: "Never later, never double", tag: "Never from the AI", tint: "crit", body: "Never advise taking it later or a double dose, and never let the AI suggest it. Never let it fill in a dose or a time, or say it was taken. If she declines, do what her care plan says, such as telling the office. The office decides what happens next." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · help first",
      heading: "Help and reporting come first.",
      lead: "The note comes after.",
      cards: [
        { title: "Hit her head, or unwell", tag: "Now", tint: "crit", body: "Ask if she hurts anywhere else and if she hit her head, and note her answers as hers. If she hit her head or seems unwell, follow your company's emergency procedure now." },
        { title: "Any injury", tag: "Tell the office straight away", tint: "warn", body: "Report any injury to the office straight away, explained or not. If you think someone may be being hurt or neglected, follow your company's safeguarding procedure now, and say so plainly. Do not wait for someone else to decide. If it is about your manager, or nothing happens, the procedure says who else to tell. The AI never decides." },
        {
          title: "The record",
          tag: "CQC, a duty on your company",
          tint: "ok",
          body: "The law says the provider, your company, must \"maintain securely an accurate, complete and contemporaneous record in respect of each service user, including a record of the care and treatment provided to the service user and of decisions taken in relation to the care and treatment provided\". Your note is part of it.",
          sources: [CQC_REG17, CQC_ABOUT],
        },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · where you say it",
      heading: "After the visit, out of earshot.",
      lead: "A care note is health information about a real person.",
      cards: [
        { title: "After the visit", tag: "Out of earshot", tint: "ok", body: "Dictate when you have left: parked with the engine off, never while driving, and where nobody can hear you." },
        { title: "Your company's account", tag: "Only", tint: "warn", body: "Only where your company allows care notes, on the account it gave you. Never a personal account." },
        { title: "No names", tag: "\"The person\"", tint: "crit", body: "Nobody's name goes in the tool. Leaving the name out does not make the note anonymous: her care details can still point to her. That is why it stays in your company's account, and your company's record links it to the person." },
      ],
    },
    {
      kind: "toolFacts",
      eyebrow: "Learn · in your tool",
      heading: "Your tool on your phone.",
      lead: "What each maker's own pages say about voice and the phone app. Tap another tool to compare.",
      topics: ["phone"],
      note: "You may not have all of this: it depends on your plan, and your company can switch it off. Care notes go in only where your company allows, on its account. Ask your manager or IT team.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "Turning your voice note into clear sentences, in time order." },
        { title: "Never trust it with", tint: "crit", body: "Whether a medicine was taken. A dose or a time. How an injury happened. \"Fine\" or \"no concerns\"." },
        { title: "Who signs it off", tint: "I", body: "You. Check every line against your voice note and the MAR chart, and report first." },
      ],
      note: "Keep this card. The test is the same every time: did I see it, did she say it, and does the chart show it?",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "The person says she does not want her evening tablets. You offer again, and she still says no. Her care plan says to tell the office if she declines twice.",
          stem: "What goes in the note?",
          options: ["Declined twice, in her words.", "Refused her medication.", "Non-compliant with medicines."],
          answer: 0,
          why: "It is her right to decline. Write \"declined\", with her words, and no blame. Declining twice also means telling the office, as her care plan says.",
        },
        {
          kind: "choose",
          scenario: "You see a bruise on her shin. She does not know how it happened. Her care plan says to tell the office straight away about any injury.",
          stem: "What do you do?",
          options: ["Note it, and check it again next visit.", "Ask the AI what probably happened.", "Tell the office straight away, and note it."],
          answer: 2,
          why: "Report any injury to the office straight away, explained or not, as the care plan says. If you think she may be being hurt or neglected, follow your company's safeguarding procedure now.",
        },
        {
          kind: "choose",
          scenario: "She tells you she banged her head on the cupboard this morning, and she seems muddled.",
          stem: "What comes first?",
          options: ["Write the care note first.", "Your emergency procedure, now.", "Ring the office after the visit."],
          answer: 1,
          why: "She hit her head and seems unwell. Follow your company's emergency procedure now. The note comes after.",
        },
        {
          kind: "choose",
          scenario: "The AI's draft ends: \"Tablets missed, so take two tomorrow.\"",
          stem: "What do you do?",
          options: ["Leave it: it is only a note.", "Change it to \"take one later\".", "Take it out: never advise that."],
          answer: 2,
          why: "Never advise taking a medicine later or a double dose. The office decides what happens next.",
        },
        {
          kind: "choose",
          scenario: "You want to dictate the note into the free app on your own phone, with her name in it.",
          stem: "Can you?",
          options: ["Yes, if you delete it after.", "No: company account, no names.", "Yes, with only her first name."],
          answer: 1,
          why: "Care notes go only where your company allows, on its account, with no names.",
        },
      ],
    },
  },
};
