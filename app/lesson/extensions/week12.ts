import type { HeroesExtension } from "./types";

/**
 * Week 12 Power-Up: The Raccoon's Trail Lamp.
 *
 * The optional extension for Week 12 (Digital Footprint: Tracks in the Snow),
 * about 10-15 minutes. Same snowfield world, cast and look as the week; only
 * existing art and engines; every word new. A step harder than the week: a
 * lovely photo can still carry a pointy caption, a golden post can hide one
 * pointy line, and every moment asks which power fits.
 *
 * The story: the Raccoon has a new lamp. He shines it along trails to read
 * the prints people forgot: an old bio, a caption with a where and a when.
 *
 *   Opener      the Raccoon's trail lamp (threat scene)
 *   Spot it     clueStamper, photo skin (Week 8's Photo Detective): four
 *               prints on your own trail, four rows each (what it shows, a
 *               where, a when, who else). Two golden (marble run video, bike
 *               lesson), two pointy (a bio naming your school, a park photo
 *               whose caption says every Saturday, same time)
 *   Build it    passcodeForge, stones skin (Week 5's stepping stones): build
 *               the golden post for the final your team won, three stones
 *               (how it starts, who you name, how it ends), one golden line
 *               and two pointy ones on each
 *   Use it      replyCards: four moments, each its own ranger move (copies
 *               roll, a search still prints, the mirror check, a grown-up
 *               for a print you cannot reach)
 *   Reflection  five "why" questions, one per power (QuickCheck, reason shown
 *               and spoken for every option, wrong = teach then try again)
 *   Finish      what you powered up; on to Week 13 or back to the map
 *
 * Week 12 itself uses trackBack, snowballChase, futureMirror, plaquePeek,
 * trailPlanner and cyberMaze. None of those is a Power-Up engine, so these
 * are the closest existing ones (stamp a print; build a post; pick the move).
 * The inspector and the wall were tried first and dropped: both show fixed
 * words of their own (forms, fair asks, safe and bad habits) that do not fit
 * a trail of prints. These two engines take every visible word from here.
 *
 * Fact table (every later line is written from this, standard rule 1):
 *   Spot it: Marble run video (golden): "Took all afternoon. Watch the jump
 *     at the end!", no place, no time, nobody else. Your bio (pointy, the
 *     where): "Hi! I love drawing. I go to Snowfield School." Park photo
 *     (pointy, ONE pointy bit, the when): you and Kit smiling at a park with
 *     no name, caption "Every Saturday, same time!". Bike lesson (golden): "I
 *     taught my little sister to ride her bike!", words only, no place, no
 *     time.
 *   Build it: your team won the final and Ava made the big save. Starts:
 *     We won the final! (golden); The other team cried, lol; Party at mine
 *     on Sunday!. Names: Ava's save was amazing (golden); The ref was
 *     rubbish anyway; Tag three people or else. Ends: Well played, the other
 *     team (golden); We are the best, they are rubbish; Training every
 *     Friday at the park.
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
        "Then you will build a golden post, one line at a time.",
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
        type: "clueStamper",
        skin: "photo",
        rowLabels: {
          when: "What does it show?",
          who: "Is there a where?",
          how: "Is there a when?",
          what: "Who else is in it?",
        },
        boardPrompt: "Read all four · tap a pointy row to stamp it · tap again to lift it · then finish the check",
        caughtLabel: { one: "pointy print found", many: "pointy prints found" },
        threat: {
          raccoonLine: "A lovely photo, a happy caption, and ONE pointy bit hiding in it. My lamp always finds it. Heh heh!",
        },
        introTitle: "The Trail Lamp",
        introSubtitle: "Four prints from your own trail. Stamp every pointy row, then finish the check.",
        introIcon: "🔍",
        stampLabel: "POINTY!",
        closeLabel: "FINISH CHECK",
        realSeal: "GOLDEN",
        fakeSeal: "TIDY IT",
        realToast: "GOLDEN: LEAVE IT!",
        fakeToast: "POINTY: TIDY IT!",
        wrongTitle: "Check your stamps again!",
        completeTitle: "Your whole trail is lit up!",
        completeLine: "Golden prints left, pointy prints found.",
        cases: [
          {
            id: "w12x-marble",
            handle: "Marble run video",
            avatar: "🎲",
            pitch: "Took all afternoon. Watch the jump at the end!",
            readAloud: "Marble run video: took all afternoon, watch the jump at the end! What does it show? A marble run you built. Is there a where? No place in it. Is there a when? No time in it. Who else is in it? Nobody else, just you.",
            clues: [
              { id: "when", evidence: "A marble run you built", isRedFlag: false, teach: "The marble run shows you sticking at a hard thing. That row checks out, so lift the stamp." },
              { id: "who", evidence: "No place in it", isRedFlag: false, teach: "There is no place anywhere in this print. That row checks out, so lift the stamp." },
              { id: "how", evidence: "No time in it", isRedFlag: false, teach: "There is no day or time anywhere in this print. That row checks out, so lift the stamp." },
              { id: "what", evidence: "Nobody else, just you", isRedFlag: false, teach: "Only you and your marble run are in it. That row checks out, so lift the stamp." },
            ],
            rightWhy: "Hard work, with no where, no when and nobody else. Every row checks out, so you leave this golden print right there.",
          },
          {
            id: "w12x-bio",
            handle: "Your bio",
            avatar: "🎨",
            pitch: "Hi! I love drawing. I go to Snowfield School.",
            readAloud: "Your bio: hi, I love drawing, I go to Snowfield School. What does it show? You love drawing. Is there a where? Snowfield School. Is there a when? No time written. Who else is in it? Nobody else, just you.",
            clues: [
              { id: "when", evidence: "You love drawing", isRedFlag: false, teach: "Loving drawing is a fun bit to keep. That row checks out, so lift the stamp." },
              { id: "who", evidence: "Snowfield School", isRedFlag: true, teach: "Look at the where. A school name tells a stranger where you are every weekday. That is pointy." },
              { id: "how", evidence: "No time written", isRedFlag: false, teach: "No day or time is written in this bio. That row checks out, so lift the stamp." },
              { id: "what", evidence: "Nobody else, just you", isRedFlag: false, teach: "Nobody else is in your bio, just you. That row checks out, so lift the stamp." },
            ],
            rightWhy: "Loving drawing is golden, but the school name says where you are every weekday. Tidy that bit with a grown-up.",
          },
          {
            id: "w12x-park",
            handle: "Park photo",
            avatar: "📸",
            pitch: "At the park with Kit. Every Saturday, same time!",
            readAloud: "Park photo: at the park with Kit, every Saturday, same time! What does it show? You and Kit, smiling. Is there a where? A park, no name. Is there a when? Every Saturday, same time. Who else is in it? Kit, your friend.",
            clues: [
              { id: "when", evidence: "You and Kit, smiling", isRedFlag: false, teach: "Two friends smiling is a lovely photo. That row checks out, so lift the stamp." },
              { id: "who", evidence: "A park, no name", isRedFlag: false, teach: "Any park, with no name, does not say which one. That row checks out, so lift the stamp." },
              { id: "how", evidence: "Every Saturday, same time", isRedFlag: true, teach: "Look at the when. The same time each week tells everyone when to find you. That is pointy." },
              { id: "what", evidence: "Kit, your friend", isRedFlag: false, teach: "Kit is your friend, smiling next to you. That row checks out, so lift the stamp." },
            ],
            rightWhy: "A lovely photo, but the same time each week tells people when to find you. Change that caption with a grown-up.",
          },
          {
            id: "w12x-bike",
            handle: "Bike lesson",
            avatar: "⭐",
            pitch: "I taught my little sister to ride her bike!",
            readAloud: "Bike lesson: I taught my little sister to ride her bike! What does it show? A kind thing you did. Is there a where? No street, no place. Is there a when? No day or time. Who else is in it? Your sister, in words.",
            clues: [
              { id: "when", evidence: "A kind thing you did", isRedFlag: false, teach: "Helping your sister is a print worth keeping. That row checks out, so lift the stamp." },
              { id: "who", evidence: "No street, no place", isRedFlag: false, teach: "There is no street and no place in it. That row checks out, so lift the stamp." },
              { id: "how", evidence: "No day or time", isRedFlag: false, teach: "There is no day or time in it at all. That row checks out, so lift the stamp." },
              { id: "what", evidence: "Your sister, in words", isRedFlag: false, teach: "Your sister is only in the words, with no photo of her. That row checks out, so lift the stamp." },
            ],
            rightWhy: "Kind and proud, with no where and no when. Every row checks out, so that is a golden print.",
          },
        ],
        hints: {
          tier1: "Look for a school, a place with a name, or a time someone could find you.",
          tier2: "The bio names a school. The park caption gives a when. The other two are golden.",
          tier3: "Let me help. I fixed that one row for you. Now finish the check.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "Here are four prints from your own trail.",
            "Each print has four rows to read. A where and a when are the pointy ones.",
            "Tap a pointy row to stamp it. Then tap finish check.",
            "[warmly] Read to the very end. One pointy bit can hide in a lovely post.",
          ],
        },
        coachLines: {
          speaker: "adam",
          lines: ["Read all four rows, stamp the pointy ones, then finish the check."],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] Your whole trail is lit up!",
            "You found the school in the bio, and the Saturday in the caption.",
            "[warmly] And you left the golden prints right where they are.",
          ],
        },
      },
    },
    {
      label: "Build it",
      screen: {
        type: "passcodeForge",
        skin: "stones",
        promptIcon: "🥇",
        builtLabel: "Your post",
        threat: {
          raccoonLine: "A big win! Heroes post it so fast, they slip something pointy in. Heh heh!",
        },
        introTitle: "The Golden Post",
        introSubtitle: "Your team won the final, and Ava made the big save! Three stones build the post, one line at a time.",
        introIcon: "🥇",
        meterLabel: "GOLDEN POST",
        meterCountLabel: "LINES",
        meterDoneLabel: "GOLDEN!",
        strikeToast: "GOLDEN LINE!",
        wrongTitle: "That stone is pointy!",
        completeTitle: "Your golden post is ready!",
        completeLine: "A proud start, a friend named, and a kind ending.",
        rounds: [
          {
            id: "w12x-start",
            prompt: "How it starts",
            readAloud: "The first stone. How does your post about the final start?",
            options: [
              { digits: "The other team cried, lol", tell: "Laugh at them", isStrong: false, explanation: "Laughing at the other team is aimed at somebody, and they will read it. Pick a proud start." },
              { digits: "We won the final!", tell: "Share the win", isStrong: true, explanation: "", why: "Proud of winning the final. That still reads well years from now." },
              { digits: "Party at mine on Sunday!", tell: "Invite everyone", isStrong: false, explanation: "That tells everyone where you will be, and when. That is a pointy print." },
            ],
          },
          {
            id: "w12x-name",
            prompt: "Who you name",
            readAloud: "The next stone. Who will you name in your post, and how?",
            options: [
              { digits: "Ava's save was amazing", tell: "Name the helper", isStrong: true, explanation: "", why: "Name the friend who helped, and the post turns golden. Ava will love reading it." },
              { digits: "The ref was rubbish anyway", tell: "Blame the ref", isStrong: false, explanation: "That line is grumpy about the ref. Name someone kindly, so older you is glad of the post." },
              { digits: "Tag three people or else", tell: "Dare your friends", isStrong: false, explanation: "A dare bosses your friends about, and it stays on your trail. Name a friend kindly instead." },
            ],
          },
          {
            id: "w12x-end",
            prompt: "How it ends",
            readAloud: "The last stone. How does your post end?",
            options: [
              { digits: "We are the best, they are rubbish", tell: "Boast about it", isStrong: false, explanation: "That end calls the other team rubbish. Older you would not be glad of your post." },
              { digits: "Training every Friday at the park", tell: "Tell the plan", isStrong: false, explanation: "That end says every Friday at the park. A where and a when make the post pointy." },
              { digits: "Well played, the other team", tell: "Be kind to them", isStrong: true, explanation: "", why: "A kind end for the team who lost. Proud and kind is how a golden post ends." },
            ],
          },
        ],
        hints: {
          tier1: "Pick the line that is proud and kind, with no where and no when in it.",
          tier2: "We won the final, then Ava's save was amazing, then well played, the other team.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "Your team won the final, and Ava made the big save!",
            "Now three stones build the post, one line at a time.",
            "At each stone, read all three, then tap the golden line.",
            "[warmly] A pointy stone tells you why, and you try again.",
          ],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] Your golden post is ready!",
            "A proud start, Ava named for her save, and kind words for the other team.",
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
