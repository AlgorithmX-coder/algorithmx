/* Case 018 Extension: The Small Ask (Cyber Explorers, ages 10-13).
 *
 * Optional, about 15 minutes, offered once Case 018 (Black Hat) is closed.
 * The recruiter is fishing again, and this time he's watching Omar. Entirely
 * new evidence, a step harder than the case, and ONLY the skills of this
 * case and the ones before it:
 *   - dual-use: the same skill protects or harms, and permission and intent
 *     decide which. White hat (permission, reports what they find), grey hat
 *     (pokes uninvited, even meaning no harm, still against the rules),
 *     black hat (no permission, out to take or harm);
 *   - responsible disclosure: found a flaw? Tell the owner or a trusted
 *     adult privately. Don't use it, don't post it, don't shame anyone;
 *   - the recruiter's levers (flattery, easy money, just a test, secrecy)
 *     and the red flags of a bad offer (secret, rushed, paying for access).
 *     An honest offer survives daylight: it says who it is and welcomes an
 *     adult;
 *   - the play: spot talent, flatter, small ask, bigger ask, trapped. Refuse
 *     the small ask. It's never too late: stop, keep the messages, tell a
 *     trusted adult, then report and block.
 * Everything is pretend. GameHub is the course's own; Omar, Priya, Ms Patel
 * and every account here are made up. Handled abstractly, as a con.
 *
 * FACT TABLE (every stage, hint and debrief line is written from this):
 *   Stage 1, nine people. White 3: the Year 11 coding club, asked by the
 *   school to test its homework site, reports three bugs to the IT team;
 *   Omar sees by accident that the library site shows other pupils' loans,
 *   tells the librarian privately and changes nothing; Priya, invited by
 *   GameHub to test a new level, sends a glitch in on GameHub's own bug
 *   form. Grey 3: a Year 9 tests a cafe's wifi without asking the owner,
 *   breaks nothing; a boy tries a few guesses at the school's admin login,
 *   planning to tell a teacher afterwards; someone pokes at a stranger's game
 *   site's login for an evening, takes nothing. Black 3: someone breaks into
 *   players' accounts and sells the skins; someone guesses a classmate's
 *   password and posts embarrassing messages as her; someone gets into a
 *   shop's website and copies its customer list to sell.
 *   Stage 2, three offers. A library poster: Saturday Code Club, ages 11 to
 *   14, run by Ms Patel and two volunteers named on the back, a parent or
 *   carer signs first (honest). A GameHub DM from an account with no photo,
 *   joined this week: too good for that little school club, my crew could
 *   use you, easy money, just a test, keep it between us (con: levers). An
 *   email saying it's from a security team: 5,000 GameHub coins for the
 *   login to your school portal, offer ends tonight (con: red flags).
 *   Stage 3, the same kind of account (no photo, joined this week) asks for
 *   the school portal login as a tiny favour, then says he's in too deep and
 *   will be in trouble too if he tells. Omar refuses, sees through it, stops
 *   replying, keeps the chat and tells his dad that evening, and together
 *   they report the account in GameHub and block it.
 *
 * WREN says the briefing, each stage's instruction and the closing line,
 * word for word as written here (scripts/wren-voice-scripts/mission18ext.mjs),
 * and every piece of answer feedback and each debrief question (voice.ts
 * builds those lines from this file; content.test.ts checks them against the
 * script). Spoken text follows scripts/lint-wren-voice-scripts.mjs: no quote
 * marks, no handles or symbols, no capitals for stress, short sentences, and
 * no spoken line opens on a name. */

import type { ExplorersExtension } from "./types";

export const CASE18_EXTENSION: ExplorersExtension = {
  caseNo: 18,
  caseId: "explorers-m18",
  title: "The Small Ask",
  minutes: 15,
  solidify: "Nine people to sort by their hat, three offers to call honest or a con, and a recruiter's small ask to help a friend refuse. The same skills as the case, a step harder.",
  skills: [
    "Permission and intent decide the hat, never the skill",
    "An honest offer survives daylight; a con pulls levers and raises red flags",
    "Refuse the small ask: stop, keep the messages, tell a trusted adult",
  ],

  briefing: {
    text: "Welcome back, Agent. You closed Black Hat, but the recruiter is fishing again, and this time he's watching Omar. You'll work this one alone, in three stages. It's optional, and nothing rides on it. Your rank stays exactly where it is. It's here to make your skills rock solid. Ready?",
    voice: "/audio/wren/m18-ext-briefing.mp3",
    plan: [
      "Which hat? Sort nine people: white hat, grey hat or black hat.",
      "Honest or a con? Make the smart call on three offers, then say why.",
      "The small ask: help Omar out of the recruiter's play, one step at a time.",
    ],
  },

  stages: [
    /* --------------------------------------------- stage 1: which hat */
    {
      kind: "sort",
      id: "hats",
      title: "Which hat?",
      minutes: 5,
      instruction:
        "First, the hats. Nine people, all with real skills. For each one, ask two questions. Did they have permission? And were they trying to help, or to take? Then sort them.",
      voice: "/audio/wren/m18-ext-s1.mp3",
      noun: "cards",
      bins: [
        { id: "white", label: "White hat", hint: "permission, or a quiet report" },
        { id: "grey", label: "Grey hat", hint: "uninvited, means no harm" },
        { id: "black", label: "Black hat", hint: "no permission, out to harm" },
      ],
      items: [
        {
          id: "club",
          meta: "THE SCHOOL'S NEW HOMEWORK SITE",
          text: "The school asks the Year 11 coding club to test it. They find three bugs and report them to the IT team.",
          bin: "white",
          why: "Asked to test, and they reported what they found. Permission and helping, so that's a white hat.",
          hint: "Look for two things. Did they have permission? And what did they do with what they found?",
        },
        {
          id: "library",
          meta: "THE LIBRARY SITE",
          text: "By accident, Omar sees that it shows other pupils' book loans. He tells the librarian privately and changes nothing.",
          bin: "white",
          why: "He didn't go poking, and he didn't use it. Telling the owner quietly is responsible disclosure, the mark of a white hat.",
          hint: "He found it by accident. What matters is what he did next, and who he told.",
        },
        {
          id: "testers",
          meta: "A NEW GAMEHUB LEVEL",
          text: "GameHub invites players to test it before launch. Priya finds a glitch and sends it in on GameHub's own bug form.",
          bin: "white",
          why: "Invited by GameHub, and she reported the glitch to them. Permission, then a report. White hat.",
          hint: "Who invited her in? And where did the glitch go once she found it?",
        },
        {
          id: "cafe",
          meta: "A CAFE'S WIFI",
          text: "A Year 9 tests how safe it is without asking the owner, just to see if he can. He breaks nothing.",
          bin: "grey",
          why: "Nothing broken, but nobody said yes. Poking uninvited is grey hat, and still against the rules.",
          hint: "Breaking nothing isn't the test. Did the owner ever say yes?",
        },
        {
          id: "admin",
          meta: "THE SCHOOL'S ADMIN LOGIN",
          text: "A boy tries a few guesses to show it's weak. He plans to tell a teacher afterwards.",
          bin: "grey",
          why: "A good plan, done the wrong way round. Testing first without permission is grey hat. Report it, and don't try it.",
          hint: "He means well. But did anyone give him permission to try?",
        },
        {
          id: "poke",
          meta: "A STRANGER'S GAME SITE",
          text: "Someone pokes at its login page for an evening, just curious. He takes nothing.",
          bin: "grey",
          why: "Curious, uninvited, and no harm meant. That's the risky middle. Grey hat, and still off limits.",
          hint: "He didn't take anything. Was he invited, though?",
        },
        {
          id: "skins",
          meta: "PLAYERS' GAME ACCOUNTS",
          text: "Someone breaks into them and sells the skins he finds.",
          bin: "black",
          why: "No permission, and out to take. That's black hat, and it's a crime.",
          hint: "Ask both questions. Permission? And was he helping, or taking?",
        },
        {
          id: "posts",
          meta: "A CLASSMATE'S ACCOUNT",
          text: "Someone guesses her password and posts embarrassing messages as her.",
          bin: "black",
          why: "No permission, and out to hurt her. Black hat, aimed at a person.",
          hint: "Was this to help her, or to hurt her? And did she ever say yes?",
        },
        {
          id: "list",
          meta: "A SHOP'S WEBSITE",
          text: "Someone gets in without permission and copies its customer list to sell.",
          bin: "black",
          why: "In without permission, and taking data to sell. That's a black hat.",
          hint: "What was he trying to do with what he took?",
        },
      ],
      solved:
        "Nine sorted. Three white hats, with permission or a quiet report. Three grey hats, poking uninvited. Three black hats, out to take or to hurt. The skill was never the difference. Permission and intent were.",
    },

    /* --------------------------------------------- stage 2: honest or a con */
    {
      kind: "verdict",
      id: "offers",
      title: "Honest or a con?",
      minutes: 5,
      instruction:
        "Now the offers. Three have reached Omar this week. Some offers are honest, and some are cons. Make the smart call on each one, then pick the reason why.",
      voice: "/audio/wren/m18-ext-s2.mp3",
      noun: "offer",
      ask: "What's the smart call?",
      right: "Right. Now, why?",
      items: [
        {
          id: "codeclub",
          evidence: {
            meta: "A POSTER IN THE SCHOOL LIBRARY",
            text: "Saturday Code Club at the town library, for ages 11 to 14. Run by Ms Patel and two volunteers, named on the back. A parent or carer signs the form first.",
          },
          choices: [
            { text: "Ask his mum, then sign up", correct: true },
            { text: "Say no, every offer is a trap" },
            { text: "Join quietly, so nobody can say no" },
          ],
          hint: "Not quite. Check it for the red flags. Is anything secret, rushed, or paying for access?",
          reasons: [
            { text: "Posters can't be used for cons", why: "They can. Cons come on paper too. What makes this one honest is who it lets in on it." },
            { text: "Clubs at libraries are always safe", why: "Not because it's at a library. Because it names the people, and it wants a parent to know." },
            { text: "It names who runs it, and wants a parent in", correct: true, why: "Right. An honest offer survives daylight. It says who it is, and it welcomes an adult." },
            { text: "It's for ages 11 to 14, so it must be meant for him", why: "Being the right age proves nothing. A con can aim at his age too." },
          ],
        },
        {
          id: "crew",
          evidence: {
            meta: "A DM ON GAMEHUB · no photo, joined this week",
            text: "You're way too good for that little school club. My crew could use you. Easy money, and it's just a test. Keep it between us, yeah?",
          },
          choices: [
            { text: "Say yes now, before someone else gets it" },
            { text: "Ask for more details, then decide alone" },
            { text: "Stop replying, and tell an adult", correct: true },
          ],
          hint: "Not quite. Read the words slowly. What is each line trying to make Omar feel?",
          reasons: [
            { text: "Flattery, easy money and secrecy are levers", correct: true, why: "Right. Three levers in one message. A real chance doesn't need to butter him up, or swear him to silence." },
            { text: "Strangers aren't allowed to send messages on GameHub", why: "They can send them. What matters is what the message is pulling on." },
            { text: "Easy money is only a problem if he gets caught", why: "Getting caught isn't the test. Easy money for a job nobody explains is the reward lever." },
            { text: "The account has no photo, so it's fake", why: "A missing photo proves nothing on its own. The levers in the words give it away." },
          ],
        },
        {
          id: "coins",
          evidence: {
            meta: "AN EMAIL · says it's from a security team",
            text: "We'll give you 5,000 GameHub coins for the login to your school portal, so we can check it's safe. This offer ends tonight.",
          },
          choices: [
            { text: "Hand it over, it's to check it's safe" },
            { text: "Say no, and show a teacher the email", correct: true },
            { text: "Ask for 10,000 coins instead" },
          ],
          hint: "Not quite. Forget who it says it is. Check it for the red flags of a bad offer.",
          reasons: [
            { text: "Security teams only ever write by letter, not email", why: "They can email. Who it says it is doesn't settle it. What it asks for does." },
            { text: "5,000 coins is far too few to be real", why: "The number isn't the point. Trading coins for a login is." },
            { text: "Coins can't be given away by email", why: "They can. The coins aren't the problem. The trade is." },
            { text: "It pays for a login, against the clock", correct: true, why: "Right. Coins for access, with a clock on it. Two red flags, whoever says they sent it." },
          ],
        },
      ],
      solved:
        "Three offers, three calls. The club passed in daylight, with names and a parent in. The crew pulled three levers. The coins email traded for access against the clock. Say no, and tell an adult.",
    },

    /* --------------------------------------------- stage 3: the small ask */
    {
      kind: "response",
      id: "ask",
      title: "The small ask",
      minutes: 5,
      instruction:
        "Last stage, Agent. The recruiter has come back with his small ask, and Omar has forwarded it to you. Help him out, one step at a time.",
      voice: "/audio/wren/m18-ext-s3.mp3",
      friend: "Omar",
      forwarded: {
        fromName: "A GameHub account with no photo",
        address: "in his DMs · joined this week",
        body: "Tiny favour first. Send me the login for your school portal. Nothing happens to you, promise. Then we'll talk about the real job.",
      },
      friendSays: "It's that stranger again. If I just send it, maybe he'll leave me alone?",
      steps: [
        {
          id: "small",
          prompt: "There it is, the small ask. What should Omar do?",
          options: [
            {
              text: "Send it, it's only one login, and he promised",
              outcome: "The stranger has a school login now, and a hold over Omar.",
              why: "The small ask is the hook for the big one. That one login is the whole point.",
            },
            {
              text: "Refuse it. No rule-breaking favours",
              correct: true,
              outcome: "The ask goes nowhere. There's nothing to build the next one on.",
              why: "Right. The whole play falls apart at the first no.",
            },
            {
              text: "Ask what the real job is first, then decide",
              outcome: "Now they're talking about the job, and the stranger hears a maybe.",
              why: "There's nothing to decide. A rule-breaking ask is a no, whatever comes after it.",
            },
            {
              text: "Ask for something back in return",
              outcome: "Now they're agreeing terms, and Omar is part of the deal.",
              why: "Bargaining is still saying yes. Refuse the ask instead.",
            },
          ],
          log: "Refused the small ask.",
        },
        {
          id: "trapped",
          prompt: "Next message: You already talked to me. Tell anyone, and you'll be in trouble too. What's true?",
          options: [
            {
              text: "He can always stop, and still tell an adult",
              correct: true,
              outcome: "He sees the lie for what it is. The way out is still open.",
              why: "Right. It's never too late to stop, and saying no never gets him in trouble.",
            },
            {
              text: "He's in too deep now, so he should keep quiet",
              outcome: "The secret grows, and the stranger keeps his hold.",
              why: "That's the trap talking. Nobody is ever in too deep to stop.",
            },
            {
              text: "He should delete the whole chat and hope it stops",
              outcome: "The messages are gone, and so is the proof an adult would need.",
              why: "Deleting throws the evidence away. Keep it, and tell someone.",
            },
            {
              text: "He should sort it out alone, so nobody worries",
              outcome: "He's alone with the stranger, which is just what the stranger wants.",
              why: "Secrecy is the lever. A trusted adult breaks it.",
            },
          ],
          log: "Saw through the trap. It's never too late.",
        },
        {
          id: "exit",
          prompt: "Omar is taking the exit. What exactly does he do?",
          options: [
            {
              text: "Reply one last time, to tell the stranger off",
              outcome: "The stranger gets one more reply, and one more chance to pull a lever.",
              why: "Every reply keeps the chat alive. Stop replying.",
            },
            {
              text: "Wait a week, and see if the messages stop",
              outcome: "The week goes by, and the messages keep coming.",
              why: "Waiting leaves him alone with it. The exit is today.",
            },
            {
              text: "Post the chat online, to shame the stranger",
              outcome: "The chat spreads, and the stranger knows he's been rumbled.",
              why: "Shaming isn't the move, and posting spreads it. Hand it to an adult, quietly.",
            },
            {
              text: "Stop, keep the chat, and tell an adult",
              correct: true,
              outcome: "His dad sees the messages that evening. He isn't alone with it any more.",
              why: "Right. Stop, keep the evidence, and bring in a trusted adult. That's the exit, and it's always open.",
            },
          ],
          log: "Stopped, kept the messages, and told his dad.",
        },
        {
          id: "report",
          prompt: "His dad has seen everything. What do they do together?",
          options: [
            {
              text: "Message the stranger from his dad's account",
              outcome: "The stranger gets a reply, and a second account to work on.",
              why: "Never answer back. Report it, and let the app deal with it.",
            },
            {
              text: "Break into the stranger's account to see who he is",
              outcome: "Now Omar is the one getting in without permission.",
              why: "That's the black hat path, whoever it's aimed at. Report it, and let the platform act.",
            },
            {
              text: "Report it in GameHub, then block it",
              correct: true,
              outcome: "The account goes to the people who can shut it down, and the chat goes quiet.",
              why: "Right. The report protects the next kid he messages, and the block keeps him out.",
            },
            {
              text: "Nothing more, it's all over now",
              outcome: "The stranger moves on to the next kid in the club.",
              why: "It isn't over for the next kid he messages. Report it.",
            },
          ],
          log: "Reported the account, and blocked it.",
        },
      ],
      solved:
        "Line held. The small ask refused, the trap seen through, the exit taken with his dad, and the account reported and blocked. The recruiter got nothing, Agent.",
    },
  ],

  /* Shown in this order, never shuffled. The right one sits second, third,
   * first, fourth and second; content.test.ts keeps it varied. */
  reflection: [
    {
      q: "The Year 9 at the cafe broke nothing at all. So why was he still a grey hat?",
      skill: "Permission and intent",
      options: [
        { text: "Cafe wifi isn't a real system", reason: "It is. And it belongs to the owner, who never said yes." },
        { text: "Nobody gave him permission to test it", correct: true, reason: "Right. Permission decides, not the outcome. Without it, the same test is against the rules." },
        { text: "He'd have had to break something to be a white hat", reason: "Breaking things is the opposite of a white hat. White hats ask first." },
        { text: "Grey hats are the ones who get caught", reason: "Getting caught isn't it. He's grey because nobody said yes." },
      ],
    },
    {
      q: "Why did Omar tell the librarian quietly, instead of posting the flaw so it got fixed faster?",
      skill: "Responsible disclosure",
      options: [
        { text: "Posting it would get him a detention", reason: "Maybe, but that's not why. Think about who else would read it." },
        { text: "Librarians can fix any website straight away", reason: "They might not fix it themselves. But they can get it to the person who can." },
        { text: "Posting it hands the flaw to crooks first", correct: true, reason: "Right. A posted flaw is a map for crooks, before it's fixed. Quiet reporting protects the pupils whose loans were showing." },
        { text: "The flaw wasn't serious enough to post about online", reason: "Serious or not, posting it isn't the move. Report it privately, every time." },
      ],
    },
    {
      q: "The code club poster and the crew message both offered Omar something. What made one of them honest?",
      skill: "An honest offer survives daylight",
      options: [
        { text: "It named who runs it and welcomed a parent", correct: true, reason: "Right. An honest offer is fine in daylight. It says who it is, and it wants an adult to know." },
        { text: "It was printed on paper instead of sent online", reason: "Paper can lie too. It's the names and the parent that count." },
        { text: "It was pinned up in a library, where it's safe", reason: "Where it's pinned isn't it. It's who it lets in on it." },
        { text: "It didn't mention any money", reason: "Leaving money out helps, but it isn't the test. Secrecy, pressure and paying for access are." },
      ],
    },
    {
      q: "Why does refusing the small ask stop the recruiter's whole play?",
      skill: "The recruiter's play",
      options: [
        { text: "Recruiters always give up after one no", reason: "Not always. But with no first step, there's nothing to trap him with." },
        { text: "The small ask is the only part that's against the rules", reason: "The bigger asks are worse. The small one matters because it's the first." },
        { text: "It proves to the recruiter how clever he is", reason: "Proving anything to him isn't the point. Refusing is." },
        { text: "Every bigger ask is built on the small one", correct: true, reason: "Right. Small ask, bigger ask, trapped. Refuse the first step, and the staircase goes nowhere." },
      ],
    },
    {
      q: "The stranger said Omar was in too deep to stop. Why was that a lie?",
      skill: "Your exit",
      options: [
        { text: "Omar hadn't sent him anything yet", reason: "True, but even if he had, it would still be a lie. Anyone can stop, at any point." },
        { text: "It's never too late to stop and tell an adult", correct: true, reason: "Right. The exit is always open, and saying no never gets him in trouble." },
        { text: "The stranger had already been blocked by then", reason: "He hadn't been, not yet. The exit was open anyway, and it always is." },
        { text: "Strangers online are never allowed to threaten anyone", reason: "Allowed or not, threats happen. The answer is the same. Stop, and tell an adult." },
      ],
    },
  ],

  debrief: {
    proved: [
      "You sorted nine people by their hat, and showed that permission and intent decide, never the skill.",
      "You called three offers: one honest, and two cons, with the levers and red flags named.",
      "You helped Omar refuse the small ask, see through the trap, take the exit and report the account.",
    ],
    text: "Line held, Agent. You sorted the hats, read the offers, and helped Omar refuse the small ask and walk out the exit. Your skills are real, and so is your line. Extension done.",
    voice: "/audio/wren/m18-ext-debrief.mp3",
  },
};
