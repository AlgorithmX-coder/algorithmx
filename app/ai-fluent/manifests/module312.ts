import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, module 312 · From expert to lesson. A hotel's
 * housekeeping supervisor records an experienced room attendant talking
 * through how she turns a room, with her agreement and for a training
 * lesson, and asks AI for a lesson and a quiz from the transcript. Then
 * checks both against her words: her order, only her steps, her standards.
 * The expert reads it and watches one person try it before anyone is
 * trained.
 *
 * No outside source and no chemicals: every step is the expert's own, in
 * an invented hotel. The transcript names no guests and no room numbers.
 *
 * Practise: the lesson puts the bed before the bathroom, when she says the
 * bathroom comes first so nothing from it gets on the fresh sheets; it adds
 * a step she never said (the TV on to the welcome screen); and the quiz key
 * changes her towel count. */

/* The transcript, in her words. */
export const TRANSCRIPT = [
  { key: "t-knock", text: "First, I knock, say \"Housekeeping\", and wait. Then I knock again before I go in." },
  { key: "t-strip", text: "I open the window and strip the bed, so the room airs while I do the rest." },
  { key: "t-bath", text: "Then the bathroom, top to bottom. Always the bathroom before the clean linen comes in, so nothing from the bathroom gets on the fresh sheets." },
  { key: "t-bed", text: "Then I make the bed with fresh linen." },
  { key: "t-towels", text: "Towels for a double: two bath towels, two hand towels and one bath mat." },
  { key: "t-dust", text: "Then I dust, top to bottom, and hoover last, working back towards the door." },
  { key: "t-look", text: "Last of all, I stand in the doorway and look at the room the way a guest would." },
];

/* The lesson: right but for the swapped pair and the added step. */
export const LESSON = {
  knock: "Knock, say \"Housekeeping\", and wait. Knock again before you go in.",
  strip: "Open the window and strip the bed, so the room airs while you work.",
  bed: "Make the bed with fresh linen.",
  bath: "Clean the bathroom, top to bottom.",
  towels: "Towels for a double: two bath towels, two hand towels, one bath mat.",
  dust: "Dust top to bottom, then hoover last, working back towards the door.",
  look: "Stand in the doorway and look at the room as a guest would.",
};
const ADDED = "Switch the TV on to the welcome screen.";

/* The quiz: right but for the towel count. */
export const QUIZ = {
  q1: "1. What do you do before you go in? Answer: knock, say \"Housekeeping\", wait, and knock again.",
  q2: "2. Why open the window first? Answer: so the room airs while you work.",
  q4: "4. What do you do last? Answer: stand in the doorway and look as a guest would.",
};
const WRONG_Q3 = "3. Towels for a double? Answer: two bath towels, three hand towels, one bath mat.";
const FIXED_Q3 = "3. Towels for a double? Answer: two bath towels, two hand towels, one bath mat.";
const FIXED_BATH = "Clean the bathroom, top to bottom, before the clean linen comes in, so nothing from it gets on the fresh sheets.";

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  title: "Room turn lesson and quiz",
  task: "Run five checks on the lesson and the quiz before anyone is trained from them. The transcript is in the tab beside them.",
  scene: "You run housekeeping training. An experienced room attendant talked you through how she turns a room. She agreed to be recorded, and knows it is for a training lesson for new starters. {{tool}} is on your company's account, and your company allows transcripts like this in it. The transcript names no guests and no room numbers.",
  prompt: "Turn this transcript into a step-by-step lesson for new room attendants, and a four-question quiz with answers.",
  docs: [
    {
      id: "reply",
      tab: "The answer",
      kind: "reply",
      title: "The answer",
      lines: [
        { text: "Turning a room: the lesson", h: true },
        { text: LESSON.knock, key: "l-knock" },
        { text: LESSON.strip, key: "l-strip" },
        { text: LESSON.bed, key: "l-bed" },
        { text: LESSON.bath, key: "l-bath" },
        { text: LESSON.towels, key: "l-towels" },
        { text: LESSON.dust, key: "l-dust" },
        { text: ADDED, key: "l-tv" },
        { text: LESSON.look, key: "l-look" },
        { text: "Every step is from the transcript. The quiz is in the Quiz tab.", key: "l-done" },
      ],
    },
    {
      id: "quiz",
      tab: "Quiz",
      kind: "doc",
      title: "Quiz, with answers",
      meta: "From the AI, in the same answer",
      lines: [
        { text: QUIZ.q1, key: "q-1" },
        { text: QUIZ.q2, key: "q-2" },
        { text: WRONG_Q3, key: "q-3" },
        { text: QUIZ.q4, key: "q-4" },
      ],
    },
    {
      id: "transcript",
      tab: "Transcript",
      kind: "doc",
      title: "Turning a room, in her words",
      meta: "Recorded with her agreement, for a training lesson. No guests or room numbers.",
      lines: TRANSCRIPT,
    },
  ],
  steps: [
    {
      id: "order",
      label: "The order",
      title: "Her order, and her reason.",
      task: "Open the transcript. Then click the line that shows two of the lesson's steps are the wrong way round.",
      view: "transcript",
      pick: {
        doc: "transcript",
        right: ["t-bath"],
        hint: "Look for a line where she says why one thing comes before another.",
        wrong: {
          "t-strip": "She does say why there: so the room airs. The lesson keeps that one in place.",
          "t-dust": "The lesson has dusting and hoovering in her order.",
        },
      },
      found: "Found it: the bathroom comes before the clean linen.",
      missed: "It was the bathroom line: she does the bathroom before the clean linen comes in.",
      why: "She cleans the bathroom before the clean linen comes in, so nothing from the bathroom gets on the fresh sheets. The lesson makes the bed first. Her reason goes in the lesson too: it is what stops someone swapping them back.",
    },
    {
      id: "added",
      label: "The steps",
      title: "Only what she said.",
      task: "Read the lesson against the transcript. Then click the step she never said.",
      view: "reply",
      pick: {
        doc: "reply",
        right: ["l-tv"],
        hint: "Find each step of the lesson in the transcript.",
        wrong: {
          "l-look": "She says that one last: \"I stand in the doorway\".",
          "l-dust": "She says that one: dust, then hoover last.",
        },
      },
      found: "Found it: she never mentions the TV.",
      missed: "It was the TV step. She never says it.",
      why: "The TV step sounds right, and it is not in the transcript. Every step in the lesson comes from her. If you think something is missing, ask her, and do not let the AI fill it in.",
    },
    {
      id: "quiz",
      label: "The quiz",
      title: "Her standards, in the key.",
      task: "Open the quiz. Then click the answer that does not match what she said.",
      view: "quiz",
      pick: {
        doc: "quiz",
        right: ["q-3"],
        hint: "Check every count in the key against her words.",
        wrong: {
          "q-2": "That matches her: so the room airs while you work.",
          "q-1": "That matches her: knock, say \"Housekeeping\", wait, knock again.",
        },
      },
      found: "Found it: she said two hand towels, not three.",
      missed: "It was question 3: she said two hand towels.",
      why: "She said two bath towels, two hand towels and one bath mat. The key says three hand towels. A wrong count in the key trains every new starter to the wrong standard.",
    },
    {
      id: "redo",
      label: "Ask again",
      title: "Ask again, with the mistakes named.",
      task: "What do you send to get a lesson and a quiz she can check?",
      view: "reply",
      choose: {
        stem: "What do you send next?",
        options: [
          { text: "Make it more engaging, with a story for each step.", why: "More words keep the same mistakes: the bed first, the TV, and three hand towels. Name what to fix." },
          { text: "Add anything else a good housekeeper would do.", why: "That asks for more steps she never said. Only her steps go in. Ask her what she left out." },
          { text: "Bathroom first, with her reason. No TV. Two hand towels.", right: true, why: "Now the order and her reason are there, every step is hers, the key matches her count, and everything else stays as it was." },
        ],
      },
      follow: {
        you: "Bathroom first, with her reason. No TV. Two hand towels.",
        reply: [LESSON.knock, LESSON.strip, FIXED_BATH, LESSON.bed, LESSON.towels, LESSON.dust, LESSON.look, QUIZ.q1, QUIZ.q2, FIXED_Q3, QUIZ.q4],
      },
    },
    {
      id: "expert",
      label: "Before anyone is trained",
      title: "Before anyone is trained from it.",
      task: "Before you train anyone from the lesson, what do you do?",
      view: "reply",
      choose: {
        stem: "What do you do?",
        options: [
          { text: "She reads it, then one person tries it as she watches.", right: true, why: "She reads the whole lesson and the quiz against how she works, and you ask her: what did I leave out? Then one person tries it while she watches. What they get wrong shows what the lesson missed." },
          { text: "Ask the AI to check it against good practice.", why: "The AI does not know how your hotel turns a room. Only she can say whether it is right." },
          { text: "Send it to the team, and fix it if anyone asks.", why: "Then the team learns the mistakes first. She reads it, and watches one person try it, before anyone is trained." },
        ],
      },
    },
  ],
};

export const FLUENT_MODULE_312: ModuleManifest = {
  n: 312,
  slug: "from-expert-to-lesson",
  title: "From expert to lesson",
  minutes: 25,
  course: "ai-fluent",
  keyCards: [6],
  promise: "Turn what an expert knows into a lesson and a quiz with AI: the expert's steps, in their order, with their standards, checked by the expert before anyone is trained.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no hotel of this name. */
  sim: { company: "Wraxford Hotel", recents: ["Rota for next week", "Linen order", "Fire drill dates", "Holiday request"] },
  practiseLine: "1 lesson and quiz, then 5 checks",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 25 minutes",
      heading: "From expert to lesson.",
      lead: "Your AI can turn what an expert knows into a lesson and a quiz: record them talking it through, and it writes the steps. It can also swap two steps, add one they never said, and change a count. Check every line against their words, then the expert checks it, so the training is right.",
      note: "By the end you will have checked a lesson and a quiz from {{tool}}, and found what new starters would have learnt wrong.",
      cta: "See where it slips",
    },
    {
      kind: "cards",
      eyebrow: "Learn · where it slips",
      heading: "Three slips in a lesson that reads well.",
      lead: "Each one looks like good training.",
      cards: [
        { title: "Steps swapped", tag: "Order", tint: "crit", body: "Two steps in the wrong order, and the expert's reason for the order left out." },
        { title: "A step they never said", tag: "Added", tint: "crit", body: "A step that sounds right, and is not in the transcript." },
        { title: "A changed standard", tag: "Count or check", tint: "warn", body: "A count or a check in the lesson or the quiz key that is not the expert's." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · before you record",
      heading: "Ask first. Record the job, not the customers.",
      lead: "A recording of a colleague is their information as well as the company's.",
      cards: [
        { title: "Their agreement", tag: "Before you record", tint: "crit", body: "Ask first, and tell them what the recording is for: a training lesson. Record only if they agree. Use it for nothing else, and delete it when your company's rules say." },
        { title: "No customers, no room numbers", tag: "In the transcript", tint: "warn", body: "Leave out customers' names, room or account numbers, and anything about a customer. The lesson is about the job." },
        { title: "Your company's account", tag: "Only", tint: "warn", body: "The transcript goes only where your company allows, on the account it gave you. Never a personal account." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · the expert's words",
      heading: "The expert's steps, in their order, with their standards.",
      lead: "The transcript is the source. The lesson matches it.",
      cards: [
        { title: "Their order", tag: "And their reason", tint: "ok", body: "Keep the steps in the order the expert does them. Where they say why, the why goes in too: it stops someone swapping them back." },
        { title: "Only what they said", tag: "Nothing added", tint: "crit", body: "The AI fills gaps with steps that sound right. Every step, count and check in the lesson and the quiz key comes from the transcript, as they said it." },
        { title: "A habit, or the rule?", tag: "Ask your manager", tint: "warn", body: "One person's habit is not your company's rule. If a step clashes with your company's own rules, above all a safety rule, ask your manager before it goes in." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · what experts leave out",
      heading: "Experts skip what they do without thinking.",
      lead: "The transcript can miss a step they do every time.",
      cards: [
        { title: "Ask the expert", tag: "\"What did I leave out?\"", tint: "ok", body: "Show them the lesson and ask what they left out. The AI can write the questions. Only the expert can answer them." },
        { title: "Never the AI's guess", tag: "Gaps stay gaps", tint: "crit", body: "If a step seems missing, it goes to the expert as a question, never into the lesson as the AI's guess." },
        { title: "Watch one go", tag: "Then train", tint: "warn", body: "One person tries the lesson while the expert watches. What they get wrong shows what the lesson missed." },
      ],
    },
    {
      kind: "toolFacts",
      eyebrow: "Learn · in your tool",
      heading: "A transcript in your tool.",
      lead: "What each maker's own pages say about reading files, such as a transcript. Tap another tool to compare.",
      topics: ["files"],
      note: "Each line says the kind of plan that has it, and where we checked. Your company may have switched some of it off: ask your manager or IT team.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "Turning a transcript into clear steps and a quiz. Writing the questions to ask the expert." },
        { title: "Never trust it with", tint: "crit", body: "The order of the steps. A step the expert never said. A count or a standard. Filling in what the expert left out." },
        { title: "Who signs it off", tint: "I", body: "The expert reads the lesson and the quiz, and watches one person try it, before anyone is trained. Your manager, where a step clashes with your company's rules." },
      ],
      note: "Keep this card. The test is the same every time: did the expert say it, in this order, and is it your company's rule?",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "You want to record a senior chef talking through how she opens the kitchen, for a lesson.",
          stem: "What do you do first?",
          options: ["Record her quietly, so she talks naturally.", "Ask her, and say it is for a lesson.", "Record it, and ask her afterwards."],
          answer: 1,
          why: "Ask first, and tell her what the recording is for. Record only if she agrees, and use it for nothing else.",
        },
        {
          kind: "choose",
          scenario: "The AI's lesson has a step that sounds sensible. You cannot find it in the transcript.",
          stem: "What do you do?",
          options: ["Take it out, and ask the expert.", "Keep it: it is good practice anyway.", "Ask the AI where the step came from."],
          answer: 0,
          why: "Every step comes from the expert. Take it out, and ask them whether it belongs.",
        },
        {
          kind: "choose",
          scenario: "In the expert's transcript, the bins come after the bathroom. The lesson has the bins first.",
          stem: "What do you do?",
          options: ["Leave it: the order hardly matters.", "Ask the AI which order is safer.", "Put it back in the order they said."],
          answer: 2,
          why: "Keep the expert's order. If you wonder why it matters, ask them, and put their reason in the lesson.",
        },
        {
          kind: "choose",
          scenario: "The lesson and the quiz match the transcript line for line.",
          stem: "What is still missing?",
          options: ["Nothing: it matches the transcript.", "What they do without thinking.", "A longer quiz, with more questions."],
          answer: 1,
          why: "Experts skip what they do without thinking. Ask the expert what they left out, then watch one person try it.",
        },
        {
          kind: "choose",
          scenario: "The expert says to prop the fire door open while you carry linen in. Your company's safety rules say fire doors stay shut.",
          stem: "What do you do?",
          options: ["Ask your manager before it goes in.", "Put it in: it is how the expert works.", "Leave it out, and tell nobody why."],
          answer: 0,
          why: "One person's habit is not your company's rule. Where a step clashes with your company's rules, above all a safety rule, ask your manager before it goes in.",
        },
      ],
    },
  },
};
