"use client";

import type { ModuleDefV2 } from "../shell/types";
import { BRAND } from "../shell/tokens";
import { CopilotFigure, FormulaFigure, NeverFigure, PromptFigure, SummaryFigure } from "./m12Figures";
import { CHECK_DO, DRAFT_DO, FORMULA_DO, GOOD_BAD_DO, NEVER_DO } from "./m12Steps";
import { DELIVERY } from "../win11/copilot/jobs";

/* Module 12, v2: AI as your assistant. A nervous new starter learns, by
 * doing it on the practice computer with a practice copy of the work
 * Copilot app, what an AI assistant is good at (tidying, drafting,
 * explaining) and bad at (facts it sounds sure of), how to ask so the first
 * draft is worth having, to check everything it gives back against
 * something trusted, and what never goes into a prompt. The same habits go
 * for ChatGPT and every other AI tool. Every reply in the practice copy is
 * scripted: nothing goes to a real AI.
 *
 * Welcome facts: Business insights and impact on the UK economy, Office for
 * National Statistics, 2 April 2026 (26% of UK businesses reported using
 * at least one type of AI technology in late March 2026, up 8 percentage
 * points on a year before; 45% of businesses with 250 or more employees).
 * No claims about how any tool handles data beyond: your company decides
 * which AI tools are safe for work; if unsure, ask your manager or IT. */

const COPILOT = "#4C6FE0";

const m12: ModuleDefV2 = {
  id: "m12",
  number: 12,
  part: 4,
  partLabel: "Part 4: The everyday office",
  title: "AI as your assistant",

  welcome: {
    tag: "Use Copilot to tidy notes, draft emails and explain formulas, check what it gives you, and keep secrets out of it.",
    hero: { open: ["copilot"], caption: "A practice copy of the work Copilot app on Windows 11. Its replies are written in advance for these lessons, so you can practise safely: nothing you type goes to a real AI, and nothing is kept." },
    primer: {
      term: "Prompt",
      what: "What you type into an AI assistant: the job you want done, and everything it needs to know to do it well.",
      key: "Enter",
      example: `Write a short, friendly email to Rita at Oak Street Deli. Her delivery has moved to ${DELIVERY.now}, ${DELIVERY.between}. Say sorry.`,
      returns: "A first draft you can use, once you have checked it. A vague prompt gets a vague draft. That is what this module teaches.",
    },
    outcomes: ["Open the work Copilot and know it by its shield", "Give it the jobs it does well, and catch it when it sounds sure and is wrong", "Ask for an email with who, what, when, tone and length, and fix the draft before it goes", "Have a formula explained, prove you understand it, and test a formula it writes", "Check a summary against its source, and keep names, bank details and passwords out of every prompt"],
    tools: [
      { name: "Copilot", color: COPILOT, glyph: "chat", blurb: "The AI assistant that comes with a work Microsoft 365 account. The same habits go for ChatGPT and the others.", here: true },
      { name: "Outlook", color: BRAND.outlook, glyph: "mail", blurb: "Where its drafts become real emails, once you have fixed them." },
      { name: "Excel", color: BRAND.excel, glyph: "sheet", blurb: "Formulas it can explain, and formulas it can get wrong." },
      { name: "Word and Notepad", color: BRAND.word, glyph: "doc", blurb: "The documents and notes you give it, and check it against." },
    ],
    why: "More and more offices have an AI assistant built in, and new starters are expected to use it sensibly. It is quick at the dull parts: tidying notes, a first draft, explaining a formula. It also writes wrong things in a confident voice, and it will happily take anything you paste in. You do not need to know how it works inside: you need three habits. Ask clearly, check everything, never paste secrets.",
    whyPunch: "Ask clearly. Check everything. Never paste secrets.",
    clipping: {
      kicker: "From the research",
      fact: "26% of UK businesses reported using at least one type of AI technology in late March 2026.",
      detail: "That was up 8 percentage points in a year. Among businesses with 250 or more employees, it was 45%.",
      source: "Business insights and impact on the UK economy, Office for National Statistics, published 2 April 2026.",
    },
    now: {
      stat: "45%",
      label: "of UK businesses with 250 or more employees used AI in late March 2026.",
      body: "In bigger offices it is already close to half, and it is growing everywhere. Knowing how to use it well, and when not to trust it, is part of an office job now. You are practising it here.",
      source: "Business insights and impact on the UK economy, Office for National Statistics, published 2 April 2026.",
    },
    jobs: ["Office administrator", "Receptionist", "Accounts assistant", "Customer service adviser", "Team secretary", "HR assistant", "Warehouse administrator"],
  },

  brief: {
    company: "Northfield Supplies",
    address: "Unit 2, Abbey Trade Park, Leicester LE4 5AA",
    you: "You are the new office administrator.",
    manager: { name: "Daniel Okafor", role: "Office Manager" },
    today: "Northfield has just switched on Copilot for everyone. Today you use it to tidy your notes, draft a customer email, understand a spreadsheet and summarise a policy, and you check everything it gives you before anyone else sees it.",
    note: "Morning! Copilot is now on everyone's computer: it's the one with the green shield, signed in with your work account. Use it for drafts and donkey work, but your name goes on what you send, so check it first. And no passwords or anyone's personal details in it, ever. If you're unsure, ask me or Ravi.",
    where: "Your desk PC",
    using: "Copilot, Outlook, Excel, Word and Notepad on Windows 11",
  },

  glossary: [
    { term: "AI assistant", definition: "A program you type to in ordinary words, which writes an answer back: a draft, a summary, an explanation.", example: "Copilot, ChatGPT." },
    { term: "Copilot", definition: "Microsoft's AI assistant. The work version comes with a Microsoft 365 work account and shows a green shield.", example: "The sparkle icon on the taskbar." },
    { term: "prompt", definition: "What you type into an AI assistant: the job, and what it needs to know.", example: "Turn these notes into three bullet points." },
    { term: "reply", definition: "What the assistant writes back. A first go, to check before you use it.", example: "A draft email." },
    { term: "the shield", definition: "The green shield in the work Copilot: you are signed in with your work account, in the tool your company has chosen.", example: "Top right of the window." },
    { term: "made up (hallucinated)", definition: "Something an AI writes that sounds right but is not true: a wrong number, a rule that does not exist.", example: "A 10% voucher nobody offers." },
    { term: "placeholder", definition: "A gap in square brackets that the AI leaves for you to fill in.", example: "[Your Name]." },
    { term: "summary", definition: "The main points of something longer, in fewer words. Check it against the original, both ways.", example: "A returns policy in five lines." },
    { term: "formula bar", definition: "The box above Excel's grid that shows the formula in the cell you clicked, not just its answer.", example: "=SUMIF(A2:A9,...)." },
    { term: "COUNTIF", definition: "An Excel formula that counts the cells in a range that match what you ask for.", example: "=COUNTIF(E2:E9,\"Hold\")." },
    { term: "personal data", definition: "Anything about a living person who can be identified: name, address, NI number, bank details.", example: "Sam's payroll row." },
    { term: "NI number", definition: "National Insurance number: a personal number everyone working in the UK has. Never put it in an AI tool.", example: "QQ 12 34 56 C (a made-up one)." },
  ],

  lessons: [
    {
      id: "m12l1",
      title: "What AI is good and bad at",
      short: "Good and bad at",
      minutes: 12,
      learn: [
        {
          h: "Here is Copilot at work",
          body: ["This is the work Copilot app, opened from the taskbar (1). New chat (2) starts a fresh job; your chats are kept on the left (3). The green shield (4) shows you are in the work Copilot, signed in with your work account.", "You type your prompt in the box (5), and can add a file to it (6). Under it, a line you should take at its word (7)."],
          figure: <CopilotFigure />,
        },
        {
          h: "What it is good at",
          body: ["Copilot is good with words you give it: tidying rough notes, making a long email shorter, writing a first draft, explaining a formula or a sentence you do not understand.", "In each of those, you can see whether the answer is right, because you gave it what it needed."],
          figure: <CopilotFigure focus={["box", "pills"]} />,
          good: [{ text: "Turn these notes into three bullet points: (your notes)", note: "Your words in, tidier words out." }],
        },
        {
          h: "What it is bad at",
          body: ["It is bad at facts it has to supply itself: phone numbers, prices, dates, names, rules. It puts together words that sound right, and a wrong number sounds exactly as sure as a right one.", "So use it for the words, and get the facts from somewhere you trust: your own lists, the email, the person."],
          bad: [{ text: "What is Harlow Packaging's phone number?", note: "It will answer, sounding sure. Check it on the Supplier list." }],
        },
        {
          h: "The work one, with the shield",
          body: ["Your company decides which AI tools are safe for work. At Northfield, it is the work Copilot with the green shield. If you are not sure which tool to use, ask your manager or IT.", "The same habits go for ChatGPT and every other AI tool."],
          figure: <CopilotFigure focus={["shield", "line"]} />,
        },
      ],
      doIt: GOOD_BAD_DO,
      check: [
        {
          kind: "choice",
          q: "Which of these is Copilot most likely to get right?",
          options: [
            { text: "Turning your own notes into three bullet points", correct: true, why: "You gave it the words, and you can see if it kept them right." },
            { text: "A supplier's phone number", why: "It has to supply the fact itself, and can get it wrong while sounding sure." },
            { text: "Today's price of a delivery", why: "A fact it has to supply: check it somewhere you trust." },
          ],
        },
        {
          kind: "choice",
          q: "Copilot gives you a phone number and sounds certain. What do you do?",
          options: [
            { text: "Use it: it sounded certain", why: "It sounds just as certain when it is wrong." },
            { text: "Check it against your own records before using it", correct: true, why: "Sounding sure is not the same as being right." },
            { text: "Ask Copilot if it is sure", why: "It will usually say yes. Check it somewhere you trust." },
          ],
        },
        {
          kind: "choice",
          q: "What does the green shield in Copilot tell you?",
          options: [
            { text: "Everything it says has been checked", why: "No: AI-generated content may be incorrect, shield or not." },
            { text: "You can paste in anything at all", why: "Never passwords, or anyone's personal or bank details." },
            { text: "You are in the work Copilot, signed in with your work account", correct: true, why: "The one your company has chosen for work." },
          ],
        },
      ],
    },
    {
      id: "m12l2",
      title: "Asking it to draft an email",
      short: "Drafting an email",
      minutes: 12,
      learn: [
        {
          h: "A vague prompt and a good one",
          body: ["On the left, a prompt with nothing in it (1), and what it got: a template full of gaps (2). On the right, a prompt that says who it is to (3), what has changed (4), and the tone and length (5).", "The good prompt got a real draft. Even so, it changed the time (6). A draft is a first go, not the finished email."],
          figure: <PromptFigure />,
        },
        {
          h: "What a good prompt says",
          body: ["Brief it like a colleague who knows nothing about it: who the email is to, what it needs to say (the real facts: days, times, numbers), how it should sound, and how long it should be."],
          figure: <PromptFigure focus={["who", "what", "tone"]} />,
          good: [{ text: `Write a short, friendly email to Rita at Oak Street Deli. Her delivery has moved to ${DELIVERY.now}, ${DELIVERY.between}. Say sorry.`, note: "Who, what, when, tone, length." }],
          bad: [{ text: "Write an email about a delivery change", note: "It can only guess." }],
        },
        {
          h: "Fix it before it goes",
          body: ["Copy the draft into a new email and read every line against what you know. Take out Copilot's own words at the top (\"Here's a draft you can use\"), fill every gap in square brackets, check every day, time and number, and put the subject in the Subject box.", "Your name goes on it, so it has to be right."],
          figure: <PromptFigure focus={["gaps", "check"]} />,
        },
      ],
      doIt: DRAFT_DO,
      check: [
        {
          kind: "choice",
          q: "Which prompt will get the most useful draft?",
          options: [
            { text: "Write an email to a supplier", why: "It does not know who, about what, or by when." },
            { text: "Write a short, polite email to Tom at Harlow asking for a delivery date for order 4436 by Friday", correct: true, why: "Who, what, when, tone and length: all there." },
            { text: "Email Tom", why: "Nothing for it to work with." },
          ],
        },
        {
          kind: "choice",
          q: "Copilot's draft ends \"Kind regards, [Your Name]\". What do you do?",
          options: [
            { text: "Put your own name in place of the gap before you send it", correct: true, why: "Square brackets are gaps for you to fill." },
            { text: "Send it: the customer will understand", why: "It looks careless, and the customer sees it." },
            { text: "Ask Copilot to send it", why: "You send it, once it is right." },
          ],
        },
        {
          kind: "choice",
          q: "The draft says the delivery is between 9am and 11am. Sarah said 8am to 10am. What happened?",
          options: [
            { text: "Copilot changed a detail; put the right time in", correct: true, why: "It can change a fact without saying so. Check every detail." },
            { text: "Sarah must be wrong", why: "Sarah gave you the facts. Copilot only drafted the words." },
            { text: "It does not matter", why: "The customer would wait at the wrong time." },
          ],
        },
      ],
    },
    {
      id: "m12l3",
      title: "Asking it to explain a formula",
      short: "Explaining a formula",
      minutes: 13,
      learn: [
        {
          h: "Here is a formula, taken apart",
          body: ["This SUMIF formula has three parts: where it looks (1), what it looks for (2), and what it adds (3). It picks only some rows (4), and the cell shows the answer (5).", "Copilot can explain a formula like this in plain words, if you give it the formula itself."],
          figure: <FormulaFigure />,
        },
        {
          h: "Give it the formula, not the answer",
          body: ["Copilot cannot see your screen. Click the cell, and copy the formula from the formula bar above the grid. The cell itself only shows the answer, and the answer tells Copilot nothing."],
          figure: <FormulaFigure focus={["range", "what", "sum", "total"]} />,
          good: [{ text: "What does this formula do? =SUMIF(A2:A9,\"Harlow Packaging\",D2:D9)", note: "The formula, from the formula bar." }],
          bad: [{ text: "What does 1,296 mean?", note: "Only the answer: it cannot know." }],
        },
        {
          h: "Prove you understand it",
          body: ["Before you change anything, predict what will happen. If you can say what the total will be after an amount changes, you understand the formula, not just Copilot's explanation."],
          figure: <FormulaFigure focus={["rows"]} />,
        },
        {
          h: "Test what it writes",
          body: ["When Copilot writes a formula for you, it does not know your columns unless you say. A formula can work without any error and still look in the wrong place.", "Put it in, then check the answer against the list yourself. If it is wrong, read which columns it uses. And always use the formula, not the number it shows: a formula keeps up when the list changes."],
          tip: "Tell it your columns in the prompt: \"The Status is in column E, rows 2 to 9.\"",
        },
      ],
      doIt: FORMULA_DO,
      check: [
        {
          kind: "choice",
          q: "You want Copilot to explain the formula in G2. What do you give it?",
          options: [
            { text: "The number G2 shows", why: "The answer alone tells it nothing about the formula." },
            { text: "Nothing: it can see your spreadsheet", why: "It cannot see your screen." },
            { text: "The formula, copied from the formula bar", correct: true, why: "That is what it needs to explain." },
          ],
        },
        {
          kind: "choice",
          q: "Copilot's COUNTIF shows 0, but you can see three invoices on hold. What now?",
          options: [
            { text: "Trust the formula: Copilot wrote it", why: "The list says three. The formula is wrong." },
            { text: "Check which column the formula counts, and correct it", correct: true, why: "No error does not mean right. It counted the wrong column." },
            { text: "Type 3 in the cell instead", why: "A typed number will not change when the list does." },
          ],
        },
        {
          kind: "choice",
          q: "Why predict the result before you change a number?",
          options: [
            { text: "It shows you really understand the formula", correct: true, why: "If you can predict it, you know what it does." },
            { text: "Excel needs you to", why: "Excel does not mind. It is for you." },
            { text: "It makes the formula work faster", why: "It is a check on your understanding, not on Excel." },
          ],
        },
      ],
    },
    {
      id: "m12l4",
      title: "Checking what it wrote",
      short: "Checking it",
      minutes: 12,
      learn: [
        {
          h: "Here is a summary beside its source",
          body: ["On the left, the policy itself (1). On the right, Copilot's summary of it. It reads well, and it has three mistakes: a wrong amount (2), something the policy never says (3), and a rule it left out (4)."],
          figure: <SummaryFigure />,
        },
        {
          h: "Side by side",
          body: ["Snap the source to one half of the screen and the summary to the other (Windows + Left, Windows + Right). Then read them together, line by line."],
          figure: <SummaryFigure focus={["source"]} />,
        },
        {
          h: "Read it both ways",
          body: ["First, take each line of the summary and find it in the source: that catches what is wrong or made up. Then take each line of the source and find it in the summary: that catches what is missing.", "A made-up promise in a customer summary is the worst kind of mistake: someone will hold you to it."],
          figure: <SummaryFigure focus={["amount", "invented", "missing"]} />,
        },
      ],
      doIt: CHECK_DO,
      check: [
        {
          kind: "choice",
          q: "How do you find what Copilot's summary left out?",
          options: [
            { text: "Read the summary again, carefully", why: "You cannot see what is not there by reading only the summary." },
            { text: "Take each line of the source and look for it in the summary", correct: true, why: "Reading the source first shows you what is missing." },
            { text: "Ask Copilot what it left out", why: "It may not know. Check against the source." },
          ],
        },
        {
          kind: "choice",
          q: "The summary mentions a 10% voucher. The policy does not. What do you do?",
          options: [
            { text: "Leave it in: it sounds generous", why: "It is not our policy." },
            { text: "Add it to the policy", why: "Only the company decides its policy." },
            { text: "Take it out: Copilot made it up", correct: true, why: "A customer would hold you to a promise nobody made." },
          ],
        },
        {
          kind: "choice",
          q: "Your manager asks for a summary and Copilot has written one. When is it ready to send?",
          options: [
            { text: "As soon as Copilot finishes", why: "It can be wrong, and still read well." },
            { text: "When you have checked it against the source and fixed it", correct: true, why: "Your name is on it." },
            { text: "When it sounds right", why: "Mistakes in a summary sound right too." },
          ],
        },
      ],
    },
    {
      id: "m12l5",
      title: "What you must never paste in",
      short: "Never paste in",
      minutes: 12,
      learn: [
        {
          h: "Here is a prompt that should never be sent",
          body: ["This prompt asks a fair question, and carries things that should never go into any AI tool: who someone is (1), their bank details (2), and a password (3).", "All the sum needs is the rate and the hours (4)."],
          figure: <NeverFigure />,
        },
        {
          h: "People's details stay out",
          body: ["Names, National Insurance numbers, addresses, dates of birth and bank details are other people's, given to the company for one job. Take them out and ask about the job itself.", "Even in the work Copilot: it has the job, not the person."],
          figure: <NeverFigure focus={["name", "bank", "keep"]} />,
          good: [{ text: "How do I work out a week's holiday pay for someone on £11.44 an hour, 22.5 hours a week?", note: "The sum, not the person." }],
          bad: [{ text: "Sam Evans, NI QQ 12 34 56 C, sort code 40-22-16...", note: "Someone's details, gone." }],
        },
        {
          h: "Passwords never",
          body: ["A password or sign-in code is for you alone: never in an AI tool, an email or a chat. Watch the clipboard: if you copied a whole email with a password in it, do not paste it into a prompt. Type what you need in your own words."],
          figure: <NeverFigure focus={["password"]} />,
        },
        {
          h: "The tool your company has chosen",
          body: ["Your company decides which AI tools are safe for work. Use that one, and nothing else, for work. If you are unsure, ask your manager or IT.", "These habits go for ChatGPT and every other AI tool, at work and at home."],
          tip: "Three rules cover it: ask clearly, check everything, never paste secrets.",
        },
      ],
      doIt: NEVER_DO,
      check: [
        {
          kind: "choice",
          q: "Priya asks you to use Copilot to work out holiday pay for a colleague. What goes in your prompt?",
          options: [
            { text: "The hourly rate and the hours, and nothing about who", correct: true, why: "That is all the sum needs." },
            { text: "The whole payroll row, so it has everything", why: "Names, NI numbers and bank details never go in." },
            { text: "Just their name, so it knows who", why: "It does not need to know who." },
          ],
        },
        {
          kind: "choice",
          q: "You copied an email that has your new password in it. You want Copilot's help with a reply. What do you do?",
          options: [
            { text: "Paste it all in: it is the work Copilot", why: "Not even the work one. Passwords are for you alone." },
            { text: "Paste it, then delete the chat", why: "It has already gone in." },
            { text: "Type what you need in your own words, without the password", correct: true, why: "A password never goes into an AI tool." },
          ],
        },
        {
          kind: "choice",
          q: "A colleague uses a free AI website for customer emails. What do you tell them?",
          options: [
            { text: "Use the AI tool the company has chosen; if unsure, ask the manager or IT", correct: true, why: "Your company decides which tools are safe for work." },
            { text: "It is fine if it is a well-known website", why: "Only the company's chosen tool, for work." },
            { text: "Nothing: it is their business", why: "Customer emails carry customers' details." },
          ],
        },
      ],
    },
  ],

  cheatsheet: {
    title: "AI as your assistant: the quick guide",
    blurb: "Ask clearly, check everything, never paste secrets. Everything from this module on one page, for Copilot, ChatGPT and any AI tool.",
    sample: {
      title: "The Copilot app, part by part",
      caption: "Where things are in the work Copilot. Tap a row under the picture to light that part up.",
      picture: <CopilotFigure />,
    },
    groups: [
      {
        heading: "Ask clearly",
        entries: [
          { code: "Who, what, when", what: "Who it is to, the real facts, the days and times.", example: `Rita at Oak Street Deli, ${DELIVERY.now}, ${DELIVERY.time}.` },
          { code: "Tone and length", what: "How it should sound, and how long.", example: "Short, friendly, say sorry." },
          { code: "Give it the thing", what: "Paste the notes, add the file, copy the formula from the formula bar.", example: "Files, or type / in the box." },
          { code: "Say your columns", what: "For a formula, tell it where things are.", example: "Status is in column E." },
        ],
      },
      {
        heading: "Check everything",
        entries: [
          { code: "Facts", what: "Numbers, prices, dates and names: check them somewhere you trust.", example: "The Supplier list, not Copilot." },
          { code: "Drafts", what: "Take out its chatter, fill the [gaps], check every detail, add a subject.", example: "[Your Name] becomes Jordan." },
          { code: "Formulas", what: "Test the answer against the list. Use the formula, not a typed number.", example: "0 on hold? Look again." },
          { code: "Summaries", what: "Side by side with the source, read both ways.", example: "Wrong, made up, missing." },
        ],
      },
      {
        heading: "Never paste secrets",
        entries: [
          { code: "People's details", what: "Names, NI numbers, addresses, dates of birth.", example: "Ask about the job, not the person." },
          { code: "Bank details", what: "Sort codes and account numbers, anyone's.", example: "Never." },
          { code: "Passwords and codes", what: "Yours or anyone's. Watch what is on the clipboard.", example: "Type it in your own words." },
          { code: "The right tool", what: "Your company decides which AI tools are safe for work.", example: "Unsure? Ask your manager or IT." },
        ],
      },
    ],
  },

  takeaway: "Use the AI tool your company has chosen, give it the job and everything it needs, and treat what it gives back as a first go: check facts against something you trust, fix drafts before they go, test formulas, and read summaries beside their source. Never put a password, or anyone's personal or bank details, into a prompt.",
  outcomes: ["Open the work Copilot, tidy notes with it, and catch a confidently wrong phone number on the Supplier list", "Draft a customer email with a proper prompt, and fix its gap, its chatter and its wrong time before sending", "Have a formula explained, predict a change correctly, and correct a formula that counted the wrong column", "Find the wrong amount, the made-up voucher and the missing rule in a summary, and send a corrected one", "Ask for help without names, bank details or a password, tell a colleague which AI to use at work, and write your own three rules"],
  next: { id: "m13", title: "Show what you can do", blurb: "Write a CV that shows your skills and pass the tests agencies set." },
};

export default m12;
