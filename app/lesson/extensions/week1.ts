import type { HeroesExtension } from "./types";

/**
 * Week 1 Power-Up: The Raccoon's Rematch.
 *
 * The optional extension for Week 1 (Passwords), about 10-15 minutes. Same
 * world, cast and look as the week; only existing art and existing engines;
 * every word new. A step harder than the week: each challenge mixes the five
 * powers instead of teaching one at a time.
 *
 *   Opener      the Raccoon is back for a rematch (threat scene)
 *   Spot it     weakSorter: passwords that LOOK strong, each hiding one weak
 *               spot (long but on his list, mixed but short, a pet's name
 *               with a 1 on the end)
 *   Build it    passcodeForge: build one password piece by piece so every
 *               power is on at once
 *   Use it      replyCards: someone asks for your password; the safe move
 *               varies, and asking a trusted grown-up is never wrong
 *   Reflection  five questions, one per power (QuickCheck, reason shown and
 *               spoken for every option, wrong = teach then try again)
 *   Finish      what you powered up; on to Week 2 or back to the map
 *
 * Week 1 itself uses memoryMatch, threeRandomWords, passwordHospital,
 * PauseDecide, setTheDial and signBingo, so none of these three engines is a
 * repeat of how the week played.
 *
 * Every spoken string lives in this file: the recorder
 * (scripts/elevenlabs-generate-narration.mjs) reads it, so a line left to a
 * component default would play as silence. Never put a comment inside a
 * `lines: [...]` array: the recorder reads it aloud.
 */
export const WEEK_1_EXTENSION: HeroesExtension = {
  week: 1,
  title: "Week 1 Power-Up: The Raccoon's Rematch",
  shortTitle: "Week 1 Power-Up",
  minutes: 12,
  powers: [
    { icon: "🔑", label: "Your secret key", line: "A password proves it is really you." },
    { icon: "💪", label: "Long is strong", line: "Three random words make it long." },
    { icon: "🎨", label: "Mix it up", line: "Capitals, numbers and symbols." },
    { icon: "🤐", label: "Keep it secret", line: "Not even a best friend gets it." },
    { icon: "🚫", label: "Nothing obvious", line: "No names, pets or birthdays." },
  ],

  // Spoken on the Week 1 finish screen, over the two big buttons.
  offer: {
    blurb: "A bonus rematch with the Raccoon.",
    narration: {
      speaker: "adam",
      lines: [
        "Cyber Hero, Week 1 is done!",
        "[warmly] Now you get to choose.",
        "You can go straight on to Week 2.",
        "Or you can power up what you learnt, in a bonus rematch with the Raccoon.",
        "Tap the one you want.",
      ],
    },
  },

  opener: {
    type: "threat",
    title: "The Raccoon's Rematch",
    raccoonLine: "I'm BACK! You locked me out once, but my new tricks are sneakier. Rematch, heh heh!",
    narration: {
      speaker: "adam",
      lines: [
        "Cyber Hero, the Raccoon wants a rematch!",
        "He has new tricks, and they are sneakier than last time.",
        "So we are going to power up all five of your password powers.",
        "First, you will spot his sneaky passwords.",
        "Then you will build one that beats him.",
        "And then you will decide what to do when someone asks for yours.",
        "[warmly] This is a bonus, so nothing is lost if you get one wrong.",
        "Ready? Let's go and catch his first trick.",
      ],
    },
  },

  challenges: [
    {
      label: "Spot it",
      screen: {
        type: "weakSorter",
        introTitle: "Sneaky Spotter",
        introSubtitle: "Every password here looks strong. Find the weak spot each one is hiding.",
        threat: {
          raccoonLine: "These passwords LOOK strong. Bet you can't find what's wrong with them, heh heh!",
        },
        reasons: [
          { id: "too-short", label: "Too short", example: "Cat7!", icon: "📏" },
          { id: "no-mix", label: "Not mixed up", example: "lampteapotcloud", icon: "🔡" },
          { id: "personal", label: "Name, pet or birthday", example: "Mia2017", icon: "🎂" },
          { id: "on-list", label: "On his list", example: "123456", icon: "📋" },
        ],
        items: [
          {
            text: "Biscuit1",
            reasonId: "personal",
            explanation: "Biscuit is a dog's name. A one on the end does not hide it.",
            why: "Biscuit is a pet's name, so anyone who knows the dog could guess it.",
          },
          {
            text: "Ella2018!",
            reasonId: "personal",
            explanation: "It has a capital, numbers and a symbol. But Ella is a name, and that is her birthday year.",
            why: "Mixed up, but it is a name and a birthday year. Easy to guess.",
          },
          {
            text: "passwordpassword",
            reasonId: "on-list",
            explanation: "It is long, but it is just the word password, twice. That is at the very top of his list.",
            why: "Long, but it is still the word password. He tries that first.",
          },
          {
            text: "Qwerty123!",
            reasonId: "on-list",
            explanation: "It looks mixed up, but those letters are just a row on the keyboard. He tries keyboard rows early.",
            why: "A keyboard row and one two three. Both are on his list.",
          },
          {
            text: "Ab3$",
            reasonId: "too-short",
            explanation: "It has a capital, a number and a symbol. But it is only four long, so he cracks it in a blink.",
            why: "Nicely mixed, but far too short. Long is strong.",
          },
          {
            text: "otterlampcomet",
            reasonId: "no-mix",
            explanation: "Three random words make it nice and long. But there are no capitals, numbers or symbols in it.",
            why: "Long and random, but nothing is mixed in yet.",
          },
        ],
        hints: {
          tier1: "Each one looks strong. Check the length, the mix, and whether it is about someone.",
          tier2: "Is it short? All small letters? A name, a pet or a birthday? Or on his list?",
          tier3: "Find the one hidden weak spot, then tap that reason.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "Every password here looks strong at first.",
            "But each one is hiding a weak spot.",
            "Look closely, then tap the reason it is weak.",
            "[warmly] Take your time. Check each one carefully.",
          ],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] You found every hidden weak spot!",
            "Long but on his list. Mixed but too short. A pet's name with a one on the end.",
            "[warmly] His sneaky passwords do not fool you any more.",
          ],
        },
      },
    },
    {
      label: "Build it",
      screen: {
        type: "passcodeForge",
        skin: "stones",
        builtLabel: "Your pretend password",
        promptIcon: "🔨",
        threat: {
          raccoonLine: "Build one password that beats ALL my tricks at once? Impossible, heh heh!",
        },
        introTitle: "The Power Forge",
        introSubtitle: "Build one pretend password, piece by piece. Every piece must keep all your powers on.",
        introIcon: "🔨",
        meterLabel: "POWER-O-METER",
        meterCountLabel: "PIECES IN",
        meterDoneLabel: "ALL POWERS ON!",
        strikeToast: "CLANG! POWER ON!",
        wrongTitle: "He could guess that piece!",
        completeTitle: "Your password is built!",
        completeLine: "Make your own the same way. Never use this one.",
        rounds: [
          {
            id: "w1x-first",
            prompt: "Pick your FIRST word",
            readAloud: "First word. Which one is random, so nobody could guess it?",
            options: [
              { digits: "Teapot", tell: "Picked at random", isStrong: true, explanation: "", why: "Teapot is random. It is not about you, and it is not on his list." },
              { digits: "Biscuit", tell: "Your dog's name", isStrong: false, explanation: "That is your dog's name. Anyone who knows your dog could guess it." },
              { digits: "Password", tell: "What it unlocks", isStrong: false, explanation: "The word password is the very first guess on his list." },
            ],
          },
          {
            id: "w1x-second",
            prompt: "Pick your SECOND word",
            readAloud: "Second word. Which one stays random, with nothing people know about you?",
            options: [
              { digits: "Rocket", tell: "Nothing about you", isStrong: true, explanation: "", why: "Rocket has nothing to do with you. That keeps it random." },
              { digits: "Football", tell: "Your favourite game", isStrong: false, explanation: "Lots of people know your favourite game. He guesses favourite things early." },
              { digits: "Mia", tell: "Your best friend", isStrong: false, explanation: "A friend's name is something people know too. He guesses names early." },
            ],
          },
          {
            id: "w1x-third",
            prompt: "Pick your THIRD word",
            readAloud: "Third word. One more random word, and it will be really long.",
            options: [
              { digits: "Puddle", tell: "Out of nowhere", isStrong: true, explanation: "", why: "Puddle is random too. Three random words make it long and strong." },
              { digits: "Qwerty", tell: "Keys in a row", isStrong: false, explanation: "That is not a random word, just keys in a row. That row is on his list." },
              { digits: "2018", tell: "Your birth year", isStrong: false, explanation: "A birth year is not random at all. He tries those early." },
            ],
          },
          {
            id: "w1x-mix",
            prompt: "Now mix it up",
            readAloud: "Last piece. Which one mixes it up, so nothing is plain?",
            options: [
              { digits: "7!", tell: "A number and a symbol", isStrong: true, explanation: "", why: "A number and a symbol mix it up. Now there is no plain word left to look up." },
              { digits: "123", tell: "Counting up", isStrong: false, explanation: "One two three is plain counting. It is the first number he tries." },
              { digits: "abc", tell: "The alphabet", isStrong: false, explanation: "Small letters in a row are plain, not mixed. And a b c is on his list." },
            ],
          },
        ],
        hints: {
          tier1: "Pick the piece nobody could find out about you, and that is not on his list.",
          tier2: "Names, pets, birthdays, keyboard rows and counting are all easy to guess.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "Now let's build a password that beats ALL his tricks at once.",
            "You will make it one piece at a time.",
            "Each time, pick the piece he could never guess.",
            "[warmly] When every piece is in, it will be long, mixed up and nothing obvious.",
          ],
        },
        coachLines: {
          speaker: "adam",
          lines: ["Tap the piece that keeps every power on."],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] Every piece is in!",
            "Three random words make it long. Capitals, a number and a symbol mix it up.",
            "And nothing in it is about you.",
            "[warmly] Make your own in the same way, and it will keep every power on too.",
          ],
        },
      },
    },
    {
      label: "Use it",
      screen: {
        type: "replyCards",
        threat: {
          raccoonLine: "Why crack a password when I can just ASK for it? Somebody always tells me, heh heh!",
        },
        introTitle: "What Would You Do?",
        introSubtitle: "Someone wants your password. Tap what a Cyber Hero would do.",
        introIcon: "💬",
        pickLabel: "What would you do?",
        roundNoun: "Message",
        correctToast: "SECRET KEPT!",
        wrongTitle: "Hmm, that gives your secret away",
        completeTitle: "Secret kept every time!",
        completeLine: "Keep it secret. A trusted grown-up can always help.",
        scoreNoun: "safe picks",
        rounds: [
          {
            id: "w1x-friend",
            from: "Sam",
            fromIcon: "👤",
            message: "Can I have your password? I'll get you to the next level!",
            readAloud: "Your friend Sam wants your password, to get you to the next level.",
            replies: [
              { text: "Send it, Sam is my friend", isSafe: false, explanation: "Even a best friend should not know it. If Sam's account is broken into, yours goes too." },
              { text: "No thanks, it's my secret", isSafe: true, why: "A kind no keeps it secret. Real friends understand.", explanation: "A kind no keeps it secret. Real friends understand." },
              { text: "Ask a trusted grown-up first", isSafe: true, why: "A trusted grown-up can always help you decide. That is never wrong.", explanation: "A trusted grown-up can always help you decide. That is never wrong." },
            ],
          },
          {
            id: "w1x-popup",
            from: "Pop-up",
            fromIcon: "⚠️",
            message: "YOU WON 500 GEMS! Type your password to collect them.",
            readAloud: "A pop-up says you won five hundred gems, if you type in your password.",
            replies: [
              { text: "Type it in to get the gems", isSafe: false, explanation: "That box keeps whatever you type. There were never any gems." },
              { text: "Close it and carry on", isSafe: true, why: "Close it. A real prize never needs your password.", explanation: "Close it. A real prize never needs your password." },
              { text: "Ask a trusted grown-up first", isSafe: true, why: "A grown-up can check it with you. Asking first is always safe.", explanation: "A grown-up can check it with you. Asking first is always safe." },
            ],
          },
          {
            id: "w1x-mum",
            from: "Mum",
            fromIcon: "🏠",
            message: "Your new game needs your password to log in. Shall I sit with you while you type it?",
            readAloud: "Mum is helping you log in to your new game.",
            replies: [
              { text: "Yes, I'll type it on the real login", isSafe: true, why: "Your own real login screen is where it belongs. With Mum there too, even better.", explanation: "Your own real login screen is where it belongs. With Mum there too, even better." },
              { text: "Type it in the game chat instead", isSafe: false, explanation: "A chat is not a login screen. Everybody in the chat would see it." },
              { text: "Ask Mum to help me check it", isSafe: true, why: "Mum is a trusted grown-up. She can help you check you are in the right place.", explanation: "Mum is a trusted grown-up. She can help you check you are in the right place." },
            ],
          },
          {
            id: "w1x-helper",
            from: "GameHelper99",
            fromIcon: "🎮",
            message: "I work for the game. Tell me your password so I can keep your account safe.",
            readAloud: "Someone in a game says they work for the game, and they need your password.",
            replies: [
              { text: "Tell them, they work for the game", isSafe: false, explanation: "Real game helpers never ask for your password. That is one of his oldest tricks." },
              { text: "Give them just half of it", isSafe: false, explanation: "Half a password is still a big clue. Do not give away any of it." },
              { text: "Don't reply, and tell a grown-up", isSafe: true, why: "Say nothing and tell a trusted grown-up. They will know what to do.", explanation: "Say nothing and tell a trusted grown-up. They will know what to do." },
            ],
          },
        ],
        hints: {
          tier1: "Your password is only for you. Who is the one person who can help?",
          tier2: "When you are not sure, asking a trusted grown-up is never wrong.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "A strong password only works while it stays a secret.",
            "So the Raccoon tries to get people to hand theirs over.",
            "Read each message, then tap what you would do.",
            "[warmly] And remember. Asking a trusted grown-up is never wrong.",
          ],
        },
        coachLines: {
          speaker: "adam",
          lines: ["Read the message, then tap your answer."],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] You kept your secret every single time!",
            "A friend asked. A pop-up asked. Someone pretending to help asked.",
            "[warmly] And when Mum helped, you knew exactly where it belonged.",
          ],
        },
      },
    },
  ],

  reflectionIntro: {
    type: "info",
    title: "Power Check",
    content: "Five quick questions, one for each power. Every answer tells you why, so you learn either way.",
    bullets: ["Your secret key", "Long is strong", "Mix it up", "Keep it secret", "Nothing obvious"],
    bulletIcons: ["🔑", "💪", "🎨", "🤐", "🚫"],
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
      power: "Your secret key",
      prompt: "What does your password prove to the computer?",
      choices: [
        { text: "How old you are", isCorrect: false, why: "Your password does not tell anyone your age. Think about what a key does." },
        { text: "That it is really you", isCorrect: true, why: "Your password is your key. It proves the real you has arrived." },
        { text: "That you are good at games", isCorrect: false, why: "Your password knows nothing about games. What does a key do for a door?" },
        { text: "Which tablet you are using", isCorrect: false, why: "The computer does not need a password for that. What would a key prove?" },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Long is strong",
      prompt: "What makes a password harder to crack?",
      choices: [
        { text: "Making it shorter", isCorrect: false, why: "A short password takes him a blink. Think about how hard his machine has to work." },
        { text: "Typing it faster", isCorrect: false, why: "How fast you type makes no difference to him. Think about the password itself." },
        { text: "Saying it out loud", isCorrect: false, why: "Saying it out loud only helps other people hear it. Think about the password itself." },
        { text: "Making it longer", isCorrect: true, why: "Every extra letter gives his guessing machine more work. Long is strong." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Mix it up",
      prompt: "Which pretend password is mixed up the best?",
      choices: [
        { text: "Lamp7!Cloud", isCorrect: true, why: "Capitals, small letters, a number and a symbol. That is a proper mix." },
        { text: "lampcloud", isCorrect: false, why: "Only small letters. Nothing is mixed in yet." },
        { text: "LAMPCLOUD", isCorrect: false, why: "All capitals is still just one kind of letter. Look for more kinds." },
        { text: "lamp7cloud", isCorrect: false, why: "A number helps, but look for even more kinds mixed in." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Keep it secret",
      prompt: "Your best friend asks for your password. What do you do?",
      choices: [
        { text: "Tell them if they promise", isCorrect: false, why: "A promise cannot stop a secret from leaking out." },
        { text: "Write it on their hand", isCorrect: false, why: "Then anybody who sees their hand knows it too." },
        { text: "Keep it secret, even from them", isCorrect: true, why: "Even a best friend should not know it. A kind no keeps you both safe." },
        { text: "Tell them just half of it", isCorrect: false, why: "Half a password is still a big clue for the Raccoon." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Nothing obvious",
      prompt: "Which of these would the Raccoon guess first?",
      choices: [
        { text: "Three random words", isCorrect: false, why: "Random words are on nobody's list. He would not guess those first." },
        { text: "A random mix of symbols", isCorrect: false, why: "A random mix is hard for him to guess. He starts with what he can find out." },
        { text: "A long silly sentence", isCorrect: false, why: "A long silly sentence would take him ages. He starts with the easy things." },
        { text: "Your pet's name", isCorrect: true, why: "Names, pets and birthdays are the first things on his list." },
      ],
    },
  ],

  finish: {
    title: "Rematch won!",
    line: "Every one of your five password powers is stronger now.",
    narration: {
      speaker: "adam",
      lines: [
        "[excited] Cyber Hero, you won the rematch!",
        "You spotted his sneaky passwords, built one with every power, and never gave your secret away.",
        "[warmly] All five of your powers are stronger now.",
        "Go on to Week 2, or head back to your map.",
      ],
    },
  },
};
