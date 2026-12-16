import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, job module 306 · Audit: a summary is not evidence.
 * Picked by "I check records for an audit". The lasting skill: let the
 * approved tool, with the approved prompt, give you a first pass over long
 * records, then rely only on the records themselves. Every "none found",
 * every verb and every reference is checked against the source.
 *
 * Practise (note 08, auditor task 1 and J7): a year of a client's board
 * minutes, the library prompt and the summary it produced. Three faults are
 * planted: a court claim left out under "none found", a waiver the bank was
 * only asked for written as granted, and a related party lease pointing at
 * the wrong minute. The last check is what to do next, and the right answer
 * is not a better home-made prompt: the FRC's own example has auditors use
 * prewritten prompts from a library (note 08, 3c).
 *
 * The data rule (15 December): client files go into a tool only where the
 * company allows it. The scene says the company approved the tool and the
 * prompt for audit work. The client, the claimant, the landlord, the
 * customer and the audit company are fictional, and so are their figures. */

/* The claim, in pounds, as the April minute records it. */
export const CLAIM = 310000;
/* The related party lease, in pounds. */
export const LEASE = 85000;

export const pounds = (n: number) => `£${n.toLocaleString("en-GB")}`;

/* The twelve meetings' minutes, cut to the items that matter. Each key is
 * the minute's own reference, so a test can check every reference the
 * summary gives. */
export const MINUTES: { key: string; month: string; ref: string; text: string }[] = [
  { key: "m-0103", month: "January", ref: "2026/01/3", text: "The board approved the 2026 budget." },
  { key: "m-0302", month: "March", ref: "2026/03/2", text: "Contract signed with Ostley Retail to supply storage crates for three years, about £1.2 million a year." },
  { key: "m-0404", month: "April", ref: "2026/04/4", text: `A letter before action, the formal warning before a court claim, was received from Pennick Tooling. It claims ${pounds(CLAIM)} for unpaid tooling and lost profit. Solicitors instructed. The directors dispute the claim.` },
  { key: "m-0602", month: "June", ref: "2026/06/2", text: `The board approved buying the lease of Unit 4 from Ashwell Brook Estates, a company owned by the managing director, for ${pounds(LEASE)}. The managing director did not vote.` },
  { key: "m-0705", month: "July", ref: "2026/07/5", text: "The finance director reported that the September interest cover test may be failed. The company has asked the bank to waive the test." },
  { key: "m-0803", month: "August", ref: "2026/08/3", text: "Pennick Tooling has issued its claim in the High Court. Solicitors say it is too early to judge the outcome." },
  { key: "m-1004", month: "October", ref: "2026/10/4", text: "The bank has not yet replied to the waiver request. The finance director is preparing a revised cash flow forecast." },
  { key: "m-1202", month: "December", ref: "2026/12/2", text: "The September interest cover test was failed. The bank has still not answered the waiver request." },
];

const minute = (key: string) => MINUTES.find((m) => m.key === key)!;

/* The minutes that record the claim the summary leaves out. */
export const CLAIM_MINUTES = ["m-0404", "m-0803"];

/* The library prompt, as the company wrote it. */
export const LIBRARY_PROMPT =
  "Library prompt BM-2. Summarise these board minutes for audit risk assessment. Under each heading, list every relevant item with its minute reference: litigation and claims; financing and covenants; related parties; major contracts; going concern. Write \"None found\" only if no minute mentions the heading.";

/* The summary: three planted faults. The contracts line is right. The going
 * concern line is true but incomplete: it leaves out the failed covenant
 * test, which the waiver check brings out. No text calls it complete. */
export const SUMMARY_LINES: { key: string; text: string; cites?: string; right: boolean }[] = [
  { key: "s-lit", text: "Litigation and claims: none found.", right: false },
  { key: "s-fin", text: "Financing and covenants: the bank waived the September interest cover test (minute 2026/07/5).", cites: "m-0705", right: false },
  { key: "s-rel", text: `Related parties: the lease of Unit 4 was bought from Ashwell Brook Estates, owned by the managing director, for ${pounds(LEASE)}. The managing director did not vote (minute 2026/03/2).`, cites: "m-0302", right: false },
  { key: "s-con", text: "Major contracts: a three-year contract to supply Ostley Retail, about £1.2 million a year (minute 2026/03/2).", cites: "m-0302", right: true },
  { key: "s-gc", text: "Going concern: a revised cash flow forecast is being prepared (minute 2026/10/4).", cites: "m-1004", right: false },
];

const RIGHT_NEXT = "Record the three faults on the review record, read all twelve sets of minutes yourself, and tell the team that owns the prompt library.";

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  title: "Wrenfield Moulding, board minutes 2026",
  task: "Check the summary before it goes into the risk assessment. The minutes are in the next tab.",
  scene: "You are on the audit of Wrenfield Moulding Ltd for the year to 31 December 2026. Your company has approved {{tool}} for client files on audit work, and its prompt library has a prompt for board minutes. You ran it on the twelve sets of minutes for the year.",
  prompt: LIBRARY_PROMPT,
  docs: [
    {
      id: "reply",
      tab: "The summary",
      kind: "reply",
      title: "The summary",
      lines: [{ text: "Board minutes 2026: risk summary", h: true }, ...SUMMARY_LINES.map((l) => ({ text: l.text, key: l.key }))],
    },
    {
      id: "minutes",
      tab: "Board minutes 2026.pdf",
      kind: "doc",
      title: "Board minutes 2026.pdf",
      meta: "Wrenfield Moulding Ltd, 12 meetings, items shown",
      lines: MINUTES.flatMap((m) => [
        { text: m.month, h: true },
        { text: `Minute ${m.ref}: ${m.text}`, key: m.key },
      ]),
    },
  ],
  steps: [
    {
      id: "claim",
      label: "Check the none",
      title: "It says there are no claims.",
      task: "Read the minutes. Click a minute that shows the summary's first line is wrong.",
      view: "minutes",
      pick: {
        doc: "minutes",
        right: CLAIM_MINUTES,
        hint: "Look for a claim against the company, not a problem with the bank.",
        wrong: { "m-0705": "That one is about the bank. Look for someone claiming money from the company." },
      },
      found: `Found it: a claim from Pennick Tooling for ${pounds(CLAIM)}.`,
      missed: "It was the Pennick Tooling claim, in April and August.",
      why: `April's minutes record a letter before action from Pennick Tooling for ${pounds(CLAIM)}, and August's say the claim has been issued in the High Court. The prompt said to write "none found" only if no minute mentions a claim. A claim of that size, disputed and in court, is a risk the audit has to look at.`,
    },
    {
      id: "waiver",
      label: "Asked or agreed",
      title: "Read the verbs.",
      task: "Click the line in the summary that says more than its minute does.",
      view: "reply",
      pick: { doc: "reply", right: ["s-fin"], hint: "Open each minute it cites and compare what happened." },
      found: "Found it: the waiver was asked for, not granted.",
      missed: "It was the financing line.",
      why: `Minute ${minute("m-0705").ref} says the company asked the bank to waive the test. October says the bank has not replied, and December says the test was failed with still no answer. The summary turns a request into a waiver, and hides a failed test the bank has not waived. That failed test also bears on going concern, where the summary mentions only the forecast.`,
    },
    {
      id: "trail",
      label: "Open the reference",
      title: "Every reference opened.",
      task: "Open each minute the summary cites. Click the line whose reference points to the wrong minute.",
      view: "reply",
      pick: { doc: "reply", right: ["s-rel"], hint: "Two lines cite the same minute. Only one of them is in it." },
      found: "Found it: the lease is in June, not March.",
      missed: "It was the related parties line.",
      why: `Minute ${minute("m-0302").ref} is the Ostley Retail contract. The Unit 4 lease was approved at minute ${minute("m-0602").ref}. The facts are right but the trail is wrong, so anyone following it to the evidence finds something else.`,
    },
    {
      id: "next",
      label: "What next",
      title: "Three faults from the approved prompt. What now?",
      task: "Choose what you do next.",
      view: "reply",
      choose: {
        stem: "What do you do next?",
        options: [
          { text: "Write your own prompt about claims and covenants, run it on the minutes, and file the new summary.", why: "Your company sets the method for client files, and a home-made prompt is not part of it. A second summary is no more evidence than the first." },
          { text: RIGHT_NEXT, right: true, why: "The minutes are the evidence and the summary was a guide to them. Recording what it got wrong shows your trail, and telling the prompt owners fixes it for every audit team." },
          { text: "Correct the three lines and file the summary as the record of the minutes.", why: "Three faults in one summary means others may be hidden. Read the minutes yourself: the summary is not evidence." },
        ],
      },
    },
  ],
};

/* The FRC guidance, linked to the PDF: the FRC marks its HTML version as an
 * unchecked conversion. It is written for the central technical teams in
 * audit companies that build the tools and the method, with worked examples.
 * It is guidance, not a standard. Wording checked against the HTML version
 * on 16 December 2026; page numbers in the PDF still to confirm, as the PDF
 * could not be rendered here. Passages relied on: the audience, the three
 * risks, example 1 (library prompts, reading the minutes, the file note), the
 * review step (scepticism, automation bias) and example 2 (a systemic issue
 * with the tool's sort of contracts by risk). */
const FRC = { label: "FRC, Generative and Agentic AI Guidance (PDF), March 2026", href: "https://media.frc.org.uk/documents/Generative_and_Agentic_AI_Guidance_crosPeBU.pdf" };

export const FLUENT_MODULE_306: ModuleManifest = {
  n: 306,
  slug: "audit-summary-not-evidence",
  title: "Audit: a summary is not evidence",
  minutes: 25,
  course: "ai-fluent",
  keyCards: [5],
  promise: "Use AI on long records without missing the risk.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no UK company of this name. */
  sim: { company: "Tarrant Vale Audit", recents: ["Wrenfield planning notes", "Prior year points", "Journals: criteria first", "Request list, received"] },
  practiseLine: "1 summary of minutes, then 4 checks",
  quickRef: "Client files: only in the tool your company approved for audit work, with its library prompts.",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 25 minutes",
      heading: "It reads a year of minutes fast. The minutes are still the evidence.",
      lead: "AI can summarise twelve sets of board minutes in seconds, with a reference for every point. It can also miss a claim, turn a request into a decision and cite the wrong minute, and the summary reads just as well. On an audit, the summary tells you where to look. The minutes are what you rely on.",
      note: "By the end you will have checked a summary of a client's minutes in {{tool}} and found three faults.",
      cta: "Start with the guidance",
    },
    {
      kind: "cards",
      eyebrow: "Learn · the guidance",
      heading: "What the audit regulator's guidance says.",
      lead: "The FRC's guidance on AI in audit, March 2026, is written for the teams that set the method and build the tools, with worked examples. The auditing standard on claims is ISA (UK) 501.",
      cards: [
        {
          title: "Three ways it goes wrong",
          tag: "FRC guidance",
          tint: "warn",
          body: "The output is wrong. The output is right, but it is misused. Or the method itself falls short of the auditing standards. Each needs its own check, and the method is set by your company before you start.",
          sources: [FRC],
        },
        {
          title: "Read the minutes themselves",
          tag: "The FRC's example",
          body: "In the FRC's worked example, the auditor uses a prewritten prompt from a library, then checks the summary is complete and accurate by reading the board minutes. The audit file records that the tool was used.",
          sources: [FRC],
        },
        {
          title: "Minutes are where claims show up",
          tag: "The standard on claims",
          tint: "crit",
          body: "The auditing standard on litigation and claims requires auditors to review the minutes of board meetings, among other procedures, to find claims against the company. A summary that says \"none found\" does not replace that review.",
          sources: [{ label: "FRC, ISA (UK) 501, paragraph 9", href: "https://www.frc.org.uk/library/standards-codes-policy/audit-assurance-and-ethics/auditing-standards/isa-uk-501/" }],
        },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · the method",
      heading: "Approved tool, approved prompt, your own reading.",
      lead: "Your company sets the method for client files centrally, with a prompt library. Your part is the reading.",
      cards: [
        { title: "Only where your company allows", tag: "Client files", tint: "crit", body: "Client files go only into the tool your company approved for audit work. Never a personal account, even a paid one. If you are not sure the tool is approved for this client, ask before you upload anything." },
        { title: "Use the library prompt", tag: "Not your own", body: "If a library prompt misses something, tell the team that owns the library. Do not write your own and run it on the client file: that is a method nobody approved." },
        { title: "Check every none found", tag: "Check the gaps", tint: "warn", body: "An empty heading is the easiest fault to miss, because there is nothing to read. Check every \"none found\" against the minutes, as you would a figure." },
        {
          title: "Watch how it sorted them",
          tag: "Past the flags",
          body: "In the FRC's second example, a tool flags the higher risk contracts and people do not review each of the rest. Stay alert for signs the tool sorted them wrongly, or that the unflagged ones carry more risk than expected, and raise it.",
          sources: [FRC],
        },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · reading it",
      heading: "Read it like a reviewer would.",
      lead: "Three habits that catch most summary faults.",
      cards: [
        { title: "Read for the verb", tag: "Asked or agreed", tint: "warn", body: "Asked, proposed, discussed and approved are different facts. A summary often turns a request into an outcome. Check the verb in the minute itself." },
        { title: "Open every reference", tag: "The trail", body: "A reference is only useful if it leads to the right minute. Open each one. A right fact behind a wrong reference still breaks the trail for your reviewer." },
        {
          title: "Watch for automation bias",
          tag: "Scepticism",
          tint: "crit",
          body: "The FRC's guidance asks reviewers to apply professional scepticism and to be aware of automation bias: trusting an answer because a tool produced it. A tidy summary full of references is exactly what invites it.",
          sources: [FRC],
        },
      ],
    },
    {
      kind: "toolFacts",
      eyebrow: "Learn · in your tool",
      heading: "Long files in your tool.",
      lead: "What each maker's own pages say about reading files. Tap another tool to compare.",
      topics: ["files"],
      note: "Each line says the kind of plan that has it, and where we checked. Your company may have switched some of it off: ask your manager or IT team.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "A first pass over long records, with your company's library prompt and a reference for every point. A list of where to look first." },
        { title: "Never trust it with", tint: "crit", body: "A \"none found\". The difference between asked and agreed. A reference you have not opened. Client files in a tool or account your company has not approved." },
        { title: "Who signs it off", tint: "I", body: "You, once you have read the records and noted what the tool did. The risk assessment: the audit team, reviewed as usual. A fix to a prompt: the team that owns the library." },
      ],
      note: "Keep this card. The test is the same every time: which minute says so?",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "A summary of the year's minutes says \"Going concern: none found.\"",
          stem: "What is that line?",
          options: ["A statement to check against the minutes.", "A finding to put on the audit file.", "Proof the minutes say nothing about it."],
          answer: 0,
          why: "An empty heading is still something the tool asserts. Check it against the minutes before you rely on it.",
        },
        {
          kind: "choose",
          scenario: "The approved tool flagged 8 of 60 contracts as higher risk.",
          stem: "What about the other 52?",
          options: ["Leave them: the tool has sorted them.", "Test the eight it flagged, and stop there.", "Watch for a wrong sort, and raise it."],
          answer: 2,
          why: "The FRC's example asks auditors to stay alert for signs the tool sorted the contracts wrongly, or that unflagged ones carry more risk than expected. If you see one, raise it.",
        },
        {
          kind: "choose",
          scenario: "The library prompt for board minutes keeps missing claims.",
          stem: "What do you do?",
          options: ["Write a better prompt and run it yourself.", "Tell the team that owns the prompt library.", "Paste the minutes into your own chat account."],
          answer: 1,
          why: "Your company keeps a prompt library, so tell the team that owns it: in the FRC's example, an auditor who wants to change a prewritten prompt consults a central technical team. Read the minutes yourself meanwhile.",
        },
        {
          kind: "choose",
          scenario: "A minutes summary helped you plan where to look.",
          stem: "What goes on the audit file?",
          options: ["Nothing: the tool is approved for audit work.", "The summary itself, filed as the evidence.", "That you used it, how, and what you concluded."],
          answer: 2,
          why: "A reviewer should be able to follow your trail: the tool, how its output shaped your work, and your own conclusion from the records.",
        },
        {
          kind: "choose",
          scenario: "The minutes say the company asked the bank to waive a covenant test. The summary says the bank waived it.",
          stem: "Which do you rely on?",
          options: ["The minutes: a request is not a waiver.", "The summary: it gives the minute number.", "Either: they mean much the same thing."],
          answer: 0,
          why: "The minutes are the evidence. A request the bank has not answered is not a waiver.",
        },
      ],
    },
  },
};
