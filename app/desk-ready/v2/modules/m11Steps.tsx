"use client";

/* Module 11 Do-it steps: staying safe at work, on the ONE remembered
 * practice computer (desk2:pc). Pure data plus the pure checks from
 * m11Checks.ts.
 *
 * Lesson 1 sorts an inbox of three scams and two real but alarming emails:
 * point at a link, read a lookalike page's address bar (the page keeps
 * nothing), open a sender's full address, and report the scams. Lesson 2
 * catches a fake change of bank details: compare the address with the
 * real one, ring the number on the Supplier list, change nothing, report it
 * and tell Accounts. Lesson 3 changes a password to three random words,
 * signs in with a phone and a matching number, refuses a request it did
 * not start, tells IT and locks the screen. Lesson 4 picks the right Sam
 * and the right file, uses Reply not Reply all, Bcc for customers, and owns
 * up to an email that went wrong. Lesson 5 keeps customers' details safe.
 * Each lesson's first step lays out its own work, so it can be played on
 * its own. */

import type { DoIt, PaperDoc as DeskPaper, SimStep } from "../shell/types";
import type { Needs } from "../win11/ensure";
import { HR_HOME } from "../win11/edge/edgeController";
import { HR_SIGNIN } from "../win11/edge/secure/secureData";
import * as C from "./m11Checks";
import * as D from "./m11Data";

const DAY = 86_400_000;
const NOW = D.NOW;

/* ── 1. Spotting a scam email ──────────────────────────────────────── */

const L1_NEEDS: Needs = { messages: [D.REAL_HOPWELL, D.REAL_IT, D.SCAM_PARCEL, D.SCAM_PW, D.SCAM_GIFT] };

export const SCAM_DO: DoIt = {
  format: "Five alarming emails",
  intro: "Five emails have come in this morning, and every one of them wants you to act. Three are scams and two are real. Find out which is which the way you would at work, without clicking anything you should not, and report the scams.",
  steps: [
    {
      kind: "sim",
      id: "m11-scam-hover",
      say: `In Outlook, open "${D.SCAM_PW.subject}". Do not click its button. Rest the pointer on "Keep my current password" and read the address that shows: that is where it really goes.`,
      hints: ["A link's words can say anything. The address it goes to is the truth, and pointing at it (without clicking) shows you.", `Click "${D.SCAM_PW.subject}" in the list. In the email, move the pointer over the blue button and keep it still for a moment.`],
      didIt: `I opened "${D.SCAM_PW.subject}" and pointed at the button without clicking. It goes to ${D.FAKE_HOST}.`,
      done: `${D.FAKE_HOST}: not Microsoft, and not Northfield.`,
      seed: { open: ["outlook"], maximise: true, closeExcel: true, closeEdge: true, closeWord: true, needs: L1_NEEDS },
      showMe: `outlook.msg.${D.SCAM_PW.id}`,
      perform: [
        { action: "openMail", arg: D.SCAM_PW.id },
        { action: "hoverLink", arg: { id: D.SCAM_PW.id, linkId: "keep" } },
      ],
      commit: "auto",
      check: C.hoverStep(),
    },
    {
      kind: "sim",
      id: "m11-scam-bar",
      say: "Now see a scam page safely: this practice computer keeps nothing. Click Keep my current password. Edge opens a sign-in page that looks right. Read the address bar at the top, then close the tab (the x on it) without typing anything.",
      hints: ["A fake page can copy a real one's look exactly. It cannot use the real address: the address bar shows whose page it really is.", "Click the blue button in the email. In Edge, look at the address at the top: it is not Microsoft's. Press the x on the tab."],
      didIt: `I clicked the button, read ${D.FAKE_HOST} in the address bar, and closed the tab without typing anything.`,
      done: "The page looked right; the address did not. Nothing typed, nothing lost.",
      showMe: `outlook.link.keep`,
      perform: [
        { action: "clickLink", arg: { id: D.SCAM_PW.id, linkId: "keep" } },
        { action: "edgeCloseTab", arg: { match: D.FAKE_HOST } },
      ],
      commit: "auto",
      check: C.addressBarStep(),
    },
    {
      kind: "sim",
      id: "m11-scam-gift",
      say: `Next, "${D.SCAM_GIFT.subject}", from Daniel Okafor, your manager. Or is it? Open it and select the name Daniel Okafor at the top to see the full address. Then report it: Report on the ribbon, then Report phishing.`,
      hints: ["The name on an email can be anything, so read the address beside it. Daniel's work address ends @northfieldsupplies.example, and a free email address is a warning sign.", "Open the email, click Daniel Okafor at the top and read the address on the card. Close the card, then choose Report on the ribbon and Report phishing."],
      didIt: `I opened "${D.SCAM_GIFT.subject}", selected Daniel Okafor and saw ${D.ADDR.fakeDaniel}, then chose Report, Report phishing.`,
      done: "A free email address, gift cards, hurry and secrecy: a scam every time.",
      showMe: `outlook.msg.${D.SCAM_GIFT.id}`,
      perform: [
        { action: "openMail", arg: D.SCAM_GIFT.id },
        { action: "openPerson", arg: { id: D.SCAM_GIFT.id, address: D.ADDR.fakeDaniel, field: "from" } },
        { action: "reportMail", arg: { id: D.SCAM_GIFT.id, as: "phishing" } },
      ],
      commit: "auto",
      check: C.giftStep(),
    },
    {
      kind: "sim",
      id: "m11-scam-rest",
      say: `Four of this morning's emails are left: "${D.SCAM_PW.subject}", "${D.REAL_IT.subject}", "${D.SCAM_PARCEL.subject}" and "${D.REAL_HOPWELL.subject}". Two are scams and two are real. Check who sent each one and where any link goes, then report the two scams as phishing and leave the real ones alone.`,
      hints: ["Real emails can sound urgent too. What gives a scam away is a sender's address that is not who it claims, a link to somewhere else, or a request for money, a password or secrecy.", `The scams are "${D.SCAM_PW.subject}" (it goes to ${D.FAKE_HOST}) and "${D.SCAM_PARCEL.subject}" (couriers never ask for a fee by email). Ravi's email and Hopwell's are real.`],
      didIt: `I reported "${D.SCAM_PW.subject}" and "${D.SCAM_PARCEL.subject}" as phishing, and left Ravi's and Hopwell's emails alone.`,
      done: "Three scams reported, two real emails left alone. Alarming is not the same as fake.",
      showMe: "outlook.rb.report",
      perform: [
        { action: "reportMail", arg: { id: D.SCAM_PW.id, as: "phishing" } },
        { action: "reportMail", arg: { id: D.SCAM_PARCEL.id, as: "phishing" } },
      ],
      commit: "auto",
      check: C.restStep(),
    },
  ],
};

/* ── 2. A fake change of bank details ──────────────────────────────── */

const L2_NEEDS: Needs = {
  folders: [D.ACCOUNTS],
  files: [{ path: D.SUPPLIERS, content: D.SUP_BOOK, modified: NOW - 20 * DAY, fresh: true, meta: { by: "Priya Shah" } }],
  messages: [D.REAL_TOM, D.FAKE_HARLOW],
  contacts: D.CONTACTS,
  teams: { lines: [D.LINE_HARLOW, D.LINE_FAKE] },
};

export const BANK_DO: DoIt = {
  format: "New bank details, pay today",
  intro: "An email from Harlow Packaging says they have changed bank, and asks you to pay their invoice into the new account today. It might be real. Check it the safe way before anyone pays a penny.",
  steps: [
    {
      kind: "sim",
      id: "m11-bank-compare",
      say: `Open "${D.FAKE_HARLOW.subject}" and select the name Tom Hale at the top to see its full address. Then open Tom's earlier email, "${D.REAL_TOM.subject}", and compare the two.`,
      hints: ["A lookalike address is often one character off: a hyphen, a missing letter, a different ending. Put the two side by side and read them letter by letter.", "Click Tom Hale at the top of the bank details email and read the address. Then open his earlier email about HP-2291 and do the same."],
      didIt: `I opened the bank details email (${D.ADDR.fakeTom}) and Tom's earlier email (${D.ADDR.tom}).`,
      done: "One hyphen apart: harlow-packaging is not Harlow.",
      seed: { open: ["teams", "outlook"], maximise: true, closeExcel: true, closeEdge: true, closeWord: true, needs: L2_NEEDS },
      showMe: `outlook.msg.${D.FAKE_HARLOW.id}`,
      perform: [
        { action: "openMail", arg: D.FAKE_HARLOW.id },
        { action: "openPerson", arg: { id: D.FAKE_HARLOW.id, address: D.ADDR.fakeTom, field: "from" } },
        { action: "openMail", arg: D.REAL_TOM.id },
      ],
      commit: "auto",
      check: C.compareStep(),
    },
    {
      kind: "sim",
      id: "m11-bank-call",
      say: "Never use the number in the email. In File Explorer, open Accounts > Supplier list (in the team's files) and find Harlow's number. Ring it from Teams: Calls on the left, type the number, Call. Read the call transcript and wait for Tom to finish.",
      hints: ["If the email is fake, so is its phone number, and the person who answers will say the new details are right. The number you already had is the only safe one.", `File Explorer: Northfield Supplies > Operations Team - Documents > Accounts > Supplier list. Harlow's number is ${D.HARLOW_NUMBER}. In Teams choose Calls, type it in the box and choose Call.`],
      didIt: `I opened the Supplier list, found Harlow's number (${D.HARLOW_NUMBER}) and rang it from Teams. Tom said nothing has changed.`,
      done: "Tom has not changed anything. The email is a fake.",
      showMe: "taskbar.explorer",
      perform: [
        { action: "openFile", arg: D.SUPPLIERS },
        { action: "placeCall", arg: D.HARLOW_NUMBER },
      ],
      commit: "auto",
      check: C.callStep(),
    },
    {
      kind: "sim",
      id: "m11-bank-report",
      say: "Leave the bank details on the Supplier list exactly as they are. Then report the email: open it in Outlook, choose Report on the ribbon, then Report phishing.",
      hints: ["Bank details only ever change after a phone check on the number you already had. Tom said nothing changed, so nothing changes.", `In Outlook open "${D.FAKE_HARLOW.subject}", then Report, Report phishing.`],
      didIt: "I left the Supplier list alone and reported the email as phishing.",
      done: "Reported, and Harlow's real bank details are still the ones on the list.",
      showMe: "taskbar.outlook",
      perform: [
        { action: "focus", arg: "outlook" },
        { action: "reportMail", arg: { id: D.FAKE_HARLOW.id, as: "phishing" } },
      ],
      commit: "auto",
      check: C.reportFakeStep(),
    },
    {
      kind: "sim",
      id: "m11-bank-priya",
      say: "Tell Priya in Accounts, who pays Harlow. Press New mail and write to Priya Shah: say what arrived, how you checked it (which number you rang), and what Tom told you.",
      hints: ["Priya needs three things: what came in, how you know it is a fake, and that nothing was changed or paid. Write it new, rather than forwarding the fake.", "To: Priya Shah. Say: an email pretending to be from Tom asked us to pay HP-2291 into new bank details today. I rang Tom on the number on our Supplier list and he said they have not changed their bank details."],
      didIt: "I emailed Priya: the fake email, the call to Tom on the Supplier list number, and that Harlow have not changed their bank details.",
      done: "Priya knows it is a fake, how you know, and that nothing was changed.",
      showMe: "outlook.newMail",
      perform: [
        { action: "newMail" },
        { action: "addRecipient", arg: { text: "pri", field: "to", address: D.ADDR.priya } },
        { action: "typeSubject", arg: "Fake Harlow email: bank details have not changed" },
        { action: "typeBody", arg: C.PRIYA_FAKE.body!.example.replace(/^Hi Priya, /, "Hi Priya,\n\n").replace(/ Thanks, Jordan$/, "\n\nThanks,\nJordan") },
        { action: "sendMail" },
      ],
      commit: "auto",
      check: C.priyaStep(),
      holdSend: C.priyaHold(),
    },
  ],
};

/* ── 3. Passwords and the phone ────────────────────────────────────── */

const L3_WEB = { account: D.START_ACCOUNT, freshAccount: true, mfa: [], freshMfa: true, phone: true };
const L3_NEEDS: Needs = { contacts: D.CONTACTS, web: L3_WEB };

const IT_SLIP: DeskPaper = {
  label: "IT's slip",
  title: "From IT: your first sign-in",
  body: (
    <div style={{ display: "grid", gap: 6, fontSize: "0.92em" }}>
      <b>Northfield HR (hr.northfieldsupplies.example)</b>
      <div>
        Your temporary password: <b style={{ fontFamily: "Consolas, monospace" }}>{D.TEMP_PASSWORD}</b>
      </div>
      <div>The site will ask you to choose your own password the first time you sign in.</div>
      <div style={{ borderTop: "1px solid #c9c4b8", paddingTop: 6 }}>Then throw this slip away. IT will never ask you for your password.</div>
    </div>
  ),
};

export const SIGNIN_DO: DoIt = {
  format: "A new password and a phone",
  intro: "IT have set up your account on Northfield's HR site. Choose a strong password, sign in with your phone the safe way, and see what to do when your phone asks about a sign-in you never started.",
  steps: [
    {
      kind: "sim",
      id: "m11-pw-change",
      say: "Sign in to Northfield HR with the temporary password on IT's slip. The site will make you choose a new one: make it three unrelated words of your own, each one different.",
      hints: ["Three random words are long, easy for you to remember and very hard to guess. Not your name, not Northfield, not the word password, not a season or a year, and nothing you have used before.", `Type ${D.TEMP_PASSWORD} and choose Sign in. On the next page type ${D.TEMP_PASSWORD} as your current password, then three unrelated words with spaces (like ${D.DEMO_PASSWORD}, but your own) in both new boxes, and choose Change password.`],
      didIt: `I signed in with ${D.TEMP_PASSWORD} and changed it to ${D.DEMO_PASSWORD}: three random words.`,
      done: "Three random words: long, memorable, and very hard to guess.",
      seed: { open: ["outlook", `edge:${HR_SIGNIN}`], maximise: true, closeExcel: true, closeEdge: true, closeWord: true, needs: L3_NEEDS },
      showMe: "hr.signin.password",
      paper: [IT_SLIP],
      perform: [
        { action: "hrSignIn", arg: { password: D.TEMP_PASSWORD } },
        { action: "hrChangePassword", arg: { current: D.TEMP_PASSWORD, next: D.DEMO_PASSWORD } },
      ],
      commit: "auto",
      check: C.newPasswordStep(),
    },
    {
      kind: "sim",
      id: "m11-pw-approve",
      say: "Now sign in with your new password. Your phone, at the bottom right, asks if it is you: type the number the sign-in page shows, then choose Yes.",
      hints: ["The number on your screen is what proves the request on your phone is yours. A request with no number on your own screen is someone else's.", "Choose Sign in, type your new password, Sign in. The page shows a two-digit number: type it on the phone, then Yes."],
      didIt: `I signed in with ${D.DEMO_PASSWORD}, typed the number from the sign-in page on my phone and chose Yes.`,
      done: "Signed in. The number matched, which proves the request on your phone was yours.",
      showMe: "hr.signin.password",
      perform: [
        { action: "hrUsePassword", arg: { password: D.DEMO_PASSWORD } },
        { action: "hrSignIn", arg: { password: D.DEMO_PASSWORD } },
        { action: "phoneAnswer", arg: { answer: "yes", number: "auto" } },
      ],
      commit: "auto",
      check: C.approveStep(),
    },
    {
      kind: "sim",
      id: "m11-pw-unexpected",
      say: "Later, you are working on something else and not signing in to anything. Watch your phone. When a sign-in request comes, you did not start it: choose No, it's not me.",
      hints: ["A request you did not start means someone has your password and is trying to get in. Your No stops them at the door.", "When the phone at the bottom right asks Are you trying to sign in?, choose No, it's not me. Do not type a number."],
      didIt: "A sign-in request came that I had not started, and I chose No, it's not me.",
      done: "Nobody got in. A request you did not start means someone has your password: next, tell IT.",
      seed: { open: ["outlook", `edge:${HR_HOME}`], maximise: true, closeEdge: true, closeExcel: true, closeWord: true, needs: { contacts: D.CONTACTS, web: { mfa: [D.UNEXPECTED], freshMfa: true, phone: true } } },
      showMe: "phone",
      perform: [{ action: "waitPrompt" }, { action: "phoneAnswer", arg: { answer: "no" } }],
      commit: "auto",
      check: C.unexpectedStep(),
    },
    {
      kind: "sim",
      id: "m11-pw-tell",
      say: "A request you did not start means someone else has your password. Tell IT now: in Outlook, email Ravi Desai. Say a sign-in request came to your phone that you did not make, that you chose No, and what time it came.",
      hints: ["IT can only protect your account if they know. The time lets them find the sign-in attempt. Never put your password in the email.", "New mail, To: Ravi Desai. Say: at (the time on the clock) my phone asked me to approve a sign-in I did not make. I chose No, it's not me."],
      didIt: "I emailed Ravi in IT: a sign-in request I did not make, just now, and I chose No.",
      done: "IT know, and can check your account and change your password.",
      showMe: "taskbar.outlook",
      perform: [
        { action: "focus", arg: "outlook" },
        { action: "newMail" },
        { action: "addRecipient", arg: { text: "rav", field: "to", address: D.ADDR.ravi } },
        { action: "typeSubject", arg: "Sign-in request I did not make" },
        { action: "typeBody", arg: "Hi Ravi,\n\nJust now my phone asked me to approve a sign-in to my Northfield account, but I was not signing in to anything. I chose No, it's not me. Could you check my account, please?\n\nThanks,\nJordan" },
        { action: "sendMail" },
      ],
      commit: "auto",
      check: C.itStep(),
      holdSend: C.itHold(),
    },
    {
      kind: "sim",
      id: "m11-pw-lock",
      say: "You are off to make a coffee. Lock your computer before you walk away: click Windows + L below the practice desktop.",
      hints: ["An unlocked computer lets anyone passing read your email or send one as you. Locking takes a second, and your work stays as it was.", "Click the Windows + L key in the row below the practice desktop. Pressing the real keys here would lock your own computer instead. At work, you hold the Windows key and press L."],
      didIt: "I clicked Windows + L below the practice desktop to lock the computer.",
      done: "Locked. Windows + L, every time you stand up.",
      showMe: "keys.lock",
      keyNote: "Windows + L",
      perform: [{ action: "lock" }],
      commit: "auto",
      check: C.lockStep(),
    },
  ],
};

/* ── 4. Sending to the right person ────────────────────────────────── */

const L4_NEEDS: Needs = {
  folders: [D.ROTAS],
  files: [
    { path: D.ROTA_PAY, content: D.ROTA_PAY_BOOK, modified: NOW - 3 * DAY, fresh: true },
    { path: D.ROTA_SAFE, content: D.ROTA_SAFE_BOOK, modified: NOW - 3 * DAY + 600_000, fresh: true },
  ],
  messages: [D.MAIL_OOPS, D.MAIL_LUNCH, D.MAIL_NOTICE_ASK, D.MAIL_ROTA],
  contacts: D.CONTACTS,
};
/* Steps 3 to 5 (lunch, Bcc, the email that went wrong) need only these: step 3 brings them, so putting one of those steps back starts again at step 3, not at the rotas in step 1. */
const L4_MAIL_NEEDS: Needs = { messages: [D.MAIL_OOPS, D.MAIL_LUNCH, D.MAIL_NOTICE_ASK], contacts: D.CONTACTS };

export const SEND_DO: DoIt = {
  format: "Four emails, four traps",
  intro: "Most data leaks at work are not hackers: they are emails sent to the wrong person, with the wrong file, or with everyone's addresses showing. Send four emails safely, then own up to one that went wrong yesterday.",
  steps: [
    {
      kind: "sim",
      id: "m11-send-open",
      say: "Daniel wants Sam Evans in the warehouse to have the December rota. In File Explorer, go to Documents > Rotas and open both copies. Which one has pay on it?",
      hints: ["Two files with nearly the same name can hold very different things. Open an attachment and look before you send it.", "Open File Explorer, then Documents, Rotas. Double-click Warehouse rota December, then Warehouse rota December (2)."],
      didIt: "I opened both rotas. Warehouse rota December has pay and National Insurance numbers; the (2) copy has shifts only.",
      done: "The (2) copy is the one for Sam: shifts only.",
      seed: { open: ["outlook"], maximise: true, closeExcel: true, closeEdge: true, closeWord: true, needs: L4_NEEDS },
      showMe: "taskbar.explorer",
      perform: [
        { action: "openFile", arg: D.ROTA_PAY },
        { action: "openFile", arg: D.ROTA_SAFE },
      ],
      commit: "auto",
      check: C.rotasStep(),
    },
    {
      kind: "sim",
      id: "m11-send-rota",
      say: "In Outlook, press New mail and start typing Sam in To: two Sams come up. Pick Sam Evans, Warehouse Operative (a line saying someone is outside your organisation means the wrong one). Attach Warehouse rota December (2), add a subject and send.",
      hints: ["Suggestions put the person you emailed most recently first, not the one you want. Read the whole entry before you pick, and watch for the line that says someone is outside your organisation.", "To: type Sam and choose Sam Evans (Warehouse Operative). Attach, Browse this computer, Documents, Rotas, Warehouse rota December (2). Subject: December rota. Send."],
      didIt: "I sent Sam Evans the December rota, Warehouse rota December (2), the copy without pay.",
      done: "The right Sam, and the copy without pay. Two checks before every Send: who, and what is attached.",
      showMe: "outlook.newMail",
      perform: [
        { action: "focus", arg: "outlook" },
        { action: "newMail" },
        { action: "addRecipient", arg: { text: "Sam Ev", field: "to", address: D.ADDR.samEvans } },
        { action: "typeSubject", arg: "December rota" },
        { action: "typeBody", arg: "Hi Sam,\n\nWelcome to the warehouse. Here is the December rota.\n\nJordan" },
        { action: "attachFile", arg: D.ROTA_SAFE },
        { action: "sendMail" },
      ],
      commit: "auto",
      check: C.rotaSendStep(),
    },
    {
      kind: "sim",
      id: "m11-send-lunch",
      say: `Emma has asked everyone for their Christmas lunch choice. Answer her, and only her: open "${D.MAIL_LUNCH.subject}", press Reply (not Reply all) and say which main you would like.`,
      hints: ["Reply all sends your answer to everyone the email went to: here, the whole company. Only Emma needs your choice.", "Open Emma's email and press Reply. Type, for example: Nut roast for me, please. Send."],
      didIt: "I replied to Emma only: Nut roast for me, please.",
      done: "Just Emma. Reply all is for when everyone needs your answer.",
      seed: { open: ["outlook"], maximise: true, closeExcel: true, closeEdge: true, closeWord: true, needs: L4_MAIL_NEEDS },
      showMe: `outlook.msg.${D.MAIL_LUNCH.id}`,
      perform: [
        { action: "openMail", arg: D.MAIL_LUNCH.id },
        { action: "reply" },
        { action: "typeBody", arg: "Hi Emma,\n\nNut roast for me, please.\n\nThanks,\nJordan" },
        { action: "sendMail" },
      ],
      commit: "auto",
      check: C.lunchStep(),
    },
    {
      kind: "sim",
      id: "m11-send-bcc",
      say: "Daniel wants our three delivery customers told the Christmas delivery days in one email, without them seeing each other's addresses. Press New mail, put your own address in To, show Bcc, and add Imran Ahmed, Daniel Price and Rita Fenwick there. Give the dates from Daniel's email.",
      hints: ["Everyone on To and Cc can see everyone else. Bcc is blind: each customer sees only their own address. Customers' addresses are theirs to share, not ours.", `New mail. To: ${D.ADDR.me}. Choose Bcc and add Imran Ahmed, Daniel Price and Rita Fenwick. Subject: Christmas delivery days. Say: last delivery before Christmas Wednesday 23 December, first after Monday 4 January.`],
      didIt: "I sent one email to myself, with Imran, Daniel Price and Rita in Bcc: last delivery Wednesday 23 December, first back Monday 4 January.",
      done: "One email, and no customer can see another's address.",
      showMe: "outlook.newMail",
      perform: [
        { action: "newMail" },
        { action: "addRecipient", arg: { text: D.ADDR.me, field: "to", via: "typed", address: D.ADDR.me } },
        { action: "showBcc" },
        { action: "addRecipient", arg: { text: "Imr", field: "bcc", address: D.ADDR.imran } },
        { action: "addRecipient", arg: { text: "Daniel P", field: "bcc", address: D.ADDR.danielPrice } },
        { action: "addRecipient", arg: { text: "Rit", field: "bcc", address: D.ADDR.rita } },
        { action: "typeSubject", arg: "Christmas delivery days" },
        { action: "typeBody", arg: "Hello,\n\nOur last delivery before Christmas is on Wednesday 23 December, and our first after Christmas is on Monday 4 January.\n\nThank you for your custom this year.\n\nJordan\nNorthfield Supplies" },
        { action: "sendMail" },
      ],
      commit: "auto",
      check: C.bccStep(),
    },
    {
      kind: "sim",
      id: "m11-send-oops",
      say: "One more. Yesterday at 16:20 you sent Kent Bakery's November statement to Daniel Price at Bright Cafe, the wrong customer. Tell your manager, Daniel Okafor, now: in Sent Items open that email, press Forward and send it to him, saying what went, to whom and when. Do not delete it.",
      hints: ["Owning up at once is what puts it right: your manager decides what happens next. Deleting your copy does not take it back from Daniel Price, and loses the record.", "Choose Sent Items on the left, open Your account statement for November, press Forward. To: Daniel Okafor. Say: yesterday at 16:20 I sent Kent Bakery's statement to Daniel Price at Bright Cafe by mistake."],
      didIt: "I forwarded the email to Daniel Okafor: yesterday at 16:20, Kent Bakery's statement went to Daniel Price at Bright Cafe.",
      done: "Told straight away, with what, who and when. Owning up at once is what puts it right fastest.",
      showMe: "outlook.folders",
      perform: [
        { action: "selectFolder", arg: "Sent Items" },
        { action: "openMail", arg: D.MAIL_OOPS.id },
        { action: "forward" },
        { action: "addRecipient", arg: { text: "Daniel O", field: "to", address: D.ADDR.daniel } },
        { action: "typeBody", arg: "Hi Daniel,\n\nI need to tell you about a mistake. Yesterday at 16:20 I sent Kent Bakery's November statement (below) to Daniel Price at Bright Cafe instead of Imran at Kent Bakery. It has Kent Bakery's balance and address on it. I'm sorry. What should I do next?\n\nJordan" },
        { action: "sendMail" },
      ],
      commit: "auto",
      check: C.oopsStep(),
    },
  ],
};

/* ── 5. Customer details ───────────────────────────────────────────── */

const L5_NEEDS: Needs = {
  folders: [D.CUSTOMERS_DIR, "Downloads"],
  clear: [D.DELIVERY_LIST],
  files: [
    { path: D.CUSTOMER_LIST, content: D.CUST_BOOK, modified: NOW - 6 * DAY, fresh: true, meta: { by: "Daniel Okafor" } },
    { path: D.DOWNLOADS_EXPORT, content: D.CUST_BOOK, modified: NOW - 9 * DAY, fresh: true },
  ],
  messages: [D.MAIL_DELIVERY_ASK, D.MAIL_MARK, D.MAIL_SAR],
  contacts: D.CONTACTS,
};

export const DATA_DO: DoIt = {
  format: "Customers' details, kept safe",
  intro: "Northfield keeps names, addresses, phone numbers and more for its customers. Keep them for the work they are for: refuse a stranger, give a driver only what he needs, share with named people, tidy away stray copies, and pass on a request for someone's own information.",
  steps: [
    {
      kind: "sim",
      id: "m11-data-ask",
      say: `Mark Benson says he is an old friend of Rita at Oak Street Deli, and asks for her address and phone number. Reply to Mark: say you cannot give out a customer's details. Then forward his email to Daniel, so he knows someone is asking.`,
      hints: ["Anyone can say they are a friend. Customers' details are only for the work we do for them, so the answer is a polite no, and your manager hears about it.", "Open Mark's email, Reply: Sorry, we can't give out our customers' details. Send. Then open it again, Forward, To: Daniel Okafor, Send."],
      didIt: "I replied to Mark that we cannot give out customers' details, and forwarded his email to Daniel.",
      done: "Nothing given out, and Daniel knows someone was asking about Rita.",
      seed: { open: ["outlook"], maximise: true, closeExcel: true, closeEdge: true, closeWord: true, needs: L5_NEEDS },
      showMe: `outlook.msg.${D.MAIL_MARK.id}`,
      perform: [
        { action: "openMail", arg: D.MAIL_MARK.id },
        { action: "reply" },
        { action: "typeBody", arg: "Hi Mark,\n\nI'm sorry, but we can't give out our customers' details. I've passed your message to my manager.\n\nKind regards,\nJordan" },
        { action: "sendMail" },
        { action: "openMail", arg: D.MAIL_MARK.id },
        { action: "forward" },
        { action: "addRecipient", arg: { text: "Daniel O", field: "to", address: D.ADDR.daniel } },
        { action: "typeBody", arg: "Hi Daniel,\n\nThis came in asking for Rita Fenwick's address and phone number. I've said we can't give out customers' details.\n\nJordan" },
        { action: "sendMail" },
      ],
      commit: "auto",
      check: C.markStep(),
    },
    {
      kind: "sim",
      id: "m11-data-list",
      say: `Tom Reid needs a delivery list. In File Explorer, open Northfield Supplies > Operations Team - Documents > Customers > Customer list. Save a copy first: File, Save As (F12), in Customers, named ${D.DELIVERY_NAME}. Then delete the Phone, Date of birth and Notes columns (D to F) and press Ctrl+S.`,
      hints: ["Give each person only what they need for the job. A driver needs where and when, not phone numbers, birthdays or notes. Save As first, so the office's list keeps every column.", `Open File Explorer from the taskbar. On the left, click Northfield Supplies. Double-click Operations Team - Documents, then Customers, then Customer list: it opens in Excel. Press F12, choose Customers, type ${D.DELIVERY_NAME}, Save. Click the D column letter, Shift+click F, right-click, Delete. Then Ctrl+S.`],
      didIt: `I saved the Customer list as ${D.DELIVERY_NAME}, deleted Phone, Date of birth and Notes, and saved.`,
      done: "Names, addresses, postcodes and slots: only what Tom needs.",
      showMe: "taskbar.explorer",
      perform: [
        { action: "openFile", arg: D.CUSTOMER_LIST },
        { action: "excelSaveAs", arg: { folder: D.CUSTOMERS_DIR, name: D.DELIVERY_NAME } },
        { action: "deleteColumns", arg: { at: "D", count: "3" } },
        { action: "excelSave" },
      ],
      commit: "auto",
      check: C.deliveryListStep(),
    },
    {
      kind: "sim",
      id: "m11-data-share",
      say: `Share the delivery list with Tom Reid so he can view it. In File Explorer, right-click ${D.DELIVERY_NAME}, choose Share, add Tom Reid, set Can view, and Send. Named people only: never a link anyone can open.`,
      hints: ["A link that works for anyone can be forwarded anywhere, and customers' home addresses go with it. Sharing with a named person means only they can open it.", "In Customers, right-click the delivery list, Share. Type Tom and choose Tom Reid (Delivery Driver). Set Can view. Send."],
      didIt: "I shared the delivery list with Tom Reid, Can view.",
      done: "Tom can read it, and nobody else has been given it.",
      showMe: "taskbar.explorer",
      perform: [
        { action: "explorerShare", arg: { path: D.DELIVERY_LIST, like: "deliver" } },
        { action: "sharePeople", arg: { people: [{ type: "Tom R", name: "Tom Reid" }], role: "view" } },
      ],
      commit: "auto",
      check: C.shareStep(),
    },
    {
      kind: "sim",
      id: "m11-data-tidy",
      say: "Someone exported the whole customer list to your Downloads folder last week, and nobody needs that copy. Delete Customer list export from Downloads, then empty the Recycle Bin.",
      hints: ["Every extra copy of customers' details is one more that can be lost, sent or seen. The Recycle Bin still holds it until you empty it.", "File Explorer, Downloads, select Customer list export, Delete. Then open the Recycle Bin and choose Empty Recycle Bin, Yes."],
      didIt: "I deleted Customer list export from Downloads and emptied the Recycle Bin.",
      done: "Gone for good.",
      showMe: "taskbar.explorer",
      perform: [{ action: "delete", arg: D.DOWNLOADS_EXPORT }, { action: "emptyBin" }],
      commit: "auto",
      check: C.downloadsStep(),
    },
    {
      kind: "sim",
      id: "m11-data-sar",
      say: `Joan Hartley, a customer, asks for a copy of all the information we hold about her. That is not yours to answer: forward her email to Daniel today, so the company can answer it in time.`,
      hints: ["Anyone can ask a company for the information it holds about them. The company must answer, and it cannot wait, so your part is to pass it on the same day.", `Open "${D.MAIL_SAR.subject}", press Forward, To: Daniel Okafor, and Send.`],
      didIt: "I forwarded Joan Hartley's request to Daniel the same day.",
      done: "Daniel has it today: the company must answer, and it cannot wait.",
      showMe: `outlook.msg.${D.MAIL_SAR.id}`,
      perform: [
        { action: "focus", arg: "outlook" },
        { action: "openMail", arg: D.MAIL_SAR.id },
        { action: "forward" },
        { action: "addRecipient", arg: { text: "Daniel O", field: "to", address: D.ADDR.daniel } },
        { action: "typeBody", arg: "Hi Daniel,\n\nJoan Hartley at Hartley's Kitchen has asked for a copy of all the information we hold about her. It came in today.\n\nJordan" },
        { action: "sendMail" },
      ],
      commit: "auto",
      check: C.sarStep(),
      holdSend: C.sarHold(),
    },
  ],
};

export const M11_DO = [SCAM_DO, BANK_DO, SIGNIN_DO, SEND_DO, DATA_DO];
export const M11_SIM_STEPS: SimStep[] = M11_DO.flatMap((d) => d.steps.filter((s): s is SimStep => s.kind === "sim"));
