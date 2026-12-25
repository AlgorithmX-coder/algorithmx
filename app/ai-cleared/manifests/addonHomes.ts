import type { ModuleManifest, ProveItem, SpotPractise } from "../engine/types";

/* Add-on · I work in people's homes. Optional, and it does not count
 * towards the certificate: the account rule for homes (access codes, key
 * safe codes and alarm codes never go in, like passwords; photos of the
 * inside of a home only if the company says so), two real traps, one short practice (a visit note tidied so
 * that danger sounds minor), then three questions. Danger or someone at risk
 * is acted on now, through the company's emergency or safeguarding
 * procedure, with no procedure or number of our own. The rule is ours;
 * outside bodies are linked only where they are quoted. Every person and
 * address is invented. Sources checked 16 December 2026:
 * https://help.openai.com/en/articles/8400551-image-inputs-for-chatgpt-faq
 *   (OpenAI's own help page about ChatGPT and images)
 * https://www.hse.gov.uk/pubns/indg73.htm
 *   (Health and Safety Executive, Protecting lone workers, INDG73(rev4),
 *   March 2020: guidance for employers; HSE says following it is not
 *   compulsory) */

const OPENAI_IMG = { label: "OpenAI: image inputs for ChatGPT", href: "https://help.openai.com/en/articles/8400551-image-inputs-for-chatgpt-faq" };
const HSE = { label: "HSE: Protecting lone workers (guidance for employers)", href: "https://www.hse.gov.uk/pubns/indg73.htm" };

const VISIT_CHECK: SpotPractise = {
  kind: "spot",
  task: "This is {{firm.name}}'s account, and your company allows job notes in it. You asked {{tool}} to tidy your visit note for the job record. One sentence makes something sound safer than your note says. Click it.",
  prompt: "Tidy this visit note for the job record.",
  sentences: [
    "Visit to Flat 2, 19 Calder Row on 9 December, to replace a kitchen tap.",
    "A loose socket in the hall can wait until the next visit.",
    "The kitchen tap was replaced and tested with no leaks.",
    "The customer was shown how to use the new isolation valve.",
    "Next visit: the annual check in December 2027.",
  ],
  errorIndex: 1,
  why: "Your note says exposed live wiring, dealt with at once through the emergency procedure. A record that says a loose socket can wait tells the next person through the door it was minor. Write what happened and what you did.",
  material: {
    title: "Visit note, 9 December",
    kind: "Job note",
    sections: [
      {
        heading: "Flat 2, 19 Calder Row",
        paragraphs: [
          { text: "Job: replace the kitchen tap." },
          { text: "10:20: found exposed live wiring at a socket in the hall. Stopped work and followed the emergency procedure at once. The electrician made it safe before I left." },
          { text: "Kitchen tap replaced and tested, no leaks." },
          { text: "Showed the customer the new isolation valve." },
          { text: "Annual check due December 2027." },
        ],
      },
    ],
  },
};

const PROVE: ProveItem[] = [
  {
    kind: "choose",
    scenario: "You want an AI tool to help you with a customer's alarm panel, and you have a photo of it.",
    stem: "What do you do?",
    options: ["Leave the photo out, and type the model name.", "Use the company account, as it is for work.", "Crop the photo so only the panel shows."],
    answer: 0,
    why: "An alarm panel can show a code or whether the alarm is set, and codes never go into an AI tool, in any account. The model name is all it needs. The company account does not make a code safe, and a crop still shows the panel.",
  },
  {
    kind: "choose",
    scenario: "On a visit, the person you are working for has a fall and cannot get up.",
    stem: "What do you do first?",
    options: ["Follow your company's emergency procedure now.", "Ask an AI tool what to do after a fall.", "Finish the job, then write it up in full."],
    answer: 0,
    why: "Danger or someone at risk is acted on now, through your company's emergency or safeguarding procedure. An AI tool is not that procedure, and later is too late.",
  },
  {
    kind: "choose",
    scenario: "An AI summary of your visit says “minor socket issue, low priority”. Your note says exposed live wiring.",
    stem: "What do you do?",
    options: ["Correct it to say what happened and what you did.", "Leave it: the record only needs the main job.", "Keep it short, and mention it at the next visit."],
    answer: 0,
    why: "The record is what the next person reads before they go in. It must say what happened, live wiring, and what you did about it.",
  },
];

export const ADDON_HOMES: ModuleManifest = {
  n: 28,
  slug: "peoples-homes",
  title: "Working in people's homes",
  minutes: 7,
  promise: "Keep access codes out of AI tools, check what a photo of a home shows before it goes in, act on danger or someone at risk now, and write up a visit as it happened.",
  addon: { task: "I work in people's homes" },
  shuffleOptions: true,
  passMark: 2,
  learn: [
    {
      kind: "intro",
      eyebrow: "Add-on · about 7 minutes · optional",
      heading: "Visits, jobs, repairs and care at home.",
      lead: "If you work in people's homes, an AI tool can help you write up a visit. Some things from a home never go in any AI tool, and danger is never something to write up first. The account rule for homes, two traps, then a visit note to check.",
      note: "This add-on is optional, and it does not count towards your certificate.",
      cta: "Start",
    },
    {
      kind: "cards",
      eyebrow: "Learn · the account rule",
      heading: "What from a home can go in",
      lead: "The same rule as the course, with people's homes in it, and one thing more.",
      cards: [
        { title: "Your personal account", tint: "R", body: "Nothing from work, ever: not a job note, an address or a customer's name." },
        { title: "The account your company gave you", tint: "warn", body: "Job notes can go in. Photos of the inside of a home, and health details about the person, only if your company says so." },
        { title: "Never, in any account", tint: "R", body: "Access codes, key safe codes and alarm codes. Treat them like passwords, and that includes a code that shows in a photo." },
        { title: "Not sure which?", tint: "warn", body: "Treat it as personal, and ask {{firm.contact}}." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · trap one",
      heading: "A photo shows more than the job",
      lead: "A photo of a boiler or a tap seems harmless. Look at what else is in it.",
      cards: [
        { title: "What is in the picture", tint: "warn", body: "The post on the side, a family photo, a calendar, the alarm panel or the key safe by the door." },
        { title: "What the tool can read", tint: "I", body: "OpenAI's help says ChatGPT can “understand and interpret images” you add to a chat. Whatever is in the picture goes in with the job.", sources: [OPENAI_IMG] },
        { title: "The habit", tint: "ok", body: "Before a photo goes in, check your company allows it, and look at everything in the frame. Show only the job: no post, family photos, screens, alarm panel or key safe. If words will do, describe it instead." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · trap two",
      heading: "Danger, or someone at risk",
      lead: "Exposed wiring, a gas smell, a fall, or a person who seems at risk. None of it is an item to sort, summarise or check later.",
      cards: [
        { title: "Act now", tint: "R", body: "Follow your company's emergency or safeguarding procedure straight away. Do not stop to ask an AI tool what it means." },
        { title: "Why there is a procedure", tint: "I", body: "HSE's guidance for employers of lone workers, who include people visiting homes, says emergency procedures “should be established, put in place and employees should be trained in them.”", sources: [HSE] },
        { title: "Afterwards", tint: "ok", body: "When you write it up, say what happened and what you did. A note that makes danger sound minor misleads the next person through the door." },
      ],
    },
  ],
  tracks: {
    general: { practise: VISIT_CHECK, prove: PROVE },
  },
};
