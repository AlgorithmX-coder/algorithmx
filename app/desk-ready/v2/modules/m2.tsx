"use client";

import type { ModuleDefV2 } from "../shell/types";
import { BRAND } from "../shell/tokens";
import { ChaseFigure, EndSpot, ListFigure, ReplyFigure, SigFigure, SubjectSpot, WriteFigure } from "./m2Figures";
import { ASK_DO, CHASE_DO, GREET_DO, SIGN_DO, SUBJECT_DO } from "./m2Steps";

/* Module 2, v2: Writing a work email. A subject that says what is inside,
 * a greeting that fits the reader, saying what you need once, signing off
 * and setting up a signature, and chasing and saying sorry well. Every
 * email is written and sent for real in the practice Outlook, and judged
 * on what was sent. Topics and the good wording carry over from v1
 * (lessons/m2.tsx). House rules: UK English, plain words, no em-dashes.
 *
 * Welcome facts, checked at source on 3 December 2026:
 *  - Essential digital skills standards: 2026, Department for Education,
 *    published 15 July 2026 (GOV.UK). Level 1, Communicating: "Create
 *    clear, structured messages using a subject line, greeting, main
 *    point, and closing." and "Use plain written or spoken English,
 *    correct punctuation, and simple formatting (e.g. line breaks)".
 *  - Employer Skills Survey 2022 research report, Department for
 *    Education, December 2023 (updated November 2024): "Basic Microsoft
 *    Office applications skills were the skillset most often lacking (in
 *    32% of cases where IT skills were lacking in applicants ...)". */

const m2: ModuleDefV2 = {
  id: "m2",
  number: 2,
  part: 1,
  partLabel: "Part 1: Email",
  title: "Writing a work email",

  welcome: {
    tag: "A subject that says what is inside, the right greeting, the point first, a proper sign-off. Written by you, in a practice copy of Outlook, to the people you met in Module 1.",
    hero: { open: ["outlook"], caption: "A practice copy of Outlook on Windows 11. Every email you write here is real practice, and none of it ever leaves." },
    primer: {
      term: "A work email",
      what: "Most requests at work are made by email. A good one is short and clear: a subject that says what it is about, a greeting, the point, one clear ask, and your name. The reader knows what to do without writing back to ask.",
      key: "New mail",
      example: "Three boxes arrive crushed. You click New mail, choose Tom at the supplier, type Order 4452: 3 boxes crushed as the subject, and ask him what he can do.",
      returns: "Tom knows which order and what is wrong before he opens it, and writes back the same morning. In this module you write that email, and nineteen more, in the practice Outlook.",
    },
    outcomes: [
      "Write a subject line that says what is inside, with the detail that matters",
      "Start with the right greeting for a colleague, a stranger or a whole team",
      "Put the point first, give the facts exactly, and ask once, clearly",
      "Sign off properly, keep your signature up to date, and chase and say sorry well",
    ],
    tools: [
      { name: "Outlook", color: BRAND.outlook, glyph: "mail", blurb: "The email program on most work computers. You write every email in the new Outlook for Windows.", here: true },
      { name: "Outlook Settings", color: BRAND.outlook, glyph: "mail", blurb: "Where your email signature lives: the cog at the top right, then Accounts, then Signatures." },
      { name: "Windows 11", color: BRAND.windows, glyph: "windows", blurb: "The one practice computer for the whole course. What you send here stays in your Sent Items." },
      { name: "The keyboard", color: BRAND.keyboard, glyph: "keyboard", blurb: "For typing subjects and messages. Short sentences, a new line for each new point." },
    ],
    why: "People at work read dozens of emails a day, and decide from the subject and the first line what to deal with now. A clear email gets a quick answer. A vague one gets left, or comes back with questions, and the job waits. Writing well is not about long words: it is about putting what the reader needs where they will see it.",
    whyPunch: "Say what it is. Say what you need. Say it once.",
    clipping: {
      kicker: "From the government's standards",
      fact: "England's essential digital skills standards spell out what a clear message has.",
      detail: "At Level 1, adults should be able to create clear, structured messages using a subject line, greeting, main point, and closing, in plain English with correct punctuation.",
      source: "Essential digital skills standards: 2026, Department for Education, published 15 July 2026.",
    },
    now: {
      stat: "32%",
      label: "of the times UK employers found job applicants lacking IT skills, the gap was basic Microsoft Office skills.",
      body: "That made basic Office skills the gap employers met most often. Outlook is one of the Office programs. Writing a clear email in it, to the right people, is exactly the kind of everyday skill this module builds.",
      source: "Employer Skills Survey 2022, Department for Education, published December 2023.",
    },
    jobs: ["Office administrator", "Receptionist", "Customer service adviser", "Accounts assistant", "Sales administrator", "Team secretary", "Warehouse office clerk"],
  },

  brief: {
    company: "Northfield Supplies",
    address: "Unit 2, Abbey Trade Park, Leicester LE4 5AA",
    you: "You are the new office administrator.",
    manager: { name: "Daniel Okafor", role: "Office Manager" },
    today: "It is Monday afternoon, and the emails today are yours to write: Tom about a damaged delivery, Emma about Christmas, Priya Sharma at Harlow Packaging, whom you have never met, the whole company about Christmas Eve, and a customer who is waiting to hear from you.",
    note: "Afternoon. Keep them short and clear: say what it is in the subject, put the point first, and always end with your name. And your new phone number needs to go in your signature.",
    where: "Your desk PC",
    using: "Outlook on Windows 11",
  },

  glossary: [
    { term: "subject line", definition: "The short headline of an email. People see it in their list before they open anything.", example: "Order 4452: 3 boxes crushed tells Tom what it is at a glance." },
    { term: "subject", definition: "The headline of an email, shown in the list before you open it.", example: "Holiday request: 21 to 23 December." },
    { term: "greeting", definition: "The first line of an email, saying who it is for.", example: "Hi Priya, or Dear Ms Sharma, on its own line." },
    { term: "formal", definition: "Polite in the careful way you would be with someone you have not met, or someone senior.", example: "Dear Ms Sharma, rather than Hi Priya, in a first email to a supplier." },
    { term: "sign-off", definition: "The polite word or two at the end of an email, before your name.", example: "Kind regards, then Jordan on the next line." },
    { term: "signature", definition: "The block under your sign-off with your full name, job, company and phone. Outlook adds it for you.", example: "Jordan Miles, Office Administrator, Northfield Supplies, 01632 960 431." },
    { term: "Settings", definition: "Where you change how Outlook works. The cog at the top right of Outlook opens it.", example: "Settings, then Accounts, then Signatures, to change your signature." },
    { term: "cog", definition: "A small gear-wheel picture. In most programs it opens the settings.", example: "The cog at the top right of Outlook, beside the light bulb." },
    { term: "Reply", definition: "Answers the person who sent an email, in the same conversation.", example: "Reply to Sarah's email and the subject stays RE: Bay C recount." },
    { term: "RE:", definition: "Short for regarding. Outlook puts it in front of the subject of a reply.", example: "RE: Bay C recount is a reply to Sarah's Bay C recount." },
    { term: "Forward", definition: "Passes an email on to someone who was not on it, with a line from you on top.", example: "Forward Tom's email to Priya, asking her to check it." },
    { term: "Sent Items", definition: "The folder that keeps a copy of every email you have sent.", example: "Your email about invoice 4420 is in Sent Items." },
    { term: "chaser", definition: "A polite reminder when someone has not replied.", example: "Just following up on my email below. Could you let me know by Friday?" },
    { term: "the point", definition: "The reason you are writing, said straight after the greeting.", example: "Order 4452 came in this morning with 3 boxes crushed." },
    { term: "the ask", definition: "What you need the reader to do, said clearly, usually as a question.", example: "Could you send a credit note by Friday?" },
    { term: "shouting", definition: "Words in capital letters, or lots of exclamation marks. They read as if you are cross.", example: "URGENT!!! reads as shouting. Urgent: fire door will not close does not." },
    { term: "blame", definition: "Words that say the reader has done something wrong. They make people defensive and slow.", example: "You still haven't replied is blame. Just following up is not." },
    { term: "credit note", definition: "A note from a supplier that takes money off what you owe them, for goods that were wrong or damaged.", example: "A credit note for the 3 crushed boxes on order 4452." },
    { term: "invoice", definition: "A bill from a supplier, saying what you owe and by when.", example: "Invoice HP-2291 from Harlow Packaging." },
  ],

  lessons: [
    {
      id: "m2l1",
      title: "A subject line that says what is inside",
      short: "Subject lines",
      minutes: 9,
      learn: [
        {
          h: "Here is a whole work email, being written",
          body: ["This is a new email in Outlook, to Tom at Harlow Packaging. Almost every good work email has these eight parts, in this order.", "This lesson is about the subject (3): the short line that tells people what the email is about before they open it. The rest of the module takes the other parts one at a time."],
          figure: <WriteFigure />,
        },
        {
          h: "Why the subject line matters",
          body: ["People at work get dozens of emails a day. They decide what to open, and what to leave for later, from the list of subject lines alone.", "Look at Tom's list. The first one (1) says exactly what is inside. The others (2, 3, 4) make him open them to find out, so they wait."],
          figure: <ListFigure />,
          good: [{ text: "Delivery 4417 is two pallets short" }],
          bad: [{ text: "Hi" }, { text: "Question" }, { text: "URGENT!!!" }],
        },
        {
          h: "The thing, then what about it",
          body: ["A simple pattern works almost every time: the thing, then what about it. Put in the number people will look up: the order number, the invoice number or the dates.", "If you need something, you can say that in the subject too."],
          figure: <WriteFigure focus={["subject"]} />,
          good: [{ text: "Order 4452: 3 boxes crushed" }, { text: "Holiday request: 21 to 23 December" }, { text: "Invoice HP-2291 approved" }],
          tip: "Save the greeting for the message. The subject is a headline, not a hello.",
        },
        {
          h: "Short and calm",
          body: ["Aim for about 3 to 8 words. Lists and phones cut long subjects off, so put the important part first.", "Words in capital letters read as shouting, and so do lots of exclamation marks. Save \"urgent\" for things that really are, and still say what it is."],
          figure: <ListFigure focus={["shout", "cut"]} />,
          good: [{ text: "Fire door in bay 3 will not close" }],
          bad: [{ text: "PLEASE READ THIS NOW" }, { text: "Hello, I am writing to ask about something that happened yesterday" }],
        },
        {
          h: "A reply keeps its subject",
          body: ["When you press Reply, Outlook fills in the subject for you, with RE: in front (1). Leave it alone: it keeps your answer and their question together in one conversation.", "Something new to say? Start a new email, with its own subject. A new topic hidden in an old reply is easy to miss and hard to find."],
          figure: <ReplyFigure />,
          good: [{ text: "RE: Bay C recount", note: "Your answer to Sarah's question, in the same conversation." }],
          bad: [{ text: "Done", note: "A reply whose subject was changed: Sarah cannot tell what it answers." }],
        },
      ],
      doIt: SUBJECT_DO,
      check: [
        {
          kind: "spot",
          q: "Priya's payslip has not arrived. Which subject is best?",
          picture: (p) => <SubjectSpot {...p} />,
          spots: [
            { id: "hi", label: "Hi Priya", why: "A greeting, not a subject. It says nothing about what is inside. Try another." },
            { id: "payslip", label: "Payslip for November has not arrived", correct: true, why: "The thing, then what about it. Payroll can deal with it straight away." },
            { id: "shout", label: "PAYSLIP PROBLEM, PLEASE READ!!!", why: "Capitals and exclamation marks read as shouting. Try another." },
          ],
        },
        {
          kind: "choice",
          q: "You are replying to an email called \"Rota for next week\". What should the subject be?",
          options: [
            { text: "Leave it as RE: Rota for next week", correct: true, why: "Keeping the subject keeps the whole conversation together." },
            { text: "Change it to Here is my answer", why: "A new subject splits the conversation, so people lose track." },
            { text: "Delete it, so the box is empty", why: "An empty subject is easy to miss and hard to find later." },
          ],
        },
        {
          kind: "choice",
          q: "What is a good length for a subject line?",
          options: [
            { text: "One word, to keep it short", why: "One word rarely says enough, like Question or Help." },
            { text: "About 3 to 8 words", correct: true, why: "Long enough to say what it is, short enough to read at a glance." },
            { text: "A full sentence or two", why: "Long subjects get cut off, especially on phones." },
          ],
        },
      ],
    },
    {
      id: "m2l2",
      title: "Starting it off: greetings",
      short: "Greetings",
      minutes: 8,
      learn: [
        {
          h: "Where the greeting goes",
          body: ["The greeting (4) is the first line of the message, on its own line, before anything else.", "It is the first thing the reader sees, so it sets the tone for everything after it."],
          figure: <WriteFigure focus={["greeting"]} />,
        },
        {
          h: "Hi and their name, most of the time",
          body: ["For people you work with, and most people at other companies who already write to you, \"Hi\" and their first name is right. \"Hello\" works just as well.", "Put a comma after the name, then start your message on a new line."],
          good: [{ text: "Hi Sarah," }, { text: "Good morning Priya," }, { text: "Hello Imran,", note: "A customer who writes to you as Jordan." }],
        },
        {
          h: "Dear, for someone you have not met",
          body: ["For a first email to someone you have not met, someone senior, or a complaint, start with \"Dear\" and their title and surname: Ms, Mrs, Miss or Mr.", "Once they write back with their first name, you can use it too."],
          good: [{ text: "Dear Ms Sharma," }, { text: "Dear Mr Hale," }],
          tip: "Two people can share a first name. Priya Shah is in Accounts; Priya Sharma is at Harlow Packaging. Check the surname before you send.",
        },
        {
          h: "A group, or no name at all",
          body: ["To a team or the whole company, greet everyone together. To an address with no person's name on it, like an orders inbox, use a greeting that needs no name.", "Never guess a name. \"Dear Sir or Madam\" is only for a formal letter when you have no name at all."],
          good: [{ text: "Hi everyone," }, { text: "Hello all," }, { text: "Hello,", note: "To orders@kentflourmills.example." }, { text: "Dear Sir or Madam,", note: "Formal, with no name to use." }],
        },
        {
          h: "What to leave out",
          body: ["Some greetings that are fine with friends sound too casual at work. And always check you have spelled their name right: it is the first thing they read."],
          bad: [{ text: "Hey" }, { text: "Hiya mate!!" }, { text: "Yo" }, { text: "No greeting at all" }, { text: "Hi Prya,", note: "One letter wrong in a name is the first thing people notice." }],
          tip: "Not sure? Copy how they greeted you. If they wrote \"Hi Jordan\", reply with Hi too.",
        },
      ],
      doIt: GREET_DO,
      check: [
        {
          kind: "choice",
          q: "You are emailing a supplier's credit controller you have never met, called Priya Sharma. How do you start?",
          options: [
            { text: "Hey Priya,", why: "Too casual for someone you have never met." },
            { text: "Dear Ms Sharma,", correct: true, why: "Formal and polite: right for a first email to someone new." },
            { text: "Sharma,", why: "Just the name, with no greeting, can sound abrupt or cross." },
          ],
        },
        {
          kind: "choice",
          q: "You are emailing your whole team about the rota. Which greeting fits?",
          options: [
            { text: "Dear Sir or Madam,", why: "Far too formal for your own team, and you know their names." },
            { text: "Yo team!!", why: "Too casual, and the exclamation marks read as shouting." },
            { text: "Hi everyone,", correct: true, why: "Friendly, and it includes everyone the email goes to." },
          ],
        },
        {
          kind: "choice",
          q: "You are emailing orders@kentflourmills.example. There is no name on it. How do you start?",
          options: [
            { text: "Hi Kent,", why: "Kent is part of the company's name, not a person. Never guess a name." },
            { text: "Hello,", correct: true, why: "A polite greeting that needs no name." },
            { text: "No greeting at all", why: "Starting straight in can read as abrupt, even to a company." },
          ],
        },
      ],
    },
    {
      id: "m2l3",
      title: "Say what you need, once",
      short: "Say what you need",
      minutes: 10,
      learn: [
        {
          h: "The message: the point, then the ask",
          body: ["After the greeting comes the point (5): why you are writing, with the facts. Then the ask (6): what you need them to do.", "Busy people read the first line and decide what to do. Put your point there, not at the end of a long story."],
          figure: <WriteFigure focus={["point", "ask"]} />,
          bad: [{ text: "So this morning I came in and was doing the usual checks and then I noticed something with one of the deliveries..." }],
        },
        {
          h: "Give them what they need to act",
          body: ["Before you send, ask: could they do this without asking me anything? Usually that means which one, what is wrong, what you want, and by when.", "Copy numbers, dates and names exactly from where they came. A wrong number in an email sends people to do the wrong thing."],
          good: [{ text: "The printer on the first floor has run out of toner. Could you replace it by tomorrow morning?" }],
          tip: "Read the supplier's email again before you pass its facts on: 40 sacks, Thursday, 7am to 9am.",
        },
        {
          h: "Ask politely, and clearly",
          body: ["\"Could you\", \"please\" and \"thank you\" go a long way. They make a request friendly without making it vague.", "Make it clear what you are asking. A question mark helps."],
          good: [{ text: "Could you send a credit note for the 3 crushed boxes by Friday?" }],
          bad: [
            { text: "Send me the credit note.", note: "Clear, but it sounds like an order." },
            { text: "Not sure if it's possible but maybe a credit note at some point?", note: "Polite, but Tom will not know what you want, or when." },
          ],
        },
        {
          h: "One email, one job",
          body: ["Most work emails need only three to five short lines.", "Two different jobs for two different people? Send two emails, each with its own subject, each to the person who does it. One email to both leaves each of them reading half an email that is not for them."],
          good: [{ text: "Email 1 to Priya: Invoice HP-2291 approved", note: "Email 2 to Facilities: Fire door in bay 3 won't close" }],
        },
      ],
      doIt: ASK_DO,
      check: [
        {
          kind: "choice",
          q: "Where should you say what you need?",
          options: [
            { text: "Right at the end, after the full story", why: "Readers may never get that far, or miss the ask." },
            { text: "Straight after the greeting", correct: true, why: "Busy people read the first line first. Put your point there." },
            { text: "In the subject line only", why: "The subject helps, but the email has to say it clearly too." },
          ],
        },
        {
          kind: "choice",
          q: "Which request is best?",
          options: [
            { text: "Send me the rota.", why: "Clear, but it sounds like an order." },
            { text: "Maybe the rota sometime, if that's OK?", why: "Polite, but it does not say what you want or when." },
            { text: "Could you send me the rota by Friday?", correct: true, why: "Polite, clear, and it says when you need it." },
          ],
        },
        {
          kind: "order",
          q: "Put the parts of a request in order.",
          items: ["Hi Tom,", "Order 4452 came in with 3 boxes crushed.", "Could you send a credit note by Friday?", "Thanks,", "Jordan"],
          why: "Greeting, the point, the ask, then the sign-off and your name.",
        },
      ],
    },
    {
      id: "m2l4",
      title: "Signing off and your signature",
      short: "Sign-off and signature",
      minutes: 9,
      learn: [
        {
          h: "How an email ends",
          body: ["Every work email ends the same way: a sign-off (7), like \"Thanks,\" with your first name under it, then your signature (8).", "You type the sign-off. Outlook adds the signature for you, on every email."],
          figure: <WriteFigure focus={["signoff", "signature"]} />,
        },
        {
          h: "The sign-off",
          body: ["End every work email with a short, polite sign-off, a comma, and your first name on the next line.", "\"Thanks\" suits colleagues. \"Kind regards\" is safe for anyone, from a colleague to a customer you have never met."],
          good: [
            { text: "Kind regards,\nJordan", note: "Safe for anyone, any time." },
            { text: "Many thanks,\nJordan", note: "When you have asked for something." },
            { text: "Thanks,\nJordan", note: "Friendly, for people you work with." },
          ],
          bad: [{ text: "Love, Jordan xx" }, { text: "Cheers mate" }, { text: "Nothing after the last line" }],
        },
        {
          h: "Your signature, in Settings",
          body: ["Your signature is set up once, in Outlook's Settings: the cog at the top right (1), then Accounts (2), then Signatures (3).", "The pencil beside your signature opens it. Change it in the box (4), keep both boxes ticked (5) so it goes on new emails and replies, then Save (6)."],
          figure: <SigFigure />,
        },
        {
          h: "What to put in it",
          body: ["Four things are enough: your full name, your job title, your company and your work phone number.", "Keep it up to date. A signature with an old phone number sends customers to the wrong desk, on every email you send."],
          figure: <SigFigure focus={["box", "ticks"]} />,
          tip: "Many companies give everyone a standard signature. If yours does, use that one.",
        },
        {
          h: "Keep it plain",
          body: ["A work signature is not the place for quotes, smileys or pictures. They look unprofessional and can make your emails look like junk.", "And never type it in yourself as well: Outlook adds it, and it would show twice."],
          bad: [{ text: "Live, laugh, love" }, { text: "Sent from my iPhone, sorry for typos!!" }],
        },
      ],
      doIt: SIGN_DO,
      check: [
        {
          kind: "spot",
          q: "Which part does Outlook add to your emails for you?",
          picture: (p) => <EndSpot {...p} />,
          spots: [
            { id: "greeting", label: "Hi Sarah,", why: "You type the greeting yourself. Try another." },
            { id: "message", label: "the message", why: "The message is yours to write. Try another." },
            { id: "signoff", label: "Thanks, Jordan", why: "You type the sign-off and your first name. Try another." },
            { id: "signature", label: "the signature", correct: true, why: "Set it up once in Settings, and Outlook adds it to every email." },
          ],
        },
        {
          kind: "choice",
          q: "Which sign-off is safe for any work email?",
          options: [
            { text: "Kind regards,", correct: true, why: "It works for anyone, from a colleague to a new customer." },
            { text: "Love,", why: "Too personal for work." },
            { text: "Cheers mate!", why: "Too casual for most work emails, and never to a customer." },
          ],
        },
        {
          kind: "order",
          q: "Put these in order to change your signature in Outlook.",
          items: ["Click the cog at the top right", "Choose Accounts, then Signatures", "Click the pencil beside your signature", "Change it, with both boxes ticked", "Press Save"],
          why: "Settings, Accounts, Signatures, the pencil, then Save. Nothing changes until you press Save.",
        },
      ],
    },
    {
      id: "m2l5",
      title: "Polite but direct: chasing and saying sorry",
      short: "Chasing and sorry",
      minutes: 11,
      learn: [
        {
          h: "A whole chaser, top to bottom",
          body: ["A chaser is a polite reminder when someone has not replied. This one is a reply to Jordan's own email, from Sent Items.", "Notice how calm it is: it says what was asked (3), what is needed and by when (4), and the first email is underneath (5). No blame."],
          figure: <ChaseFigure />,
        },
        {
          h: "Chasing politely",
          body: ["If someone has not replied, wait a couple of working days. Then open your email in Sent Items and press Reply, so they see what you asked before.", "Keep it short and friendly, and say when you need an answer."],
          figure: <ChaseFigure focus={["to", "subject", "first"]} />,
          good: [{ text: "Just following up on my email below. Could you let me know by Friday?" }],
        },
        {
          h: "Leave out the blame",
          body: ["However annoyed you feel, assume they are busy, not rude. Blame and capital letters make people defensive, and that slows everything down.", "Passing a problem to a colleague works the same way: say what it is, what you need, and by when."],
          bad: [{ text: "You STILL haven't replied to my email." }, { text: "Why haven't you answered me yet again?" }],
          good: [{ text: "I know you are busy, so just a quick reminder about the invoice below." }],
        },
        {
          h: "Saying sorry at work",
          body: ["Everyone makes mistakes. A good apology says sorry once, says what went wrong, and says what you have done about it.", "Saying sorry for the company works the same way: sorry, what happened, and what happens now."],
          good: [{ text: "Sorry, I sent the wrong week. The right one is attached." }, { text: "I'm sorry your delivery was late. Our van had a flat tyre. From now on you are our first delivery, by 8am." }],
          bad: [{ text: "Sorry sorry sorry!! I'm so useless, I always do this, sorry again" }],
        },
        {
          h: "Check before you send",
          body: ["Before you press Send, take 20 seconds. Is it going to the right person? Is their name spelled right? Does the subject say what it is? Is the file you mentioned attached?", "Read it once as if you were the person getting it. Would you know what to do?"],
          figure: <WriteFigure focus={["send", "to", "subject"]} />,
        },
      ],
      doIt: CHASE_DO,
      check: [
        {
          kind: "choice",
          q: "Imran has not replied for a week. Which chaser is best?",
          options: [
            { text: "Following up on invoice 4420. Could you reply by Friday?", correct: true, why: "Polite, says which invoice, and says when you need an answer." },
            { text: "Why have you STILL not answered me about 4420?!", why: "Blame and capitals make people defensive." },
            { text: "Hello? Is anyone there? I need this sorted today.", why: "Sarcastic, and it does not say what you need." },
          ],
        },
        {
          kind: "choice",
          q: "You sent the wrong file. What is the best email to send next?",
          options: [
            { text: "Nothing: hope nobody notices the wrong file", why: "They may use the wrong file, and the problem grows." },
            { text: "Sorry, I sent the wrong file. The right one is attached.", correct: true, why: "Sorry once, what went wrong, and the fix." },
            { text: "Sorry sorry!! I'm useless, I always do this. So sorry!", why: "Too many sorries, and putting yourself down helps nobody." },
          ],
        },
        {
          kind: "choice",
          q: "What is the best way to chase an email you sent?",
          options: [
            { text: "Start a brand new email with a new subject", why: "They lose what you asked before." },
            { text: "Send the same email again, unchanged", why: "It can read as rude, or as a mistake." },
            { text: "Reply to your own email, in Sent Items", correct: true, why: "Your first email sits underneath, so they have everything." },
          ],
        },
      ],
    },
  ],

  cheatsheet: {
    title: "Writing a work email: the quick guide",
    blurb: "Everything from this module on one page. You do not need to memorise any of it: open this whenever you are not sure, then close it and carry on writing.",
    sample: {
      title: "A whole work email, with its parts named",
      caption: "The numbers here are the ones the cards below point to. Tap a row under the picture to light that part up.",
      picture: <WriteFigure />,
    },
    groups: [
      {
        heading: "The parts of a work email",
        entries: [
          { code: "Subject", what: "The thing, then what about it, with the number people look up (3 in the picture). About 3 to 8 words.", example: "Order 4452: 3 boxes crushed" },
          { code: "Greeting", what: "Hi or Dear and their name, then a comma, on its own line (4).", example: "Hi Priya," },
          { code: "The point", what: "Straight after the greeting: why you are writing, with the facts exactly (5).", example: "Order 4452 came in with 3 boxes crushed." },
          { code: "The ask", what: "One clear question: what you need, and by when (6).", example: "Could you send a credit note by Friday?" },
          { code: "Sign-off", what: "A polite word or two, a comma, your first name underneath (7).", example: "Kind regards, then Jordan" },
          { code: "Signature", what: "Name, job, company, phone. Outlook adds it: never type it (8).", example: "Settings, Accounts, Signatures to change it." },
        ],
      },
      {
        heading: "Who you are writing to",
        entries: [
          { code: "A colleague", what: "Hi and their first name. Thanks, at the end.", example: "Hi Sarah, ... Thanks, Jordan" },
          { code: "Someone new", what: "Dear, their title and surname. Kind regards, at the end.", example: "Dear Ms Sharma, ... Kind regards, Jordan" },
          { code: "A group", what: "Greet them all together.", example: "Hi everyone, or Hello all," },
          { code: "No name", what: "A greeting that needs no name. Never guess one.", example: "Hello, or Dear Sir or Madam," },
          { code: "A reply", what: "Keep the subject: RE: and what it was.", example: "RE: Bay C recount" },
        ],
      },
      {
        heading: "When things go slowly or wrong",
        entries: [
          { code: "Chase", what: "After a couple of working days, Reply to your own email in Sent Items. Calm, with by when.", example: "Just following up on my email below. Could you let me know by Friday?" },
          { code: "Sorry", what: "Once. What went wrong. What you have done about it.", example: "Sorry, I sent the wrong week. The right one is attached." },
          { code: "No blame", what: "Assume busy, not rude. No capitals, no \"you still haven't\".", example: "I know you are busy, so just a quick reminder." },
          { code: "Two jobs", what: "Two people, two jobs: two emails.", example: "One to Priya about the invoice, one to Facilities about the door." },
          { code: "Before Send", what: "Right person, name spelled right, subject says what it is, file attached.", example: "Read it once as if you were them." },
        ],
      },
    ],
  },

  takeaway: "Say what it is in the subject, greet the reader properly, put the point first, ask once, and end with your name.",
  outcomes: [
    "Write a subject that says what is inside, and keep it on a reply",
    "Greet a colleague, a stranger, a team or a mailbox the right way",
    "Put the point first, pass on facts exactly, and send one email per job",
    "Sign off well, keep your signature current, and chase and say sorry calmly",
  ],
  next: { id: "m3", title: "Meetings and messages", blurb: "Answer an invite, book a meeting, join a video call the right way, and send quick messages." },
};

export default m2;
