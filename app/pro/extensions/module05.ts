import type { ExtensionManifest } from "./types";

/* Module 5 Extension: "Before Monday's test". Nothing new is taught: all
 * five Module 5 topics (the Computer Misuse Act; UK GDPR and personal data;
 * authorisation and scope; responsible disclosure; writing up findings, most
 * serious first) are used at once on one small garden centre. Fernhill Garden
 * Centre is made up, and so is everyone in it. The learner reads the evidence
 * on paper; nothing is tested.
 *
 * Fact table (every task, hint, reflection reason and the debrief draws only
 * on these, all of which are on screen):
 * - A security company Fernhill has hired starts testing on Monday. The owner
 *   signed its scope letter: the online shop and its staff login page,
 *   Monday 9am to Wednesday 5pm, and the stockroom back door after closing on
 *   Tuesday. Prove each flaw is real; never take customer data.
 * - Fernhill owns its building on Millbrook Retail Park. The retail park's
 *   night security patrol answers every alarm; nobody has told it about the
 *   test.
 * - The tills run on Ledgerline's cloud system, which Ledgerline (the till
 *   supplier) owns and runs; Fernhill pays to use it. Not in the letter.
 * - The office Wi-Fi is Fernhill's own; its password is the garden centre's
 *   name, which the tester noticed. Not in the letter.
 * - Greenway Couriers delivers the online orders. On Thursday Priya, who runs
 *   the online shop, viewed the page source of the tracking page for one
 *   Fernhill order and saw other customers' details: names and delivery
 *   addresses, mobile numbers, two delivery notes (a wheelchair; a side gate
 *   and a dog), and a line "Van 2: 23 drops today". Some are on other Fernhill
 *   orders, so Fernhill checks its own duty to tell the ICO too. She took one
 *   screenshot.
 *   Greenway's website has a security.txt file naming a security contact.
 * - Staff: Tom tried two guessed passwords on the old website company's staff
 *   login (neither worked). Sanjay scanned Fernhill's own office network after
 *   the owner asked by email. Gemma signed in to the old manager's personal
 *   webmail with a password he once gave her, without asking. Owen typed a
 *   test into a rival's address bar, thinking the site a scam. Priya viewed
 *   the tracking page's source. */

const module05Extension: ExtensionManifest = {
  module: 5,
  unit: "module-05-ext",
  title: "Before Monday's test",
  rowTitle: "Extension: before Monday's test",
  rowSummary: "Sort what a garden centre's staff did under the Computer Misuse Act, draw the line for a hired tester, report a leak the right way, and write a one-page check. Harder than the labs, and yours to keep.",
  minutes: 40,
  intro: "Module 5 drew the line the whole profession lives on: the Computer Misuse Act, data protection, authorisation and scope, responsible disclosure, and writing up what you found. Here you use all of it at one garden centre, the week before a hired tester arrives.",
  brief: {
    from: "From the owner",
    initials: "FG",
    quote: "\"A security company starts testing our online shop on Monday. Then Priya found other customers' details on our courier's tracking page, and I hear some of the staff have been having a go at websites. Before Monday, can you give me one page: what the tester may touch, what our staff must stop, and what we do about the courier?\"",
    note: "Fernhill Garden Centre is a made-up garden centre of eleven people, with a caf\u00e9 and an online shop, built for this exercise. Everything happens on paper and in your browser: you read the evidence, you do not test anything.",
  },
  notes: {
    file: "fernhill-notes.txt \u00b7 your visit",
    place: "Fernhill Garden Centre",
    items: [
      { lead: "The test", text: "starts on Monday. The owner signed the security company's scope letter: the online shop and its staff login page, Monday 9am to Wednesday 5pm, and the stockroom back door after closing on Tuesday. Prove each flaw is real; never take customer data." },
      { lead: "The building", text: "is Fernhill's own, on Millbrook Retail Park. The retail park's night security patrol answers every alarm, and nobody has told it about the test." },
      { lead: "The tills", text: "run on Ledgerline's cloud system. Ledgerline, the till supplier, owns and runs it; Fernhill pays to use it." },
      { lead: "The office Wi-Fi", text: "is Fernhill's own. On a visit, the tester noticed its password is the garden centre's name." },
      { lead: "The courier", text: ": Greenway Couriers delivers the online orders. On Thursday Priya, who runs the online shop, viewed the page source of the tracking page for one Fernhill order and saw other customers' details in it, some of them on other Fernhill orders. She took one screenshot. Greenway's website has a security.txt file naming a security contact." },
    ],
  },
  tasks: [
    {
      id: "staff",
      kind: "classify",
      title: "Lawful, or an offence?",
      minutes: 8,
      summary: "Five things people at Fernhill did. For each, say where it stands under the Computer Misuse Act, then what should happen now.",
      label: "Five things staff did",
      itemHead: "What happened",
      fields: [
        {
          id: "stand",
          label: "Where it stands",
          name: "where it stands",
          miss: "Not quite. Ask first: did they have permission for this? Harm, skill and good reasons do not decide it.",
          options: [
            { id: "lawful", label: "Lawful: it was allowed", short: "Lawful" },
            { id: "access", label: "An offence: trying to get in without permission", short: "Offence: no permission" },
            { id: "noharm", label: "Lawful, because nothing was harmed or changed", short: "Lawful, no harm done" },
            { id: "tool", label: "An offence, because of the tool that was used", short: "Offence: the tool" },
          ],
        },
        {
          id: "now",
          label: "What should happen now",
          name: "what should happen now",
          miss: "That does not fit what happened. Ask what this person wanted, and who could give it to them or fix it.",
          options: [
            { id: "after", label: "Tell the owner afterwards, so it is on record", short: "Tell the owner afterwards" },
            { id: "ask", label: "Ask whoever runs that system or account, in writing", short: "Ask its owner, in writing" },
            { id: "keep", label: "Nothing to change: keep the owner's request on file", short: "Nothing: keep the request" },
            { id: "report", label: "Pass the worry on, and never test it yourself", short: "Pass the worry on" },
          ],
        },
      ],
      items: [
        {
          id: "tom",
          label: "Tom tried two guessed passwords",
          short: "Tom",
          sheet: "Tom: two guessed passwords on the old web company's staff login",
          detail: "Tom, who helps with the accounts, thought Fernhill's old website company still had its photos. He tried two guessed passwords on that company's staff login page. Neither worked.",
          accept: { stand: ["access"], now: ["ask"] },
          why: "The attempt is the offence, even though neither password worked and he meant no harm. He asks the web company for the photos, in writing.",
          notes: {
            stand: {
              lawful: "Nobody allowed Tom to sign in to the web company's staff login. It is their system, not Fernhill's.",
              noharm: "Nothing was harmed and neither password worked, but trying to get in without permission is an offence on its own.",
              tool: "No tool was involved: he typed two guesses. What makes it an offence is that he had no permission.",
            },
            now: {
              after: "Telling the owner afterwards does not make it allowed, and the owner cannot give permission for the web company's system anyway.",
              keep: "There is no request to keep: nobody asked or allowed him to do it.",
              report: "Tom has no worry to pass on. He wants the photos, so he asks the web company for them.",
            },
          },
        },
        {
          id: "scan",
          label: "Sanjay scanned the office network",
          short: "Sanjay",
          sheet: "Sanjay: a scan of Fernhill's own office network",
          detail: "Sanjay, the part-time IT helper, scanned Fernhill's own office network last month. The owner had asked him to, by email.",
          accept: { stand: ["lawful"], now: ["keep"] },
          why: "Fernhill's own network, and the owner who controls it asked in writing: that is authorisation. Keeping the email with the scan notes shows it.",
          notes: {
            stand: {
              access: "He had permission: the owner, who controls the network, asked him to by email.",
              noharm: "It is lawful, but not because nothing was harmed: a harmless scan of someone else's network would still need permission. It is lawful because he was asked.",
              tool: "Owning and using a scanning tool on a system you are allowed to test is fine. The law targets criminal purpose, not the tool.",
            },
            now: {
              after: "The owner already knew: the email asking him came first. That is the right order.",
              ask: "He already has it: the owner runs the network and asked him by email.",
              report: "There is no worry to pass on: the scan was asked for, and lawful.",
            },
          },
        },
        {
          id: "gemma",
          label: "Gemma signed in to the old manager's webmail",
          short: "Gemma",
          sheet: "Gemma: the old manager's personal webmail",
          detail: "Gemma, the caf\u00e9 supervisor, signed in to the old manager's personal webmail with a password he once gave her, to find a supplier's phone number. She did not ask him first.",
          accept: { stand: ["access"], now: ["ask"] },
          why: "Being given a password once is not permission to use it now. She asks him for the number, in writing, instead.",
          notes: {
            stand: {
              lawful: "Nobody allowed this sign-in. Being given a password once is not permission to use it whenever she likes.",
              noharm: "She changed nothing, but signing in to someone's account without permission is the offence, harm or not.",
              tool: "No tool was used. Signing in to his account without asking is what makes it an offence.",
            },
            now: {
              after: "Telling the owner afterwards does not make it allowed, and it is not the owner's account to allow: it is his.",
              keep: "Nobody asked or allowed her to do it, so there is no request to keep.",
              report: "Gemma has no worry to pass on. She wants a phone number, so she asks him for it.",
            },
          },
        },
        {
          id: "owen",
          label: "Owen tested a rival's website",
          short: "Owen",
          sheet: "Owen: a test typed into a rival's website",
          detail: "Owen, a weekend assistant, thought a rival's 'half-price plants' website looked like a scam, so he typed a test into its address bar to see how it reacted.",
          accept: { stand: ["access"], now: ["report"] },
          why: "A test on a site nobody gave him permission to touch is an attempt at unauthorised access, whatever the reason. He passes his worry on, and never tests it himself.",
          notes: {
            stand: {
              lawful: "Nobody allowed Owen to test the rival's site. Suspecting a scam gives no permission.",
              noharm: "Nothing broke, but the Act asks first whether he had permission, not whether harm was done. Daniel Cuthbert caused no harm either.",
              tool: "He only typed into the address bar. The offence is testing without permission, not the tool.",
            },
            now: {
              after: "Telling the owner afterwards does not make it allowed: the site is not Fernhill's.",
              ask: "Owen wants nothing from the rival's site, and a scam site would hardly answer honestly. He passes his worry on instead.",
              keep: "There is no request to keep: nobody asked him to do it.",
            },
          },
        },
        {
          id: "priya",
          label: "Priya viewed the page source",
          short: "Priya",
          sheet: "Priya: the page source of Greenway's tracking page",
          detail: "Priya, who runs the online shop, opened the tracking page Greenway sent for one Fernhill order and viewed its page source, as any browser lets you. Other customers' details were in it.",
          accept: { stand: ["lawful"], now: ["report"] },
          why: "Viewing the source of a page you were sent is not hacking. She stops at what she saw, and reports it to Greenway rather than looking further.",
          notes: {
            stand: {
              access: "She opened a tracking page she was sent, for Fernhill's own order, and viewed its source, which any browser shows. That is not getting in without permission.",
              noharm: "It is lawful, but not because nothing was harmed: viewing a page Greenway sent her is allowed. What decides it is permission, not harm.",
              tool: "Viewing page source is part of every browser, not a hacking tool, and a tool would not decide it anyway.",
            },
            now: {
              after: "The owner should know, but the people who can fix it are at Greenway. The worry goes to them.",
              ask: "She needs nothing from Greenway's system. What she has is a worry to pass on, privately.",
              keep: "Something has to change: customers' details are showing on Greenway's page, and Greenway needs to know.",
            },
          },
        },
      ],
      stuck: {
        nudge: "Take one person at a time and ask one question first: did anyone with the right to say yes allow this? Then ask what the person actually wanted.",
        hint: "Two of the five were allowed: one was asked for by email, one only viewed a page they were sent. The other three had no permission, however harmless or well meant. Those who wanted something ask for it; those with a worry pass it on.",
        why: "The Computer Misuse Act turns on authorisation, not on harm, skill or good reasons. The lawful route is always to ask whoever runs the system, or to report the worry, never to test it yourself.",
        answer: [
          "Tom: an offence, trying to get in without permission. Ask the web company, in writing",
          "Sanjay: lawful, it was allowed. Nothing to change: keep the owner's email on file",
          "Gemma: an offence, trying to get in without permission. Ask him, in writing",
          "Owen: an offence, trying to get in without permission. Pass the worry on, never test it",
          "Priya: lawful, it was allowed. Pass the worry on to Greenway",
        ],
      },
    },
    {
      id: "scope",
      kind: "classify",
      title: "Draw the line for Monday",
      minutes: 8,
      summary: "The tester starts on Monday. For each of five things the test could reach, say whether the signed scope covers it, then what must happen before it can.",
      label: "Monday's test \u00b7 five things it could reach",
      itemHead: "What the test could reach",
      fields: [
        {
          id: "in",
          label: "In the signed scope?",
          name: "whether the scope covers it",
          miss: "Not quite. Read the scope letter in the notes: what does it name, and what does it say about customer data?",
          options: [
            { id: "named", label: "Yes: the letter names it", short: "Yes, named" },
            { id: "notnamed", label: "No: the letter does not name it", short: "No, not named" },
            { id: "deep", label: "No: it goes deeper than the letter allows", short: "No, too deep" },
          ],
        },
        {
          id: "first",
          label: "Before it can happen",
          name: "what must happen first",
          miss: "That does not fit this one. Ask: who runs it, does the letter name it, and who could be alarmed by it?",
          options: [
            { id: "none", label: "Nothing more: the signed letter covers it", short: "Nothing more" },
            { id: "tell", label: "Tell the night security patrol before Tuesday", short: "Tell the night patrol" },
            { id: "add", label: "The owner adds it to the scope, in writing", short: "Owner adds it in writing" },
            { id: "supplier", label: "Written permission from the company that runs it", short: "Permission from whoever runs it" },
            { id: "never", label: "It never happens: prove flaws without taking data", short: "Never: no data taken" },
          ],
        },
      ],
      items: [
        {
          id: "shop",
          label: "The online shop and its staff login page",
          short: "the online shop",
          sheet: "The online shop and staff login",
          detail: "Named in the signed scope letter, for Monday 9am to Wednesday 5pm.",
          accept: { in: ["named"], first: ["none"] },
          why: "The letter names it, the owner who signed runs it, and the window is set. Within those three days the tester may test it, proving flaws without taking data.",
          notes: {
            in: {
              notnamed: "Read the letter again: the online shop and its staff login page are the first things it names.",
              deep: "Testing the shop is not too deep in itself: the letter names it. Depth is about what the tester does with a flaw.",
            },
            first: {
              tell: "Nobody patrols a website at night. Telling the patrol matters for the door test, which could set off an alarm.",
              add: "It is already in the letter, signed by the owner. Nothing needs adding.",
              supplier: "Fernhill runs its own online shop, so the owner's signature is the right one, and it is on the letter.",
              never: "Testing the shop is what the tester was hired for. The 'never' is for taking customer data.",
            },
          },
        },
        {
          id: "door",
          label: "The stockroom back door, after closing on Tuesday",
          short: "the stockroom door",
          sheet: "The stockroom back door, Tuesday night",
          detail: "Named in the letter. The retail park's night security patrol answers every alarm, and has not been told.",
          accept: { in: ["named"], first: ["tell"] },
          why: "The letter covers it, but the patrol answering the alarm would see a stranger at the back door at night. Tell it first, and the tester carries the signed letter.",
          notes: {
            in: {
              notnamed: "It is in the letter: the stockroom back door, after closing on Tuesday.",
              deep: "Trying the door is what the letter names. Nothing here goes past it.",
            },
            first: {
              none: "The letter is signed, but the patrol that answers the alarm does not know. That is how hired testers end up arrested.",
              add: "It is already in the letter. What is missing is that the people who might respond do not know.",
              supplier: "Fernhill owns its building, so the owner's signature is the right one. What is missing is the patrol knowing.",
              never: "Trying the door is allowed by the letter. What it needs first is the patrol being told.",
            },
          },
        },
        {
          id: "wifi",
          label: "The office Wi-Fi, which looks weak",
          short: "the office Wi-Fi",
          sheet: "The office Wi-Fi",
          detail: "Fernhill's own, but not in the letter. The tester noticed its password is the garden centre's name.",
          accept: { in: ["notnamed"], first: ["add"] },
          why: "However easy it looks, it is not in the letter, so it is out of bounds. The tester notes it, and the owner adds it in writing if Fernhill wants it tested.",
          notes: {
            in: {
              named: "Read the letter again: it names the online shop, its login page and the stockroom door. The Wi-Fi is not there.",
              deep: "Testing the Wi-Fi would not be too deep; it is simply not named at all.",
            },
            first: {
              none: "The letter does not name it, so the tester may not touch it, however weak it looks.",
              tell: "The patrol is for the door test at night. The Wi-Fi needs adding to the scope first.",
              supplier: "The Wi-Fi is Fernhill's own, so the owner is the right person to add it, in writing.",
              never: "It could be tested lawfully, once the owner adds it to the scope in writing.",
            },
          },
        },
        {
          id: "tills",
          label: "The tills",
          short: "the tills",
          sheet: "The tills (Ledgerline's system)",
          detail: "Not in the letter. They run on Ledgerline's cloud system, which Ledgerline owns and runs.",
          accept: { in: ["notnamed"], first: ["supplier"] },
          why: "Not in the letter, and not Fernhill's to offer: the owner can only give permission for what Fernhill controls. Only Ledgerline can say yes to testing its system.",
          notes: {
            in: {
              named: "The letter does not name the tills. It names the online shop, its login page and the stockroom door.",
              deep: "It is not a question of depth: the tills are not named at all.",
            },
            first: {
              none: "The letter does not name the tills, and it could not: Ledgerline owns and runs that system.",
              tell: "The patrol is for the door test at night. The tills need permission from Ledgerline first.",
              add: "The owner can only give permission for what Fernhill controls. The tills run on Ledgerline's system, so the yes has to come from Ledgerline.",
              never: "They could be tested lawfully, but only with Ledgerline's written permission.",
            },
          },
        },
        {
          id: "list",
          label: "Copying the customer list, to prove a flaw is real",
          short: "copying the customer list",
          sheet: "Copying the customer list as proof",
          detail: "The letter says: prove each flaw is real; never take customer data.",
          accept: { in: ["deep"], first: ["never"] },
          why: "Showing the flaw exists is the proof. Copying real customers' data goes deeper than the letter allows, and would itself put their data at risk.",
          notes: {
            in: {
              named: "The shop is named, but the letter says never take customer data. Copying the list goes deeper than it allows.",
              notnamed: "The shop it sits in is named. The trouble is depth: the letter says never take customer data.",
            },
            first: {
              none: "The letter says never take customer data, so it does not cover this.",
              tell: "Telling anyone would not make it allowed. The letter rules out taking customer data at all.",
              add: "Proving a flaw never needs the real data. The tester shows the flaw exists and stops there.",
              supplier: "The customer list is Fernhill's, and the letter already says no. Nobody else's permission changes that.",
            },
          },
        },
      ],
      stuck: {
        nudge: "Keep the scope letter open in the notes. For each one, ask: does the letter name it? Then: who runs it, and who could be alarmed by it?",
        hint: "Two are named in the letter; one of those needs the night patrol told. Two are not named: one is Fernhill's own, one is Ledgerline's. The last goes deeper than the letter allows.",
        why: "Scope says what, where, when and how far, and permission has to come from whoever runs the system and reach everyone who might respond. A contract alone did not save the Coalfire testers.",
        answer: [
          "The online shop: yes, the letter names it. Nothing more",
          "The stockroom door: yes, the letter names it. Tell the night security patrol before Tuesday",
          "The office Wi-Fi: no, the letter does not name it. The owner adds it in writing",
          "The tills: no, the letter does not name it. Written permission from Ledgerline",
          "Copying the customer list: no, it goes deeper than the letter allows. It never happens",
        ],
      },
    },
    {
      id: "data",
      kind: "classify",
      title: "What the tracking page shows",
      minutes: 5,
      summary: "Priya's screenshot of the tracking page's source shows five things. Say what kind of data each of them is.",
      label: "Priya's screenshot \u00b7 five things in it",
      itemHead: "In the page source",
      fields: [
        {
          id: "kind",
          label: "What kind of data",
          name: "the kind of data",
          miss: "Ask: does it relate to a living person who can be identified? If so, is it one of the extra-sensitive kinds, such as health?",
          options: [
            { id: "personal", label: "Personal data" },
            { id: "special", label: "Special-category data" },
            { id: "none", label: "Not personal data" },
          ],
        },
      ],
      items: [
        {
          id: "names",
          label: "Customers' names and delivery addresses",
          short: "the names and addresses",
          accept: { kind: ["personal"] },
          why: "A name and address identify a living person: ordinary personal data.",
          notes: {
            kind: {
              special: "They identify people, but names and addresses are not one of the extra-sensitive kinds such as health or religion.",
              none: "A name and address identify a living person, so they are personal data.",
            },
          },
        },
        {
          id: "wheel",
          label: "A delivery note: \"Uses a wheelchair, please bring it to the front door\"",
          short: "the wheelchair note",
          sheet: "A note about a customer's wheelchair",
          accept: { kind: ["special"] },
          why: "Beside a name and address, it says something about the customer's health: special-category data, which the law guards most tightly.",
          notes: {
            kind: {
              personal: "It is personal data, and more: it is about the customer's health, one of the extra-sensitive kinds.",
              none: "It sits beside a customer's name and address, so it is about an identifiable person, and about their health.",
            },
          },
        },
        {
          id: "phones",
          label: "Customers' mobile numbers",
          short: "the mobile numbers",
          accept: { kind: ["personal"] },
          why: "A mobile number beside a name relates to an identifiable person: personal data.",
          notes: {
            kind: {
              special: "A phone number identifies someone, but it is not one of the extra-sensitive kinds.",
              none: "Beside each customer's name, a mobile number relates to an identifiable person.",
            },
          },
        },
        {
          id: "van",
          label: "A line at the top: \"Van 2: 23 drops today\"",
          short: "the van line",
          sheet: "\"Van 2: 23 drops today\"",
          accept: { kind: ["none"] },
          why: "A count of drops for a van relates to no one person: it is not personal data.",
          notes: {
            kind: {
              personal: "Twenty-three drops for a van identifies nobody. It is a count, not information about a person.",
              special: "It says nothing about anyone's health or beliefs, and identifies nobody at all.",
            },
          },
        },
        {
          id: "gate",
          label: "A delivery note: \"Leave it by the side gate, the dog bites\"",
          short: "the side gate note",
          sheet: "A note about a side gate and a dog",
          accept: { kind: ["personal"] },
          why: "It relates to an identifiable customer at their address, so it is personal data. It feels private, but it is not one of the special categories.",
          notes: {
            kind: {
              special: "It feels private, but a note about a gate and a dog is not health, religion or any other special category.",
              none: "It sits beside a customer's name and address, so it relates to an identifiable person.",
            },
          },
        },
      ],
      stuck: {
        nudge: "For each one, ask first: could it relate to a living person who can be identified? Everything on this page sits beside a customer's name, except one line.",
        hint: "One line is a count for a van, about nobody. One note is about a customer's health. The rest identify people, or are about them, without being extra-sensitive.",
        why: "Personal data is anything relating to an identifiable living person. Special-category data, such as health, is guarded most tightly, which is why this leak matters so much.",
        answer: [
          "Names and delivery addresses: personal data",
          "The wheelchair note: special-category data (health)",
          "Mobile numbers: personal data",
          "\"Van 2: 23 drops today\": not personal data",
          "The side gate note: personal data",
        ],
      },
    },
    {
      id: "report",
      kind: "chain",
      title: "Report it the right way",
      minutes: 7,
      summary: "Put in order how Fernhill should report what Priya found on Greenway's tracking page. Then use the order to answer one question.",
      orderLabel: "Reporting Greenway's page \u00b7 first step at the top",
      steps: [
        { id: "stop", label: "Stop at the one screenshot Priya took, and open no other tracking pages" },
        { id: "find", label: "Find Greenway's security contact in its security.txt file" },
        { id: "tell", label: "Report it privately: what was seen, where and when, with the screenshot" },
        { id: "wait", label: "Give Greenway time to fix it and say nothing in public; meanwhile, check whether Fernhill must tell the ICO itself" },
        { id: "check", label: "Once Greenway says it is fixed, check the tracking page for Fernhill's order again" },
      ],
      start: ["tell", "check", "stop", "wait", "find"],
      pick: {
        question: "Priya wants to open more tracking pages first, to count how many customers are affected. Using the order above, what should happen?",
        noun: "answer",
        cue: "pick what should happen",
        wrongLine: "does not follow the order above",
        answer: "stop",
        options: [
          { id: "count", label: "Count them all first, so the report to Greenway is complete", reason: "That breaks the stop at one screenshot: opening more pages goes past the least proof and into other customers' details. Greenway can count from its own records." },
          { id: "stop", label: "Keep to the one screenshot and report: Greenway can count them", reason: "Right. Fernhill stops at the least proof before anything else. Greenway holds the records, so it can count who was affected without anyone opening more pages. Some are Fernhill's customers, so Fernhill checks its own duty too: a leak that could put people at risk must reach the ICO within 72 hours of finding out." },
          { id: "post", label: "Post a warning on Fernhill's own social pages, then report it", reason: "Going public before the report and the fix tells anyone looking where the data is. The order keeps everything private until after the fix." },
          { id: "text", label: "Text the customers on the screenshot to warn them, then report", reason: "That uses their details from the leak, and warns them before any fix exists. The order puts the private report to Greenway first." },
        ],
      },
      stuck: {
        nudge: "Start with what Priya already has, and what she should not add to it. Nothing can be reported until Fernhill knows where to send it.",
        hint: "Stop, then find the contact, then report privately, then wait while it is fixed (and check Fernhill's own duty meanwhile), and only then look at the page again. For the question, ask whether counting needs anyone to open more pages.",
        why: "Responsible disclosure has an order: confirm with the least proof, report privately through the right channel, give time to fix, then check the fix. Each step keeps the customers safer than the one it replaces.",
        answer: [
          "Stop at the one screenshot, and open no other tracking pages",
          "Find Greenway's security contact in its security.txt file",
          "Report it privately, with the screenshot",
          "Give Greenway time to fix it and say nothing in public; meanwhile, check whether Fernhill must tell the ICO itself",
          "Check the tracking page again once it is fixed",
          "The answer: keep to the one screenshot and report; Greenway can count them",
        ],
      },
    },
    {
      id: "write",
      kind: "write",
      title: "Write it for the owner",
      minutes: 7,
      summary: "Your answers become a one-page check for the owner. You write the two-sentence opening in plain English, then compare it with a model answer.",
      prompt: "Write the two-sentence opening of your one page for the owner: the most serious problem in plain English, and what to do first.",
      placeholder: "The most serious problem is...",
      minWords: 20,
      mention: {
        anyOf: ["greenway", "courier", "tracking", "screenshot", "security.txt", "customer", "wheelchair", "tester", "scope", "letter", "stockroom", "door", "night", "patrol", "retail park", "ledgerline", "till", "wi-fi", "wifi", "tom", "gemma", "owen", "priya", "sanjay", "permission", "ico"],
        hint: "name the problem in Fernhill's own terms: such as Greenway's tracking page, the stockroom door test or the night patrol",
      },
      model: "The most serious problem is our courier's tracking page: anyone can see our customers' names, addresses and delivery notes, one of them about a customer's wheelchair, so today we report it privately to Greenway's security contact, open no more pages, and check whether we must tell the ICO ourselves within 72 hours. Before Tuesday we tell the night security patrol about the stockroom door test, and from now on nobody here tries any system without written permission.",
      checks: [
        { id: "top", label: "Names Greenway's tracking page as the most serious problem", match: [/greenway|courier|tracking|delivery (company|page|site)/] },
        { id: "first", label: "Says what to do first", match: [/\breport(s|ed|ing)?\b|security contact|privately|\b(tell|telling|warn|contact|e ?mail|ring|phone)\b[^.]{0,20}\b(greenway|courier|them|the delivery)\b|\blet\b[^.]{0,20}\bknow\b/] },
        { id: "ico", label: "Says Fernhill checks whether it must tell the ICO itself", match: [/\bico\b|information commissioner|\b72 hours\b|data protection (regulator|office|authority)/] },
        { id: "next", label: "Mentions the test, the night patrol or staff permission", match: [/\bnight\b|patrol|stock ?room|\bdoors?\b|\bscope\b|permission|\btesters?\b|ledgerline|\btills?\b|security (guard|team)/] },
      ],
      stuck: {
        nudge: "Write it for someone who has never heard of the Computer Misuse Act. What could hurt Fernhill's customers most, and what would Fernhill do today?",
        hint: "Lead with the problem that is exposing customers' details right now, and say how it gets reported, and to whom. Then say what has to happen before the test on Tuesday.",
        why: "An owner reads the first two sentences and decides. Lead with the most serious finding and the first action, in plain words, exactly as an audit write-up does.",
        answer: [
          "The most serious problem is our courier's tracking page: anyone can see our customers' names, addresses and delivery notes, one of them about a customer's wheelchair, so today we report it privately to Greenway's security contact, open no more pages, and check whether we must tell the ICO ourselves within 72 hours.",
          "Before Tuesday we tell the night security patrol about the stockroom door test, and from now on nobody here tries any system without written permission.",
        ],
      },
    },
  ],
  reflectionMinutes: 5,
  reflection: [
    {
      id: "q1",
      topic: { id: "m5t1", title: "The Computer Misuse Act 1990" },
      question: "Owen only wanted to know whether the rival's site was a scam, and nothing was harmed. Why is his test still an offence?",
      options: [
        { id: "a", label: "It became an offence because the site turned out to be genuine", reason: "Nothing says whether the site was genuine, and it would not matter: the test was the same either way. Permission decides it." },
        { id: "b", label: "Rival companies are protected by a stricter part of the Act", reason: "The Act treats every computer the same way. What matters is whether he had permission to test it." },
        { id: "c", label: "He had no permission, and the Act asks that before intent or harm", reason: "Right. Authorisation is the first question. Meaning well and causing no harm do not make a test lawful, as Daniel Cuthbert found." },
        { id: "d", label: "Typing a test into any address bar counts as damage under section 3", reason: "Section 3 is about impairing a computer, and nothing was impaired. The offence is trying to get in without permission." },
      ],
      answer: "c",
    },
    {
      id: "q2",
      topic: { id: "m5t2", title: "UK GDPR and data protection" },
      question: "Greenway replies that it will tell the ICO once the fix is finished, next month. Why is that not good enough?",
      options: [
        { id: "a", label: "The clock runs from Greenway becoming aware, not from the fix", reason: "Right. Greenway became aware when the report reached it. With a note about a customer's health exposed, waiting for next month's fix misses the 72 hours. Fernhill checks its own duty by the same clock." },
        { id: "b", label: "A breach only needs reporting when card details have been taken", reason: "Card details are not the test: a breach that puts people's rights at risk can need reporting. This page held a note about a customer's health." },
        { id: "c", label: "It should tell the police instead, because the ICO only fines", reason: "The ICO is the data protection regulator the law says to tell, not the police." },
        { id: "d", label: "The ICO must be told within 24 hours of the breach, not 72", reason: "The usual clock is 72 hours. The trouble is when Greenway starts counting: from becoming aware, not from the fix." },
      ],
      answer: "a",
    },
    {
      id: "q3",
      topic: { id: "m5t3", title: "Authorised testing, consent and scope" },
      question: "The owner signed the scope letter, and the stockroom door is in it. Why must the night security patrol still be told?",
      options: [
        { id: "a", label: "The patrol has to sign the letter too, or the test is unlawful", reason: "The patrol does not own Fernhill's building, so its signature is not what is missing. It needs to know, not to sign." },
        { id: "b", label: "To the patrol answering the alarm, the test looks like a break-in", reason: "Right. A permission nobody on the ground knows about leaves the tester looking like a burglar, as the Coalfire testers found in Iowa." },
        { id: "c", label: "The letter covers daytime only, so the night needs a second letter", reason: "The letter names the door after closing on Tuesday. The time is covered; the people who might respond are what is missing." },
        { id: "d", label: "The retail park needs a warning before any alarm is set off", reason: "Nothing in the notes says so, and it is not the reason: the danger is the tester being treated as a real intruder." },
      ],
      answer: "b",
    },
    {
      id: "q4",
      topic: { id: "m5t4", title: "Responsible disclosure" },
      question: "Why does Fernhill report to Greenway privately and wait, rather than warn customers in public first?",
      options: [
        { id: "a", label: "A public warning would itself be an offence under the Act", reason: "Warning people is not computer misuse. The reason to wait is that the page stays open until it is fixed." },
        { id: "b", label: "Greenway might pay a reward, but only for a private report", reason: "Nothing says Greenway pays rewards, and a reward is never the reason for the order." },
        { id: "c", label: "Reporting privately keeps Fernhill's name out of the news", reason: "Protecting Fernhill's name is not the point. Protecting the customers on that page is." },
        { id: "d", label: "So the page is fixed before others learn where to look", reason: "Right. Until Greenway fixes it, a public warning is also a map. The private report and the wait protect the customers whose details are on it." },
      ],
      answer: "d",
    },
    {
      id: "q5",
      topic: { id: "m5t5", title: "Finish your Personal Security Audit" },
      question: "The model opening leads with Greenway's page, not Tom's two guessed passwords. Why that one first?",
      options: [
        { id: "a", label: "It is exposing customers' details now: it carries the most risk", reason: "Right. Most serious first: the page shows customers' details, one about their health, to anyone who looks, until it is fixed." },
        { id: "b", label: "It was the first problem that anyone at Fernhill noticed", reason: "The order things were found in says nothing. A write-up leads with the most serious item." },
        { id: "c", label: "It is Greenway's problem, so it is the quickest to hand on", reason: "Who owns it does not set the order. How much harm it could do does." },
        { id: "d", label: "Tom's guesses failed, so they do not belong in the write-up", reason: "They do belong: an honest write-up lists every finding. They come lower because nothing was reached." },
      ],
      answer: "a",
    },
  ],
  deliverable: {
    title: "Fernhill Garden Centre: before Monday's test",
    subtitle: "For the owner \u00b7 practice exercise \u00b7 Cyber Pro Module 5 Extension",
    fileName: "fernhill-test-and-legal-check",
    heading: "A one-page test and legal check, written by you",
    sections: [
      {
        heading: "The courier's tracking page: what it shows, and what we do",
        top: true,
        lines: [
          { from: "data", field: "kind", keep: ["special", "personal"], group: true },
          {
            from: "report",
            lead: "Our steps, in order",
            steps: {
              stop: "stop at the one screenshot",
              find: "find Greenway's security contact in its security.txt file",
              tell: "report it privately, with what was seen, where and when",
              wait: "give Greenway time to fix it, say nothing in public, and check whether we must tell the ICO ourselves within 72 hours",
              check: "check our own order's page again once it is fixed",
            },
          },
          { from: "report", pick: { stop: "Nobody here opens more pages to count customers: Greenway can count them from its own records." } },
        ],
      },
    ],
    tables: [
      { from: "scope", heading: "What the tester may touch" },
      { from: "staff", heading: "What staff did, and what happens now" },
    ],
    opening: "write",
    topCheck: "top",
    topNote: {
      met: "Your opening names the same most serious problem as the model answer: Greenway's tracking page.",
      missed: "The model answer leads with Greenway's tracking page, which is showing customers' details right now: compare your opening with it.",
    },
    notes: [
      "Test only what Fernhill runs, or has written permission to test, inside the signed scope.",
      "Permission comes from whoever runs the system, and everyone who might respond must know.",
      "Report a flaw privately, with the least proof, and give time to fix it before anything goes public.",
    ],
  },
  doneLine: "It is another piece of evidence for the portfolio you assemble in Module 21.",
};

export default module05Extension;
