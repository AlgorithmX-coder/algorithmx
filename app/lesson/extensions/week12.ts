import type { HeroesExtension } from "./types";

/**
 * Week 12 Power-Up: The Raccoon's Trail Lamp.
 *
 * The optional extension for Week 12 (Digital Footprint: Tracks in the Snow),
 * about 10-15 minutes. Same snowfield world, cast and look as the week; only
 * existing art and engines; every word new. A step harder than the week: a
 * lovely photo can still carry a pointy caption, a golden post can hide one
 * pointy brick, and every moment asks which power fits.
 *
 * The story: the Raccoon has a new lamp. He shines it along trails to read
 * the prints people forgot: an old bio, a caption with a where and a when.
 *
 *   Opener      the Raccoon's trail lamp (threat scene)
 *   Spot it     requestInspector (Weeks 2 and 6's inspector): four prints on
 *               your own trail. Two golden (marble run video, bike lesson),
 *               two pointy (a bio with your school, a park photo whose
 *               caption says same time every Saturday)
 *   Build it    firewallBuilder (Week 4's wall): build the golden post for
 *               the final your team won. Four golden bricks, four pointy ones
 *   Use it      replyCards: four moments, each its own ranger move (copies
 *               roll, a search still prints, the mirror check, a grown-up
 *               for a print you cannot reach)
 *   Reflection  five "why" questions, one per power (QuickCheck, reason shown
 *               and spoken for every option, wrong = teach then try again)
 *   Finish      what you powered up; on to Week 13 or back to the map
 *
 * Week 12 itself uses trackBack, snowballChase, futureMirror, plaquePeek,
 * trailPlanner and cyberMaze. None of those is a Power-Up engine, so these
 * are the closest existing ones (inspect a print; build a post; pick the move).
 *
 * Fact table (every later line is written from this, standard rule 1):
 *   Spot it: Marble run video (golden): "Took all afternoon. Watch the jump
 *     at the end!", your hero name, no place, no time, nobody else. Your bio
 *     (pointy): "Hi! I'm 8. Snowfield School, Class 3B." Park photo (pointy,
 *     ONE pointy bit): you and Kit smiling at the park, caption "Same time
 *     every Saturday!". Bike lesson (golden): "Taught my little sister to
 *     ride her bike today!", words only, no place, no time.
 *   Build it: your team won the final on penalties and Ava made the big save.
 *     Golden: We won the final!; Ava's save was amazing; So proud of my team;
 *     Well played, the other team. Pointy: The other team
 *     cried, lol; The ref was rubbish anyway; Party at mine on Sunday!; Tag
 *     three people or else.
 *   Use it: Kit says "Just post it! You can always delete it later."; Zain
 *     says "It was only a search. Searches leave no tracks!"; your own draft
 *     post "That quiz was SO unfair. Worst teacher ever!"; Ben says "Look! I
 *     posted our class photo. The school sign is in it!"
 *
 * Every spoken string lives in this file: the recorder
 * (scripts/elevenlabs-generate-narration.mjs) reads it, so a line left to a
 * component default would play as silence. Never put a comment inside a
 * `lines: [...]` array: the recorder reads it aloud.
 */
export const WEEK_12_EXTENSION: HeroesExtension = {
  week: 12,
  title: "Week 12 Power-Up: The Raccoon's Trail Lamp",
  shortTitle: "Week 12 Power-Up",
  minutes: 12,
  powers: [
    { icon: "💡", label: "Track Seer", line: "Every tap, search and share presses a print." },
    { icon: "🌀", label: "Copy Counter", line: "Copies roll on. Delete only empties your pocket." },
    { icon: "👀", label: "Future Friend", line: "One mirror look: would older me be glad?" },
    { icon: "🥇", label: "Golden Stamper", line: "Proud and kind, with the friend named." },
    { icon: "🔍", label: "Trail Reader", line: "Walk your trail with a grown-up. Tidy the pointy prints." },
  ],

  // Spoken on the Week 12 finish screen, over the two big buttons.
  offer: {
    blurb: "A bonus round against the Raccoon's trail lamp.",
    narration: {
      speaker: "adam",
      lines: [
        "Cyber Hero, Week 12 is done!",
        "[warmly] Now you get to choose.",
        "You can go straight on to Week 13.",
        "Or you can power up what you learnt, in a bonus round with the Raccoon.",
        "Tap the one you want.",
      ],
    },
  },

  opener: {
    type: "threat",
    title: "The Raccoon's Trail Lamp",
    raccoonLine: "I'm BACK, with a brand new lamp! I shine it on the prints you forgot. An old bio, a chatty caption. Heh heh!",
    narration: {
      speaker: "adam",
      lines: [
        "Cyber Hero, the Raccoon is back on the snowfield!",
        "He has a new lamp, and he shines it along trails to read the prints people forgot.",
        "So we are going to power up all five of your ranger powers.",
        "First, you will shine your own lamp on your trail, and spot the pointy prints.",
        "Then you will build a golden post, brick by brick.",
        "And then you will pick the ranger move for some tricky moments.",
        "[warmly] This is a bonus, so nothing is lost if you get one wrong.",
        "Ready? Let's read your trail before he does.",
      ],
    },
  },

  challenges: [
    {
      label: "Spot it",
      screen: {
        type: "requestInspector",
        badgeLabel: "ON YOUR TRAIL",
        introTitle: "The Trail Lamp",
        introSubtitle: "Four prints from your own trail. Shine the lamp on every clue, then decide: golden, or pointy?",
        introIcon: "🔍",
        fairLabel: "Golden: leave it",
        nosyLabel: "Pointy: tidy it",
        threat: {
          raccoonLine: "A lovely photo, a happy caption, and ONE pointy bit hiding in it. My lamp always finds it. Heh heh!",
        },
        requests: [
          {
            id: "w12x-marble",
            appName: "Marble run video",
            appIcon: "📍",
            tagline: "Took all afternoon. Watch the jump at the end!",
            asksFor: ["A video", "Your hero name"],
            isNosy: false,
            zones: [
              { id: "shows", label: "What does it show?", note: "A marble run you built, and your hero name. No real name.", isRedFlag: false },
              { id: "where", label: "A where or a when?", note: "No place and no time anywhere in it.", isRedFlag: false },
              { id: "who", label: "Who else is in it?", note: "Nobody else. Just you and the marble run.", isRedFlag: false },
              { id: "glad", label: "Would older me be glad?", note: "Yes. It shows someone who sticks at a hard thing.", isRedFlag: false },
            ],
            verdictNote: "Nothing pointy at all, and it shows you sticking at something hard. Golden!",
            why: "It shows you sticking at a hard thing, with no where, no when and nobody else. Leave it.",
            nudge: "So think. Is anything in this print pointy at all?",
          },
          {
            id: "w12x-bio",
            appName: "Your bio",
            appIcon: "📍",
            tagline: "Hi! I'm 8. Snowfield School, Class 3B.",
            asksFor: ["Your age", "Your school", "Your class"],
            isNosy: true,
            zones: [
              { id: "shows", label: "What does it show?", note: "Your age, your school and your class.", isRedFlag: true },
              { id: "where", label: "A where or a when?", note: "Your school says where you are every weekday.", isRedFlag: true },
              { id: "who", label: "Who else is in it?", note: "Nobody else. Just you.", isRedFlag: false },
              { id: "glad", label: "Would older me be glad?", note: "Older me would want that school taken off.", isRedFlag: true },
            ],
            verdictNote: "A school in a bio tells a stranger where you are every weekday. Pointy! Tidy it with a grown-up.",
            why: "Your school name is a pointy print. Tidy it with a grown-up, and keep the fun bits.",
            nudge: "It is only a short bio. But what could a stranger learn from it?",
          },
          {
            id: "w12x-park",
            appName: "Park photo",
            appIcon: "📍",
            tagline: "Me and Kit at the park. Same time every Saturday!",
            asksFor: ["A photo of you", "A place", "A time"],
            isNosy: true,
            zones: [
              { id: "shows", label: "What does it show?", note: "You and your friend Kit, smiling at the park.", isRedFlag: false },
              { id: "where", label: "A where or a when?", note: "The park, and same time every Saturday. A where and a when.", isRedFlag: true },
              { id: "who", label: "Who else is in it?", note: "Kit, your friend, smiling next to you.", isRedFlag: false },
              { id: "glad", label: "Would older me be glad?", note: "Glad of the photo. Not glad the caption says where to find you.", isRedFlag: true },
            ],
            verdictNote: "A lovely photo, but same time every Saturday is a where and a when. Pointy! Change the caption with a grown-up.",
            why: "The photo is lovely. The caption gives a where and a when, so that bit gets tidied.",
            nudge: "The photo is lovely. Now read the caption to the very end.",
          },
          {
            id: "w12x-bike",
            appName: "Bike lesson",
            appIcon: "📍",
            tagline: "Taught my little sister to ride her bike today!",
            asksFor: ["A kind moment", "Your hero name"],
            isNosy: false,
            zones: [
              { id: "shows", label: "What does it show?", note: "A kind thing you did for your little sister.", isRedFlag: false },
              { id: "where", label: "A where or a when?", note: "No street, no place, and no time to find you.", isRedFlag: false },
              { id: "who", label: "Who else is in it?", note: "Your sister, but only in the words. No photo.", isRedFlag: false },
              { id: "glad", label: "Would older me be glad?", note: "Yes. Older you would be glad it is there.", isRedFlag: false },
            ],
            verdictNote: "Kind, proud and nothing pointy. That is a golden print.",
            why: "A kind moment, with no where and no when. That is golden, so leave it right there.",
            nudge: "It is a small, kind moment. Is there a where or a when in it?",
          },
        ],
        hints: {
          tier1: "Check every clue. Is there a school, a place, or a time in it?",
          tier2: "A school, or a where and a when, makes it pointy. Proud and kind with nothing pointy is golden.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "Here are four prints from your own trail.",
            "Tap all four magnifying glasses on each one, to shine a light on every clue.",
            "Then decide. Is it golden, so you leave it, or pointy, so you tidy it?",
            "[warmly] Read to the very end. One pointy bit can hide in a lovely post.",
          ],
        },
        coachLines: {
          speaker: "adam",
          lines: ["Tap every magnifying glass, then make your call."],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] Your whole trail is lit up!",
            "You found the school in the bio, and the where and when in the caption.",
            "[warmly] And you left the golden prints right where they are.",
          ],
        },
      },
    },
    {
      label: "Build it",
      screen: {
        type: "firewallBuilder",
        introTitle: "The Golden Post",
        introSubtitle: "Your team won the final, and Ava made the big save! Build the post. Golden bricks go in, pointy ones go in the bin.",
        introIcon: "🥇",
        threat: {
          raccoonLine: "A big win! Heroes post it so fast, they slip something pointy in. Heh heh!",
        },
        wallLabel: "MY GOLDEN POST",
        binLabel: "LEAVE IT OUT",
        layToast: "STAMPED GOLD!",
        binToast: "LEFT OUT!",
        completeTitle: "Your golden post is built!",
        completeLine: "Proud and kind, with Ava named. Nothing pointy in it.",
        bricks: [
          { id: "w12x-won", text: "We won the final!", good: true, readAloud: "We won the final!", why: "Proud of winning the final. That still reads well years from now.", whyWrong: "A proud win in the final belongs in the post. Lay it in." },
          { id: "w12x-cried", text: "The other team cried, lol", good: false, readAloud: "The other team cried, lol.", why: "Laughing at the other team is aimed at somebody. Into the bin!", whyWrong: "That line laughs at somebody, and they will read it. It goes in the bin." },
          { id: "w12x-save", text: "Ava's save was amazing", good: true, readAloud: "Ava's save was amazing.", why: "Naming the friend who helped makes it golden. Ava will love reading it.", whyWrong: "Naming Ava for her save is the golden move. Lay it in the post." },
          { id: "w12x-ref", text: "The ref was rubbish anyway", good: false, readAloud: "The ref was rubbish anyway.", why: "A grumpy line about the ref. Older you would not be glad of it. Bin it!", whyWrong: "That grumpy line would still be there when older you walks past. It goes in the bin." },
          { id: "w12x-proud", text: "So proud of my team", good: true, readAloud: "So proud of my team.", why: "Proud of the whole team. That is a print worth keeping.", whyWrong: "Being proud of your team is golden. It belongs in the post." },
          { id: "w12x-party", text: "Party at mine on Sunday!", good: false, readAloud: "Party at mine on Sunday!", why: "A party at home on Sunday is a where and a when. That is pointy, so bin it.", whyWrong: "That tells everyone where you will be, and when. That brick goes in the bin." },
          { id: "w12x-well", text: "Well played, the other team", good: true, readAloud: "Well played, the other team.", why: "Kind to the team who lost. Proud and kind is the golden version.", whyWrong: "Being kind to the other team is golden. Lay it in the post." },
          { id: "w12x-tag", text: "Tag three people or else", good: false, readAloud: "Tag three people, or else!", why: "A dare that bosses people about. It stays on your trail long after. Bin it!", whyWrong: "A dare like that keeps daring people long after the day. It goes in the bin." },
        ],
        hints: {
          tier1: "Ask: is this brick proud and kind? Then it goes in. Is it aimed at someone, grumpy, or a where and a when? Bin it.",
          tier2: "In: the win, Ava's save, proud of the team, well played. Bin: laughing, the ref, the party, the dare.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "Your team won the final, and Ava made the big save!",
            "Time to build the post, one brick at a time.",
            "If the brick is golden, tap a column to lay it in. If it is pointy, tap the bin.",
            "[warmly] Proud and kind goes in. Anything aimed at someone stays out.",
          ],
        },
        coachLines: {
          speaker: "adam",
          lines: ["Listen to the brick. Golden? Tap a column. Pointy? Tap the bin."],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] Your golden post is ready!",
            "The win, Ava's save, and kind words for everyone, with nothing pointy in it.",
            "[warmly] That post will still read beautifully a year from now.",
          ],
        },
      },
    },
    {
      label: "Use it",
      screen: {
        type: "replyCards",
        threat: {
          raccoonLine: "Delete it later! It was only a search! My lamp loves a careless ranger. Heh heh!",
        },
        introTitle: "The Ranger Moves",
        introSubtitle: "Four tricky trail moments. Each one needs its own ranger move. Tap what a hero would do.",
        introIcon: "🔍",
        pickLabel: "What is the ranger move?",
        roundNoun: "Moment",
        correctToast: "RANGER MOVE!",
        wrongTitle: "Hmm, that is not the ranger move",
        completeTitle: "Every moment answered!",
        completeLine: "Copies counted, prints seen, the mirror checked, and a grown-up asked.",
        scoreNoun: "ranger moves",
        rounds: [
          {
            id: "w12x-later",
            from: "Kit",
            fromIcon: "👤",
            message: "Just post it! You can always delete it later.",
            readAloud: "Your friend Kit says: just post it, you can always delete it later.",
            replies: [
              { text: "Delete fixes it, so post it now.", isSafe: false, explanation: "Delete only empties your own pocket. The copies already rolling keep rolling." },
              { text: "Copies roll. I'll think first.", isSafe: true, why: "Delete only empties your own pocket. The moment you are in charge is before the first share.", explanation: "Delete only empties your own pocket. The moment you are in charge is before the first share." },
              { text: "Post it, then delete it quickly.", isSafe: false, explanation: "Even quickly, the copies are already made: yours, theirs, and the app's own." },
            ],
          },
          {
            id: "w12x-search",
            from: "Zain",
            fromIcon: "👤",
            message: "It was only a search. Searches leave no tracks!",
            readAloud: "Your friend Zain says: it was only a search, searches leave no tracks!",
            replies: [
              { text: "True, only posts ever leave tracks.", isSafe: false, explanation: "A search is a print too, even when you never post a word." },
              { text: "Searches all melt away by bedtime.", isSafe: false, explanation: "Nothing melts in this snow. The search was kept the moment it was typed." },
              { text: "A search still leaves a print.", isSafe: true, why: "A search goes into a box that keeps it, even with nothing posted. Every tap presses a print.", explanation: "A search goes into a box that keeps it, even with nothing posted. Every tap presses a print." },
            ],
          },
          {
            id: "w12x-quiz",
            from: "Your new post",
            fromIcon: "📍",
            message: "That quiz was SO unfair. Worst teacher ever!",
            readAloud: "You are about to post this: that quiz was so unfair, worst teacher ever!",
            replies: [
              { text: "Mirror check: is older me glad?", isSafe: true, why: "The cross feeling fades by breakfast, and the print does not. One mirror look comes first.", explanation: "The cross feeling fades by breakfast, and the print does not. One mirror look comes first." },
              { text: "Post it now, delete it tomorrow.", isSafe: false, explanation: "By tomorrow the copies are rolling, and delete only reaches yours. Mirror check first." },
              { text: "Post it, but only to my friends.", isSafe: false, explanation: "Friends can share it on, and every share makes more copies. Mirror check first." },
            ],
          },
          {
            id: "w12x-sign",
            from: "Ben",
            fromIcon: "👤",
            message: "Look! I posted our class photo. The school sign is in it!",
            readAloud: "Your friend Ben says: look, I posted our class photo, and the school sign is in it!",
            replies: [
              { text: "Argue about it in the comments.", isSafe: false, explanation: "Arguing in the comments only sends more people to look at it. Ask a grown-up instead." },
              { text: "Let's ask a grown-up to help.", isSafe: true, why: "That print is on Ben's page, not yours. A trusted grown-up can help get it tidied.", explanation: "That print is on Ben's page, not yours. A trusted grown-up can help get it tidied." },
              { text: "Nothing I can do. Leave it there.", isSafe: false, explanation: "It is not on your page, but you can still hand it to a trusted grown-up." },
            ],
          },
        ],
        hints: {
          tier1: "Ask: is this about copies, a search, a cross post, or a print I cannot reach?",
          tier2: "Copies roll, so think first. A search still prints. Mirror check before posting. A print on someone else's page goes to a grown-up.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "Now some tricky trail moments land, one at a time.",
            "Each one needs its own ranger move.",
            "Listen to the moment, then tap what a hero would do.",
            "[warmly] Think about which power fits each one.",
          ],
        },
        coachLines: {
          speaker: "adam",
          lines: ["Read the moment, then tap the ranger move."],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] Every moment got its own ranger move!",
            "You counted the copies, and you saw the search print.",
            "[warmly] You checked the mirror, and you asked a grown-up about Ben's photo.",
          ],
        },
      },
    },
  ],

  reflectionIntro: {
    type: "info",
    title: "Power Check",
    content: "Five quick questions, one for each power. Every answer tells you why, so you learn either way.",
    bullets: ["Track Seer", "Copy Counter", "Future Friend", "Golden Stamper", "Trail Reader"],
    bulletIcons: ["💡", "🌀", "👀", "🥇", "🔍"],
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
      power: "Track Seer",
      prompt: "You searched for something and posted nothing. Why is there still a print?",
      choices: [
        { text: "Searches get posted for you", isCorrect: false, why: "Nobody posts it for you. Think about where a search goes when you type it." },
        { text: "The search box keeps it", isCorrect: true, why: "A search goes into a box that keeps it. Every tap presses a print, posted or not." },
        { text: "Your screen takes a picture", isCorrect: false, why: "Your screen takes no picture. Think about where a search goes when you type it." },
        { text: "Only if you search it twice", isCorrect: false, why: "Once is enough to press a print. Think about where a search goes when you type it." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Copy Counter",
      prompt: "Why can't delete gather back every copy of a post?",
      choices: [
        { text: "Delete takes a whole week to work", isCorrect: false, why: "Delete works straight away. Think about which copy it can reach." },
        { text: "Delete only works on photos", isCorrect: false, why: "Delete works on posts too. Think about which copy it can reach." },
        { text: "Copies are too small to find", isCorrect: false, why: "Size is not the problem. Think about where the other copies are." },
        { text: "It only empties your pocket", isCorrect: true, why: "Your friend's copy and the app's copy keep rolling. That is why you think before the first share." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Future Friend",
      prompt: "Why do you take one mirror look before you post?",
      choices: [
        { text: "Older you will walk past it", isCorrect: true, why: "Nothing melts, so older you meets today's print one day. Would older you be glad?" },
        { text: "To check your hair looks nice", isCorrect: false, why: "It is not that kind of mirror. Think about who walks this snow one day." },
        { text: "Mirrors stop copies rolling", isCorrect: false, why: "Nothing stops copies once they roll. Think about who walks this snow one day." },
        { text: "So the post gets more likes", isCorrect: false, why: "Likes are not the test. Think about who walks this snow one day." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Golden Stamper",
      prompt: "Why is naming the friend who helped a golden move?",
      choices: [
        { text: "It makes the post much longer", isCorrect: false, why: "Long or short, think about how the post reads a year from now." },
        { text: "More people will share it", isCorrect: false, why: "Shares are not the point. Think about how the post reads a year from now." },
        { text: "It reads kindly years later", isCorrect: true, why: "Proud and kind, with the friend named, still reads beautifully a year from now." },
        { text: "So they owe you one back", isCorrect: false, why: "Nobody owes anybody. Think about how the post reads a year from now." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Trail Reader",
      prompt: "Why do you walk your trail with a trusted grown-up?",
      choices: [
        { text: "They delete every single post", isCorrect: false, why: "A trail check keeps the golden prints. Think about the prints you cannot reach." },
        { text: "Some prints you cannot reach", isCorrect: true, why: "Some pointy prints are on somebody else's page. A grown-up can help with those, calmly." },
        { text: "Grown-ups like reading old posts", isCorrect: false, why: "It is not for fun. Think about the prints you cannot reach on your own." },
        { text: "Trail checks are only for grown-ups", isCorrect: false, why: "Your trail is yours to check too. Think about the prints you cannot reach." },
      ],
    },
  ],

  finish: {
    title: "Lamp switched off!",
    line: "Every one of your five ranger powers is stronger now.",
    narration: {
      speaker: "adam",
      lines: [
        "[excited] Cyber Hero, the Raccoon's lamp is switched off!",
        "You lit up your trail, built a golden post, and picked the ranger moves.",
        "[warmly] All five of your powers are stronger now.",
        "Go on to Week 13, or head back to your map.",
      ],
    },
  },
};
