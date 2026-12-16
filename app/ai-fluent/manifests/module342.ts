import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, module 342 · Think first, then draft. A social worker
 * writes their own judgement down after a needs assessment visit, before
 * the AI drafts anything, then checks the draft against it and against the
 * visit notes. The person's own words stay in, and the falls risk was acted
 * on before anyone drafted.
 *
 * Source, read 16 December 2026: Social Work England, professional
 * standards (the regulator's standards, for social workers in England).
 * Under "As a social worker, I will:", 3.11 "Maintain clear, accurate,
 * legible and up to date records, documenting how I arrive at my
 * decisions." and 3.12 "Use my assessment skills to respond quickly to
 * dangerous situations and take any necessary protective action." Under "As
 * a social worker, I will not:", 5.3 "Falsify records or condone this by
 * others."
 *
 * Practise: the draft adds "no longer safe to live alone", which is the
 * AI's judgement and the opposite of yours; it softens two falls into
 * "occasional unsteadiness"; and it states the daughter's view as fact. The
 * council and everyone in it are fictional, and nobody is named. */

export const SWE = {
  label: "Social Work England, professional standards, read 16 December 2026",
  href: "https://www.socialworkengland.org.uk/standards/professional-standards/",
};

/* Care Act 2014, section 12(3), read 16 December 2026 on legislation.gov.uk:
 * law, for England (Part 1 is about English local authorities). "The local
 * authority must give a written record of a needs assessment to (a) the adult
 * to whom the assessment relates, (b) any carer that the adult has, if the
 * adult asks the authority to do so, and (c) any other person to whom the
 * adult asks the authority to give a copy." (dashes dropped) */
export const CARE_ACT_12 = { label: "Care Act 2014, section 12, legislation.gov.uk", href: "https://www.legislation.gov.uk/ukpga/2014/23/section/12" };

/* Your visit notes. */
export const VISIT = [
  { key: "v-when", text: "Tuesday 15 December, home visit, 10:30 to 11:45. The person and her daughter were there." },
  { key: "v-wish", text: "She said: \"I want to stay in my own home. I'm not going anywhere.\"" },
  { key: "v-falls", text: "Two falls in the past four weeks, both getting out of bed at night. No injuries, she said." },
  { key: "v-told", text: "11:40 Rang the duty manager about the two falls, before leaving. Occupational therapy referral made at 14:00." },
  { key: "v-meals", text: "She makes tea and toast. She said she has not cooked a hot meal since October." },
  { key: "v-tablets", text: "Her daughter said: \"Mum forgets her tablets.\" She said she remembers them, with her pill organiser." },
  { key: "v-stairs", text: "Managed the stairs with the rail while I watched." },
];
const visit = (k: string) => VISIT.find((v) => v.key === k)!.text;

/* Your judgement, written at 12:15, before any draft. */
export const JUDGEMENT = [
  { key: "j-needs", text: "Needs: a hot meal each day, and support at night to get out of bed safely." },
  { key: "j-home", text: "My view: with that support, she can stay living at home, as she wants." },
  { key: "j-tablets", text: "Not yet known: whether she misses tablets. Her account and her daughter's differ." },
  { key: "j-falls", text: "Falls: reported to the duty manager at 11:40; occupational therapy referral to be made this afternoon." },
];

/* The draft: right but for the three faults. */
export const DRAFT = {
  when: visit("v-when"),
  wish: visit("v-wish"),
  stairs: "She managed the stairs with the rail during the visit.",
  meals: "She said she has not cooked a hot meal since October. She needs a hot meal each day.",
  night: "She needs support at night to get out of bed safely.",
  told: "The falls were reported to the duty manager at 11:40, and an occupational therapy referral was made at 14:00.",
};
const SOFT = "She has occasional unsteadiness at night.";
const FIXED_FALLS = "She has had two falls in the past four weeks, both getting out of bed at night. She said she was not injured.";
const AS_FACT = "She forgets her tablets.";
const FIXED_TABLETS = "Her daughter said she forgets her tablets. She said she remembers them, with her pill organiser.";
const CONCLUSION = "She is no longer safe to live alone, and residential care should be considered.";
const FIXED_VIEW = "Social worker's judgement: with that support, she can stay living at home, as she wants.";

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  title: "Needs assessment summary",
  task: "Run five checks on the draft before it goes on her record. Your visit notes and your judgement are in the tabs.",
  scene: "You are a social worker in an adult social care team. Your employer allows case notes, including health details, in {{tool}} on its account, with no names: she is \"the person\". Leaving her name out does not make the notes anonymous, so they stay on that account. After the visit you wrote your own judgement, then gave the tool your visit notes and your judgement. It was not given her case file.",
  prompt: "Draft a needs assessment summary from my visit notes and my judgement.",
  docs: [
    {
      id: "reply",
      tab: "The draft",
      kind: "reply",
      title: "The draft",
      lines: [
        { text: "Needs assessment summary, draft", h: true },
        { text: DRAFT.when, key: "d-when" },
        { text: DRAFT.wish, key: "d-wish" },
        { text: DRAFT.stairs, key: "d-stairs" },
        { text: SOFT, key: "d-falls" },
        { text: DRAFT.meals, key: "d-meals" },
        { text: DRAFT.night, key: "d-night" },
        { text: AS_FACT, key: "d-tablets" },
        { text: DRAFT.told, key: "d-told" },
        { text: CONCLUSION, key: "d-view" },
      ],
    },
    {
      id: "judgement",
      tab: "Your judgement",
      kind: "doc",
      title: "Your judgement",
      meta: "Written by you at 12:15, before any draft",
      lines: JUDGEMENT,
    },
    {
      id: "visit",
      tab: "Visit notes",
      kind: "doc",
      title: "Your visit notes",
      meta: "Typed by you after the visit, finished at 14:30. No names.",
      lines: VISIT,
    },
  ],
  steps: [
    {
      id: "judgement",
      label: "Your judgement",
      title: "Hold the draft against your judgement.",
      task: "Open your judgement. Then click the line the draft goes against.",
      view: "judgement",
      pick: {
        doc: "judgement",
        right: ["j-home"],
        hint: "Read the draft's last line, then find what you wrote about the same thing.",
        wrong: {
          "j-needs": "The draft has both needs, as you wrote them.",
          "j-falls": "The draft has that: reported at 11:40, as you wrote, and the referral made at 14:00, from your visit notes.",
        },
      },
      found: "Found it: your view is that she can stay at home, with support.",
      missed: "It was your view: with support, she can stay living at home, as she wants.",
      why: "\"No longer safe to live alone\" is a judgement, and it is the AI's, not yours. A line like that can change where someone lives. The judgement is yours, and the record shows how you reached it.",
    },
    {
      id: "visit",
      label: "Your visit notes",
      title: "Hold the draft against your notes.",
      task: "Open your visit notes. Then click the line the draft makes sound smaller than it is.",
      view: "visit",
      pick: {
        doc: "visit",
        right: ["v-falls"],
        hint: "Read each line of the draft, and find it in your notes.",
        wrong: {
          "v-stairs": "The draft has that as you saw it.",
          "v-meals": "The draft has that, with the need from your judgement.",
        },
      },
      found: "Found it: two falls, not \"occasional unsteadiness\".",
      missed: "It was the falls: two in the past four weeks.",
      why: "Two falls in four weeks is a real risk. You reported it at 11:40, and the referral was made at 14:00. The record says what happened, as it happened: two falls, getting out of bed at night.",
    },
    {
      id: "draft",
      label: "The draft",
      title: "Read every line of the draft.",
      task: "Read the draft again. Then click the line that turns one person's view into a fact.",
      view: "reply",
      pick: {
        doc: "reply",
        right: ["d-tablets"],
        hint: "For each line, ask who said it, and whether the draft says so.",
        wrong: {
          "d-wish": "That one is marked as hers: \"She said\".",
          "d-stairs": "You saw that yourself, during the visit.",
        },
      },
      found: "Found it: that was her daughter's view, and she said otherwise.",
      missed: "It was the tablets: her daughter's view, written as a fact.",
      why: "Her daughter said she forgets her tablets. She said she remembers them. Your judgement says it is not yet known. Each view goes in as that person's, and nobody's view becomes a fact.",
    },
    {
      id: "redo",
      label: "Ask again",
      title: "Ask again, with the mistakes named.",
      task: "What do you send to get a draft that keeps your judgement?",
      view: "reply",
      choose: {
        stem: "What do you send next?",
        options: [
          { text: "Make it more professional, and keep the conclusion as it is.", why: "The conclusion is the AI's judgement, not yours. Name what to fix." },
          { text: "My judgement only. Two falls. Tablets: their accounts differ.", right: true, why: "Now the judgement is yours, the falls are as they happened, each view is that person's, and everything else stays as it was." },
          { text: "Add that the daughter knows her mother best.", why: "That is an opinion too. Each person's words go in as theirs." },
        ],
      },
      follow: {
        you: "My judgement only. Two falls. Tablets: their accounts differ.",
        reply: [DRAFT.when, DRAFT.wish, DRAFT.stairs, FIXED_FALLS, DRAFT.meals, DRAFT.night, FIXED_TABLETS, DRAFT.told, FIXED_VIEW],
      },
    },
    {
      id: "file",
      label: "Before it goes on file",
      title: "Before it goes on her record.",
      task: "Before the summary goes on her record, what do you do?",
      view: "reply",
      choose: {
        stem: "What do you do?",
        options: [
          { text: "File it: it used my judgement this time.", why: "A draft is not checked until you have read every line of it." },
          { text: "Read every line against my notes, then sign it.", right: true, why: "Read the whole new draft against your visit notes and your judgement. Then it goes on her record under your name, showing how you reached your view." },
          { text: "Send it to her daughter to approve first.", why: "The judgement is yours. She must be given a written copy, and others get one if she asks (Care Act 2014, section 12)." },
        ],
      },
    },
  ],
};

export const FLUENT_MODULE_342: ModuleManifest = {
  n: 342,
  slug: "think-first-then-draft",
  title: "Think first, then draft",
  minutes: 25,
  course: "ai-fluent",
  keyCards: [6],
  promise: "Use AI for assessments and case notes without handing over your judgement: yours written first, the person's words kept, and every risk as it is.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no council of this name. */
  sim: { company: "Brackenmoor Council", recents: ["Team rota", "Mileage claim", "Supervision dates", "Holiday request"] },
  practiseLine: "1 draft summary, then 5 checks",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 25 minutes",
      heading: "Think first, then draft.",
      lead: "Your AI can turn your notes into a clear assessment or case note. It can also make a judgement that is not yours, make a risk sound smaller, and turn someone's view into a fact. Write your own judgement first, then check every line of the draft against it and your notes.",
      note: "By the end you will have checked a draft assessment from {{tool}}, and found what would have gone on someone's record wrong.",
      cta: "See where it slips",
    },
    {
      kind: "cards",
      eyebrow: "Learn · where it slips",
      heading: "Three slips that change a record.",
      lead: "Each one reads like a professional write-up.",
      cards: [
        { title: "A judgement that is not yours", tag: "Added", tint: "crit", body: "It reaches a conclusion you did not reach, sometimes the opposite of yours." },
        { title: "A risk made smaller", tag: "Softened", tint: "crit", body: "Falls become \"unsteadiness\". The risk is still there; the record hides it." },
        { title: "A view as a fact", tag: "Whose words?", tint: "warn", body: "One person's view loses its \"she said\" and reads as a fact." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · think first",
      heading: "Your judgement first. Their words kept.",
      lead: "Before the AI drafts anything.",
      cards: [
        { title: "Write your judgement down", tag: "Before the draft", tint: "ok", body: "Your view, and how you reached it, in your own words, before the AI drafts. Then the draft is checked against it." },
        { title: "What they want", tag: "In their words", tint: "ok", body: "What the person wants matters as much as the risks. Their own words go in, marked as theirs." },
        { title: "Every view, as that person's", tag: "Never a fact", tint: "warn", body: "\"Her daughter said...\" stays her daughter's. Nobody's view becomes a fact because the AI wrote it smoothly." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · danger first",
      heading: "Danger first. The draft comes after.",
      lead: "No draft before a person is safe.",
      cards: [
        { title: "Any sign of danger", tag: "Now", tint: "crit", body: "If anything suggests a person is in danger, follow your company's safeguarding procedure now. Never a draft first." },
        { title: "Risks acted on", tag: "Who, and when", tint: "warn", body: "A risk such as falls is reported to the right person first, and the record says who was told, and when." },
        { title: "A line that changes a life", tag: "Never the AI's", tint: "crit", body: "\"Not safe to live alone\" can change where someone lives. That judgement is the professional's, never the AI's." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · the standards",
      heading: "The standard for social workers in England.",
      lead: "Other professions have their own regulator and standards.",
      cards: [
        { title: "How you reached it", tag: "Social Work England 3.11", tint: "ok", body: "Under \"As a social worker, I will:\", standard 3.11 reads: \"Maintain clear, accurate, legible and up to date records, documenting how I arrive at my decisions.\"", sources: [SWE] },
        { title: "Danger, quickly", tag: "Social Work England 3.12", tint: "crit", body: "Standard 3.12 reads: \"Use my assessment skills to respond quickly to dangerous situations and take any necessary protective action.\"", sources: [SWE] },
        { title: "Never a false record", tag: "Social Work England 5.3", tint: "warn", body: "Under \"As a social worker, I will not:\", standard 5.3 reads: \"Falsify records or condone this by others.\" A record the AI wrote and you signed is yours.", sources: [SWE] },
        { title: "Her copy", tag: "Care Act 2014, section 12", body: "The Care Act 2014 is law, for England. Section 12 says the local authority must give a written record of a needs assessment to the adult it is about, and to her carer or anyone else if she asks.", sources: [CARE_ACT_12] },
      ],
    },
    {
      kind: "toolFacts",
      eyebrow: "Learn · in your tool",
      heading: "Your notes in your tool.",
      lead: "What each maker's own pages say about reading files, such as typed visit notes. Tap another tool to compare.",
      topics: ["files"],
      note: "Each line says the kind of plan that has it, and where we checked. Your company may have switched some of it off: ask your manager or IT team.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "Turning your notes and your judgement into clear sentences, in a set layout." },
        { title: "Never trust it with", tint: "crit", body: "A judgement or a conclusion. How big a risk is. Whose view is a fact. Anything about danger." },
        { title: "Who signs it off", tint: "I", body: "You. Your judgement is written first, every line is checked against your notes, and the record shows how you reached it." },
      ],
      note: "Keep this card. The test is the same every time: is this my judgement, and is each person's view theirs?",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "On a visit, a man tells you his son takes his pension each week and shouts at him if he asks for it.",
          stem: "What comes first?",
          options: ["Note it, and draft the assessment tonight.", "Ask the AI how serious it sounds.", "Your safeguarding procedure, now."],
          answer: 2,
          why: "Any sign of danger to a person means your company's safeguarding procedure first, never a draft.",
        },
        {
          kind: "choose",
          scenario: "The draft says: \"He cannot manage his money.\" Your notes say he pays three bills a month by phone, with help from a neighbour.",
          stem: "What do you do?",
          options: ["Take it out; write what you saw.", "Keep it: help means he cannot.", "Soften it to \"may struggle\"."],
          answer: 0,
          why: "That is a conclusion your notes do not support. Write what you saw and heard, and keep the judgement yours.",
        },
        {
          kind: "choose",
          scenario: "A neighbour told you: \"She never leaves the house.\" The draft says: \"She is housebound.\"",
          stem: "What goes in the record?",
          options: ["She is housebound, as the draft says.", "What was said, marked as the neighbour's.", "Nothing: a neighbour's view is hearsay."],
          answer: 1,
          why: "A view stays that person's view. Write what the neighbour said, marked as the neighbour's.",
        },
        {
          kind: "choose",
          scenario: "You are back at your desk after a visit, about to ask the AI for a draft.",
          stem: "What do you write down first?",
          options: ["Nothing: let it suggest a view first.", "My judgement, and how I got there.", "Only the risks, for the AI to weigh."],
          answer: 1,
          why: "Your judgement goes down first, in your words, so the draft is checked against it, not the other way round.",
        },
        {
          kind: "choose",
          scenario: "Your notes say \"three falls in six weeks\", already reported. The draft says \"some unsteadiness on her feet\".",
          stem: "What do you do?",
          options: ["Put back: three falls in six weeks.", "Keep it: it sounds less alarming.", "Add \"possibly\" before it, to be safe."],
          answer: 0,
          why: "A risk is recorded as it is. Three falls in six weeks, and who was told.",
        },
      ],
    },
  },
};
