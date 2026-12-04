"use client";

import type { ModuleDefV2 } from "../shell/types";
import { BRAND } from "../shell/tokens";
import { ButtonsSpot, DocFigure, EdgePdfFigure, ExportFigure, FormFigure, HrFigure, LetterFigure, ProofFigure, ReviewFigure, SPOT, TemplatesFigure } from "./m8Figures";
import { FORM_DO, HEADINGS_DO, LETTER_DO, PDF_DO, PROOF_DO } from "./m8Steps";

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
  partLabel: "Part 3: Documents and files",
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
    { term: "template", definition: "A starting point for new documents, saved as a .dotx. Opening it makes a new copy; the template stays as it was.", example: "Northfield letterhead." },
    { term: "placeholder", definition: "Grey words in square brackets in a template, waiting to be typed over. One click chooses the whole of it.", example: "[Recipient name]." },
    { term: "Save As (F12)", definition: "Saves a copy where you choose, with the name and file type you choose.", example: "Documents > Letters, Word Document." },
    { term: "Editor", definition: "Word's spelling and grammar check, on the Review tab. It shows each slip in turn with a suggestion.", example: "remeber: remember." },
    { term: "Track Changes", definition: "While it is on, every edit is marked with the name of whoever made it, for others to accept or reject.", example: "412 struck through, 415 underlined." },
    { term: "Accept, Reject", definition: "Accept keeps a tracked change; Reject undoes it. Next goes to the next one.", example: "Reject \"second\"." },
    { term: "comment", definition: "A note in the margin, joined to the words it is about. Answer it with Reply.", example: "My extension has changed to 415." },
    { term: "PDF", definition: "A file that looks the same on every screen and printer, and cannot be changed by mistake. Made from Word with File, Export.", example: "Kent Bakery price list 2027.pdf." },
    { term: "form", definition: "A document with boxes to fill in: text boxes, lists to choose from, date pickers and tick boxes.", example: "HR's holiday request form." },
    { term: "upload", definition: "Sending a file from your computer to a website: Choose file, pick it, then Submit.", example: "The PDF, on the HR site." },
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
    {
      id: "m8l2",
      title: "Using a template",
      short: "Template",
      minutes: 11,
      learn: [
        {
          h: "Here is a new letter from the template",
          body: ["This is Northfield's letterhead template, just opened. The title bar says Document2 (1): a new, unsaved letter, not the template itself. The letterhead (2) is already in place.", "Every grey part in square brackets is a placeholder (4), waiting for you: the date (3), the address, the subject (5) and your name (6)."],
          figure: <LetterFigure />,
        },
        {
          h: "Opening a template makes a new copy",
          body: ["A template (1) is a starting point, saved as a .dotx. Its Type in File Explorer says Microsoft Word Template (2). Double-click it and Word makes a new document from it, and the template stays exactly as it was.", "So every letter starts clean, with the right letterhead and nothing left over from the last one."],
          figure: <TemplatesFigure />,
          tip: "Never type a new letter over an old one (3). Start from the template every time, so nothing from the last letter sneaks in.",
        },
        {
          h: "Click a placeholder, then type",
          body: ["Click a placeholder once (4) and the whole of it is chosen, brackets and all. Just type: your words replace it.", "For the date (3), type today's date, or use Insert, Date & Time, which always has it right."],
          figure: <LetterFigure focus={["date", "ph"]} />,
          good: [{ text: "4 December 2026", note: "Today's date, written out: hard to misread." }],
          bad: [{ text: "[Date]", note: "A letter that goes out with a placeholder in it looks careless." }],
        },
        {
          h: "Say only what the source says",
          body: ["Every fact in the letter comes from somewhere: here, Daniel's email. Copy the date, the reference and the address exactly as it gives them, and check each one against it.", "Do not add what you think is probably right: a delivery time nobody gave you, a guessed postcode. If a fact is missing, ask."],
          good: [{ text: "Your delivery will arrive on Tuesday 22 December.", note: "Exactly what the email says." }],
          bad: [{ text: "Your delivery will arrive on Tuesday 22 December at about 8am.", note: "Nobody said 8am." }],
        },
        {
          h: "Check none are left, then Save As",
          body: ["Read down the page from the top for anything grey or in square brackets, right down to your name (6).", "Then press F12 (Save As): choose the folder, type the name, and check Save as type says Word Document. Never Word Template, and never over the template itself."],
          figure: <LetterFigure focus={["sign", "name"]} />,
          tip: "Read it from the top, line by line. A missed placeholder is the most common slip with templates.",
        },
      ],
      doIt: LETTER_DO,
      check: [
        {
          kind: "choice",
          q: "Where do you start a letter on the company letterhead?",
          options: [
            { text: "Double-click the letterhead template", correct: true, why: "A clean new letter, and the template stays as it was." },
            { text: "Open last week's letter and change it", why: "Something from the old letter always slips through." },
            { text: "A blank document, then copy the logo in", why: "The template already has it all, set out properly." },
          ],
        },
        {
          kind: "choice",
          q: "You click [Date] once. What happens?",
          options: [
            { text: "The whole placeholder is chosen, ready to type over", correct: true, why: "Just type: your words replace it." },
            { text: "The cursor goes into the middle of it", why: "A placeholder is chosen whole with one click." },
            { text: "Today's date appears by itself", why: "You type it, or use Insert, Date & Time." },
          ],
        },
        {
          kind: "choice",
          q: "Daniel's email gives the delivery date but no time. What goes in the letter?",
          options: [
            { text: "The date only, as the email says it", correct: true, why: "Say only what the source says. If a time is needed, ask." },
            { text: "The date and 8am, as deliveries are usually early", why: "Nobody said 8am: a guess in writing becomes a promise." },
            { text: "Leave the date out", why: "The date is the whole point of the letter." },
          ],
        },
      ],
    },
    {
      id: "m8l3",
      title: "Checking and tracked changes",
      short: "Checking",
      minutes: 12,
      learn: [
        {
          h: "Here is Word's spelling and grammar check",
          body: ["This is Sarah's fire drill notice with Editor (1) open, on the Review tab. A red wavy line (2) marks a word Word does not know; a blue double line (3) marks grammar.", "The Editor pane shows each one in turn, with Word's suggestion (4) underneath. But look at the last line (5): nothing is marked, and the name is wrong."],
          figure: <ProofFigure />,
        },
        {
          h: "Read the suggestion, then click it",
          body: ["Click the suggestion (4) and the word is put right; Editor moves on to the next one. Read it first: now and then Word suggests the wrong word.", "Ignore Once and Ignore All are for words that really are right, such as a product name. Never press Ignore on a real slip just to make the line go away."],
          figure: <ProofFigure focus={["editor", "red", "blue", "suggest"]} />,
          bad: [{ text: "Ignore All on remeber", note: "The slip stays in, just no longer marked." }],
        },
        {
          h: "Names, dates and numbers are yours to check",
          body: ["Word cannot know a person's name (5), a delivery date or a phone number. Patal looks fine to it.", "So check every name, date and number against where it came from: the person's own email, the order, the staff list. Never guess."],
          figure: <ProofFigure focus={["name"]} />,
          good: [{ text: "Sarah Patel", note: "As her own email signs it." }],
          bad: [{ text: "Sarah Patal", note: "No red line, still wrong." }],
        },
        {
          h: "Tracked changes: someone else's edits, marked",
          body: ["When Track Changes (1) is on, every edit is marked with the person's name: added words underlined (3), removed words struck through (4), and a bar in the margin (5).", "Go through them with Next, one at a time, and choose Accept or Reject (2) for each. Check each one against what was agreed, here Daniel's email, before you choose."],
          figure: <ReviewFigure />,
          tip: "Accept All takes in every change without you reading any of them. Only use it once you have checked each one.",
        },
        {
          h: "Your own changes, and replying to a comment",
          body: ["When someone asks you to change their document with Track Changes on, turn it on (1) first, then edit: your change is marked with your name, so they can see what you did.", "A comment (6) is a note in the margin. Answer it with Reply, underneath, so question and answer stay together. New Comment would start a separate note."],
          figure: <ReviewFigure focus={["track", "comment"]} />,
          good: [{ text: "Reply: Done, changed to 415 with Track Changes on.", note: "The answer sits under the question." }],
        },
      ],
      doIt: PROOF_DO,
      check: [
        {
          kind: "spot",
          q: "Sarah's changes include one Daniel did not agree. Which button do you NOT use?",
          picture: (p) => <ButtonsSpot {...p} buttons={[SPOT.track, SPOT.acceptAll, SPOT.editor]} />,
          spots: [
            { id: "acceptAll", label: "Accept All", correct: true, why: "It would take in the change nobody agreed. Go one at a time." },
            { id: "track", label: "Track Changes", why: "That marks your own edits. It is fine to have it on." },
            { id: "editor", label: "Editor", why: "That checks spelling and grammar: always worth doing." },
          ],
        },
        {
          kind: "choice",
          q: "Word does not mark Sarah Patal. Is it right?",
          options: [
            { text: "Check her own email or the staff list", correct: true, why: "Word cannot check names. The source can: Patel." },
            { text: "Yes: no red line means it is right", why: "Word does not know people's names, so it never marks them." },
            { text: "Add it to the dictionary", why: "That would teach Word the wrong spelling." },
          ],
        },
        {
          kind: "choice",
          q: "Sarah's comment asks you to change her number. How do you answer it?",
          options: [
            { text: "Reply under her comment", correct: true, why: "The answer stays in the same thread, next to her question." },
            { text: "Start a New Comment", why: "That makes a separate note, away from her question." },
            { text: "Delete her comment once it is done", why: "Then nobody can see what was asked or done." },
          ],
        },
      ],
    },
    {
      id: "m8l4",
      title: "Making a PDF",
      short: "PDF",
      minutes: 10,
      learn: [
        {
          h: "Here is how Word makes a PDF",
          body: ["File (1) on the ribbon opens this page; Export is near the bottom of the list. Create PDF/XPS Document (2) makes a PDF copy of the document.", "In the box that opens, check the folder and the name, then press Publish (3). The Word file stays as it was, ready for the next change."],
          figure: <ExportFigure />,
        },
        {
          h: "Why a PDF goes to customers",
          body: ["A PDF looks the same on every screen and printer, with the same fonts and layout, and nobody can change it by mistake.", "The Word file is for you and your team to edit. Anything that goes outside the company goes as a PDF."],
          good: [{ text: "Kent Bakery price list 2027.pdf", note: "Looks right everywhere. Cannot be changed by mistake." }],
          bad: [{ text: "Kent Bakery price list 2027.docx", note: "Can be changed, and may look different on their computer." }],
        },
        {
          h: "A PDF is a copy of that moment",
          body: ["The PDF holds the document exactly as it was when you pressed Publish (2). Fix something in Word afterwards and the PDF does not change.", "So fix first, save, and make the PDF last. If you fix anything after, make the PDF again with the same name and choose Yes to replace the old one."],
          figure: <ExportFigure focus={["pdf", "publish"]} />,
          tip: "Same name, same folder, Yes to replace: then there is only ever one PDF, and it is the right one.",
        },
        {
          h: "Check it in Edge before it goes",
          body: ["Double-click the PDF in File Explorer and it opens in Edge, in a tab named after the file (1). The address (2) shows it is a file on this computer.", "Read it as the customer will (3): is the fix in? Is the date right? Only then attach it."],
          figure: <EdgePdfFigure />,
        },
        {
          h: "Attach the PDF, not the Word file",
          body: ["The letter and its PDF share a name, so in the attach box look at the ending and the icon: .pdf with a red PDF icon, not .docx with a blue W.", "Then say in the email what is attached, and send it."],
          figure: <EdgePdfFigure focus={["tab"]} />,
          good: [{ text: "Please find attached your price list for 2027.", note: "Says what is attached." }],
        },
      ],
      doIt: PDF_DO,
      check: [
        {
          kind: "spot",
          q: "The letter is fixed and saved. Which do you press to make the PDF?",
          picture: (p) => <ButtonsSpot {...p} buttons={[SPOT.save, SPOT.pdf, SPOT.editor]} />,
          spots: [
            { id: "pdf", label: "Create PDF/XPS", correct: true, why: "File, Export, Create PDF/XPS: a PDF of the letter as it is now." },
            { id: "save", label: "Save", why: "That saves the Word file. It does not make a PDF." },
            { id: "editor", label: "Editor", why: "That checks spelling. The letter is already fixed." },
          ],
        },
        {
          kind: "choice",
          q: "You spot a slip after making the PDF. What now?",
          options: [
            { text: "Fix it in Word, save, then make the PDF again and replace the old one", correct: true, why: "The PDF is a copy of that moment: it needs making again." },
            { text: "Nothing: the PDF picks up the fix by itself", why: "It never does. A PDF does not change once made." },
            { text: "Send the Word file instead", why: "Customers get the PDF. Make it again." },
          ],
        },
        {
          kind: "choice",
          q: "Two files in Letters are called Kent Bakery price list 2027. Which goes to Imran?",
          options: [
            { text: "The one ending .pdf", correct: true, why: "Looks right for him, and cannot be changed by mistake." },
            { text: "The one ending .docx", why: "That is the Word file, for editing here." },
            { text: "Both, to be safe", why: "Just the PDF. The Word file is for you." },
          ],
        },
      ],
    },
    {
      id: "m8l5",
      title: "Forms and uploads",
      short: "Forms",
      minutes: 11,
      learn: [
        {
          h: "Here is a form in Word",
          body: ["This is HR's holiday form, part filled in. Each grey box (1) is waiting for you; a filled one (2) shows your words instead.", "Some boxes are a list to choose from (3), some a calendar (4), and one is a tick box (5)."],
          figure: <FormFigure />,
        },
        {
          h: "Click a box, then type or choose",
          body: ["Click the grey words in a box (1) and type: they go as soon as you start. For a list (3), click it and choose. For a date (4), click the arrow and pick the day; the arrows at the top change month.", "A tick box (5) needs one click. Click it again and the tick goes."],
          figure: <FormFigure focus={["box", "drop", "date", "tick"]} />,
          tip: "Fill in every box. A form with a box left grey usually comes back.",
        },
        {
          h: "Every answer from the source",
          body: ["Your job title and team come from HR's records, as Emma's email gives them. The dates and who approved them come from Daniel's email.", "Copy each one exactly. Count working days carefully: Monday to Wednesday is 3."],
          good: [{ text: "Office Administrator", note: "As HR's records say." }],
          bad: [{ text: "Admin", note: "Not your job title on their records." }],
        },
        {
          h: "Save it as a PDF, then upload it",
          body: ["When every box is filled, make a PDF: File, Export, Create PDF/XPS. Put it where you were asked, with the name you were asked for.", "Then on the HR site (1), press Choose file (2), go to the folder and pick the PDF."],
          figure: <HrFigure focus={["address", "choose"]} />,
        },
        {
          h: "Check the name, then Submit",
          body: ["Before you press Submit (4), read the file chosen (3): it should end .pdf. The Word form has the same kind of name and ends .docx.", "After Submit, the site shows Request received and a reference. Keep it, in case anyone asks."],
          figure: <HrFigure focus={["name", "submit"]} />,
          good: [{ text: "Holiday request Jordan Miles.pdf", note: "The finished form, as a PDF." }],
          bad: [{ text: "Holiday request form.docx", note: "The Word file: the site does not take it." }],
        },
      ],
      doIt: FORM_DO,
      check: [
        {
          kind: "choice",
          q: "The Team box is a drop-down list. How do you fill it in?",
          options: [
            { text: "Click it, then choose from the list", correct: true, why: "A list only takes one of its own choices." },
            { text: "Type over the grey words", why: "A list box takes a choice, not typing." },
            { text: "Leave it: HR knows your team", why: "Fill in every box, or the form comes back." },
          ],
        },
        {
          kind: "choice",
          q: "Holiday from Monday 21 to Wednesday 23 December. How many working days off?",
          options: [
            { text: "3", correct: true, why: "Monday, Tuesday and Wednesday." },
            { text: "2", why: "Count both ends: Monday and Wednesday are days off too." },
            { text: "5", why: "Only the days you would have worked: Monday to Wednesday." },
          ],
        },
        {
          kind: "choice",
          q: "HR's site asks for your completed form. Which file do you choose?",
          options: [
            { text: "Holiday request Jordan Miles.pdf", correct: true, why: "The finished form, as a PDF, as Emma asked." },
            { text: "Holiday request form.docx", why: "That is the Word form. The site takes PDFs." },
            { text: "Either: they are the same form", why: "Only the PDF looks the same for everyone and cannot be changed." },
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
      {
        heading: "Letters from the template",
        entries: [
          { code: "Double-click the .dotx", what: "A new document from the template. The template stays as it was.", example: "Northfield letterhead." },
          { code: "Click a placeholder", what: "One click chooses it whole: just type.", example: "[Date]." },
          { code: "Only the source", what: "Copy every fact exactly from where it came from. Missing? Ask.", example: "Tuesday 22 December." },
          { code: "F12, Word Document", what: "Save As into the right folder, never over the template.", example: "Documents > Letters." },
        ],
      },
      {
        heading: "Checking",
        entries: [
          { code: "Review, Editor", what: "Each slip in turn. Read the suggestion, then click it.", example: "remeber: remember." },
          { code: "Names and numbers", what: "Word cannot check them. Check against the source.", example: "Sarah Patel." },
          { code: "Accept, Reject, Next", what: "One change at a time, each against what was agreed.", example: "Not Accept All." },
          { code: "Ctrl+Shift+E", what: "Track Changes on or off. On: your edits are marked with your name.", example: "412 to 415." },
          { code: "Reply", what: "Under the comment, so the answer stays with the question.", example: "Done, changed to 415." },
        ],
      },
      {
        heading: "PDFs",
        entries: [
          { code: "File, Export, Create PDF/XPS", what: "A PDF of the document as it is now. Check the folder and name, then Publish.", example: "Kent Bakery price list 2027.pdf." },
          { code: "Fix first, PDF last", what: "A fix after the PDF is not in it. Make it again, Yes to replace.", example: "Janury: January." },
          { code: "Double-click the .pdf", what: "Opens in Edge. Read it as the customer will.", example: "4 January 2027." },
          { code: "Attach the .pdf", what: "Customers get the PDF, never the Word file.", example: "Red PDF icon, not the blue W." },
        ],
      },
      {
        heading: "Forms and uploads",
        entries: [
          { code: "Click the grey box", what: "Type, choose from the list, or pick the date. Fill in every box.", example: "Office Administrator." },
          { code: "Tick box", what: "One click ticks it; another click takes the tick away.", example: "Checked with my manager." },
          { code: "Choose file", what: "On the website: go to the folder, pick the PDF, Open.", example: "Holiday request Jordan Miles.pdf." },
          { code: "Submit", what: "Check the name ends .pdf first. Keep the reference.", example: "Request received." },
        ],
      },
    ],
  },

  takeaway: "Give documents real structure, start from the template, check every fact against its source, and send a PDF made after the last fix.",
  outcomes: ["Give a document a real Title, headings, lists and a table", "Start a letter from the company template, fill every gap and keep the template clean", "Check spelling, and accept or reject a colleague's changes against the source", "Make a PDF after the last fix, check it in Edge, and email it", "Fill in a form and upload it as a PDF"],
  next: { id: "m9", title: "Files and sharing", blurb: "Name, save and share files the way offices expect." },
};

export default m8;
