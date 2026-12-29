import type { HeroesExtension } from "./types";

/**
 * Week 13 Power-Up: The Battery Thief's Weekend.
 *
 * The optional extension for Week 13 (Screen Time: Balance Your Power),
 * about 10-15 minutes. Same power station world, cast and look as the week;
 * only existing art and the week's own engines; every word new. A step harder
 * than the week: screens that look asleep (a shut lid, a timer, a phone
 * alarm), plan choices that sound like a plan but are not one, and stop
 * buttons that are nearly right.
 *
 * The story: the Battery Thief has a whole weekend planned. Late nights, no
 * plans and crash landings, so every hero ends up drained.
 *
 *   Opener      the Battery Thief's weekend (threat scene)
 *   Spot it     nightFall (Week 13's Night Fall): a holiday room, find every
 *               screen hiding in it, leave what belongs
 *   Build it    setTheDial (Week 13's Plan Desk): three weekend plans, set
 *               all three dials, then agree
 *   Use it      powerPanel, powerdown skin (Week 13's Shutdown Panel): three
 *               tricky stops, save, say bye, plug in, past nearly-right buttons
 *   Reflection  five "why" questions, one per power (QuickCheck, reason shown
 *               and spoken for every option, wrong = teach then try again)
 *   Finish      what you powered up; on to Week 14 or back to the map
 *
 * Fact table (every later line is written from this, standard rule 1):
 *   People: family words only (Dad, Mum, your cousin, their grown-up).
 *   Holiday room (7 things): OUT console pushed under the bed; phone on the
 *     windowsill with the morning alarm set; laptop, lid shut, still on;
 *     telly set to switch itself off in an hour. STAYS alarm clock with
 *     hands; colouring book and pencils; soft warm night light by the door.
 *   Plan desk (3 rounds, good choice first):
 *     Rainy Saturday, nothing else planned: One hour | Build a blanket den |
 *       Told Dad the plan. Bad: While it rains, A good long while; Videos on
 *       the tablet, Something, probably; Kept it in my head, Told my friend
 *       online.
 *     Sunday, new level unlocked, party at three, now one o'clock: Until two
 *       o'clock | Get ready for the party | Told Mum before I started. Bad:
 *       Until the level is done, Right up to three; Play in the car there,
 *       Not sure yet; I'll tell her if she asks, Nobody, it's my game.
 *     Cousin's house, their grown-up says lights out at half past eight, now
 *       seven: Until half past seven | Pyjamas and a story | Told their
 *       grown-up. Bad: Until lights out, Until we fall asleep; Films in the
 *       dark, See what we fancy; Just me and my cousin, My dad, at home.
 *   Shutdown panel (3 rounds; steps Save, Say bye in chat, Plug in):
 *     Best score, friends watching in chat: decoys Just one more try, Pause
 *       and walk off, Turn the sound off.
 *     Tea ready, friend halfway through a story in chat: decoys Say be right
 *       back, Shut the lid, Plug in by your bed.
 *     Bedtime, building a castle with a friend online: decoys Leave it on to
 *       finish, Dim the screen, Under your pillow.
 *
 * Every spoken string lives in this file: the recorder
 * (scripts/elevenlabs-generate-narration.mjs) reads it, so a line left to a
 * component default would play as silence. Never put a comment inside a
 * `lines: [...]` array: the recorder reads it aloud.
 */
export const WEEK_13_EXTENSION: HeroesExtension = {
  week: 13,
  title: "Week 13 Power-Up: The Battery Thief's Weekend",
  shortTitle: "Week 13 Power-Up",
  minutes: 12,
  powers: [
    { icon: "📏", label: "Level, not empty", line: "Screens stay in, at a size that fits." },
    { icon: "⏱️", label: "The jug never grows", line: "Every hour comes out of somewhere." },
    { icon: "⏸️", label: "Plan it first", line: "How long, what after, who knows." },
    { icon: "⚡", label: "Land it smoothly", line: "Save, say bye, plug in." },
    { icon: "🌠", label: "The night is yours", line: "Screens sleep on charge, outside your room." },
  ],

  // Spoken on the Week 13 finish screen, over the two big buttons.
  offer: {
    blurb: "A bonus weekend against the Battery Thief.",
    narration: {
      speaker: "adam",
      lines: [
        "Cyber Hero, Week 13 is done!",
        "[warmly] Now you get to choose.",
        "You can go straight on to Week 14.",
        "Or you can power up what you learnt, in a bonus round with the Raccoon.",
        "Tap the one you want.",
      ],
    },
  },

  opener: {
    type: "threat",
    title: "The Battery Thief's Weekend",
    raccoonLine: "A whole weekend, and not one plan in sight! Late nights, no stopping, and every battery is mine, heh heh!",
    narration: {
      speaker: "adam",
      lines: [
        "Cyber Hero, the Battery Thief is back, and he has planned a whole weekend!",
        "Late nights, no plans, and a crash at the end of every game.",
        "So we are going to power up all five of your Battery Keeper powers.",
        "First, you will spot every screen hiding in a holiday room.",
        "Then you will set three weekend plans, before anyone presses play.",
        "And then you will land three tricky stops.",
        "[warmly] This is a bonus, so nothing is lost if you get one wrong.",
        "Ready? Let's keep your battery full.",
      ],
    },
  },

  challenges: [
    {
      label: "Spot it",
      screen: {
        type: "nightFall",
        introTitle: "The Holiday Room",
        introSubtitle: "You are away for the weekend. Find every screen hiding in the room and send it out for the night. Some things stay.",
        introIcon: "🌠",
        threat: {
          raccoonLine: "Shut lids, timers, alarms on the phone. My sneakiest screens look like they are asleep already, heh heh!",
        },
        roomLabel: "HOLIDAY ROOM",
        outLabel: "OUT FOR THE NIGHT",
        stayLabel: "STAYS",
        askPrompt: "Tap what goes out for the night",
        completeTitle: "Full dark in the holiday room!",
        completeLine: "Every sneaky screen is out, and the room kept what it needed.",
        things: [
          {
            id: "w13x-console",
            label: "Console under bed",
            icon: "🎮",
            readAloud: "The handheld console, pushed right under the bed.",
            moveOut: true,
            why: "Under the bed is still in the room, and still one reach away. It goes out on charge.",
            explanation: "",
          },
          {
            id: "w13x-clock",
            label: "Clock with hands",
            icon: "⏱️",
            readAloud: "An alarm clock with hands, set for the morning.",
            moveOut: false,
            why: "",
            explanation: "A clock with hands makes no glow, and it does the alarm job. It stays.",
          },
          {
            id: "w13x-alarm",
            label: "Phone alarm",
            icon: "📱",
            readAloud: "Your phone on the windowsill, with the morning alarm set.",
            moveOut: true,
            why: "An alarm on the phone keeps the phone in your room all night. A clock can do that job.",
            explanation: "",
          },
          {
            id: "w13x-colouring",
            label: "Colouring book",
            icon: "🎨",
            readAloud: "A colouring book and a pot of pencils.",
            moveOut: false,
            why: "",
            explanation: "Colouring winds you down, and it makes no light at all. It stays.",
          },
          {
            id: "w13x-laptop",
            label: "Laptop, lid shut",
            icon: "⌨️",
            readAloud: "The laptop on the desk. The lid is shut, but it is still switched on.",
            moveOut: true,
            why: "Shut is not off. It can still buzz and glow, so it goes out on charge too.",
            explanation: "",
          },
          {
            id: "w13x-nightlight",
            label: "Soft night light",
            icon: "💡",
            readAloud: "A little night light, glowing soft and warm by the door.",
            moveOut: false,
            why: "",
            explanation: "A soft warm light helps you settle. It is bright screens your brain reads as daytime.",
          },
          {
            id: "w13x-telly",
            label: "Telly on a timer",
            icon: "🌀",
            readAloud: "The telly, set to switch itself off in an hour.",
            moveOut: true,
            why: "A timer still gives the screen your last hour, and that hour belongs to your body.",
            explanation: "",
          },
        ],
        hints: {
          tier1: "Ask one question about each thing: is there a screen in it, even a sleeping one?",
          tier2: "Shut, on a timer, or set as an alarm is still a screen. Clocks with hands, books and soft lights stay.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "Your first challenge. The Holiday Room!",
            "You are away for the weekend, and the Battery Thief has hidden screens all over the room.",
            "Tap anything with a screen in it, and it goes out for the night.",
            "[warmly] Some things belong in there, so leave those be. Off you go.",
          ],
        },
        coachLines: {
          speaker: "adam",
          lines: ["Tap what goes out for the night. Some things stay."],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] Cyber Hero, look at that sky. Full dark in the holiday room.",
            "A shut lid, a timer and a phone alarm. You spotted every sneaky screen.",
            "[warmly] And the clock, the colouring and the soft light stayed right where they belong.",
          ],
        },
      },
    },
    {
      label: "Build it",
      screen: {
        type: "setTheDial",
        introTitle: "The Weekend Plan Desk",
        introSubtitle: "Three weekend plans. Set all three dials before you press play, then press AGREE.",
        introIcon: "⏸️",
        threat: {
          raccoonLine: "No plans this weekend! Just press play and see how it goes. I will tell you when to stop. Never, heh heh!",
        },
        deskLabel: "THE PLAN DESK",
        howLongLabel: "HOW LONG",
        whatAfterLabel: "WHAT AFTER",
        whoKnowsLabel: "WHO KNOWS",
        agreeLabel: "AGREE",
        completeTitle: "Three weekend plans agreed!",
        completeLine: "How long, what after, who knows. Every one decided first.",
        rounds: [
          {
            id: "w13x-rainy",
            situation: "A rainy Saturday, with nothing else planned all day.",
            readAloud: "A rainy Saturday, with nothing else planned all day. Set your plan before you press play.",
            dials: {
              howLong: [
                { id: "hour", label: "One hour", icon: "⏱️", isGood: true },
                { id: "rain", label: "While it rains", icon: "🌀", isGood: false },
                { id: "while", label: "A good long while", icon: "🔀", isGood: false },
              ],
              whatAfter: [
                { id: "den", label: "Build a blanket den", icon: "🏠", isGood: true },
                { id: "videos", label: "Videos on the tablet", icon: "📱", isGood: false },
                { id: "something", label: "Something, probably", icon: "❓", isGood: false },
              ],
              whoKnows: [
                { id: "dad", label: "Told Dad the plan", icon: "👪", isGood: true },
                { id: "head", label: "Kept it in my head", icon: "🤫", isGood: false },
                { id: "online", label: "Told my friend online", icon: "💬", isGood: false },
              ],
            },
            why: "One hour, then a den, and Dad knows. A rainy day still gets a plan, so the rain does not decide.",
            explanation: "Look again at any marked dial. Rain is not a stop time. After the game comes something with no screen, and a grown-up hears the plan.",
          },
          {
            id: "w13x-party",
            situation: "Sunday. A new level just unlocked, and the party starts at three.",
            readAloud: "Sunday. A new level just unlocked, and the party starts at three. It is one o'clock now.",
            dials: {
              howLong: [
                { id: "two", label: "Until two o'clock", icon: "⏱️", isGood: true },
                { id: "level", label: "Until the level is done", icon: "🎮", isGood: false },
                { id: "three", label: "Right up to three", icon: "🔀", isGood: false },
              ],
              whatAfter: [
                { id: "ready", label: "Get ready for the party", icon: "🎉", isGood: true },
                { id: "car", label: "Play in the car there", icon: "📱", isGood: false },
                { id: "unsure", label: "Not sure yet", icon: "❓", isGood: false },
              ],
              whoKnows: [
                { id: "mum", label: "Told Mum before I started", icon: "👪", isGood: true },
                { id: "ifasks", label: "I'll tell her if she asks", icon: "⏱️", isGood: false },
                { id: "nobody", label: "Nobody, it's my game", icon: "🤫", isGood: false },
              ],
            },
            why: "Until two, then party clothes, and Mum heard it first. The new level waits, and the party gets a ready hero.",
            explanation: "Look again at any marked dial. Stop with time to get ready for the party. Then no screen, and tell Mum before you start.",
          },
          {
            id: "w13x-cousin",
            situation: "At your cousin's house. Their grown-up says lights out at half eight.",
            readAloud: "You are at your cousin's house, and their grown-up says lights out at half past eight. It is seven now.",
            dials: {
              howLong: [
                { id: "halfseven", label: "Until half past seven", icon: "⏱️", isGood: true },
                { id: "lightsout", label: "Until lights out", icon: "🌠", isGood: false },
                { id: "asleep", label: "Until we fall asleep", icon: "❓", isGood: false },
              ],
              whatAfter: [
                { id: "story", label: "Pyjamas and a story", icon: "📋", isGood: true },
                { id: "films", label: "Films in the dark", icon: "📱", isGood: false },
                { id: "fancy", label: "See what we fancy", icon: "🔀", isGood: false },
              ],
              whoKnows: [
                { id: "theirs", label: "Told their grown-up", icon: "👪", isGood: true },
                { id: "justus", label: "Just me and my cousin", icon: "🤫", isGood: false },
                { id: "dadhome", label: "My dad, at home", icon: "💬", isGood: false },
              ],
            },
            why: "Half past seven, then a story, and the grown-up in the house knows. The last hour is left for sleep.",
            explanation: "Look again at any marked dial. The screen stops an hour before lights out. Then no screen at all, and the grown-up in this house hears the plan.",
          },
        ],
        hints: {
          tier1: "Every dial needs a real answer. A maybe is not an answer on any of them.",
          tier2: "How long needs a clock time. What after needs no screen in it. Who knows needs a grown-up who is really there.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "Time for the plan desk.",
            "These plans are trickier. Some choices sound like a plan, but they are not one.",
            "Tap each dial to turn it: how long, what after, and who knows.",
            "[warmly] When all three look right, press agree. Take your time.",
          ],
        },
        coachLines: {
          speaker: "adam",
          lines: ["Keep tapping each dial until it looks right, then press agree."],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] Three weekend plans, all agreed!",
            "A rainy day, a party day, and a night at your cousin's. Every dial had a real answer.",
            "[warmly] Decided out here, so the you inside the game does not have to.",
          ],
        },
      },
    },
    {
      label: "Use it",
      screen: {
        type: "powerPanel",
        skin: "powerdown",
        introTitle: "Smooth Landings",
        introSubtitle: "Three tricky stops. Find SAVE, then SAY BYE, then PLUG IN. Some buttons look nearly right.",
        introIcon: "⚡",
        threat: {
          raccoonLine: "Be right back! Plug it in by the bed! One more try! My buttons look SO nearly right, heh heh!",
        },
        panelTitle: "Weekend console",
        boardTitle: "Shutdown Panel",
        stepLabels: ["SAVE", "SAY BYE", "PLUG IN"],
        wrongTitle: "Not that one yet",
        completeTitle: "Three smooth landings!",
        completeLine: "Save, say bye, plug in. Even when a button looks nearly right.",
        rounds: [
          {
            id: "w13x-score",
            prompt: "Your hour is up. You are one try from your best score, and friends are watching in chat.",
            readAloud: "Your hour is up. You are one try from your best score, and friends are watching in chat. Find save, then say bye, then plug in.",
            layout: "grid",
            buttons: [
              { id: "onemore", label: "Just one more try", note: "One more try is the exact thing your plan already answered. You decided it before you started." },
              { id: "save", label: "Save", step: 1 },
              { id: "pause", label: "Pause and walk off", note: "Pause leaves your best try on, with the screen still glowing. A landing saves it and switches off." },
              { id: "bye", label: "Say bye in chat", step: 2 },
              { id: "sound", label: "Turn the sound off", note: "Sound off hides the game from your friends, but it does not end it. The battery keeps draining." },
              { id: "plug", label: "Plug in", step: 3 },
            ],
            stepTeach: [
              "Save comes first. Your best try is still there tomorrow, if you save it now.",
              "Say bye before you plug in. Your friends in chat are still waiting for you.",
            ],
            why: "Saved, said bye, plugged in. Your best try is safe, and tomorrow you start full.",
          },
          {
            id: "w13x-story",
            prompt: "Tea is ready, and your friend is halfway through telling you a story in chat.",
            readAloud: "Tea is ready, and your friend is halfway through a story in chat. Find save, then say bye, then plug in.",
            layout: "list",
            buttons: [
              { id: "save", label: "Save", step: 1 },
              { id: "brb", label: "Say be right back", note: "Be right back means you are coming straight back. A real goodbye tells your friend you are done for now." },
              { id: "bye", label: "Say bye in chat", step: 2 },
              { id: "lid", label: "Shut the lid", note: "Shutting the lid mid-story leaves your friend talking to nobody. Ten seconds of goodbye fixes that." },
              { id: "plug", label: "Plug in", step: 3 },
              { id: "bed", label: "Plug in by your bed", note: "Plug it in, yes, but not by your bed. It charges by the door, away from your pillow." },
            ],
            stepTeach: [
              "Save first, even mid-story. Your game is yours to keep.",
              "Now say bye. Leaving without a word is the bit friends mind.",
            ],
            why: "Saved, a real goodbye, and plugged in by the door. Your friend knows you left, and the tea is still hot.",
          },
          {
            id: "w13x-castle",
            prompt: "Bedtime, and you are building a huge castle with a friend online.",
            readAloud: "Bedtime, and you are building a huge castle with a friend online. Find save, then say bye, then plug in.",
            layout: "grid",
            buttons: [
              { id: "leaveon", label: "Leave it on to finish", note: "A castle game never feels finished, so leaving it on means it never stops. Save it, and it waits for you." },
              { id: "save", label: "Save", step: 1 },
              { id: "dim", label: "Dim the screen", note: "A dimmer screen at bedtime is still a screen, and your brain reads it as daytime. You are landing, not carrying on." },
              { id: "bye", label: "Say bye in chat", step: 2 },
              { id: "pillow", label: "Under your pillow", note: "Under the pillow is the closest place to your head at bedtime. It goes on charge outside your room instead." },
              { id: "plug", label: "Plug in", step: 3 },
            ],
            stepTeach: [
              "Save first. Your castle gets to survive the night.",
              "Say bye before it goes on charge, so your friend is not left building alone.",
            ],
            why: "Saved, said bye, and on charge outside your room. Your castle is safe, and the night is yours.",
          },
        ],
        hints: {
          tier1: "Save first, then say bye, then plug in. Read each button right to the end.",
          tier2: "Nearly right is not right. Be right back is not a goodbye, and by your bed is not where it charges.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "Last challenge. Three tricky stops.",
            "Some buttons look nearly right, so read every one to the end.",
            "Find save, then say bye, then plug in. In that order.",
            "[warmly] Three landings to make. You've got this.",
          ],
        },
        coachLines: {
          speaker: "adam",
          lines: ["Find save first, then say bye, then plug in."],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] Three smooth landings!",
            "Be right back, plug in by the bed, and leave it on to finish. None of them fooled you.",
            "[warmly] Save, say bye, plug in. Every single time.",
          ],
        },
      },
    },
  ],

  reflectionIntro: {
    type: "info",
    title: "Power Check",
    content: "Five quick questions, one for each power. Every answer tells you why, so you learn either way.",
    bullets: ["Level, not empty", "The jug never grows", "Plan it first", "Land it smoothly", "The night is yours"],
    bulletIcons: ["📏", "⏱️", "⏸️", "⚡", "🌠"],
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
      power: "Level, not empty",
      prompt: "Why is a level day better than a day with no screens at all?",
      choices: [
        { text: "Screens only count at the weekend", isCorrect: false, why: "Weekends are not the rule. A tipped-over Saturday is still tipped over." },
        { text: "It keeps the fun and the recharges", isCorrect: true, why: "Level means some screen fun and real recharges, both in the same day." },
        { text: "Grown-ups always like level days best", isCorrect: false, why: "This is not about pleasing anyone. Think about what a level day keeps in." },
        { text: "Empty days make heroes stronger", isCorrect: false, why: "An empty side is not level, it is tipped the other way. Level keeps the fun in." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "The jug never grows",
      prompt: "Why can one more hour tonight make tomorrow harder?",
      choices: [
        { text: "That hour comes out of sleep", isCorrect: true, why: "Every hour comes out of the same jug. Borrowing from sleep makes tomorrow's jug smaller." },
        { text: "Tomorrow is always a shorter day", isCorrect: false, why: "Every day is the same size. Think about where that extra hour came from." },
        { text: "Games are harder in the morning", isCorrect: false, why: "The game is the same in the morning. Think about the jug, and what gave." },
        { text: "The game forgets you by morning", isCorrect: false, why: "A saved game waits for you. Think about which cup that late hour was poured from." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Plan it first",
      prompt: "Why set how long before you press play, and not halfway in?",
      choices: [
        { text: "The game will ask you to", isCorrect: false, why: "Games never ask that. Think about how stopping feels once you are inside one." },
        { text: "So the game lets you play much longer", isCorrect: false, why: "A plan is not about longer or shorter. Think about when deciding is easy." },
        { text: "A grown-up will not let you", isCorrect: false, why: "Grown-ups help a plan hold, but that is not the reason. Think about inside and outside the game." },
        { text: "It is easy before you start", isCorrect: true, why: "Outside the game, deciding takes ten seconds. Inside it, every part of you wants one more." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Land it smoothly",
      prompt: "Why do pros save and say bye before they switch off?",
      choices: [
        { text: "So the game gives them a prize", isCorrect: false, why: "A landing comes with no prize. Think about your level and your friends." },
        { text: "The screen needs a little rest", isCorrect: false, why: "The screen does not mind. Think about what a crash leaves behind." },
        { text: "So stopping is not a crash", isCorrect: true, why: "Nothing lost, and nobody left hanging. Stopping only hurts when it is done badly." },
        { text: "So they can sneak one more go", isCorrect: false, why: "A landing is the end, not a sneaky extra. Think about what saving and goodbye protect." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "The night is yours",
      prompt: "Why does a bright screen at bedtime keep you awake?",
      choices: [
        { text: "Screens are too loud at night", isCorrect: false, why: "A screen on silent still shines. Think about what bright light tells your brain." },
        { text: "Its light says it is daytime", isCorrect: true, why: "Bright screen light makes your brain hide the sleepy feeling. A dim room lets it come back." },
        { text: "The battery runs out at night", isCorrect: false, why: "A flat battery is not the problem. Think about what the light does to your brain." },
        { text: "Your eyes get much too warm", isCorrect: false, why: "Warm eyes are not the reason. Think about the light, and what your brain thinks it means." },
      ],
    },
  ],

  finish: {
    title: "Battery kept full!",
    line: "All five of your Battery Keeper powers are stronger now.",
    narration: {
      speaker: "adam",
      lines: [
        "[excited] Cyber Hero, the Battery Thief got nothing this weekend!",
        "You cleared the holiday room, set three plans, and made three smooth landings.",
        "[warmly] All five of your Battery Keeper powers are stronger now.",
        "Go on to Week 14, or head back to your map.",
      ],
    },
  },
};
