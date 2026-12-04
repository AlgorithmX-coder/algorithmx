"use client";

import type { ModuleDefV2 } from "../shell/types";
import { BRAND } from "../shell/tokens";
import { ButtonsSpot, DocFigure, SPOT } from "./m8Figures";
import { HEADINGS_DO } from "./m8Steps";

/* Module 8, v2: Documents. Real structure (a Title, headings, lists and a
 * table), a letter from the company template, checking spelling and a
 * colleague's tracked changes against the source, a PDF for a customer,
 * and a form filled in and uploaded to HR, all done for real in the
 * practice Word, Edge and Outlook on Northfield's documents. Wording
 * carries over the good parts of v1 (lessons/m8.tsx). Welcome facts checked
 * at source on 4 December 2026: "Essential Digital Skills for Work 2024",
 * Ipsos, commissioned by Lloyds Banking Group, published 21 January 2025:
 * attainment of Work Essential Digital Skills "unchanged compared to 2023
 * (82%)"; the share who can do the full scope of 20 Work tasks "nudging up
 * to almost half (46% in 2023 vs 48% in 2024)". */

const m8: ModuleDefV2 = {
  id: "m8",
  number: 8,
  part: 3,
  partLabel: "Part 3: Documents",
  title: "Documents",

  welcome: {
    tag: "Make documents people can find their way round, trust and use: real headings, letters from the template, careful checking, PDFs and forms.",
    hero: { open: ["word:Downloads/Holiday request form.docx"], caption: "A practice copy of Word on Windows 11, open on HR's holiday request form. Everything in it is pretend." },
    primer: {
      term: "A document",
      what: "A letter, a procedure, a notice or a form, made in Word. Good ones have real headings and lists, say only what the facts say, and go out as a PDF so they look the same for everyone.",
      key: "Ctrl+S",
      example: "Daniel asks you to confirm Kent Bakery's Christmas delivery in writing. You start from the company letterhead, fill in every gap from his email, check it, save it in Letters and send Imran the PDF.",
      returns: "Imran gets a tidy letter with the right date, the template stays clean for the next one, and the Word file is safe in the right folder. That is what this module teaches.",
    },
    outcomes: ["Give a document a real Title, headings, lists and a table", "Start a letter from the company template and fill in every gap", "Check spelling and a colleague's tracked changes against the source", "Make a PDF after the last fix, check it and send it", "Fill in a form and upload it as a PDF"],
    tools: [
      { name: "Word", color: BRAND.word, glyph: "doc", blurb: "Where documents are written, laid out, checked and turned into PDFs.", here: true },
      { name: "Edge", color: BRAND.edge, glyph: "browser", blurb: "Where you read a PDF before it goes, and upload forms to the HR site." },
      { name: "Outlook", color: BRAND.outlook, glyph: "mail", blurb: "Where the facts arrive, and where the PDF goes to the customer." },
      { name: "File Explorer", color: BRAND.explorer, glyph: "folder", blurb: "Documents, Templates, Letters and Downloads: where every file lives." },
    ],
    why: "Almost every office job makes documents: a procedure for the warehouse, a letter to a customer, a form for HR. A document with real headings is quick to find your way round. A letter from the template never carries the last customer's address. A careful check against the source catches the wrong date before it costs money. And a PDF looks the same on every screen. Those are the everyday skills this module practises.",
    whyPunch: "Structure it. Check it against the source. Send the PDF.",
    clipping: {
      kicker: "From the research",
      fact: "Fewer than half of UK adults can do all 20 of the everyday digital tasks of work.",
      detail: "In a 2024 survey of UK adults, 48% could do the full set of 20 digital work tasks, up from 46% in 2023.",
      source: "Essential Digital Skills for Work 2024, Ipsos for Lloyds Banking Group, published 21 January 2025.",
    },
    now: {
      stat: "82%",
      label: "of the people surveyed had the essential digital skills for work.",
      body: "Most people have the basics. Doing every task well is rarer: fewer than half can. Clear, careful documents are one of the ways to stand out, and you are practising them here.",
      source: "Essential Digital Skills for Work 2024, Ipsos for Lloyds Banking Group, published 21 January 2025.",
    },
    jobs: ["Office administrator", "Administrative assistant", "Receptionist", "Customer service assistant", "HR assistant", "Warehouse administrator", "Team secretary"],
  },

  brief: {
    company: "Northfield Supplies",
    address: "Unit 2, Abbey Trade Park, Leicester LE4 5AA",
    you: "You are the new office administrator.",
    manager: { name: "Daniel Okafor", role: "Office Manager" },
    today: "Today is documents day. You tidy up the goods-in procedure, write Kent Bakery a letter from the template, check the fire drill notice and Sarah's changes, send Imran next year's prices as a PDF, and book your Christmas holiday on the HR site.",
    note: "Morning! A few documents today. Use the templates, check every fact against where it came from, and anything that goes outside the company goes as a PDF. If you're not sure of a fact, ask: never guess.",
    where: "Your desk PC",
    using: "Word, Edge and Outlook on Windows 11",
  },

  glossary: [
    { term: "style", definition: "A named look for a kind of line, chosen in Styles on the Home tab. It tells Word what the line is.", example: "Title, Heading 1, Normal." },
    { term: "Title", definition: "The style for a document's own name, once, at the very top.", example: "Goods-in procedure." },
    { term: "Heading 1", definition: "The style for each main section. Word lists real headings in the Navigation pane.", example: "When a delivery arrives." },
    { term: "Normal", definition: "The style for ordinary sentences. Most of any document is Normal.", example: "Count every pallet against the delivery note." },
    { term: "numbered list", definition: "Steps in order, numbered by Word: they renumber themselves when one is added or moved.", example: "1. Check the delivery note." },
    { term: "bulleted list", definition: "Points in no particular order, each with a bullet.", example: "Tell Accounts about any shortage." },
    { term: "table", definition: "Boxes in rows and columns, so facts line up.", example: "Name, Job, Phone." },
    { term: "Navigation pane", definition: "View, Navigation Pane: a list of the document's real headings. Click one to jump to it.", example: "Who to ask." },
  ],

  lessons: [
    {
      id: "m8l1",
      title: "Headings, lists and tables",
      short: "Structure",
      minutes: 11,
      learn: [
        {
          h: "Here is a document with real structure",
          body: ["This is the goods-in procedure as it should be. Its name at the top is in the Title style (3); each section starts with a real Heading 1 (4). Both are chosen in Styles (1), on the Home tab.", "The steps are a numbered list and the points a bulleted list (5, 6), made with the buttons at (2). The contacts sit in a table (7). And every heading is listed in the Navigation pane (8)."],
          figure: <DocFigure />,
        },
        {
          h: "Styles give a line its job",
          body: ["Click anywhere in a line, then a style: Title for the document's name, Heading 1 for each section, Normal for ordinary sentences. You do not need to select the words first.", "A style sets the look and tells Word what the line is. So the Navigation pane can list it, a screen reader can say it is a heading, and every heading matches."],
          figure: <DocFigure focus={["styles", "title", "heading"]} />,
          tip: "Normal is the style for ordinary sentences. Most of any document is Normal.",
        },
        {
          h: "Never fake a heading with bold",
          body: ["This is the same procedure as Daniel typed it. The first line was made bold and big (1), so it looks like a title, but Word sees an ordinary line of Normal text (2).", "Nothing shows in the Navigation pane (3), nobody can jump to a section, and a screen reader reads it as one long run of text."],
          figure: <DocFigure fake />,
          bad: [{ text: "Normal text, Bold, size 16", note: "Looks like a heading. Is not one." }],
          good: [{ text: "Click in the line, then Heading 1", note: "A real heading, matching every other." }],
        },
        {
          h: "Numbers for steps, bullets for the rest",
          body: ["Steps that happen in order get Numbering (5): Check the note, count the pallets, write down what is short. Points in no order get Bullets (6).", "Select the lines, then press the button. Never type 1. yourself: typed numbers do not renumber when a step is added or moved."],
          figure: <DocFigure focus={["lists", "numbered", "bulleted"]} />,
          bad: [{ text: "1. Check the driver has a delivery note.", note: "Typed by hand: just characters." }],
        },
        {
          h: "A simple table",
          body: ["A table (7) lines facts up in rows and columns: a name, a job, a phone number. Click where it goes, then Insert, Table, and point at the size you need: 3 by 3.", "Type in the first box, then press Tab to move to the next. Tab in the very last box adds a new row."],
          figure: <DocFigure focus={["table"]} />,
          tip: "Put headings in the top row, like Name, Job and Phone, so every column says what it holds.",
        },
      ],
      doIt: HEADINGS_DO,
      check: [
        {
          kind: "spot",
          q: "You want a section heading. Which do you press?",
          picture: (p) => <ButtonsSpot {...p} buttons={[SPOT.bold, SPOT.heading1, SPOT.size]} />,
          spots: [
            { id: "heading1", label: "Heading 1", correct: true, why: "A real heading: in the Navigation pane, and read out as a heading." },
            { id: "bold", label: "Bold", why: "That only changes the look. Word still sees ordinary text." },
            { id: "size", label: "Font size", why: "Bigger is still ordinary text. Use a style." },
          ],
        },
        {
          kind: "choice",
          q: "When do you use Numbering rather than Bullets?",
          options: [
            { text: "For steps that happen in order", correct: true, why: "First this, then that: numbers show the order." },
            { text: "For any list longer than three", why: "Length does not matter; order does." },
            { text: "Never: type the numbers yourself", why: "Typed numbers do not renumber when a step moves." },
          ],
        },
        {
          kind: "choice",
          q: "You press Tab in the last box of a table. What happens?",
          options: [
            { text: "A new row is added", correct: true, why: "Handy for one more name." },
            { text: "The table is deleted", why: "Tab never deletes anything." },
            { text: "The cursor leaves the table", why: "In the last box, Tab adds a row." },
          ],
        },
      ],
    },
  ],

  cheatsheet: {
    title: "Documents: the quick guide",
    blurb: "Everything from this module on one page. You do not need to memorise any of it: open this whenever you are not sure, then close it and carry on.",
    sample: {
      title: "A document with real structure",
      caption: "A Title, real headings, lists and a table. Tap a row under the picture to light that part up.",
      picture: <DocFigure />,
    },
    groups: [
      {
        heading: "Structure",
        entries: [
          { code: "Styles", what: "Home tab. Click in the line, then Title, Heading 1 or Normal.", example: "Never bold for a heading." },
          { code: "Numbering, Bullets", what: "Select the lines, then the button. Numbers for steps in order.", example: "Never type 1." },
          { code: "Insert, Table", what: "Point at the size. Tab moves to the next box.", example: "3 by 3." },
          { code: "Navigation Pane", what: "View tab. Lists every real heading.", example: "Click one to jump." },
        ],
      },
    ],
  },

  takeaway: "Give documents real structure, start from the template, check every fact against its source, and send a PDF made after the last fix.",
  outcomes: ["Give a document a real Title, headings, lists and a table", "Start a letter from the company template, fill every gap and keep the template clean", "Check spelling, and accept or reject a colleague's changes against the source", "Make a PDF after the last fix, check it in Edge, and email it", "Fill in a form and upload it as a PDF"],
  next: { id: "m9", title: "Files and sharing", blurb: "Name, save and share files the way offices expect." },
};

export default m8;
