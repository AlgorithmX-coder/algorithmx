import type { ExtensionManifest } from "./types";

/* Module 3 Extension: "After the leak". Nothing new is taught: all five
 * Module 3 topics (how a password is stored; how a stolen file is cracked;
 * passphrases, reuse and password managers; the second factor; fixing
 * accounts in order, email first) are used at once on one small company
 * after an old copy of its client portal leaked. Brightwater Accountants is
 * made up, and so is everyone in it. The learner reads the evidence on
 * paper; nothing is cracked or tested.
 *
 * Fact table (every task, hint, reflection reason and the debrief draws only
 * on these, all of which are on screen):
 * - Old client portal, retired in 2021. A copy of its database leaked last
 *   month: client and staff email addresses, each with an MD5 hash of the
 *   password, no salt.
 * - A breach-notification service lists the leak; four staff addresses are in
 *   it: Sam, Tom, Priya and Leila.
 * - Staff email is in the cloud and offers a second step; only Leila has
 *   turned one on (an authenticator app). Its sign-in log shows nobody but
 *   staff signing in so far: the attack in task 3 has not happened.
 * - passwords.xlsx on the shared drive: the office's shared logins in plain
 *   text, the bank and the payroll service among them; all seven staff can
 *   open it, so every login in it changes as it moves.
 * - Bookkeeping app: bcrypt with a unique salt per user; sign-in asks for a
 *   code by text; it also offers authenticator apps, which nobody has
 *   switched on.
 * - Password manager on trial: each vault opens with one master password; the
 *   two staff who have set theirs up both chose a single short word.
 * - What the four told the reviewer (task 2): Sam used Leeds2019! on the
 *   portal and uses the same password for his work email. Tom used
 *   Brightwater1 on the portal and on the bookkeeping app; his email password
 *   is different. Priya made a long passphrase for the portal and used it
 *   nowhere else. Leila used the same password on the portal and her work
 *   email. */

const module03Extension: ExtensionManifest = {
  module: 3,
  unit: "module-03-ext",
  title: "After the leak",
  rowTitle: "Extension: after the leak",
  rowSummary: "An old copy of a small company's client portal has leaked. Work out which passwords fall, whose accounts to fix first, and write a one-page password review. Harder than the labs, and yours to keep.",
  minutes: 40,
  intro: "Module 3 gave you the whole lock: how passwords are stored, how stolen ones are cracked, passphrases and password managers, the second factor, and the order to fix accounts in. Here you use all of it on one small company, the week after an old copy of its client portal leaked.",
  brief: {
    from: "From the senior partner",
    initials: "SP",
    quote: "\"A client forwarded us a breach alert: an old copy of our client portal has leaked, and some of our own addresses are in it. Our insurer wants to know which of our passwords are at risk and what we are changing. Can you give me one page: where our passwords live, whose accounts to fix first, and what we do today?\"",
    note: "Brightwater Accountants is a made-up accountancy practice of seven staff, built for this exercise. Everything happens on paper and in your browser: you read the evidence, you do not crack or test anything.",
  },
  notes: {
    file: "office-notes.txt \u00b7 your visit",
    place: "Brightwater Accountants",
    items: [
      { lead: "Old client portal", text: "retired in 2021. A copy of its database leaked last month: client and staff email addresses, each with an MD5 hash of the password and no salt." },
      { lead: "Breach alert", text: ": a breach-notification service lists the leak. Four staff addresses are in it: Sam, Tom, Priya and Leila." },
      { lead: "Staff email", text: "is in the cloud. It offers a second step at sign-in, but only Leila has turned one on: an authenticator app. Its sign-in log shows nobody but staff signing in so far." },
      { lead: "passwords.xlsx", text: "on the shared drive holds the office's shared logins in plain text, the bank and the payroll service among them. All seven staff can open it." },
      { lead: "Bookkeeping app", text: "hashes passwords with bcrypt and a unique salt for each user. Sign-in asks for a code by text; it also offers authenticator apps, which nobody has switched on." },
      { lead: "Password manager", text: ": the company is trying one out. Each vault opens with one master password. The two staff who have set theirs up both chose a single short word." },
    ],
  },
  tasks: [
    {
      id: "stores",
      kind: "classify",
      title: "Where the passwords live",
      minutes: 9,
      summary: "Passwords sit in four places at Brightwater. For each, say how fast they would fall if a copy were stolen, then what to do about it.",
      label: "Four places the passwords live",
      itemHead: "Where",
      fields: [
        {
          id: "fall",
          label: "If a copy were stolen",
          name: "how fast they fall",
          miss: "That is not how this one is stored. Read how it keeps the passwords: as they are, as a hash, or locked behind one master password?",
          options: [
            { id: "plain", label: "Readable at once: nothing to crack", short: "Readable at once" },
            { id: "safe", label: "Safe for good: hashes cannot be guessed", short: "Safe for good" },
            { id: "fast", label: "Most fall in minutes: fast hash, no salt", short: "Most fall in minutes" },
            { id: "master", label: "Only as strong as each master password", short: "As strong as each master password" },
            { id: "slow", label: "Only weak ones fall, and slowly", short: "Only weak ones, slowly" },
          ],
        },
        {
          id: "act",
          label: "What to do",
          name: "what to do",
          miss: "That does not fit this one. Ask what is already out, and what would actually make a stolen copy useless.",
          options: [
            { id: "keep", label: "Keep it: it is stored the right way", short: "Keep as it is" },
            { id: "weekly", label: "Change every password in it each week", short: "Change them all weekly" },
            { id: "move", label: "Change every login in it, move them to the password manager", short: "Change every login, move to the password manager, delete it" },
            { id: "phrase", label: "Make every master password a long passphrase", short: "Long passphrase for every master password" },
            { id: "warn", label: "Tell everyone in it, clients too, to change it wherever reused", short: "Tell clients and staff to change it wherever they reused it" },
          ],
        },
      ],
      items: [
        {
          id: "portal",
          label: "The leaked portal copy",
          short: "the portal copy",
          sheet: "The leaked copy of the old client portal",
          detail: "Client and staff email addresses, each with an MD5 hash of the password and no salt. It is already out.",
          accept: { fall: ["fast"], act: ["warn"] },
          why: "MD5 is built to be fast and there is no salt, so one run of a wordlist cracks every common password at once. The copy is already out: what helps now is telling everyone in it, clients as well as staff, to change that password wherever else they used it. The company also checks whether the ICO must be told, within 72 hours of finding out.",
          notes: {
            fall: {
              plain: "The portal kept hashes, not the passwords themselves, so they still have to be guessed. With MD5 and no salt, the guessing is quick.",
              safe: "A hash cannot be reversed, but it can be guessed: hash a candidate, compare, repeat billions of times a second. MD5 with no salt makes that fast.",
              master: "No master password guards this copy. Each account's hash sits there to be guessed on its own.",
              slow: "MD5 is a fast hash, built for checking files, and there is no salt. That is the combination that falls quickly.",
            },
            act: {
              keep: "MD5 with no salt is the wrong way to store passwords, and the copy is already in attackers' hands.",
              weekly: "The portal is retired and the copy is already out. Changing passwords inside it now changes nothing the attacker holds.",
              move: "The copy is already out, and the portal is retired. What matters is where else those passwords open a door.",
              phrase: "There is no master password here. The danger is the same passwords used on other sites.",
            },
          },
        },
        {
          id: "sheet",
          label: "passwords.xlsx",
          short: "passwords.xlsx",
          sheet: "passwords.xlsx on the shared drive",
          detail: "The office's shared logins, the bank and the payroll service among them, typed in plain text. All seven staff can open it.",
          accept: { fall: ["plain"], act: ["move"] },
          why: "A plain-text list needs no cracking: whoever opens a copy reads every login. All seven staff could read these, so every login is changed as it moves. A password manager keeps the new ones encrypted, and the spreadsheet goes.",
          notes: {
            fall: {
              safe: "There are no hashes here: the passwords are typed out as they are.",
              fast: "Nothing here is hashed, fast or slow. The passwords are simply written down.",
              master: "No master password guards the file. Anyone who can open the shared drive can read it.",
              slow: "Nothing here is hashed at all, so nothing slows a thief down.",
            },
            act: {
              keep: "Logins typed out in plain text, open to all seven staff, are the one thing a good store never does.",
              weekly: "New passwords typed into the same file are just as readable. The problem is the file.",
              phrase: "The file has no master password to strengthen. Move the logins somewhere that does.",
              warn: "Nothing says this file has leaked. The fix is to stop keeping passwords in a document at all.",
            },
          },
        },
        {
          id: "books",
          label: "The bookkeeping app",
          short: "the bookkeeping app",
          sheet: "The bookkeeping app's password store",
          detail: "Passwords hashed with bcrypt and a unique salt for each user.",
          accept: { fall: ["slow"], act: ["keep"] },
          why: "bcrypt is deliberately slow and each salt is unique, so a stolen copy would have to be attacked one account at a time, slowly. Only the weakest passwords would ever fall.",
          notes: {
            fall: {
              plain: "The app keeps hashes, not the passwords themselves.",
              safe: "Hashes can still be guessed. bcrypt and a unique salt make each guess slow and one account at a time, so only weak passwords fall.",
              fast: "bcrypt is the slow kind of hash, and every user has their own salt. That is the opposite of the portal.",
              master: "There is no master password: each user's password is hashed on its own.",
            },
            act: {
              weekly: "Frequent changes push people to small, guessable tweaks. The store itself is sound.",
              move: "The app has to check its users' sign-ins somehow, and it already does it the right way.",
              phrase: "The app has no master password. Its store is already the right kind.",
              warn: "Nothing says the app has leaked, and it stores passwords the right way.",
            },
          },
        },
        {
          id: "vault",
          label: "The password manager",
          short: "the password manager",
          sheet: "The password manager on trial",
          detail: "Each person's vault is encrypted and opens with one master password. The two staff who have set theirs up both chose a single short word.",
          accept: { fall: ["master"], act: ["phrase"] },
          why: "An encrypted vault is only as strong as the one password that opens it, as LastPass's customers found when their vaults were stolen. A single short word could be guessed offline; a long passphrase could not.",
          notes: {
            fall: {
              plain: "The vaults are encrypted, so a stolen copy cannot be read straight off.",
              safe: "Encryption holds only as well as the master password. A single short word can be guessed offline.",
              fast: "The vaults are not a list of fast hashes: each is locked by its own master password.",
              slow: "How long a stolen vault holds depends on the master password, and two of them are single short words.",
            },
            act: {
              keep: "Two of the master passwords are single short words: a stolen vault would not hold for long.",
              weekly: "The vault's strength is its master password. Changing the logins inside does not make a short master password longer.",
              move: "This is the password manager. The weak spot is the word that opens it.",
              warn: "Nothing has leaked from the password manager. The fix is the master password.",
            },
          },
        },
      ],
      stuck: {
        nudge: "Take one place at a time. Are the passwords there as they are, as hashes, or locked inside a vault? Then ask what would make a stolen copy useless.",
        hint: "One place has the passwords as they are. One has fast hashes with no salt, and is already out. One has slow hashes with a salt each. One is only as good as the word that opens it.",
        why: "How a password is stored decides how fast a stolen copy falls: plain text at once, fast unsalted hashes in minutes, slow salted hashes barely at all, and a vault as fast as its master password.",
        answer: [
          "The portal copy: most fall in minutes. Tell clients and staff to change that password wherever they reused it, and check whether the ICO must be told",
          "passwords.xlsx: readable at once. Change every login in it, move them into the password manager, then delete the file",
          "The bookkeeping app: only weak ones fall, slowly. Keep it as it is",
          "The password manager: only as strong as each master password. A long passphrase for each",
        ],
      },
    },
    {
      id: "staff",
      kind: "classify",
      title: "Whose account first",
      minutes: 10,
      summary: "Four staff addresses are in the leaked copy, and each told you about their portal password. For each, say what a cracked password would open, then the first fix.",
      label: "The breach alert \u00b7 four staff addresses in the copy",
      itemHead: "Member of staff",
      fields: [
        {
          id: "reach",
          label: "If it cracks, it opens",
          name: "what it opens",
          miss: "That is not what this password opens. Check where else the same password is used, and what else that sign-in asks for.",
          options: [
            { id: "none", label: "Only the retired portal: it was used nowhere else", short: "Only the retired portal" },
            { id: "email", label: "Their work email, with nothing else asked", short: "Work email, nothing else asked" },
            { id: "books", label: "The bookkeeping app, but a texted code is still asked", short: "Bookkeeping app, texted code asked" },
            { id: "emailapp", label: "Their work email, but an app code is still asked", short: "Work email, app code asked" },
          ],
        },
        {
          id: "fix",
          label: "First fix",
          name: "the first fix",
          miss: "That fix does not match what this password opens. Fix the door it opens, and the weakest lock on that door.",
          options: [
            { id: "nothing", label: "Nothing more: the portal it opened is retired", short: "Nothing more needed" },
            { id: "portal", label: "Change the password on the old portal", short: "Change the portal password" },
            { id: "emailnow", label: "A new unique email password and an authenticator app, today", short: "New email password and an authenticator app, today" },
            { id: "emailpw", label: "A new unique email password: the app code already holds", short: "New unique email password" },
            { id: "books", label: "A new unique app password, and app codes instead of texts", short: "New app password, app codes not texts" },
          ],
        },
      ],
      items: [
        {
          id: "sam",
          label: "Sam, partner",
          short: "Sam",
          sheet: "Sam, partner",
          detail: "\"My portal password was Leeds2019!, and it is the same one I use for my work email.\"",
          accept: { reach: ["email"], fix: ["emailnow"] },
          why: "Leeds2019! is a word, a year and a symbol: exactly what a wordlist tries first, against a fast unsalted hash. It opens his email, and his email asks for nothing else. He goes first.",
          notes: {
            reach: {
              none: "Sam uses the same password for his work email, so a cracked copy opens far more than the portal.",
              books: "Sam said nothing about the bookkeeping app. His portal password is also his email password.",
              emailapp: "Only Leila has turned on a second step for her email. Sam's asks for nothing else.",
            },
            fix: {
              nothing: "His leaked password still opens his work email. That is the most urgent fix on the list.",
              portal: "The portal is retired and the copy is already out. His email is where that password still works.",
              emailpw: "Sam's email has no app code yet. A new password fixes today's leak; an authenticator app stops the next one too.",
              books: "Sam's leaked password opens his email, not the bookkeeping app.",
            },
          },
        },
        {
          id: "tom",
          label: "Tom, bookkeeper",
          short: "Tom",
          sheet: "Tom, bookkeeper",
          detail: "\"I used Brightwater1 on the portal, and the same on the bookkeeping app. My email password is a different one.\"",
          accept: { reach: ["books"], fix: ["books"] },
          why: "Brightwater1 is a guessable word and number, so it falls fast. It also opens the bookkeeping app, where only a texted code stands in the way, and texts can be taken by a SIM swap. The app offers authenticator apps: switch them on.",
          notes: {
            reach: {
              none: "Tom used the same password on the bookkeeping app, so a cracked copy opens that too.",
              email: "Tom's email password is a different one. His portal password is also his bookkeeping app password.",
              emailapp: "Tom's email has its own password. It is the bookkeeping app that shares it.",
            },
            fix: {
              nothing: "His leaked password still opens the bookkeeping app, behind only a texted code.",
              portal: "The portal is retired. The same password still works on the bookkeeping app.",
              emailnow: "Tom's email password is a different one. The door his leaked password opens is the bookkeeping app.",
              emailpw: "Tom's email has its own password. His leaked one opens the bookkeeping app.",
            },
          },
        },
        {
          id: "priya",
          label: "Priya, tax manager",
          short: "Priya",
          sheet: "Priya, tax manager",
          detail: "\"I made a long passphrase just for the portal, and I have never used it anywhere else.\"",
          accept: { reach: ["none"], fix: ["nothing"] },
          why: "A long passphrase may never crack at all, and even if it did, it opens only a portal that has been retired. One breach stays one site: that is what a unique password is for.",
          notes: {
            reach: {
              email: "Priya used that passphrase nowhere else, so it cannot open her email.",
              books: "Priya used that passphrase nowhere else, so it cannot open the bookkeeping app.",
              emailapp: "Priya used that passphrase nowhere else, so it opens nothing but the retired portal.",
            },
            fix: {
              portal: "The portal is retired, and her passphrase opened nothing else. There is nothing to change.",
              emailnow: "Her email password is not in the leak: the passphrase was used only on the portal.",
              emailpw: "Her email was never at risk from this leak: the passphrase was used only on the portal.",
              books: "Her passphrase was used only on the portal, so the bookkeeping app is not at risk from it.",
            },
          },
        },
        {
          id: "leila",
          label: "Leila, office manager",
          short: "Leila",
          sheet: "Leila, office manager",
          detail: "\"I used the same password on the portal and my work email, I am afraid.\"",
          accept: { reach: ["emailapp"], fix: ["emailpw"] },
          why: "Her password opens her email, but her email also asks for a code from her authenticator app, which the attacker does not have. She still changes the reused password, so one lock is never all that stands in the way.",
          notes: {
            reach: {
              none: "Leila used the same password for her work email, so it opens more than the portal.",
              email: "Leila is the one member of staff with an authenticator app on her email: a code is still asked.",
              books: "Leila's reused password is her email password, not the bookkeeping app's.",
            },
            fix: {
              nothing: "Her email password is in the leak. The app code holds, but a reused password still has to change.",
              portal: "The portal is retired. Her email is where that password still works.",
              emailnow: "She already has an authenticator app on her email. What is left is the reused password.",
              books: "Leila's reused password opens her email, not the bookkeeping app.",
            },
          },
        },
      ],
      stuck: {
        nudge: "For each person ask two things: where else does this same password work, and what else does that sign-in ask for?",
        hint: "Two reused it on their email, but only one of them has an app code there. One reused it on the bookkeeping app, behind a texted code. One used it nowhere else.",
        why: "A leaked password matters wherever else it opens a door. Reuse decides which door; the second factor decides whether the password alone gets through it.",
        answer: [
          "Sam: work email, nothing else asked. A new unique email password and an authenticator app, today",
          "Tom: the bookkeeping app, behind a texted code. A new unique app password, and app codes instead of texts",
          "Priya: only the retired portal. Nothing more",
          "Leila: work email, but an app code is still asked. A new unique email password",
        ],
      },
    },
    {
      id: "attack",
      kind: "chain",
      title: "How Sam's email could fall",
      minutes: 8,
      summary: "Nobody but Sam has signed in to his email so far. Put in order how an attack on it would go, from the leaked copy to the fraud, then use the order to say where it can be stopped.",
      orderLabel: "If nothing changes: an attack on Sam's email \u00b7 first step at the top",
      steps: [
        { id: "copy", label: "The attacker downloads the leaked portal copy: email addresses with unsalted MD5 hashes" },
        { id: "crack", label: "A graphics card hashes a wordlist of leaked passwords, and one matches Sam's hash: Leeds2019!" },
        { id: "signin", label: "They sign in to Sam's work email with his address and Leeds2019!, and nothing else is asked" },
        { id: "read", label: "They read his sent mail to learn which clients pay fees, and how" },
        { id: "fraud", label: "From his inbox they email those clients new bank details for paying their fees" },
      ],
      start: ["crack", "fraud", "signin", "copy", "read"],
      pick: {
        question: "Using the order above: where, and with what, could Sam keep an attacker out of his inbox altogether?",
        noun: "answer",
        cue: "pick where it can be stopped",
        wrongLine: "would not keep an attacker out of his inbox",
        answer: "signin",
        options: [
          { id: "copy", label: "At the copy step: a new password on the old portal, now that its copy has leaked", reason: "The copy is already out and the portal is retired. A new password there changes nothing the attacker holds." },
          { id: "crack", label: "At the crack step: one more symbol on the end, so it became Leeds2019!#", reason: "Cracking tools try exactly those tweaks, and the hash is fast and unsalted. It would still fall in seconds." },
          { id: "fraud", label: "At the fraud step: a line in his emails asking clients to phone before paying", reason: "A good habit, but by then the attacker is already reading his inbox. It does not keep them out." },
          { id: "signin", label: "At the sign-in step: an authenticator app on his email, so the password alone fails", reason: "Right. A second factor is a different kind of proof. The cracked password is still only something he knows, and the attacker does not have his phone." },
        ],
      },
      stuck: {
        nudge: "Start with what the attacker gets first. A hash has to become a password before anything else can happen.",
        hint: "The copy comes first, then the cracking, then the sign-in with the cracked password. Only once inside can they read his mail, and only then send the fake bank details. For the question, ask which step needed nothing but the password.",
        why: "Every step depends on the one before. The sign-in is the step a second factor breaks: with an app code asked, a cracked password alone gets nowhere.",
        answer: [
          "The attacker downloads the leaked portal copy",
          "A graphics card cracks Sam's hash with a wordlist: Leeds2019!",
          "They sign in to Sam's work email with it, and nothing else is asked",
          "They read his sent mail to learn which clients pay fees",
          "They email those clients new bank details",
          "Where to stop it: at the sign-in step, with an authenticator app on his email",
        ],
      },
    },
    {
      id: "write",
      kind: "write",
      title: "Write it for the senior partner",
      minutes: 8,
      summary: "Your answers become a one-page password review. You write the two-sentence opening in plain English, then compare it with a model answer.",
      prompt: "Write the two-sentence opening of your review for the senior partner: whose account is most at risk and why, in plain English, and what to do today.",
      placeholder: "The account most at risk is...",
      minWords: 20,
      mention: {
        anyOf: ["sam's", "sam ", "sam,", "sam.", "tom's", "tom ", "tom,", "tom.", "priya", "leila", "email", "inbox", "portal", "password", "passphrase", "passwords.xlsx", "spreadsheet", "xlsx", "bookkeeping", "authenticator", "app code", "master password", "password manager", "md5", "hash", "leak", "client"],
        hint: "name the account or the place you mean, in the company's own terms: such as Sam's email, passwords.xlsx or the bookkeeping app",
      },
      model: "The account most at risk is Sam's work email: his leaked portal password is also his email password, and nothing else is asked, so anyone who cracks it can read his inbox and email clients as him. Today he changes it to a unique password and turns on an authenticator app, and we tell every client in the leaked copy and check whether the ICO must be told; this week every login in passwords.xlsx is changed and moved into the password manager.",
      checks: [
        { id: "top", label: "Names Sam's email as the account most at risk", match: [/\bsam('s)?\b/, /e ?mail|inbox|mail ?box|account/] },
        { id: "first", label: "Says what to do today", match: [/authenticat|\bapp code|second (step|factor|check|lock)|\b(mfa|2fa)\b|two (factor|step)|codes? (from|on) (his|a|the) phone|\b(new|different|unique|stronger|chang(e|es|ing)|reset(s|ting)?|replac\w*)\b[^.]{0,30}pass ?(word|phrase)|pass ?(word|phrase)[^.]{0,30}\b(chang(e|es|ing)|reset|replaced?)\b/] },
        { id: "clients", label: "Says the clients in the leaked copy are told, or that the ICO is checked", match: [/\b(tell|told|telling|warn\w*|inform\w*|notif\w*|let [^.]{0,40} know|contact(ing)?)\b[^.]{0,60}\b(clients?|customers?|everyone|everybody)\b|\b(clients?|customers?)\b[^.]{0,40}\b(told|warned|informed|know)\b|\bico\b|information commissioner/] },
        { id: "next", label: "Mentions the spreadsheet, the password manager or Tom's bookkeeping app", match: [/xlsx|spread ?sheet|password (manager|sheet|list|file|vault)|\btom('s)?\b|book ?keeping|master password|list of passwords/] },
      ],
      stuck: {
        nudge: "Write it for someone who has never heard the word hash. Whose account would worry them most, and what would they do today?",
        hint: "Lead with the password that is both easy to crack and opens an inbox with nothing else asked. Then say what changes today, who has to be told, and what follows this week.",
        why: "A senior partner reads the first two sentences and decides. The worst account and today's action must be in them, in plain words.",
        answer: [
          "The account most at risk is Sam's work email: his leaked portal password is also his email password, and nothing else is asked, so anyone who cracks it can read his inbox and email clients as him.",
          "Today he changes it to a unique password and turns on an authenticator app, and we tell every client in the leaked copy and check whether the ICO must be told; this week every login in passwords.xlsx is changed and moved into the password manager.",
        ],
      },
    },
  ],
  reflectionMinutes: 5,
  reflection: [
    {
      id: "q1",
      topic: { id: "w1t1", title: "How your password is really stored" },
      question: "passwords.xlsx has never leaked, yet you rated a stolen copy of it worse than the leaked portal copy. Why?",
      options: [
        { id: "a", label: "A spreadsheet is far easier to steal than a database, so it is more likely to leak", reason: "Either can be copied in seconds. The difference is what the thief holds afterwards." },
        { id: "b", label: "The portal's hashes are encrypted with a key, so the attacker still needs the key first", reason: "A hash is not encryption: there is no key. Hashes are guessed, which is why the portal's weak ones fall." },
        { id: "c", label: "The sheet holds the passwords themselves; the portal held one-way hashes to guess at", reason: "Right. A hash cannot be turned back into the password, so even a fast one has to be guessed. A plain-text list needs no cracking at all." },
        { id: "d", label: "The sheet holds the bank login, and banks never store their passwords as hashes", reason: "How the bank stores passwords is the bank's business. The danger is the office's own plain-text copy." },
      ],
      answer: "c",
    },
    {
      id: "q2",
      topic: { id: "w1t2", title: "How attackers crack the stolen file" },
      question: "The portal and the bookkeeping app both store hashes. Why would most portal passwords fall in minutes, but few of the app's?",
      options: [
        { id: "a", label: "MD5 is fast and unsalted, so guesses run in billions; bcrypt is slow, with a salt each", reason: "Right. Speed decides how many guesses a second, and salt decides whether one guess tests every account at once. The app has both defences; the portal has neither." },
        { id: "b", label: "The app's hashes are longer, and a longer hash takes far longer to run backwards", reason: "No hash is run backwards, whatever its length. Cracking is guessing, and bcrypt makes each guess slow." },
        { id: "c", label: "The portal is older, and hashes slowly wear out and get easier to read over the years", reason: "Hashes do not wear out. MD5 was always fast, which is what makes it a poor choice for passwords." },
        { id: "d", label: "The app's users all chose stronger passwords than the portal's clients ever did", reason: "Nothing says so: Tom used Brightwater1 on both. The difference is how each one stores what it is given." },
      ],
      answer: "a",
    },
    {
      id: "q3",
      topic: { id: "w1t3", title: "Building passwords worth trusting" },
      question: "Priya's portal password is in the leak too, yet nothing more is needed for her. What made the difference?",
      options: [
        { id: "a", label: "She put symbols in her password, and cracking tools cannot try symbols", reason: "Cracking tools try symbol swaps early. What kept her safe is that the passphrase opened nothing else." },
        { id: "b", label: "The portal is retired, so a leaked portal password is never a risk to anyone", reason: "Sam's leaked portal password still opens his email. A retired site's password matters wherever else it was used." },
        { id: "c", label: "Her account sat in a newer part of the portal that the leaked copy left out", reason: "Her address is in the copy, with Sam's, Tom's and Leila's. What differs is the password she chose." },
        { id: "d", label: "It was a long passphrase used nowhere else, so even cracked it opens nothing", reason: "Right. A unique password keeps one breach to one site, and length makes it slow to crack at all. Reuse is what turns someone else's leak into your problem." },
      ],
      answer: "d",
    },
    {
      id: "q4",
      topic: { id: "w1t4", title: "The second lock: multi-factor authentication" },
      question: "Leila reused her password on her email, just like Sam. Why is her account lower down the list?",
      options: [
        { id: "a", label: "Her password is longer than Sam's, so the attacker will give up before it cracks", reason: "Nothing says her password is longer. What stands in the attacker's way is the code from her phone." },
        { id: "b", label: "Her email asks for an app code too, and the attacker has her password, not her phone", reason: "Right. A second factor is a different kind of proof, so a stolen password alone is not enough. She still changes the password, so one lock is never all that stands in the way." },
        { id: "c", label: "Attackers always go after partners first, so an office manager's account is rarely tried", reason: "Attackers try every cracked address they hold, automatically. A job title protects nobody." },
        { id: "d", label: "Her email checks where she signs in from, and turns away sign-ins from abroad", reason: "Nothing says it does, and an attacker can sign in from anywhere. The protection she has is the app code." },
      ],
      answer: "b",
    },
    {
      id: "q5",
      topic: { id: "w1t5", title: "Lock down your own accounts" },
      question: "Why does Sam's email come before passwords.xlsx, even though the spreadsheet holds the bank login?",
      options: [
        { id: "a", label: "His email is open to anyone who cracks the copy, and email resets almost everything else", reason: "Right. Fix what is already exposed first, and email first of all: whoever holds the inbox can reset other logins and email clients as him." },
        { id: "b", label: "Spreadsheets are safe on a shared drive, as long as only staff can open the drive", reason: "All seven staff can open it, and so could anyone who gets into one of their accounts. It moves this week, just second." },
        { id: "c", label: "Bank logins matter less to an accountant than email does, so the bank can wait", reason: "The bank login matters a lot. The order follows what is exposed today: nothing says the sheet has leaked, but Sam's password has." },
        { id: "d", label: "A password manager takes weeks to set up, so it is quicker to start with Sam's email", reason: "Nothing says it takes weeks. The order follows what is exposed, not what is quickest." },
      ],
      answer: "a",
    },
  ],
  deliverable: {
    title: "Brightwater Accountants: after the leak",
    subtitle: "For the senior partner \u00b7 practice exercise \u00b7 Cyber Pro Module 3 Extension",
    fileName: "brightwater-password-review",
    heading: "A one-page password review, written by you",
    sections: [
      {
        heading: "Who we tell",
        lines: [
          "Every client and member of staff in the leaked copy: change that password wherever else it was used.",
          "The ICO: check whether the leak must be reported, within 72 hours of the company finding out.",
        ],
      },
    ],
    tables: [
      { from: "stores", heading: "Where the passwords live" },
      { from: "staff", heading: "Staff addresses in the leaked copy" },
    ],
    opening: "write",
    topCheck: "top",
    topNote: {
      met: "Your opening names the same top risk as the model answer: Sam's email.",
      missed: "The model answer leads with Sam's email, which his leaked password opens with nothing else asked: compare your opening with it.",
    },
    notes: [
      "A hash has to be guessed; a plain-text list only has to be read. Never keep passwords in a document.",
      "Fast, unsalted hashes fall in minutes. A unique password keeps one breach to one site.",
      "A second step from an app stops a stolen password on its own. Fix email first: it resets everything else.",
    ],
  },
  doneLine: "It is another piece of evidence for the portfolio you assemble in Module 21.",
};

export default module03Extension;
