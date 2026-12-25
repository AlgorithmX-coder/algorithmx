"use client";

import type { ModuleDefV2 } from "../shell/types";
import { BRAND } from "../shell/tokens";
import { BankCompareFigure, LookalikeFigure, ScamEmailFigure, SenderSpot, SignInFigure, WrongPersonFigure } from "./m11Figures";
import { ShareFigure } from "./m9Figures";
import { BANK_DO, DATA_DO, SCAM_DO, SEND_DO, SIGNIN_DO } from "./m11Steps";

/* Module 11, v2: Staying safe at work. A nervous new starter learns, by
 * doing it on the practice computer, to spot a scam email (the sender's
 * full address, where a link really goes, Report phishing), to refuse a
 * change of bank details until it is checked by phone on the number already
 * held, to choose a strong password and sign in with a number to match on
 * the phone, to send to the right person with the right file, and to keep
 * customers' details for the work they are for.
 *
 * Welcome facts: Cyber security breaches survey 2025, Department for
 * Science, Innovation and Technology and the Home Office, published
 * 10 April 2025 (43% of UK businesses reported a breach or attack in the
 * last 12 months; phishing was the most common, at 85% of those). The
 * first report at work is always the Report button, then your manager or
 * IT. No helpline is named. */

const m11: ModuleDefV2 = {
  id: "m11",
  number: 11,
  part: 4,
  partLabel: "Part 4: The everyday office",
  title: "Staying safe at work",

  welcome: {
    tag: "Spot a scam email, stop a fake change of bank details, sign in safely, send to the right person, and keep customers' details safe.",
    hero: { open: ["outlook"], caption: "A practice copy of Outlook on Windows 11, with scam emails, a fake supplier, a phone that asks you to approve sign-ins and a customer list to look after. Everything in it is pretend, and nothing you type is kept." },
    primer: {
      term: "Phishing",
      what: "An email (or text, or call) pretending to be someone you trust, to get you to click a link, type a password, open a file or send money.",
      key: "Report",
      example: "An email from \"Microsoft 365\" says your password expires today. Point at its button: it goes to a lookalike address, not Microsoft's.",
      returns: "You do not click. You choose Report, then Report phishing: IT hear about it, and it leaves your inbox. That is what this module teaches.",
    },
    outcomes: ["Spot a scam email from its sender's address and where its links go, and report it", "Stop a fake change of bank details by ringing the number you already had", "Choose a strong password and sign in with a number to match on your phone", "Send to the right person, with the right file, without showing customers' addresses", "Keep customers' details for the work they are for, and pass on a request for someone's own information"],
    tools: [
      { name: "Outlook", color: BRAND.outlook, glyph: "mail", blurb: "Where scams arrive, where you report them, and where an email can go to the wrong person.", here: true },
      { name: "Edge", color: BRAND.edge, glyph: "browser", blurb: "The address bar: whose page you are really on. And signing in to work sites." },
      { name: "Teams", color: BRAND.teams, glyph: "chat", blurb: "The desk phone, to check a request on a number you already had." },
      { name: "Excel and File Explorer", color: BRAND.excel, glyph: "sheet", blurb: "The supplier and customer lists you keep safe, and the files you share." },
    ],
    why: "Most of what goes wrong at work with computers is not clever hacking. It is a person who clicks a convincing link, pays a fake invoice, approves a sign-in they did not start, or sends a file to the wrong person. Every one of those has a moment where a few seconds of checking stops it. You do not need to know how scams work inside: you need the habits, and the confidence to stop, check and say something.",
    whyPunch: "Before you click. Before you pay. Before you send.",
    clipping: {
      kicker: "From the research",
      fact: "43% of UK businesses reported a cyber security breach or attack in the last 12 months.",
      detail: "Phishing was by far the most common kind: 85% of the businesses that had a breach or attack had a phishing attempt.",
      source: "Cyber security breaches survey 2025, Department for Science, Innovation and Technology and the Home Office, published 10 April 2025.",
    },
    now: {
      stat: "85%",
      label: "of businesses that had a breach or attack had a phishing attempt.",
      body: "Scams arrive by email more than any other way, and they are aimed at ordinary staff, not IT. The person who stops to check the sender and report it is the company's best defence. You are practising it here.",
      source: "Cyber security breaches survey 2025, Department for Science, Innovation and Technology and the Home Office, published 10 April 2025.",
    },
    jobs: ["Office administrator", "Receptionist", "Accounts assistant", "Customer service adviser", "Team secretary", "HR assistant", "Warehouse administrator"],
  },

  brief: {
    company: "Northfield Supplies",
    address: "Unit 2, Abbey Trade Park, Leicester LE4 5AA",
    you: "You are the new office administrator.",
    manager: { name: "Daniel Okafor", role: "Office Manager" },
    today: "Today you sort a morning's worth of alarming emails, deal with a supplier who says they have changed bank, set up your password for the HR site, send some emails that are easy to get wrong, and look after the customer list.",
    note: "Morning! You'll see some odd emails today; we all do. If anything asks for a password, money, gift cards or new bank details, stop and check before you do anything. Use the Report button, and come to me or Ravi in IT if you are unsure. Nobody minds being asked.",
    where: "Your desk PC, and your phone",
    using: "Outlook, Edge, Teams, Excel and File Explorer on Windows 11",
  },

  glossary: [
    { term: "phishing", definition: "An email, text or call pretending to be someone you trust, to get a password, money or a click.", example: "\"Your password expires today\"." },
    { term: "scam", definition: "A trick to get money or information from you.", example: "A fee to redeliver a parcel." },
    { term: "sender's address", definition: "The full email address an email came from, beside the name. The name can say anything, so read the address too. A free email address from someone at work is a warning sign: check with them using a number you already know.", example: "danielokafor.nfs@freemail.example." },
    { term: "lookalike", definition: "An address or website made to look like a real one, often one character off.", example: "harlow-packaging.example." },
    { term: "address bar", definition: "The box at the top of Edge showing the address of the page you are on: whose page it really is.", example: "hr.northfieldsupplies.example." },
    { term: "Report phishing", definition: "Outlook's way to tell IT about a scam: Report on the ribbon, then Report phishing. It moves the email out of your inbox.", example: "Report, Report phishing." },
    { term: "External", definition: "Outlook's tag on an email from outside your organisation.", example: "A \"Microsoft 365\" email marked External." },
    { term: "invoice fraud", definition: "A fake email or invoice asking a business to pay a real supplier's bill into the scammer's bank account.", example: "\"Our bank details have changed, please pay today.\"" },
    { term: "two-step sign-in", definition: "Signing in with your password and something else, usually a request on your phone. Also called multi-factor authentication (MFA).", example: "Password, then Yes on the phone." },
    { term: "number matching", definition: "A two-digit number shown on the sign-in page that you type on your phone, so the request can only be yours.", example: "47." },
    { term: "Authenticator app", definition: "An app on your phone that asks you to approve sign-ins to your work account.", example: "Are you trying to sign in?" },
    { term: "three random words", definition: "A password made of three words that have nothing to do with each other: long, memorable and hard to guess.", example: "Kettle Cactus Rowing (but not that one)." },
    { term: "lock (Windows + L)", definition: "Locks your computer so nobody can use it while you are away. Your work stays open.", example: "Before you make a coffee." },
    { term: "MailTip", definition: "A line Outlook shows above To while you write, such as a warning that someone is outside your organisation.", example: "Some recipients are outside your organisation." },
    { term: "Bcc", definition: "Blind carbon copy: people in Bcc get the email, but nobody can see their addresses.", example: "Three customers in one email." },
    { term: "Reply all", definition: "Replies to everyone the email went to. Use Reply when only the sender needs your answer.", example: "Your lunch choice to Emma only." },
    { term: "personal data", definition: "Any information about a living person who can be identified: names, addresses, phone numbers, dates of birth, notes.", example: "The Customer list." },
    { term: "data breach", definition: "Personal data lost, sent to the wrong person, or seen by someone who should not see it. Tell your manager straight away.", example: "A statement sent to the wrong customer." },
    { term: "subject access request", definition: "Someone asking a company for a copy of the information it holds about them. The company must answer, and it cannot wait: pass it to your manager the same day.", example: "Joan Hartley's request." },
  ],

  lessons: [
    {
      id: "m11l1",
      title: "Spotting a scam email",
      short: "Scam emails",
      minutes: 14,
      learn: [
        {
          h: "Here is a scam email",
          body: ["This is a scam, as it arrives in Outlook. The name (1) says Microsoft 365, but the address beside it (2) is not Microsoft's, and Outlook has tagged it External (3). It is in a hurry (4).", "Its button (5) says Keep my current password. Rest the pointer on it and the address it really goes to shows at the bottom (6). Report (7) on the ribbon sends it to IT."],
          figure: <ScamEmailFigure />,
        },
        {
          h: "Who really sent it?",
          body: ["Anyone can put any name on an email. Look at the address beside it, or select the name to see the full address: a colleague's ends with your company's own address, never a free email service.", "A boss asking for gift cards, in a hurry, and to keep it quiet, is a scam every time, even when the name is right."],
          figure: <ScamEmailFigure focus={["name", "addr", "ext"]} />,
          good: [{ text: "daniel.okafor@northfieldsupplies.example", note: "Daniel's real address." }],
          bad: [{ text: "danielokafor.nfs@freemail.example", note: "Daniel's name on a free email address." }],
        },
        {
          h: "Where does the link really go?",
          body: ["A link's words can say anything. Point at it without clicking, and the real address shows. Read the part before the first single slash: that is whose site it is.", "If it is not the company it claims to be, do not click."],
          figure: <ScamEmailFigure focus={["button", "where"]} />,
          bad: [{ text: "login.microsoft365-account-check.example", note: "Microsoft's name in it, but not Microsoft's address." }],
        },
        {
          h: "If you do click: the address bar",
          body: ["A scam page can copy a real one's look perfectly: logo, colours, boxes. It cannot use the real address. The address bar at the top of Edge (1) is the truth.", "Close the tab and never type in its boxes. If you already have, change your password straight away and tell IT. Nobody will be cross: the sooner they know, the less harm is done."],
          figure: <LookalikeFigure />,
        },
        {
          h: "Report it, do not reply",
          body: ["Choose Report on the ribbon, then Report phishing. IT hear about it, they can warn everyone else, and it leaves your inbox. Do not reply, forward or delete it instead.", "Real emails can be alarming too: a PC update, a parcel delayed. Alarming is not the same as fake. If the address is right and it asks for nothing it should not, leave it be. Not sure? Ask your manager or IT."],
          figure: <ScamEmailFigure focus={["report"]} />,
          tip: "Outside work, you can forward scam emails to report@phishing.gov.uk and scam texts to 7726.",
        },
      ],
      doIt: SCAM_DO,
      check: [
        {
          kind: "spot",
          q: "An email from \"Daniel Okafor\" asks you to buy gift cards. Which of these tells you who really sent it?",
          picture: (p) => <SenderSpot {...p} />,
          spots: [
            { id: "addr", label: "Address", correct: true, why: "The free email address is a warning sign. Check with Daniel using a number you already know." },
            { id: "name", label: "Name", why: "Anyone can type any name." },
            { id: "subject", label: "Subject", why: "The subject says what they want you to think." },
            { id: "sig", label: "Signed", why: "Anyone can sign with any name." },
          ],
        },
        {
          kind: "choice",
          q: "You point at a link in an email from your bank. The address that shows is not your bank's. What do you do?",
          options: [
            { text: "Click it, but do not type anything", why: "Even opening a scam page can be risky. Report it instead." },
            { text: "Do not click; report it as phishing", correct: true, why: "The link goes somewhere else, so the email is not from your bank." },
            { text: "Reply and ask if it is real", why: "A reply goes to the scammer, who will say yes." },
          ],
        },
        {
          kind: "choice",
          q: "You typed your password into a page, then saw the address bar was wrong. What now?",
          options: [
            { text: "Change your password straight away and tell IT", correct: true, why: "The scammer has it. The sooner it is changed and IT know, the less harm is done." },
            { text: "Close the page and say nothing", why: "The scammer still has your password." },
            { text: "Wait to see if anything happens", why: "By the time something happens, it is too late." },
          ],
        },
      ],
    },
    {
      id: "m11l2",
      title: "A fake invoice or bank details",
      short: "Fake invoices",
      minutes: 12,
      learn: [
        {
          h: "Here is a fake supplier email",
          body: ["On the right, an email that copies a real supplier: the same name (1), but an address one character off (2). It says the bank details have changed and asks for payment today (3), and gives a phone number to check with (4).", "On the left, an email you know is real, from earlier (5). Put the two side by side and read the addresses letter by letter."],
          figure: <BankCompareFigure />,
        },
        {
          h: "Never ring the number they give",
          body: ["If the email is fake, so is the phone number in it, and in its letter. Whoever answers is working with the scammer, and will tell you the new details are right.", "Ring the supplier on the number you already had: on your own supplier list, an old invoice you know is real, or their website typed in yourself."],
          figure: <BankCompareFigure focus={["number", "real"]} />,
          good: [{ text: "01632 960 552, from our Supplier list", note: "The number we already had." }],
          bad: [{ text: "01632 960 917, from the email", note: "The scammer's number." }],
        },
        {
          h: "Change nothing until it is checked",
          body: ["Bank details only ever change after that phone check, and in many companies only after a second person has checked it too. Not because an email, a letter or headed paper says so: they are all easy to fake.", "If the supplier says they have not changed anything, leave the details as they are, report the email, and tell the person who pays the bills."],
          figure: <BankCompareFigure focus={["ask"]} />,
        },
        {
          h: "Tell Accounts what you found",
          body: ["Say three things: what arrived, how you checked it (and which number you rang), and what the supplier told you. Write a new email rather than forwarding the fake, so nobody acts on its details by mistake."],
          good: [{ text: "I rang Tom on the number on our Supplier list. He said Harlow have not changed their bank details.", note: "What, how and what they said." }],
        },
      ],
      doIt: BANK_DO,
      check: [
        {
          kind: "choice",
          q: "An email from a supplier says their bank details have changed and gives a number to ring to confirm. Which number do you ring?",
          options: [
            { text: "The one on our own supplier list", correct: true, why: "A number you already had can be trusted. The email's may be the scammer's." },
            { text: "The one in the email", why: "If the email is fake, the number is the scammer's too." },
            { text: "The one on the attached letter", why: "The letter came with the email, so it may be fake too." },
          ],
        },
        {
          kind: "choice",
          q: "tom.hale@harlowpackaging.example is Harlow's real address. Which of these is a lookalike?",
          options: [
            { text: "tom.hale@harlowpackaging.example", why: "That is exactly the real one." },
            { text: "tom.hale@harlow-packaging.example", correct: true, why: "One hyphen: a different address altogether." },
          ],
        },
        {
          kind: "order",
          q: "Put a change of bank details in a safe order.",
          items: ["Compare the sender's address with a real email", "Find the number on your own supplier list", "Ring the supplier and ask", "Report the email and tell Accounts"],
          why: "Check the address, ring the number you trust, then report and tell the people who pay.",
        },
      ],
    },
    {
      id: "m11l3",
      title: "Passwords and two-step sign-in",
      short: "Signing in",
      minutes: 12,
      learn: [
        {
          h: "Three random words",
          body: ["A strong password is long and easy for you to remember: three random words, like Kettle Cactus Rowing (but not that one). Add a number or a symbol if the site asks for one.", "Never your name, the company's name, the word password, or a season or a year: those are the first things guessed. Never one you have used before, and never the same one for two sites."],
          good: [{ text: "Kettle Cactus Rowing", note: "Long, and nothing to do with you." }],
          bad: [
            { text: "Northfield2026!", note: "The company and a year." },
            { text: "Passw0rd1", note: "The word password, with a zero." },
          ],
        },
        {
          h: "Here is a sign-in with your phone",
          body: ["After your password, many work accounts ask your phone too. The sign-in page shows a number (1). Your phone asks if it is you (2): type that number (3), then Yes (5).", "The number is what proves the request on your phone belongs to the sign-in in front of you."],
          figure: <SignInFigure />,
        },
        {
          h: "A request you did not start",
          body: ["If your phone asks you to approve a sign-in when you are not signing in, someone else has your password and is trying to get in. Choose No, it's not me (4). Never Yes, even to make it stop.", "Then tell IT straight away: what came, that you chose No, and when. They can check your account and change your password."],
          figure: <SignInFigure focus={["ask", "no"]} />,
          bad: [{ text: "Yes, to make it go away", note: "That lets them in." }],
        },
        {
          h: "Lock it when you walk away",
          body: ["An unlocked computer lets anyone passing read your email or send one as you. Press Windows + L every time you stand up: your work stays just as it was.", "IT will never ask you for your password, by email, phone or in person. Never write it on a sticky note, and never put it in an email."],
          tip: "Windows + L locks the computer. Your password gets you back in.",
        },
      ],
      doIt: SIGNIN_DO,
      check: [
        {
          kind: "choice",
          q: "Which is the strongest password?",
          options: [
            { text: "Summer2026!", why: "A season and a year: one of the first patterns tried." },
            { text: "Lantern Pebble Orchard", correct: true, why: "Three random words: long and hard to guess." },
            { text: "Jordan123", why: "Your name and a short number." },
          ],
        },
        {
          kind: "choice",
          q: "You are making a coffee and your phone asks: Are you trying to sign in? What do you do?",
          options: [
            { text: "Yes, it is probably IT", why: "That lets whoever has your password in." },
            { text: "Ignore it", why: "Say No, so it stops, and tell IT so they can act." },
            { text: "No, it's not me, then tell IT", correct: true, why: "You did not start it, so someone else has your password." },
          ],
        },
        {
          kind: "choice",
          q: "What does Windows + L do?",
          options: [
            { text: "Locks the computer, keeping your work open", correct: true, why: "Your password gets you back in." },
            { text: "Logs you out and closes everything", why: "Locking keeps everything open." },
            { text: "Turns the screen off", why: "The screen may stay on; the computer is locked." },
          ],
        },
      ],
    },
    {
      id: "m11l4",
      title: "Sending to the wrong person",
      short: "Wrong person",
      minutes: 14,
      learn: [
        {
          h: "Here is an email about to go wrong",
          body: ["This email is about to go to the wrong Sam with the wrong file. Outlook's warning line (1) says someone is outside the organisation. The To line (2) has the first Sam the suggestions offered (3).", "Bcc (4) would hide customers' addresses from each other. The attachment (5) has nearly the right name. Every one of these is a check before Send (6)."],
          figure: <WrongPersonFigure />,
        },
        {
          h: "Check who, before Send",
          body: ["Suggestions put the person you emailed most recently first, not the one you want. Read the whole entry: the name, and the job or company under it.", "If a warning says someone is outside your organisation and you did not expect that, stop and check."],
          figure: <WrongPersonFigure focus={["tip", "to", "suggest"]} />,
        },
        {
          h: "Check what, before Send",
          body: ["Two files with nearly the same name can hold very different things. Open an attachment and look before you send it, and send only what the person needs."],
          figure: <WrongPersonFigure focus={["file"]} />,
          bad: [{ text: "Warehouse rota December.xlsx", note: "The copy with everyone's pay on it." }],
        },
        {
          h: "Reply, Reply all, and Bcc",
          body: ["Reply goes to the sender only. Reply all goes to everyone the email went to: use it only when they all need your answer.", "Writing to several customers at once? Put them all in Bcc, and yourself in To. Nobody sees anyone else's address."],
          figure: <WrongPersonFigure focus={["bcc"]} />,
        },
        {
          h: "If it goes wrong, say so at once",
          body: ["Mistakes happen to everyone. If something goes to the wrong person, tell your manager straight away: what went, to whom, and when. Do not delete it, and do not try to fix it quietly yourself.", "Your manager decides what happens next. Reporting it at once is what puts it right fastest."],
          good: [{ text: "Yesterday at 16:20 I sent Kent Bakery's statement to Daniel Price at Bright Cafe by mistake.", note: "What, who and when." }],
        },
      ],
      doIt: SEND_DO,
      check: [
        {
          kind: "choice",
          q: "You are emailing five customers about a price change. Where do their addresses go?",
          options: [
            { text: "To", why: "Everyone sees everyone else's address." },
            { text: "Cc", why: "Everyone sees everyone else's address there too." },
            { text: "Bcc", correct: true, why: "Each one sees only their own address." },
          ],
        },
        {
          kind: "choice",
          q: "Emma emails all staff asking each person for their lunch choice. How do you answer?",
          options: [
            { text: "Reply all", why: "That sends your choice to the whole company." },
            { text: "Reply", correct: true, why: "Only Emma needs your choice." },
            { text: "Forward", why: "Forward passes the email on to someone new." },
          ],
        },
        {
          kind: "choice",
          q: "You sent a customer's statement to the wrong customer yesterday. What do you do first?",
          options: [
            { text: "Delete it from Sent Items", why: "That does not take it back, and loses the record." },
            { text: "Say nothing and hope they do not open it", why: "The sooner it is reported, the more can be done." },
            { text: "Tell your manager now: what, to whom and when", correct: true, why: "They decide what happens next, and fast is what counts." },
          ],
        },
      ],
    },
    {
      id: "m11l5",
      title: "Handling customer details",
      short: "Customer data",
      minutes: 14,
      learn: [
        {
          h: "Customers' details are for the job",
          body: ["Names, addresses, phone numbers, dates of birth and notes about people are personal data. A company keeps them for the work it does for those people, and nothing else.", "If someone outside asks for a customer's details, however friendly, the answer is a polite no, and your manager hears about it. Anyone can say they are an old friend."],
          bad: [{ text: "Here is Rita's home address", note: "To someone you cannot check." }],
        },
        {
          h: "Only what is needed",
          body: ["Give each person only what they need for their job. A delivery driver needs names, addresses and delivery times, not phone numbers, birthdays or notes.", "Save a copy first (File, Save As), take out what is not needed, and give it a clear name that says what it is."],
          good: [{ text: "Delivery list December 2026", note: "Says what it is." }],
          bad: [{ text: "Customer list (2)", note: "Nobody can tell what is in it." }],
        },
        {
          h: "Share with named people",
          body: ["Share a file with the people who need it, by name (1), with the least they need: Can view, if they only need to read it (2).", "Never a link that works for anyone: it can be forwarded anywhere, and the details go with it. If there is one, delete it in Manage access (7)."],
          figure: <ShareFigure focus={["people", "role", "wide"]} />,
        },
        {
          h: "Tidy away stray copies",
          body: ["Every extra copy of customers' details is one more that can be lost, sent or seen. Delete the ones nobody needs, from Downloads and the desktop, and empty the Recycle Bin: until then, they are still there."],
          tip: "Downloads fills up with copies without you noticing. Look through it now and then.",
        },
        {
          h: "Someone asks for their own information",
          body: ["Anyone can ask a company for a copy of the information it holds about them. It is called a subject access request.", "The company must answer, and it cannot wait. Do not answer it yourself, and do not ignore it: pass it to your manager the same day."],
          good: [{ text: "Forward it to your manager today", note: "Your part, done." }],
        },
      ],
      doIt: DATA_DO,
      check: [
        {
          kind: "choice",
          q: "Someone emails saying they are a customer's sister and asks for the customer's phone number. What do you do?",
          options: [
            { text: "Say you cannot give out customers' details, and tell your manager", correct: true, why: "You cannot check who they are, and the details are only for our work." },
            { text: "Send it: family is fine", why: "Anyone can say they are family." },
            { text: "Ignore the email", why: "A polite no, and your manager should know someone asked." },
          ],
        },
        {
          kind: "choice",
          q: "A driver needs a list for his rounds. What do you give him?",
          options: [
            { text: "The full customer list", why: "Phone numbers, birthdays and notes are not his to see." },
            { text: "A copy with names, addresses and delivery times only", correct: true, why: "Only what he needs for the job." },
            { text: "A link that works for anyone", why: "It can be forwarded anywhere." },
          ],
        },
        {
          kind: "choice",
          q: "A customer asks for a copy of all the information we hold about them. What do you do?",
          options: [
            { text: "Answer it yourself", why: "It goes to your manager, who makes sure it is answered properly." },
            { text: "Leave it until it is quieter", why: "It cannot wait, so it goes on today." },
            { text: "Pass it to your manager the same day", correct: true, why: "The company must answer, and it cannot wait." },
          ],
        },
      ],
    },
  ],

  cheatsheet: {
    title: "Staying safe at work: the quick guide",
    blurb: "Before you click, before you pay, before you send: everything from this module on one page. Open it whenever something feels off, then close it and carry on.",
    sample: {
      title: "A scam email, part by part",
      caption: "What gives a scam away. Tap a row under the picture to light that part up.",
      picture: <ScamEmailFigure />,
    },
    groups: [
      {
        heading: "Before you click",
        entries: [
          { code: "Select the name", what: "Shows the full address. A colleague's ends with your company's own address.", example: "Not a free email service." },
          { code: "Point, do not click", what: "Rest the pointer on a link: the real address shows.", example: "Not microsoft365-account-check." },
          { code: "Address bar", what: "Whose page you are really on, whatever it looks like.", example: "Close the tab, type nothing." },
          { code: "Report, Report phishing", what: "Tells IT and clears your inbox. Never reply, forward or just delete.", example: "Then your manager or IT if unsure." },
          { code: "Hurry, secrecy, gift cards", what: "Pressure to act now and keep quiet is the sign of a scam.", example: "\"Keep this between us.\"" },
        ],
      },
      {
        heading: "Before you pay",
        entries: [
          { code: "New bank details", what: "Never change them on an email's word.", example: "Even on headed paper." },
          { code: "Ring the number you had", what: "From your own supplier list, never the email or its letter.", example: "01632 960 552." },
          { code: "Tell Accounts", what: "What came, how you checked, what the supplier said.", example: "A new email, not a forward." },
        ],
      },
      {
        heading: "Signing in",
        entries: [
          { code: "Three random words", what: "Long and memorable. Not your name, the company, password, a season or a year.", example: "Your own three." },
          { code: "Type the number, then Yes", what: "Only for a sign-in you are doing now, with the number on your screen.", example: "47." },
          { code: "No, it's not me", what: "For any request you did not start. Then tell IT what and when.", example: "Never Yes to make it stop." },
          { code: "Windows + L", what: "Lock the computer every time you stand up.", example: "Before a coffee." },
        ],
      },
      {
        heading: "Before you send",
        entries: [
          { code: "Who", what: "Read the whole suggestion: name, job, company. Heed the outside-your-organisation line.", example: "Sam Evans, not Sam Ellis." },
          { code: "What", what: "Open the attachment and check it. Only what they need.", example: "The rota without pay." },
          { code: "Reply, not Reply all", what: "Unless everyone needs your answer.", example: "Your lunch choice." },
          { code: "Bcc", what: "Several customers in one email: all in Bcc, you in To.", example: "Christmas delivery days." },
          { code: "Gone wrong?", what: "Tell your manager at once: what, to whom, when. Do not delete it.", example: "Yesterday at 16:20." },
        ],
      },
      {
        heading: "Customers' details",
        entries: [
          { code: "Asked for details", what: "A polite no to anyone outside, and tell your manager.", example: "\"An old friend.\"" },
          { code: "Save As, then trim", what: "A copy with only what is needed, named clearly.", example: "Delivery list December 2026." },
          { code: "Share by name", what: "Named people, Can view. Never a link for anyone.", example: "Tom Reid." },
          { code: "Empty the bin", what: "Delete stray copies, then empty the Recycle Bin.", example: "Downloads." },
          { code: "Their own information", what: "The company must answer, and it cannot wait: to your manager the same day.", example: "Forward it today." },
        ],
      },
    ],
  },

  takeaway: "Check the sender's address and where a link goes before you click, ring the number you already had before anyone pays, approve only the sign-ins you start, check who and what before you send, and keep customers' details for the work they are for. When something goes wrong, say so straight away.",
  outcomes: ["Report three scam emails and leave two real ones alone, without typing anything into a lookalike page", "Stop a fake change of bank details with a phone call to the number on the Supplier list, and tell Accounts", "Change a password to three random words, sign in with a number to match, refuse a request you did not start, and tell IT", "Send to the right person with the right file, use Reply and Bcc, and own up at once when an email goes wrong", "Refuse an outsider, share only what a driver needs with him by name, tidy stray copies, and pass on a subject access request"],
  next: { id: "m12", title: "AI as your assistant", blurb: "Use an AI assistant for everyday office work, and check what it gives you." },
};

export default m11;
