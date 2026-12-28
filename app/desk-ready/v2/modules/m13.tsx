"use client";

import type { ModuleDefV2 } from "../shell/types";
import { BRAND } from "../shell/tokens";
import { RW_HOME } from "../win11/edge/jobs/jobsData";
import { CvFigure, InterviewFigure, JobsFigure, LinesFigure, TestsFigure } from "./m13Figures";
import { CV_DO, INTERVIEW_DO, JOBS_DO, TESTS_DO, WORDS_DO } from "./m13Steps";
import { GOOD } from "./m13Data";

/* Module 13, v2: Show what you can do. Jordan, at the end of the office
 * placement, turns the course into a job: experience in office words, a
 * UK CV put right in Word and sent as a PDF, a jobs site (made up, laid out
 * like Indeed and LinkedIn) with one fake advert, an agency's typing and
 * Excel tests, and a Teams video interview with a thank-you after it.
 *
 * Welcome facts: Eye-Tracking Study, Ladders, 2018 (a US study of
 * recruiters: the average first look at a CV was 7.4 seconds, up from about
 * six in its 2012 study; job titles and headings are what the eye goes to,
 * and cluttered layouts with long sentences did worst). */

const SLATE = "#3D5A80";

const m13: ModuleDefV2 = {
  id: "m13",
  number: 13,
  part: 5,
  partLabel: "Part 5: Getting the job",
  title: "Show what you can do",

  welcome: {
    tag: "Put everything this course taught you into a CV, an application, two tests and an interview, the way employers look for it.",
    hero: { open: [`edge:${RW_HOME}`], caption: "A practice jobs site, made up for these lessons. Sites like Indeed and LinkedIn work the same way: search, filter, read the advert, apply." },
    primer: {
      term: "Office words",
      what: "A line about your work that starts with what you did and has a number in it, so a recruiter can picture it in seconds.",
      key: "A doing word, then a figure",
      example: GOOD.rota,
      returns: "A CV line that shows the work, instead of claiming it. This module turns your notes, and this course, into lines like that.",
    },
    outcomes: [
      "Turn rough notes into CV lines with a doing word and a figure, and name your skills the way adverts do",
      "Put a CV right in Word: the right things at the top, a real profile, newest job first, matching headings, no slips, and a PDF",
      "Search a jobs site, apply with the right file and a message that answers the advert, and report a fake advert",
      "Pass a typing test honestly and an Excel test exactly",
      "Join a video interview properly, answer with real examples, share one window, and say thank you after",
    ],
    tools: [
      { name: "Word", color: BRAND.word, glyph: "doc", blurb: "Your CV: put right, saved with your name, and made into a PDF.", here: true },
      { name: "Edge", color: SLATE, glyph: "browser", blurb: "A jobs site and an agency's tests, made up for practice." },
      { name: "Excel", color: BRAND.excel, glyph: "sheet", blurb: "The agency's Excel test, and the delivery log you show in the interview." },
      { name: "Teams and Outlook", color: BRAND.teams, glyph: "chat", blurb: "The interview invitation, the video call, and the thank-you after it." },
    ],
    why: "You can now do the work: email, a calendar, Teams, Excel, Word, shared files, spotting scams and using AI safely. An employer can't see that until you show it. A recruiter gives a CV seconds, an advert gets hundreds of replies, and an agency tests before it puts you forward. This module turns what you can do into what they look for.",
    whyPunch: "Show it, with a number. Answer what they ask.",
    clipping: {
      kicker: "From the research",
      fact: "Recruiters spent an average of 7.4 seconds on their first look at a CV.",
      detail: "Their eyes went to job titles and headings first. CVs with cluttered layouts and long sentences did worst; short lines that say what you did did best. (A study of recruiters in the United States.)",
      source: "Eye-Tracking Study, Ladders, 2018.",
    },
    now: {
      stat: "7.4s",
      label: "the average first look a recruiter gave a CV.",
      body: "In that time they read your name, your latest job title, your dates and your headings. So the top of your CV, its headings and its first lines do most of the work. That's where this module starts.",
      source: "Eye-Tracking Study, Ladders, 2018.",
    },
    jobs: ["Office administrator", "Receptionist", "Administrative assistant", "Data entry clerk", "Customer service adviser", "Team secretary", "Warehouse administrator"],
  },

  brief: {
    company: "Northfield Supplies",
    address: "Unit 2, Abbey Trade Park, Leicester LE4 5AA",
    you: "You are Jordan Miles, on the last weeks of an office administrator placement.",
    manager: { name: "Daniel Okafor", role: "Office Manager" },
    today: "Your placement ends at Christmas, and an Office Administrator job has come up at Marlowe Property Services in Leicester. Today you get your CV right, apply, do an agency's tests, and have a video interview.",
    note: "Jordan, you've done really well here, and it's time to get you a permanent job. Put what you've done on your CV properly, with numbers. Happy to be your reference: put me down as Daniel Okafor, Office Manager. Good luck with the interview!",
    where: "Your desk PC, and home",
    using: "Word, Edge, Excel, Outlook and Teams on Windows 11",
  },

  glossary: [
    { term: "CV", definition: "Curriculum vitae: one or two pages about your work, skills and education, for an employer.", example: "Jordan Miles CV.pdf" },
    { term: "doing word", definition: "A word for something you did, at the start of a CV line.", example: "Counted, Planned, Trained, Served." },
    { term: "profile", definition: "Three lines at the top of a CV: who you are, what you've done, the job you want.", example: "Six years serving customers..." },
    { term: "reverse order", definition: "Newest first: your latest job at the top of Experience.", example: "The placement, then Coopers." },
    { term: "PDF", definition: "A file that looks the same on every computer and can't be changed by mistake. Send your CV as one.", example: "File, Export, Create PDF." },
    { term: "covering message", definition: "The short message that goes with your CV, saying how you match what the advert asks for.", example: "I have six years' experience helping customers..." },
    { term: "headline", definition: "One line under your name on a jobs site profile: the job you want, and what you bring.", example: "Office administrator | Customer service, Outlook, Excel" },
    { term: "recruitment agency", definition: "A company that finds people for employers, often testing them first.", example: "Fernley Recruitment (made up)." },
    { term: "words a minute", definition: "How fast you type. Accuracy matters more: most office tests ask for 95% or better.", example: "34 words a minute, 98% accurate." },
    { term: "guest", definition: "Someone joining a Teams meeting from outside the company. A guest types their name before joining.", example: "Jordan, joining Marlowe's interview." },
    { term: "background blur", definition: "A Teams setting that softens what's behind you on camera.", example: "Effects and avatars, Standard blur." },
    { term: "reference", definition: "Someone who tells a new employer about your work.", example: "Daniel Okafor, Office Manager." },
  ],

  lessons: [
    {
      id: "m13l1",
      title: "Your experience, in office words",
      short: "Office words",
      minutes: 12,
      learn: [
        {
          h: "Here is a CV line, built from a note",
          body: ["On the left, Jordan's rough notes (1). On the right, the same work in office words: a doing word first (2), a figure (3), and how it turned out (4).", "Below, the skills from this course, named the way adverts name them (5)."],
          figure: <LinesFigure />,
        },
        {
          h: "A doing word, then a figure",
          body: ["Start every line with what you did: Served, Counted, Planned, Trained, Handled. Then add a number: how many, how often, how much, how long.", "Numbers are what a recruiter remembers. \"Trained 6 new starters\" is something they can picture; \"good at training\" is not."],
          figure: <LinesFigure focus={["doing", "figure", "result"]} />,
          good: [{ text: GOOD.train, note: "A doing word, a figure, a result." }],
          bad: [{ text: "Responsible for training new staff.", note: "What you were meant to do, not what you did. No number." }],
        },
        {
          h: "Words that say nothing",
          body: ["\"Hard worker\", \"team player\", \"responsible for\" and \"duties included\" are on almost every CV, so they tell a recruiter nothing. Show it instead.", "Work outside an office counts. Shops, caring for someone, volunteering: tills, budgets, rotas and appointments are office skills too."],
          bad: [{ text: "Hard worker, good with people, reliable.", note: "Everyone writes this." }],
        },
        {
          h: "Your skills, by name",
          body: ["List the skills from this course the way adverts name them: Outlook, Excel formulas and filters, Teams, OneDrive and SharePoint, spotting scams, using Copilot safely.", "Recruiters and the software they use search for those words. \"Good with computers\" matches nothing."],
          figure: <LinesFigure focus={["skills"]} />,
        },
      ],
      doIt: WORDS_DO,
      check: [
        {
          kind: "choice",
          q: "Which CV line is in office words?",
          options: [
            { text: "Responsible for customer complaints.", why: "What you were meant to do, with no number." },
            { text: "Handled 10 to 15 customer complaints a week, sorting most on the spot.", correct: true, why: "A doing word, a figure and a result." },
            { text: "Excellent people skills and a hard worker.", why: "Everyone says this. Show it with what you did." },
          ],
        },
        {
          kind: "choice",
          q: "You looked after a parent for 18 months. On a CV, it is:",
          options: [
            { text: "Best left off, with a gap in the dates", why: "An unexplained gap raises more questions than a line about caring." },
            { text: "Only worth a mention in an interview", why: "Put it on: it's real experience, with real skills." },
            { text: "Experience, with dates and what you did: a budget, appointments", correct: true, why: "It explains the gap, and it uses office skills." },
          ],
        },
        {
          kind: "order",
          q: "Put the parts of a CV line in order.",
          items: ["A doing word", "What you did it to", "A figure", "How it turned out"],
          why: "Counted (doing word) stock for 400 lines (what, figure) with no errors at audit (result).",
        },
      ],
    },
    {
      id: "m13l2",
      title: "A CV for a desk job",
      short: "The CV",
      minutes: 15,
      learn: [
        {
          h: "Here is a UK CV, part by part",
          body: ["Your name is the title (1), then your town, phone and email (2). A three-line profile (3), your skills by name (4), then experience, newest first (5), each job with its dates (6). Every section has a matching heading (7)."],
          figure: <CvFigure />,
        },
        {
          h: "What a UK CV leaves out",
          body: ["No date of birth, no photo, no marital status, no full address: just your town. Employers don't need them, and leaving them out keeps the focus on your work.", "No \"Curriculum Vitae\" at the top either. And \"References available on request\" can stay or go; your referee's name is enough when they ask."],
          figure: <CvFigure focus={["name", "contact"]} />,
          bad: [{ text: "Date of birth: 14 March 1994. Marital status: Single.", note: "Take both out." }],
        },
        {
          h: "Newest first, with matching headings",
          body: ["Experience goes in reverse order: your latest job at the top, because that's what a recruiter reads first. Each job keeps its dates and its lines with it when you move it: cut and paste the whole block.", "Make every section heading a Heading 1 from Styles, not bold text. They look the same, and CV software can find each section."],
          figure: <CvFigure focus={["exp", "dates", "heads"]} />,
        },
        {
          h: "One or two pages, no slips, a PDF",
          body: ["Delete empty lines that push a section on to a page of its own. Fix every word Word underlines in red: one slip can put a CV on the no pile.", "Save it with your name (Jordan Miles CV, not CV new FINAL), and send it as a PDF: it looks the same on every computer."],
          good: [{ text: "Jordan Miles CV.pdf", note: "Whose it is, and in a form that can't change." }],
          bad: [{ text: "CV new FINAL (2).docx", note: "Whose? Which one?" }],
        },
      ],
      doIt: CV_DO,
      check: [
        {
          kind: "choice",
          q: "Which of these belongs at the top of a UK CV?",
          options: [
            { text: "Your date of birth", why: "Not needed on a UK CV, and it invites guesses about your age." },
            { text: "A photo", why: "UK employers don't want one on a CV." },
            { text: "Your name, town, phone and email", correct: true, why: "Enough to reach you, nothing more." },
          ],
        },
        {
          kind: "choice",
          q: "Which job goes first under Experience?",
          options: [
            { text: "Your most recent one", correct: true, why: "Newest first: it's what a recruiter reads first." },
            { text: "Your longest one", why: "Order by date, newest first." },
            { text: "Your first ever job", why: "That's last: newest first." },
          ],
        },
        {
          kind: "choice",
          q: "How do you send your CV?",
          options: [
            { text: "As the Word file, so they can edit it", why: "Send the PDF: a Word file can look different on their computer." },
            { text: "As a PDF, named with your name", correct: true, why: "It looks the same everywhere, and they know whose it is." },
            { text: "As a photo of the printout", why: "Hard to read, and software can't read it at all." },
          ],
        },
      ],
    },
    {
      id: "m13l3",
      title: "Indeed and LinkedIn",
      short: "Jobs sites",
      minutes: 14,
      learn: [
        {
          h: "Here is a jobs site",
          body: ["You search with What and Where (1), then narrow it with the filters (2). Each result shows the employer, place and pay. Some are fake (3); real ones (4) open to the full advert, with what they're looking for (5) and Apply now (6).", "Indeed and LinkedIn are laid out the same way. The one here is made up, for practice."],
          figure: <JobsFigure />,
        },
        {
          h: "Read the advert, then answer it",
          body: ["Find what the advert asks for: usually a list under What we're looking for. Read What we offer too: it can rule things out (like a driving licence).", "Your covering message answers each thing, one by one, in a few short lines. A message that could go to any job gets skipped."],
          figure: <JobsFigure focus={["asks", "apply"]} />,
          good: [{ text: "I have six years' experience helping customers, face to face and on the phone. I'm confident with Outlook, Word and Excel...", note: "Answers what they ask." }],
          bad: [{ text: "Please see my CV attached. Thanks.", note: "Could go anywhere." }],
        },
        {
          h: "The fake advert",
          body: ["Some adverts are scams. The signs: they ask you to pay (for a DBS check, training or a starter pack), they move you to WhatsApp or a text, and the pay is far too good for the hours.", "A real employer never charges you to apply. Don't apply, don't message them: report the advert, so the site can take it down."],
          figure: <JobsFigure focus={["scam"]} />,
        },
        {
          h: "Your profile",
          body: ["Employers search profiles too. Your headline says the job you want and what you bring; your summary says what you've done, with a number, in two lines.", "Keep the same facts as your CV: they may look at both."],
        },
      ],
      doIt: JOBS_DO,
      check: [
        {
          kind: "choice",
          q: "An advert asks you to pay £49.99 for a DBS check before an interview. What do you do?",
          options: [
            { text: "Pay: DBS checks are real", why: "Checks are real, but employers arrange and pay for them." },
            { text: "Message them on WhatsApp to ask", why: "Moving you off the site is another warning sign." },
            { text: "Don't apply, and report the advert", correct: true, why: "A real employer never charges you to apply." },
          ],
        },
        {
          kind: "choice",
          q: "Which file do you attach to an application?",
          options: [
            { text: "The Word file, so it's easy to edit", why: "Send the PDF." },
            { text: "Your latest CV, as a PDF", correct: true, why: "The right version, in a form that can't change." },
            { text: "Whichever CV is first in the folder", why: "Check it's the latest: an old CV undersells you." },
          ],
        },
        {
          kind: "choice",
          q: "What should a covering message do?",
          options: [
            { text: "Answer the things the advert asks for, briefly", correct: true, why: "It shows you read it, and that you match." },
            { text: "Repeat your whole CV", why: "They have your CV. Keep it short." },
            { text: "Say you'll take any job", why: "Say why you suit this one." },
          ],
        },
      ],
    },
    {
      id: "m13l4",
      title: "Typing and Excel tests",
      short: "Tests",
      minutes: 15,
      learn: [
        {
          h: "Here are an agency's two tests",
          body: ["The typing test shows a passage (1) for you to type (2). It measures accuracy and speed (3).", "The Excel test is a real workbook with a clock (4) and a list of tasks (5)."],
          figure: <TestsFigure />,
        },
        {
          h: "Typing: accurate first",
          body: ["Most office tests ask for 95% accuracy or better. Speed matters less: a steady pace you can keep up is fine.", "Type it yourself. Pasting is switched off, and the score would be meaningless anyway."],
          figure: <TestsFigure focus={["passage", "box", "score"]} />,
        },
        {
          h: "Excel: exactly what they ask",
          body: ["Each task tests something you've done in this course: a SUM, a sort, COUNTIF, currency format, a filter, Save As. Do exactly what each one says: the right cell, the right range, the name they ask for.", "The clock is there to show you, not to fail you. Right beats rushed."],
          figure: <TestsFigure focus={["tasks", "clock"]} />,
          good: [{ text: "=COUNTIF(C2:C11,\"North\")", note: "A formula, so it's right if the list changes." }],
          bad: [{ text: "4", note: "The right number, typed: it fails the test." }],
        },
      ],
      doIt: TESTS_DO,
      check: [
        {
          kind: "choice",
          q: "In a typing test, what matters most?",
          options: [
            { text: "Speed, whatever the mistakes", why: "Fast and wrong fails." },
            { text: "Finishing first", why: "There's no prize for that." },
            { text: "Accuracy, usually 95% or better", correct: true, why: "Speed matters less than getting it right." },
          ],
        },
        {
          kind: "choice",
          q: "The test says total the Amount column with a formula. You type the total you worked out. Is that right?",
          options: [
            { text: "No: they asked for a formula, like =SUM(D2:D11)", correct: true, why: "A typed number won't change if an amount does." },
            { text: "Yes, if the number is right", why: "The task tests the formula." },
            { text: "Yes, it's quicker", why: "Quicker, and a fail." },
          ],
        },
        {
          kind: "order",
          q: "Put the end of an Excel test in order.",
          items: ["Do each task", "Check each one against the list", "Save As, with the name asked", "Tell them it's done"],
          why: "Check before you save, and save with exactly the name they gave.",
        },
      ],
    },
    {
      id: "m13l5",
      title: "Video interviews",
      short: "Interviews",
      minutes: 16,
      learn: [
        {
          h: "Here is the screen before you join",
          body: ["As a guest you type your name (1). Camera on (2), background blurred (3), microphone on (4), then Join now (5), a few minutes early."],
          figure: <InterviewFigure />,
        },
        {
          h: "Accept, then join early",
          body: ["Accept the invitation in Outlook, so it goes in your calendar with a reminder and a Join button.", "Join five minutes early: time to check your camera and sound before the interviewer arrives. Late is the first thing they notice."],
          figure: <InterviewFigure focus={["join"]} />,
        },
        {
          h: "Answer with a real example",
          body: ["A strong answer gives a real example and how it turned out: what happened, what you did, the result. A weak one only says you're good at it.", "Unmute before you answer. If it's noisy, mute while they talk."],
          good: [{ text: "At Coopers, a customer's order arrived with items missing. I listened, refunded them there and then, and booked a delivery for the next morning. She wrote in to thank my manager.", note: "Example, action, result." }],
          bad: [{ text: "I'm a real people person, so I'm always good with customers.", note: "Nothing to show it." }],
        },
        {
          h: "Share one window, leave properly, say thank you",
          body: ["If they ask to see your work, share just that window, never your whole screen: your inbox would be on show. Stop sharing when they've seen it.", "Leave when they say goodbye, not before. Then send a short thank-you email the same day."],
          figure: <InterviewFigure focus={["mic", "camera", "bg"]} />,
        },
      ],
      doIt: INTERVIEW_DO,
      check: [
        {
          kind: "choice",
          q: "When should you join a video interview?",
          options: [
            { text: "Exactly on time", why: "Any hiccup makes you late." },
            { text: "About five minutes early", correct: true, why: "Time to check your camera and sound." },
            { text: "When they email to remind you", why: "Join from your calendar, early." },
          ],
        },
        {
          kind: "choice",
          q: "The interviewer asks to see your delivery log. What do you share?",
          options: [
            { text: "Your whole screen", why: "Your inbox and everything else would be on show." },
            { text: "Just the Excel window with the log", correct: true, why: "Only what they asked to see." },
            { text: "Nothing: describe it instead", why: "They asked to see it. Share the window." },
          ],
        },
        {
          kind: "choice",
          q: "After the interview, you:",
          options: [
            { text: "Wait for them to contact you", why: "A thank-you first is better." },
            { text: "Ring them to ask how you did", why: "Too soon. Email a thank-you." },
            { text: "Send a short thank-you email the same day", correct: true, why: "Polite, and your name in front of them once more." },
          ],
        },
      ],
    },
  ],

  cheatsheet: {
    title: "Getting the job: the quick guide",
    blurb: "Everything from this module on one page: CV lines, the CV itself, applying, tests and interviews.",
    sample: {
      title: "A UK CV, part by part",
      caption: "What goes where. Tap a row under the picture to light that part up.",
      picture: <CvFigure />,
    },
    groups: [
      {
        heading: "Your CV",
        entries: [
          { code: "Doing word + figure", what: "Every line: what you did, and a number.", example: GOOD.stock },
          { code: "Top", what: "Name, town, phone, email. No date of birth, photo, marital status or full address.", example: "Jordan Miles, Leicester" },
          { code: "Order", what: "Experience newest first, each job with its dates.", example: "Placement, then Coopers" },
          { code: "Send", what: "Named with your name, as a PDF.", example: "Jordan Miles CV.pdf" },
        ],
      },
      {
        heading: "Applying",
        entries: [
          { code: "Search, filter", what: "What and Where, then job type and distance.", example: "admin, Leicester, Full-time, 10 miles" },
          { code: "Answer the advert", what: "A short message that answers each thing it asks for.", example: "Customers, Outlook, records, calendar, start date" },
          { code: "Fake adverts", what: "Asks you to pay, moves you to WhatsApp, pays too much: report it.", example: "Never pay to apply" },
        ],
      },
      {
        heading: "Tests and interviews",
        entries: [
          { code: "Typing", what: "95% accuracy or better, typed yourself.", example: "Steady, not rushed" },
          { code: "Excel", what: "Exactly as asked: formulas, the right range, the right file name.", example: "=SUM(D2:D11)" },
          { code: "Video interview", what: "Join early; name, camera, mic, blur; real examples; share one window; leave properly.", example: "Thank-you email the same day" },
        ],
      },
    ],
  },

  takeaway: "Show what you can do, in the words employers look for: CV lines with a doing word and a figure, a tidy UK CV sent as a PDF, a message that answers the advert, tests done exactly, and an interview where you join early, answer with real examples, share only what's asked, and say thank you after.",
  outcomes: [
    "Turn rough notes into office-words lines and name the course's skills the way adverts do",
    "Put a poor CV right in Word, save it with your name and send it as a PDF",
    "Find a job on a jobs site, apply with the right file and a message that answers the advert, and report a fake advert",
    "Pass a typing test at 95% or better and an Excel test done exactly",
    "Join a video interview early and properly, answer with real examples, share one window, leave properly and say thank you",
  ],
  next: { id: "final", title: "The final task: Monday morning at the desk", blurb: "A whole morning's work from Daniel, using everything from the course, with a scorecard at the end." },
};

export default m13;
