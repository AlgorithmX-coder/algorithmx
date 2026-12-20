import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, job module 317 · What changed, and does it touch us?
 * Picked by "I keep up with new rules". The lasting skill: let the tool find
 * what may have changed, then ask four questions of every item, on the
 * source itself: is it law yet, where is it law, is it new, and who owns the
 * policy it touches.
 *
 * Practise: the tool's monthly digest of six updates, and what each link
 * showed when you opened it. Three faults are planted: a Bill presented as
 * law, a change that is law only in Scotland (its name lost "(Scotland)" in
 * the digest) for a company that works and sells only in England, and a change in
 * force since 2022 called new (the digest dropped the year). The last check
 * is what to do before the digest goes anywhere.
 *
 * The data rule (15 December): the scene gives the tool only the kind of
 * work and where the company works, nothing confidential. A Prove item says
 * the company's own policies go only into the account the company gave you.
 *
 * Every update in the practice is invented, and the practice says so on
 * screen. On 16 December 2026 a title search of legislation.gov.uk (plain
 * fetch) found no legislation with any of these names: "Workplace Ladders",
 * "Workshop Lighting", "Trade Waste Collection", "Mezzanines", "Racking"
 * (only EU decisions on cylinder racks) and "Hand Tools" (only EU and 1948
 * orders on hand tools). A web search finds no company "Tollerby Fixings".
 *
 * Source, read in full on 16 December 2026 with a plain fetch (HTTP 200).
 * Two tests: who it is written for, and whether it is law, a standard or
 * guidance. legislation.gov.uk, "Understanding Legislation". Written for
 * anyone reading legislation on the site. It is an explanation of how
 * legislation works, not law and not guidance on what to do. The site's
 * About us page says it "is managed by The National Archives on behalf of HM
 * Government". Quoted or closely followed:
 * "An Act is a Bill that has been approved by both the House of Commons and
 * the House of Lords and been given Royal Assent by the Monarch."
 * "The term 'extent' when used in legislation refers to the jurisdiction(s)
 * for which it is law. Thus, the extent may be the whole of the UK or one or
 * more of the three jurisdictions within the UK: England and Wales; Scotland;
 * and Northern Ireland."; "a UK extent is E+W+S+NI and a GB extent is E+W+S".
 * "An Act may come into force immediately, on a specific future date, or in
 * stages. You can find out when an Act is due to come into force by looking
 * at a section of the Act itself, headed 'Commencement' - this is among the
 * very last sections of an Act." (the page's own dash, written here as a
 * hyphen)
 * On extent, the same page: it "may denote a limited territorial
 * application within a wider technical extent. For example, the extent of
 * the legislation may be 'England and Wales' but it only applies to Wales."
 * On changes by Statutory Instrument: "Future changes to the law happen
 * through the passing of another Act or delegated legislation (e.g.
 * secondary legislation such as Statutory Instruments). The change, or
 * amendment, can itself be subject to coming into force immediately, on a
 * specific future date, or in stages."
 * "If the primary legislation on legislation.gov.uk has any unapplied
 * effects, we flag them in the 'Changes to Legislation' banner on the
 * website."; "We aim to incorporate new amendments into the text of the
 * legislation within three months of those amendments coming into force."
 * Everything else (the four questions, the watch list, who owns a policy)
 * is our own teaching and carries no official link. */

export const COMPANY = "Tollerby Fixings";
/* Updates in the digest, the number it says apply, and the true numbers
 * once the three faults are fixed. */
export const UPDATES = 6;
export const APPLY_SAID = 6;
export const APPLY_TRUE = 3;

export const PROMPT = "What changed in UK law this month, December 2026, that touches a manufacturer working and selling only in England? For each change, say what it is, when it starts, and give the link.";

/* The tool's digest. Three faults: 2 is a Bill, 3 is law only in Scotland,
 * and 5 has been in force since 2022. Every other line is right, and every
 * fact in it that is not a fault can be found in the sources tab. */
export const DIGEST_HEAD = `${UPDATES} changes this month. All ${APPLY_SAID} apply to us.`;
export const DIGEST_LINES = [
  { key: "d-1", text: "1 Ladder inspection records: new regulations, in force 6 April 2027. Applies to us." },
  { key: "d-2", text: "2 Workshop lighting standards: new duty, in force 6 April 2027. Applies to us." },
  { key: "d-3", text: "3 Trade waste collection records: new regulations, in force 1 March 2027. Applies to us." },
  { key: "d-4", text: "4 Mezzanine load notices: new regulations, in force 1 June 2027. Applies to us." },
  { key: "d-5", text: "5 Hand tool storage: new regulations, in force 1 October. Applies to us." },
  { key: "d-6", text: "6 Racking inspection labels: new regulations, in force 1 July 2027. Applies to us." },
];

/* What each link showed when you opened it. */
export const SOURCE_LINES = [
  { key: "s-1", text: "1. The Workplace Ladders (Inspection Records) Regulations 2026. UK Statutory Instrument, made 1 December 2026. Extent: E+W+S. Applies in England, Wales and Scotland. In force 6 April 2027." },
  { key: "s-2", text: "2. Workshop Lighting (Standards) Bill. Second reading in the House of Commons, 2 December 2026. Clause 9: would come into force on 6 April 2027 if passed." },
  { key: "s-3", text: "3. The Trade Waste (Collection Records) (Scotland) Regulations 2026. Scottish Statutory Instrument, made 4 December 2026. Extent: S. Applies in Scotland. In force 1 March 2027." },
  { key: "s-4", text: "4. The Workplace Mezzanines (Load Notices) Regulations 2026. UK Statutory Instrument, made 8 December 2026. Extent: E+W+S. Applies in England, Wales and Scotland. In force 1 June 2027." },
  { key: "s-5", text: "5. The Workplace Hand Tools (Storage) Regulations 2022. UK Statutory Instrument, made 14 March 2022. Extent: E+W+S. Applies in England, Wales and Scotland. In force 1 October 2022." },
  { key: "s-6", text: "6. The Workplace Racking (Inspection Labels) Regulations 2026. UK Statutory Instrument, made 3 December 2026. Extent: E+W+S. Applies in England, Wales and Scotland. In force 1 July 2027." },
];

/* The fix, and the corrected digest. It keeps every line that was right,
 * word for word, and changes only the three faults (a test checks this). */
export const FIX_ASK = "Three fixes, and change nothing else. 2 is a Bill, not yet law: put it on a watch list. 3 is law in Scotland only, and we work and sell only in England. 5 has been in force since 1 October 2022, so it is not new.";
const digestText = (key: string) => DIGEST_LINES.find((l) => l.key === key)!.text;
export const CORRECTED_HEAD = `${UPDATES} updates: ${APPLY_TRUE} apply to us, 1 to watch, 1 Scotland only, 1 not new.`;
export const CORRECTED_LINES = [
  CORRECTED_HEAD,
  digestText("d-1"),
  "2 Workshop lighting standards: a Bill, not yet law. If passed, in force 6 April 2027. To watch.",
  "3 Trade waste collection records: law in Scotland only, and we work and sell only in England. Not for us.",
  digestText("d-4"),
  "5 Hand tool storage: in force since 1 October 2022. Not new.",
  digestText("d-6"),
];

const RIGHT_NEXT = "Fix the three, put the Bill on a watch list, and send each that applies to whoever owns the policy it touches.";

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  title: "Monthly digest, December",
  task: "Check the digest before it goes to anyone. What each link showed is in the other tab. Every update here is invented for practice.",
  scene: `You keep the compliance register at ${COMPANY}, a manufacturer that works and sells only in England. Each month you ask {{tool}} what changed. You gave it only the kind of work you do and where, nothing confidential, then opened every link it gave.`,
  prompt: PROMPT,
  docs: [
    {
      id: "reply",
      tab: "The digest",
      kind: "reply",
      title: "The digest",
      lines: [{ text: DIGEST_HEAD, h: true }, ...DIGEST_LINES],
    },
    {
      id: "sources",
      tab: "What each link showed",
      kind: "doc",
      title: "What each link showed",
      meta: "Opened by you on Monday 14 December 2026, one link for each change. Practice file: every update here is invented",
      lines: [{ text: "The six links in the digest", h: true }, ...SOURCE_LINES],
    },
  ],
  steps: [
    {
      id: "final",
      label: "Is it law yet?",
      title: "Is every change already law?",
      task: "Click the line in the digest that calls something law when its source says it is not law yet.",
      view: "reply",
      pick: {
        doc: "reply",
        right: ["d-2"],
        hint: "Put each line next to what its link showed. Which one is still a Bill?",
        wrong: { "d-1": "That one is made: a UK Statutory Instrument, in force 6 April 2027." },
      },
      found: "Found it: 2 is a Bill, not yet law.",
      missed: "It was line 2.",
      why: "The source is a Bill at second reading. Its date applies only if it is passed. The digest dropped 'if passed' and made a proposal look like a duty.",
    },
    {
      id: "where",
      label: "Where it is law",
      title: "Is every change law where you work?",
      task: "Click what the link showed for the change that is not law where your company works.",
      view: "sources",
      pick: {
        doc: "sources",
        right: ["s-3"],
        hint: "Read the extent on each source, and remember where your company works.",
        wrong: {
          "s-4": "E+W+S includes England. Look for an extent that does not.",
          "s-2": "That one is a Bill: the first check. Look at the extents.",
        },
      },
      found: "Found it: 3 is law in Scotland only.",
      missed: "It was source 3.",
      why: "Its extent is S, and its full name says '(Scotland)'. The digest shortened the name and lost that. Your company works and sells only in England, so it does not touch you.",
    },
    {
      id: "new",
      label: "Is it new?",
      title: "Is every change new this month?",
      task: "Click the line in the digest that is not new at all.",
      view: "reply",
      pick: {
        doc: "reply",
        right: ["d-5"],
        hint: "Read the year on each date. One line has none.",
        wrong: { "d-6": "That one is new: made 3 December 2026, in force 1 July 2027." },
      },
      found: "Found it: 5 has been in force since 2022.",
      missed: "It was line 5.",
      why: `'In force 1 October' has no year. The source says 1 October 2022. With 2 a Bill and 3 law only in Scotland, the digest's ${APPLY_SAID} changes that apply are really ${APPLY_TRUE}: 1, 4 and 6.`,
    },
    {
      id: "next",
      label: "What next",
      title: "The rest checks out. What now?",
      task: "Choose what you do before the digest goes anywhere.",
      view: "reply",
      choose: {
        stem: "What do you do next?",
        options: [
          {
            text: "Ask {{tool}} to check its own digest again, line by line, and send it round once it says it is right.",
            why: "Asking it again is not a check. It called a Bill law once, and only the source shows that.",
          },
          {
            text: RIGHT_NEXT,
            right: true,
            why: `Corrected, it keeps the three lines it had right, word for word. Instead of ${APPLY_SAID} changes that apply there are ${APPLY_TRUE}. The Bill goes on a watch list, and each of the ${APPLY_TRUE} goes to the person who decides what it means for their policy.`,
          },
          {
            text: "Send the digest to every manager as it is, so each can decide what applies to them.",
            why: `It says all ${APPLY_SAID} apply. Only ${APPLY_TRUE} do, and managers would start work on a Bill, a Scottish change and one from 2022.`,
          },
        ],
      },
      follow: { you: FIX_ASK, reply: CORRECTED_LINES },
    },
  ],
};

const UNDERSTANDING = { label: "legislation.gov.uk, Understanding Legislation", href: "https://www.legislation.gov.uk/understanding-legislation" };

export const FLUENT_MODULE_317: ModuleManifest = {
  n: 317,
  slug: "what-changed",
  title: "What changed, and does it touch us?",
  minutes: 25,
  course: "ai-fluent",
  keyCards: [4],
  promise: "Follow new rules without chasing rumours.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no "Tollerby Fixings". */
  sim: { company: COMPANY, recents: ["Policy owners, list", "Consultation, summary", "Supplier code, changes", "Register, tidy-up"] },
  practiseLine: "1 monthly digest, then 4 checks",
  quickRef: "Four questions on every update, on the source itself: is it law yet, where it applies, since when, and who owns the policy it touches.",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 25 minutes",
      heading: "It finds what changed in seconds. It can also call a Bill the law.",
      lead: "Ask AI what changed this month and it can search and list updates in seconds, each with a link. It can also present a Bill as law, miss that a change is law only in Scotland, and call something from 2022 new.",
      note: "By the end you will have checked a monthly digest in {{tool}} and found three faults.",
      cta: "Start with the official site",
    },
    {
      kind: "cards",
      eyebrow: "Learn · what the official site says",
      heading: "Is it law, where, and from when?",
      lead: "legislation.gov.uk is managed by The National Archives on behalf of HM Government. Its page Understanding Legislation explains how legislation works, for anyone reading it there. It is an explanation, not law and not guidance.",
      cards: [
        {
          title: "A Bill is not yet law",
          tag: "Status",
          tint: "crit",
          body: "An Act, the page says, is a Bill that has been approved by both the House of Commons and the House of Lords and been given Royal Assent by the Monarch.",
          sources: [UNDERSTANDING],
        },
        {
          title: "Where it is law",
          tag: "Extent",
          tint: "warn",
          body: "Extent refers to the jurisdictions for which it is law: the whole of the UK, or one or more of England and Wales; Scotland; and Northern Ireland. A GB extent is E+W+S. It can be wider than where it applies: the page's own example is an extent of 'England and Wales' that only applies to Wales.",
          sources: [UNDERSTANDING],
        },
        {
          title: "When it starts",
          tag: "In force",
          tint: "I",
          body: "An Act may come into force immediately, on a specific future date, or in stages; its section headed 'Commencement' says when. A change made by a Statutory Instrument can also start immediately, on a later date, or in stages.",
          sources: [UNDERSTANDING],
        },
        {
          title: "The text can lag",
          tag: "Revised",
          body: "The site aims to add new amendments to the text within three months of them coming into force. For Acts, changes not yet added show in a 'Changes to Legislation' banner.",
          sources: [UNDERSTANDING],
        },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · four questions",
      heading: "Ask them of the source, not the summary.",
      lead: "Four questions for every update, every month. Open the link and answer them from what it shows.",
      cards: [
        { title: "Is it law yet?", tag: "Status", tint: "crit", body: "A Bill, a consultation or a draft is not law yet. Put it on a watch list, with a date to look again." },
        { title: "Where is it law?", tag: "Extent", tint: "warn", body: "Check the extent, and where it says it applies, against where your company works. A summary can drop '(Scotland)' from a name." },
        { title: "Is it new?", tag: "Dates", tint: "I", body: "Read the year. 'In force 1 October' could be any October, and an old change is not news." },
        { title: "Who owns it?", tag: "Next step", tint: "ok", body: "What a change means for a policy is for whoever owns that policy. The digest is where their work starts." },
      ],
    },
    {
      kind: "toolFacts",
      eyebrow: "Learn · in your tool",
      heading: "Let it run the search for you.",
      lead: "A scheduled task can run the same search again, as often as your tool allows. Check every run with the same four questions. What each maker's own pages say. Tap another tool to compare.",
      topics: ["schedule"],
      note: "You may not have this yet: it depends on your plan, and your company can switch it off. Ask your manager or IT team.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "A first list of what may have changed, with a link for each. A draft digest, to check." },
        { title: "Never trust it with", tint: "crit", body: "Its word that something is law, where, or since when. A link you have not opened." },
        { title: "Who signs it off", tint: "I", body: "You, for the digest you send. What a change means for a policy: whoever owns that policy." },
      ],
      note: "Keep this card. Four questions, on the source itself: is it law yet, where it applies, since when, and who owns it.",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "The digest says a new duty starts in April. Its link shows a Bill at second reading.",
          stem: "Is it law yet?",
          options: ["No: a Bill is not law.", "Yes, from April on.", "Yes: it has a date set."],
          answer: 0,
          why: "A Bill becomes an Act when both Houses approve it and it has Royal Assent. Put it on a watch list.",
        },
        {
          kind: "choose",
          scenario: "Your company works and sells only in England. An update's extent is S, Scotland only.",
          stem: "Does it touch you?",
          options: ["Yes: it is UK news.", "Not where you work.", "Yes, from next year."],
          answer: 1,
          why: "Extent says where it is law. S is Scotland only, so it does not touch a company that works and sells only in England.",
        },
        {
          kind: "choose",
          scenario: "The digest calls a change new: 'in force 1 October'. Its link says 1 October 2022.",
          stem: "What do you do?",
          options: ["Log it as new.", "Mark it not new.", "Ask the tool again."],
          answer: 1,
          why: "A date with no year proves nothing. The source says 2022, so it is not a change this month.",
        },
        {
          kind: "choose",
          scenario: "A link in the digest opens a page that says something else.",
          stem: "What do you do?",
          options: ["Trust the digest's summary.", "Find it on the official site.", "Delete the link, keep the line."],
          answer: 1,
          why: "A line with no source you can open is not a finding. Look it up on the official site, or take it out.",
        },
        {
          kind: "choose",
          scenario: "To see which policies a change touches, you want to give the tool your company's policies. You are on your personal account.",
          stem: "What do you do?",
          options: ["Paste them in anyway.", "Use the company account.", "Paste in half of them."],
          answer: 1,
          why: "Company policies are work data. They go only into the account your company gave you, never a personal one.",
        },
      ],
    },
  },
};
