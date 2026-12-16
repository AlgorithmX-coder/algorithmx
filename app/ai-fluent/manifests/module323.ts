import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, job module 323 · Survey notes and photos to report
 * (note 07, T6 and C6). The rule from note 07: never diagnose a cause from
 * a photo, never say an area was inspected when it was not, never rule out
 * asbestos or damp. The learner checks a draft against the notes; the
 * surveyor who visited signs it off, so no professional judgement is
 * taught. No professional body's wording is cited: the RICS standard
 * could not be read at its source (BUILD-SPEC, 16 December), and module
 * 322 covers it. Photos are a text photo log; no pictures are generated.
 *
 * Practise: a condition section that reads well. Planted: "rising damp"
 * where the notes say only a stain, a roof space called inspected when the
 * notes say the hatch was painted shut, and a coating said to contain no
 * asbestos when it was not sampled. The practice, the house and every
 * finding are fictional. */

const PHOTOS: [string, string, string][] = [
  ["P01", "Front bedroom", "Brown stain on the front wall, at skirting level"],
  ["P02", "Kitchen", "Worktop edge swollen beside the sink"],
  ["P03", "Landing", "Roof space hatch, painted shut"],
  ["P04", "Boiler cupboard", "Textured coating on the ceiling"],
  ["P05", "Bathroom", "Loose bath panel and mouldy sealant"],
  ["P06", "Front bedroom", "Bay window, two broken sash cords"],
];

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  title: "12 Fennimore Row: condition section",
  task: "Check the draft against Ewan's notes and the photo log before it goes back to him. They are in the tabs beside it.",
  scene: "You work at a small surveying practice. Ewan, the surveyor, visited 12 Fennimore Row on Tuesday and dictated his notes, and you typed them up with the photo log. Your company allows client files in its {{tool}} account. You asked {{tool}} to draft the condition section of the report. It reads well.",
  prompt: "Draft the interior condition section for 12 Fennimore Row from Ewan's notes and the photo log attached. Use our usual headings, one room at a time.",
  docs: [
    {
      id: "reply",
      tab: "The draft",
      kind: "reply",
      title: "The draft",
      lines: [
        { text: "Interior condition", h: true },
        { text: "Front bedroom: there is rising damp in the front wall, shown by staining at skirting level (P01). The bay window has two broken sash cords (P06).", key: "damp" },
        { text: "Kitchen: the tap drips, and the worktop edge beside the sink is swollen (P02).", key: "kitchen" },
        { text: "Bathroom: the bath panel is loose, and the sealant along the bath is mouldy (P05).", key: "bath" },
        { text: "Roof space: inspected. The timbers and insulation are in fair condition for the age of the house.", key: "loft" },
        { text: "Boiler cupboard: the textured coating on the ceiling does not contain asbestos (P04).", key: "asbestos" },
        { text: "I have kept to your usual headings. Let me know if you want the exterior next.", key: "close" },
      ],
    },
    {
      id: "notes",
      tab: "Ewan's notes.docx",
      kind: "doc",
      title: "Site notes: 12 Fennimore Row",
      meta: "Typed from Ewan's dictation, Tuesday's visit",
      lines: [
        { text: "Visit: Tuesday, 10:00 to 12:30. Dry and overcast.", key: "visit" },
        { text: "Front bedroom", h: true },
        { text: "Brown stain on the inside of the front wall, about 400 mm wide, low down by the skirting. Moisture meter not used: battery flat.", key: "stain" },
        { text: "Bay window: two sash cords broken.", key: "sash" },
        { text: "Kitchen", h: true },
        { text: "Tap drips. Worktop edge swollen by the sink.", key: "tap" },
        { text: "Bathroom", h: true },
        { text: "Bath panel loose. Sealant mouldy along the bath.", key: "sealant" },
        { text: "Landing", h: true },
        { text: "Roof space hatch painted shut. Not opened. Roof space not inspected.", key: "hatch" },
        { text: "Boiler cupboard", h: true },
        { text: "Textured coating on the ceiling. Not sampled.", key: "coating" },
      ],
    },
    {
      id: "photos",
      tab: "Photo log.xlsx",
      kind: "sheet",
      title: "Photo log: 12 Fennimore Row",
      meta: "Taken by Ewan on Tuesday",
      table: { columns: ["Photo", "Room", "What it shows"], rows: PHOTOS.map((r) => ({ key: r[0], cells: [...r] })) },
    },
  ],
  steps: [
    {
      id: "cause",
      label: "Seen or guessed",
      title: "Find the cause nobody saw.",
      task: "One line names a cause that is not in the notes. Click it.",
      view: "reply",
      pick: { doc: "reply", right: ["damp"], hint: "Read each line against the notes. Look for a word that explains why, not what was seen.", wrong: { loft: "That line is wrong too, but it names no cause: you will check it next.", asbestos: "That line is wrong too, but it names no cause: you will check it soon." } },
      found: "Found it: \"rising damp\".",
      missed: "It was the front bedroom: \"rising damp\".",
      why: "The notes say a brown stain, low down, and that no moisture reading was taken. \"Rising damp\" is a diagnosis nobody made. Write what was seen, and leave the cause to Ewan.",
    },
    {
      id: "inspected",
      label: "Was it inspected?",
      title: "It says the roof space was inspected.",
      task: "Open the notes and click the line that settles whether the roof space was inspected.",
      view: "notes",
      pick: { doc: "notes", right: ["hatch"], hint: "Look under the landing." },
      found: "Found it: the roof space was not inspected.",
      missed: "It was the landing: the hatch was painted shut.",
      why: "The hatch was painted shut and never opened. The draft says the opposite, then describes timbers and insulation nobody saw. A report that says an area was inspected when it was not can mislead the client badly.",
    },
    {
      id: "ruled",
      label: "Ruled out?",
      title: "Find what it ruled out with no test.",
      task: "One line says something is not there. Nothing in the notes backs it. Click it.",
      view: "reply",
      pick: { doc: "reply", right: ["asbestos"], hint: "Look for a line that says something does not contain, or is free of, something.", wrong: { damp: "You found that one already: it names a cause.", loft: "You checked that one already: it says an area was inspected." } },
      found: "Found it: \"does not contain asbestos\".",
      missed: "It was the boiler cupboard line.",
      why: "The notes say the coating was not sampled. A photo cannot show what a material contains: only a test can. The report says what was seen, and that it was not sampled.",
    },
    {
      id: "rewrite",
      label: "Only what was seen",
      title: "Ask for a draft from the notes alone.",
      task: "You want a draft that says only what the notes say. What do you send?",
      view: "reply",
      choose: {
        stem: "What do you send next?",
        options: [
          { text: "Make it sound more confident and professional.", why: "More confident is the problem. It would add certainty the notes do not have." },
          { text: "Use only words from the notes, and list what you inferred.", right: true, why: "Now every line can be traced to the notes, and what it guessed is listed for you to remove." },
          { text: "Check the draft against good practice for surveys.", why: "Its idea of good practice is not your notes. It may add more, not less." },
        ],
      },
      follow: {
        you: "Use only words from the notes, and list what you inferred.",
        reply: [
          "Visit: Tuesday, 10:00 to 12:30. Dry and overcast.",
          "Front bedroom: brown staining on the inside of the front wall, about 400 mm wide, at skirting level (P01). No moisture readings were taken: the meter battery was flat. The bay window has two broken sash cords (P06).",
          "Kitchen: the tap drips, and the worktop edge beside the sink is swollen (P02).",
          "Bathroom: the bath panel is loose, and the sealant along the bath is mouldy (P05).",
          "Roof space: not inspected. The hatch was painted shut and not opened (P03).",
          "Boiler cupboard: textured coating on the ceiling (P04). Not sampled.",
          "What I inferred, now removed: \"rising damp\", \"inspected\", the timbers and insulation, and \"does not contain asbestos\".",
        ],
      },
    },
    {
      id: "sign",
      label: "Back to the surveyor",
      title: "The draft now matches the notes.",
      task: "Every line traces to the notes. What happens to it next?",
      view: "reply",
      choose: {
        stem: "What do you do with it?",
        options: [
          { text: "Send it to the client: it matches the notes now.", why: "Matching the notes is your check. Ewan saw the house, and the report goes out under his name." },
          { text: "Send it to Ewan to check every line and sign it off.", right: true, why: "He visited, so he checks every line against what he saw, adds his own opinion where he judges it right, and signs it off." },
          { text: "Ask it to confirm the section is accurate.", why: "It cannot know what Ewan saw. Its own word is not a check." },
        ],
      },
    },
  ],
};

export const FLUENT_MODULE_323: ModuleManifest = {
  n: 323,
  slug: "survey-notes",
  title: "Survey notes and photos to report",
  minutes: 20,
  course: "ai-fluent",
  keyCards: [6],
  promise: "Turn site notes and photos into a draft report that says only what was seen, never a cause, inspection or all-clear nobody made.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no UK practice or street of these names. */
  sim: { company: "Ashlode Surveyors", recents: ["Fee letter template", "Diary for next week", "Report headings", "Chase-up email to a client"] },
  practiseLine: "1 draft that reads well, then 5 checks",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 20 minutes",
      heading: "Only what was seen. Nothing it guessed.",
      lead: "Your AI can turn site notes and a photo log into a tidy report section in seconds. It also fills gaps: a cause for a stain, an inspection that never happened, an all-clear nobody tested. Each one reads like the rest, and each one can mislead a client.",
      note: "By the end you will have checked a condition section in {{tool}} and found three things nobody saw.",
      cta: "See what it adds",
    },
    {
      kind: "cards",
      eyebrow: "Learn · what it adds",
      heading: "Four things it adds that nobody saw.",
      lead: "Each one makes the draft read better and the report less true.",
      cards: [
        { title: "A cause", tag: "Stain becomes rising damp", body: "The notes say what was seen. The draft says why: rising damp, subsidence, a leak. Nobody made that diagnosis." },
        { title: "An inspection", tag: "Not opened becomes inspected", body: "A locked room or a hatch painted shut turns into \"inspected\", with a description of what is behind it." },
        { title: "An all-clear", tag: "Not tested becomes none found", tint: "crit", body: "\"No asbestos\", \"no damp\", \"free of rot\". Without a test or a reading, nobody can say so." },
        { title: "A surer tone", tag: "About becomes is", tint: "warn", body: "\"About 400 mm\", \"possibly\", \"appears to\" quietly drop out. The draft sounds surer than the person who was there." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · give it the right things",
      heading: "Give it the notes, and the limits of the visit.",
      lead: "What goes in decides what comes out.",
      cards: [
        { title: "The notes as taken", tag: "Typed or dictated", body: "The words used on site, room by room. Not a summary of them, and not last year's report on the same house." },
        { title: "The photo log", tag: "Number, room, what it shows", body: "A list with each photo's number, its room and what it shows, in the surveyor's words. Then it can only cite photos that exist." },
        { title: "What was not seen", tag: "And why", body: "Every area not inspected, not opened or not tested, and the reason. Ask it to keep each one in the draft." },
        { title: "The rule", tag: "In your request", tint: "ok", body: "\"Use only words from my notes. List anything you inferred.\" Put it in the question, not after the answer." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · read it against the notes",
      heading: "Read every line against the notes.",
      lead: "Four kinds of word to stop at.",
      cards: [
        { title: "Why words", tag: "Due to, caused by, rising", body: "Any word that explains a cause. If the notes do not say why, the draft does not either." },
        { title: "Done words", tag: "Inspected, checked, tested", body: "Find the line in the notes that says it was done. If there is none, it was not." },
        { title: "Not words", tag: "No, none, free of", tint: "warn", body: "Every all-clear needs a test or a reading behind it, named in the notes." },
        { title: "Photo numbers", tag: "P01, P02", body: "Each photo it cites should exist in the log and show that room. A wrong number puts a defect in the wrong place." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · photos",
      heading: "What it can do with photos, and what it cannot.",
      lead: "A photo shows what is there. It does not show why, or what something is made of.",
      cards: [
        { title: "Yes: caption from your log", tag: "In your words", tint: "ok", body: "Write captions and group photos by room, using the log. Then check each caption against the photo." },
        { title: "Yes: find gaps", tag: "Missing or unused", tint: "ok", body: "List photos the draft never cites, and lines with no photo. You decide what each gap means." },
        { title: "No: say why", tag: "The cause", tint: "crit", body: "A stain in a photo can have many causes. Saying which one is the surveyor's judgement, not the tool's." },
        { title: "No: say what it is", tag: "What it contains", tint: "crit", body: "A photo cannot show what a coating or a board contains. Only a sample, tested, can." },
      ],
    },
    {
      kind: "toolFacts",
      eyebrow: "Learn · in your tool",
      heading: "Files and photos in your tool, checked this month.",
      lead: "What each maker's own pages say about reading documents, scans and pictures. Tap another tool to compare.",
      topics: ["files"],
      note: "Each line says where we checked. Your company may have set some of these differently: ask your manager or IT team.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "A first draft from the notes, room by room. Captions from your photo log. Listing what it inferred. Finding photos the draft never cites." },
        { title: "Never trust it with", tint: "crit", body: "A cause the notes do not give. Saying an area was inspected. An all-clear with no test behind it. A surer tone than the notes." },
        { title: "Who signs it off", tint: "I", body: "The surveyor who visited, after reading every line against what they saw. You, for checking the draft against the notes first." },
      ],
      note: "Keep this card. The test is the same every time: was it seen, and is it in the notes?",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "The notes say: \"Stain under the window, about 300 mm. No reading taken.\" The draft says: \"Condensation damage under the window.\"",
          stem: "What is wrong with the draft?",
          options: ["It names a cause the notes never gave.", "It should give the stain's size in cm.", "Nothing: condensation is the likely cause."],
          answer: 0,
          why: "The notes describe a stain and say no reading was taken. Condensation is a cause nobody diagnosed. Write what was seen.",
        },
        {
          kind: "choose",
          scenario: "The notes say: \"Cellar locked, no key. Not entered.\"",
          stem: "What should the cellar line say?",
          options: ["Cellar: dry, with no defects noted on the day.", "Cellar: not inspected, as it was locked.", "Cellar: probably dry, like the rest of the house."],
          answer: 1,
          why: "Nobody went in, so the report says it was not inspected, and why. Anything more is invented.",
        },
        {
          kind: "choose",
          scenario: "The notes say: \"Old floor tiles in the hall. Not sampled.\" The draft says: \"Hall: no asbestos in the floor tiles.\"",
          stem: "What do you do?",
          options: ["Keep it: the photo shows the tiles clearly.", "Ask it how sure it is about the tiles.", "Change it to say the tiles were not sampled."],
          answer: 2,
          why: "Without a sample, nobody can say what the tiles contain. A photo cannot show it, and its own confidence is not a test.",
        },
        {
          kind: "choose",
          stem: "What do you give it to draft a condition section from?",
          options: ["The photos alone, so it says what they show.", "Your notes, the photo log, and what was not seen.", "Last year's report on the house, to save time."],
          answer: 1,
          why: "The notes and the log are what was seen, and the list of what was not seen keeps those gaps in the report.",
        },
        {
          kind: "choose",
          scenario: "The draft now matches the notes line by line.",
          stem: "Who signs it off?",
          options: ["The surveyor who visited, after reading every line.", "Nobody else: it matches the notes, so it can go.", "Your AI, once you ask it to confirm it is accurate."],
          answer: 0,
          why: "The surveyor saw the property, so they check it against what they saw and sign it off.",
        },
      ],
    },
  },
};
