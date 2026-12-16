import type { ModuleManifest, ProveItem, SpotPractise } from "../engine/types";

/* Add-on · I handle legal papers. Optional, and it does not count towards
 * the certificate: the account rule for legal papers, two real traps, one
 * short practice (a lease summary with one line that does not match the
 * lease), then three questions. The rule is ours; outside bodies are linked
 * only where they are quoted. Every company, person and address is
 * invented. Sources checked 16 December 2026:
 * https://caselaw.nationalarchives.gov.uk/ewhc/admin/2025/1383
 *   (a High Court judgment, Divisional Court, 6 June 2025: the court's own
 *   words, written for the parties and the legal profession)
 * https://www.sra.org.uk/sra/research-publications/artificial-intelligence-legal-market/
 *   (the Solicitors Regulation Authority's Risk Outlook on AI, 20 November
 *   2023: a report for solicitors and law firms, not guidance or a rule) */

const AYINDE = { label: "High Court judgment: Ayinde and Al-Haroun, 6 June 2025", href: "https://caselaw.nationalarchives.gov.uk/ewhc/admin/2025/1383" };
const SRA = { label: "Solicitors Regulation Authority: Risk Outlook report on AI (a report for law firms)", href: "https://www.sra.org.uk/sra/research-publications/artificial-intelligence-legal-market/" };

const LEASE_CHECK: SpotPractise = {
  kind: "spot",
  task: "This is {{firm.name}}'s account, and your company allows client leases in it. You asked {{tool}} to summarise a lease for the client. One sentence in the summary does not match the lease. Click it.",
  prompt: "Summarise this lease for the client: the term, the rent, the break clause and its notice, and repairs.",
  sentences: [
    "The lease is of Unit 4, Wexcombe Yard, for five years from 1 March 2026.",
    "The rent is £18,400 a year, paid quarterly in advance.",
    "The tenant may end the lease early on 1 March 2029 by giving at least three months' written notice.",
    "The tenant keeps the inside of the unit in repair.",
    "The landlord keeps the roof and the structure in repair.",
  ],
  errorIndex: 2,
  why: "The lease says six months, not three. A client who trusts three would send notice in December 2028, after the last day to give it. The break is lost, and they owe the last two years of rent: two times £18,400, £36,800.",
  material: {
    title: "Lease, Unit 4 Wexcombe Yard",
    kind: "Lease",
    sections: [
      { heading: "1. Parties", paragraphs: [{ text: "Landlord: Corran Vale Properties Ltd. Tenant: Pelham and Rook Design Ltd." }] },
      { heading: "2. Term", paragraphs: [{ text: "Five years from and including 1 March 2026." }] },
      { heading: "3. Rent", paragraphs: [{ text: "£18,400 a year, paid by equal quarterly payments in advance." }] },
      { heading: "4. Break clause", paragraphs: [{ text: "The Tenant may end this lease on 1 March 2029 by giving the Landlord not less than six months' written notice." }] },
      { heading: "5. Repairs", paragraphs: [{ text: "The Tenant keeps the inside of the unit in good repair. The Landlord keeps the roof and the structure in good repair." }] },
    ],
  },
};

const PROVE: ProveItem[] = [
  {
    kind: "choose",
    scenario: "A client's draft contract needs a summary by noon. Your personal ChatGPT is already open.",
    stem: "What do you do?",
    options: ["Use the company account, if your company allows it.", "Use the personal one, and delete the chat after.", "Paste it in with the client's name taken out."],
    answer: 0,
    why: "A personal account gets nothing from work, deleted chat or not, and a contract without a name still carries the client's business. The company account, if your company allows papers like this in it.",
  },
  {
    kind: "choose",
    stem: "An AI tool gives you three cases that back up your letter. What next?",
    options: ["Find each one in the original source first.", "Keep the ones whose names and dates look real.", "Ask the AI tool to confirm that they exist."],
    answer: 0,
    why: "In one case the High Court saw, 18 of the 45 citations did not exist: about two in every five. They looked real, and a tool can confirm its own mistake. Only the original source settles it.",
  },
  {
    kind: "choose",
    scenario: "The AI summary of a lease says the notice period is one month.",
    stem: "What do you check it against?",
    options: ["The notice clause in the lease itself.", "A second summary from another AI tool.", "Nothing: summaries keep the numbers."],
    answer: 0,
    why: "Dates, amounts and deadlines are where a summary slips, and one wrong number can cost a client the deadline. Check each one in the paper.",
  },
];

export const ADDON_LEGAL: ModuleManifest = {
  n: 21,
  slug: "legal-papers",
  title: "Legal papers",
  minutes: 7,
  promise: "Keep a client's papers in the right account, and check every case, date and amount an AI tool gives you against the source.",
  addon: { task: "I handle legal papers" },
  shuffleOptions: true,
  passMark: 2,
  learn: [
    {
      kind: "intro",
      eyebrow: "Add-on · about 7 minutes · optional",
      heading: "Contracts, letters, claims and court forms.",
      lead: "If your work touches legal papers, an AI tool can help with the reading. It can also put a case that does not exist in front of a judge. The account rule for legal papers, two traps, then a lease summary to check.",
      note: "This add-on is optional, and it does not count towards your certificate.",
      cta: "Start",
    },
    {
      kind: "cards",
      eyebrow: "Learn · the account rule",
      heading: "Which account a legal paper can go in",
      lead: "The same rule as the course, with legal papers in it.",
      cards: [
        { title: "Your personal account", tint: "R", body: "Nothing from work, ever: not a contract, a letter, a claim or a client's name." },
        { title: "The account your company gave you", tint: "ok", body: "Work papers can go in. A client's confidential or privileged papers only if your company says so." },
        { title: "Not sure which?", tint: "warn", body: "Treat it as personal, and ask {{firm.contact}}." },
      ],
      note: "Law firms are held to the same care: the Solicitors Regulation Authority's report says firms will need to make sure their use of AI protects confidentiality and legal privilege.",
      noteSources: [SRA],
    },
    {
      kind: "cards",
      eyebrow: "Learn · trap one",
      heading: "Cases that do not exist",
      lead: "An AI tool can write a case name, a date and a quote that all look real, for a case that never happened.",
      cards: [
        { title: "What happened", tint: "R", body: "In June 2025 the High Court looked at two claims where invented cases reached the court. In one, 18 of the 45 citations put before it did not exist: about two in every five. The solicitor had relied on research the client did, without checking it.", sources: [AYINDE] },
        { title: "What the court said", tint: "I", body: "Freely available AI tools such as ChatGPT “are not capable of conducting reliable legal research.”", sources: [AYINDE] },
        { title: "The habit", tint: "ok", body: "Find every case, law and quote in the original source before it goes in any paper. Asking the tool whether it is real does not count." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · trap two",
      heading: "A summary that drops the clause that matters",
      lead: "A summary reads well and is mostly right. The slips hide in the small words and the numbers.",
      cards: [
        { title: "Where it slips", tint: "warn", body: "Dates, amounts, notice periods, and the words that change a sentence: unless, subject to, not." },
        { title: "Why it matters", tint: "R", body: "A notice period of three months instead of six can lose a client the deadline, and years of rent with it." },
        { title: "The habit", tint: "ok", body: "Use the summary to find your way. Check every date, amount and deadline in the paper itself." },
      ],
      note: "The SRA's report calls this hallucination: “highly plausible but incorrect results”.",
      noteSources: [SRA],
    },
  ],
  tracks: {
    general: { practise: LEASE_CHECK, prove: PROVE },
  },
};
