import type { HeroesExtension } from "./types";

/**
 * Week 20 Power-Up: The Raccoon's Encore.
 *
 * The optional extension for Week 20 (Graduation Day: The Final Mission),
 * about 10-15 minutes. Same world, cast and look as the week; only existing
 * art and engines; every word new. It is only an extra round on Week 20's own
 * topics, a little harder: it is not a graduation, it gives nothing, and it
 * says nothing about anything coming next. Week 20 is the last week, so the
 * offer and the finish send the child back to the map, never to a Week 21.
 *
 * The story: the Raccoon begs for one more go, his encore, with every trick a
 * little sneakier: an app with one nosy ask hidden among fair ones, a map app
 * whose big ask is fair, words that feel random but are not, and a photo with
 * a house number in it.
 *
 *   Opener      the Raccoon's encore (threat scene)
 *   Spot it     requestInspector (the week's own Fair or Nosy game): three
 *               apps. Hum Jar asks for two fair things and one nosy one;
 *               Puddle Map asks where you are, which fits a map; Paint Pond
 *               asks for your photos (fair) and where you are, always (nosy)
 *   Build it    passcodeForge, stones skin: build a strong password for a new
 *               game, one word at a time, three stones, one random word and
 *               two guessable ones on each
 *   Use it      askRing (the week's own Ask the Ring game): three photos from
 *               the show. Everybody says yes; Nia asks to be cropped out; Max
 *               asks you not to post a photo with his house number in it
 *   Reflection  five "why" questions, one per power (QuickCheck, reason shown
 *               and spoken for every option, wrong = teach then try again)
 *   Finish      what you powered up; back to the map (there is no Week 21)
 *
 * Week 20 itself uses passwordVault, requestInspector, truePriceLever,
 * trackBack, askRing and encoreOfTwenty. requestInspector and askRing are
 * Power-Up engines and are used here on new apps and new photos; their fixed
 * words ("fair ask", "too nosy", "post it", "leave them out") are this week's
 * own words. passwordVault is not a Power-Up engine, so the password is built
 * on the stones. The lever and the photo clues are checked in the Power Check.
 *
 * Fact table (every later line is written from this, standard rule 1):
 *   Spot it: Hum Jar, "Turns your humming into a song", asks for your
 *     microphone while recording (fair), your saved songs (fair) and your
 *     contacts (nosy). Puddle Map, "Shows the way to the park", asks for
 *     where you are while you use it (fair); not your contacts; nothing else.
 *     Paint Pond, "Paint pictures with your finger", asks for your photos to
 *     paint on (fair) and where you are, always (nosy); nothing else.
 *   Build it: a password for your new game. First word: otter (random);
 *     Biscuit (your dog's name); P@ss! (short and fiddly). Second word: lamp
 *     (random); otter (the same word again); football (your favourite game).
 *     Third word: thunder (random); password (the word password); 123
 *     (numbers in a row).
 *   Use it: the show photos. On stage, taking a bow: Leo, Zara and Omar all
 *     say yes. Backstage: Leo yes, Nia "Not that one, I'm mid yawn! Crop me
 *     out?", Omar "Post it, it's funny!". You, Zara and Max by Max's front
 *     door: Max "My house
 *     number is right behind us. Please don't post it.", Zara "Love it, post
 *     it!".
 *
 * Every spoken string lives in this file: the recorder
 * (scripts/elevenlabs-generate-narration.mjs) reads it, so a line left to a
 * component default would play as silence. Never put a comment inside a
 * `lines: [...]` array: the recorder reads it aloud.
 */
export const WEEK_20_EXTENSION: HeroesExtension = {
  week: 20,
  title: "Week 20 Power-Up: The Raccoon's Encore",
  shortTitle: "Week 20 Power-Up",
  minutes: 12,
  powers: [
    { icon: "🔑", label: "Vault Opener", line: "Three random words, used in one place only." },
    { icon: "🔍", label: "The Inspector", line: "Line the ask up against the job." },
    { icon: "💎", label: "Lever Puller", line: "The tag is not the total. Read the receipt." },
    { icon: "🌍", label: "Track Backer", line: "Alone nothing, together a place and a time." },
    { icon: "🤝", label: "The Asker", line: "Ask everybody first. Their face, their call." },
  ],

  // Spoken on the Week 20 finish screen, over the two big buttons. Week 20 is
  // the last week, so the choice is the map or this bonus round.
  offer: {
    blurb: "One more bonus round against the Raccoon's encore.",
    narration: {
      speaker: "adam",
      lines: [
        "Cyber Hero, Week 20 is done! You have finished every single week.",
        "[warmly] Now you get to choose.",
        "You can head back to your map.",
        "Or you can power up what you learnt, in one more bonus round with the Raccoon.",
        "Tap the one you want.",
      ],
    },
  },

  opener: {
    type: "threat",
    title: "The Raccoon's Encore",
    raccoonLine: "One more go! Just ONE! I saved my sneakiest tricks for an encore. Heh heh!",
    narration: {
      speaker: "adam",
      lines: [
        "Cyber Hero, the Raccoon wants one more go!",
        "He calls it his encore, and every trick is a little sneakier this time.",
        "So we are going to power up all five of your final powers.",
        "First, you will inspect three apps, and say if each one is fair or nosy.",
        "Then you will build a strong password, one word at a time.",
        "And then you will ask everybody in three photos before anything goes up.",
        "[warmly] This is a bonus, so nothing is lost if you get one wrong.",
        "Ready? Let's give him an encore to remember.",
      ],
    },
  },

  challenges: [
    {
      label: "Spot it",
      screen: {
        type: "requestInspector",
        introTitle: "Fair or Nosy?",
        introSubtitle: "Three apps want to be let in. Open every window, then say if the asks match the job.",
        introIcon: "🔍",
        badgeLabel: "INSPECTOR",
        fairLabel: "FAIR ASK",
        nosyLabel: "TOO NOSY",
        threat: {
          raccoonLine: "Two fair asks and one sneaky one. Nobody reads to the END of a list. Heh heh!",
        },
        requests: [
          {
            id: "w20x-hum",
            appName: "Hum Jar",
            appIcon: "📣",
            tagline: "Turns your humming into a song",
            asksFor: ["Your microphone, while recording", "Your saved songs", "Your contacts"],
            isNosy: true,
            zones: [
              { id: "job", label: "What it does:", note: "It listens to you hum, then turns the tune into a song.", isRedFlag: false },
              { id: "mic", label: "Your microphone, while recording:", note: "Fair. It has to hear you hum, and only while it records.", isRedFlag: false },
              { id: "songs", label: "Your saved songs:", note: "Fair too. It keeps the songs you made, so you can play them back.", isRedFlag: false },
              { id: "contacts", label: "Your contacts:", note: "But a song needs no friends list. That ask has nothing to do with humming.", isRedFlag: true },
            ],
            verdictNote: "Two asks fit the job, and one does not. One ask that does not fit is enough to make it nosy.",
            why: "The microphone and your songs match the job. Your contacts do not, so the whole thing is nosy.",
            nudge: "All four windows are open. Line up what it does against every ask, right to the last one.",
          },
          {
            id: "w20x-map",
            appName: "Puddle Map",
            appIcon: "📍",
            tagline: "Shows the way to the park",
            asksFor: ["Where you are, while you use it"],
            isNosy: false,
            zones: [
              { id: "job", label: "What it does:", note: "It finds the way from where you are to the park.", isRedFlag: false },
              { id: "where", label: "Where you are, while you use it:", note: "A map cannot show the way without knowing where you start. And only while you use it.", isRedFlag: false },
              { id: "contacts", label: "Your contacts:", note: "Not asked for. It does not want to know who you know.", isRedFlag: false },
              { id: "rest", label: "Anything else:", note: "Nothing else at all. No microphone, no photos.", isRedFlag: false },
            ],
            verdictNote: "Where you are, only while you use it, for a map. The ask matches the job, so it is fair.",
            why: "A map needs to know where you start, and it asked for nothing else. That is a fair ask.",
            nudge: "All four windows are open. Does a map need to know where you are to show you the way?",
          },
          {
            id: "w20x-paint",
            appName: "Paint Pond",
            appIcon: "🎨",
            tagline: "Paint pictures with your finger",
            asksFor: ["Your photos, to paint on", "Where you are, always"],
            isNosy: true,
            zones: [
              { id: "job", label: "What it does:", note: "It lets you paint with your finger, on a blank page or on a photo.", isRedFlag: false },
              { id: "photos", label: "Your photos, to paint on:", note: "Fair. You can paint on a photo, so it needs to see the one you pick.", isRedFlag: false },
              { id: "where", label: "Where you are, always:", note: "But painting does not need to know where you are. Always means even when it is shut.", isRedFlag: true },
              { id: "rest", label: "Anything else:", note: "Nothing else. Just your photos, and where you are.", isRedFlag: false },
            ],
            verdictNote: "The photos fit the job. Where you are, always, does not. That makes it nosy.",
            why: "Photos to paint on is fair. Where you are, always, has nothing to do with painting.",
            nudge: "All four windows are open. Which ask would a painting app actually use?",
          },
        ],
        hints: {
          tier1: "Open every window first. Then check every ask against the job, even the last one.",
          tier2: "One ask that does not fit the job makes it nosy. A map knowing where you are fits.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "Three apps want to be let in, one at a time.",
            "Open all four windows on each one before you decide.",
            "Then call it. Do the asks match the job, or not?",
            "[warmly] Careful. One sneaky ask can hide between two fair ones.",
          ],
        },
        coachLines: {
          speaker: "adam",
          lines: ["Every window first. Then check every ask against the job."],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] Three apps inspected!",
            "You found the one nosy ask in Hum Jar, and the always in Paint Pond.",
            "[warmly] And you let the map in, because its ask matched its job.",
          ],
        },
      },
    },
    {
      label: "Build it",
      screen: {
        type: "passcodeForge",
        skin: "stones",
        promptIcon: "🔑",
        builtLabel: "Your password",
        threat: {
          raccoonLine: "Use your dog's name! Use your best game! I know ALL your favourite things. Heh heh!",
        },
        introTitle: "The Encore Password",
        introSubtitle: "Your new game needs a password. Three stones build it, one random word at a time.",
        introIcon: "🔑",
        meterLabel: "STRONG PASSWORD",
        meterCountLabel: "WORDS",
        meterDoneLabel: "STRONG!",
        strikeToast: "RANDOM WORD!",
        wrongTitle: "Too easy to guess!",
        completeTitle: "Your password is built!",
        completeLine: "Three random words that have nothing to do with you.",
        rounds: [
          {
            id: "w20x-word1",
            prompt: "The first word",
            readAloud: "The first stone. Which word starts your new password?",
            options: [
              { digits: "Biscuit", tell: "Your dog's name", isStrong: false, explanation: "Your dog's name is in your photos and your chats. Pick a word nobody links to you." },
              { digits: "P@ss!", tell: "Short and fiddly", isStrong: false, explanation: "Short and fiddly is tiny for a machine. Long words beat clever symbols." },
              { digits: "otter", tell: "A random word", isStrong: true, explanation: "", why: "Otter has nothing to do with you. A random word is what makes it hard to guess." },
            ],
          },
          {
            id: "w20x-word2",
            prompt: "The second word",
            readAloud: "The next stone. Which word comes after otter?",
            options: [
              { digits: "lamp", tell: "A new random word", isStrong: true, explanation: "", why: "Lamp has nothing to do with otter, or with you. Two random words, and growing." },
              { digits: "otter", tell: "The same word again", isStrong: false, explanation: "The same word twice gives a machine much less to guess. Pick a new one." },
              { digits: "football", tell: "Your favourite game", isStrong: false, explanation: "Your favourite game is on your profile. Pick a word nobody could link to you." },
            ],
          },
          {
            id: "w20x-word3",
            prompt: "The third word",
            readAloud: "The last stone. Which word finishes your password?",
            options: [
              { digits: "password", tell: "The word password", isStrong: false, explanation: "The word password is the very first guess anyone tries. Pick a random word." },
              { digits: "123", tell: "Numbers in a row", isStrong: false, explanation: "Numbers in a row are one of the first things a machine tries. Pick a random word." },
              { digits: "thunder", tell: "A random word", isStrong: true, explanation: "", why: "Thunder makes three random words. Long, easy for you to remember, and hard to guess." },
            ],
          },
        ],
        hints: {
          tier1: "Pick the word that has nothing to do with you, and is not used already.",
          tier2: "Otter, then lamp, then thunder.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "Your new game needs a password.",
            "Three stones build it, one word at a time.",
            "At each stone, read all three, then tap the random word.",
            "[warmly] A guessable stone tells you why, and you try again.",
          ],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] Your password is built!",
            "Otter, lamp, thunder. Three random words, long and hard to guess.",
            "[warmly] And it goes on this game only, nowhere else.",
          ],
        },
      },
    },
    {
      label: "Use it",
      screen: {
        type: "askRing",
        introTitle: "Ask the Ring",
        introSubtitle: "Three photos from the show. Tap each friend to ask. Then do what they said.",
        introIcon: "📸",
        threat: {
          raccoonLine: "Just post them all! Nobody looks at what is BEHIND the faces. Heh heh!",
        },
        postLabel: "POST IT",
        keepOffLabel: "KEEP IT OFF THE INTERNET",
        leaveOutLabel: "LEAVE THEM OUT",
        dontPostLabel: "DON'T POST IT",
        postToast: "POSTED, EVERY YES!",
        keptToast: "KEPT. THEIR CALL.",
        wrongTitle: "Listen to that answer again",
        completeTitle: "Every photo asked!",
        completeLine: "Everybody asked, and everybody got what they asked for.",
        rounds: [
          {
            id: "w20x-bow",
            caption: "On stage: Leo, Zara and Omar taking a bow",
            photoIcon: "🎭",
            readAloud: "A photo on stage: Leo, Zara and Omar taking a bow. Tap each friend to ask before you post.",
            friends: [
              { id: "leo", name: "Leo", answer: "yes", says: "Yes! We were brilliant.", readAloud: "Leo says: Yes! We were brilliant." },
              { id: "zara", name: "Zara", answer: "yes", says: "Go on, post it!", readAloud: "Zara says: Go on, post it!" },
              { id: "omar", name: "Omar", answer: "yes", says: "Yep, that one's good.", readAloud: "Omar says: Yep, that one is good." },
            ],
            why: "Everybody in it said yes, so up it goes. You asked anyway, and now you know.",
          },
          {
            id: "w20x-yawn",
            caption: "Backstage: Leo, Nia mid yawn, and Omar",
            photoIcon: "🎉",
            readAloud: "A photo backstage: Leo, Nia in the middle of a yawn, and Omar. Tap each friend to ask before you post.",
            friends: [
              { id: "leo2", name: "Leo", answer: "yes", says: "Fine by me!", readAloud: "Leo says: Fine by me!" },
              {
                id: "nia",
                name: "Nia",
                answer: "no",
                says: "Not that one, I'm mid yawn! Crop me out?",
                readAloud: "Nia says: Not that one, I'm mid yawn! Crop me out?",
                noMove: "leaveOut",
                why: "Nia asked to be cropped out, so out she goes. Leo and Omar said yes, so the rest can go up.",
                whyWrong: "Listen to Nia again. She only asked to be left out, not for the whole photo to stay off.",
              },
              { id: "omar2", name: "Omar", answer: "yes", says: "Post it, it's funny!", readAloud: "Omar says: Post it, it's funny!" },
            ],
            why: "Two yeses and one leave me out. Omar's yes is only for Omar, so Nia is cropped and the rest goes up.",
          },
          {
            id: "w20x-door",
            caption: "You, Zara and Max by his front door, house number showing",
            photoIcon: "🏠",
            readAloud: "A photo of you, Zara and Max by his front door, with his house number showing. Tap each friend to ask before you post.",
            friends: [
              {
                id: "max",
                name: "Max",
                answer: "no",
                says: "My house number is right behind us. Please don't post it.",
                readAloud: "Max says: My house number is right behind us. Please don't post it.",
                noMove: "dontPost",
                why: "His house number says where he lives, and he asked for the whole photo to stay off. So it does.",
                whyWrong: "Look at what is behind you all. Max asked you not to post the photo at all, not just to crop him.",
              },
              { id: "zara2", name: "Zara", answer: "yes", says: "Love it, post it!", readAloud: "Zara says: Love it, post it!" },
            ],
            why: "A house number, and a no from Max for the whole photo. It stays on your phone, even with a yes from Zara.",
          },
        ],
        hints: {
          tier1: "Ask everybody in the photo before you do anything with it.",
          tier2: "Leave me out means crop that person. Don't post it means the whole photo stays put.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "Here are three photos from the show, and everybody who is in them.",
            "Ask each friend, one at a time, and listen to what they say.",
            "Then do what they asked.",
            "[warmly] Look behind the faces too. A photo can say where somebody lives.",
          ],
        },
        coachLines: {
          speaker: "adam",
          lines: ["Ask everybody first. Then do what they actually said."],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] Three photos, and everybody asked!",
            "You cropped Nia out, and you kept Max's front door off the internet.",
            "[warmly] Everybody got exactly what they asked for.",
          ],
        },
      },
    },
  ],

  reflectionIntro: {
    type: "info",
    title: "Power Check",
    content: "Five quick questions, one for each power. Every answer tells you why, so you learn either way.",
    bullets: ["Vault Opener", "The Inspector", "Lever Puller", "Track Backer", "The Asker"],
    bulletIcons: ["🔑", "🔍", "💎", "🌍", "🤝"],
    emblem: "⚡",
    narration: {
      speaker: "adam",
      lines: [
        "Last part. Five quick questions, one for each power.",
        "After every answer, I will tell you why.",
        "[warmly] If you pick a wrong one, that is fine. You can try again.",
        "Let's start with the very first power.",
      ],
    },
  },

  reflection: [
    {
      type: "quickCheck",
      mode: "recall",
      power: "Vault Opener",
      prompt: "Your game password is strong. Why not use it for your email too?",
      choices: [
        { text: "Email needs a shorter one", isCorrect: false, why: "Short is never the answer. Think about what happens if one place leaks it." },
        { text: "Strong ones wear out faster", isCorrect: false, why: "Passwords do not wear out. Think about what happens if one place leaks it." },
        { text: "One leak would open both", isCorrect: true, why: "If the game ever leaks it, your email stays shut. And email can reset everything else." },
        { text: "Email will not accept it", isCorrect: false, why: "It would accept it. Think about what happens if one place leaks it." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "The Inspector",
      prompt: "A map app asks where you are. Why is that a fair ask?",
      choices: [
        { text: "The map needs it to do its job", isCorrect: true, why: "Showing the way starts from where you are. The ask matches the job, so it is fair." },
        { text: "Maps are always made by nice people", isCorrect: false, why: "Nice has nothing to do with it. Line the ask up against the job." },
        { text: "Every app needs to know that", isCorrect: false, why: "A painting app does not. Line the ask up against what the app does." },
        { text: "It asked very politely", isCorrect: false, why: "Polite has nothing to do with it. Line the ask up against the job." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Lever Puller",
      prompt: "A pass says 5 coins! Why pull the lever before you buy it?",
      choices: [
        { text: "Levers are fun to pull", isCorrect: false, why: "It is fun, and that is not the reason. Think about what can hide under the tag." },
        { text: "The coins might be fake", isCorrect: false, why: "The coins are real. Think about what can hide under the tag." },
        { text: "The lever makes things cheaper", isCorrect: false, why: "The lever changes nothing. It only shows you the real total." },
        { text: "The tag is not the total", isCorrect: true, why: "Under the tag there can be a monthly bit, or a bundle you must take. The receipt shows the real total." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Track Backer",
      prompt: "A photo shows a street sign and a clock. Why does that matter?",
      choices: [
        { text: "Signs and clocks look messy", isCorrect: false, why: "Messy is not the worry. Think about what a stranger could work out." },
        { text: "A place and a time, together", isCorrect: true, why: "On their own, each is nothing. Together they tell a stranger where to be, and when." },
        { text: "Clocks are always running late", isCorrect: false, why: "Late or not, think about what the clock tells a stranger." },
        { text: "It shows you like the town", isCorrect: false, why: "Liking is not it. Think about what the sign tells a stranger." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "The Asker",
      prompt: "A friend says leave me out. Why crop them, and not argue?",
      choices: [
        { text: "Arguing takes too long", isCorrect: false, why: "Time is not the reason. Think about whose face it is." },
        { text: "They might stop being friends", isCorrect: false, why: "Worry is not the reason. Think about whose face it is." },
        { text: "Their face is their call", isCorrect: true, why: "Everybody answers for their own face. You asked, they answered, and you did what they said." },
        { text: "The photo looks better", isCorrect: false, why: "Looks are not the reason. Think about whose face it is." },
      ],
    },
  ],

  finish: {
    title: "Encore over!",
    line: "Every one of your five final powers is stronger now.",
    narration: {
      speaker: "adam",
      lines: [
        "[excited] Cyber Hero, the Raccoon's encore is over!",
        "You inspected the apps, built a strong password, and asked everybody first.",
        "[warmly] All five of your powers are stronger now.",
        "Head back to your map whenever you are ready.",
      ],
    },
  },
};
