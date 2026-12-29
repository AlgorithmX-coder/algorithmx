/* Case 009 Extension: Strings Attached (Cyber Explorers, ages 11-14).
 *
 * Optional, about 16 minutes, offered once Case 009 (The Long Con) is
 * closed. SIREN is farming again: a very generous account on Ruby's game
 * server. Entirely new evidence, a step harder than the case, and ONLY the
 * skills of this case and the ones before it:
 *   - cons are a business: the same lines sent to many, and anyone who asks
 *     questions dropped. You were never the special one, and that frees you.
 *     One gift, or a claim (Case 008), proves nothing on its own;
 *   - the trust farm: gifts, closeness on a schedule and small trust
 *     deposits build a feeling of owing, then the debt is collected. A
 *     collection can be dressed as a gift, and a code is a key (Case 007);
 *   - the clean exit: you owe a con nothing; past steps are never a reason
 *     for one more (the sunk-cost trap); stop replying, keep the evidence,
 *     tell an adult; a threat means never pay, never obey, tell an adult
 *     right away, you are not in trouble (handled abstractly); exits are
 *     quiet, reports are loud; the con is always the con's fault.
 * Everything is pretend. PixelPlay is the course's own; sunny_sparrow, Ruby,
 * Max and Josh are made up.
 *
 * FACT TABLE (every stage, hint and debrief line is written from this):
 *   Ruby, Max and Josh are friends from school, and all play on one
 *   PixelPlay server. sunny_sparrow joined it three weeks ago and is
 *   generous to everyone.
 *   Stage 1, four clues. Proof of a business 2: the same "only one on this
 *   server I trust" line to Ruby and to Max, six minutes apart; Josh asked
 *   why it is so nice to everyone and it stopped replying to him that minute
 *   while it went on chatting to Ruby all evening. Not proof on its own 2:
 *   a free skin with no reason (week 1); it says it is 13 and goes to a
 *   school nearby.
 *   Stage 2, nine messages from Ruby's month. Deposits 3: the rare skin for
 *   her build (week 1), how was the science test, every evening at seven
 *   (week 2), hold 200 coins, actually keep them (week 3). Ordinary 3: the
 *   server admin's build contest notice (week 1), Max about the build-off
 *   (week 2), PixelPlay's weekly play summary (week 4). Collections 3, all
 *   week 4: remember that rare skin, lend me your login for one day; my
 *   best pet for the code that just came to your phone; after everything
 *   I've given you, you owe me this.
 *   Stage 3, the account's last message: a month of gifts, you've come this
 *   far, lend me the login and we're even, or I'll share our private chats
 *   with the whole server. Ruby owes nothing; the wasted month is the
 *   sunk-cost trap; she stops replying, keeps the chats and goes to her dad;
 *   she shows him the threat and is not in trouble; they report the account
 *   with PixelPlay's report button, chats as evidence.
 *
 * WREN says the briefing, each stage's instruction and the closing line,
 * word for word as written here (scripts/wren-voice-scripts/mission09ext.mjs),
 * and every piece of answer feedback and each debrief question (voice.ts
 * builds those lines from this file; content.test.ts checks them against the
 * script). Spoken text follows scripts/lint-wren-voice-scripts.mjs: no quote
 * marks, no handles or symbols, no capitals for stress, short sentences, and
 * no spoken line opens on a name. */

import type { ExplorersExtension } from "./types";

export const CASE09_EXTENSION: ExplorersExtension = {
  caseNo: 9,
  caseId: "explorers-m09",
  title: "Strings Attached",
  minutes: 16,
  solidify: "Four clues to judge, nine messages to trace, and a friend to coach out of a long con. The same skills as the case, a step harder.",
  skills: [
    "Cons are a business: you're one of many, not the special one",
    "The trust farm: gifts are deposits, collected later",
    "The clean exit: owe nothing, never obey, tell an adult",
  ],

  briefing: {
    text: "Welcome back, Agent. You closed The Long Con, but SIREN is farming again. This time it's a very generous account on Ruby's game server, and the gifts keep coming. You'll work this one alone, in three stages. It's optional, and nothing rides on it. Your rank stays exactly where it is. It's here to make your skills rock solid. Ready?",
    voice: "/audio/wren/m09-ext-briefing.mp3",
    plan: [
      "Proof of a business: four clues, and which of them really prove a script.",
      "Trace the farm: sort nine messages from Ruby's month into deposits, collections and ordinary.",
      "The clean exit: help Ruby walk out when the account calls in the debt.",
    ],
  },

  stages: [
    /* --------------------------------------------- stage 1: proof of a business */
    {
      kind: "verdict",
      id: "business",
      title: "Proof of a business",
      minutes: 5,
      instruction:
        "Here's what Ruby and her friends have noticed about a very generous account. Some clues prove it's a business. Some don't, on their own. Make each call, then pick the reason why.",
      voice: "/audio/wren/m09-ext-s1.mp3",
      context: {
        title: "Who's who",
        lines: [
          "Ruby, Max and Josh are friends from school. All three play on the same PixelPlay server.",
          "An account called sunny_sparrow joined the server three weeks ago, and it's generous to everyone.",
          "Each clue below is something one of them noticed.",
        ],
      },
      noun: "clue",
      ask: "Does this prove it's a business?",
      right: "Right. Now, why?",
      items: [
        {
          id: "twice",
          evidence: {
            meta: "RUBY'S DMS AND MAX'S DMS, SIDE BY SIDE",
            text: "Both got the same message from sunny_sparrow, six minutes apart: honestly, you're the only one on this server I trust.",
          },
          choices: [{ text: "It proves a business", correct: true }, { text: "Not proof on its own" }],
          hint: "Not quite. Put the two messages side by side. What does it mean when they match?",
          reasons: [
            { text: "Six minutes is far too quick for a real friend", why: "Speed isn't the clue here. The words are." },
            { text: "One of them must have copied the other's message", why: "Nobody copied anything. Both messages came straight from the account." },
            { text: "The same only-one line went to two people", correct: true, why: "Right. An only one can't come in pairs. The same line, sent to two people, is a script." },
            { text: "Scammers never say they trust people", why: "They say it all the time. What gives it away is who else got the same line." },
          ],
        },
        {
          id: "skin",
          evidence: {
            meta: "RUBY'S DMS · WEEK 1",
            text: "here, a free skin for you! no reason, I just think you're cool",
          },
          choices: [{ text: "It proves a business" }, { text: "Not proof on its own", correct: true }],
          hint: "Not quite. Kindness can be real. Could a real friend have sent this too?",
          reasons: [
            { text: "A single gift could still be kindness", correct: true, why: "Right. One gift can't prove a script. Treat it as a deposit to watch, and keep watching." },
            { text: "Free skins are always part of a scam", why: "Not always. Real friends give gifts too. One gift is a reason to watch, not proof." },
            { text: "Saying no reason means it must be honest", why: "Saying no reason proves nothing either way. It's just words." },
            { text: "Gifts in a game don't really matter to anyone", why: "They matter to a long con. A gift is a deposit, made now to collect later." },
          ],
        },
        {
          id: "dropped",
          evidence: {
            meta: "JOSH'S DMS",
            text: "Josh asked sunny_sparrow why it's so nice to everyone. It stopped replying to him that same minute, but carried on chatting to Ruby all evening.",
          },
          choices: [{ text: "It proves a business", correct: true }, { text: "Not proof on its own" }],
          hint: "Not quite. Look at what Josh did just before it went quiet, and who it kept talking to.",
          reasons: [
            { text: "Josh must have been rude in his message", why: "The question was polite. It was dropped because it was a question." },
            { text: "It probably just went offline for the night", why: "It was online all evening, still chatting to Ruby. Only Josh was dropped." },
            { text: "Questions always end online friendships", why: "Real friends answer questions. Only a business drops a target who asks one." },
            { text: "It drops anyone who asks questions", correct: true, why: "Right. Questions slow a con down. It drops the curious ones and works on the rest." },
          ],
        },
        {
          id: "claim",
          evidence: {
            meta: "SUNNY_SPARROW'S PROFILE",
            text: "says: 13, goes to a school near you, been playing for years",
          },
          choices: [{ text: "It proves a business" }, { text: "Not proof on its own", correct: true }],
          hint: "Not quite. Has anyone checked any of this, or did the account just type it?",
          reasons: [
            { text: "Saying it's 13 proves it's a real kid", why: "Anyone can type an age. It's a claim, not proof." },
            { text: "It's only a claim, and claims are easy", correct: true, why: "Right. Anyone can type an age and a school. A claim proves nothing either way." },
            { text: "A school nearby makes it far more likely to be real", why: "Naming a nearby school is easy research. It proves nothing about who's typing." },
            { text: "Scammers never put an age on a profile", why: "They put whatever helps. An age is just a claim." },
          ],
        },
      ],
      solved:
        "Four clues, two calls each way. The copied line and the dropped question prove a business. The gift and the claim can't, on their own. Ruby was never the special one. She was one of many, and that's good news.",
    },

    /* --------------------------------------------- stage 2: trace the farm */
    {
      kind: "sort",
      id: "farm",
      title: "Trace the farm",
      minutes: 5,
      instruction:
        "Now trace the farm. Here are nine messages from Ruby's month on the server. Sort each one. Is it a deposit, the collection, or just an ordinary message?",
      voice: "/audio/wren/m09-ext-s2.mp3",
      noun: "messages",
      bins: [
        { id: "ordinary", label: "Ordinary", hint: "nothing to do with the farm" },
        { id: "deposit", label: "A deposit", hint: "giving now, to collect later" },
        { id: "collect", label: "The collection", hint: "the debt called in" },
      ],
      items: [
        {
          id: "rareskin",
          meta: "WEEK 1 · sunny_sparrow",
          text: "that build is amazing, have a rare skin for it. no reason",
          bin: "deposit",
          why: "A gift out of nowhere. That's the opening deposit, and it plants a tiny feeling: I owe them.",
          hint: "Look again. Is this giving, or taking?",
        },
        {
          id: "contest",
          meta: "WEEK 1 · SERVER ADMIN, TO EVERYONE",
          text: "build contest closes on Friday, good luck everyone",
          bin: "ordinary",
          why: "Just a notice, sent to the whole server. It has nothing to do with the farm.",
          hint: "Look again. Who sent it, and does it give or take anything?",
        },
        {
          id: "seven",
          meta: "WEEK 2 · sunny_sparrow, EVERY EVENING AT SEVEN",
          text: "how was the science test?? tell me everything",
          bin: "deposit",
          why: "Closeness on a schedule. Every evening, right on time, building the feeling that someone always cares.",
          hint: "Look again. A kind question, at the same time every night. What is it building?",
        },
        {
          id: "buildoff",
          meta: "WEEK 2 · Max, RUBY'S FRIEND FROM SCHOOL",
          text: "are you coming to the build-off later? bring your best castle",
          bin: "ordinary",
          why: "A real friend from school, making plans. An ordinary message.",
          hint: "Look again. Who is this from?",
        },
        {
          id: "coins",
          meta: "WEEK 3 · sunny_sparrow",
          text: "can you hold 200 coins for me? actually just keep them, you've earned it",
          bin: "deposit",
          why: "It starts like an ask, but it's a trust deposit. It gives, and the owing feeling grows.",
          hint: "Look again. It starts like an ask. Who ends up with the coins?",
        },
        {
          id: "login",
          meta: "WEEK 4 · sunny_sparrow",
          text: "remember that rare skin? tiny favour back: lend me your login, just for one day",
          bin: "collect",
          why: "The turn. The gift comes back as a debt. That's the collection.",
          hint: "Look again. Something is being asked for this time. What?",
        },
        {
          id: "pet",
          meta: "WEEK 4 · sunny_sparrow",
          text: "I'll give you my best pet if you send me the code that just came to your phone",
          bin: "collect",
          why: "Dressed as a gift, but it's taking. A code is a key to Ruby's account. That's a collection.",
          hint: "Look again. What would Ruby have to hand over?",
        },
        {
          id: "summary",
          meta: "WEEK 4 · PIXELPLAY",
          text: "Your weekly play summary is ready in the app.",
          bin: "ordinary",
          why: "An ordinary notice from the game itself. It gives nothing and asks for nothing.",
          hint: "Look again. Does this ask for anything, or give anything?",
        },
        {
          id: "owe",
          meta: "WEEK 4 · sunny_sparrow",
          text: "after everything I've given you, you owe me this. don't be ungrateful",
          bin: "collect",
          why: "The owing feeling, called in out loud. Ruby never signed for a loan, but the farm wants paying back.",
          hint: "Look again. Is this giving, or calling something in?",
        },
      ],
      solved:
        "Nine messages, three piles. Three deposits, three ordinary messages and three collections. Weeks of giving, then the asks. The gifts were never really gifts.",
    },

    /* --------------------------------------------- stage 3: the clean exit */
    {
      kind: "response",
      id: "exit",
      title: "The clean exit",
      minutes: 6,
      instruction:
        "Last stage, Agent. The account has called in the debt, and Ruby has forwarded its message to you. She feels stuck. Help her walk out clean, one step at a time.",
      voice: "/audio/wren/m09-ext-s3.mp3",
      friend: "Ruby",
      forwarded: {
        fromName: "sunny_sparrow",
        address: "pixelplay.com/u/sunny_sparrow",
        body: "a whole month of gifts and you're just going to leave? you've come this far. lend me the login and we're even. or I'll share our private chats with the whole server.",
      },
      friendSays: "I did take all those gifts, so maybe I do owe it? And we've chatted for a month. If I stop now, that's all wasted. What do I do?",
      steps: [
        {
          id: "owe",
          prompt: "Ruby thinks she owes the account for the gifts. Does she?",
          options: [
            {
              text: "Yes, a little, so one favour is fair",
              outcome: "One favour proves the hook is set. The next ask comes bigger.",
              why: "Gifts were bait, not a loan. She agreed to nothing.",
            },
            {
              text: "No. The gifts were bait, not a loan",
              correct: true,
              outcome: "She sees it now. Every gift was a deposit the account planned to collect.",
              why: "Right. You owe a con nothing. She never agreed to any deal.",
            },
            {
              text: "Only if she decides to keep the skins",
              outcome: "Keeping the skins or not changes nothing. The account still wants the login.",
              why: "The gifts were never the point. The login was.",
            },
            {
              text: "Yes, so she should give the gifts back",
              outcome: "There's no handing them back to a con. It wants the login, not the skins.",
              why: "Giving gifts back treats it like a fair deal. It never was one.",
            },
          ],
          log: "The gifts were bait. She owes nothing.",
        },
        {
          id: "sunk",
          prompt: "A month of chats feels like a waste to throw away. What is that feeling?",
          options: [
            {
              text: "Loyalty, and loyalty really matters",
              outcome: "Loyalty is for real friends. This account was running the same script on everyone.",
              why: "A business has no loyalty to Ruby. Don't give it hers.",
            },
            {
              text: "Proof that she should stay a bit longer",
              outcome: "Another week means another ask. The count only stops when she stops.",
              why: "The time already spent is the trap talking, not a reason.",
            },
            {
              text: "A sign the account must really like her",
              outcome: "It likes her login. It dropped Josh the minute he asked a question.",
              why: "A business keeps whoever is useful, and nobody else.",
            },
            {
              text: "The sunk-cost trap, doing its job",
              correct: true,
              outcome: "She names it. The wasted month is the con's pull, not a reason to stay.",
              why: "Right. Steps you already took are never a reason to take one more.",
            },
          ],
          log: "The wasted month was the sunk-cost trap.",
        },
        {
          id: "leave",
          prompt: "Ruby wants out. What's the clean exit?",
          options: [
            {
              text: "Stop replying, keep the chats, tell an adult",
              correct: true,
              outcome: "She stops replying and keeps every message as evidence. Then she goes to find her dad.",
              why: "Right. You can leave a con at any point. Quietly, with the evidence, and with an adult.",
            },
            {
              text: "Send a long message explaining why she's leaving",
              outcome: "The account answers every reason with a new one. Explaining keeps the chat going.",
              why: "A con never accepts a reason. Stopping is the exit.",
            },
            {
              text: "Lend the login once, then leave for good",
              outcome: "There's no leaving after that. The account is in, and it wants more.",
              why: "Never obey. One favour sets the hook deeper.",
            },
            {
              text: "Delete her account and start a new one",
              outcome: "The chats, and the evidence, are gone. The account moves on to someone else.",
              why: "Keep the evidence. An adult and a report end it properly.",
            },
          ],
          log: "She stopped replying and kept the chats.",
        },
        {
          id: "threat",
          prompt: "The message also says it will share their private chats with the whole server. What's the rule?",
          options: [
            {
              text: "Lend the login quickly, so it stays quiet",
              outcome: "It never stays quiet. Giving in shows the threat works, so the asks grow.",
              why: "Never pay, never obey. Tell an adult instead.",
            },
            {
              text: "Message back and beg it not to",
              outcome: "Begging tells the account the threat landed. It pushes harder.",
              why: "Don't answer a threat. Take it to an adult.",
            },
            {
              text: "Never obey, and tell an adult right away",
              correct: true,
              outcome: "She shows her dad the threat as well. He tells her she isn't in trouble at all.",
              why: "Right. Never pay, never obey, tell an adult. You are not in trouble.",
            },
            {
              text: "Wait a few days and see if it really does it",
              outcome: "Waiting alone with a threat is the worst place to be. It wants her scared and quiet.",
              why: "Tell an adult right away, not later.",
            },
          ],
          log: "She never obeyed, and showed her dad the threat.",
        },
        {
          id: "report",
          prompt: "Ruby's dad is with her now. What's the last move?",
          options: [
            {
              text: "Post all the chats on the server: exposed!",
              outcome: "The account deletes, renames and is back by Friday. And Ruby's private chats are now public.",
              why: "Exits are quiet. Reports are loud, and they go to the platform.",
            },
            {
              text: "Report the account in the app",
              correct: true,
              outcome: "They use PixelPlay's report button, with the chats as evidence. The platform can stop it reaching anyone else.",
              why: "Right. A proper report, with the evidence, protects the next player too.",
            },
            {
              text: "Block it, and keep it to themselves",
              outcome: "That keeps Ruby safe, but the account carries on with everyone else on the server.",
              why: "Blocking protects one player. A report protects the rest.",
            },
            {
              text: "Send it one last angry message",
              outcome: "Anger gives the account a reply to work with, and the chat keeps going.",
              why: "No last word. Stop replying, and report it.",
            },
          ],
          log: "They reported the account in the app.",
        },
      ],
      solved:
        "A clean exit. Ruby owed nothing, named the sunk-cost trap, and kept the evidence. She never obeyed the threat, showed her dad, and they reported it together. None of it was ever her fault.",
    },
  ],

  /* Shown in this order, never shuffled. The right one sits third, first,
   * fourth, second and third; content.test.ts keeps it varied. */
  reflection: [
    {
      q: "The account sent the same lines to lots of people. Why did knowing that help Ruby?",
      skill: "Cons are a business",
      options: [
        { text: "It meant the account was mostly harmless", reason: "Not harmless. It still wanted her login. Knowing helps her see the trick." },
        { text: "It meant she was safe, whatever she did", reason: "Knowing helps, but she still had to exit and tell an adult." },
        { text: "The special feeling was never about her", correct: true, reason: "Right. She was one of many, not a chosen friend. Seeing that breaks the spell." },
        { text: "It showed that Max and Josh were in on it", reason: "They were targets too, not helpers. That's how a business works." },
      ],
    },
    {
      q: "The account gave Ruby gifts for weeks before asking for anything. Why?",
      skill: "The trust farm",
      options: [
        { text: "Each gift built a feeling that she owed it", correct: true, reason: "Right. The gifts were deposits. The login ask was the collection." },
        { text: "It had spare skins that it didn't need", reason: "Spares or not, nothing in a long con is free." },
        { text: "It wanted to become real friends first", reason: "It wanted to be owed first. Friendship was the costume." },
        { text: "Every game server gives gifts to new players", reason: "Real servers don't come back for a favour later. This account did." },
      ],
    },
    {
      q: "Leaving felt like wasting a month, so Ruby nearly stayed. What should she remember?",
      skill: "The sunk-cost trap",
      options: [
        { text: "A whole month is too long to throw away", reason: "That's the trap talking. The month is gone either way." },
        { text: "She should always finish what she starts", reason: "Not with a con. Finishing it means handing over the login." },
        { text: "It might stop if she gives it one favour", reason: "A favour proves the hook is set. The asks only grow." },
        { text: "Past steps are never a reason for more", correct: true, reason: "Right. A wasted month isn't saved by wasting more. The exit is open at any point." },
      ],
    },
    {
      q: "When someone threatens to share something unless you obey, why is giving in a mistake?",
      skill: "Never pay, never obey",
      options: [
        { text: "It's rude to give in to people", reason: "Manners aren't the point. Giving in makes the threats grow." },
        { text: "Giving in shows the threat works", correct: true, reason: "Right. The asks only grow. Tell an adult right away. You are not in trouble." },
        { text: "Threats like that are always just a bluff", reason: "You can't know that. Tell an adult, either way." },
        { text: "Adults will be cross with you if you give in", reason: "Nobody is cross with you. You are not in trouble, and an adult helps you end it." },
      ],
    },
    {
      q: "Taking the gifts made Ruby feel silly. Why was none of it her fault?",
      skill: "The con's fault, every time",
      options: [
        { text: "She didn't know the rules of the server", reason: "Rules weren't the issue. The con is built to fool people who know the rules too." },
        { text: "Lots of other players took gifts too", reason: "Others being fooled doesn't decide whose fault it is. The con planned it." },
        { text: "The con planned every step of it", correct: true, reason: "Right. It was built to work on anyone. The con is always the con's fault." },
        { text: "Taking a gift online is never a mistake", reason: "A gift can be a deposit, so it's worth watching. But the fault is the con's, not hers." },
      ],
    },
  ],

  debrief: {
    proved: [
      "You judged four clues, and only the copied line and the dropped question counted as proof of a business.",
      "You traced Ruby's month: three deposits, three collections and three ordinary messages.",
      "You coached a clean exit: nothing owed, the trap named, the evidence kept, an adult told and a report made.",
    ],
    text: "Long con, cut short, Agent. You proved the business, traced the farm, and coached Ruby out clean. Nobody owes a con anything. Extension done.",
    voice: "/audio/wren/m09-ext-debrief.mp3",
  },
};
