/**
 * The words and pictures on the three individual course landings: AI
 * Cleared, AI Fluent and Cyber Awareness at /ai-cleared, /ai-fluent and
 * /cyber-awareness (owner, 2026-12-07: from the homepage each course has its
 * own landing; Cyber Secured, all three for a firm, stays on /corporate).
 *
 * One shared page (CourseLanding.tsx) reads one entry here. The module list
 * is not here: it comes from each course's own manifests (landingModules.ts),
 * and the price comes from the consumer catalogue, so neither can drift.
 *
 * Copy rules (owner): British English, no em-dashes, state the benefit and
 * never the denial, nothing free, no invented figures. Every fact below is
 * taken from the course manifests, the course definitions
 * (app/ai-cleared/engine/courses.ts), the sign-in doors or the /corporate
 * page. "{price}" is replaced with the catalogue price on the page.
 *
 * AI Cleared's module count and length come from app/ai-cleared/salesFacts.ts,
 * the one place they are set for every sales page.
 *
 * Client-safe: plain data, no imports beyond types and that plain constant.
 */

import { ClearedCountWord, ClearedLength, clearedCountWord, clearedLength, clearedModuleRange } from "@/app/ai-cleared/salesFacts";
import { FLUENT_SALES, FluentCoreWord, fluentCoreWord, fluentFinishTitle, fluentLeastLength, fluentModuleCount, fluentModuleRange, fluentPickWord, fluentTitle } from "@/app/ai-fluent/salesFacts";

export type LandingSlug = "ai-cleared" | "ai-fluent" | "cyber-awareness";

export const LANDING_SLUGS: readonly LandingSlug[] = ["ai-cleared", "ai-fluent", "cyber-awareness"];

/** A real screen from the course, captured from the course player and saved
 * as WebP under public/course-landings/<slug>/ (file.webp at 1600 wide and
 * file-960.webp). */
export interface LandingShot {
  id: string;
  /** The tab under the hero laptop, or the step title in How it works. */
  label: string;
  file: string;
  alt: string;
}

export interface LandingStep extends LandingShot {
  text: string;
  /** The window title above the screen. */
  cap: string;
}

export interface LandingCopy {
  slug: LandingSlug;
  /** The wordmark, split into the plain word and the accented one. */
  word: [string, string];
  meta: { title: string; description: string };
  /** The photograph behind the hero (public/corporate, the office set). */
  photo: { jpg: string; webp?: string; position: string };
  hero: {
    eyebrow: string;
    h1: [plain: string, accent: string];
    /** The lead: the course name in bold, then the rest. */
    lead: string;
    /** The second and third trust lines; the first is always the price. */
    trust: [string, string];
    caption: string;
    shots: LandingShot[];
  };
  who: {
    h2: [plain: string, accent: string];
    lede: string;
    /** One fact in a box under the lede. A source is shown when the figure is a statistic. */
    fact: { big: string; text: string; source?: { label: string; href: string } };
    rows: { tag: string; situation: string; outcome: string }[];
  };
  learn: {
    h2: [plain: string, accent: string];
    lede: string;
    /** The wide panel under the modules, when the course has one. */
    finale?: { tag: string; title: string; text: string };
  };
  how: {
    h2: [plain: string, accent: string];
    lede: string;
    steps: LandingStep[];
  };
  included: [title: string, text: string][];
  faq: { q: string; a: string }[];
  close: { h2: [plain: string, accent: string]; text: string };
}

/* Shared lines. The firm line is the owner's wording from the brief. */
export const FIRM_LICENCE_LINE = "Your firm has a licence? Open the invite link from your admin while signed in.";
export const FIRMS_LINE = { text: "Training a team? Cyber Secured gives your whole firm all three courses.", link: "See Cyber Secured", href: "/corporate" };
export const REAL_SCREENS_LINE = "These are real screens from the course, not drawings.";

const FAQ_FIRM = {
  q: "My firm has a Cyber Secured licence. What do I do?",
  a: "Your seat already opens AI Cleared, AI Fluent and Cyber Awareness. Open the invite link from your admin while signed in, and your seat is waiting.",
};
const FAQ_PRICE = {
  q: "What does it cost?",
  a: "One payment of {price}, VAT included, and the course is yours for life. It runs in your web browser, so there is nothing to install.",
};

const AI_TOOLS_FAQ = {
  q: "Which AI tools does it cover?",
  a: "Microsoft 365 Copilot, ChatGPT, Gemini and Claude, at every tier, from a personal account to an enterprise workspace. You pick the one you use and practise in a copy of it. Every vendor fact carries the date it was last checked.",
};

export const LANDING: Record<LandingSlug, LandingCopy> = {
  "ai-cleared": {
    slug: "ai-cleared",
    word: ["AI", "Cleared"],
    meta: {
      title: "AI Cleared | AlgorithmX",
      description: `Use AI tools at work safely and with confidence. ${ClearedCountWord} short modules on what is safe to paste and into which account, how to get the answer when the data cannot go in, and how to check what comes back, practised in a live AI sandbox on invented data.`,
    },
    photo: { jpg: "/corporate/desk-row.jpg", webp: "/corporate/desk-row.webp", position: "70% center" },
    hero: {
      eyebrow: "// AI at work · What is safe to paste",
      h1: ["Use AI at work with ", "confidence."],
      lead: `teaches you what is safe to type into an AI tool and into which account, how to get the result you need when the data cannot go in, and how to check what comes back. You practise inside a copy of the tool you already use, on invented data, in ${clearedCountWord} short modules.`,
      trust: [`${ClearedCountWord} modules, ${clearedLength}`, "A live AI sandbox"],
      caption: "The course you learn on. It runs in your browser.",
      shots: [
        {
          id: "paste",
          label: "The paste test",
          file: "hero-paste",
          alt: "AI Cleared Module 2 in a copy of Microsoft Copilot: a prompt chasing an overdue invoice, and the grader beside it marking the bank details as restricted and the client name as confidential, with the reason for each.",
        },
        {
          id: "accounts",
          label: "Your account",
          file: "hero-accounts",
          alt: "AI Cleared Module 1: the settings of a copy of Copilot open on Privacy, with the switches that decide whether your conversations train the model, and the coach explaining each one.",
        },
        {
          id: "sources",
          label: "Checking sources",
          file: "hero-sources",
          alt: "AI Cleared Module 4: a confident Copilot reply citing three sources, and the coach asking you to open each one to find the source that does not exist.",
        },
        {
          id: "prove",
          label: "Prove it",
          file: "hero-prove",
          alt: "AI Cleared Module 2, Prove: a question asking which data class a line belongs to, answered, with the reason shown underneath.",
        },
      ],
    },
    who: {
      h2: ["Whether you use AI every day ", "or you are about to start."],
      lede: "AI tools are now part of ordinary office work. AI Cleared shows you what each account can take, whether it is the Copilot your workplace licenses or the tool you prefer on your own account, and how to get the result either way.",
      fact: {
        big: "4",
        text: "AI tools to practise on: Microsoft 365 Copilot, ChatGPT, Gemini and Claude, at every tier from a personal account to a work account.",
      },
      rows: [
        {
          tag: "Already using AI",
          situation: "You paste emails and documents into AI to save time.",
          outcome: "Know in seconds what can go into a prompt, and what stays out.",
        },
        {
          tag: "New to AI at work",
          situation: "Your workplace is bringing in Copilot or ChatGPT.",
          outcome: "Start with the right habits from your very first prompt.",
        },
        {
          tag: "Handling client data",
          situation: "You work with client names, contracts, payroll or bank details.",
          outcome: "Get the work done without giving away a client, a colleague or a bank detail.",
        },
        {
          tag: "Relying on the answer",
          situation: "You act on what the tool tells you.",
          outcome: "Catch the invented source, the hidden instruction and the file that should never have been open.",
        },
      ],
    },
    learn: {
      h2: [`${ClearedCountWord} modules, `, "everything you need to use AI safely."],
      lede: `In the order you need them, ${clearedModuleRange} minutes each. Every module but the last ends with five questions, and four right completes it. The last ends with ten, and eight right completes the course.`,
      finale: {
        tag: "The final check",
        title: "Ten questions to finish",
        text: `The last module closes the course with ten questions drawn from all ${clearedCountWord} modules, four of them from the desk closest to your job.`,
      },
    },
    how: {
      h2: [`${clearedModuleRange} minutes at a time, `, "in a real AI tool."],
      lede: "Every module runs in three parts: Learn, Practise and Prove. Take it in sittings; every module you finish is saved.",
      steps: [
        {
          id: "learn",
          label: "Learn one idea",
          text: "A short page in plain English: what happens to your words, and the rule that follows from it.",
          cap: "Learn: one idea at a time",
          file: "how-learn",
          alt: "An AI Cleared Learn page: four kinds of AI account, from a personal account to a self-hosted model, with who can read what you type in each.",
        },
        {
          id: "practise",
          label: "Practise in the tool",
          text: "Write the prompt the way you would on a busy day. The grader shows exactly what would have left the building, and why. Nothing is ever sent.",
          cap: "Practise: a live AI, with the grader beside it",
          file: "how-practise",
          alt: "The AI Cleared paste test in a copy of Copilot: the prompt, the reply, and the grader listing each piece of data by class with the reason.",
        },
        {
          id: "prove",
          label: "Prove it",
          text: "Five questions at the end of every module, each answered with the reason. Four right and the module is done.",
          cap: "Prove: five questions, each with its reason",
          file: "how-prove",
          alt: "An AI Cleared Prove question about an instruction hidden inside a supplier document, answered, with the reason shown.",
        },
        {
          id: "keep",
          label: "Keep your progress",
          text: "Your course home shows every module you have finished and takes you straight to the next one.",
          cap: "Your course home, saved as you go",
          file: "how-home",
          alt: `The AI Cleared course home: a progress ring, the ${clearedCountWord} modules with the finished ones ticked, and a button to carry on.`,
        },
      ],
    },
    included: [
      [`All ${clearedCountWord} modules and the final check`, "From what happens to what you type, through getting the answer without the data, to what to do on the day something has already gone in."],
      ["A live AI sandbox", "Practise in a copy of Copilot, ChatGPT, Gemini or Claude, on invented data."],
      ["Checked as you go", "Every prompt marked the moment you send it, with the reason in plain words."],
      ["Your progress saved", "Every module you finish is kept on your course home."],
      ["Nothing to install", "Any laptop or desktop with a web browser."],
    ],
    faq: [
      AI_TOOLS_FAQ,
      {
        q: "Does it matter which AI tool I use?",
        a: "The account matters more than the tool. Work data goes into an account your company gave you, such as the Copilot your workplace licenses; nothing from work goes into a personal one, such as Claude on your own account. Module 3 shows you five ways to get the result you need on a personal account.",
      },
      {
        q: "Does it cover AI hallucination?",
        a: "Yes, by name and by habit. Module 4 shows the three shapes it takes (invented citations, invented figures, confident wrong answers), why it happens, and the two-minute check to run before anything AI-written goes to a client.",
      },
      {
        q: "What happens to what I type in the practice?",
        a: "The course runs entirely on invented clients, colleagues and messages, and the sandbox stops any send that looks like a real identifier and explains why. Practice chats are never stored: the course keeps your progress and scores.",
      },
      {
        q: "How long does it take?",
        a: `${ClearedLength} in all, in ${clearedCountWord} modules of ${clearedModuleRange} minutes each. Each module saves as you go, so you can take it in sittings.`,
      },
      FAQ_FIRM,
      FAQ_PRICE,
    ],
    close: {
      h2: ["Ready to use AI ", "with confidence?"],
      text: `${ClearedCountWord} short modules, a live sandbox and a clear rule for every AI account.`,
    },
  },

  "ai-fluent": {
    slug: "ai-fluent",
    word: ["AI", "Fluent"],
    meta: {
      title: "AI Fluent | AlgorithmX",
      description: `Get real work done with AI. ${fluentModuleCount} short modules in all: everyone takes the ${fluentCoreWord} core ones and the finish, and picks at least ${fluentPickWord} more from ${FLUENT_SALES.choosable} by the work they do. Practised on everyday office tasks, with a prompt playbook to keep.`,
    },
    photo: { jpg: "/corporate/aisle.jpg", webp: "/corporate/aisle.webp", position: "62% center" },
    hero: {
      eyebrow: "// AI at work · Prompting and workflows",
      h1: ["Get real work done ", "with AI."],
      lead: `starts with ${fluentCoreWord} core modules on asking, giving the tool the right material, checking and handing over a whole job. Then you pick at least ${fluentPickWord} more from ${FLUENT_SALES.choosable} by the work you do. You keep a playbook of the prompts that worked.`,
      trust: [`${fluentModuleCount} short modules, ${fluentLeastLength}`, "A prompt playbook to keep"],
      caption: "The course you learn on. It runs in your browser.",
      shots: [
        {
          id: "brief",
          label: "The brief",
          file: "hero-brief",
          alt: "AI Fluent Module 2 in a copy of Excel: February's supplier invoice sheet, and the brief to fix a saved request so its first answer needs no fixing by hand.",
        },
        {
          id: "prompt",
          label: "Better prompts",
          file: "hero-prompt",
          alt: "AI Fluent Module 2 in a copy of Copilot: a request for five short points for two new agency cleaners, the answer, and the coach marking the send Fluent on reader, format, length and material.",
        },
        {
          id: "summarise",
          label: "Summarise",
          file: "hero-summarise",
          alt: "AI Fluent Module 6 in a copy of Copilot: an answer drawn from three expenses files, with the line that cites a page 6 that does not exist found and marked.",
        },
        {
          id: "research",
          label: "Research",
          file: "hero-research",
          alt: "AI Fluent Module 9 in a copy of Copilot: an answer on minimum pay with a link for each point, and last year's rate for Saturday staff found and marked.",
        },
      ],
    },
    who: {
      h2: ["For everyone who uses AI at work ", "and wants more from it."],
      lede: "Used like a search box, an AI tool fills every gap with an average. AI Fluent shows you how to brief it like a colleague, so the first reply is close and the next one is right.",
      fact: {
        big: String(fluentModuleCount),
        text: `short modules in all: the ${fluentCoreWord} core ones, the finish, and ${FLUENT_SALES.choosable} to pick from by the work you do.`,
      },
      rows: [
        {
          tag: "Getting average answers",
          situation: "You use AI already, and the replies need a lot of fixing.",
          outcome: `You practise it in ${fluentTitle(102)}, a core module.`,
        },
        {
          tag: "Long documents",
          situation: "Reports, threads and spreadsheets land on your desk every week.",
          outcome: `You can pick ${fluentTitle(202)}.`,
        },
        {
          tag: "Writing all day",
          situation: "Emails, letters and updates fill your day.",
          outcome: `You can pick ${fluentTitle(201)}, and ${fluentTitle(204)}.`,
        },
        {
          tag: "Checking the answer",
          situation: "You want to know when to trust what the tool tells you.",
          outcome: `You practise it in ${fluentTitle(104)}, a core module.`,
        },
      ],
    },
    learn: {
      h2: [`${FluentCoreWord} core modules, then your pick, `, "then your own job."],
      lede: `The ${fluentCoreWord} core modules first, then at least ${fluentPickWord} you pick by the work you do, then a real piece of your own work. Each module takes ${fluentModuleRange} minutes, and each before the last ends with five questions.`,
      finale: {
        tag: "The final task",
        title: fluentFinishTitle,
        text: "The last module: one real piece of your own work, from brief to checked result, then the final assessment.",
      },
    },
    how: {
      h2: ["One short module at a time, ", "on the tasks you already do."],
      lede: "Every module runs in three parts: Learn, Practise and Prove. Take it in sittings; every module you finish is saved.",
      steps: [
        {
          id: "learn",
          label: "Learn one idea",
          text: "A short page in plain English, with examples of what a good prompt carries and what changes when it does.",
          cap: "Learn: one idea at a time",
          file: "how-learn",
          alt: "An AI Fluent Learn page: four jobs an AI tool does well with long files, each with what it is good for.",
        },
        {
          id: "practise",
          label: "Practise on real work",
          text: "Your AI gives an answer with mistakes in it. You check it against the papers it was given, find what is wrong and put it right.",
          cap: "Practise: find what is wrong, put it right",
          file: "how-practise",
          alt: "An AI Fluent practice in a copy of Copilot: a complaints log with the one complaint the summary left out highlighted, and the coach confirming it was found.",
        },
        {
          id: "prove",
          label: "Prove it",
          text: "Five questions at the end of each module, each answered with the reason; four right and the module is done. The last module ends with the final assessment: ten questions, eight to pass.",
          cap: "Prove: five questions, each with its reason",
          file: "how-prove",
          alt: "An AI Fluent Prove question: a summary says all 40 returns were checked but the sheet has 43 rows; the right answer is chosen, with the reason.",
        },
        {
          id: "keep",
          label: "Keep your playbook",
          text: "Save the prompts that worked to your own playbook, private to you, and find them again on your course home.",
          cap: "Your course home and your playbook",
          file: "how-home",
          alt: "The AI Fluent course home: Module 4 ready to resume, a progress ring at 30 per cent, the core modules with the finished ones ticked, and one prompt saved to the playbook.",
        },
      ],
    },
    included: [
      [`All ${fluentModuleCount} modules and the final task`, `The ${fluentCoreWord} core modules, at least ${fluentPickWord} you pick by the work you do, and a real piece of your own work.`],
      ["Practice on real-looking work", "Copilot, ChatGPT, Gemini and Claude, with Word, Excel, Outlook and Teams."],
      ["Checked as you go", "Each practice marks what you got right and what you missed."],
      ["Your prompt playbook", "The prompts that worked, saved and private to you."],
      ["Nothing to install", "Any laptop or desktop with a web browser."],
    ],
    faq: [
      AI_TOOLS_FAQ,
      {
        q: "Does it cover AI hallucination?",
        a: "Yes, in the work itself: the figure the tool guessed in a table, the source that reads perfectly and does not exist, and checking as a reflex before anything goes out.",
      },
      {
        q: "Which order should I take AI Cleared and AI Fluent in?",
        a: "Whichever suits you. Each course stands on its own: AI Cleared covers what is safe to put into a tool, and AI Fluent covers getting good work out of it.",
      },
      {
        q: "What happens to what I type in the practice?",
        a: `Most of the course runs on invented companies, people and messages. What you type reaches the AI model in three places: the practices in Module 1, ${fluentTitle(101)}, and Module 2, ${fluentTitle(102)}, where you write to the AI about practice material, and the last module, where you write a request for a piece of your own work, with square brackets in place of real details, like [client name]. Before a send reaches the model, our server checks it and stops one that looks like it holds a real email address, mobile number, National Insurance number, sort code, account number or card number. It cannot spot every kind of personal data, so keep to the practice material. We do not store your practice chats: the course keeps your progress and scores, your tool and the modules you picked, your notes, and a prompt only if you save it to your own playbook, which is private to you.`,
      },
      FAQ_FIRM,
      FAQ_PRICE,
    ],
    close: {
      h2: ["Ready to get more ", "from AI?"],
      text: `${fluentModuleCount} short modules in all, real tasks to practise on and a playbook you keep.`,
    },
  },

  "cyber-awareness": {
    slug: "cyber-awareness",
    word: ["Cyber", "Awareness"],
    meta: {
      title: "Cyber Awareness | AlgorithmX",
      description: "Spot the scam before it lands. Eight short modules on phishing, passwords, devices, data, invoice fraud, deepfakes and reporting, taught from real cases and practised on an invented working day.",
    },
    photo: { jpg: "/corporate/blue-hour.jpg", position: "55% center" },
    hero: {
      eyebrow: "// Cyber security · Scams and phishing",
      h1: ["Spot the scam ", "before it lands."],
      lead: "teaches you to recognise the attacks aimed at people rather than systems, from phishing and fake invoices to copied voices. Every module is taught from real, reported cases and practised on an invented working day.",
      trust: ["Eight modules, about 2 hours", "Real, reported cases"],
      caption: "The course you learn on. It runs in your browser.",
      shots: [
        {
          id: "inbox",
          label: "Your inbox",
          file: "hero-inbox",
          alt: "Cyber Awareness Module 2: a practice Outlook inbox with a shared document email open, a phone with texts beside it, and the coach asking you to look behind the sender before you decide.",
        },
        {
          id: "invoice",
          label: "Invoices",
          file: "hero-invoice",
          alt: "Cyber Awareness Module 6: a supplier invoice open in a practice Outlook, and the checks to make before deciding to pay, hold or verify it.",
        },
        {
          id: "call",
          label: "Phone calls",
          file: "hero-call",
          alt: "Cyber Awareness Module 7: an incoming call on a practice phone from someone calling themselves the IT Service Desk, and the coach on what to check.",
        },
        {
          id: "cafe",
          label: "Working anywhere",
          file: "hero-cafe",
          alt: "Cyber Awareness Module 4: a café table with your laptop open on it, and the coach asking what to do about each risk around you.",
        },
      ],
    },
    who: {
      h2: ["For anyone with an inbox, ", "a phone and a password."],
      lede: "Most attacks start with a person, so the training does too. Cyber Awareness builds the habits that stop a scam, whatever your job.",
      fact: {
        big: "85%",
        text: "of UK businesses that reported a breach or attack in the past year had been hit by phishing, the most common type in the government's survey.",
        source: { label: "GOV.UK, 2025", href: "https://www.gov.uk/government/statistics/cyber-security-breaches-survey-2025/cyber-security-breaches-survey-2025" },
      },
      rows: [
        {
          tag: "A busy inbox",
          situation: "Emails, texts and messages all day, and some are not what they seem.",
          outcome: "Look past the display name and the perfect logo to the tells that still give a phish away.",
        },
        {
          tag: "Handling payments",
          situation: "You pay invoices, approve expenses or update supplier details.",
          outcome: "Check any new or changed bank details on a number you already hold.",
        },
        {
          tag: "Working anywhere",
          situation: "Home, the office, a café or a train.",
          outcome: "Keep your devices locked, up to date and as safe in a café as at your desk.",
        },
        {
          tag: "When it goes wrong",
          situation: "Something looks wrong and you want to act fast.",
          outcome: "Report it to the right person, with the details that help, and know what to do while you wait.",
        },
      ],
    },
    learn: {
      h2: ["Eight modules, ", "the attacks aimed at people."],
      lede: "Each about fifteen minutes, taught from real cases with the published source on screen. Every module ends with five questions, and four right completes it.",
    },
    how: {
      h2: ["Fifteen minutes at a time, ", "on an invented working day."],
      lede: "Every module runs in three parts: Learn, Practise and Prove. Take it in sittings; every module you finish is saved.",
      steps: [
        {
          id: "learn",
          label: "Learn from real cases",
          text: "Each idea is taught from a case reported in public, with the published source linked on screen so you can read it yourself.",
          cap: "Learn: real cases, with their sources",
          file: "how-learn",
          alt: "A Cyber Awareness Learn page on business email compromise, with UK losses and the published sources linked on each card.",
        },
        {
          id: "practise",
          label: "Practise on a working day",
          text: "Sort an inbox, take a call and check a payment request on a practice computer and phone. Nothing is ever sent.",
          cap: "Practise: a working day, on a practice computer",
          file: "how-practise",
          alt: "The Cyber Awareness data handling practice: a draft in a practice Outlook with a warning about an outside recipient, and the coach.",
        },
        {
          id: "prove",
          label: "Prove it",
          text: "Five questions at the end of every module, each answered with the reason. Four right and the module is done.",
          cap: "Prove: five questions, each with its reason",
          file: "how-prove",
          alt: "A Cyber Awareness Prove question on invoice fraud.",
        },
        {
          id: "keep",
          label: "Keep your progress",
          text: "Your course home shows every module you have finished and takes you straight to the next one.",
          cap: "Your course home, saved as you go",
          file: "how-home",
          alt: "The Cyber Awareness course home: a progress ring, the eight modules with the finished ones ticked, and a button to carry on.",
        },
      ],
    },
    included: [
      ["All eight modules", "Phishing, passwords, devices, data, invoice fraud, deepfakes and reporting."],
      ["Real, reported cases", "With the published source on screen, so you can read it yourself."],
      ["A practice computer and phone", "Outlook, Teams and a phone, working like the real ones."],
      ["Checked as you go", "Every answer marked, with the reason in plain words."],
      ["Nothing to install", "Any laptop or desktop with a web browser."],
    ],
    faq: [
      {
        q: "How does it keep up with new scams?",
        a: "By teaching from real ones. Every case in the course was reported in public, with the published source linked on screen so you can read it for yourself.",
      },
      {
        q: "What happens in the practice?",
        a: "Every client, colleague and message in the course is invented, and nothing you do in a practice is ever sent. You sort an inbox, take calls and check payment requests exactly as you would at work.",
      },
      {
        q: "How long does it take?",
        a: "About two hours in all, in eight modules of around fifteen minutes. Each module saves as you go, so you can take it in sittings.",
      },
      FAQ_FIRM,
      FAQ_PRICE,
    ],
    close: {
      h2: ["Ready to spot ", "the next one?"],
      text: "Eight short modules, real cases and the habits that stop a scam.",
    },
  },
};

/** Put the catalogue price into a line ("{price}" to "£29"). */
export function withPrice(text: string, price: string): string {
  return text.replaceAll("{price}", price);
}
