import type { HeroesExtension } from "./types";

/**
 * Week 11 Power-Up: The Raccoon's Hush Trick.
 *
 * The optional extension for Week 11 (Something Wrong? Emergency Protocol),
 * about 10-15 minutes. Same lighthouse world, cast and look as the week; only
 * existing art and engines; every word new. A step harder than the week: the
 * team check has grown-ups who are away or busy (still on the team) and a
 * kind best friend (lovely, but the team is grown-ups); the telling path asks
 * who, when and the very first words; and the moments mix two powers.
 *
 * THE SENSITIVE WEEK, same rules as week11.ts: warmth first, nothing timed,
 * nothing frightening, the child is never blamed, and the Raccoon stays out of
 * the team beat (Spot it has no threat line). He mocks only his own trick.
 * OWNER RULE: no outside help service of any kind, nothing to ring, and no place
 * names anywhere. The skill is exactly the lesson's: name your trusted grown-ups now,
 * before you need them, and tell one of them; it is never your fault.
 *
 * The story: the Raccoon's hush trick. If nobody knows who to tell, everybody
 * keeps quiet.
 *
 *   Opener      the Raccoon's hush trick (threat scene)
 *   Spot it     popupPanic (request skin): six people. Is this person on my
 *               team? Three are (Auntie May, Dad at work today, Mr Ellis the
 *               school helper), three are not (PixelWolf from a game, a video
 *               maker, Jo the best friend who is nine)
 *   Build it    passcodeForge (Week 11's calm stones): the telling path, one
 *               stone at a time: who (Auntie May), when (today), the first
 *               words (Can I show you this?)
 *   Use it      replyCards: four moments, each its own calm move (send
 *               nothing, snap then block; snap before deleting; tell Dad;
 *               help Ella tell a grown-up)
 *   Reflection  five "why" questions, one per power (QuickCheck, reason shown
 *               and spoken for every option, wrong = teach then try again)
 *   Finish      what you powered up; on to Week 12 or back to the map
 *
 * Week 11 itself uses calmConsole, radioRoll, dontFeedTheFire, developingTray,
 * drillRun and accountRescue. None of those is a Power-Up engine, so these
 * are the closest existing ones (judge a person; pick the step; pick the move).
 *
 * Fact table (every later line is written from this, standard rule 1):
 *   Spot it, on the team (3): Auntie May lives nearby and always comes round
 *     when you call; Dad is at work until tea time today; Mr Ellis helps at
 *     your school, you like him and see him every day.
 *   Spot it, not on the team (3): PixelWolf is a player from your game who
 *     says he is a grown-up and a teacher; your favourite video maker says
 *     hello to everyone watching; Jo is your best friend, she is nine and
 *     really kind.
 *   Build it: a mean message made your tummy drop; you have breathed, snapped
 *     it and blocked. Stones: who (Auntie May, on my team), when (today), the
 *     first words (Can I show you this?).
 *   Use it: moany_moth sends "Your drawing is SO silly. Go on, reply!"; Tom
 *     says "Just delete it! Then nobody ever has to know."; Dad says "You've
 *     been quiet all day. Is something wrong?"; Ella says "Please don't tell
 *     anyone what happened to me online."
 *
 * Every spoken string lives in this file: the recorder
 * (scripts/elevenlabs-generate-narration.mjs) reads it, so a line left to a
 * component default would play as silence. Never put a comment inside a
 * `lines: [...]` array: the recorder reads it aloud.
 */
export const WEEK_11_EXTENSION: HeroesExtension = {
  week: 11,
  title: "Week 11 Power-Up: The Raccoon's Hush Trick",
  shortTitle: "Week 11 Power-Up",
  minutes: 12,
  powers: [
    { icon: "💪", label: "Never Your Fault", line: "Their choice. Never yours to carry." },
    { icon: "👪", label: "Team Namer", line: "Name your grown-ups now, before you need them." },
    { icon: "🚫", label: "Stop and Block", line: "Send nothing back. Then block." },
    { icon: "📸", label: "Camera, Not Trash", line: "Snap it first, then show your team." },
    { icon: "💬", label: "Tell One", line: "Tell one grown-up on your team. Late still counts." },
  ],

  // Spoken on the Week 11 finish screen, over the two big buttons.
  offer: {
    blurb: "A bonus round against the Raccoon's hush trick.",
    narration: {
      speaker: "adam",
      lines: [
        "Cyber Hero, Week 11 is done!",
        "[warmly] Now you get to choose.",
        "You can go straight on to Week 12.",
        "Or you can power up what you learnt, in a bonus round with the Raccoon.",
        "Tap the one you want.",
      ],
    },
  },

  opener: {
    type: "threat",
    title: "The Raccoon's Hush Trick",
    raccoonLine: "I'm BACK, with my hush trick! If nobody knows who to tell, everybody keeps quiet. Shhh, heh heh!",
    narration: {
      speaker: "adam",
      lines: [
        "Cyber Hero, the Raccoon is back at the lighthouse.",
        "He has a hush trick. He hopes you keep quiet, because you cannot think who to tell.",
        "So we are going to power up all five of your lighthouse powers.",
        "First, you will check who is on your team.",
        "Then you will walk the telling path, one stone at a time.",
        "And then you will pick the calm move for some tricky moments.",
        "[warmly] This is a bonus, so nothing is lost if you get one wrong.",
        "Ready? Let's shine the light on his hush trick.",
      ],
    },
  },

  challenges: [
    {
      label: "Spot it",
      screen: {
        type: "popupPanic",
        skin: "request",
        introTitle: "The Team Check",
        introSubtitle: "Six people. Some are on your team, and some are not. Tap what is true for each one.",
        introIcon: "👪",
        headerLabel: "👪 The Team Check",
        boardPrompt: "Is this person on my team?",
        cardBadge: "WHO IS THIS?",
        counterLabel: "PERSON",
        fineIcon: "👪",
        flagIcon: "👪",
        fineLabel: "On my team",
        flagLabel: "Not on my team",
        fineToast: "TEAM PICK!",
        flagToast: "GOOD CALL!",
        wrongTitle: "Think about your team again",
        completeTitle: "Your team is checked!",
        completeLine: "Three grown-ups who come running, even when they are busy.",
        popups: [
          {
            id: "w11x-auntie",
            from: "Auntie May",
            icon: "👤",
            title: "Your aunt",
            body: "Auntie May lives nearby. She always comes round when you call.",
            isRedFlag: false,
            whyTrick: "She knows you, and she comes running. That is exactly who goes on your team.",
          },
          {
            id: "w11x-gamer",
            from: "PixelWolf",
            icon: "👤",
            title: "From my game",
            body: "PixelWolf is a player from your game. He says he is a grown-up, and a teacher too.",
            isRedFlag: true,
            whyTrick: "You only know PixelWolf from a screen. He cannot come round, and he might not be who he says.",
          },
          {
            id: "w11x-dad",
            from: "Dad",
            icon: "👤",
            title: "At work today",
            body: "Dad is at work until tea time today, so he is busy.",
            isRedFlag: false,
            whyTrick: "Even at work, Dad is still on your team. He would much rather know than not.",
          },
          {
            id: "w11x-video",
            from: "Your favourite video maker",
            icon: "👤",
            title: "Videos",
            body: "Your favourite video maker says hello to everyone watching, every single day.",
            isRedFlag: true,
            whyTrick: "A video maker does not know your name. Your team is people who know you back.",
          },
          {
            id: "w11x-jo",
            from: "Jo",
            icon: "👤",
            title: "Best friend",
            body: "Jo is your best friend. She is nine, and she is really kind.",
            isRedFlag: true,
            whyTrick: "She is a kind friend, but your team is grown-ups who can sort it out. You could tell one together.",
          },
          {
            id: "w11x-school",
            from: "Mr Ellis",
            icon: "👤",
            title: "School helper",
            body: "Mr Ellis helps at your school. You like him, and you see him every day.",
            isRedFlag: false,
            whyTrick: "A grown-up at school you trust, who sees you every day, is a great pick for your team.",
          },
        ],
        hints: {
          tier1: "Ask: is this a grown-up who knows me, and could come and help?",
          tier2: "Your team is grown-ups who know you back. Someone who only lives on a screen is not on it.",
          tier3: "Busy grown-ups are still on your team. A kind friend is lovely, but your team is grown-ups.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "Six people are coming up, one at a time.",
            "Some of them are on your team, and some are not.",
            "Read each one, and ask the team question.",
            "Is this a grown-up who knows me, and could come and help?",
            "[warmly] Then tap the button that says what is true. The buttons swap sides, so read them first.",
          ],
        },
        coachLines: {
          speaker: "adam",
          lines: ["Read about the person, then tap what is true."],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] Your team is checked!",
            "Auntie May, Dad and Mr Ellis are all on it, even when they are busy.",
            "[warmly] And you knew why the others are not.",
          ],
        },
      },
    },
    {
      label: "Build it",
      screen: {
        type: "passcodeForge",
        skin: "stones",
        promptIcon: "💬",
        builtLabel: "Your path",
        threat: {
          raccoonLine: "When it's time to tell, heroes just freeze and say nothing at all. Shhh! Heh heh!",
        },
        introTitle: "The Telling Path",
        introSubtitle: "A mean message made your tummy drop. You breathed, snapped it and blocked. Now three stones lead to telling.",
        introIcon: "💬",
        meterLabel: "TO YOUR TEAM",
        meterCountLabel: "CROSSED",
        meterDoneLabel: "TOLD!",
        strikeToast: "CALM STEP!",
        wrongTitle: "That stone wobbles!",
        completeTitle: "You told your team!",
        completeLine: "A grown-up on your team, told today, in a few simple words.",
        rounds: [
          {
            id: "w11x-who",
            prompt: "Who to tell",
            readAloud: "The first stone. Who on your team will you tell?",
            options: [
              { digits: "PixelWolf", tell: "From my game", isStrong: false, explanation: "PixelWolf only lives on a screen. Pick a grown-up on your team, who can come round." },
              { digits: "Auntie May", tell: "On my team", isStrong: true, explanation: "", why: "Auntie May is on your team. She knows you, and she comes running." },
              { digits: "Nobody", tell: "Keep it quiet", isStrong: false, explanation: "Keeping quiet is the hush trick. You only have to tell one grown-up on your team." },
            ],
          },
          {
            id: "w11x-when",
            prompt: "When to tell",
            readAloud: "The next stone. When is the best time to tell Auntie May?",
            options: [
              { digits: "If it happens again", tell: "Wait and see", isStrong: false, explanation: "Once is already enough, so waiting is never the best time. It means carrying it longer." },
              { digits: "After I fix it", tell: "Try alone first", isStrong: false, explanation: "You never have to fix it yourself first. Auntie May wants to hear from you straight away." },
              { digits: "Today", tell: "Straight away", isStrong: true, explanation: "", why: "Telling today means you stop carrying it today. Auntie May would rather know straight away." },
            ],
          },
          {
            id: "w11x-words",
            prompt: "The first words",
            readAloud: "The last stone. What are your first words to Auntie May?",
            options: [
              { digits: "Can I show you this?", tell: "Then show the picture", isStrong: true, explanation: "", why: "That is all it takes to start. Then the screenshot does the talking for you." },
              { digits: "It's my fault, but...", tell: "Start by saying sorry", isStrong: false, explanation: "It is never your fault, so there is nothing to say sorry for. Just start telling." },
              { digits: "Oh, it's nothing really", tell: "Make it sound small", isStrong: false, explanation: "Those words make it sound small, and that hides it. Your team wants to see the whole thing." },
            ],
          },
        ],
        hints: {
          tier1: "Pick a grown-up on your team, tell them soon, and start simply.",
          tier2: "Auntie May, today, and: can I show you this? Nothing to say sorry for.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "A mean message made your tummy drop.",
            "You breathed, you snapped it, and you blocked the sender.",
            "Now three stones lead to telling.",
            "At each stone, read all three, then tap the calm step.",
            "[warmly] A wobbly stone tells you why, and you try again.",
          ],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] You told your team!",
            "You picked Auntie May, you told her today, and you started simply.",
            "[warmly] Can I show you this? Those few words are all it takes.",
          ],
        },
      },
    },
    {
      label: "Use it",
      screen: {
        type: "replyCards",
        threat: {
          raccoonLine: "Hush, hush! Delete it, keep it secret, say you're fine. Every quiet little move helps my trick. Heh heh!",
        },
        introTitle: "The Calm Moves",
        introSubtitle: "Four tricky moments after mean messages. Each one needs its own calm move. Tap what a hero would do.",
        introIcon: "🔔",
        pickLabel: "What is the calm move?",
        roundNoun: "Moment",
        correctToast: "CALM MOVE!",
        wrongTitle: "Hmm, that is not the calm move",
        completeTitle: "Every moment answered!",
        completeLine: "Nothing sent back, the proof kept, and a grown-up told.",
        scoreNoun: "calm moves",
        rounds: [
          {
            id: "w11x-moth",
            from: "moany_moth",
            fromIcon: "💬",
            message: "Your drawing is SO silly. Go on, reply!",
            readAloud: "A message lands from moany moth. It says: your drawing is so silly, go on, reply!",
            replies: [
              { text: "Reply STOP, just once, politely.", isSafe: false, explanation: "Even one polite stop is a reply, and a reply is the fuel. Send nothing at all." },
              { text: "Say nothing. Snap, then block.", isSafe: true, why: "No reply means no fuel. Snap it so the proof is safe, then block the sender.", explanation: "No reply means no fuel. Snap it so the proof is safe, then block the sender." },
              { text: "One clever comeback, then stop.", isSafe: false, explanation: "Clever or not, a comeback is still a reply, and the sender wants any reply at all." },
            ],
          },
          {
            id: "w11x-delete",
            from: "Tom",
            fromIcon: "👤",
            message: "Just delete it! Then nobody ever has to know.",
            readAloud: "Your friend Tom says: just delete it, then nobody ever has to know.",
            replies: [
              { text: "OK, delete it and forget about it.", isSafe: false, explanation: "Deleting throws the proof away too. Snap it first, so a grown-up can see what happened." },
              { text: "Keep it, and read it again later.", isSafe: false, explanation: "Reading it again only hurts twice. The picture is for your team, not for you." },
              { text: "Snap it first, then show Mum.", isSafe: true, why: "A screenshot keeps the proof. Mum can see it and help, and you never have to read it again.", explanation: "A screenshot keeps the proof. Mum can see it and help, and you never have to read it again." },
            ],
          },
          {
            id: "w11x-dad",
            from: "Dad",
            fromIcon: "👤",
            message: "You've been quiet all day. Is something wrong?",
            readAloud: "Dad says: you've been quiet all day, is something wrong?",
            replies: [
              { text: "Can I show you something?", isSafe: true, why: "Dad is on your team, and he is asking. A few words start it, and you stop carrying it alone.", explanation: "Dad is on your team, and he is asking. A few words start it, and you stop carrying it alone." },
              { text: "I'm fine, Dad. Don't worry about me.", isSafe: false, explanation: "Dad is on your team, and he is asking. This is a good moment to tell him." },
              { text: "I'll tell you if it happens again.", isSafe: false, explanation: "Once is already enough. Dad would much rather know now." },
            ],
          },
          {
            id: "w11x-ella",
            from: "Ella",
            fromIcon: "👤",
            message: "Please don't tell anyone what happened to me online.",
            readAloud: "Your friend Ella says: please don't tell anyone what happened to me online.",
            replies: [
              { text: "OK. I promise to keep it a secret.", isSafe: false, explanation: "A promise like that leaves Ella carrying it. Safety secrets are the kind you share with a grown-up." },
              { text: "Let's sort it out, just us two.", isSafe: false, explanation: "You are a kind friend, but grown-ups can do things you cannot. Tell one together." },
              { text: "Let's tell a grown-up, together.", isSafe: true, why: "Some secrets need helpers. Telling a grown-up together is what a real friend does.", explanation: "Some secrets need helpers. Telling a grown-up together is what a real friend does." },
            ],
          },
        ],
        hints: {
          tier1: "Ask: does this move keep it quiet, or bring in a grown-up on my team?",
          tier2: "Send nothing back, snap before you delete anything, and tell a grown-up. Friends can tell together.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "Now some tricky moments land, one at a time.",
            "Each one needs its own calm move.",
            "Listen to the moment, then tap what a hero would do.",
            "[warmly] Remember, quiet is what the hush trick wants.",
          ],
        },
        coachLines: {
          speaker: "adam",
          lines: ["Read the moment, then tap the calm move."],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] Every moment got its own calm move!",
            "You sent nothing back, and you kept the proof.",
            "[warmly] You told Dad, and you helped Ella tell a grown-up.",
          ],
        },
      },
    },
  ],

  reflectionIntro: {
    type: "info",
    title: "Power Check",
    content: "Five quick questions, one for each power. Every answer tells you why, so you learn either way.",
    bullets: ["Never Your Fault", "Team Namer", "Stop and Block", "Camera, Not Trash", "Tell One"],
    bulletIcons: ["💪", "👪", "🚫", "📸", "💬"],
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
      power: "Never Your Fault",
      prompt: "You opened a mean message. Why is it still not your fault?",
      choices: [
        { text: "You did not reply to it", isCorrect: false, why: "Even a reply would not make it your fault. Think about who chose the words." },
        { text: "The sender chose to send it", isCorrect: true, why: "Unkind words are the sender's choice. Opening a message is only reading it." },
        { text: "You deleted it straight away", isCorrect: false, why: "Deleting is not the reason, and it throws the proof away. Think about who chose the words." },
        { text: "Nobody else saw it", isCorrect: false, why: "Seen or not, think about who chose to send it." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Team Namer",
      prompt: "Why do you name your team now, while everything is calm?",
      choices: [
        { text: "Teams can only be picked on calm days", isCorrect: false, why: "Any day is fine. Think about how your head feels when your tummy drops." },
        { text: "Grown-ups are too busy on bad days", isCorrect: false, why: "Your team is never too busy for you. Think about what is easy to find in a hurry." },
        { text: "Naming them stops bad things", isCorrect: false, why: "A name does not stop a message. Think about what it does for you on a bad day." },
        { text: "The name is ready when you need it", isCorrect: true, why: "When your tummy drops, it is hard to think. A name you already know comes straight away." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Stop and Block",
      prompt: "Why is even a polite STOP the wrong reply to a mean sender?",
      choices: [
        { text: "Any reply is fuel for them", isCorrect: true, why: "The sender runs on replies, polite or not. Send nothing, then block them." },
        { text: "Capital letters work much better", isCorrect: false, why: "Big letters are still a reply. Think about what any reply gives the sender." },
        { text: "They cannot read the word STOP", isCorrect: false, why: "They can read it. Think about what any reply gives the sender." },
        { text: "Polite words are not allowed online", isCorrect: false, why: "Polite words are lovely. Think about what any reply gives the sender." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Camera, Not Trash",
      prompt: "Why do you snap a screenshot before you block the sender?",
      choices: [
        { text: "So you can read it again later", isCorrect: false, why: "You never have to read it again. The picture is for your team." },
        { text: "Screenshots make it vanish", isCorrect: false, why: "A screenshot keeps it, it does not make it vanish. Think about what blocking can do." },
        { text: "Blocking can take it away", isCorrect: true, why: "When you block, the message can go too. Snap first, and the proof stays safe for your team." },
        { text: "Blocking only works after a picture", isCorrect: false, why: "Blocking works any time. Think about what blocking can take with it." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Tell One",
      prompt: "You waited a week to tell. Why is telling still the right move?",
      choices: [
        { text: "A week is the rule for telling", isCorrect: false, why: "There is no rule like that. Telling straight away is best, and late still counts." },
        { text: "So the sender gets in trouble", isCorrect: false, why: "It is not about trouble. Think about who stops carrying it when you tell." },
        { text: "Help only comes after a week", isCorrect: false, why: "Your team helps any time. Think about who stops carrying it when you tell." },
        { text: "Your team can still help you", isCorrect: true, why: "Telling late still counts. Your team can still help, and you stop carrying it alone." },
      ],
    },
  ],

  finish: {
    title: "Hush trick busted!",
    line: "Every one of your five lighthouse powers is stronger now.",
    narration: {
      speaker: "adam",
      lines: [
        "[excited] Cyber Hero, the hush trick is busted!",
        "You checked your team, walked the telling path, and picked the calm moves.",
        "[warmly] All five of your powers are stronger now.",
        "Go on to Week 12, or head back to your map.",
      ],
    },
  },
};
