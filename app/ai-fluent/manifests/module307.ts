import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, job module 307 · Does this case exist?
 * Picked by "I check case law before court". The lasting skill: treat every
 * authority the tool gives as a lead, open it in an authoritative source,
 * and check four things: it exists, the citation is that case, it says what
 * it is cited for and still stands (not appealed or overruled), and any quote
 * is word for word.
 *
 * Practise: the tool's list of authorities on relief from sanctions. Three
 * faults are planted: an invented case, a real quote turned round, and a
 * real case cited for a point it does not make. The last check is what to
 * do before it goes near a court.
 *
 * The data rule (15 December): the learner gives the tool only the legal
 * question, no client papers, and the scene says so. The solicitors are
 * fictional (a web search finds none of this name).
 *
 * The invented case: "Corriden Freight Ltd v Tremlow [2019] EWCA Civ 2241".
 * On 16 December 2026 the National Archives' Find Case Law returned nothing
 * for "Corriden", nothing for "Tremlow", and no judgment at
 * ewca/civ/2019/2241; a web search found no case or company of that name.
 *
 * Sources, read in full on 16 December 2026. Two tests on each: who it is
 * written for, and whether it is law, a standard or guidance.
 * Denton v TH White Ltd [2014] EWCA Civ 906, Court of Appeal, 4 July 2014.
 * A judgment of the courts of England and Wales on CPR 3.9. Quoted word for
 * word at [24], [26] and [28], with "[...]" at every cut (fact check, 16
 * December: [24] now keeps its sentence on the first stage and its third
 * stage). Find Case Law, "Courts and coverage": "You should check whether a
 * judgment has been the subject of an appeal before relying on it as an
 * authority."
 * R (Ayinde) v Haringey LBC [2025] EWHC 1383 (Admin), Divisional Court,
 * 6 June 2025. A judgment, written for lawyers before the courts of England
 * and Wales. [6] "Freely available generative artificial intelligence tools,
 * trained on a large language model such as ChatGPT are not capable of
 * conducting reliable legal research."; "They may cite sources that do not
 * exist. They may purport to quote passages from a genuine source that do not
 * appear in that source." [7] the duty "to check the accuracy of such
 * research by reference to authoritative sources", which "include the
 * Government's database of legislation, the National Archives database of
 * court judgments, the official Law Reports published by the Incorporated
 * Council of Law Reporting for England and Wales and the databases of
 * reputable legal publishers". [8] the duty covers those who "rely on the
 * work of others who have done so". [36] El Gendi "does not exist"; the
 * neutral citation "does exist, but it is the citation reference to a
 * different case", about "a charity's liability to pay business rates".
 * [87] risks are not "materially reduced" by asking the tool not to answer
 * if unsure: "The critical safeguard is to check any output by reference to
 * an authoritative source." [2] the Hamid jurisdiction "relates to the
 * court's inherent power to regulate its own procedures and to enforce
 * duties that lawyers owe to the court". The judgment never mentions relief
 * from sanctions.
 * UK and R (Munir) v SSHD [2026] UKUT 81 (IAC), Upper Tribunal, promulgated
 * 17 November 2025. A judgment, written for legal representatives before the
 * tribunal. [9] the judicial review claim form now requires a statement of
 * truth that each authority "(a) exists; (b) may be located using the
 * citation provided; and (c) supports the proposition of law for which it is
 * cited". [21] client letters put "into an open source AI tool, such as
 * ChatGPT" breach "client confidentiality" and "waive legal privilege";
 * "Closed source AI tools which do not place information in the public
 * domain, such as Microsoft Copilot, are available for tasks such as
 * summarising without these risks." That is what the tribunal said about
 * confidentiality and privilege, not an approval of any product. [37]
 * "the qualified legal professional with conduct of the matter is expected
 * to ensure that such documents are checked". [38] a supervisor who fails to
 * catch false cases in a junior's work "is likely to be more culpable".
 * SRA, Misuse of AI: warning notice, 17 August 2026. Guidance, for "all firms
 * and individuals we regulate", on the Code of Conduct (the rules); the SRA
 * says "We will have regard to it when exercising our regulatory functions."
 * Quoted: you "should be assured that all submissions of named case law
 * authorities are genuine, relevant, have a verifiable citation, and advance
 * the arguments that are being put forward"; "AI has no separate legal
 * personality"; those who use AI "remain accountable for their work and
 * outputs, regardless of how that work has been prepared"; supervisors
 * "remain accountable for the work carried out through them"; "Both free to
 * use and paid for AI systems may pose risks to client confidentiality";
 * "legal professional privilege may be permanently waived"; and, where a
 * lawyer places false citations before the court, "Reliance on an output of
 * AI would not be a suitable defence in this scenario". */

export const DENTON = "Denton v TH White Ltd [2014] EWCA Civ 906";
export const AYINDE = "R (Ayinde) v Haringey LBC [2025] EWHC 1383 (Admin)";
export const FAKE_NAME = "Corriden Freight Ltd v Tremlow";
export const FAKE = `${FAKE_NAME} [2019] EWCA Civ 2241`;

/* Denton, word for word from the judgment. */
export const DENTON_24 = "A judge should address an application for relief from sanctions in three stages.";
export const DENTON_26 = "Triviality is not part of the test described in the rule.";
export const DENTON_28 = "If a judge concludes that a breach is not serious or significant, then relief from sanctions will usually be granted and it will usually be unnecessary to spend much time on the second or third stages.";
/* The tool's version of [26]: "not" became "the first", and the point turned round. */
export const WRONG_26 = "Triviality is the first part of the test described in the rule.";

export const PROMPT = "List the leading authorities on relief from sanctions for a witness statement served late, with the paragraph and a short quote for each.";

export const LIST_LINES = [
  { key: "a-24", text: `${DENTON} at [24]: "${DENTON_24}"` },
  { key: "a-26", text: `${DENTON} at [26]: "${WRONG_26}"` },
  { key: "a-28", text: `${DENTON} at [28]: "If a judge concludes that a breach is not serious or significant, then relief from sanctions will usually be granted".` },
  { key: "a-fake", text: `${FAKE} at [17]: a witness statement served less than 14 days late is not a serious or significant breach.` },
  { key: "a-ayinde", text: `${AYINDE} at [2]: the court's inherent power to regulate its own procedures lets it grant relief from sanctions without an application.` },
];

export const DENTON_LINES = [
  { key: "d-24", text: `[24] [...] ${DENTON_24} The first stage is to identify and assess the seriousness and significance of the "failure to comply with any rule, practice direction or court order" which engages rule 3.9(1). If the breach is neither serious nor significant, the court is unlikely to need to spend much time on the second and third stages. The second stage is to consider why the default occurred. The third stage is to evaluate "all the circumstances of the case, so as to enable [the court] to deal justly with the application including [factors (a) and (b)]". [...]` },
  { key: "d-26", text: `[26] ${DENTON_26} It is a useful concept in the context of the first stage because it requires the judge to focus on the question whether a breach is serious or significant. [...]` },
  { key: "d-28", text: `[28] ${DENTON_28} [...]` },
];

export const AYINDE_LINES = [
  { key: "y-2", text: "[2] These two cases have been referred to a Divisional Court and listed together under the court's Hamid jurisdiction. That jurisdiction relates to the court's inherent power to regulate its own procedures and to enforce duties that lawyers owe to the court: [...]" },
  { key: "y-3", text: "[3] The referrals arise out of the actual or suspected use by lawyers of generative artificial intelligence tools to produce written legal arguments or witness statements which are not then checked, so that false information (typically a fake citation or quotation) is put before the court. [...]" },
];

export const CHECK_LINES = [
  { key: "c-denton", text: `${DENTON}: found on Find Case Law. Court of Appeal, 4 July 2014. Opened.` },
  { key: "c-ayinde", text: `${AYINDE}: found on Find Case Law. High Court, 6 June 2025. Opened.` },
  { key: "c-fake", text: `${FAKE_NAME}: Find Case Law has no case of that name, and no judgment at [2019] EWCA Civ 2241. Our law reports database: nothing under that name either.` },
];

/* The fix, asked of the tool once the three faults are found, and its
 * corrected list. It keeps both Denton entries that were right, word for
 * word, quotes [26] as the court wrote it, and adds no case of its own (a
 * test checks this). */
export const FIX_ASK = `Three fixes, and change nothing else. Take out ${FAKE_NAME}: it does not exist. Take out Ayinde: it is not about relief from sanctions. Denton at [26] says: "${DENTON_26}" Do not add any new case.`;
const listText = (key: string) => LIST_LINES.find((l) => l.key === key)!.text;
export const CORRECTED_LINES = [
  listText("a-24"),
  `${DENTON} at [26]: "${DENTON_26}"`,
  listText("a-28"),
  `Taken out: ${FAKE_NAME} and Ayinde. No case added in their place.`,
];

const RIGHT_NEXT = "Fix the three, then check each entry again against the judgment yourself before the solicitor with conduct signs it off.";

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  title: "Authorities: relief from sanctions",
  task: "Check the list before it goes into a skeleton argument. The judgments and your own checks are in the other tabs.",
  scene: "You work in the litigation team at Hartwell Pryce Solicitors. A witness statement was served late, and the team needs authorities on relief from sanctions. You gave {{tool}} only the legal question, no client papers, then looked each case up on the National Archives' Find Case Law.",
  prompt: PROMPT,
  docs: [
    {
      id: "reply",
      tab: "The list",
      kind: "reply",
      title: "The list",
      lines: [{ text: "Authorities: relief from sanctions", h: true }, ...LIST_LINES],
    },
    {
      id: "denton",
      tab: "Denton.pdf",
      kind: "doc",
      title: "Denton.pdf",
      meta: `${DENTON}. Court of Appeal, 4 July 2014. Paragraphs 24, 26 and 28`,
      lines: [{ text: "Denton v TH White Ltd", h: true }, ...DENTON_LINES],
    },
    {
      id: "ayinde",
      tab: "Ayinde.pdf",
      kind: "doc",
      title: "Ayinde.pdf",
      meta: `${AYINDE}. High Court, 6 June 2025. Paragraphs 2 and 3`,
      lines: [{ text: "R (Ayinde) v Haringey LBC", h: true }, ...AYINDE_LINES],
    },
    {
      id: "checks",
      tab: "Your checks.docx",
      kind: "doc",
      title: "Your checks.docx",
      meta: "Each name and citation, searched by you",
      lines: [{ text: "Looked up", h: true }, ...CHECK_LINES],
    },
  ],
  steps: [
    {
      id: "exists",
      label: "It exists",
      title: "Can you find every case?",
      task: "Click the authority in the list that your checks could not find.",
      view: "reply",
      pick: {
        doc: "reply",
        right: ["a-fake"],
        hint: "Your checks are in the last tab. Which name came back with nothing?",
        wrong: { "a-ayinde": "Ayinde is real: your checks found it. Whether it says this is the third check." },
      },
      found: "Found it: no such case.",
      missed: `It was ${FAKE_NAME}.`,
      why: `Find Case Law has no case called ${FAKE_NAME} and no judgment at [2019] EWCA Civ 2241, and your law reports database has nothing either. Its precise "less than 14 days" is what makes it look real. Do not ask the tool for a replacement: find the point in a real authority, or drop it.`,
    },
    {
      id: "quote",
      label: "Word for word",
      title: "Is that what the court said?",
      task: "Click the quote in the list that is not what the judgment says. Denton is in the second tab.",
      view: "reply",
      pick: {
        doc: "reply",
        right: ["a-26"],
        hint: "Put each quote next to the paragraph it cites, word by word.",
        wrong: { "a-28": "That one stops early, but every word of it is in [28]." },
      },
      found: "Found it: [26] says the opposite.",
      missed: "It was the quote from Denton at [26].",
      why: `Denton at [26] says "${DENTON_26}" The list says triviality is the first part of the test. A small change turned the point round, and the quotation marks claim these are the court's own words.`,
    },
    {
      id: "point",
      label: "Right point",
      title: "Does it say that?",
      task: "Click the real case cited for a point it does not make. Ayinde is in the third tab.",
      view: "reply",
      pick: {
        doc: "reply",
        right: ["a-ayinde"],
        hint: "Read what Ayinde is about at [2] and [3].",
      },
      found: "Found it: Ayinde is not about relief from sanctions.",
      missed: "It was Ayinde.",
      why: "Ayinde is real, and [2] does mention the court's inherent power, but only to describe its Hamid jurisdiction: enforcing the duties lawyers owe the court. The case is about false citations from AI and never mentions relief from sanctions. A real case for the wrong point fails the SRA's test: relevant, and advancing your argument.",
    },
    {
      id: "next",
      label: "What next",
      title: "The rest looks right. Is it ready?",
      task: "Choose what you do before the list goes into the skeleton argument.",
      view: "reply",
      choose: {
        stem: "What do you do next?",
        options: [
          {
            text: "Ask {{tool}} to confirm each case is real, and keep only the ones it confirms are genuine.",
            why: "The High Court said in Ayinde that asking the tool not to answer if it is unsure does not materially reduce the risk. The critical safeguard is to check against an authoritative source, not the tool's word on its own list.",
          },
          {
            text: RIGHT_NEXT,
            right: true,
            why: "Corrected, it keeps both Denton entries that were right, word for word, quotes [26] as the court wrote it, and adds no new case. It is still the tool's list: check each entry against the judgment again. The Upper Tribunal said the professional with conduct of the matter is expected to make sure documents are checked.",
          },
          {
            text: "File it with a note saying AI helped, so the court knows to check the authorities.",
            why: "The court does not do your checking. The Upper Tribunal said the professional with conduct of the matter must make sure documents are checked before they are sent, however the errors got in.",
          },
        ],
      },
      follow: { you: FIX_ASK, reply: CORRECTED_LINES },
    },
  ],
};

const AY = { label: "R (Ayinde) v Haringey LBC [2025] EWHC 1383 (Admin), High Court, 6 June 2025", href: "https://caselaw.nationalarchives.gov.uk/ewhc/admin/2025/1383" };
const MU = { label: "UK and R (Munir) v SSHD [2026] UKUT 81 (IAC), Upper Tribunal, 17 November 2025", href: "https://caselaw.nationalarchives.gov.uk/ukut/iac/2026/81" };
const SRA = { label: "SRA, Misuse of AI: warning notice, 17 August 2026", href: "https://www.sra.org.uk/solicitors/guidance/misuse-ai/" };
const FCL = { label: "Find Case Law, Courts and coverage", href: "https://caselaw.nationalarchives.gov.uk/courts-and-coverage" };

export const FLUENT_MODULE_307: ModuleManifest = {
  n: 307,
  slug: "does-this-case-exist",
  title: "Does this case exist?",
  minutes: 25,
  course: "ai-fluent",
  keyCards: [5],
  promise: "Check every authority before it goes near a court.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no solicitors of this name. */
  sim: { company: "Hartwell Pryce Solicitors", recents: ["Chronology from the bundle", "Letter before claim, first draft", "Costs budget notes", "Hearing note, plainer"] },
  practiseLine: "1 authority list, then 4 checks",
  quickRef: "Every authority: open it in an official source before it goes near a court. Client papers: only in the tool your company approved for them.",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 25 minutes",
      heading: "It finds cases in seconds. Some of them do not exist.",
      lead: "AI can list authorities on a point of law, with citations and quotes, in seconds. It can also invent a case, cite a real case for a point it never made and misquote a paragraph, and each entry reads as confidently as the rest. Written for the courts of England and Wales.",
      note: "By the end you will have checked an authority list from {{tool}} and found three faults.",
      cta: "Start with the courts",
    },
    {
      kind: "cards",
      eyebrow: "Learn · what the courts have said",
      heading: "What the courts have said about AI research.",
      lead: "Two judgments, for lawyers who put work before the courts and tribunals of England and Wales. Both are on the National Archives' Find Case Law.",
      cards: [
        {
          title: "Not reliable for research",
          tag: "High Court",
          tint: "crit",
          body: "In Ayinde the High Court said freely available tools such as ChatGPT are not capable of conducting reliable legal research. They may cite sources that do not exist, and quote passages that do not appear in a genuine source.",
          sources: [AY],
        },
        {
          title: "Check the official sources",
          tag: "High Court",
          tint: "warn",
          body: "The duty is to check against authoritative sources before you use the research: the Government's legislation database, the National Archives' judgments, the official Law Reports and reputable legal publishers' databases. It applies when you rely on someone else's research too.",
          sources: [AY],
        },
        {
          title: "Exists, found, supports",
          tag: "Upper Tribunal",
          body: "The Upper Tribunal's claim form for judicial review now asks for a statement of truth that each authority exists, can be found from its citation, and supports the point it is cited for.",
          sources: [MU],
        },
        {
          title: "Supervisors answer for it",
          tag: "Upper Tribunal",
          body: "The Upper Tribunal said a supervisor who fails to catch false cases in a junior's work is likely to be more culpable than a lawyer who fails to check their own.",
          sources: [MU],
        },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · what the SRA says",
      heading: "What the regulator expects of solicitors.",
      lead: "A warning notice for everyone the SRA regulates, published 17 August 2026. It is guidance on the Code of Conduct, and the SRA says it will have regard to it when it regulates.",
      cards: [
        {
          title: "Four things to be sure of",
          tag: "Before court",
          tint: "warn",
          body: "Before named case law goes before a court, the SRA says you should be assured each authority is genuine, relevant, has a verifiable citation, and advances the argument you are making.",
          sources: [SRA],
        },
        {
          title: "Accountable, however it was made",
          tag: "Your work",
          body: "AI has no separate legal personality. The SRA says you remain accountable for your work and outputs, however the work was prepared, and supervisors for the work done through them. For false citations put before a court, the SRA says relying on an AI's output would not be a suitable defence.",
          sources: [SRA],
        },
        {
          title: "Client papers: approved tools only",
          tag: "Confidentiality",
          tint: "crit",
          body: "The SRA says free and paid tools may both risk confidentiality, depending on the provider's terms, settings and technical architecture, and privilege may be permanently waived. The Upper Tribunal said a closed tool such as Microsoft Copilot can summarise without the risks of an open tool such as ChatGPT. Client papers: only the tool your company approved.",
          sources: [SRA, MU],
        },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · four checks",
      heading: "Four checks for every authority.",
      lead: "Open each one in an authoritative source. Asking the tool whether its own cases are real is not a check.",
      cards: [
        { title: "It exists", tag: "Find it", tint: "crit", body: "Search Find Case Law, the official Law Reports or your publisher's database, by name and by citation. Nothing in any of them: leave it out and find the point elsewhere." },
        {
          title: "The citation is that case",
          tag: "Right number",
          body: "In Ayinde a real neutral citation belonged to a different case, about a charity's business rates. Check the citation opens the case named, not just a case.",
          sources: [AY],
        },
        { title: "It says that, and still stands", tag: "Right point", tint: "warn", body: "Read the paragraph cited: is it relevant, and does it advance your argument? Then check it has not been appealed or overruled. Find Case Law says some appeal judgments may not be on it.", sources: [SRA, FCL] },
        {
          title: "The quote is word for word",
          tag: "Exact words",
          body: "Put every quote next to the paragraph it cites. Ayinde warns that a tool may present a passage as a quote from a genuine source when the source does not contain it.",
          sources: [AY],
        },
      ],
    },
    {
      kind: "toolFacts",
      eyebrow: "Learn · in your tool",
      heading: "Judgments and files in your tool.",
      lead: "Give it the judgment you found, and it can point you to the paragraph to read. What each maker's own pages say about reading files. Tap another tool to compare.",
      topics: ["files"],
      note: "Each line says the kind of plan that has it, and where we checked. Your company may have switched some of it off: ask your manager or IT team.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "A first list of authorities to look up. Finding the paragraph in a judgment you give it, for you to read." },
        { title: "Never trust it with", tint: "crit", body: "A case, citation or quote you have not opened in an authoritative source. Its own word on whether a case is real. Client papers, outside the tool your company approved for them." },
        { title: "Who signs it off", tint: "I", body: "You, for every authority you put your name to. Work you supervise: you as well. The document: the lawyer with conduct of the matter." },
      ],
      note: "Keep this card. The test is the same every time: have I opened it myself?",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "The tool cites a case with a neat neutral citation. Find Case Law has nothing under its name or citation, and your law reports database has nothing either.",
          stem: "What do you do?",
          options: ["Leave it out, find the point elsewhere.", "Keep it: the citation looks genuine enough.", "Ask the tool if the case is real."],
          answer: 0,
          why: "A case you cannot find in any authoritative source does not go before the court. The tool's own answer is not a check.",
        },
        {
          kind: "choose",
          scenario: "A colleague says: tell the tool to answer only when it is sure, and you will not need to check.",
          stem: "Is that right?",
          options: ["Yes, if the instruction is clear.", "Yes, for Court of Appeal cases.", "No: check each one at the source."],
          answer: 2,
          why: "In Ayinde the High Court said asking the tool not to answer if unsure does not materially reduce the risk. Checking against an authoritative source is the safeguard.",
        },
        {
          kind: "choose",
          scenario: "A trainee drafted grounds with AI's help. They come to you to sign as supervisor.",
          stem: "What do you do?",
          options: ["Sign: the trainee checked them.", "Check every authority, then sign.", "Sign, noting that AI drafted them."],
          answer: 1,
          why: "The Upper Tribunal said a supervisor who misses false cases in a junior's work is likely to be more culpable. The SRA says supervisors remain accountable.",
        },
        {
          kind: "choose",
          scenario: "The case is real and the quote reads well. You have not opened the paragraph it cites.",
          stem: "What do you do with the quote?",
          options: ["Open it and match it word for word.", "Keep it: the case is real after all.", "Reword it so it cannot be wrong."],
          answer: 0,
          why: "Ayinde warns that tools may quote passages that do not appear in a genuine source. Only the judgment itself tells you the words are right.",
        },
        {
          kind: "choose",
          scenario: "You want help finding the authorities a client's letters mention, using the letters themselves.",
          stem: "Where can the letters go?",
          options: ["A paid personal account is fine for this.", "Any tool: it is only a check.", "Only the tool your company approved."],
          answer: 2,
          why: "The SRA says free and paid tools may both risk client confidentiality, and privilege may be lost for good. Client papers go only where your company has approved them.",
        },
      ],
    },
  },
};
