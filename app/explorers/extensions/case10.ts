/* Case 010 Extension: Sounds Like Gran (Cyber Explorers, ages 10-13).
 *
 * Optional, about 15 minutes, offered once Case 010 (Vishing) is closed.
 * MIMIC is wearing voices again, and one of them sounds exactly like Ben's
 * gran. Entirely new evidence, a step harder than the case, and ONLY the
 * skills of this case and the ones before it:
 *   - seconds of audio make a perfect copy: a voice, a laugh, a nickname or
 *     knowing family facts proves nothing (everything posted is training
 *     data); the con is still urgency, the ask and the recognition trap,
 *     plus a cover story for the strange number (Case 007);
 *   - tells fade: mouth lag and glitches are clues today, gone tomorrow; the
 *     ask (codes, money, secrets) never fades;
 *   - the family code word: never typed, never posted, never recorded, only
 *     said out loud; a dodge of the word is the proof; then call back on the
 *     number you already have, never the one that reached you; tell an
 *     adult and report it.
 * Everything is pretend. Ben, his gran, his dad and Uncle Ray are made up,
 * and so are Biscuit, Otterbrook Owls and every code word here.
 *
 * FACT TABLE (every stage, hint and debrief line is written from this):
 *   Stage 1, two calls ARC caught. Doc 1, a girl at another school, a voice
 *   exactly like her dad's: it's Dad (voice, proves nothing); phone died, on
 *   a mate's (cover story); the match on Saturday (knowing, proves nothing);
 *   the laugh (proves nothing); no time, do something right now (rush); read
 *   out the code that just came (the ask); don't you know your own dad's
 *   voice (recognition trap). Four giveaways. Doc 2, a boy in Year 8, a
 *   face like Uncle Ray: mouth a beat behind (fading), glasses shimmer
 *   (fading), room like his living room (proves nothing), money for a train
 *   ticket now (ask), don't tell your mum (secret ask). Two forever tells.
 *   Stage 2, Ben lives with his dad; Gran lives five minutes away and posts
 *   birthday videos on the family page every year. Three rounds. Round 1:
 *   Biscuit (the dog, in loads of posts), Ben's birthday (on the family page
 *   every year), pickle parade (made up at dinner, only said at home; holds).
 *   Round 2: rainbow toaster (said in last year's birthday video), wobbly
 *   moon (made up in the car, never written or posted; holds), Gran's
 *   first car (she wrote a post about it). Round 3: sock monster (agreed at
 *   the kitchen table, only said out loud; holds), purple wellies (typed in
 *   the family group chat), Otterbrook Owls (Ben's team, in his profile).
 *   Stage 3, a voice note from a number Ben hasn't saved, Gran's voice: on a
 *   friend's phone, something's happened, send the code that's coming. It
 *   calls him Benny (Gran says it twice in last year's birthday video). He
 *   asks for the word; a text from the same number says never mind silly
 *   words, just send the code. He calls Gran's own number from his
 *   contacts: she is at home, fine, sent nothing. He tells his dad; they
 *   report the number in the app; the word stays offline.
 *
 * WREN says the briefing, each stage's instruction and the closing line,
 * word for word as written here (scripts/wren-voice-scripts/mission10ext.mjs),
 * and every piece of answer feedback and each debrief question (voice.ts
 * builds those lines from this file; content.test.ts checks them against the
 * script). Spoken text follows scripts/lint-wren-voice-scripts.mjs: no quote
 * marks, no handles or symbols, no capitals for stress, short sentences, and
 * no spoken line opens on a name. */

import type { ExplorersExtension } from "./types";

export const CASE10_EXTENSION: ExplorersExtension = {
  caseNo: 10,
  caseId: "explorers-m10",
  title: "Sounds Like Gran",
  minutes: 15,
  solidify: "Two cloned calls to read, three rounds of code words, and a voice note that sounds exactly like Gran. The same skills as the case, a step harder.",
  skills: [
    "Voices can be copied: sounding right and knowing things prove nothing",
    "Tells fade, but the ask never does",
    "The family code word, then call back on a number you already have",
  ],

  briefing: {
    text: "Welcome back, Agent. You closed Vishing, but MIMIC is wearing voices again. This time it's Ben's gran, or something that sounds exactly like her. You'll work this one alone, in three stages. It's optional, and nothing rides on it. Your rank stays exactly where it is. It's here to make your skills rock solid. Ready?",
    voice: "/audio/wren/m10-ext-briefing.mp3",
    plan: [
      "Read the calls: tap every giveaway in two cloned calls, then only the tells that never fade.",
      "Pick the code word: three rounds, three ideas each, and only one of them holds.",
      "The voice note: help Ben when a voice exactly like his gran's asks for a code.",
    ],
  },

  stages: [
    /* --------------------------------------------- stage 1: read the calls */
    {
      kind: "spot",
      id: "calls",
      title: "Read the calls",
      minutes: 5,
      instruction:
        "First, two calls ARC caught last week. The voices are perfect, so your ears won't help you. Tap every line that gives the clone away, and leave the lines that prove nothing.",
      voice: "/audio/wren/m10-ext-s1.mp3",
      docs: [
        {
          id: "call",
          app: "ARC FILE · CLONED CALL",
          from: "a voice like her dad",
          ask: "This call came to a girl at another school, in a voice exactly like her dad's. Tap every line that gives the clone away.",
          tellLabel: "Giveaway",
          fineLabel: "Proves nothing",
          lines: [
            { id: "itsdad", text: "Hey, sweetheart, it's Dad.", why: "It sounds exactly like him, but a voice proves nothing now. Seconds of audio make a perfect copy." },
            { id: "mate", text: "My phone died, so I'm on a mate's.", tell: true, why: "A cover story, handed over before anyone asked. It explains away the strange number." },
            { id: "match", text: "How was the match on Saturday? Did you score?", why: "Knowing about the match proves nothing. A clone knows whatever the family posted." },
            { id: "laugh", text: "(laughs) That's my girl.", why: "The laugh is perfect too. Clones copy laughs and sighs. It proves nothing." },
            { id: "rush", text: "Listen, there's no time to explain. I need you to do something right now.", tell: true, why: "The rush. Urgency comes first, always, because thinking is the clone's worst enemy." },
            { id: "code", text: "A code's just come to your phone. Read it out to me, quick.", tell: true, why: "The ask. A code is a key to an account, and the ask is the tell that never fades." },
            { id: "trap", text: "Come on, it's me! Don't you know your own dad's voice?", tell: true, why: "The recognition trap. Ears used to be proof, and machines broke that." },
          ],
          done: "Four giveaways: a cover story, the rush, the ask and the recognition trap. The voice, the match and the laugh proved nothing. Now for a video call.",
        },
        {
          id: "video",
          app: "ARC FILE · VIDEO CALL",
          from: "a face like Uncle Ray",
          ask: "Harder now. This video call came to a boy in Year 8. Tap only the tells that will never fade. Leave the fading ones, and the ones that prove nothing.",
          tellLabel: "Forever tell",
          fineLabel: "Not proof",
          lines: [
            { id: "lag", text: "His mouth moves a beat after his words.", why: "A fading tell. Next year's fakes will fix it. A clue today, but not proof." },
            { id: "train", text: "He asks for money for a train ticket home, sent right now.", tell: true, why: "The ask. Money, codes, secrets. No update will ever remove the ask." },
            { id: "glasses", text: "His glasses shimmer when he turns his head.", why: "A glitch, and glitches fade too. Every update scrubs a few more away." },
            { id: "room", text: "The room behind him looks just like his living room.", why: "His living room is in family photos online. It proves nothing either way." },
            { id: "secret", text: "He says: don't tell your mum, she'll only worry.", tell: true, why: "A secret ask. Keeping adults out is part of the ask, and that never fades." },
          ],
        },
      ],
      solved:
        "Six giveaways across two calls. In the call, a cover story, the rush, the ask and the recognition trap. In the video call, only the asks for money and secrecy will last. Spot with your eyes today, but trust the check forever.",
    },

    /* --------------------------------------------- stage 2: pick the code word */
    {
      kind: "verdict",
      id: "codeword",
      title: "Pick the code word",
      minutes: 4,
      instruction:
        "Now Ben's family needs a code word. Each round, three ideas go head to head. Pick the one that would hold, then pick the reason why.",
      voice: "/audio/wren/m10-ext-s2.mp3",
      context: {
        title: "Ben's family",
        lines: [
          "Ben lives with his dad. His gran lives five minutes away.",
          "Gran posts birthday videos on the family page every year.",
          "Tonight the family is choosing a code word, in three rounds.",
        ],
      },
      noun: "round",
      ask: "Which one would hold as the family code word?",
      right: "Right. Now, why?",
      items: [
        {
          id: "dinner",
          choices: [
            { text: "Biscuit", note: "the dog's name, in loads of family posts" },
            { text: "Ben's birthday", note: "on the family page every year" },
            { text: "pickle parade", correct: true, note: "made up at dinner, only ever said at home" },
          ],
          hint: "Not quite. Has that one ever been online, anywhere at all?",
          reasons: [
            { text: "Silly words are always easier to remember", why: "They are, and that helps. But the real test is where a word has been." },
            { text: "Dog names are too short to be safe", why: "Length isn't the problem. The dog is in loads of posts, so a clone can find it." },
            { text: "It has never been anywhere online", correct: true, why: "Right. A clone is built from what's online. This word never was." },
            { text: "Birthdays are a secret inside a family", why: "This one is on the family page every year. Anyone can read it." },
          ],
        },
        {
          id: "car",
          choices: [
            { text: "rainbow toaster", note: "said out loud in last year's birthday video" },
            { text: "wobbly moon", correct: true, note: "made up in the car, never written or posted" },
            { text: "Gran's first car", note: "she wrote a post all about it" },
          ],
          hint: "Not quite. A clone learns from recordings as well as posts. Where has each one been?",
          reasons: [
            { text: "No recording or post has ever had it", correct: true, why: "Right. The birthday video put rainbow toaster online, and the car was in a post. Only the wobbly moon stayed offline." },
            { text: "Old cars are hard facts to look up", why: "Not when they're in a post. A post is all a clone needs." },
            { text: "Silly phrases are always the safest kind", why: "Rainbow toaster is silly too, but it was said in a video. Silly isn't enough." },
            { text: "Videos don't count, only typed words do", why: "Videos count. A clone learns from any recording, and that one is online." },
          ],
        },
        {
          id: "kitchen",
          choices: [
            { text: "sock monster", correct: true, note: "agreed at the kitchen table, only ever said out loud" },
            { text: "purple wellies", note: "typed into the family group chat, so nobody forgets" },
            { text: "Otterbrook Owls", note: "Ben's football team, named in his profile" },
          ],
          hint: "Not quite. The rule is never typed and never posted. Check each one against both.",
          reasons: [
            { text: "Football teams are hard for a clone to guess", why: "Not when the team is in a profile. A clone reads profiles." },
            { text: "A family chat is private, so it's safe there", why: "Typed means stored. If the chat is ever seen or leaked, the word goes with it." },
            { text: "Short phrases are harder to find online", why: "Length doesn't matter. Where the word has been does." },
            { text: "Only ever said, never typed or posted", correct: true, why: "Right. Typed or posted, a word can leak. Said out loud at home, it can't." },
          ],
        },
      ],
      solved:
        "Three rounds, three words that hold. Each one was made up and only ever said out loud. Every other idea had been online somewhere, or typed. A code word lives in your heads, and nowhere else.",
    },

    /* --------------------------------------------- stage 3: the voice note */
    {
      kind: "response",
      id: "note",
      title: "The voice note",
      minutes: 6,
      instruction:
        "Last stage, Agent. A voice note has reached Ben, in a voice exactly like his gran's. He's forwarded it to you. Help him check it, one step at a time.",
      voice: "/audio/wren/m10-ext-s3.mp3",
      friend: "Ben",
      forwarded: {
        fromName: "Voice note",
        address: "from a number Ben hasn't saved",
        body: "(the words, written out) Benny, love, it's Gran. My phone's broken, so I'm on a friend's. Something's happened and I need help right now. A code is about to come to your phone. Send it to me here, quick, before it runs out.",
      },
      friendSays: "It's her voice, it even does her little laugh. And she called me Benny. Only Gran calls me that. Should I just send the code?",
      steps: [
        {
          id: "first",
          prompt: "It sounds exactly like Gran, and it's urgent. What's Ben's first move?",
          options: [
            {
              text: "Send the code, because the voice is hers",
              outcome: "The code opens Ben's account, and whoever has it is in.",
              why: "Ears can't verify a voice any more. And a code is a key.",
            },
            {
              text: "Slow down, and ask for the family code word",
              correct: true,
              outcome: "He replies: what's our word, Gran? Then he waits.",
              why: "Right. Urgency is the clone's tool. The code word is your check.",
            },
            {
              text: "Ask her a question only Gran would know",
              outcome: "The answer comes back right. It was all on the family page.",
              why: "Knowing things proves nothing. A clone learns from what's online.",
            },
            {
              text: "Play it again and listen for anything robotic",
              outcome: "It sounds perfect, every time. Those tells have faded.",
              why: "Spotting fails in the end. Checking never does.",
            },
          ],
          log: "He slowed down and asked for the code word.",
        },
        {
          id: "nickname",
          prompt: "Ben says: but she called me Benny. Doesn't that prove it's her?",
          options: [
            {
              text: "Yes, nobody else knows that nickname",
              outcome: "Plenty of people could. Gran says it in one of her birthday videos.",
              why: "A nickname is just a fact, and facts get posted.",
            },
            {
              text: "It proves it's someone in the family",
              outcome: "A clone is no one in the family. It just studied them.",
              why: "Knowing the family isn't being the family.",
            },
            {
              text: "No. Knowing things proves nothing",
              correct: true,
              outcome: "He remembers last year's birthday video. Gran calls him Benny in it, twice.",
              why: "Right. A clone knows whatever was posted. Watch what it asks for, not what it knows.",
            },
            {
              text: "It proves her phone really is broken",
              outcome: "A nickname says nothing about a phone. That part was a cover story.",
              why: "Cover stories explain away the strange number. They prove nothing.",
            },
          ],
          log: "The nickname proved nothing.",
        },
        {
          id: "dodge",
          prompt: "A text comes back from the same number: oh love, never mind silly words, just send the code! What does that tell Ben?",
          options: [
            {
              text: "Gran forgot the word because she panicked",
              outcome: "Real Gran would say the word, or laugh and ask why he's being odd.",
              why: "Only a clone needs you to skip the check.",
            },
            {
              text: "The signal must be bad on the friend's phone",
              outcome: "A bad line isn't a tell, and this was a text anyway.",
              why: "A crackle or a typo proves nothing. The dodge does.",
            },
            {
              text: "She's cross, so he had better hurry up",
              outcome: "Hurrying is exactly what the clone wants.",
              why: "Pressure to skip a check is part of the con.",
            },
            {
              text: "Dodging the code word is the real proof",
              correct: true,
              outcome: "He stops. Real Gran would just answer.",
              why: "Right. The dodge is the proof. It's the one check a clone can never pass.",
            },
          ],
          log: "The dodge was the proof.",
        },
        {
          id: "callback",
          prompt: "What does Ben do now?",
          options: [
            {
              text: "Call Gran's own number, from his contacts",
              correct: true,
              outcome: "She picks up at home. Her phone is fine, and she never sent a voice note.",
              why: "Right. Call back on the number you already have, never the one that reached you.",
            },
            {
              text: "Reply to the voice note and ask again",
              outcome: "Another dodge, another push. The chat can't check itself.",
              why: "Asking the clone again only gives it another go.",
            },
            {
              text: "Send the code to be safe, then call her",
              outcome: "Too late by then. The code has already opened his account.",
              why: "Never send a code. Check first, by calling back.",
            },
            {
              text: "Call back the number the voice note came from",
              outcome: "The voice answers again, still sounding just like Gran.",
              why: "That number belongs to the caller. Use the one saved in your contacts.",
            },
          ],
          log: "He called Gran back on her own number.",
        },
        {
          id: "tell",
          prompt: "Gran is fine. What's the last move?",
          options: [
            {
              text: "Delete the voice note and forget about it",
              outcome: "The evidence is gone, and nobody else in the family is warned.",
              why: "Keep it, and tell an adult.",
            },
            {
              text: "Post the voice note online to warn people",
              outcome: "Now the clip is online again, ready for the next clone to learn from.",
              why: "Posting feeds the clone. Tell an adult instead.",
            },
            {
              text: "Tell his dad, and keep the word offline",
              correct: true,
              outcome: "His dad hears the whole thing. They report the number in the app, and the word stays in their heads.",
              why: "Right. An adult, a report, and a code word that never goes online.",
            },
            {
              text: "Change the code word, and text the new one round",
              outcome: "A texted word is a typed word. It isn't safe any more.",
              why: "Never typed, never posted. Say the new word out loud.",
            },
          ],
          log: "He told his dad. The word stays offline.",
        },
      ],
      solved:
        "Checked, not fooled. Ben slowed down, asked for the word, and saw that the nickname proved nothing. The dodge was the proof. He called Gran back on her own number and told his dad. Gran was fine all along.",
    },
  ],

  /* Shown in this order, never shuffled. The right one sits second, fourth,
   * first, third and second; content.test.ts keeps it varied. */
  reflection: [
    {
      q: "The call sounded exactly like the girl's dad. Why couldn't that prove it was him?",
      skill: "Voices can be copied",
      options: [
        { text: "Dads always sound a bit different on the phone", reason: "Some do, but that isn't it. The voice was perfect, and it still wasn't him." },
        { text: "Seconds of audio make a perfect copy", correct: true, reason: "Right. One birthday video is enough to clone a voice. Ears can't verify people any more." },
        { text: "The line was far too crackly to be sure", reason: "The line was clear. A perfect voice still proves nothing." },
        { text: "Voices only count when you see a face too", reason: "Faces can be copied too. Neither one proves who's there." },
      ],
    },
    {
      q: "Why were the mouth lag and the shimmer not enough to rely on?",
      skill: "Tells fade",
      options: [
        { text: "They only ever show up on very old phones", reason: "They show up on any screen. The problem is that they're fading." },
        { text: "Nobody can actually see them at all", reason: "You can see them today. Next year, you may not." },
        { text: "They prove a call is real, not fake", reason: "They point the other way, but only for now." },
        { text: "Fakes get cleaner, so those tells fade", correct: true, reason: "Right. Today's glitch is next month's fix. The ask is the tell that stays." },
      ],
    },
    {
      q: "Why did a phrase said in a birthday video fail as a code word?",
      skill: "Never posted, never recorded",
      options: [
        { text: "The video put it online for a clone", correct: true, reason: "Right. Any word that went online is training data. A code word is never posted, typed or recorded." },
        { text: "Birthday words are too easy to remember", reason: "Easy to remember is good. Being online is the problem." },
        { text: "Only the family ever watches those videos", reason: "The video is online. Anyone can watch it, and so can a clone." },
        { text: "It was the wrong length for a code word", reason: "Length doesn't matter. Where it's been does." },
      ],
    },
    {
      q: "The voice note dodged the code word. Why did that settle it?",
      skill: "The dodge is the proof",
      options: [
        { text: "Real family never, ever get cross with you", reason: "They might. But real family answer the word, or laugh at you." },
        { text: "Dodging means the signal had dropped", reason: "The reply came by text, so the signal was fine. The dodge was a choice." },
        { text: "Only a clone needs you to skip the check", correct: true, reason: "Right. Real Gran just answers. The dodge is the one thing a clone can't avoid." },
        { text: "Gran always remembers every single thing", reason: "Anyone can forget. But real Gran wouldn't push to skip it." },
      ],
    },
    {
      q: "Why did Ben call Gran on the number in his contacts, not the one that sent the voice note?",
      skill: "Call back on a number you have",
      options: [
        { text: "Saved numbers always have a better signal", reason: "Signal has nothing to do with it. Who answers does." },
        { text: "The other number belongs to the caller", correct: true, reason: "Right. Call it, and the clone answers. The saved number reaches the real Gran." },
        { text: "Gran only answers her own phone", reason: "Maybe, but that's not why. The other number is the clone's." },
        { text: "The other number would be engaged", reason: "It would ring, and the clone would answer in her voice." },
      ],
    },
  ],

  debrief: {
    proved: [
      "You read two cloned calls and found all six giveaways, including the only tells that never fade.",
      "You picked three code words that hold, each one only ever said out loud, never typed, posted or recorded.",
      "You helped Ben through a cloned voice note: slowed down, asked for the word, saw the dodge and called Gran back.",
    ],
    text: "Clone caught, Agent. You read the calls, picked code words that hold, and helped Ben trust the check over his ears. MIMIC can copy a voice, but never a secret. Extension done.",
    voice: "/audio/wren/m10-ext-debrief.mp3",
  },
};
