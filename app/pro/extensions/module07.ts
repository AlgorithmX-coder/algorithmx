import type { ExtensionManifest } from "./types";

/* Module 7 Extension: "A week of lures". Nothing new is taught: all five
 * Module 7 topics (why people are the target, and why blame backfires; the
 * phishing family; the psychological levers; reading a suspicious email;
 * spotting, reporting and testing kindly) are used at once on one small
 * brewery. Marlow Valley Brewery is made up, and so is everyone in it and
 * its supplier. The learner reads the evidence on paper; nothing is sent or
 * clicked, and no lure is written.
 *
 * Fact table (every task, hint, reflection reason and the debrief draws only
 * on these, all of which are on screen):
 * - Marlow Valley Brewery: 20 people, a brewery and a taproom, selling to
 *   pubs. Its cans come from Brackwell Canning.
 * - This week: Kofi (taproom manager) had a text: parcel held, pay the
 *   redelivery fee in the next hour or it goes back. Finance had an email
 *   with the managing director's name: pay a new supplier, "I'm with the bank
 *   all day, so don't call". Reception had a call from "the bank's fraud
 *   team": fraud on the business account, it will be frozen, read out the
 *   code just texted. Rosa (head brewer) had an email praising her talk at
 *   the Ridings Beer Festival, with a "speaker pack" attachment. Everyone had
 *   "Dear user, your mailbox is full, sign in to keep your email".
 * - The Brackwell email to Ben (finance assistant): display name "Brackwell
 *   Canning Accounts"; address accounts@brackwe11canning.co.uk (the digit 1
 *   for the l's; Brackwell's real address ends brackwellcanning.co.uk); the
 *   invoice number and order match last month's real order; "View statement"
 *   leads, on hover, to a file-sharing site; "We have changed banks: please
 *   pay this and all future invoices to the new account below"; an attachment
 *   Statement.docm asks to "enable content"; signed by Jess Harper,
 *   Brackwell's real account manager. Ben did not pay, and stopped.
 * - Brackwell's phone number is in the supplier file. The IT contractor runs
 *   the report button.
 * - The managing director wants to run a phishing test next month. */

const module07Extension: ExtensionManifest = {
  module: 7,
  unit: "module-07-ext",
  title: "A week of lures",
  rowTitle: "Extension: a week of lures",
  rowSummary: "Name five lures that reached a small brewery in one week, inspect a fake supplier email line by line, put the response in order, plan a fair phishing test, and write a one-page briefing. Harder than the labs, and yours to keep.",
  minutes: 40,
  intro: "Module 7 was about the human layer: why people are the target, the whole phishing family, the levers a con pulls, how to read a suspicious email, and how to report and test without blame. Here you use all of it on one week of messages at a small brewery.",
  brief: {
    from: "From the managing director",
    initials: "MD",
    quote: "\"Ben in finance nearly paid a new bank account for our can supplier this week, and I am told the email that asked him came nowhere near Brackwell. Then I hear the bank rang reception, and someone sent an email in my name. Can you give me one page: what came in, how we spot the next one, and what we change?\"",
    note: "Marlow Valley Brewery is a made-up brewery of 20 people, built for this exercise, and so is its supplier. Everything happens on paper and in your browser: you read the messages, you do not click, send or write anything to anyone.",
  },
  notes: {
    file: "brewery-notes.txt \u00b7 your visit",
    place: "Marlow Valley Brewery",
    items: [
      { lead: "The brewery", text: "has 20 people, a brewery and a taproom, and sells to pubs. Its cans come from Brackwell Canning." },
      { lead: "Ben", text: "in finance did not pay the new account in the Brackwell email. He stopped and asked." },
      { lead: "Brackwell's phone number", text: "is in the supplier file. Its real email addresses end brackwellcanning.co.uk." },
      { lead: "The report button", text: "in everyone's email sends a message to the IT contractor, who can block a sender and warn whoever else received it." },
      { lead: "Next month", text: "the managing director wants to run a phishing test on staff." },
    ],
  },
  tasks: [
    {
      id: "lures",
      kind: "classify",
      title: "Name the lure",
      minutes: 9,
      summary: "Five messages reached the brewery this week. For each, name the kind of phishing, then the main lever it pulls.",
      label: "This week \u00b7 five messages",
      itemHead: "The message",
      fields: [
        {
          id: "kind",
          label: "Kind of phishing",
          name: "the kind of phishing",
          miss: "Not that kind. Ask how it arrived (email, call or text), and whether it was aimed at one person, a money-mover, or everyone.",
          options: [
            { id: "mass", label: "Mass phishing", short: "Mass phishing" },
            { id: "spear", label: "Spear phishing", short: "Spear phishing" },
            { id: "bec", label: "Whaling or business email compromise", short: "Whaling or BEC" },
            { id: "vish", label: "Vishing (by voice)", short: "Vishing" },
            { id: "smish", label: "Smishing (by text)", short: "Smishing" },
          ],
        },
        {
          id: "lever",
          label: "The main lever",
          name: "the lever",
          miss: "That lever is not the one doing the work here. Read the words: who is it claiming to be, and what feeling does it create?",
          options: [
            { id: "authority", label: "Authority", short: "Authority" },
            { id: "urgency", label: "Urgency or scarcity", short: "Urgency" },
            { id: "fear", label: "Fear", short: "Fear" },
            { id: "liking", label: "Liking and trust", short: "Liking and trust" },
          ],
        },
      ],
      items: [
        {
          id: "parcel",
          label: "A text to Kofi's phone",
          short: "Kofi's text",
          sheet: "A text about a held parcel",
          detail: "\"Your parcel could not be delivered. Pay the redelivery fee in the next hour, or it goes back.\"",
          accept: { kind: ["smish"], lever: ["urgency"] },
          why: "Phishing by text is smishing, and \"in the next hour, or it goes back\" is a ticking clock: urgency, so there is no time to stop and check.",
          notes: {
            kind: {
              mass: "It may well go to thousands, but it came by text message, which is smishing.",
              vish: "It came as a text, not a call.",
            },
            lever: {
              authority: "It claims no power over Kofi. What pushes him is the clock: the next hour.",
              fear: "There is a small loss threatened, but the work is done by the deadline: in the next hour.",
            },
          },
        },
        {
          id: "boss",
          label: "An email to finance in the managing director's name",
          short: "the managing director email",
          sheet: "An email in the managing director's name",
          detail: "\"I need you to pay this new supplier. I'm with the bank all day, so don't call.\"",
          accept: { kind: ["bec"], lever: ["authority"] },
          why: "Posing as the boss to get a payment made is business email compromise aimed at someone who moves money. The lever is authority, and \"don't call\" stops the check.",
          notes: {
            kind: {
              spear: "It is tailored, but it impersonates a senior person to move money: whaling or business email compromise.",
              mass: "It went to finance alone, posing as the boss, to get a payment made.",
            },
            lever: {
              urgency: "It sets no deadline. What it leans on is who it claims to be: the boss.",
              liking: "It is not friendly; it is an instruction from the boss. That is authority.",
            },
          },
        },
        {
          id: "call",
          label: "A call to reception",
          short: "the call",
          sheet: "A call from \"the bank's fraud team\"",
          detail: "\"This is your bank's fraud team. There has been fraud on the business account and it will be frozen. Read me the code we just texted.\"",
          accept: { kind: ["vish"], lever: ["fear", "authority"] },
          why: "Phishing by voice is vishing. It pulls two levers at once: the bank's authority, and the fear of fraud and a frozen account.",
          notes: {
            kind: {
              smish: "The code came by text, but the con is the phone call asking for it: vishing.",
              bec: "It is not an email, and it is not posing as the brewery's own boss or supplier. It is a call: vishing.",
            },
            lever: {
              urgency: "It names no deadline. It leans on fear of fraud, and on the bank's authority.",
              liking: "It is not friendly. It uses the bank's authority and the fear of a frozen account.",
            },
          },
        },
        {
          id: "talk",
          label: "An email to Rosa, the head brewer",
          short: "Rosa's email",
          sheet: "An email praising Rosa's festival talk",
          detail: "\"Loved your talk at the Ridings Beer Festival! The photos are in the attached speaker pack.\"",
          accept: { kind: ["spear"], lever: ["liking"] },
          why: "It names her real talk, so it was built from research about one person: spear phishing. The lever is liking: flattery, and a friendly face.",
          notes: {
            kind: {
              mass: "A generic message would not know about her talk. Research about one person makes it spear phishing.",
              bec: "It asks for no payment and poses as no boss or supplier. It is tailored to one person: spear phishing.",
            },
            lever: {
              authority: "Nobody claims power over her. It flatters her, which is liking.",
              urgency: "Nothing in it hurries her. It flatters her.",
            },
          },
        },
        {
          id: "mailbox",
          label: "An email to every member of staff",
          short: "the mailbox email",
          sheet: "\"Your mailbox is full\", to everyone",
          detail: "\"Dear user, your mailbox is full. Sign in to keep your email.\"",
          accept: { kind: ["mass"], lever: ["fear"] },
          why: "\"Dear user\" to everyone: generic mass phishing, easy to spot once you look. The lever is fear of losing your email.",
          notes: {
            kind: {
              spear: "\"Dear user\" knows nothing about anyone. It went to everyone: mass phishing.",
              bec: "It asks for no payment and poses as no boss or supplier.",
            },
            lever: {
              urgency: "It sets no deadline. It works on the fear of losing your email.",
              liking: "\"Dear user\" is not friendly or familiar. It works on fear of losing your email.",
            },
          },
        },
      ],
      stuck: {
        nudge: "For the kind, ask how it arrived and whom it was aimed at. For the lever, read its words: who does it claim to be, and what does it make you feel?",
        hint: "One came by text and one by phone. One knew about one person's talk, one went to everyone, and one posed as the boss to move money. The levers are a deadline, the boss, fraud and a frozen account, flattery, and losing your email.",
        why: "The channel changes but the trick does not. Naming the kind and the lever is what breaks their grip: the feeling a message creates is itself the warning sign.",
        answer: [
          "Kofi's text: smishing. Urgency",
          "The managing director email: business email compromise. Authority",
          "The call: vishing. Fear, and the bank's authority",
          "Rosa's email: spear phishing. Liking and trust",
          "The mailbox email: mass phishing. Fear",
        ],
      },
    },
    {
      id: "inspect",
      kind: "classify",
      title: "Inspect the Brackwell email",
      minutes: 6,
      summary: "The email Ben nearly acted on has seven features. For each, say whether it is a warning sign, not a warning sign by itself, or proof the email is genuine.",
      label: "The Brackwell email \u00b7 seven features",
      itemHead: "Feature",
      fields: [
        {
          id: "sign",
          label: "What it tells you",
          name: "what it tells you",
          miss: "Not quite. Ask: could an attacker easily copy or set this? And does it ask Ben to do something risky?",
          options: [
            { id: "warn", label: "A warning sign", short: "Warning sign" },
            { id: "notalone", label: "Not a warning sign by itself", short: "Not by itself" },
            { id: "proof", label: "Proof the email is genuine", short: "Proof it is genuine" },
          ],
        },
      ],
      items: [
        {
          id: "display",
          label: "The sender's name shows as \"Brackwell Canning Accounts\"",
          short: "the display name",
          sheet: "Display name \"Brackwell Canning Accounts\"",
          accept: { sign: ["notalone"] },
          why: "A display name is a label anyone can set. It is not a warning by itself, and it proves nothing: the real address underneath is what counts.",
          notes: {
            sign: {
              warn: "A matching name is not a warning in itself. But it proves nothing either, because anyone can set it.",
              proof: "Anyone can set a display name to anything. Read the real address underneath.",
            },
          },
        },
        {
          id: "address",
          label: "The real address is accounts@brackwe11canning.co.uk",
          short: "the real address",
          sheet: "The sender's real address, brackwe11canning.co.uk, a lookalike",
          detail: "Brackwell's real addresses end brackwellcanning.co.uk.",
          accept: { sign: ["warn"] },
          why: "A lookalike domain, made to pass a skim-read. Read the part after the @ character by character: it is not Brackwell's.",
          notes: {
            sign: {
              notalone: "Read it character by character: each l is the number 1. That is a lookalike domain, a clear warning sign.",
              proof: "It only looks like Brackwell's. Each l is the number 1.",
            },
          },
        },
        {
          id: "invoice",
          label: "The invoice number and order match last month's real order",
          short: "the matching invoice",
          sheet: "Invoice matching last month's real order",
          accept: { sign: ["notalone"] },
          why: "Real details can be copied from a real email or a compromised mailbox. Matching is not a warning, and it is not proof.",
          notes: {
            sign: {
              warn: "Matching details are not a warning in themselves. But they prove nothing, as real details are easy to copy.",
              proof: "Attackers copy real invoices. Matching details are exactly what a good fake has.",
            },
          },
        },
        {
          id: "link",
          label: "\"View statement\" leads, on hover, to a file-sharing site",
          short: "the link",
          sheet: "\"View statement\" leading to a file-sharing site",
          accept: { sign: ["warn"] },
          why: "The link text says one thing and the real destination is unrelated to Brackwell. That gap is a classic tell.",
          notes: {
            sign: {
              notalone: "The words say statement; the destination is an unrelated file-sharing site. That mismatch is a warning sign.",
              proof: "Where a link really goes is what counts, and this one goes nowhere near Brackwell.",
            },
          },
        },
        {
          id: "request",
          label: "\"We have changed banks: please pay this and all future invoices to the new account below\"",
          short: "the request",
          sheet: "The request to pay a new bank account",
          accept: { sign: ["warn"] },
          why: "A change of bank details is the point of the attack. However genuine the rest looks, this request alone means: verify by phone first.",
          notes: {
            sign: {
              notalone: "A request to change bank details is the strongest warning of all, whatever else the email looks like.",
              proof: "Changed bank details are exactly what business email compromise asks for.",
            },
          },
        },
        {
          id: "attach",
          label: "An attachment, Statement.docm, asks you to \"enable content\"",
          short: "the attachment",
          sheet: "Statement.docm asking to \"enable content\"",
          accept: { sign: ["warn"] },
          why: "An unexpected attachment that asks you to enable content is a well-worn way to deliver malware. Do not open it.",
          notes: {
            sign: {
              notalone: "Being asked to enable content in an unexpected attachment is a known malware trick: a warning sign.",
              proof: "A real statement does not need you to enable content to read it.",
            },
          },
        },
        {
          id: "signed",
          label: "It is signed by Jess Harper, Brackwell's real account manager",
          short: "the signature",
          sheet: "Signed by Brackwell's real account manager",
          accept: { sign: ["notalone"] },
          why: "A real name is easy to find and copy. It is not a warning, but it proves nothing about who sent the email.",
          notes: {
            sign: {
              warn: "A real name is not a warning in itself. It simply proves nothing, as anyone can type it.",
              proof: "Anyone can type a real person's name at the bottom of an email.",
            },
          },
        },
      ],
      stuck: {
        nudge: "Ask of each feature: could an attacker easily copy or set this? If so, it proves nothing. Then ask: does it hide where the email is from, or ask for something risky?",
        hint: "Three features are easy to copy and prove nothing: the name shown, the matching invoice and the signature. The other four are warning signs: the address, the link, the request and the attachment. Nothing here is proof.",
        why: "Check the real sender, where links really go and what attachments ask, but above all suspect the request. Looking genuine is exactly what a good fake does.",
        answer: [
          "The display name: not a warning sign by itself",
          "The real address: a warning sign (a lookalike)",
          "The matching invoice: not a warning sign by itself",
          "The link: a warning sign",
          "The request to change banks: a warning sign",
          "The attachment: a warning sign",
          "The signature: not a warning sign by itself",
        ],
      },
    },
    {
      id: "drill",
      kind: "chain",
      title: "Handle it the right way",
      minutes: 6,
      summary: "Put in order what should happen now that Ben has stopped. Then use the order to answer one question.",
      orderLabel: "After Ben stopped \u00b7 first step at the top",
      steps: [
        { id: "leave", label: "Do not click the link, open the attachment or reply" },
        { id: "phone", label: "Phone Brackwell on the number in the supplier file, not one in the email" },
        { id: "report", label: "Report the email with the report button" },
        { id: "warn", label: "The IT contractor blocks the sender and warns everyone else who received it" },
        { id: "thank", label: "Tell all staff what the fake looked like, and thank Ben by name for stopping" },
      ],
      /* Ben has not paid, so checking and reporting can come in either order. */
      also: [
        ["leave", "report", "phone", "warn", "thank"],
        ["leave", "report", "warn", "phone", "thank"],
      ],
      start: ["report", "thank", "leave", "warn", "phone"],
      pick: {
        question: "Using the order above: which step protects the most people at the brewery, not only Ben?",
        noun: "step",
        cue: "pick the step that protects the most people",
        wrongLine: "protects Ben or the payment, but not everyone else",
        answer: "report",
        options: [
          { id: "leave", label: "Not clicking: it keeps Ben's own PC and account safe", reason: "That protects Ben. Anyone else who received the same email is still exposed." },
          { id: "phone", label: "Phoning Brackwell: it stops the money going to the attacker", reason: "That protects the payment. It does nothing for anyone else who received the email." },
          { id: "report", label: "Reporting it: the team can block it and warn everyone", reason: "Right. One report lets the IT contractor block the sender and warn everyone who received it. Reporting beats catching." },
          { id: "delete", label: "Deleting it: once it is gone, it cannot fool anybody", reason: "Deleting it is not one of the steps, and it hides the email from the people who could warn everyone else." },
        ],
      },
      stuck: {
        nudge: "Start with what Ben must not do with the email in front of him. Then: how does he find out the truth, and who else needs to know?",
        hint: "Leave it alone, then check with Brackwell on the number you already hold and report it, in either order. Reporting lets the IT contractor block and warn. Last, tell everyone and thank Ben. For the question, ask which step reaches people other than Ben.",
        why: "The drill is simple: do not click or reply, verify through a trusted channel, report. Verifying protects you; reporting protects everyone else.",
        answer: [
          "Do not click the link, open the attachment or reply",
          "Phone Brackwell on the number in the supplier file",
          "Report the email with the report button (before or after the phone call: both are right)",
          "The IT contractor blocks the sender and warns everyone else",
          "Tell all staff what the fake looked like, and thank Ben",
          "The step: reporting it, so the team can block it and warn everyone",
        ],
      },
    },
    {
      id: "test",
      kind: "classify",
      title: "Plan a fair phishing test",
      minutes: 7,
      summary: "The managing director has six ideas for next month's phishing test. For each, say whether to run it like that, then why.",
      label: "Next month's test \u00b7 six ideas",
      itemHead: "The idea",
      fields: [
        {
          id: "run",
          label: "Run it like that?",
          name: "whether to run it like that",
          miss: "Not quite. Ask: would staff come away thinking it is safe to report, or that a mistake gets punished?",
          options: [
            { id: "yes", label: "Yes, run it like that", short: "Yes" },
            { id: "no", label: "No: change it first", short: "No, change it" },
          ],
        },
        {
          id: "why",
          label: "Why",
          name: "why",
          miss: "That is not the reason for this one. Ask whether it is sanctioned and internal, whether it teaches or punishes, and whose systems it reaches.",
          options: [
            { id: "sanctioned", label: "It is signed off, and stays on the brewery's own systems", short: "Signed off, internal" },
            { id: "teaches", label: "It teaches and thanks people, without blame", short: "Teaches without blame" },
            { id: "punishes", label: "It shames or punishes, so people will hide mistakes", short: "Punishes, so clicks get hidden" },
            { id: "beyond", label: "It reaches beyond what the brewery controls", short: "Reaches beyond the brewery" },
          ],
        },
      ],
      items: [
        {
          id: "signoff",
          label: "The managing director signs it off, and the IT contractor sends it to work email only",
          short: "the sign-off",
          sheet: "Signed off, sent to work email only",
          accept: { run: ["yes"], why: ["sanctioned"] },
          why: "A test is acceptable because it is sanctioned and internal, the same authorisation line as Module 5.",
          notes: {
            run: { no: "Look at who has agreed to it, and whose email it goes to. Is anything here left to change?" },
            why: {
              teaches: "It may well teach, but what makes this idea right is that it is signed off and internal.",
              punishes: "Nothing here punishes anyone. It is signed off, and stays on work email.",
              beyond: "Work email is the brewery's own system. That is the point.",
            },
          },
        },
        {
          id: "newsletter",
          label: "Name everyone who clicks in the staff newsletter",
          short: "the newsletter",
          sheet: "Naming everyone who clicks",
          accept: { run: ["no"], why: ["punishes"] },
          why: "Shaming people teaches them to hide clicks, which is the opposite of what the test is for.",
          notes: {
            run: { yes: "Naming people shames them. Next time a real click happens, they will hide it." },
            why: {
              sanctioned: "Being signed off does not make shaming people fair.",
              teaches: "It does not teach: it shames. People learn to hide mistakes.",
              beyond: "The newsletter is internal. The trouble is the shaming.",
            },
          },
        },
        {
          id: "personal",
          label: "Send the mock email to staff's personal email addresses too",
          short: "personal email",
          sheet: "Sending it to personal email too",
          accept: { run: ["no"], why: ["beyond"] },
          why: "Personal accounts are not the brewery's to test. A sanctioned test stays on the systems the brewery controls.",
          notes: {
            run: { yes: "Staff's personal email is not the brewery's to test, whoever signs it off." },
            why: {
              sanctioned: "The managing director can sign off work systems, not staff's personal accounts.",
              teaches: "It might teach, but personal accounts are not the brewery's to test.",
              punishes: "It does not punish anyone. The trouble is whose accounts it reaches.",
            },
          },
        },
        {
          id: "page",
          label: "Anyone who clicks sees a short, friendly page showing the tells they missed",
          short: "the friendly page",
          sheet: "A friendly page for anyone who clicks",
          accept: { run: ["yes"], why: ["teaches"] },
          why: "Immediate, supportive training at the moment of the mistake: the test teaches, and nobody is shamed.",
          notes: {
            why: {
              sanctioned: "It does need sign-off, but what makes this idea good is that it teaches without blame.",
              punishes: "A friendly page punishes nobody. It teaches.",
              beyond: "It shows on the brewery's own test. Nothing goes beyond it.",
            },
          },
        },
        {
          id: "holiday",
          label: "Take a day's holiday from anyone who clicks twice",
          short: "the holiday rule",
          sheet: "A day's holiday taken for two clicks",
          accept: { run: ["no"], why: ["punishes"] },
          why: "Punishing a mistake drives it underground. A real click hidden for fear of losing holiday is the one that becomes a breach.",
          notes: {
            run: { yes: "Punishing people for a mistake teaches them to hide the next one." },
            why: {
              sanctioned: "Signing it off does not make punishing a mistake fair.",
              teaches: "It does not teach: it punishes. People learn to hide clicks.",
              beyond: "It stays inside the brewery. The trouble is the punishment.",
            },
          },
        },
        {
          id: "reports",
          label: "Count how many people report the mock email, and thank them",
          short: "counting reports",
          sheet: "Counting and thanking reports",
          accept: { run: ["yes"], why: ["teaches"] },
          why: "Reporting is the habit the test is for. Counting and thanking reports, not only clicks, builds it.",
          notes: {
            why: {
              sanctioned: "It does need sign-off, but what makes this idea good is that it rewards reporting.",
              punishes: "Thanking people punishes nobody.",
              beyond: "It counts reports inside the brewery's own email.",
            },
          },
        },
      ],
      stuck: {
        nudge: "Ask of each idea: after the test, would staff feel it is safe to report, or that a mistake gets punished? And does it stay on the brewery's own systems?",
        hint: "Three ideas are fine: one because it is signed off and internal, two because they teach and thank. Two shame or punish. One reaches accounts that are not the brewery's.",
        why: "A phishing test is legitimate only because it is sanctioned, internal and consented. Done kindly it builds a reporting habit; done cruelly it destroys one.",
        answer: [
          "The sign-off: yes. It is signed off, and stays on the brewery's own systems",
          "The newsletter: no. It shames, so people will hide mistakes",
          "Personal email: no. It reaches beyond what the brewery controls",
          "The friendly page: yes. It teaches without blame",
          "The holiday rule: no. It punishes, so people will hide mistakes",
          "Counting reports: yes. It teaches and thanks people",
        ],
      },
    },
    {
      id: "write",
      kind: "write",
      title: "Write it for the managing director",
      minutes: 7,
      summary: "Your answers become a one-page briefing. You write the two-sentence opening in plain English, then compare it with a model answer.",
      prompt: "Write the two-sentence opening of your briefing for the managing director: the most serious problem in plain English, and what to do first.",
      placeholder: "The most serious problem is...",
      minWords: 20,
      mention: {
        anyOf: ["brackwell", "ben", "bank", "invoice", "supplier", "payment", "account", "kofi", "rosa", "reception", "call", "text", "report", "phishing", "lookalike", "address", "attachment", "test", "managing director"],
        hint: "name the problem in the brewery's own terms: such as the Brackwell email, the new bank account or the call to reception",
      },
      model: "The most serious problem is an email made to look like Brackwell's, asking us to pay this and every future invoice into a new bank account; Ben stopped, but the next person might not. Today we phone Brackwell on the number in our supplier file and report the email, and from now on any change of bank details is checked by phone before anyone pays.",
      checks: [
        { id: "top", label: "Names the fake Brackwell email or the new bank account as the most serious problem", match: [/brackwell|\b(bank|new|different|changed)\b[^.]{0,12}\b(accounts?|details)\b|\bfake\b[^.]{0,20}\b(supplier|e ?mail|invoice)|\binvoices?\b/] },
        { id: "first", label: "Says what to do first", match: [/\b(phon(e|es|ing)|ring|call(ing)?|report(ing)?|check(ing)?|contact(ing)?|speak to|talk to|block(ing)?)\b/] },
        { id: "next", label: "Says how future payment changes will be checked", match: [/\b(from now on|in future|going forward|next time|whenever|always|never|until|unless|without|before (anyone|anybody|someone|we|you|any|a|the|paying|making|changing|money)|(any|every|each|all|no)( \w+)? (changes?|bank|accounts?|requests?|payments?|supplier))\b[^.]*\b(phon|ring|call|check|verif|confirm|speak|talk|ask)\w*|\b(phon|ring|call|check|verif|confirm|speak|talk|ask)\w*[^.]*\b(from now on|in future|going forward|next time|whenever|always|before (anyone|anybody|someone|we|you|any|a|the|paying|making|changing|money)|(any|every|each)( \w+)? (changes?|requests?|payments?))\b/] },
      ],
      stuck: {
        nudge: "Write it for someone who has never heard the word phishing. What nearly cost the brewery money, and what would it do today?",
        hint: "Lead with the email that asked for a new bank account, and why it matters even though Ben stopped. Then say how it gets checked today, and the rule from now on.",
        why: "A managing director reads the first two sentences and decides. The problem that nearly cost money, and the first action, belong in them, in plain words.",
        answer: [
          "The most serious problem is an email made to look like Brackwell's, asking us to pay this and every future invoice into a new bank account; Ben stopped, but the next person might not.",
          "Today we phone Brackwell on the number in our supplier file and report the email, and from now on any change of bank details is checked by phone before anyone pays.",
        ],
      },
    },
  ],
  reflectionMinutes: 5,
  reflection: [
    {
      id: "q1",
      topic: { id: "m7t1", title: "Why humans are the target" },
      question: "The order in task 3 ends by thanking Ben by name in front of all staff. Why thank him, rather than warn him?",
      options: [
        { id: "a", label: "Thanking people keeps reports coming; blame makes them hide", reason: "Right. These cons exploit good qualities, not stupidity. Blame drives the next mistake underground; thanks keeps it in the open." },
        { id: "b", label: "Ben is new, and new staff cannot be expected to know any better", reason: "Nothing says Ben is new, and anyone can be fooled. Thanks is for stopping and asking, which anyone can do." },
        { id: "c", label: "It saves the managing director from having to explain the rules", reason: "The rules still need explaining. Thanking Ben is about keeping reports coming." },
        { id: "d", label: "The email was so good that nobody could ever have spotted it", reason: "It had four warning signs. People can be fooled anyway, which is why reporting must feel safe." },
      ],
      answer: "a",
    },
    {
      id: "q2",
      topic: { id: "m7t2", title: "The phishing family" },
      question: "The email in the managing director's name carried no attachment and no link. Why is it still the dangerous kind?",
      options: [
        { id: "a", label: "Emails with no link or attachment cannot be blocked at all", reason: "Some can be filtered. The real point is that there is nothing technical to catch, so the defence is process." },
        { id: "b", label: "It needs no malware: a believable request is the whole attack", reason: "Right. Business email compromise is quiet and often carries nothing to detect. A convincing request and a payment are all it needs." },
        { id: "c", label: "The managing director's own account must have been taken over", reason: "Nothing says so: anyone can put a name on an email. And either way, the defence is to check by phone." },
        { id: "d", label: "Messages with no attachment are always sent by people inside", reason: "Nothing points inside. It came from outside, posing as the boss." },
      ],
      answer: "b",
    },
    {
      id: "q3",
      topic: { id: "m7t3", title: "The psychology of the con" },
      question: "The caller from \"the bank's fraud team\" sounded calm and professional. What should reception have noticed?",
      options: [
        { id: "a", label: "A real bank always calls from a withheld number", reason: "Caller ID can be faked, so a number proves nothing either way. The pressure is the tell." },
        { id: "b", label: "Calm voices are a sign of a professional scammer", reason: "A calm voice proves nothing either way. What matters is what the call made reception feel, and what it asked for." },
        { id: "c", label: "The fear of a frozen account, and a request for a code", reason: "Right. The feeling is the warning sign: fear and the bank's authority, pushing reception to act before thinking. Hang up and call the bank on a number you already hold." },
        { id: "d", label: "Banks are not allowed to phone business customers", reason: "Banks do phone customers. The warning is the pressure and the request for a code." },
      ],
      answer: "c",
    },
    {
      id: "q4",
      topic: { id: "m7t4", title: "Reading a suspicious email" },
      question: "The Brackwell invoice matched last month's real order, and it was signed by the real account manager. Why phone Brackwell anyway?",
      options: [
        { id: "a", label: "Ben should phone every supplier before paying any invoice", reason: "Not every invoice: a change of bank details is what needs the phone call, because it is what the attack wants." },
        { id: "b", label: "The address after the @ was the only thing worth checking", reason: "The address was a warning, but the request alone would be enough to check, even from a perfect address." },
        { id: "c", label: "Phoning is quicker than reading the email carefully", reason: "It is not about speed. A change of bank details gets checked by phone however carefully the email was read." },
        { id: "d", label: "Real details are easy to copy; a change of bank details is the risk", reason: "Right. Looking genuine is what a good fake does. Suspect the request: a new bank account is checked on a number you already hold." },
      ],
      answer: "d",
    },
    {
      id: "q5",
      topic: { id: "m7t5", title: "Spot, report, and test" },
      question: "Why does the plan count how many people report the mock email, and not only who clicks?",
      options: [
        { id: "a", label: "Reporting is the habit that protects everyone, so it is measured", reason: "Right. One report lets the team block and warn everyone. A test that counts and thanks reports builds the habit that matters." },
        { id: "b", label: "Counting reports makes the click rate look better than it is", reason: "The click rate is still counted. Reports are counted because reporting is the habit the test is for." },
        { id: "c", label: "Staff who report should be paid extra for each one they send", reason: "Nothing in the plan pays anyone. Thanking people is what keeps reports coming." },
        { id: "d", label: "Reports show who to name in the newsletter next month", reason: "Naming people is what the plan rules out. Reports are counted to build the habit, not to single anyone out." },
      ],
      answer: "a",
    },
  ],
  deliverable: {
    title: "Marlow Valley Brewery: a week of lures",
    subtitle: "For the managing director \u00b7 practice exercise \u00b7 Cyber Pro Module 7 Extension",
    fileName: "marlow-valley-phishing-briefing",
    heading: "A one-page phishing briefing, written by you",
    sections: [
      {
        heading: "The fake Brackwell email, and how we spot the next one",
        top: true,
        lines: [
          "It asked us to pay this and every future invoice into a new bank account. Ben stopped, and paid nothing.",
          { from: "inspect", field: "sign", keep: ["warn"], group: true, lead: "The warning signs" },
        ],
      },
    ],
    tables: [
      { from: "lures", heading: "What came in this week", given: [["The fake Brackwell email to Ben: the most serious", "Whaling or BEC", "Liking and trust"]] },
      { from: "test", heading: "How we run next month's test" },
    ],
    opening: "write",
    topCheck: "top",
    topNote: {
      met: "Your opening names the same most serious problem as the model answer: the fake Brackwell email asking for a new bank account.",
      missed: "The model answer leads with the fake Brackwell email asking for a new bank account, which nearly cost the brewery money: compare your opening with it.",
    },
    notes: [
      "Any change of bank details is checked by phone, on a number we already hold, before anyone pays.",
      "Read the real address and where links go, and treat surprise attachments with suspicion.",
      "Report anything odd with the report button: we thank reports, and never blame a mistake.",
    ],
  },
  doneLine: "It is another piece of evidence for the portfolio you assemble in Module 21.",
};

export default module07Extension;
