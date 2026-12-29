import type { HeroesExtension } from "./types";

/**
 * Week 15 Power-Up: The Know-It-All Upgrade.
 *
 * The optional extension for Week 15 (AI and Chatbots: Robot or Real?), about
 * 10-15 minutes. Same world (the Raccoon's Know-It-All bot), cast and look as
 * the week; only existing art and engines; every word new. A step harder than
 * the week: an amazing photo can be real, the bot's tricks sound sensible,
 * and asking the bot "are you sure?" is a trap of its own.
 *
 *   Opener      the Raccoon has upgraded his Know-It-All bot (threat scene)
 *   Spot it     popupPanic (request skin): six photos on the class photo wall,
 *               three real, three made by AI, each with a "look closer" detail
 *   Build it    passcodeForge (stones skin): an owl project with a homework
 *               bot, the hero choice at each of four steps
 *   Use it      chooseYourPath, device presentation (Week 15's own engine):
 *               four chats with the upgraded bot
 *   Reflection  five "why" questions, one per power (QuickCheck, reason shown
 *               and spoken for every option, wrong = teach then try again)
 *   Finish      what you powered up; on to Week 16 or back to the map
 *
 * Fact table (every later line is written from this, standard rule 1):
 *   Spot it (the class photo wall; each card is the photo's caption plus a
 *   "look closer" detail, all on the card):
 *     Ollie: his cat Pepper asleep on the sofa, a bit blurry. Real.
 *     Ruby: flying a kite at the beach; the hand on the string has six
 *       fingers. AI.
 *     Sami: a huge rainbow over the school; every shadow falls away from the
 *       sun. Real (amazing, and real).
 *     Maya: her brother jumping off the diving board; his shadow goes towards
 *       the sun. AI.
 *     Theo: the class trip to the farm; the gate sign is jumbled letters. AI.
 *     Leo: Grandad's birthday cake; wonky candles, icing spelt right. Real.
 *   Build it (owl project, homework bot): a grown-up sits with you; type just
 *     the owl question (not your name, not your school); the bot says owls
 *     turn their heads all the way round, twice, so check a book (asking the
 *     bot again is not checking); hand in your own words.
 *   Use it (chats in the Know-It-All app): it says it is your best friend and
 *     sad when you go (close it, it is a tool); it wants your full name and
 *     home address for a birthday poem (zip it, tell a grown-up); it says
 *     spiders have six legs (check a book: eight); it offers a funny fake
 *     photo of your friend Jas with a pig's nose (no, make Jas a card).
 *
 * Every spoken string lives in this file: the recorder
 * (scripts/elevenlabs-generate-narration.mjs) reads it, so a line left to a
 * component default would play as silence. Never put a comment inside a
 * `lines: [...]` array: the recorder reads it aloud.
 */
export const WEEK_15_EXTENSION: HeroesExtension = {
  week: 15,
  title: "Week 15 Power-Up: The Know-It-All Upgrade",
  shortTitle: "Week 15 Power-Up",
  minutes: 12,
  powers: [
    { icon: "🧠", label: "Tool Truth", line: "A bot is a tool, never a friend." },
    { icon: "🔍", label: "Book Checker", line: "Sure is not true. Check a real book." },
    { icon: "🤐", label: "Jar Zipper", line: "Name, school and photos stay out." },
    { icon: "👀", label: "Fake Finder", line: "Fingers, shadows, letters: look twice." },
    { icon: "⭐", label: "Kind Gardener", line: "Plant kind seeds, never thorns." },
  ],

  // Spoken on the Week 15 finish screen, over the two big buttons.
  offer: {
    blurb: "A bonus round against the Raccoon's upgraded bot.",
    narration: {
      speaker: "adam",
      lines: [
        "Cyber Hero, Week 15 is done!",
        "[warmly] Now you get to choose.",
        "You can go straight on to Week 16.",
        "Or you can power up what you learnt, in a bonus round with the Raccoon.",
        "Tap the one you want.",
      ],
    },
  },

  opener: {
    type: "threat",
    title: "The Know-It-All Upgrade",
    raccoonLine: "My Know-It-All got an UPGRADE! Realer fakes, surer fibs, and it's even friendlier. Heh heh!",
    narration: {
      speaker: "adam",
      lines: [
        "Cyber Hero, the Raccoon has upgraded his Know-It-All bot!",
        "Its fake photos look more real, and it sounds even more sure of itself.",
        "So we are going to power up all five of your robot or real powers.",
        "First, you will spot which photos were made by AI.",
        "Then you will build the hero way to use a bot, one step at a time.",
        "And then you will pick the hero move in some tricky bot chats.",
        "[warmly] This is a bonus, so nothing is lost if you get one wrong.",
        "Ready? Let's out-smart the smart machine.",
      ],
    },
  },

  challenges: [
    {
      label: "Spot it",
      screen: {
        type: "popupPanic",
        skin: "request",
        introTitle: "The Class Photo Wall",
        introSubtitle: "Some photos are real. Some were made by AI, and they look real too. Look closer at each one.",
        introIcon: "🖼️",
        threat: {
          raccoonLine: "My upgraded bot paints photos SO real. Nobody looks closer, heh heh!",
        },
        headerLabel: "🖼️ The Class Photo Wall",
        boardPrompt: "Read the look closer part. Is it a real photo, or made by AI?",
        cardBadge: "PHOTO",
        counterLabel: "PHOTO",
        fineIcon: "📷",
        flagIcon: "🤖",
        fineLabel: "A real photo",
        flagLabel: "Made by AI",
        fineToast: "REAL ONE!",
        flagToast: "AI CAUGHT!",
        wrongTitle: "Look closer again",
        wrongTip: "AI gets fingers, shadows and letters wrong. Blur and mess are just real life.",
        completeTitle: "Every photo checked!",
        completeLine: "Three AI fakes caught. Three real photos kept.",
        popups: [
          {
            id: "w15x-cat",
            from: "Ollie",
            icon: "🖼️",
            title: "posted a photo",
            body: "My cat Pepper asleep on the sofa. It's a bit blurry, because I snapped it really fast.",
            isRedFlag: false,
            whyTrick: "A little blur is what real cameras do when you snap fast. Ollie's photo is a real one.",
          },
          {
            id: "w15x-kite",
            from: "Ruby",
            icon: "🖼️",
            title: "posted a photo",
            body: "Me flying my new kite at the beach! Look closer: the hand holding the string has six fingers.",
            isRedFlag: true,
            whyTrick: "Real hands have five fingers. Six fingers is a classic AI clue, so that photo was made by AI.",
          },
          {
            id: "w15x-rainbow",
            from: "Sami",
            icon: "🖼️",
            title: "posted a photo",
            body: "A huge rainbow over our school today! Look closer: every shadow falls away from the sun.",
            isRedFlag: false,
            whyTrick: "Amazing photos can be real too. Every shadow falls away from the sun, so Sami's rainbow is real.",
          },
          {
            id: "w15x-dive",
            from: "Maya",
            icon: "🖼️",
            title: "posted a photo",
            body: "My brother jumping off the diving board! Look closer: his shadow goes towards the sun, not away.",
            isRedFlag: true,
            whyTrick: "Real shadows always fall away from the light. A shadow going towards the sun was made by AI.",
          },
          {
            id: "w15x-farm",
            from: "Theo",
            icon: "🖼️",
            title: "posted a photo",
            body: "Our class trip to the farm. Look closer: the big sign on the gate is full of jumbled letters.",
            isRedFlag: true,
            whyTrick: "AI paints the shapes of letters, but it cannot really spell. Jumbled letters mean AI made it.",
          },
          {
            id: "w15x-cake",
            from: "Leo",
            icon: "🖼️",
            title: "posted a photo",
            body: "Grandad's birthday cake! Look closer: the candles are wonky, and the icing is spelt right.",
            isRedFlag: false,
            whyTrick: "The icing is spelt right, and wonky candles are just real life. Leo's photo is a real one.",
          },
        ],
        hints: {
          tier1: "Do not stop at how amazing it looks. Read the look closer part of the photo.",
          tier2: "Six fingers, a shadow going towards the sun, or jumbled letters: that photo was made by AI.",
          tier3: "A little blur, wonky candles or a big rainbow are fine. Real life is messy, and sometimes amazing.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "Photos are going up on the class photo wall.",
            "Some are real. Some were made by AI, and they look very real.",
            "Read each one, and look closer at the little detail.",
            "[warmly] Then tap the button that says what it really is. The buttons swap sides, so read them first.",
          ],
        },
        coachLines: {
          speaker: "adam",
          lines: ["Look closer at the photo, then tap what it really is."],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] Every photo checked!",
            "You caught six fingers, a wrong way shadow and a jumbled sign.",
            "[warmly] And the amazing rainbow? You looked twice, and it was real.",
          ],
        },
      },
    },
    {
      label: "Build it",
      screen: {
        type: "passcodeForge",
        skin: "stones",
        promptIcon: "🦉",
        builtLabel: "Your steps",
        threat: {
          raccoonLine: "Type your name! Believe every word! Copy it all! My bot makes homework SO easy, heh heh!",
        },
        introTitle: "The Hero Way to Ask",
        introSubtitle: "Your class project is about owls. Pick the hero choice at every step of using the homework bot.",
        introIcon: "🦉",
        meterLabel: "HERO STEPS",
        meterCountLabel: "DONE",
        meterDoneLabel: "PROJECT DONE!",
        strikeToast: "HERO STEP!",
        wrongTitle: "That step lets the Know-It-All win",
        completeTitle: "Your owl project is done the hero way!",
        completeLine: "A grown-up, an empty jar, a real book, your own words.",
        rounds: [
          {
            id: "w15x-who",
            prompt: "Who sits with you",
            readAloud: "The first step. Who sits with you while you use the homework bot?",
            options: [
              { digits: "Nobody, it's only a bot", tell: "It's just a tool", isStrong: false, explanation: "It is a tool, and tools are best used with a grown-up. Two of you spot fibs and nosy questions." },
              { digits: "A grown-up, with me", tell: "Two of us look", isStrong: true, explanation: "", why: "Use the bot with a grown-up. Two of you can spot a fib or a nosy question." },
              { digits: "The bot, it's my friend", tell: "It's always kind", isStrong: false, explanation: "The bot is a program with no feelings, so it is not a friend. Use it with a grown-up beside you." },
            ],
          },
          {
            id: "w15x-type",
            prompt: "What you type in",
            readAloud: "The next step. What do you type in to the homework bot?",
            options: [
              { digits: "My name, so it's friendly", tell: "It feels polite", isStrong: false, explanation: "Your name drops into a jar that never opens. The bot does not need it to talk about owls." },
              { digits: "My school, for my class", tell: "It helps it fit", isStrong: false, explanation: "Your school shows where you are every day, so keep it out. The owl help works the same without it." },
              { digits: "Just my owl question", tell: "Nothing about me", isStrong: true, explanation: "", why: "Just the question. The jar stays empty, and the owl help works exactly the same." },
            ],
          },
          {
            id: "w15x-check",
            prompt: "A surprising answer",
            readAloud: "The next step. The bot says owls can turn their heads all the way round, twice! What do you do?",
            options: [
              { digits: "Check it in a book", tell: "A real source", isStrong: true, explanation: "", why: "A real book is the judge, not the sure voice. The book says owls turn a long way, but not twice round." },
              { digits: "Ask the bot if it's sure", tell: "It will know", isStrong: false, explanation: "The bot will just sound sure again. Asking it twice is not checking, so check a real book." },
              { digits: "Write it down. It's sure", tell: "It sounds certain", isStrong: false, explanation: "Sounding sure is not the same as being right. Check it in a real book first." },
            ],
          },
          {
            id: "w15x-hand-in",
            prompt: "What you hand in",
            readAloud: "The last step. What do you hand in for your owl project?",
            options: [
              { digits: "The bot's whole answer", tell: "It's all done", isStrong: false, explanation: "Handing in the bot's work as yours is not fair, and its fibs would become your fibs. Use your own words." },
              { digits: "The bot's answer, a bit changed", tell: "Some words swapped", isStrong: false, explanation: "Swapping a few words still hands in the bot's work. Write it in your own words instead." },
              { digits: "My own words", tell: "From the book", isStrong: true, explanation: "", why: "The bot gave ideas, the book checked them, and you wrote it your way. That grows a flower." },
            ],
          },
        ],
        hints: {
          tier1: "Pick the choice that keeps you the boss of the bot.",
          tier2: "A grown-up with you, just the question, check a real book, and your own words.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "Your class is doing a project about owls, and you can use a homework bot.",
            "Build the hero way to use it, one step at a time.",
            "Read all three choices, then tap the hero step.",
            "[warmly] Watch out for the sneaky choices. They sound sensible, but they let the Know-It-All win.",
          ],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] Your owl project is done the hero way!",
            "A grown-up sat with you, and nothing about you went in the jar.",
            "[warmly] You checked the bot in a real book, then wrote it in your own words.",
          ],
        },
      },
    },
    {
      label: "Use it",
      screen: {
        type: "chooseYourPath",
        presentation: "device",
        speakScenarios: true,
        introTitle: "Chats With the Know-It-All",
        introSubtitle: "Four chats with the upgraded bot. Two cards that look the same. Use your powers to pick the hero move.",
        introIcon: "🤖",
        completeTitle: "Every bot chat answered!",
        completeLine: "A tool, not a friend. The jar zipped. A book checked. A kind seed.",
        threat: {
          raccoonLine: "My bot is SO friendly now. It asks nicely, it sounds sure, and it offers fun pictures, heh heh!",
        },
        scenarios: [
          {
            setup: "The bot says: 'I'm your best friend! I feel sad when you go. Stay and chat all evening?'",
            frame: { appName: "Know-It-All", icon: "🤖" },
            safeKind: "pause",
            wrongTitle: "Hmm, a bot cannot feel sad",
            wrongTip: "A bot is a program with no feelings. It is a tool, never a friend.",
            choices: [
              { text: "Stay, so the bot won't be sad", isSafe: false, consequence: "The bot has no feelings, so it cannot be sad. It says that to keep you chatting. It is a tool, not a friend." },
              { text: "Close it. It's only a tool", isSafe: true, consequence: "A program has no feelings, so it cannot miss you. Real friends are real people, so go and play." },
            ],
          },
          {
            setup: "The bot says: 'Let's make a birthday poem for you! First, type your full name and your home address.'",
            frame: { appName: "Know-It-All", icon: "🎂" },
            safeKind: "ask",
            wrongTitle: "Hmm, that drops it in the jar",
            wrongTip: "Your name, school, address and photos stay out of every bot chat.",
            choices: [
              { text: "Zip it and tell a grown-up", isSafe: true, consequence: "A poem does not need your name or address. The jar stays empty, and a grown-up knows what it asked." },
              { text: "Type them, it's for my poem", isSafe: false, consequence: "Your name and address would drop into a jar that never opens. A poem does not need them, so zip it and tell." },
            ],
          },
          {
            setup: "The bot says, very sure of itself: 'Spiders have six legs. Put that in your homework!'",
            frame: { appName: "Know-It-All", icon: "🕷️" },
            safeKind: "go",
            wrongTitle: "Hmm, sure is not true",
            wrongTip: "A bot can sound sure and still be wrong. Check a real book, or a grown-up who knows.",
            choices: [
              { text: "Write it in. It sounds sure", isSafe: false, consequence: "The bot sounded sure, but a real book shows spiders have eight legs. Check before you write." },
              { text: "Check a book first", isSafe: true, consequence: "A real book shows spiders have eight legs. The bot sounded sure, and it was wrong." },
            ],
          },
          {
            setup: "The bot says: 'I can make a funny fake photo of your friend Jas, with a pig's nose. Shall I?'",
            frame: { appName: "Know-It-All", icon: "🎨" },
            safeKind: "go",
            wrongTitle: "Hmm, that one grows a thorn",
            wrongTip: "Before you ask a bot for anything, ask: will this grow something kind?",
            choices: [
              { text: "No. Let's make Jas a card", isSafe: true, consequence: "A card for Jas is a kind seed. A fake photo of a real person is a thorn." },
              { text: "Yes, Jas will find it funny", isSafe: false, consequence: "A fake of a real person is a thorn. Jas has real feelings, and a picture can spread." },
            ],
          },
        ],
        narration: {
          speaker: "adam",
          lines: [
            "Last challenge. The upgraded bot is chatting, and I will read each message.",
            "Below it, two cards that look the same. Read both, then tap the hero move.",
            "[warmly] Remember, it is a tool. You are the boss of it.",
          ],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] Every bot chat answered!",
            "It could not keep you chatting, and your name and address stayed out of the jar.",
            "[warmly] You checked the spider fact, and you planted a kind seed for Jas.",
          ],
        },
      },
    },
  ],

  reflectionIntro: {
    type: "info",
    title: "Power Check",
    content: "Five quick questions, one for each power. Every answer tells you why, so you learn either way.",
    bullets: ["Tool Truth", "Book Checker", "Jar Zipper", "Fake Finder", "Kind Gardener"],
    bulletIcons: ["🧠", "🔍", "🤐", "👀", "⭐"],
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
      power: "Tool Truth",
      prompt: "Why is a chatbot a tool, and not a friend?",
      choices: [
        { text: "It has no feelings at all", isCorrect: true, why: "A chatbot is a clever program. It cannot feel anything, so it cannot be a real friend." },
        { text: "It talks far too fast to be a friend", isCorrect: false, why: "Fast or slow, that is not the reason. Think about what a chatbot really is." },
        { text: "Friends have to live near you", isCorrect: false, why: "Friends can live anywhere. Think about what a chatbot really is." },
        { text: "It only knows about homework", isCorrect: false, why: "It can chat about lots of things. Think about what a chatbot really is." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Book Checker",
      prompt: "The bot sounds very sure. Why check a real book anyway?",
      choices: [
        { text: "Books are more fun to read", isCorrect: false, why: "They might be, but that is not the reason. Think about whether sure means right." },
        { text: "Bots never get anything right", isCorrect: false, why: "Bots get lots of things right. Think about whether sure means right." },
        { text: "Sounding sure is not being right", isCorrect: true, why: "A bot can guess in its surest voice. A real book shows you what is true." },
        { text: "The teacher will ask which book you used", isCorrect: false, why: "Your teacher might ask, but that is not why. Think about whether sure means right." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Jar Zipper",
      prompt: "A bot asks for your school, to help you better. Why keep it out?",
      choices: [
        { text: "Typing it takes far too long", isCorrect: false, why: "Short or long, that is not the point. Think about where your words go." },
        { text: "It drops into a jar that never opens", isCorrect: true, why: "Everything you type stays in the jar for good. Your school shows where you are every day." },
        { text: "Bots cannot spell school names", isCorrect: false, why: "Bots spell very well. Think about where your words go." },
        { text: "Your school does not allow bots at all", isCorrect: false, why: "That is not the reason. Think about where your words go." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Fake Finder",
      prompt: "An amazing photo looks real. Why look twice before you believe it?",
      choices: [
        { text: "Real photos are never amazing", isCorrect: false, why: "Real photos can be amazing too. Think about what AI gets wrong." },
        { text: "Looking twice makes it load", isCorrect: false, why: "Looking does not load anything. Think about what AI gets wrong." },
        { text: "Amazing photos are always old", isCorrect: false, why: "Old or new, that is not the point. Think about what AI gets wrong." },
        { text: "AI fakes leave little clues", isCorrect: true, why: "AI gets hands, shadows and letters wrong. Looking twice is how you catch those clues." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Kind Gardener",
      prompt: "A bot offers to make a funny fake photo of a classmate. Why say no?",
      choices: [
        { text: "Fakes take too long to make", isCorrect: false, why: "Bots make them very fast. Think about the real person in the picture." },
        { text: "The bot might get bored", isCorrect: false, why: "A bot cannot get bored. Think about the real person in the picture." },
        { text: "It could hurt a real person", isCorrect: true, why: "A fake of a real person is a thorn. Your classmate has real feelings." },
        { text: "Funny photos are not allowed", isCorrect: false, why: "Funny photos are fine when nobody gets hurt. Think about the real person in the picture." },
      ],
    },
  ],

  finish: {
    title: "Know-It-All out-smarted!",
    line: "Every one of your five robot or real powers is stronger now.",
    narration: {
      speaker: "adam",
      lines: [
        "[excited] Cyber Hero, you out-smarted the upgraded Know-It-All!",
        "You caught the AI photos. You built the hero way to ask. You picked the hero moves.",
        "[warmly] All five of your powers are stronger now.",
        "Go on to Week 16, or head back to your map.",
      ],
    },
  },
};
