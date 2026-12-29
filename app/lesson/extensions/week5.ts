import type { HeroesExtension } from "./types";

/**
 * Week 5 Power-Up: The Raccoon's Joke Mask.
 *
 * The optional extension for Week 5 (Cyberbullying: Words Have Power), about
 * 10-15 minutes. Same world, cast and look as the week; only existing art and
 * engines; every word new. A step harder than the week: mean messages now
 * hide behind "only joking", the hero path is walked for a FRIEND rather than
 * for yourself, and every chat moment mixes two powers.
 *
 * THE SENSITIVE WEEK, same rules as week5.ts: nothing is timed, nothing can
 * be failed, the child is never asked to judge a victim or explain a feeling,
 * and no line suggests anyone brought it on themselves. The Raccoon mocks his
 * own trick (the joke mask), never a child.
 *
 * The story: the Raccoon has learnt that mean messages get noticed, so he
 * puts a joke mask on them. "Only joking!" Nobody stops a joke.
 *
 *   Opener      the Raccoon's new trick (threat scene)
 *   Spot it     popupPanic (request skin): six chat moments. Three are real
 *               jokes (everyone laughing), three have someone hurting, and one
 *               of those wears the "only joking" mask
 *   Build it    passcodeForge (Week 5's Stepping Stones): the hero path for a
 *               FRIEND being piled on: don't join in, one kind message, tell a
 *               grown-up you trust
 *   Use it      replyCards: four chat moments, each its own hero move (never
 *               your fault, don't feed the fire, stop the chain, never alone)
 *   Reflection  five "why" questions, one per power (QuickCheck, reason shown
 *               and spoken for every option, wrong = teach then try again)
 *   Finish      what you powered up; on to Week 6 or back to the map
 *
 * Week 5 itself uses dayBalancer, growthRings, dontFeedTheFire, snowballChase,
 * passcodeForge and accountRescue. passcodeForge is the one of those the
 * Power-Up engine can play; the other two are the closest existing engines
 * (judge a moment; pick the reply).
 *
 * Fact table (every later line is written from this, standard rule 1):
 *   Spot it, jokes (3): Leo falls in the river again and laughs loudest of
 *     his team; Zara draws Mo as a dragon with a crown and Mo draws her back;
 *     Ollie and you joke about a rematch, both grinning.
 *   Spot it, hurting (3): Sky posts about Ava's shoes every single day and
 *     always adds "only joking"; Kai makes a group called Fun Club with
 *     everyone in the class except Ben; someone posts Ruby's drawing and five
 *     kids reply with laughing faces.
 *   Build it: Ruby's drawing is being piled on in the class chat. Stones: don't
 *     join in; send Ruby one kind message; tell a grown-up you trust.
 *   Use it: Ruby says maybe it is her fault for posting; spiky_sam messages
 *     YOU "your drawings are SO bad"; a photo of Jay asleep on the bus comes
 *     with "pass it on, lol"; Ava asks if she should keep Sky's posts to
 *     herself.
 *
 * Every spoken string lives in this file: the recorder
 * (scripts/elevenlabs-generate-narration.mjs) reads it, so a line left to a
 * component default would play as silence. Never put a comment inside a
 * `lines: [...]` array: the recorder reads it aloud.
 */
export const WEEK_5_EXTENSION: HeroesExtension = {
  week: 5,
  title: "Week 5 Power-Up: The Raccoon's Joke Mask",
  shortTitle: "Week 5 Power-Up",
  minutes: 12,
  powers: [
    { icon: "💬", label: "The Laugh Test", line: "Is everyone laughing, or is someone hurting?" },
    { icon: "🛡️", label: "Never Your Fault", line: "Mean words are the typer's choice." },
    { icon: "✋", label: "Fire Starver", line: "No angry replies. Stay calm, then tell." },
    { icon: "⭐", label: "Stop the Chain", line: "No forwards, no laughing along." },
    { icon: "👪", label: "Never Alone", line: "Don't reply, keep it, tell someone you trust." },
  ],

  // Spoken on the Week 5 finish screen, over the two big buttons.
  offer: {
    blurb: "A bonus round against the Raccoon's joke mask.",
    narration: {
      speaker: "adam",
      lines: [
        "Cyber Hero, Week 5 is done!",
        "[warmly] Now you get to choose.",
        "You can go straight on to Week 6.",
        "Or you can power up what you learnt, in a bonus round with the Raccoon.",
        "Tap the one you want.",
      ],
    },
  },

  opener: {
    type: "threat",
    title: "The Raccoon's Joke Mask",
    raccoonLine: "I'm BACK! Mean messages get noticed, so I give them a joke mask. Only joking! Nobody stops a joke, heh heh!",
    narration: {
      speaker: "adam",
      lines: [
        "Cyber Hero, the Raccoon is back with a brand new trick!",
        "He puts a joke mask on mean messages, so nobody notices someone is hurting.",
        "So we are going to power up all five of your kind powers.",
        "First, you will spot which chat moments are jokes, and which ones hurt.",
        "Then you will build a hero path, to help a friend.",
        "And then you will pick the hero move for some tricky chat moments.",
        "[warmly] This is a bonus, so nothing is lost if you get one wrong.",
        "Ready? Let's pull off his joke mask.",
      ],
    },
  },

  challenges: [
    {
      label: "Spot it",
      screen: {
        type: "popupPanic",
        skin: "request",
        introTitle: "The Joke Mask Check",
        introSubtitle: "Some chat moments are real jokes. Some wear a joke mask, and someone is hurting. Spot which is which.",
        introIcon: "💬",
        threat: {
          raccoonLine: "Only joking! Only joking! Say it after every mean message, and nobody ever checks who is laughing. Heh heh!",
        },
        headerLabel: "💬 The Laugh Test",
        boardPrompt: "Is everyone laughing, or is someone hurting?",
        cardBadge: "CHAT MOMENT",
        counterLabel: "MOMENT",
        fineIcon: "💬",
        flagIcon: "💬",
        fineLabel: "Everyone laughing: a joke",
        flagLabel: "Someone is hurting",
        fineToast: "JUST FUN!",
        flagToast: "MASK OFF!",
        wrongTitle: "Use the laugh test again",
        completeTitle: "Every joke mask is off!",
        completeLine: "Three real jokes, and three moments where someone was hurting.",
        popups: [
          {
            id: "w5x-river",
            from: "Leo",
            icon: "💬",
            title: "Team chat",
            body: "Leo falls in the river in the game AGAIN, and he laughs the loudest of his whole team.",
            isRedFlag: false,
            whyTrick: "Leo is laughing the loudest, and nobody is hurting. That is a shared joke.",
          },
          {
            id: "w5x-shoes",
            from: "Sky",
            icon: "💬",
            title: "Class chat",
            body: "Sky posts about Ava's shoes every single day, and always adds: only joking!",
            isRedFlag: true,
            whyTrick: "Only Sky is laughing, day after day. Saying only joking does not make it a joke.",
          },
          {
            id: "w5x-dragon",
            from: "Zara",
            icon: "💬",
            title: "Art chat",
            body: "Zara draws Mo as a dragon with a crown. Mo laughs, and draws Zara as a dragon too.",
            isRedFlag: false,
            whyTrick: "Both friends are drawing, and both are laughing. Nobody is hurting, so it is a joke.",
          },
          {
            id: "w5x-club",
            from: "Kai",
            icon: "💬",
            title: "New group",
            body: "Kai makes a group called Fun Club, and adds everyone in the class except Ben.",
            isRedFlag: true,
            whyTrick: "Leaving Ben out on purpose hurts, even with no rude words. Someone is hurting.",
          },
          {
            id: "w5x-drawing",
            from: "Class chat",
            icon: "💬",
            title: "Class chat",
            body: "Someone posts Ruby's drawing, and five kids reply with laughing faces.",
            isRedFlag: true,
            whyTrick: "Five kids are laughing at Ruby, and Ruby is not laughing. A pile of laughing faces still hurts.",
          },
          {
            id: "w5x-rematch",
            from: "Ollie",
            icon: "💬",
            title: "Game chat",
            body: "Ollie says he will beat you next time. You say: no chance, see you at the rematch! You are both grinning.",
            isRedFlag: false,
            whyTrick: "A rematch with both of you smiling is friendly game talk. Nobody is hurting.",
          },
        ],
        hints: {
          tier1: "Do not trust the word joke. Ask: is everyone laughing, or is someone hurting?",
          tier2: "Mean again and again, someone left out on purpose, or a crowd laughing at one kid: someone is hurting.",
          tier3: "Everyone laughing together is a joke. If even one person is hurting, it is not a joke.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "Some of these chat moments are real jokes.",
            "Some wear the Raccoon's joke mask, and someone is hurting.",
            "Read each one, and ask the test question.",
            "Is everyone laughing, or is someone hurting?",
            "[warmly] Then tap the button that says what it really is. The buttons swap sides, so read them first.",
          ],
        },
        coachLines: {
          speaker: "adam",
          lines: ["Read the chat moment, then tap what it really is."],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] You pulled off every joke mask!",
            "Only joking is not a joke, when someone is hurting.",
            "[warmly] And the real jokes, where everyone was laughing, stayed fun.",
          ],
        },
      },
    },
    {
      label: "Build it",
      screen: {
        type: "passcodeForge",
        skin: "stones",
        promptIcon: "⭐",
        builtLabel: "Your path",
        threat: {
          raccoonLine: "When a friend gets piled on, everyone just watches. Nobody knows what to do, so nobody does anything. Heh heh!",
        },
        introTitle: "The Friend Path",
        introSubtitle: "Ruby's drawing is being piled on. Three stones lead to her side. At each one, tap the hero step.",
        introIcon: "👪",
        meterLabel: "TO RUBY'S SIDE",
        meterCountLabel: "CROSSED",
        meterDoneLabel: "BY HER SIDE!",
        strikeToast: "HERO STEP!",
        wrongTitle: "That stone wobbles!",
        completeTitle: "You reached Ruby's side!",
        completeLine: "Don't join in. One kind message. Tell a grown-up you trust.",
        rounds: [
          {
            id: "w5x-first",
            prompt: "The first stone",
            readAloud: "The first stone. Kids are laughing at Ruby's drawing in the class chat. What do you do first?",
            options: [
              { digits: "Don't join in", tell: "No laughing faces, no forwards", isStrong: true, explanation: "", why: "Not joining in means the pile-on gets nothing from you. That is the first step." },
              { digits: "Add one laughing face", tell: "Just to fit in", isStrong: false, explanation: "Even one laughing face joins in. It tells the others: more please." },
              { digits: "Forward it to a friend", tell: "To ask what they think", isStrong: false, explanation: "Forwarding Ruby's drawing makes a new copy that you can never catch back. Don't pass it on." },
            ],
          },
          {
            id: "w5x-second",
            prompt: "The second stone",
            readAloud: "The second stone. You did not join in. Now, what can you do for Ruby?",
            options: [
              { digits: "Post something mean back", tell: "At the kids who laughed", isStrong: false, explanation: "Mean words back are still wood on the fire, even when you are helping a friend. Help Ruby the kind way." },
              { digits: "Send Ruby a kind message", tell: "Just to her", isStrong: true, explanation: "", why: "One kind message tells Ruby she is not alone. That can flip the whole moment." },
              { digits: "Say nothing to anyone", tell: "And hope it stops", isStrong: false, explanation: "Staying quiet leaves Ruby on her own with it. A kind message helps her straight away." },
            ],
          },
          {
            id: "w5x-third",
            prompt: "The third stone",
            readAloud: "The third stone. Ruby knows you are on her side. Who else should know?",
            options: [
              { digits: "Nobody, keep out of it", tell: "It is not about you", isStrong: false, explanation: "It is not your fault, but Ruby is your friend. Telling a grown-up is how the hurting stops." },
              { digits: "The kids who laughed", tell: "Tell them they are mean", isStrong: false, explanation: "Telling them off can feed the fire. A grown-up you trust should know instead." },
              { digits: "A grown-up you trust", tell: "Today", isStrong: true, explanation: "", why: "A grown-up you trust should know, because they can help it stop. Telling isn't snitching." },
            ],
          },
        ],
        hints: {
          tier1: "First, give the pile-on nothing. Then help Ruby. Then bring in help.",
          tier2: "Don't join in, send Ruby one kind message, then tell a grown-up you trust.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "Ruby's drawing is being piled on in the class chat.",
            "You are not the one being picked on, but you can help.",
            "Three stones cross the stream to Ruby's side.",
            "At each stone, read all three, then tap the hero step.",
            "[warmly] A wobbly stone tells you why, and you try again.",
          ],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] You made it to Ruby's side!",
            "You did not join in, you sent one kind message, and you told a grown-up you trust.",
            "[warmly] That is how a hero helps a friend.",
          ],
        },
      },
    },
    {
      label: "Use it",
      screen: {
        type: "replyCards",
        threat: {
          raccoonLine: "I have ONE move for every chat moment: fire back! Different moments, same move. That keeps the fire going, heh heh!",
        },
        introTitle: "The Hero Move",
        introSubtitle: "Four tricky chat moments. Each one needs its own hero move. Tap what a hero would do.",
        introIcon: "⭐",
        pickLabel: "What is the hero move?",
        roundNoun: "Moment",
        correctToast: "HERO MOVE!",
        wrongTitle: "Hmm, that is not the hero move",
        completeTitle: "Every moment answered!",
        completeLine: "Kind words, calm hands, and a grown-up who knows.",
        scoreNoun: "hero moves",
        rounds: [
          {
            id: "w5x-fault",
            from: "Ruby",
            fromIcon: "👤",
            message: "Maybe it's my fault. I should never have posted my drawing.",
            readAloud: "Ruby messages you. She says: maybe it's my fault, I should never have posted my drawing.",
            replies: [
              { text: "It's not your fault. Sharing was kind.", isSafe: true, why: "Mean words are the typer's choice, never Ruby's. Sharing her drawing was a kind thing to do.", explanation: "Mean words are the typer's choice, never Ruby's. Sharing her drawing was a kind thing to do." },
              { text: "Maybe just don't post again.", isSafe: false, explanation: "That sounds like Ruby did something wrong. She didn't. Mean words are the typer's choice." },
              { text: "Your drawing was a bit funny.", isSafe: false, explanation: "That joins in with the kids who laughed. Ruby needs to hear it was never her fault." },
            ],
          },
          {
            id: "w5x-fire",
            from: "spiky_sam",
            fromIcon: "💬",
            message: "Your drawings are SO bad. Everyone thinks so.",
            readAloud: "A message lands on you. It says: your drawings are so bad, everyone thinks so.",
            replies: [
              { text: "Yours are even worse!", isSafe: false, explanation: "That is wood on the fire. Now there are two mean messages, and it grows." },
              { text: "Delete it and forget it.", isSafe: false, explanation: "Deleting feels better for a second, but the proof goes too. Keep it, so a grown-up can help." },
              { text: "Don't reply. Keep it, and tell Dad.", isSafe: true, why: "No reply means no wood for the fire. Keeping it means Dad can see it and help.", explanation: "No reply means no wood for the fire. Keeping it means Dad can see it and help." },
            ],
          },
          {
            id: "w5x-chain",
            from: "Class chat",
            fromIcon: "💬",
            message: "Pass it on! A silly photo of Jay asleep on the bus, lol",
            readAloud: "A photo of Jay asleep on the bus arrives. It says: pass it on, lol.",
            replies: [
              { text: "Forward it to just one friend.", isSafe: false, explanation: "One forward is one more copy, and copies fly. Nobody can catch them back." },
              { text: "Don't forward it. Ask Jay if he's OK.", isSafe: true, why: "The chain stops with you, and Jay gets checked on. That is the kind move.", explanation: "The chain stops with you, and Jay gets checked on. That is the kind move." },
              { text: "Reply with one laughing face.", isSafe: false, explanation: "Even one laughing face joins in. It tells the others: more please." },
            ],
          },
          {
            id: "w5x-alone",
            from: "Ava",
            fromIcon: "👤",
            message: "Sky posts about my shoes every day. Should I just keep it to myself?",
            readAloud: "Ava messages you. She says: Sky posts about my shoes every day, should I just keep it to myself?",
            replies: [
              { text: "Post about Sky's shoes back.", isSafe: false, explanation: "Fighting back feeds the fire. Telling a grown-up you trust is how it stops." },
              { text: "Yes, it's only a joke.", isSafe: false, explanation: "Every day, and only Sky is laughing. That is not a joke, and Ava should not carry it alone." },
              { text: "No. Let's tell a grown-up together.", isSafe: true, why: "Mean words are too heavy to carry alone. Telling a grown-up you trust is how it stops.", explanation: "Mean words are too heavy to carry alone. Telling a grown-up you trust is how it stops." },
            ],
          },
        ],
        hints: {
          tier1: "Ask: who is hurting in this moment, and what do they need?",
          tier2: "Never fire back, never pass it on. Say something kind, keep the message, and tell a grown-up you trust.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "Now some tricky chat moments land, one at a time.",
            "Each one needs its own hero move.",
            "Listen to the moment, then tap what a hero would do.",
            "[warmly] Think about who is hurting, and what they need.",
          ],
        },
        coachLines: {
          speaker: "adam",
          lines: ["Read the moment, then tap the hero move."],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] Every moment got its own hero move!",
            "You told Ruby it was not her fault, and you starved the fire.",
            "[warmly] You stopped the chain, and you helped Ava tell a grown-up.",
          ],
        },
      },
    },
  ],

  reflectionIntro: {
    type: "info",
    title: "Power Check",
    content: "Five quick questions, one for each power. Every answer tells you why, so you learn either way.",
    bullets: ["The Laugh Test", "Never Your Fault", "Fire Starver", "Stop the Chain", "Never Alone"],
    bulletIcons: ["💬", "🛡️", "✋", "⭐", "👪"],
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
      power: "The Laugh Test",
      prompt: "A message says only joking, but only one person is laughing. Why is it not a joke?",
      choices: [
        { text: "It did not have a funny face on it", isCorrect: false, why: "A funny face changes nothing. Look at who is laughing and who is hurting." },
        { text: "Someone is hurting, not laughing", isCorrect: true, why: "A joke means everyone is laughing. When someone is hurting, the word joke is just a mask." },
        { text: "Jokes are only allowed in person", isCorrect: false, why: "Jokes happen online too. The test is the same: is someone hurting?" },
        { text: "Only grown-ups can tell real jokes", isCorrect: false, why: "Anyone can tell a joke. The test is whether everyone is laughing." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Never Your Fault",
      prompt: "Why is it never your fault when someone is mean to you?",
      choices: [
        { text: "You can always type something meaner", isCorrect: false, why: "Typing back meaner only feeds the fire. Think about whose choice the mean words were." },
        { text: "Mean messages never really count", isCorrect: false, why: "Mean messages can really hurt. That is why it matters whose choice they were." },
        { text: "Nobody ever reads mean messages", isCorrect: false, why: "Read or not, the mean words came from the typer's fingers. Whose choice was it?" },
        { text: "Being mean is the typer's own choice", isCorrect: true, why: "Mean words describe the person typing them, never you. Their choice, not yours." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Fire Starver",
      prompt: "Why is an angry reply to a mean message a bad idea?",
      choices: [
        { text: "It feeds the fire and makes it grow", isCorrect: true, why: "An angry reply is wood. Now there are two mean messages, and the fire gets bigger." },
        { text: "It takes far too long to type", isCorrect: false, why: "Fast or slow, an angry reply still feeds the fire." },
        { text: "The other kid might never even read it", isCorrect: false, why: "Read or not, an angry reply is still wood on the fire." },
        { text: "You might spell a word wrong", isCorrect: false, why: "Spelling is not the problem. Think about what an angry reply does to the fire." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Stop the Chain",
      prompt: "You did not write a mean message. Why does forwarding it still join in?",
      choices: [
        { text: "Only when you add a laughing face to it", isCorrect: false, why: "Forwarding joins in on its own, with or without a laughing face." },
        { text: "It doesn't, if you did not write it", isCorrect: false, why: "You do not have to write a word to join in. Think about what a forward makes." },
        { text: "Every forward makes a new copy", isCorrect: true, why: "Each copy flies further, and nobody can catch it back. The chain stops with you." },
        { text: "Your friend might forward it back", isCorrect: false, why: "Whatever happens next, your forward already spread it. Think about what a forward makes." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Never Alone",
      prompt: "Why do you keep a mean message, instead of deleting it?",
      choices: [
        { text: "To read it again later on", isCorrect: false, why: "Reading it again only hurts more. Keeping it is for someone who can help." },
        { text: "So a grown-up can see it and help", isCorrect: true, why: "A grown-up you trust can help with what they can see. Keep it, then tell." },
        { text: "To answer it when you feel calmer", isCorrect: false, why: "Even later, a reply feeds the fire. Keeping it is so a grown-up can see what happened." },
        { text: "Deleting messages breaks the rules", isCorrect: false, why: "It is not about rules. Think about who can help you with it." },
      ],
    },
  ],

  finish: {
    title: "Joke mask off!",
    line: "Every one of your five kind powers is stronger now.",
    narration: {
      speaker: "adam",
      lines: [
        "[excited] Cyber Hero, the joke mask is off!",
        "You spotted who was hurting, helped Ruby, and picked the hero moves.",
        "[warmly] All five of your powers are stronger now.",
        "Go on to Week 6, or head back to your map.",
      ],
    },
  },
};
