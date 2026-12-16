import type { ModuleManifest, ProveItem } from "../engine/types";

/* Add-on · I handle health or care information. Optional, about 10
 * minutes, and it does not count towards the certificate: the account rule
 * for health and care information, two real traps, then three questions.
 * Sources checked 16 December 2026:
 * https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/lawful-basis/a-guide-to-lawful-basis/special-category-data/
 * https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/personal-information-what-is-it/what-is-personal-data/what-is-personal-data/
 *   (the Information Commissioner's Office: guidance for organisations on
 *   the UK GDPR, which is the law; the guidance itself is not the law)
 * https://www.england.nhs.uk/long-read/guidance-on-the-use-of-ai-enabled-ambient-scribing-products-in-health-and-care-settings/
 *   (NHS England, version 3, updated 18 November 2026: guidance for the
 *   people leading AI adoption in health and care settings in England) */

const ICO_SCD = { label: "ICO: special category data (guidance on the UK GDPR)", href: "https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/lawful-basis/a-guide-to-lawful-basis/special-category-data/" };
const ICO_PD = { label: "ICO: what is personal data (guidance on the UK GDPR)", href: "https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/personal-information-what-is-it/what-is-personal-data/what-is-personal-data/" };
const NHS_SCRIBE = { label: "NHS England: AI note-takers in health and care (guidance)", href: "https://www.england.nhs.uk/long-read/guidance-on-the-use-of-ai-enabled-ambient-scribing-products-in-health-and-care-settings/" };

const PROVE: ProveItem[] = [
  {
    kind: "choose",
    scenario: "You want an AI tool to tidy a care plan that names a resident's condition.",
    stem: "Which account can it go in?",
    options: ["The company one, if your company allows health details.", "Your personal one, once the name is taken out.", "Either one, as long as you delete the chat after."],
    answer: 0,
    why: "Health details need your company's yes even in the company account, and a personal account gets nothing from work. Deleting the chat afterwards does not undo sending it.",
  },
  {
    kind: "choose",
    stem: "Which of these could still identify a person?",
    options: ["Initials, a room number and a rare condition.", "A made-up name with a made-up condition.", "A blank care plan with nothing filled in."],
    answer: 0,
    why: "No name, but together those three can point to one person, so it is still their health information.",
  },
  {
    kind: "choose",
    scenario: "A free AI note-taker app could write up your home visits for you.",
    stem: "What comes first?",
    options: ["Check your setting allows it, then ask the person.", "Try it on one visit, and keep the notes if they read well.", "Use it, and tell the person afterwards what it was for."],
    answer: 0,
    why: "NHS England's guidance treats tools used outside the setting's supervision as a risk, and asks staff to get the person's permission. Then read the note before it goes on the record.",
  },
];

export const ADDON_HEALTH: ModuleManifest = {
  n: 22,
  slug: "health-and-care",
  title: "Health and care information",
  minutes: 10,
  promise: "Keep health and care details in the right account, see when a note with no name still points to one person, and use AI note-takers the safe way.",
  addon: { task: "I handle health or care information" },
  shuffleOptions: true,
  passMark: 2,
  learn: [
    {
      kind: "intro",
      eyebrow: "Add-on · about 10 minutes · optional",
      heading: "Health records, care plans, visit notes and sick notes.",
      lead: "If your work touches someone's health or care, an AI tool can help you write it up faster. Health details need more care than any other kind of work data. The account rule for them, then two traps.",
      note: "This add-on is optional, and it does not count towards your certificate.",
      cta: "Start",
    },
    {
      kind: "cards",
      eyebrow: "Learn · the account rule",
      heading: "Which account health details can go in",
      lead: "Health details are one of the kinds the course rule singles out: they need your company's yes even in the company account.",
      cards: [
        { title: "Your personal account", tint: "R", body: "Nothing from work, ever: not a care plan, a visit note or a sick note." },
        { title: "The account your company gave you", tint: "warn", body: "Health and care details only if your company says so. Everything else from work can go in.", sources: [ICO_SCD] },
        { title: "Not sure which?", tint: "warn", body: "Treat it as personal, and ask {{firm.contact}}." },
      ],
      note: "Why the extra care: the UK GDPR, the law, treats data concerning health as special category data. The ICO's guidance says it “needs more protection because it's likely to be more sensitive.”",
    },
    {
      kind: "cards",
      eyebrow: "Learn · trap one",
      heading: "Taking the name out is not enough",
      lead: "A note with no name can still point to one person.",
      cards: [
        { title: "What still identifies", tint: "R", body: "Initials, a room or bed number, a date of birth, a rare condition, the street of a home visit. Two or three together can be enough." },
        { title: "What the ICO says", tint: "I", body: "A person can be identified “directly or indirectly”, from one or more details or from factors specific to them.", sources: [ICO_PD] },
        { title: "The habit", tint: "ok", body: "If the details could point to one person, it is still their health information. The account rule applies in full." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · trap two",
      heading: "AI note-takers in care",
      lead: "Apps that listen to a visit or a consultation and write the note are spreading fast. NHS England has written guidance for health and care settings in England.",
      cards: [
        { title: "Only a tool your setting allows", tint: "R", body: "The guidance treats tools used outside a setting's supervision as a risk. A free app you found yourself is outside it.", sources: [NHS_SCRIBE] },
        { title: "The person's permission", tint: "warn", body: "It asks settings to show staff how to get the person's permission before the tool listens.", sources: [NHS_SCRIBE] },
        { title: "Read it before it is saved", tint: "ok", body: "The note can be wrong. The guidance says staff stay responsible for reviewing what the tool wrote. Read it before it goes on the record.", sources: [NHS_SCRIBE] },
      ],
    },
  ],
  tracks: {
    general: { prove: PROVE },
  },
};
