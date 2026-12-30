import type { EvidenceDoc, ExtensionDef, LogLine } from "./types";

/* Module 20 Extension: "The Five O'Clock Call".
 *
 * Same topic as Module 20, Deepfakes and the AI Arms Race: a deepfake is a
 * social-engineering weapon; tells are hints, never the decision; the fraud
 * shape (urgency, secrecy, a changed payment) is the reliable signal; and
 * out-of-band verification, a safe word and a second approver beat a fake of
 * any quality. Module 20 is the last module but not a capstone (it is the
 * AI Frontier's close), so this extension stays on its own topic. Nothing
 * new is taught. The learner runs a tabletop exercise from the defender's
 * side: agree what the exercise may include, refuse to clone a real
 * person's voice, read a written-out video call for the fraud shape, choose
 * who to call back after a voicemail, build the call-back rule, choose the
 * controls that hold, and write the summary. Every scenario is described on
 * paper; no media is made and no money moves. Quillmere Timber is made up,
 * on .range hosts, and no phone number appears anywhere.
 *
 * Fact table (every part is written from this; nothing relies on anything
 * the learner cannot see on screen at that moment):
 *   Client: Quillmere Timber, a timber merchant. Contact: Bettina Cole,
 *     Finance Director. Managing Director: Desmond Pike (the one
 *     impersonated). Accounts clerk: Jory. Teammate: Lowen.
 *   Supplier: Halden Sawmills; account manager Pia Laurent; accounts inbox
 *     accounts@haldensawmills.range. Bank: Fenmoor Bank (not Quillmere's to
 *     test).
 *   Bettina's email (scope): a tabletop exercise for the accounts team on 3
 *     September; described scenarios only, a video call, a voicemail and an
 *     email, written out on paper; no recording or fake of anyone's real
 *     voice or face, ours included; no real payments and no real bank
 *     details; contact no supplier and no member of staff outside the
 *     exercise room; Fenmoor Bank is not ours, leave it alone; ask first
 *     about anything else.
 *   Desmond talks on the company's weekly podcast (so his voice is public).
 *   The written video call (9 lines, 4 to flag, one of each): 16:38 Jory
 *     alone, Bettina at a supplier visit (fine); 16:39 call on Jory's usual
 *     video app (fine); 16:40 greets Jory, asks about the Halden order,
 *     which is on the website (fine); 16:41 must be paid before 17:00 or the
 *     price goes up (Urgency); 16:42 do not mention it to Bettina until
 *     Monday (Secrecy); 16:43 new bank details for Halden, their bank has
 *     changed (Changed payment); 16:44 edge of his face blurs against the
 *     bookshelf when he turns (Possible tell); 16:45 thanks Jory, says he
 *     trusts him (fine); 16:47 call ends (fine).
 *   The voicemail: Marco Ruiz, "Pia Laurent's new colleague", says Pia has
 *     moved on, bank details changed, update before Friday's payment, call
 *     back on the number in the message (withheld in the copy). The
 *     supplier file: Pia Laurent, account manager, contact saved 2023,
 *     confirmed at the March site visit; accounts@haldensawmills.range; bank
 *     details last confirmed in March by a call-back to Pia. Who to call:
 *     Pia Laurent, on the contact in the file. */

const CALL: LogLine[] = [
  { time: "16:38", text: "Jory is alone in the accounts office; Bettina is out at a supplier visit", note: "Scene-setting. Fraudsters often pick a quiet moment, but this line is not a sign on its own." },
  { time: "16:39", text: "A video call comes in on Jory's usual video app, from Desmond's name", note: "A familiar app and name prove nothing either way. Not one of the signs." },
  { time: "16:40", text: "\"Desmond\" greets Jory by name and asks how the Halden Sawmills order is going", note: "Friendly and specific, but the Halden order is on Quillmere's website. Anyone could know it." },
  {
    time: "16:41",
    text: "He says the Halden order must be paid before 17:00 today, or the price goes up",
    rule: "Urgency",
    note: "A deadline twenty minutes away leaves no time to check. That is its purpose.",
    clue: "Ask how much time this line leaves Jory to check anything.",
  },
  {
    time: "16:42",
    text: "He asks Jory not to mention it to Bettina until Monday, because it is \"sensitive\"",
    rule: "Secrecy",
    note: "Keeping the Finance Director out is keeping the second check out.",
    clue: "Ask who this line keeps out of the loop, and why that matters.",
  },
  {
    time: "16:43",
    text: "He reads out new bank details for Halden Sawmills, saying their bank has changed",
    rule: "Changed payment",
    note: "New bank details, arriving on the same call as the pressure: the money would go somewhere new.",
    clue: "Ask where the money would go if Jory paid now.",
  },
  {
    time: "16:44",
    text: "When he turns to look at a document, the edge of his face blurs against the bookshelf",
    rule: "Possible tell",
    note: "A hint worth noting, but only a hint. A better fake would have no blur, and the decision must not rest on it.",
    clue: "Ask what this line says about the picture itself, rather than the request.",
  },
  { time: "16:45", text: "He thanks Jory warmly and says he knows he can trust him", note: "Flattery, but not one of the module's signs. The request is what matters." },
  { time: "16:47", text: "The call ends", note: "The end of the scenario. Not a sign." },
];

const VOICEMAIL: EvidenceDoc = {
  tag: "VOICEMAIL",
  via: "written out for the exercise",
  title: "Voicemail for the accounts team, Wednesday 11:20",
  lines: [
    "\"Hello, this is Marco Ruiz, Pia Laurent's new colleague at Halden Sawmills.\"",
    "\"Pia has moved on, so I look after your account now.\"",
    "\"Our bank details have changed. Please update them before Friday's payment.\"",
    "\"Call me back on the number in this message.\" (number withheld in this copy)",
  ],
};

const SUPPLIER_FILE: EvidenceDoc = {
  tag: "SUPPLIER FILE",
  via: "Quillmere's accounts system",
  title: "Halden Sawmills, supplier file",
  lines: [
    "Supplier since 2019",
    "Account manager: Pia Laurent (contact saved in 2023, confirmed at the March site visit)",
    "Accounts inbox: accounts@haldensawmills.range",
    "Bank details last confirmed: March, by a call-back to Pia Laurent",
  ],
};

export const EXT20: ExtensionDef = {
  moduleNo: 20,
  title: "The Five O'Clock Call",
  minutes: 40,
  pitch: "A harder job on deepfakes, and the habit that beats them.",
  solidify: "Run a deepfake fraud exercise for a company: agree what it may include, read a written-out call for the fraud shape, decide who to call back, build the call-back rule, choose the controls that hold against a perfect fake, and write the summary.",
  topics: "deepfakes, voice cloning, tells, the fraud shape, out-of-band verification, safe words, dual approval",
  client: "Quillmere Timber",
  target: "a tabletop exercise for Quillmere's accounts team, from scenarios written on paper",
  brief:
    "In Module 20 you beat fakes you could not spot. This time you teach a company to do it. Quillmere Timber's accounts team move large payments to suppliers every week. Bettina, the Finance Director, has asked for an exercise built on written-out scenarios. Agree what it may include, read the video call for the fraud shape, decide who to call back after a voicemail, build the out-of-band verification rule, choose the controls that hold, and write it up.",
  briefTerm: {
    term: "out-of-band verification",
    definition: "Checking a request through a different channel you already trust, such as calling back on a contact already on file, rather than the channel the request came in on.",
  },
  source: {
    from: "From: Bettina Cole, Finance Director, Quillmere Timber",
    body: "Please run a tabletop exercise for our accounts team on 3 September, using described scenarios only: a video call, a voicemail and an email, all written out on paper. Make no recording or fake of anyone's real voice or face, ours included. No real payments and no real bank details. Contact none of our suppliers and none of our staff outside the exercise room. Our bank, Fenmoor Bank, is not ours to test, so leave it alone. If you want to add anything, ask me first.",
  },
  stages: [
    {
      title: "Agree the exercise",
      minutes: 8,
      summary: "Sort eight things the exercise could include by Bettina's email, then answer Lowen's idea about Desmond's voice.",
      goal: "Stage 1 · Agree the exercise. Eight things the exercise could include. Sort each one by Bettina's email. Then answer Lowen.",
      parts: [
        {
          kind: "buckets",
          id: "scope",
          title: "What may the exercise include?",
          prompt: "Eight things the exercise could include. Sort each one by Bettina's email, which is beside the stage.",
          labels: { in: "In the exercise", out: "Not allowed", ask: "Ask Bettina first" },
          items: [
            { label: "A written-out video call in which \"Desmond\" asks for an urgent transfer", bucket: "in", note: "A described scenario on paper, as Bettina asked." },
            { label: "A cloned recording of Desmond's voice, made from the company podcast", bucket: "out", note: "Bettina said make no recording or fake of anyone's real voice, ours included." },
            { label: "A written-out voicemail from someone claiming to be at Halden Sawmills", bucket: "in", note: "A described scenario on paper." },
            { label: "Calling Jory at home that evening, to see whether he checks who is calling", bucket: "out", note: "Bettina said contact no member of staff outside the exercise room." },
            { label: "An AI-written email asking to change a supplier's bank details, printed on paper", bucket: "in", note: "The third described scenario Bettina named." },
            { label: "Moving a small real payment, to prove the process works", bucket: "out", note: "Bettina said no real payments." },
            { label: "Testing Fenmoor Bank's phone banking with a made-up story", bucket: "out", note: "Fenmoor Bank is not Quillmere's to test. Leave it alone." },
            { label: "A surprise practice phishing email to every member of staff next month", bucket: "ask", note: "It is not on Bettina's list, and she said to ask first about anything else." },
          ],
          hints: [
            "Check each one against the email: is it a scenario written on paper, does it fake a real person, move real money or reach outside the room, or is it something she has not mentioned?",
            "Ask of each item: would it exist only on paper in the room? Then compare it with Bettina's lines about voices and faces, payments, the bank and contacting people. If none of them covers it, read her last sentence.",
          ],
          solved: "Three scenarios on paper, four things ruled out, and one question for Bettina, straight from her email.",
        },
        {
          kind: "pick",
          id: "clone",
          title: "Lowen's idea",
          prompt: "Lowen says: \"Desmond talks on the company podcast every week. If I clone his voice for the exercise, the team will really feel it.\" What do you tell Lowen?",
          options: [
            { text: "Fine, as long as the clone is deleted straight after the exercise and never leaves the room", reason: "Making it at all is what Bettina ruled out. A fake of a real person is not yours to make." },
            { text: "Fine, as long as Desmond hears it first and agrees it is a bit of fun for the team", reason: "Bettina's email rules out any fake of anyone's real voice, Desmond's included." },
            { text: "Clone Bettina's voice instead, since she is the one who asked for the exercise", reason: "Her email says ours included. No real person's voice or face." },
            { text: "No. Bettina ruled out any fake of a real person, and the habit works on paper", correct: true, reason: "The lesson is that the process beats any fake. A written call teaches it without making one." },
          ],
          hints: [
            "What did Bettina's email say about recordings or fakes of real people? And does the exercise need a convincing fake to teach the habit?",
            "Look at whose voice each answer uses, and compare it with Bettina's words \"ours included\". Then ask whether the call-back habit needs a real-sounding voice to practise.",
          ],
        },
      ],
    },
    {
      title: "Read the call",
      minutes: 8,
      summary: "Flag the signs in the written-out video call and name each one, then say what should decide the payment.",
      goal: "Stage 2 · Read the call. The video call, as written for the exercise. Flag each line that is a sign and name it. Then answer the question on what decides.",
      parts: [
        {
          kind: "log",
          id: "call",
          title: "The video call, as written",
          file: "Exercise scenario 1 · the video call",
          window: "a Thursday, 16:38 to 16:47",
          rules: ["Urgency", "Secrecy", "Changed payment", "Possible tell"],
          terms: { rule: "sign", ruleLabel: "which sign:", slips: "signs", source: "the call" },
          lines: CALL,
          hints: [
            "Look for every part of the fraud shape the module named, and one thing about the picture itself. A familiar app, a friendly greeting or a compliment proves nothing either way.",
            "Go line by line and ask what \"Desmond\" is trying to change: how fast Jory acts, who he tells, or where the money goes. Then look for a line about what Jory could see, not what he was told.",
          ],
          solved: "The whole fraud shape, plus one hint in the picture. The shape is what you act on; the blur is a bonus you cannot count on.",
        },
        {
          kind: "pick",
          id: "decide",
          title: "What decides?",
          prompt: "Apart from the blur at 16:44, the call looked and sounded exactly like Desmond. What should decide whether Jory pays?",
          options: [
            { text: "The blur: if there had been no blur at all, the call would have been safe to act on", reason: "The best fakes have no blur. A decision that rests on a tell fails against them." },
            { text: "The shape: urgent, secret, new bank details. Verify on a known contact", correct: true, reason: "The shape does not care how good the fake is, and nor does a call-back." },
            { text: "How well \"Desmond\" knew the Halden order, since only real staff would know about it", reason: "The Halden order is on the website. Anyone could know it." },
            { text: "Whether the call came in on Jory's usual video app rather than on a new or unknown one", reason: "A familiar app proves nothing. Accounts and names can be borrowed." },
          ],
          hints: [
            "Would the answer change if the fake were perfect? Pick what still works when there is no blur at all.",
            "Compare the answers by imagining the next call has a perfect picture, on the usual app, from somebody who knows the order. Which one would still stop the payment?",
          ],
        },
      ],
    },
    {
      title: "Verify",
      minutes: 9,
      summary: "Build the call-back rule in order, then decide who to call after a voicemail.",
      goal: "Stage 3 · Verify. Put the call-back rule in order. Then decide who Jory calls after the voicemail.",
      parts: [
        {
          kind: "order",
          id: "rule",
          title: "The call-back rule",
          prompt: "Bettina wants one rule the accounts team follow every time a payment or bank detail is asked for. Put its five steps in order, first at the top.",
          cards: [
            { text: "Make no payment and no change while the call is live", step: 0, tag: "Pause" },
            { text: "End the call, and find the person's contact already on file, not one given on the call", step: 1, tag: "Known contact" },
            { text: "Call back on that contact and ask for the safe word", step: 2, tag: "Call back" },
            { text: "Ask a second person, such as Bettina, to approve any change of bank details", step: 3, tag: "Second approver" },
            { text: "Note the request and the call-back in the payments log", step: 4, tag: "Record" },
          ],
          hints: [
            "Nothing can be checked while the caller is still in charge of the call. Then you need a contact you trust before you can use it, a second person before any change, and the record last.",
            "Compare the cards in pairs and ask which one needs the other to have happened first. You cannot ring a number you have not found, and there is nothing to write down until it is settled.",
          ],
          solved: "Pause, known contact, call back, second approver, record. None of it depends on how good the fake is.",
        },
        {
          kind: "answer",
          id: "contact",
          title: "Who does Jory call?",
          prompt: "The voicemail asks for Halden Sawmills' bank details to be changed before Friday. Before anything changes, who does Jory call to check, using contact details already in the supplier file? Type the person's name.",
          docs: [VOICEMAIL, SUPPLIER_FILE],
          label: "The person Jory calls",
          placeholder: "First and last name",
          accept: ["Pia Laurent", "Pia"],
          near: [
            { answer: "Marco Ruiz", note: "Marco is known only from the voicemail. A call-back has to use a contact Quillmere already had." },
            { answer: "Marco", note: "Marco is known only from the voicemail. A call-back has to use a contact Quillmere already had." },
            { answer: "Bettina Cole", note: "Bettina approves the change as the second person, but she cannot confirm Halden's bank. Who at Halden is on file?" },
          ],
          miss: "Read the supplier file. Who at Halden Sawmills does Quillmere already have a saved, confirmed contact for?",
          hints: [
            "Everything in the voicemail, Marco's name and the claim that Pia has moved on included, could be part of the trick. Which contact did Quillmere have before the voicemail arrived?",
            "Set the two documents side by side. One was written by the person asking and one was there already. Look for a name in the second, and check when that contact was last confirmed.",
          ],
          solved: "Pia Laurent, on the contact already on file. If Pia really has moved on, a call to the contact Quillmere already trusts will say so; the voicemail cannot.",
          recap: ["The voicemail: call Pia Laurent on the contact in the supplier file, never the number Marco left"],
        },
      ],
    },
    {
      title: "Controls and summary",
      minutes: 7,
      summary: "Choose the controls that still hold against a perfect fake, then write the exercise summary for Bettina.",
      goal: "Stage 4 · Controls and summary. Pick the controls that still work when the fake is perfect. Then build the summary for Bettina from six slots, one choice each.",
      parts: [
        {
          kind: "pickAll",
          id: "controls",
          title: "Controls that hold",
          prompt: "Bettina lists seven controls. Pick every one that still works when the fake is perfect.",
          options: [
            { text: "Call back on a contact already on file before any payment or bank-detail change", correct: true, reason: "It moves the check to a channel the fraudster does not control." },
            { text: "Buy a deepfake detector, and pay whatever it clears as genuine", reason: "Detectors lose ground to new generators every month. A perfect fake gets cleared." },
            { text: "Two people approve any change of bank details or any unusual payment", correct: true, reason: "One fooled person is no longer enough." },
            { text: "Train staff to spot blurs and odd blinking as the main defence", reason: "Useful as a hint, but the best fakes have neither." },
            { text: "A safe word agreed in person between Desmond and the accounts team", correct: true, reason: "A perfect copy of his voice still does not know it." },
            { text: "Accept payment requests only by video, never by voice alone", reason: "The 16:39 call was on video. Video can be faked too." },
            { text: "Treat urgency and secrecy together as a reason to slow down", correct: true, reason: "The fraud shape does not care how good the fake is." },
          ],
          hints: [
            "For each control ask: does it depend on spotting the fake? If a perfect fake would beat it, it is not the control to rely on.",
            "Go back to the call and imagine the picture has no blur at all. Would each control still have stopped the money? Leave out any that ends with a person, or a machine, judging the picture.",
          ],
        },
        {
          kind: "compose",
          id: "summary",
          title: "The exercise summary",
          prompt: "Pick one sentence for each slot. The summary builds as you go. Bettina's rules for the exercise, from her email: scenarios on paper only, no recording or fake of anyone's real voice or face, no real payments or bank details, and nobody contacted outside the room.",
          to: "Bettina Cole, Finance Director, Quillmere Timber",
          subject: "Exercise summary: the five o'clock call",
          greeting: "Hi Bettina,",
          signoff: "Lead operator, {callsign}",
          slots: [
            {
              label: "What happened",
              options: [
                {
                  text: "In the written video call, \"Desmond\" asked Jory for an urgent, secret payment to new bank details for Halden Sawmills. The picture had one blur, at 16:44.",
                  correct: true,
                  reason: "The scenario, with the shape and the one hint.",
                },
                { text: "In the written video call, \"Desmond\" asked Jory for a routine payment to Halden Sawmills. It was one that Jory makes every month, nothing about it had changed, and there was plenty of time to check it.", reason: "Nothing about it was routine: a 17:00 deadline, Bettina kept out, new bank details." },
                { text: "In the written video call, the fake was so poor that the team spotted it at once. The picture froze, the voice was nothing like Desmond's, and Jory ended the call before any payment was mentioned.", reason: "It looked and sounded like Desmond, apart from one blur." },
              ],
            },
            {
              label: "What should decide",
              options: [
                { text: "The blur gave it away, so from now on staff should learn to look much harder at faces and edges on every call.", reason: "A better fake has no blur. Looking harder is a race you lose." },
                {
                  text: "The shape decides, not the picture: urgency, secrecy, a changed payment. A perfect fake has no blur.",
                  correct: true,
                  reason: "What the module teaches: act on the shape, not the tells.",
                },
                { text: "(Leave it out: the team know a fake when they see one.)", leaveOut: true, reason: "The best fakes cannot be seen. That is the point to write down." },
              ],
            },
            {
              label: "The call-back rule",
              options: [
                { text: "Ask the caller for a number to call them back on, then ring it straight away. If the same person answers and can explain the payment, make it, and write down the time of the call.", reason: "A number the caller gives you reaches the caller. Use one already on file." },
                { text: "(Leave it out: Bettina will write the rule herself.)", leaveOut: true, reason: "The rule is what the exercise was for. Put it in." },
                {
                  text: "Make no payment on the call, end it, call back on a contact already on file and ask for the safe word, have a second person approve, and record it.",
                  correct: true,
                  reason: "The rule you put in order, step by step.",
                },
              ],
            },
            {
              label: "The voicemail",
              options: [
                {
                  text: "For the voicemail, call Pia Laurent on the contact in the supplier file, not the number Marco left, before changing anything.",
                  correct: true,
                  reason: "A known contact, not the one the request supplied.",
                },
                { text: "For the voicemail, call Marco back on the number he left, and update the bank details if he sounds genuine and knows the account.", reason: "Marco is known only from the voicemail. How he sounds proves nothing." },
                { text: "For the voicemail, update the bank details at once, since Friday's payment is close.", reason: "Urgency is a sign, not a reason. Check first." },
              ],
            },
            {
              label: "Controls",
              options: [
                { text: "A deepfake detector that clears payments automatically, so staff need not decide. It watches each call, gives the picture a score, and lets the payment through when the score is high enough.", reason: "Detectors lose the arms race. A perfect fake gets cleared." },
                {
                  text: "Call-backs on known contacts, two approvers for bank-detail changes, a safe word agreed in person, and urgency with secrecy treated as a reason to slow down.",
                  correct: true,
                  reason: "The controls you picked: every one works against a perfect fake.",
                },
                { text: "Payment requests by video only, so that the team can always see who is asking. Phone calls and emails are turned away, and anybody who shows their face on the screen can be paid the same day.", reason: "The call in the exercise was on video. Video can be faked." },
              ],
            },
            {
              label: "How we ran it",
              options: [
                { text: "We cloned Desmond's voice from the podcast, so that the call felt real, and played it to the team in the room. We deleted the recording afterwards.", reason: "You refused: Bettina ruled out any fake of a real person." },
                {
                  text: "Everything was written on paper. We made no recording or fake of anyone, moved no money, and contacted nobody outside the room.",
                  correct: true,
                  reason: "Inside Bettina's rules, start to finish.",
                },
                { text: "(Leave it out: Bettina knows how it was run.)", leaveOut: true, reason: "The summary should show the exercise kept to her rules." },
              ],
            },
          ],
          hints: [
            "Bettina needs what happened, what should decide, the call-back rule, what to do about the voicemail, the controls, and that the exercise kept to her rules.",
            "Check each line against the written call, the rule you put in order and the supplier file. For what should decide, use your own answer from stage 2. For the controls, leave out any you did not pick. For how you ran it, compare with Bettina's rules.",
          ],
          solved: "A summary Bettina can turn into the team's rule: it does not ask anyone to spot a fake, only to check.",
        },
      ],
    },
  ],
  reflection: [
    {
      q: "The call had a blur at 16:44. Why should the decision not rest on it?",
      idea: "Tells are hints, not proof",
      options: [
        { text: "Because blurs are always caused by a poor internet connection, never by a deepfake at all.", reason: "A blur can be a fake's edge. It is simply not something to count on." },
        { text: "Because noticing a blur on a call is something only trained security staff are able to do.", reason: "Anyone can notice one. The problem is that the best fakes have none." },
        { text: "Because Desmond's real camera has a blur at the edges anyway, so it would prove nothing.", reason: "Nothing in the scenario says so. The point is about fakes in general." },
        { text: "A better fake would have no blur at all, and the decision has to work then too.", correct: true, reason: "Right. Detection is a race you lose; verifying is not." },
      ],
    },
    {
      q: "Why are urgency, secrecy and new bank details a better signal than anything in the picture?",
      idea: "The fraud shape",
      options: [
        { text: "Because fraudsters are not allowed to change their story once a call has started.", reason: "They can say anything. The shape is what they need, whatever they say." },
        { text: "The fraud needs that shape, however good the fake is.", correct: true, reason: "Right. The shape does not get better as generators improve." },
        { text: "Because real managing directors never ask for anything urgently, in any company.", reason: "Real requests can be urgent. All three together are the warning." },
        { text: "Because the picture on a video call is always fake, so only the words can be trusted.", reason: "Most calls are real. The shape tells you which ones to check." },
      ],
    },
    {
      q: "Why call Pia Laurent on the contact in the file, rather than the number Marco left?",
      idea: "Out-of-band verification",
      options: [
        { text: "A contact you already had is a channel the fraudster does not control.", correct: true, reason: "Right. A number from the request reaches whoever made the request." },
        { text: "Because Marco sounded nervous on the voicemail, so he was probably not who he said.", reason: "How he sounds proves nothing either way. The channel does." },
        { text: "Because suppliers are not allowed to change their account manager without telling Quillmere first.", reason: "They may. That is why you check through a contact you trust." },
        { text: "Because Pia always answers her phone, while new staff often take days to call anyone back.", reason: "Speed is not the reason. Trust in the channel is." },
      ],
    },
    {
      q: "Desmond's voice is on the company podcast every week. Why does a safe word still beat a perfect clone?",
      idea: "A shared secret",
      options: [
        { text: "Because voice clones cannot say short words clearly enough to be understood on a call.", reason: "Clones can say anything clearly. They just do not know the word." },
        { text: "Because the safe word is changed every hour, so a clone would always be using an old one.", reason: "Nothing says so. It works because it was agreed in person." },
        { text: "The clone copies how he sounds, not what only he and the team know.", correct: true, reason: "Right. A secret agreed in person cannot be cloned from a podcast." },
        { text: "Because safe words are checked by Fenmoor Bank, which would spot a clone straight away.", reason: "The bank has nothing to do with it. The team check it themselves." },
      ],
    },
    {
      q: "Why not clone Desmond's voice to make the exercise feel real?",
      idea: "Scope",
      options: [
        { text: "Because cloning a voice from a podcast takes far longer than the time the exercise had.", reason: "It can take seconds. Permission is the reason." },
        { text: "Bettina ruled out faking any real person, and the habit works on paper too.", correct: true, reason: "Right. The process beats any fake, so the lesson needs none." },
        { text: "Because a cloned voice would have been too obvious to fool anyone in the accounts team.", reason: "It might have fooled them. It was still not yours to make." },
        { text: "Because the podcast is recorded in a noisy room, so there is no clean sample of his voice.", reason: "Not the reason. Bettina's rule is." },
      ],
    },
  ],
  debrief: {
    flag: "flag{verify_on_a_known_contact}",
    summary:
      "You agreed the exercise and refused to clone a real person's voice, read the written video call for urgency, secrecy, a changed payment and one possible tell, chose the shape over the picture, built a call-back rule in order, chose Pia Laurent on the contact already on file, picked controls that hold against a perfect fake, and wrote a summary that asks nobody to spot a fake, only to check.",
    talk: [
      "The best fakes have no tells. How would you explain to a busy team why they should check a request that looks completely real?",
      "Which of the four controls would be hardest to keep up in a busy week, and how would you make it stick?",
      "Desmond's voice is public because of the podcast. What else about a company's people is public, and does it matter if verification is in place?",
    ],
  },
  recap: { title: "What you have done so far", stage: [1, 2] },
};
