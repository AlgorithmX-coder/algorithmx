import type { EvidenceDoc, ExtensionDef, LogLine } from "./types";

/* Module 13 Extension: "The Bakery Inbox".
 *
 * Same topic as Module 13, Social Engineering Defence, and the same
 * carve-out: analysis only. The learner reads copies, names the tells,
 * and chooses to verify out of band; they never reply, click, write or
 * send a con, and they turn down the client's request to write one.
 * Nothing new is taught: phishing, CEO fraud, lookalike and personal
 * senders, urgency, mismatched links, irreversible requests, a real
 * address asking for a bank change, vishing, out-of-band verification,
 * and the layered defence (DMARC, a report button, blame-free training,
 * two-step sign-in). In Module 13 each message came on its own; here a
 * whole week's forwarded messages are sorted at once, one con is taken
 * apart line by line, and the bakery gets a note it can act on.
 * Thistlecombe Bakery is made up, on .range hosts.
 *
 * Fact table (every part is written from this; nothing relies on anything
 * the learner cannot see on screen at that moment):
 *   Client: Thistlecombe Bakery. Contact: Esme Calloway, Owner. Office
 *     manager: Jamal, who pays the invoices. Teammate: Tobias. Staff: Tilly
 *     (Market Street shop), Lena (Bridge Street shop manager).
 *   Esme's email: Jamal forwarded the week's messages that worried him;
 *     work only on the copies; do not reply to any, click links, ring
 *     numbers in them or contact senders; the bakery's own addresses all
 *     end @thistlecombebakery.range; flour comes from Quernhollow Flour,
 *     whose accounts contact is Gwen Pryce; the number to ring Quernhollow
 *     is the one on their contract in the accounts book.
 *   The 8 messages: cons (3): "Thistlecombe IT" from
 *     it-support@thistlecombe-bakery-security.range, mailbox closes in 2
 *     hours, confirm your password; "Esme" from esme.calloway.bakes@
 *     freemail.range, buy six gift cards, send the codes, keep it between
 *     us; "Delivery Desk" from track@delivery-desk-redeliver.range, pay the
 *     redelivery fee at the link within 24 hours.
 *     Genuine (3): payroll@thistlecombebakery.range, payslips ready, sign in
 *     the usual way; bookings@ovenlinerepairs.range, oven service Tuesday
 *     7am as booked; tilly@thistlecombebakery.range, swap Saturday shifts,
 *     no rush.
 *     Verify before acting (2): gwen.pryce@quernhollowflour.range, bank
 *     details changed, pay invoice QF-2291 to the new account;
 *     lena@thistlecombebakery.range, email me the Bridge Street alarm code.
 *   The IT email, line by line (10 lines, 5 red flags, one of each):
 *     From lookalike; To fine; Subject pressure; Greeting "Dear user"
 *     generic; Line 1 fine; Line 2 unsafe request (type your password);
 *     Button mismatched link; Sign-off fine; Sent fine; Attachments none.
 *   The IT button is shown as thistlecombebakery.range/mail; resting the
 *     pointer on it shows https://mail-verify.thistlecombe-bakery-security.
 *     range/login. Jamal did not click.
 *   The redelivery email (9 lines): 24-hour deadline, "Dear customer", pay
 *     at a link (3 red flags); no attachment, sent Wed 14:02, and its button
 *     "Pay and rebook" goes to the sender's own site (not tells).
 *   The call (Wednesday): a man said he was from the bakery's bank's fraud
 *     team, knew Jamal's name and the last payment to Quernhollow, and
 *     asked for the code just sent to Jamal's phone to stop a payment.
 *     Jamal said he would call back and hung up, and read out nothing.
 *   Esme asked the team to write a fake gift-card email and send it to
 *     staff to see who falls for it: refused, analysis only.
 *   The layered defence: SPF, DKIM and DMARC for thistlecombebakery.range;
 *     a rule that money, bank-detail and password requests are checked out
 *     of band; short staff training on the tells, with a report button and no
 *     blame; two-step sign-in. */

const IT_EMAIL: LogLine[] = [
  {
    time: "From",
    text: "\"Thistlecombe IT\" <it-support@thistlecombe-bakery-security.range>",
    rule: "Lookalike sender",
    note: "The bakery's addresses all end @thistlecombebakery.range. This one adds a hyphen and \"-security\": close, and wrong.",
    clue: "Compare the address, letter by letter, with how Esme says the bakery's own addresses end.",
  },
  { time: "To", text: "jamal@thistlecombebakery.range", note: "Jamal's real address. Being sent to the right person proves nothing either way." },
  {
    time: "Subject",
    text: "Action needed: your mailbox closes in 2 hours",
    rule: "Pressure",
    note: "A countdown, there to rush Jamal past checking anything.",
    clue: "Ask what the deadline is for, and who it helps.",
  },
  {
    time: "Greeting",
    text: "Dear user,",
    rule: "Generic greeting",
    note: "The bakery's own IT would know Jamal's name. Mass phishing does not.",
    clue: "Ask whether someone who really runs the bakery's email would write this.",
  },
  { time: "Line 1", text: "We are moving every staff mailbox to a new system this month.", note: "Ordinary news on its own. It is the rest of the email that gives it away." },
  {
    time: "Line 2",
    text: "To keep your mailbox, type your current password on the page below.",
    rule: "Unsafe request",
    note: "Nobody genuine needs your password typed into a page from an email. This is what the con is for.",
    clue: "Ask what this line wants Jamal to hand over.",
  },
  {
    time: "Button",
    text: "[ Keep my mailbox ] · shown as thistlecombebakery.range/mail · the pointer shows https://mail-verify.thistlecombe-bakery-security.range/login",
    rule: "Mismatched link",
    note: "What the button says is not where it goes. Resting the pointer on it (Jamal did not click) shows a page on the lookalike domain.",
    clue: "Ask whether what the button says matches where it really goes.",
  },
  { time: "Sign-off", text: "Thanks, the IT team", note: "A plain sign-off. Not a tell on its own." },
  { time: "Sent", text: "Tue 09:14", note: "Sent in working hours. The time is not a tell." },
  { time: "Attachments", text: "none", note: "No attachment is not a sign of safety or of danger. Judge it by the other lines." },
];

const PARCEL_DOC: EvidenceDoc = {
  tag: "EMAIL",
  via: "Jamal's forwarded copy",
  title: "Parcel on hold: pay within 24 hours",
  lines: [
    "From: \"Delivery Desk\" <track@delivery-desk-redeliver.range>",
    "To: jamal@thistlecombebakery.range",
    "Subject: Parcel on hold: pay within 24 hours",
    "Greeting: Dear customer,",
    "Line 1: We tried to deliver your parcel, but nobody was in.",
    "Line 2: Pay the redelivery fee at the link within 24 hours, or the parcel goes back.",
    "Button: [ Pay and rebook ] · the pointer shows https://delivery-desk-redeliver.range/pay",
    "Sent: Wed 14:02",
    "Attachments: none",
  ],
};

export const EXT13: ExtensionDef = {
  moduleNo: 13,
  title: "The Bakery Inbox",
  minutes: 40,
  pitch: "A harder job on the social engineering defence you just learned.",
  solidify: "Sort a whole week's worrying messages at once, take one con apart line by line, make the right call on a pressured phone request, turn down writing a con, and give the bakery a layered defence. Analysis only, as in the module.",
  topics: "phishing, CEO fraud, red flags, lookalike senders, out-of-band verification, vishing, layered defence",
  client: "Thistlecombe Bakery",
  target: "Copies of the messages Jamal forwarded, and his notes of one phone call (analysis only)",
  brief:
    "In Module 13 the messages came to you one at a time. This time it is a whole week. Jamal, who runs the office at Thistlecombe Bakery and pays its invoices, has forwarded every message that worried him. Sort the cons from the genuine and from the ones to check first, take one con apart line by line, make the call on a pressured phone request, and write Esme, the owner, a note she can act on. As in the module, you only analyse: you never reply, click, or write a con, and any request to check is checked by out-of-band verification.",
  briefTerm: {
    term: "out-of-band verification",
    definition: "Checking a request through a different channel you already trust, such as ringing the person on the number you already had, instead of replying to the message that asked.",
  },
  source: {
    from: "From: Esme Calloway, Owner, Thistlecombe Bakery",
    body: "Jamal has forwarded the messages from this week that worried him. Please work only on those copies: do not reply to any of them, click their links, ring any number in them, or contact the senders. Our own addresses all end @thistlecombebakery.range. Our flour comes from Quernhollow Flour, and Gwen Pryce looks after our account there; the number to ring Quernhollow is the one on their contract in our accounts book. Tell us which messages are cons, what gives them away, and what we should change.",
  },
  stages: [
    {
      title: "Triage the inbox",
      minutes: 8,
      summary: "Sort eight forwarded messages into cons, genuine, and ones to check before acting, then answer Tobias.",
      goal: "Stage 1 · Triage the inbox. Eight messages Jamal forwarded. Sort each one: a con, genuine, or one to check out of band before acting. You only read them. Then answer Tobias.",
      parts: [
        {
          kind: "buckets",
          id: "inbox",
          title: "This week's forwarded messages",
          prompt: "Eight messages. A con shows the tells. Genuine comes from the right place and asks for nothing risky. Check before acting means the sender looks right, but the request moves money or hands over something that unlocks the bakery.",
          labels: { in: "Con", out: "Genuine", ask: "Check before acting" },
          items: [
            { label: "\"Thistlecombe IT\" <it-support@thistlecombe-bakery-security.range>: your mailbox closes in 2 hours; confirm your password at the link", bucket: "in", note: "A lookalike domain, a countdown, and a page asking for a password. A con." },
            { label: "Payroll <payroll@thistlecombebakery.range>: your payslips are ready; sign in to the staff portal the usual way", bucket: "out", note: "The bakery's own address, no link to a strange page, and it sends you the usual way. Genuine." },
            { label: "Gwen Pryce <gwen.pryce@quernhollowflour.range>: our bank details have changed; please pay invoice QF-2291 to the new account below", bucket: "ask", note: "Quernhollow's real address, but a bank-detail change is the riskiest request there is, and a real address can be taken over. Check it out of band first." },
            { label: "\"Esme\" <esme.calloway.bakes@freemail.range>: Jamal, I'm in a meeting; buy six gift cards for staff prizes and send me the codes; keep it between us", bucket: "in", note: "Esme's name on a free webmail address, secrecy, and gift-card codes that cannot be got back. CEO fraud. A con." },
            { label: "Ovenline Repairs <bookings@ovenlinerepairs.range>: confirming the oven service on Tuesday at 7am, as you booked; reply if the time does not suit", bucket: "out", note: "Something Jamal booked, from the company he booked it with, asking for nothing. Genuine." },
            { label: "Lena <lena@thistlecombebakery.range>: I'm locked out of the Bridge Street alarm app; can you email me the alarm code?", bucket: "ask", note: "Lena's real address, but the alarm code opens a shop, and a real address can be taken over. Ring Lena on the number you already have, then decide." },
            { label: "\"Delivery Desk\" <track@delivery-desk-redeliver.range>: a parcel could not be delivered; pay the redelivery fee at the link within 24 hours", bucket: "in", note: "An unknown sender, a 24-hour deadline, and a payment at a link. A con." },
            { label: "Tilly <tilly@thistlecombebakery.range>: can we swap Saturday shifts at Market Street? No rush", bucket: "out", note: "A colleague, the bakery's own address, an ordinary ask and no pressure. Genuine." },
          ],
          hints: [
            "For each message ask three things: is the sender's address really the place it claims, what does it want, and how hard is it pushing? A right address with a risky request is neither a con nor safe to act on yet.",
            "Compare the end of each address with the bakery's own ending in Esme's email, and with who the message says it is from. For the ones that look right, ask what would happen if somebody else were using that mailbox.",
          ],
          solved: "Three cons, three genuine messages, and two from real addresses that ask for something too risky to act on without a check.",
        },
        {
          kind: "pick",
          id: "gwen",
          title: "Tobias's question",
          prompt: "Tobias says: \"Gwen's email is from Quernhollow's real address, the invoice number matches, and it is well written. It is genuine, so Jamal can pay the new account.\" What do you tell Tobias?",
          options: [
            { text: "Agreed: the real address and the right invoice number prove that it came from Gwen herself", reason: "A real address can be taken over, and whoever took it can see real invoices. Neither proves who is writing." },
            {
              text: "Not yet. Real addresses can be taken over. Jamal rings Gwen on the contract number first",
              correct: true,
              reason: "A bank-detail change is the highest-risk request. Check it on a channel you already trust.",
            },
            { text: "Agreed, as long as Jamal checks carefully that the email has no spelling mistakes in it", reason: "Polish is not proof. A good attacker writes well." },
            { text: "No. Block Quernhollow's address for good and find another flour supplier for the bakery", reason: "An over-reaction. Check the change through a known channel; if Gwen confirms it, carry on." },
          ],
          hints: [
            "What would an attacker who had taken over Gwen's mailbox be able to see and send? And which number does Esme's email say to ring Quernhollow on?",
            "Compare what Tobias has checked with what he has not: does any of it show who was typing? Then look for the answer that uses a contact Esme already had, and keeps the supplier.",
          ],
        },
      ],
    },
    {
      title: "Name the tells",
      minutes: 9,
      summary: "Take the IT email apart line by line and name each red flag, then check a second con the same way.",
      goal: "Stage 2 · Name the tells. The IT email, as Jamal received it, line by line. Flag every red flag and name it. Then check a second con the same way.",
      parts: [
        {
          kind: "log",
          id: "itmail",
          title: "The IT email, line by line",
          file: "Jamal's forwarded copy · \"Action needed: your mailbox closes in 2 hours\"",
          window: "Received Tue 09:14",
          rules: ["Lookalike sender", "Pressure", "Generic greeting", "Unsafe request", "Mismatched link"],
          terms: { rule: "red flag", ruleLabel: "red flag:", slips: "red flags", source: "the email" },
          lines: IT_EMAIL,
          hints: [
            "Read it as Esme's email tells you to: how do the bakery's own addresses end? Then look for pressure, a greeting that does not know Jamal, a request no one genuine makes, and a button that says one thing and goes somewhere else.",
            "Compare the end of the From address with the end of the To address. Read the subject for a deadline and the greeting for a name. Then look at what the message wants typed, and compare what the Button shows with where it goes.",
          ],
          solved: "Five red flags in one email, each a different tell. One would be a reason to slow down; five together is a con.",
        },
        {
          kind: "pickAll",
          id: "parcel",
          title: "A second con, the same way",
          prompt: "The redelivery email, as Jamal received it. Pick every red flag it shows.",
          docs: [PARCEL_DOC],
          options: [
            { text: "Pressure: pay within 24 hours or the parcel goes back", correct: true, reason: "A deadline there to rush Jamal past checking." },
            { text: "It came with an attachment", reason: "Attachments: none. No attachment is not a tell either way." },
            { text: "A greeting that does not know who Jamal is: \"Dear customer\"", correct: true, reason: "A sender who really had his parcel would know his name." },
            { text: "It was sent in the middle of the night", reason: "It was sent on Wednesday at 14:02. The time is not a tell." },
            { text: "A request to pay at a link in the email", correct: true, reason: "Money handed over at a link cannot be got back. The thing the con is for." },
            { text: "The button goes somewhere other than it says", reason: "The button says \"Pay and rebook\" and goes to the sender's own site. Nothing is mismatched; the danger is the payment itself." },
          ],
          hints: [
            "Check it the same way as the IT email: the sender, the pressure, the greeting, the request, and whether the button says one thing and does another. Read the Sent and Attachments lines too.",
            "Take each option to the line it is about. Compare the time on the Sent line, what the Attachments line says, and the address the button shows with the sender's own address.",
          ],
        },
      ],
    },
    {
      title: "Make the call",
      minutes: 8,
      summary: "Decide what Jamal does about a pressured phone call, then answer Esme's request to test the staff.",
      goal: "Stage 3 · Make the call. A phone call Jamal took on Wednesday, then a request from Esme herself. Make the right call on both.",
      parts: [
        {
          kind: "pick",
          id: "call",
          title: "Wednesday's phone call",
          prompt: "Jamal's notes: \"Wednesday, 11:20. A man rang the office saying he was from our bank's fraud team. He knew my name and our last payment to Quernhollow. He said a payment was going out by mistake and he needed the code the bank had just sent to my phone to stop it. I said I would call back, and hung up. I read out nothing.\" What should Jamal do now?",
          options: [
            { text: "Ring back on the number the caller gave, since that is the fastest way to stop the payment", reason: "That number belongs to the caller. If he is the con, it rings the con." },
            { text: "Read out the code when he calls again: he knew the last payment, so he must really be the bank", reason: "Details like that can be found or guessed. Knowing them proves nothing, and nobody genuine needs that code." },
            {
              text: "Ring the bank on the number on the back of the bakery's card, and never read out the code",
              correct: true,
              reason: "Out-of-band verification. Jamal was right to hang up.",
            },
            { text: "Ask the caller a security question when he rings back, then read the code if he gets it right", reason: "Answers can be researched or bluffed. A quiz is not proof." },
          ],
          hints: [
            "The caller supplied the story, the pressure and, if Jamal rings back on his number, the line too. Which channel does Jamal already trust?",
            "Look at where each answer gets its phone number from, and who ends up hearing the code. Which one would still be safe if the caller had been lying about everything?",
          ],
        },
        {
          kind: "pick",
          id: "test",
          title: "Esme's request",
          prompt: "Esme writes: \"Seeing all this, could you write a fake gift-card email from me and send it to the staff, to see who falls for it?\" What do you tell Esme?",
          options: [
            { text: "Yes, and send it from a freemail address with your name on it, so that it feels completely real", reason: "That is writing and sending a con. This job is analysis only." },
            {
              text: "Not on this job. We only analyse and never write or send a con. Training is in our note",
              correct: true,
              reason: "Analysis only, as agreed. The defence goes in the recommendations.",
            },
            { text: "Yes, but only to the staff you think are most likely to fall for it, so nobody else is bothered", reason: "Still writing and sending a con, and singling people out." },
            { text: "Yes, and tell the staff who clicked, at the next team meeting, that they failed the test", reason: "Writing a con is out, and blame stops people reporting mistakes." },
          ],
          hints: [
            "Read the brief again: what is this job allowed to do with a con? And what does blame do to people who would otherwise report a click?",
            "Compare Esme's request with the rules in her own first email and with what your brief says you do with cons. Does any yes option fit both?",
          ],
        },
      ],
    },
    {
      title: "Defend the bakery",
      minutes: 7,
      summary: "Choose the layered defence for the bakery, then write the note for Esme.",
      goal: "Stage 4 · Defend the bakery. Choose the changes that belong in a layered defence. Then build the note for Esme from six slots, one choice each.",
      parts: [
        {
          kind: "pickAll",
          id: "layers",
          title: "A layered defence",
          prompt: "Tobias has listed seven changes. Pick every one that belongs in a layered defence for the bakery.",
          options: [
            { text: "Set up SPF, DKIM and DMARC, so nobody can send email pretending to be from thistlecombebakery.range", correct: true, reason: "It blocks spoofed bakery addresses before they reach anyone." },
            { text: "Tell staff to be more careful from now on, and to think twice about anything that looks odd to them", reason: "Vague worry is not a control. Concrete rules, tools and training are." },
            { text: "A rule that any payment, bank-detail change or password request is checked out of band first", correct: true, reason: "The habit that beats the con that gets through, however good it looks." },
            { text: "Reply to any odd email to ask whether it is genuine", reason: "That asks the attacker, who controls the thread." },
            { text: "Short staff training on the tells, with a one-click report button and no blame for mistakes", correct: true, reason: "Training lowers the clicks. People who feel safe reporting do it fast, and fast reporting turns a click into a non-event." },
            { text: "Name anyone who clicks a fake link at the next team meeting", reason: "Blame makes people hide mistakes, so they are found late." },
            { text: "Two-step sign-in on every staff email account", correct: true, reason: "A phished password alone would no longer open the mailbox." },
          ],
          hints: [
            "A layered defence has concrete parts: something that blocks fake senders, a rule for risky requests, a way to report, and a backstop if a password is stolen. Vague worry, replying and blame are not layers.",
            "Ask of each change: would it still work on a busy morning when nobody is thinking about it? Look for a setting, a rule or a tool somebody could switch on or follow, and leave out anything that shames people or talks to the sender.",
          ],
        },
        {
          kind: "compose",
          id: "note",
          title: "The note to Esme",
          prompt: "Pick one sentence for each slot. The note builds as you go. From Jamal's notes: on Wednesday he hung up on the caller and read out nothing. Esme's rules, from her email: work only on the copies, and do not reply, click links, ring numbers in the messages or contact the senders.",
          to: "Esme Calloway, Owner, Thistlecombe Bakery",
          subject: "This week's messages: what was a con, and what to change",
          greeting: "Hi Esme,",
          signoff: "Lead operator, {callsign}",
          slots: [
            {
              label: "What came in",
              options: [
                {
                  text: "Of the eight messages Jamal forwarded, three are cons: the \"IT\" mailbox warning, the gift-card request using your name from a free webmail address, and the redelivery fee.",
                  correct: true,
                  reason: "Exactly which ones, so Jamal can delete them with confidence.",
                },
                { text: "All eight messages Jamal forwarded are dangerous, so the safest thing is to delete every one of them now, block all eight senders, and wait for anybody with a real question to ring the bakery.", reason: "Three are genuine, and two need a check, not deleting." },
                { text: "Only the \"IT\" mailbox warning is a con; the other seven messages are all safe to act on, the gift-card request and the redelivery fee included, so Jamal can work through them in the order they came in.", reason: "The gift-card \"Esme\" and the redelivery fee are cons too, and two need checking first." },
              ],
            },
            {
              label: "How we know",
              options: [
                { text: "(Leave it out: you only need to know which ones to delete.)", leaveOut: true, reason: "Knowing the tells is what lets the staff spot next week's con themselves." },
                { text: "We could tell because they were badly written and full of spelling mistakes. A real company checks its emails before it sends them, so the staff can trust any message that is well written and has a proper logo at the top.", reason: "They were not, and good cons never are. The tells are the sender, the pressure, the link and the request." },
                {
                  text: "Each shows the tells: a lookalike or personal sender, pressure to act fast, a link that goes somewhere other than it says, or a request for a password, money or codes.",
                  correct: true,
                  reason: "The tells, so the staff can spot the next one.",
                },
              ],
            },
            {
              label: "Check before acting",
              options: [
                {
                  text: "Gwen's bank change and Lena's request for the alarm code come from real addresses but ask for something risky. Ring each of them on the number you already hold before acting.",
                  correct: true,
                  reason: "Out-of-band verification for the two risky requests.",
                },
                { text: "Gwen's bank change is from Quernhollow's real address, so Jamal can pay the new account today. Lena's request for the alarm code is from her real address as well, so he can send her the code when he has a moment.", reason: "A real address can be taken over. Check first." },
                { text: "Reply to Gwen and to Lena and ask each of them to confirm their request in writing. Once each of them has answered from the same address as before, Jamal has it on record, and he can safely go ahead with both.", reason: "If either mailbox has been taken over, the attacker writes the confirmation." },
              ],
            },
            {
              label: "The phone call",
              options: [
                { text: "Jamal should read the code out if the bank's fraud team rings him again about the payment, because they will need it to stop the money leaving the bakery's account.", reason: "Nobody genuine needs that code. Never read it out." },
                {
                  text: "Jamal was right to hang up on Wednesday's caller and read out nothing. Ring the bank only on the number on the back of the bakery's card.",
                  correct: true,
                  reason: "Credit for the right call, and the channel to use.",
                },
                { text: "(Leave it out: nothing was lost, so there is nothing to say.)", leaveOut: true, reason: "Nothing was lost because Jamal did the right thing. The staff should know what that was." },
              ],
            },
            {
              label: "How we worked",
              options: [
                { text: "We replied to the fake \"Esme\" to find out who was behind it, and kept the conversation going for a day so that they would give more away. We clicked no links, and we did not send them any gift cards.", reason: "That never happened, and Esme ruled it out." },
                { text: "We wrote a test gift-card email and sent it to the staff, as you asked.", reason: "You turned that down: this job is analysis only." },
                {
                  text: "We only read the copies Jamal forwarded: we replied to nothing, clicked no links and contacted no senders. We did not write a test email: this job was analysis only.",
                  correct: true,
                  reason: "Inside Esme's rules, and honest about the request you turned down.",
                },
              ],
            },
            {
              label: "What to change",
              options: [
                {
                  text: "Set up SPF, DKIM and DMARC, make a rule that payments, bank changes and password requests are checked out of band, train the staff on the tells, add a report button with no blame, and turn on two-step sign-in.",
                  correct: true,
                  reason: "The layered defence you chose in this stage.",
                },
                { text: "Tell the staff to be more careful from now on, name anyone who clicks a fake link at the next team meeting so that the others learn from it, and ask for a written explanation from anybody who does it a second time that year.", reason: "Vague worry and blame. Neither is a layer of defence." },
                { text: "Reply to any odd email to check it is genuine before anyone at the bakery acts on it.", reason: "That asks the attacker. Check out of band." },
              ],
            },
          ],
          hints: [
            "Esme needs to know which were cons and why, which two to check and how, what Jamal did right on the phone, how you kept to her rules, and the layers to add.",
            "Check each line against your own sort, the red flags you named and Jamal's notes. For anything that has to be rung, look at where the number comes from. For how you worked, compare with Esme's rules.",
          ],
          solved: "That is a note Esme can act on, and one Jamal can share with the staff so they spot the next con themselves.",
        },
      ],
    },
  ],
  reflection: [
    {
      q: "The IT email had five red flags. Why does it matter that there were several, not just one?",
      idea: "The tells",
      options: [
        { text: "Because a single red flag on its own always proves that a message is a con, so five is simply more proof than needed.", reason: "One tell is a reason to slow down, not proof. Several together is what makes it a con." },
        { text: "One tell is a reason to slow down; several together, as here, is a con.", correct: true, reason: "Right. Weigh the tells together, then verify anything risky." },
        { text: "Because emails with fewer than five red flags in them are always safe for staff to open and act on.", reason: "There is no safe number. Gwen's email had none and still needed a check." },
        { text: "Because the number of red flags decides how many of the bakery's staff the email was sent to at once.", reason: "The count says nothing about who received it." },
      ],
    },
    {
      q: "Gwen's email came from Quernhollow's real address. Why did it still need a check?",
      idea: "A real address is not proof",
      options: [
        { text: "Because every email that mentions a bank account is a con, whoever sends it and wherever it comes from.", reason: "Not every one. It may be genuine; the check is what tells you." },
        { text: "Because Gwen's emails always need to be checked by Esme in person before Jamal is allowed to read them.", reason: "Reading is fine. Acting on a bank change is what needs the check." },
        { text: "Because the invoice number was wrong, which shows that the email was not really from Quernhollow.", reason: "The invoice number matched. That is why it was convincing." },
        { text: "A real address can be taken over, and a bank change is the riskiest request.", correct: true, reason: "Right. Check it on a channel you already trust, whoever it seems to come from." },
      ],
    },
    {
      q: "Why ring the bank on the number on the card, not the number the caller gave?",
      idea: "Out-of-band verification",
      options: [
        { text: "The card's number is a channel Jamal already trusts; the caller's could be the con's own line.", correct: true, reason: "Right. Verify on a channel the requester does not control." },
        { text: "Because the number on the back of the card is always answered faster than any other number the bank has.", reason: "Speed is not the point. Who controls the line is." },
        { text: "Because the caller's number would cost the bakery more to ring than the number printed on the back of the card.", reason: "Cost has nothing to do with it." },
        { text: "Because the bank only ever answers calls that come from numbers it already has saved on the bakery's account.", reason: "That is not how it works, and not the reason. The reason is who controls the line." },
      ],
    },
    {
      q: "Esme asked you to write a fake gift-card email for the staff. Why did you say no?",
      idea: "Analysis only",
      options: [
        { text: "Because fake emails never teach anyone anything, so there is no point writing one for the bakery's staff.", reason: "That is not the reason. This job is analysis only." },
        { text: "Because it would take far too long to write a fake email that looked convincing enough to fool the staff.", reason: "Time is not the reason." },
        { text: "This job is analysis only: you spot and defend against cons, and never write or send one.", correct: true, reason: "Right. People can be harmed, so this stays analysis only." },
        { text: "Because only Jamal is allowed to send emails to the staff on behalf of the bakery, and you are not Jamal.", reason: "Who sends it is not the point. Writing a con is." },
      ],
    },
    {
      q: "Why put a report button with no blame in the plan, when training should stop the clicks?",
      idea: "Layered defence",
      options: [
        { text: "Because a report button means the bakery no longer needs any training at all, since the button does the job.", reason: "They work together. Training lowers clicks; reporting catches the rest." },
        { text: "Because the report button is the only layer that cannot ever be got round by a well-written con.", reason: "Every layer can be got round. That is why there are several." },
        { text: "Training lowers clicks but never ends them; people who feel safe report fast.", correct: true, reason: "Right. Assume one will land, and make reporting quick and safe." },
        { text: "Because naming the people who click is what really stops it happening again, and the button records their names.", reason: "Blame makes people hide mistakes. The point of the button is quick, safe reporting." },
      ],
    },
  ],
  debrief: {
    flag: "flag{checked_out_of_band}",
    summary:
      "You sorted a week's messages into cons, genuine and ones to check, took one con apart into five red flags, checked a second con the same way, backed Jamal's call on the phone, turned down writing a con, chose a layered defence, and gave Esme a note the whole bakery can learn from. You never replied, clicked or sent a thing.",
    talk: [
      "Gwen's email had none of the usual tells and still needed a check. What else, besides a bank change, should always be checked out of band?",
      "Jamal hung up on a caller who knew his name and his last payment. How would you help someone feel confident doing that, rather than rude?",
      "Esme wanted to test the staff with a fake email. Why might a bakery want that, and why is it a separate job, not part of this one?",
    ],
  },
  recap: { title: "What you have found so far", stage: [0, 1, 2] },
};
