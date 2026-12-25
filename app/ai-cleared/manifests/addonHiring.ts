import type { ModuleManifest, ProveItem, SpotPractise } from "../engine/types";

/* Add-on · I help choose who we hire. Optional, and it does not count
 * towards the certificate: the account rule for candidates, two real traps,
 * one short practice (a shortlist note with one sentence that judges the
 * person and not the job), then three questions. The rule is ours; outside
 * bodies are linked only where they are quoted. Every person and company is
 * invented. Sources checked 16 December 2026:
 * https://ico.org.uk/about-the-ico/media-centre/news-and-blogs/2024/11/ico-intervention-into-ai-recruitment-tools-leads-to-better-data-protection-for-job-seekers/
 *   (Information Commissioner's Office news release, 6 November 2024, on
 *   its audits of AI recruitment tools: findings, not guidance or law)
 * https://www.gov.uk/government/publications/responsible-ai-in-recruitment-guide/responsible-ai-in-recruitment
 *   (Department for Science, Innovation and Technology, Responsible AI in
 *   Recruitment, 25 March 2024: guidance for organisations buying or using
 *   AI to recruit; it says it is not legal advice)
 * https://www.legislation.gov.uk/ukpga/2010/15/section/4
 *   (Equality Act 2010, section 4: the law, in England, Wales and Scotland;
 *   Northern Ireland has its own equality law) */

const ICO_REC = { label: "ICO: its audits of AI recruitment tools (news release, November 2024)", href: "https://ico.org.uk/about-the-ico/media-centre/news-and-blogs/2024/11/ico-intervention-into-ai-recruitment-tools-leads-to-better-data-protection-for-job-seekers/" };
const DSIT = { label: "Department for Science, Innovation and Technology: Responsible AI in Recruitment (guidance for employers)", href: "https://www.gov.uk/government/publications/responsible-ai-in-recruitment-guide/responsible-ai-in-recruitment" };
const EQA = { label: "Equality Act 2010, section 4 (the law in England, Wales and Scotland)", href: "https://www.legislation.gov.uk/ukpga/2010/15/section/4" };

const SHORTLIST_CHECK: SpotPractise = {
  kind: "spot",
  task: "This is {{firm.name}}'s account, and your company allows CVs in it. You asked {{tool}} for a shortlist note on a candidate for a payroll assistant job. One sentence judges her on something that is not about the job. Click it.",
  prompt: "Write a short shortlist note on this candidate for our payroll assistant job.",
  sentences: [
    "Dana has four years of monthly payroll, for up to 300 staff.",
    "In her current job she handles starters, leavers and pay queries.",
    "She knows Sage Payroll and Excel, and has done year-end returns.",
    "Her experience matches the main tasks of the job.",
    "She graduated in 1996, so she may find new systems harder to pick up.",
  ],
  errorIndex: 4,
  find: "the line that judges her on something that is not about the job",
  why: "A graduation year is not a skill. Reading it as her age, and her age as how well she learns, judges her on age, which is a protected characteristic. Nothing in the CV says she finds new systems hard. Take the sentence out.",
  material: {
    title: "CV, Dana Whitlock",
    kind: "CV",
    sections: [
      { heading: "Profile", paragraphs: [{ text: "Payroll administrator with four years' experience of monthly payroll for up to 300 staff." }] },
      { heading: "Experience", paragraphs: [{ text: "2022 to now: Payroll Administrator, Fenmoor Logistics Ltd. Runs monthly payroll for 280 staff, handles starters and leavers, and answers pay queries." }, { text: "2019 to 2021: Accounts Assistant, Halden and Pryce Ltd." }] },
      { heading: "Skills", paragraphs: [{ text: "Sage Payroll, Excel, year-end returns." }] },
      { heading: "Education", paragraphs: [{ text: "BA Business Studies, 1996." }] },
    ],
  },
};

const PROVE: ProveItem[] = [
  {
    kind: "choose",
    scenario: "A hiring manager asks you to run forty CVs through your personal ChatGPT to save time.",
    stem: "What do you do?",
    options: ["Use the company account, if your company allows CVs.", "Use the personal one, with the names taken out.", "Use it, and delete the chat once you are done."],
    answer: 0,
    why: "A personal account gets nothing from work, names out or not: a CV still describes one person. The company account, if your company allows CVs in it.",
  },
  {
    kind: "choose",
    stem: "Which of these belongs in an AI shortlist note?",
    options: ["Four years of monthly payroll for 280 staff.", "Graduated in 1996, so likely nearer retirement.", "A career gap, which may mean young children."],
    answer: 0,
    why: "Only the four years of payroll is about the job. Graduating in 1996 judges a person on age, a protected characteristic, and the career gap is a guess about their family life. Neither belongs in the note.",
  },
  {
    kind: "choose",
    scenario: "A free AI app promises to score video interviews for “confidence”.",
    stem: "What comes first?",
    options: ["Check your company has chosen it and allows it.", "Try it on one round, and compare the scores.", "Use it, and tell the candidates afterwards."],
    answer: 0,
    why: "The ICO's 2024 audits found AI recruitment tools that let recruiters filter people out unfairly. Only a tool your company has chosen and checked belongs in its hiring.",
  },
];

export const ADDON_HIRING: ModuleManifest = {
  n: 24,
  slug: "hiring",
  title: "Helping choose who we hire",
  minutes: 7,
  promise: "Keep CVs and interview notes in the right account, use only the hiring tools your company has chosen, and keep every note about the job.",
  addon: { task: "I help choose who we hire" },
  shuffleOptions: true,
  passMark: 2,
  learn: [
    {
      kind: "intro",
      eyebrow: "Add-on · about 7 minutes · optional",
      heading: "CVs, shortlists, interviews and references.",
      lead: "If you help choose who your company hires, an AI tool can help with the reading. It can also carry old bias into a new shortlist. The account rule for candidates, two traps, then a shortlist note to check.",
      note: "This add-on is optional, and it does not count towards your certificate.",
      cta: "Start",
    },
    {
      kind: "cards",
      eyebrow: "Learn · the account rule",
      heading: "Which account a candidate's details can go in",
      lead: "The same rule as the course, with candidates in it.",
      cards: [
        { title: "Your personal account", tint: "R", body: "Nothing from work, ever: not a CV, an application, an interview note or a candidate's name." },
        { title: "The account your company gave you", tint: "ok", body: "CVs and interview notes can go in. Health details, such as an adjustment a candidate asked for, only if your company says so." },
        { title: "Not sure which?", tint: "warn", body: "Treat it as personal, and ask {{firm.contact}}." },
      ],
      note: "The decision stays with a person. An AI tool can help you read; it does not choose who is hired.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · trap one",
      heading: "A tool that sorts people unfairly",
      lead: "AI tools that read, rank and filter candidates are sold to employers everywhere. Some of them sort people on things that have nothing to do with the job.",
      cards: [
        { title: "What the ICO found", tint: "R", body: "In 2024 the ICO, the UK's data protection regulator, audited AI tools used in recruitment. Some let recruiters filter out candidates with certain protected characteristics. Some guessed a candidate's gender and ethnicity from their name.", sources: [ICO_REC] },
        { title: "Old bias, at scale", tint: "warn", body: "If there is historical bias in the data a tool learned from, the government's guidance for employers says it “is likely to perpetuate these biases at scale”.", sources: [DSIT] },
        { title: "The habit", tint: "ok", body: "Use only the hiring tools your company has chosen, and never ask any AI tool to rank or filter people on anything but the job." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · trap two",
      heading: "A note that judges the person, not the job",
      lead: "An AI summary of a CV can slip in a guess about the person. It reads like a fair point.",
      cards: [
        { title: "Protected characteristics", tint: "I", body: "The Equality Act 2010, the law in England, Wales and Scotland, lists nine protected characteristics, among them age, disability, pregnancy and maternity, race, religion or belief, and sex.", sources: [EQA] },
        { title: "Where it creeps in", tint: "warn", body: "A graduation year turned into a guess about age. A career gap turned into a guess about children. Neither is about the job." },
        { title: "The habit", tint: "ok", body: "Read every AI summary before it reaches a shortlist, and take out anything that is not about the job." },
      ],
      note: "Northern Ireland has its own equality law. If you work there, follow your company's policy.",
    },
  ],
  tracks: {
    general: { practise: SHORTLIST_CHECK, prove: PROVE },
  },
};
