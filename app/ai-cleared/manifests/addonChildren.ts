import type { ModuleManifest, ProveItem, SpotPractise } from "../engine/types";

/* Add-on · I work with children or pupils. Optional, and it does not count
 * towards the certificate: the account rule for pupils' details, two real
 * traps, one short practice (a class newsletter with one sentence that
 * shares a child's health need with every family), then three questions.
 * A worry about a child is never an item to sort or check later: it goes to
 * the setting's own safeguarding lead and policy, now. No helpline, phone
 * number or charity is named, by rule. The account rule is ours; outside
 * bodies are linked only where they are quoted. Every person and place is
 * invented. Sources checked 16 December 2026:
 * https://www.gov.uk/government/publications/generative-artificial-intelligence-in-education/generative-artificial-intelligence-ai-in-education
 *   (Department for Education, Generative AI in education, updated
 *   12 August 2025: guidance for schools and colleges in England, not law)
 * https://www.gov.uk/government/publications/keeping-children-safe-in-education--2/part-one-overview-for-all-staff
 *   (Department for Education, Keeping children safe in education 2026,
 *   part one, overview for all staff, in force 1 September 2026: statutory
 *   guidance for schools and colleges in England) */

const DFE_AI = { label: "Department for Education: generative AI in education (guidance for England)", href: "https://www.gov.uk/government/publications/generative-artificial-intelligence-in-education/generative-artificial-intelligence-ai-in-education" };
const KCSIE = { label: "Department for Education: Keeping children safe in education 2026, part one for all staff (statutory guidance for schools and colleges in England)", href: "https://www.gov.uk/government/publications/keeping-children-safe-in-education--2/part-one-overview-for-all-staff" };

const NEWSLETTER_CHECK: SpotPractise = {
  kind: "spot",
  firm: "Fernhollow Primary School",
  task: "This is Fernhollow Primary School's account, and your school allows pupil notes, health needs included, in it. You asked {{tool}} to turn your trip notes into the Year 4 newsletter that goes to every family. One sentence shares something about one child that is not for everyone. Click it.",
  prompt: "Turn these trip notes into a short newsletter for every Year 4 family.",
  sentences: [
    "Year 4 visit the Harbury Museum on Thursday 14 January.",
    "The coach leaves at 9:00, so please be at school by 8:45.",
    "Pupils need a packed lunch, a coat and a named water bottle.",
    "Thank you to every family who has returned the consent form.",
    "Ellie M. will have her EpiPen with her, as her nut allergy is severe.",
  ],
  errorIndex: 4,
  find: "the line that is not for every family",
  why: "A child's name and her health need, sent to every family. That stays with the staff, the trip leader and her parents, as the notes say. The newsletter can ask families not to pack nuts without naming anyone.",
  material: {
    title: "Trip notes, Year 4",
    kind: "Notes",
    sections: [
      {
        heading: "Harbury Museum trip",
        paragraphs: [
          { text: "Thursday 14 January. Coach leaves 9:00; pupils in by 8:45." },
          { text: "Packed lunch, coat, named water bottle." },
          { text: "Medical, staff only: Ellie Marsh, severe nut allergy. Her EpiPen goes with Mrs Okafor." },
          { text: "Consent forms: 26 of 28 returned." },
        ],
      },
    ],
  },
};

const PROVE: ProveItem[] = [
  {
    kind: "choose",
    scenario: "You want an AI tool to help write end-of-term reports, with pupils' names in them.",
    stem: "Which account can they go in?",
    options: ["The company one, if your company allows them.", "Your personal one, with first names only.", "Either one, as long as you delete the chat after."],
    answer: 0,
    why: "A personal account gets nothing from work, first names or not. The company account, if your company allows pupils' reports in it. For schools and colleges in England, the Department for Education's guidance also recommends leaving personal data out of AI tools.",
  },
  {
    kind: "choose",
    scenario: "At lunch a pupil tells you something that worries you.",
    stem: "What do you do?",
    options: ["Act now: follow your setting's safeguarding policy.", "Ask an AI tool to help you write it up first.", "Note it, and raise it at the next staff meeting."],
    answer: 0,
    why: "A worry about a child is acted on now, through your setting's safeguarding lead and policy. It is never a job for an AI tool, or for later.",
  },
  {
    kind: "choose",
    stem: "Which of these can go in a newsletter to every family?",
    options: ["The trip date and what to bring.", "Which pupil needs an EpiPen, and why.", "The names of families yet to send forms."],
    answer: 0,
    why: "Only the trip details are for everyone. A pupil's health need, or a family's late form, stays with the staff and that family.",
  },
];

export const ADDON_CHILDREN: ModuleManifest = {
  n: 25,
  slug: "children-and-pupils",
  title: "Children and pupils",
  minutes: 7,
  promise: "Keep pupils' details in the right account, check what an AI tool writes about them before it goes out, and act on a worry about a child now, through your setting's safeguarding lead.",
  addon: { task: "I work with children or pupils" },
  shuffleOptions: true,
  passMark: 2,
  learn: [
    {
      kind: "intro",
      eyebrow: "Add-on · about 7 minutes · optional",
      heading: "Pupils' work, reports, notes and letters home.",
      lead: "If you work with children, an AI tool can help with the paperwork. Children's details need great care, and a worry about a child is never a job for an AI tool. The account rule for pupils, two traps, then a newsletter to check.",
      note: "This add-on is optional, and it does not count towards your certificate.",
      cta: "Start",
    },
    {
      kind: "cards",
      eyebrow: "Learn · the account rule",
      heading: "Which account pupils' details can go in",
      lead: "The same rule as the course, with pupils in it.",
      cards: [
        { title: "Your personal account", tint: "R", body: "Nothing from work, ever: not a pupil's name, work, report or photo." },
        { title: "The account your company gave you", tint: "warn", body: "Pupils' details, health and special educational needs included, only if your setting says so." },
        { title: "Not sure which?", tint: "warn", body: "Treat it as personal, and ask {{firm.contact}}." },
      ],
      note: "For schools and colleges in England, the Department for Education's guidance goes further: “It is recommended that personal data is not used in generative AI tools.” Elsewhere in the UK, follow your own setting's policy.",
      noteSources: [DFE_AI],
    },
    {
      kind: "cards",
      eyebrow: "Learn · trap one",
      heading: "A letter that says too much",
      lead: "An AI tool writes a newsletter or a report from your notes. It uses everything you gave it, including what was only for the staff.",
      cards: [
        { title: "What can slip through", tint: "R", body: "A child's name with a health need, a family matter, a special educational need, a photo. In a letter to every family, one line is enough." },
        { title: "Pupils' own work", tint: "I", body: "The same guidance, for England, says schools and colleges must not let pupils' original work be used to train AI models unless they have permission or an exception to copyright applies.", sources: [DFE_AI] },
        { title: "The habit", tint: "ok", body: "Read anything an AI tool writes about pupils before it goes out, and take out what is not for everyone." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · trap two",
      heading: "A worry about a child",
      lead: "Sometimes a child says or shows something that worries you. That is never an item to sort, summarise or check later.",
      cards: [
        { title: "Act on it now", tint: "R", body: "Keeping children safe in education, the Department for Education's statutory guidance for schools and colleges in England, tells all staff to act immediately on any concern about a child, and not to delay.", sources: [KCSIE] },
        { title: "Who to tell", tint: "warn", body: "The same guidance, for England, says to follow your school or college's child protection policy and report concerns to the designated safeguarding lead or their deputy without delay.", sources: [KCSIE] },
        { title: "Not a job for AI", tint: "ok", body: "Do not type it into an AI tool to write it up, or to work out what it means, first. Your setting's safeguarding lead decides what happens next." },
      ],
      note: "Wherever you work in the UK, follow your own setting's safeguarding lead and policy.",
    },
  ],
  tracks: {
    general: { practise: NEWSLETTER_CHECK, prove: PROVE },
  },
};
