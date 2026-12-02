"use client";

import type { ModuleDefV2 } from "../shell/types";
import { BRAND } from "../shell/tokens";
import { AttachFigure, ComposeFigure, EmailFigure, FileNameFigure, HeaderSpot, InboxFigure, ListFigure, ReplyFigure, ReplySpot, RibbonSpot } from "./m1Figures";
import { ADDRESS_DO, FILES_DO, ORDER_DO, READ_DO, REPLY_DO } from "./m1Steps";

/* Module 1, v2: The work inbox. Reading a work email, who goes in To, Cc
 * and Bcc, Reply versus Reply all versus Forward, attachments, and keeping
 * an inbox in order, all done for real in the practice Outlook. Wording
 * carries over the good parts of v1 (lessons/m1.tsx). House rules: UK
 * English, plain words, no em-dashes, every fact real and sourced (both
 * Welcome figures were checked against the Cyber Security Breaches Survey
 * 2025 on GOV.UK, published by DSIT and the Home Office on 10 April 2025). */

const m1: ModuleDefV2 = {
  id: "m1",
  number: 1,
  part: 1,
  partLabel: "Part 1: Email",
  title: "The work inbox",

  welcome: {
    tag: "Read it, send it to the right people, handle the files and keep it tidy. Done for real, in a practice copy of Outlook, on the one practice computer every module shares.",
    hero: { open: ["outlook"], caption: "A practice copy of Outlook on Windows 11. Every email in it is pretend, and nothing ever leaves it." },
    primer: {
      term: "A work inbox",
      what: "At work, email is how most requests arrive: a colleague needs a timesheet, a supplier sends an invoice, a customer asks a question. Your inbox is the list of emails sent to you, newest at the top. Most offices use Outlook to read and send them.",
      key: "New mail",
      example: "Priya in Accounts asks for last week's timesheet. You click New mail, put Priya in To, attach the file and press Send.",
      returns: "A few minutes later Priya writes back to say thanks. In this module you will do exactly that, and the rest of a normal morning's email, in the practice Outlook.",
    },
    outcomes: [
      "Read any work email and say who wants what, by when",
      "Put people in To, Cc or Bcc for the right reason, using the suggestions",
      "Choose Reply, Reply all or Forward without a second thought",
      "Send and save files safely, then file, flag, search and report",
    ],
    tools: [
      { name: "Outlook", color: BRAND.outlook, glyph: "mail", blurb: "The email program on most work computers. The new Outlook for Windows is what you will practise on.", here: true },
      { name: "Windows 11", color: BRAND.windows, glyph: "windows", blurb: "The one practice computer for the whole course. Whatever you save or send on it stays there." },
      { name: "File Explorer", color: BRAND.explorer, glyph: "folder", blurb: "Where the files you attach come from, and where the ones you download go." },
      { name: "The keyboard", color: BRAND.keyboard, glyph: "keyboard", blurb: "For typing names, subjects and short messages. The @ sign gets plenty of use." },
    ],
    why: "Email is where the work arrives. Miss an email and a job is missed; send it to the wrong person and a customer sees what they should not. Scam emails arrive too, dressed up as invoices and parcel notices. A few habits, done the same way every time, keep you, your company and its customers safe.",
    whyPunch: "Right person, right box, right file. Every time.",
    clipping: {
      kicker: "From the research",
      fact: "Phishing, scam emails and messages, is the most common cyber attack on UK businesses.",
      detail: "Of the UK businesses that identified a cyber breach or attack in the past year, 85% had been hit by phishing.",
      source: "Cyber Security Breaches Survey 2025, Department for Science, Innovation and Technology and Home Office, published 10 April 2025.",
    },
    now: {
      stat: "43%",
      label: "of UK businesses identified a cyber security breach or attack in the past 12 months.",
      body: "For most of them, it was phishing. That is why the last lesson ends with the most useful habit of all: when an email looks wrong, report it, and never click its link.",
      source: "Cyber Security Breaches Survey 2025, Department for Science, Innovation and Technology and Home Office, published 10 April 2025.",
    },
    jobs: ["Office administrator", "Receptionist", "Customer service adviser", "Accounts assistant", "Sales administrator", "Admin assistant", "Team secretary"],
  },

  brief: {
    company: "Northfield Supplies",
    address: "Unit 2, Abbey Trade Park, Leicester LE4 5AA",
    you: "You are the new office administrator.",
    manager: { name: "Daniel Okafor", role: "Office Manager" },
    today: "It is Monday morning and your inbox is full: Sarah in the warehouse, Priya in Accounts, Tom at Harlow Packaging, Imran at Kent Bakery, and one email that is not what it seems. Today you work through it in Outlook, properly.",
    note: "Morning. Sarah needs an answer about delivery 4417 before lunch, and Priya is waiting for a timesheet. If an email ever looks odd, don't click anything in it. Report it instead.",
    where: "Your desk PC",
    using: "Outlook on Windows 11",
  },

  glossary: [
    { term: "inbox", definition: "The list of emails sent to you, newest at the top.", example: "Open Outlook and the Inbox shows this morning's emails first." },
    { term: "email address", definition: "Where an email goes, like a postal address. It always has an @ in it.", example: "priya.shah@northfieldsupplies.example reaches Priya in Accounts." },
    { term: "subject", definition: "The headline of an email, shown in the list before you open it.", example: "Invoice HP-2291 tells Priya what it is before she opens it." },
    { term: "To", definition: "The box for the people an email is for: the ones expected to act or reply.", example: "Priya goes in To because you need her to pay the invoice." },
    { term: "Cc", definition: "Short for carbon copy. People in Cc get a copy to keep them informed. Everyone can see who is in it.", example: "Daniel goes in Cc so he knows, without having to do anything." },
    { term: "Bcc", definition: "Short for blind carbon copy. People in Bcc get the email, but nobody can see who else did.", example: "Two customers go in Bcc, so neither sees the other's email address." },
    { term: "suggestions", definition: "The list of names Outlook shows as you type in To, Cc or Bcc. Choosing from it gets the address exactly right.", example: "Type pri and Priya Shah and Priya Sharma both come up: read the line under each name." },
    { term: "Reply", definition: "Answers only the person who sent the email.", example: "Emma asked everyone about lunch. You Reply, so only Emma hears you are coming." },
    { term: "Reply all", definition: "Answers the sender and everyone else in To and Cc.", example: "Imran copied in Lucy and Sam, who need the delivery time too, so you Reply all." },
    { term: "Forward", definition: "Passes an email, and its attachments, on to someone who was not on it.", example: "Priya cannot find Tom's invoice, so you Forward his email to her." },
    { term: "attachment", definition: "A file sent along with an email, like an invoice or a timesheet. A paperclip in the list shows there is one.", example: "Tom's email has Invoice HP-2291.pdf attached." },
    { term: "download", definition: "Save a copy of an attached file onto your computer.", example: "Download the credit note into Documents, then Invoices." },
    { term: "PDF", definition: "A kind of file that looks the same on every computer and is hard to change by accident. Its name ends in .pdf.", example: "Signed letters and invoices are usually sent as PDFs." },
    { term: "signature", definition: "The lines at the bottom of an email with the sender's name, job and phone number.", example: "Sarah's signature says she is the Warehouse Supervisor, on 01632 960 412." },
    { term: "unread", definition: "An email you have not opened yet. It shows in bold with a blue bar.", example: "Mark an email as unread to remind yourself to come back to it." },
    { term: "flag", definition: "A red flag on an email that means: still to do.", example: "Flag Emma's email until you have sent your holiday form." },
    { term: "phishing", definition: "Scam emails that pretend to be someone you trust, to get your password, money or details.", example: "An email rushing you to sign in to see an invoice is a classic phishing email." },
    { term: "external", definition: "From outside your company. Outlook marks these emails External.", example: "Tom at Harlow Packaging is external; Priya in Accounts is not." },
    { term: "link", definition: "Words or a button in an email that open a web page when clicked. Point at one without clicking to see where it really goes.", example: "Review and sign document really goes to a fake site, not to Northfield." },
    { term: "folder", definition: "A place to keep emails on one subject, like a drawer.", example: "Delivery emails go in the Deliveries folder once they are dealt with." },
  ],

  lessons: [
    {
      id: "m1l1",
      title: "What is in an email",
      short: "Reading",
      minutes: 8,
      learn: [
        {
          h: "Here is a whole work email",
          body: ["This is an email from Tom at Harlow Packaging, open in Outlook. Almost every work email has these same parts, in this order.", "Every part is numbered, with an arrow to it. The sections below go through them a few at a time."],
          figure: <EmailFigure />,
        },
        {
          h: "The top: what it is about, who and when",
          body: ["The subject (1) is the headline: it is what you see in the list before you open anything.", "Under it, From (2) is who sent it, To (3) is who it is for, Cc (4) is anyone copied in to keep them informed, and the date and time (5) is when it was sent. Select any name to see that person's card."],
          figure: <EmailFigure focus={["subject", "from", "to", "cc", "sent"]} />,
          tip: "Your name in To means you are expected to act. Your name in Cc usually means read it and keep it in mind.",
        },
        {
          h: "An attachment is a file that came with it",
          body: ["The box with the file's name (6) is an attachment: a file sent along with the email. Here it is Tom's invoice, as a PDF.", "Click its name to look at it. In the list of emails, a small paperclip tells you there is one inside."],
          figure: <EmailFigure focus={["attachment"]} />,
        },
        {
          h: "The message: who wants what, by when",
          body: ["The greeting (7) says who it is for. The message (8) is the reason for the email.", "Read the message for three things, in this order: who wants something, what they want, and by when."],
          figure: <EmailFigure focus={["greeting", "message"]} />,
          good: [{ text: "Could you recount the pallets in bay C by 2pm tomorrow?", note: "Who: Sarah. What: recount bay C. By when: 2pm tomorrow." }],
          tip: "\"Tomorrow\" counts from when the email was sent, not from when you read it. Sent Monday means Tuesday at 2pm.",
        },
        {
          h: "The bottom: sign-off and signature",
          body: ["The sign-off (9) is how the email ends, with the sender's name. The signature (10) sits under it: name, job, company and often a phone number, for when an email is not enough.", "Under every email are Reply, Reply all and Forward (11). Lesson 3 is all about those."],
          figure: <EmailFigure focus={["signoff", "signature", "buttons"]} />,
        },
        {
          h: "Bold means not read yet",
          body: ["In the list of emails, one you have not opened is bold, with a blue bar down its left edge (1). Once you open it, it turns plain.", "Opened something you cannot deal with yet? Point at it and quick buttons appear (6): the envelope is Mark as unread. It goes bold again, so it stands out until you have dealt with it."],
          figure: <ListFigure focus={["unread", "hover"]} />,
        },
      ],
      doIt: READ_DO,
      check: [
        {
          kind: "spot",
          q: "Which line tells you who is expected to act?",
          picture: (p) => <HeaderSpot {...p} />,
          spots: [
            { id: "from", label: "the From line", why: "From is who sent it. Try another." },
            { id: "to", label: "the To line", correct: true, why: "People in To are the ones the email is for, and the ones expected to act." },
            { id: "cc", label: "the Cc line", why: "Cc is for people kept informed. They usually do not act. Try another." },
            { id: "time", label: "the time", why: "The time says when it was sent, not who acts. Try another." },
          ],
        },
        {
          kind: "choice",
          q: "An email sent on Tuesday says \"by tomorrow\". When is that?",
          options: [
            { text: "By Wednesday", correct: true, why: "Tomorrow counts from when it was sent: Tuesday, so Wednesday." },
            { text: "By Tuesday", why: "That is the day it was sent, not the deadline." },
            { text: "Whenever you read it", why: "A deadline does not move with when you read it." },
          ],
        },
        {
          kind: "choice",
          q: "Where do you usually find someone's job and phone number?",
          options: [
            { text: "In the subject", why: "The subject says what the email is about." },
            { text: "In their signature", correct: true, why: "The signature at the bottom has their name, job and number." },
            { text: "On the Cc line", why: "Cc shows who was copied in." },
          ],
        },
      ],
    },
    {
      id: "m1l2",
      title: "To, Cc and Bcc",
      short: "To, Cc, Bcc",
      minutes: 10,
      learn: [
        {
          h: "Here is an email being written",
          body: ["This is a new email in Outlook. At the top are the boxes for people: To (2), Cc (4) and, hidden until you click it, Bcc (5).", "Who you put in which box tells each person what you expect of them. The numbers match the list under the picture."],
          figure: <ComposeFigure />,
        },
        {
          h: "To: the people who must act",
          body: ["Put people in To (2) when you need them to do something or reply.", "If two people both need to act, put both in To, and say in the message who does what."],
          figure: <ComposeFigure focus={["to"]} />,
        },
        {
          h: "Choose from the suggestions",
          body: ["Type the first few letters of a name in To, and Outlook suggests people (3). Click the right one and the address goes in exactly right.", "Read the line under each name before you choose. Two people can share a first name: here, Priya Shah in Accounts and Priya Sharma at a supplier."],
          figure: <ComposeFigure focus={["suggest", "to"]} />,
          bad: [{ text: "Priya.Shah@NorthfieldSupplies.example", note: "Typed by hand: one slip in an address sends it to nobody, or to the wrong person." }],
        },
        {
          h: "Cc: the people who need to know",
          body: ["Cc (4) keeps someone informed without asking them to act. Here, Daniel asked to be kept in the loop on invoices.", "Only copy people who really need to know. Too many copies and people stop reading them."],
          figure: <ComposeFigure focus={["cc"]} />,
          bad: [{ text: "Cc: everyone in the company", note: "On a question for one person." }],
        },
        {
          h: "Bcc: hidden copies",
          body: ["Bcc (5) is a blind copy: everyone in it gets the email, but nobody can see who else did. Click Bcc, at the right of the To line, to show its box.", "Use it when you email outside people who do not know each other, like two customers. Showing their addresses to each other can break data protection rules."],
          figure: <ComposeFigure focus={["bcc"]} />,
          tip: "Do not use Bcc to copy your manager in secretly. If someone needs to know, Cc them openly.",
        },
        {
          h: "Then the subject, the message, and Send",
          body: ["The subject (6) says what it is about. The message (7) says what you need, in a line or two. Your signature is added for you.", "Before you press Send (1), look at To, Cc and Bcc one last time."],
          figure: <ComposeFigure focus={["subject", "message", "send"]} />,
        },
      ],
      doIt: ADDRESS_DO,
      check: [
        {
          kind: "choice",
          q: "You are emailing our Christmas opening hours to 40 customers. Where do their addresses go?",
          options: [
            { text: "In To", why: "Everyone would see 39 other customers' addresses." },
            { text: "In Cc", why: "Cc shows every address to everyone, just like To." },
            { text: "In Bcc", correct: true, why: "Bcc keeps every customer's address private from the others." },
          ],
        },
        {
          kind: "choice",
          q: "You type dan in To and two Daniels come up. What do you do?",
          options: [
            { text: "Read the line under each name, then choose", correct: true, why: "The line says who they are: your manager, or a customer at Bright Cafe." },
            { text: "Take the first one, it is usually right", why: "Usually is not always. The first one is just the one you wrote to last." },
            { text: "Type the whole address by hand instead", why: "One slip and it goes to nobody. The suggestions get it exactly right." },
          ],
        },
        {
          kind: "order",
          q: "Put these in order to send an email that copies your manager in.",
          items: ["Click New mail", "Put the person who must act in To", "Put your manager in Cc", "Write the subject and the message", "Check the names, then press Send"],
          why: "People first, then what it is about, then one last look before Send.",
        },
      ],
    },
    {
      id: "m1l3",
      title: "Reply, Reply all and Forward",
      short: "Reply or forward",
      minutes: 9,
      learn: [
        {
          h: "Three buttons, three different groups of people",
          body: ["Every email you open has three buttons under it: Reply (3), Reply all (4) and Forward (5). The same three sit at its top right as arrows (6).", "Here, Imran from Kent Bakery has emailed you (1), with two of his staff copied in (2). Which button you press decides who gets your answer."],
          figure: <ReplyFigure />,
        },
        {
          h: "Reply: just the sender",
          body: ["Reply (3) sends your answer only to the person who sent the email: Imran.", "Use it when only they need your answer, even if lots of people got the first email."],
          figure: <ReplyFigure focus={["sender", "reply"]} />,
          good: [{ text: "Emma asked all 30 staff if they are coming to lunch. You Reply, so only Emma hears." }],
        },
        {
          h: "Reply all: everyone on the email",
          body: ["Reply all (4) goes to the sender and everyone who was in To and Cc: here, Imran, Lucy and Sam.", "Use it when every one of them needs your answer, like a customer who copied in the staff who take the delivery."],
          figure: <ReplyFigure focus={["cc", "replyall"]} />,
          bad: [{ text: "Reply all to 30 people: \"Thanks!\"", note: "29 people now have an email that is no use to them." }],
          tip: "Before you press Reply all, look at the Cc line and ask: does every one of these people need this?",
        },
        {
          h: "Forward: pass it on to someone new",
          body: ["Forward (5) sends the whole email, and any files attached to it, to someone who was not on it. You type their name in To.", "Always add a line on top saying what you need from them. And a forward is not seen by the people on the first email."],
          figure: <ReplyFigure focus={["forward"]} />,
          good: [{ text: "Hi Priya, here is Tom's invoice for order 4417.", note: "One line, so she knows why it has come." }],
          bad: [{ text: "Reply all to the customer: \"Sarah, can you deal with these people?\"", note: "The customer reads it too. Forward it to Sarah instead." }],
        },
      ],
      doIt: REPLY_DO,
      check: [
        {
          kind: "spot",
          q: "Imran copied in Lucy and Sam, and all three need your answer. Which button?",
          picture: (p) => <ReplySpot {...p} />,
          spots: [
            { id: "reply", label: "Reply", why: "Reply goes to Imran only, so Lucy and Sam would miss it. Try another." },
            { id: "replyall", label: "Reply all", correct: true, why: "Reply all keeps everyone who was on the email." },
            { id: "forward", label: "Forward", why: "Forward is for passing it on to someone new. Try another." },
          ],
        },
        {
          kind: "choice",
          q: "Priya needs to see a supplier's email she was not on. What do you do?",
          options: [
            { text: "Reply all and add Priya", why: "The supplier would see what you write to Priya." },
            { text: "Forward it to Priya with a line saying why", correct: true, why: "Forward passes it on, files and all, and your line tells her what you need." },
            { text: "Ask the supplier to send it to her", why: "No need to bother the supplier: Forward does it in seconds." },
          ],
        },
        {
          kind: "choice",
          q: "When is Reply all the right choice?",
          options: [
            { text: "Whenever more than two people are on it", why: "Lots of people on it does not mean they all need your answer." },
            { text: "When you want to look helpful", why: "Extra emails look careless, not helpful." },
            { text: "When everyone on it needs your answer", correct: true, why: "That is the only test that matters." },
          ],
        },
      ],
    },
    {
      id: "m1l4",
      title: "Attachments",
      short: "Attachments",
      minutes: 10,
      learn: [
        {
          h: "Files coming in, and files going out",
          body: ["On the left, a file that came with an email (1). Its small arrow (2) opens a menu with Download (3), which saves a copy on your computer.", "On the right, an email being written. Attach file (4), then Browse this computer (5), puts a file from your computer on it (6)."],
          figure: <AttachFigure />,
        },
        {
          h: "Opening and saving a file you are sent",
          body: ["Click the file's name to look at it. To keep it, use Download (3): the Save As box opens, just like saving in Notepad.", "Choose the folder first, then press Save. A credit note from a supplier belongs in Documents, then Invoices, where the team will look for it. Left in Downloads, nobody finds it again."],
          figure: <AttachFigure focus={["chip", "menu", "download"]} />,
        },
        {
          h: "Attaching a file to your email",
          body: ["While you write, the Message tab along the top has Attach file (4). Choose Browse this computer (5), go to the folder, click the file and press Open.", "The file appears above your message (6). A reply can carry a file too: Attach file works the same way."],
          figure: <AttachFigure focus={["attach", "browse", "attached"]} />,
          good: [{ text: "I've attached last week's timesheet.", note: "Say it is there, so they know to look for it." }],
        },
        {
          h: "Check it is there, and the right one",
          body: ["Forgetting the file is the most common email slip of all. If your message says attached and nothing is, Outlook asks before it sends.", "Check it is the right file, too. Another customer's letter sent to the wrong customer is a data breach: their name and business details, in a stranger's inbox."],
          figure: <AttachFigure focus={["attached"]} />,
          tip: "People outside the company usually get files as PDFs: they open anywhere and are hard to change by accident.",
        },
        {
          h: "Read a file's name before you open it",
          body: ["A file's name has two parts: the name (1), then a dot and an ending (2) that says what kind of file it really is.", "Scammers hide harmful programs in attachments by faking the ending (3). Be wary of any file you were not expecting, especially .zip files and anything ending in .exe."],
          figure: <FileNameFigure />,
          tip: "Not sure? Do not open it. Ask IT, or report the email. Nobody ever got in trouble for checking.",
        },
      ],
      doIt: FILES_DO,
      check: [
        {
          kind: "choice",
          q: "A supplier sends you a credit note. Where should you save it?",
          options: [
            { text: "Wherever the Save As box first opens", why: "That is usually Downloads, where nobody will think to look." },
            { text: "In the folder the team keeps invoices in", correct: true, why: "Choose the folder first, then Save. Then anyone can find it." },
            { text: "On the desktop, so you can see it", why: "The desktop gets cluttered fast, and only you can see it." },
          ],
        },
        {
          kind: "order",
          q: "Put these in order to send someone a file.",
          items: ["Start the email and put them in To", "Click Attach file, then Browse this computer", "Go to the folder and choose the file", "Check the file is on the email, then press Send"],
          why: "Who it is for, then the file, then one last check that it is the right file.",
        },
        {
          kind: "choice",
          q: "What does a file called report.pdf.exe really contain?",
          options: [
            { text: "A PDF report", why: "The .pdf in the middle is there to fool you." },
            { text: "A program that will run", correct: true, why: "Only the last ending counts: .exe is a program. Do not open it." },
            { text: "A spreadsheet", why: "Nothing in the name says spreadsheet." },
          ],
        },
      ],
    },
    {
      id: "m1l5",
      title: "Folders, flags and search",
      short: "Keep it in order",
      minutes: 10,
      learn: [
        {
          h: "Here is the whole Outlook window",
          body: ["On the left are your folders (1) and the Inbox (2). In the middle is the list of emails (3). On the right, the email you clicked (8).", "Along the top are the buttons that keep it in order: Report (5), Move to (6) and Flag (7), with the search box (4) above them and New mail (9) on the left."],
          figure: <InboxFigure />,
        },
        {
          h: "Reading the list",
          body: ["Here is the list close up. Each line is one email: who sent it and what about (2), and when (3).", "Bold with a blue bar (1) means you have not opened it. A paperclip (4) means a file is attached. A flag (5) means something still to do. Point at an email and quick buttons appear (6), including Mark as unread."],
          figure: <ListFigure />,
        },
        {
          h: "Folders: a place for everything",
          body: ["Most teams agree a few folders, like Deliveries and Invoices. Create new folder is at the bottom of the folder list (1).", "Once an email is dealt with, file it: open it and use Move to (6), or drag it from the list onto the folder. Aim to leave only what still needs doing in your Inbox."],
          figure: <InboxFigure focus={["folders", "moveto"]} />,
        },
        {
          h: "Flags: what you must act on",
          body: ["A flag marks an email you still need to do something about. Press Flag (7) to add one, and again to clear it once it is done.", "Only flag what needs action. Flag everything and the flags mean nothing."],
          figure: <InboxFigure focus={["flagbtn"]} />,
        },
        {
          h: "Search: find anything in seconds",
          body: ["Type a name, a word or an order number in Search (4) and press Enter. Outlook looks in every folder at once.", "Search does not mind small or capital letters. This is also why good subject lines matter: they make emails easy to find later."],
          figure: <InboxFigure focus={["search"]} />,
          good: [{ text: "Search: 4417", note: "Every email about order 4417, wherever it was filed." }],
        },
        {
          h: "Report what looks wrong",
          body: ["A scam email usually has a sender you do not know, a rush or a threat, and a link asking you to sign in or pay.", "Do not click anything in it. Point at the link without clicking, and Outlook shows where it really goes. Then open it and choose Report (5), Report phishing. It goes to Junk, and IT can warn everyone else."],
          figure: <InboxFigure focus={["report"]} />,
          bad: [{ text: "Sign in within 24 hours or the document will expire", note: "A rush and a sign-in link: report it." }],
        },
      ],
      doIt: ORDER_DO,
      check: [
        {
          kind: "spot",
          q: "An email wants you to sign in to see an invoice, from a company you have never heard of. Which button?",
          picture: (p) => <RibbonSpot {...p} />,
          spots: [
            { id: "delete", label: "Delete", why: "Deleting hides it from you, but IT never hears about it. Try another." },
            { id: "report", label: "Report", correct: true, why: "Report, then Report phishing: it goes to Junk and IT can warn everyone." },
            { id: "moveto", label: "Move to", why: "Filing a scam keeps it. Try another." },
            { id: "flag", label: "Flag", why: "A flag means you still have to act on it. Try another." },
          ],
        },
        {
          kind: "choice",
          q: "What should a flag on an email mean?",
          options: [
            { text: "You found it interesting", why: "Interesting emails can be filed. Flags are for action." },
            { text: "It came from your manager", why: "Who sent it does not decide whether it needs a flag." },
            { text: "You still need to act on it", correct: true, why: "Flags are your to-do list. Clear them when it is done." },
          ],
        },
        {
          kind: "choice",
          q: "You cannot remember where you filed an email about order 4417. What is quickest?",
          options: [
            { text: "Search for 4417", correct: true, why: "Search looks in every folder at once." },
            { text: "Open every folder in turn", why: "That works, but slowly." },
            { text: "Ask the sender to send it again", why: "No need to bother anyone: search finds it." },
          ],
        },
      ],
    },
  ],

  cheatsheet: {
    title: "The work inbox: the quick guide",
    blurb: "Everything from this module on one page. You do not need to memorise any of it: open this whenever you are not sure, then close it and carry on.",
    sample: {
      title: "The Outlook window, with its parts named",
      caption: "The numbers here are the ones the cards below point to. Tap a row under the picture to light that part up.",
      picture: <InboxFigure />,
    },
    groups: [
      {
        heading: "Everyday actions",
        entries: [
          { code: "New mail", what: "Start a new email (9 in the picture).", example: "New mail, Priya in To, a subject, a line, Send." },
          { code: "To", what: "The people who must act or reply.", example: "Priya goes in To: you need her to pay the invoice." },
          { code: "Cc", what: "People kept informed. Everyone can see who is in Cc.", example: "Daniel in Cc, so he knows it is in hand." },
          { code: "Bcc", what: "Hidden copies: nobody sees who else got it. Click Bcc to show its box.", example: "Two customers in Bcc, so neither sees the other's address." },
          { code: "Reply", what: "Answers only the person who sent it.", example: "Telling Emma, and only Emma, that you are coming to lunch." },
          { code: "Reply all", what: "Answers the sender and everyone in To and Cc.", example: "Imran, Lucy and Sam all need the delivery time." },
          { code: "Forward", what: "Passes an email and its files to someone new. Add a line on top.", example: "Tom's invoice forwarded to Priya: \"Here it is, for order 4417.\"" },
          { code: "Attach file", what: "On the Message tab while you write: Browse this computer, choose the file, Open.", example: "Timesheet 23-11-2026 from Documents, then Timesheets." },
        ],
      },
      {
        heading: "Keeping it in order",
        entries: [
          { code: "Move to", what: "Files the open email into a folder (6 in the picture). Or drag it onto the folder.", example: "Delivery emails into Deliveries once they are dealt with." },
          { code: "Flag", what: "Marks an email as still to do (7 in the picture). Click again to clear it.", example: "Flag Emma's holiday email until your form has gone." },
          { code: "Mark as unread", what: "Makes an opened email bold again, so it stands out.", example: "Point at it in the list and click the small envelope." },
          { code: "Search", what: "Finds emails in every folder (4 in the picture). Capitals do not matter.", example: "Type 4417 and press Enter." },
          { code: "Download", what: "Saves an attached file on your computer. Choose the folder before Save.", example: "Credit note CN-118 into Documents, then Invoices." },
        ],
      },
      {
        heading: "When something goes wrong",
        entries: [
          { code: "Report", what: "For scams: Report, then Report phishing (5 in the picture). Never click the link first.", example: "DocShare Secure wants you to sign in: report it." },
          { code: "Point, don't click", what: "Point at a link without clicking: Outlook shows where it really goes.", example: "Review and sign document really goes to docshare-login.example." },
          { code: "Undo", what: "Moved or deleted something by mistake? Press Undo on the bar at the bottom straight away.", example: "1 item moved to Deliveries. Undo." },
          { code: "Discard", what: "Stops an email you have started, before it goes.", example: "Pressed Reply all by mistake? Discard, then Reply." },
          { code: "Lost an email?", what: "Search for a word from it, or look in Deleted Items and Junk Email.", example: "Search: Harlow." },
        ],
      },
    ],
  },

  takeaway: "Right person, right box, right file, and when an email looks wrong, report it without clicking.",
  outcomes: [
    "Read a work email and say who wants what, by when",
    "Put people in To, Cc or Bcc from the suggestions, for the right reason",
    "Choose Reply, Reply all or Forward, and send the right file with it",
    "Save attachments where they belong, then file, flag, search and report",
  ],
  next: { id: "m2", title: "Writing a work email", blurb: "Write a clear, polite work email that gets a reply." },
};

export default m1;
