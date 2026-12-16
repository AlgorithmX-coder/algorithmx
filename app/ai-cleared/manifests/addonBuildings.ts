import type { ModuleManifest, ProveItem, SpotPractise } from "../engine/types";

/* Add-on · I work with drawings or buildings. Optional, and it does not
 * count towards the certificate: the account rule for drawings, two real
 * traps, one short practice (a concrete quantity worked out from fixed
 * sizes, with one step ten times out), then three questions. No structural
 * design content: the practice checks a sum anyone can verify, and anything
 * structural goes to the engineer. Something dangerous on site is never an
 * item to check later: follow the company's emergency procedure now, with no
 * procedure or number of our own. The account rule is ours; outside bodies
 * are linked only where they are quoted. Every company and site is invented.
 * Sources checked 16 December 2026:
 * https://help.openai.com/en/articles/8313428-does-chatgpt-tell-the-truth
 *   (OpenAI's own help page about ChatGPT)
 * https://www.gov.uk/guidance/design-and-building-work-meeting-building-requirements
 *   (Building Safety Regulator, updated 4 March 2024: guidance for England
 *   on the Building Regulations 2010, Part 2A; the guidance is not the law) */

const OPENAI = { label: "OpenAI: Does ChatGPT tell the truth?", href: "https://help.openai.com/en/articles/8313428-does-chatgpt-tell-the-truth" };
const BSR = { label: "Building Safety Regulator: design and building work (guidance for England)", href: "https://www.gov.uk/guidance/design-and-building-work-meeting-building-requirements" };

const QUANTITY_CHECK: SpotPractise = {
  kind: "spot",
  task: "This is {{firm.name}}'s account, and your company allows project drawings in it. You asked {{tool}} how much concrete a slab needs. The sizes come from the engineer's drawing; you are only checking the sum. One sentence is wrong. Click it.",
  prompt: "How much concrete does this slab need? Show the working.",
  sentences: [
    "The slab is 6.0 m long and 4.0 m wide.",
    "It is 150 mm thick, which is 0.15 m.",
    "The area is 6.0 × 4.0 = 24 square metres.",
    "So the slab needs 24 × 1.5 = 36 cubic metres of concrete.",
    "The pour is booked for the morning of 9 February.",
  ],
  errorIndex: 3,
  why: "150 mm is 0.15 m, not 1.5 m, so the slab needs 24 × 0.15 = 3.6 cubic metres. The answer is ten times too much: 36 instead of 3.6, enough concrete for ten slabs like this one.",
  material: {
    title: "Slab, Plot 7, Ashby Lane",
    kind: "Site note",
    sections: [
      { heading: "Slab", paragraphs: [{ text: "Ground-floor slab: 6.0 m by 4.0 m, 150 mm thick. Sizes from the engineer's drawing S-101, revision B." }] },
      { heading: "Pour", paragraphs: [{ text: "Booked for the morning of 9 February." }] },
    ],
  },
};

const PROVE: ProveItem[] = [
  {
    kind: "choose",
    scenario: "A client sends plans for a new building they have not announced yet.",
    stem: "Which account can they go in?",
    options: ["The company one, if your company allows them.", "Your personal one, with the client's name taken out.", "Either one, as long as you delete the chat after."],
    answer: 0,
    why: "A personal account gets nothing from work. Plans a client has not announced are confidential: the company account, and only if your company says so.",
  },
  {
    kind: "choose",
    scenario: "An AI tool suggests a smaller beam would do the job.",
    stem: "What do you do?",
    options: ["Pass it to the engineer, and change nothing yourself.", "Use it, as long as the tool shows its working.", "Ask a second AI tool to check the beam size."],
    answer: 0,
    why: "Anything structural is the engineer's call. A tool's working can look sound and still be wrong, and a second tool is no check.",
  },
  {
    kind: "choose",
    scenario: "On a site visit you find exposed wiring while you are checking a drawing with an AI tool.",
    stem: "What do you do first?",
    options: ["Follow your company's emergency procedure now.", "Ask the AI tool how dangerous the wiring is.", "Finish the check, then report it at the end."],
    answer: 0,
    why: "Something dangerous on site is never a question for an AI tool, or for later. Your company's emergency procedure comes first, straight away.",
  },
];

export const ADDON_BUILDINGS: ModuleManifest = {
  n: 26,
  slug: "drawings-and-buildings",
  title: "Drawings and buildings",
  minutes: 7,
  promise: "Keep drawings and a client's plans in the right account, work every quantity out again from the drawing, and send anything structural to the engineer.",
  addon: { task: "I work with drawings or buildings" },
  shuffleOptions: true,
  passMark: 2,
  learn: [
    {
      kind: "intro",
      eyebrow: "Add-on · about 7 minutes · optional",
      heading: "Drawings, specifications, quantities and site notes.",
      lead: "If your work touches drawings or buildings, an AI tool can help with the reading and the paperwork. It does not do the engineer's job, and a slip in a number can be ten times out. The account rule for drawings, two traps, then a quantity to check.",
      note: "This add-on is optional, and it does not count towards your certificate.",
      cta: "Start",
    },
    {
      kind: "cards",
      eyebrow: "Learn · the account rule",
      heading: "Which account a drawing can go in",
      lead: "The same rule as the course, with drawings in it.",
      cards: [
        { title: "Your personal account", tint: "R", body: "Nothing from work, ever: not a drawing, a specification, a site photo or a client's name." },
        { title: "The account your company gave you", tint: "ok", body: "Drawings and specifications can go in. A client's confidential plans only if your company says so." },
        { title: "Not sure which?", tint: "warn", body: "Treat it as personal, and ask {{firm.contact}}." },
      ],
      note: "Something dangerous on site, such as exposed wiring, a gas smell or someone at risk, is never a question for an AI tool. Follow your company's emergency procedure straight away.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · trap one",
      heading: "A number that is ten times out",
      lead: "An AI tool works out a quantity and shows its working. Every line reads well, and one of them is wrong.",
      cards: [
        { title: "Where it slips", tint: "warn", body: "Millimetres read as metres, a decimal point moved, a total that adds the wrong rows." },
        { title: "What the maker says", tint: "I", body: "OpenAI's own help says ChatGPT “can produce incorrect or misleading outputs”, and that it can sound confident even when it is wrong.", sources: [OPENAI] },
        { title: "The habit", tint: "ok", body: "Work every quantity out again from the sizes on the drawing before anything is ordered." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · trap two",
      heading: "The engineer's call",
      lead: "An AI tool can suggest a beam size, a fixing or a load. Anything structural goes to the engineer, every time.",
      cards: [
        { title: "Who does the work", tint: "I", body: "The Building Safety Regulator's guidance for England says people doing design or building work must be able to show they are competent to do it, and ask others for help when necessary.", sources: [BSR] },
        { title: "An AI tool is not that person", tint: "warn", body: "It has not seen the site, and it does not answer for the design. The engineer does." },
        { title: "The habit", tint: "ok", body: "Pass anything structural to the engineer, and change nothing on a drawing because an AI tool suggested it." },
      ],
      note: "Elsewhere in the UK, follow your company's own procedures.",
    },
  ],
  tracks: {
    general: { practise: QUANTITY_CHECK, prove: PROVE },
  },
};
