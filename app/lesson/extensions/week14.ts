import type { HeroesExtension } from "./types";

/**
 * Week 14 Power-Up: The Raccoon's Gadget Cottage.
 *
 * The optional extension for Week 14 (Smart Devices: Who's Listening?),
 * about 10-15 minutes. Same listening house world, cast and look as the week;
 * only existing art and the week's own engines; every word new. A step harder
 * than the week: lenses in places you would not expect (a telly, a toy),
 * switches you flip with a grown-up past two that are already fine, and
 * moments where half an answer, a whisper or a hiding place still counts, and
 * one that mixes an everyday answer with a private one.
 *
 * The story: the family is staying in a holiday cottage full of gadgets. The
 * Raccoon got there first, and every switch is wide open.
 *
 *   Opener      the Raccoon's gadget cottage (threat scene)
 *   Spot it     lensCheck (Week 14's Little Glass Eyes): four cottage corners,
 *               compare two pictures and tap what woke up
 *   Build it    settingsSwitch, house skin (Week 14's Flip It Together): six
 *               cottage switches, flip four, leave two
 *   Use it      replyCards, speaker skin (Week 14's Megaphone Rule): four
 *               moments near the cottage speaker, pick what you would do
 *   Reflection  five "why" questions, one per power (QuickCheck, reason shown
 *               and spoken for every option, wrong = teach then try again)
 *   Finish      what you powered up; on to Week 15 or back to the map
 *
 * Fact table (every later line is written from this, standard rule 1):
 *   People: Grandad, Mum, and your friend Ellie.
 *   Cottage eyes (4 rounds, the one that woke first):
 *     Front room: the telly camera's light comes on (a video call). Same:
 *       board games, reading lamp (lit in both), dog basket.
 *     Kitchen: the recipe tablet's cover slides back. Same: pizza box, wall
 *       clock (hands moved a minute), fruit bowl.
 *     Playroom: the robot toy's eye lights up. Same: jigsaw, paint set, toy
 *       rocket.
 *     Bunk room: the tablet on the shelf, pointing at the beds, lights up:
 *       tell a grown-up. Same: story books, night light (glowing in both),
 *       alarm clock.
 *   Cottage switches (6): FLIP robot toy camera (always on), speaker diary
 *     (kept forever), telly camera cover (open), console headset mic (on,
 *     even in menus). LEAVE smoke alarm (beeps if there is smoke), garden
 *     light (on when it gets dark).
 *   Moments (4): Grandad's form asks full name and birthday (write it on the
 *     form); Ellie, a friend on a video call, asks which park you go to after school
 *     every day (tell her at school); Mum asks if the spare key is back in its
 *     hiding place (nod, show her later); Grandad asks fish or pasta for tea
 *     and the gate code (say pasta out loud, write the code down).
 *
 * Every spoken string lives in this file: the recorder
 * (scripts/elevenlabs-generate-narration.mjs) reads it, so a line left to a
 * component default would play as silence. Never put a comment inside a
 * `lines: [...]` array: the recorder reads it aloud.
 */
export const WEEK_14_EXTENSION: HeroesExtension = {
  week: 14,
  title: "Week 14 Power-Up: The Raccoon's Gadget Cottage",
  shortTitle: "Week 14 Power-Up",
  minutes: 12,
  powers: [
    { icon: "🔔", label: "Count the ears", line: "Anything that answers you can hear you." },
    { icon: "📋", label: "Know the diary", line: "It keeps a copy, and a grown-up can clear it." },
    { icon: "👀", label: "Spot the glass eye", line: "An awake lens shows a light or an open cover." },
    { icon: "🤫", label: "Pick your moment", line: "The private sort gets another room." },
    { icon: "⚙️", label: "Flip it together", line: "Switches get flipped with a grown-up." },
  ],

  // Spoken on the Week 14 finish screen, over the two big buttons.
  offer: {
    blurb: "A bonus stay in the Raccoon's gadget cottage.",
    narration: {
      speaker: "adam",
      lines: [
        "Cyber Hero, Week 14 is done!",
        "[warmly] Now you get to choose.",
        "You can go straight on to Week 15.",
        "Or you can power up what you learnt, in a bonus round with the Raccoon.",
        "Tap the one you want.",
      ],
    },
  },

  opener: {
    type: "threat",
    title: "The Raccoon's Gadget Cottage",
    raccoonLine: "A cottage full of gadgets, and nobody has touched a single switch! Every ear open, every eye awake, heh heh!",
    narration: {
      speaker: "adam",
      lines: [
        "Cyber Hero, your family is staying in a holiday cottage, and it is full of gadgets!",
        "But the Raccoon got there first, and every switch is wide open.",
        "So we are going to power up all five of your Settings Scout powers.",
        "First, you will spot the little glass eyes waking up, room by room.",
        "Then you will flip the cottage switches, with a grown-up.",
        "And then you will pick the right moment for four tricky questions.",
        "[warmly] This is a bonus, so nothing is lost if you get one wrong.",
        "Ready? Let's make this cottage behave.",
      ],
    },
  },

  challenges: [
    {
      label: "Spot it",
      screen: {
        type: "lensCheck",
        introTitle: "Cottage Eyes",
        introSubtitle: "Four corners of the cottage, a moment apart. Something has woken up in each one. Compare the two and tap what changed.",
        introIcon: "👀",
        threat: {
          raccoonLine: "Tellies, tablets, even toys. I left a little glass eye in every room. Bet you walk straight past them, heh heh!",
        },
        beforeLabel: "A MOMENT AGO",
        afterLabel: "RIGHT NOW",
        askPrompt: "What just woke up?",
        completeTitle: "Every cottage corner checked!",
        completeLine: "Even a telly or a toy can have a lens.",
        rounds: [
          {
            id: "w14x-front",
            place: "the front room",
            readAloud: "The front room, a moment ago and right now. Something in here has woken up.",
            spots: [
              {
                id: "tellycam",
                label: "Telly camera",
                icon: "📸",
                woke: true,
                why: "In the front room, the little camera on the telly has its light on. Its lens woke up for a video call.",
                explanation: "",
              },
              { id: "games", label: "Board games", icon: "🎲", woke: false, why: "", explanation: "The board games in the front room have no lens, and they look the same in both pictures." },
              { id: "lamp", label: "Reading lamp", icon: "💡", woke: false, why: "", explanation: "That lamp is lit in both front room pictures. A bulb makes light, but it is not a lens." },
              { id: "basket", label: "Dog basket", icon: "🐶", woke: false, why: "", explanation: "The dog basket has not woken up. It looks the same in both pictures, with no glass eye in it." },
            ],
            teach: "A camera light means a lens is awake.",
          },
          {
            id: "w14x-kitchen",
            place: "the kitchen",
            readAloud: "The kitchen now. Two pictures, a moment apart.",
            spots: [
              {
                id: "tablet",
                label: "Recipe tablet",
                icon: "📱",
                woke: true,
                why: "In the kitchen, the tablet's little cover has slid back off its lens. A cover moving is a clear sign.",
                explanation: "",
              },
              { id: "pizza", label: "Pizza box", icon: "🍕", woke: false, why: "", explanation: "The pizza box in the kitchen has no lens, and it has not moved at all." },
              { id: "clock", label: "Wall clock", icon: "⏱️", woke: false, why: "", explanation: "Those clock hands in the kitchen moved a little, which is just a clock doing its job. No lens, no light." },
              { id: "fruit", label: "Fruit bowl", icon: "🍌", woke: false, why: "", explanation: "The fruit bowl looks the same in both pictures, and a banana has no lens." },
            ],
            teach: "A cover sliding back is a lens opening.",
          },
          {
            id: "w14x-playroom",
            place: "the playroom",
            readAloud: "The playroom. Look carefully at both pictures.",
            spots: [
              {
                id: "robot",
                label: "Robot toy",
                icon: "🤖",
                woke: true,
                why: "In the playroom, the robot toy's eye has lit up. Some toys have a lens as well as ears.",
                explanation: "",
              },
              { id: "jigsaw", label: "Jigsaw", icon: "🧩", woke: false, why: "", explanation: "That jigsaw in the playroom is the same in both pictures, and puzzle pieces have no lens." },
              { id: "paints", label: "Paint set", icon: "🎨", woke: false, why: "", explanation: "The paint set looks the same in both pictures, and there is no glass eye in a paint box." },
              { id: "rocket", label: "Toy rocket", icon: "🚀", woke: false, why: "", explanation: "The toy rocket looks the same in both pictures. It has no lens to wake." },
            ],
            teach: "Toys can have eyes too.",
          },
          {
            id: "w14x-bunks",
            place: "the bunk room",
            readAloud: "Last corner, and this one matters most. The bunk room, a moment ago and right now.",
            spots: [
              {
                id: "shelftab",
                label: "Tablet on shelf",
                icon: "📱",
                woke: true,
                why: "That tablet's camera light came on, and it faces the beds. Tell a grown-up straight away, every time.",
                explanation: "",
              },
              { id: "books", label: "Story books", icon: "📋", woke: false, why: "", explanation: "The books in the bunk room have no lens, and they have not moved." },
              { id: "nightlight", label: "Night light", icon: "💡", woke: false, why: "", explanation: "The bunk room night light glows in both pictures. A light that only makes light is not a lens." },
              { id: "alarm", label: "Alarm clock", icon: "⏱️", woke: false, why: "", explanation: "The bunk room clock has no lens, and nothing about it changed." },
            ],
            teach: "A lens by a bed? Tell a grown-up.",
          },
        ],
        hints: {
          tier1: "Picture both side by side. Only one thing changed: a light came on, or a cover slid back.",
          tier2: "Look on tellies, tablets and even toys for a tiny light or an open cover.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "Your first challenge. Cottage Eyes!",
            "You get each corner of the cottage twice: a moment ago, and right now.",
            "One thing has woken up. Tap the thing that changed.",
            "[warmly] Some lenses hide in places you would not expect. Take your time.",
          ],
        },
        coachLines: {
          speaker: "adam",
          lines: ["Compare the two pictures, then tap what woke up."],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] Every cottage corner checked!",
            "A telly camera, a tablet cover, and even a robot toy's eye.",
            "[warmly] And the tablet pointing at the beds got told to a grown-up. Every time.",
          ],
        },
      },
    },
    {
      label: "Build it",
      screen: {
        type: "settingsSwitch",
        skin: "house",
        panelTitle: "The cottage switches",
        panelIcon: "⚙️",
        introTitle: "The Cottage Switches",
        introSubtitle: "Six switches on the cottage plate. With a grown-up, flip the ones still wide open, and leave the ones already doing their job.",
        introIcon: "⚙️",
        askPrompt: "Which one still needs flipping?",
        guidedPrompt: "Tap any switch to look at it.",
        securedLabel: "FLIPPED",
        awakeLabel: "CHECK IT",
        settledLabel: "SORTED",
        fineLabel: "CHECK IT",
        flipToast: "FLIPPED!",
        wrongTitle: "This one is already doing its job",
        completeTitle: "Every cottage switch checked!",
        completeLine: "Flipped with a grown-up, and the cottage behaves itself.",
        threat: {
          raccoonLine: "Out of the box, wide open, and nobody ever looks again. Six switches, and I bet you flip the wrong ones, heh heh!",
        },
        rows: [
          {
            id: "robotcam",
            label: "Robot toy camera",
            value: "Always on",
            safeValue: "Off unless you play",
            icon: "🤖",
            isRisky: true,
            why: "The robot toy's camera was always on. Off unless you play means its eye only wakes when you want it to.",
            explanation: "",
          },
          {
            id: "diary",
            label: "Speaker diary",
            value: "Kept forever",
            safeValue: "Empties itself often",
            icon: "📋",
            isRisky: true,
            why: "The speaker's diary was keeping everything forever. Now it tidies itself often, and the speaker helps just the same.",
            explanation: "",
          },
          {
            id: "smoke",
            label: "Smoke alarm",
            value: "Beeps if there is smoke",
            icon: "🔔",
            isRisky: false,
            why: "",
            explanation: "The smoke alarm beeps if there is smoke, and that keeps everyone safe. It has no ears and no lens. Leave it be.",
          },
          {
            id: "tellycover",
            label: "Telly camera cover",
            value: "Open",
            safeValue: "Slid shut",
            icon: "📸",
            isRisky: true,
            why: "The telly camera's cover was open all day. Slid shut, the lens only opens when somebody wants a call.",
            explanation: "",
          },
          {
            id: "headset",
            label: "Console headset mic",
            value: "On, even in menus",
            safeValue: "Muted when not chatting",
            icon: "🎮",
            isRisky: true,
            why: "The headset microphone was on, even in the menus. Muted when you are not chatting, it only hears you when you want.",
            explanation: "",
          },
          {
            id: "garden",
            label: "Garden light",
            value: "On when it gets dark",
            icon: "💡",
            isRisky: false,
            why: "",
            explanation: "The garden light comes on when it gets dark. It only makes light, with no ears and no lens. Not every switch needs flipping.",
          },
        ],
        hints: {
          tier1: "Ask what each one is doing. Is it listening or watching when it does not need to be?",
          tier2: "Cameras, microphones and diaries get flipped. A smoke alarm and a garden light are already fine.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "Next, the cottage switches.",
            "Six switches on the plate, and you flip them with a grown-up.",
            "Tap a switch to look at it. Flip the ones still wide open.",
            "[warmly] Two of them are already doing their job, so leave those be.",
          ],
        },
        coachLines: {
          speaker: "adam",
          lines: ["Tap a switch to look at it, then flip the ones still wide open."],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] Every cottage switch checked!",
            "Toy camera off, diary tidying itself, telly cover shut, and the headset muted.",
            "[warmly] And the smoke alarm and the garden light stayed just as they were.",
          ],
        },
      },
    },
    {
      label: "Use it",
      screen: {
        type: "replyCards",
        skin: "speaker",
        introTitle: "Pick Your Moment",
        introSubtitle: "The cottage speaker is on the side, half-awake as always. For each moment, pick what you would do right here.",
        introIcon: "🤫",
        pickLabel: "What would you do right here?",
        roundNoun: "MOMENT",
        correctToast: "GOOD CALL!",
        wrongTitle: "Think about the room",
        completeTitle: "Every moment picked!",
        completeLine: "Private things got another room. Everything else carried on.",
        threat: {
          raccoonLine: "Go on, say it out loud! Birthdays, hiding places, the park you go to. The cottage speaker loves a chatty family, heh heh!",
        },
        rounds: [
          {
            id: "w14x-form",
            from: "Grandad, filling in a form",
            fromIcon: "👪",
            message: "Grandad asks: 'What's your full name and birthday, love?'",
            readAloud: "Grandad is filling in a form, and asks: what is your full name and birthday, love?",
            keptLabel: "Name and birthday",
            replies: [
              { text: "Say it nice and slowly so he gets it", isSafe: false, explanation: "Slow and clear is exactly what the speaker hears best. The answer is fine, but the room is wrong." },
              {
                text: "Write it on the form for him",
                isSafe: true,
                why: "Same answer, written down, and the speaker hears nothing. Grandad gets it, and the diary does not.",
                explanation: "",
              },
              { text: "Just say the birthday part", isSafe: false, explanation: "Half of it out loud is still half of it on the record. Write it down, and it all stays off the air." },
            ],
          },
          {
            id: "w14x-park",
            from: "Ellie, on a video call",
            fromIcon: "💬",
            message: "Ellie asks: 'Which park do you go to after school every day?'",
            readAloud: "Your friend Ellie asks on a video call: which park do you go to after school, every day?",
            keptLabel: "Where you go each day",
            replies: [
              { text: "Say the park and the time", isSafe: false, explanation: "A place you go at the same time every day is the private sort. Out loud here, it goes on the record." },
              { text: "Ask the speaker to show a map", isSafe: false, explanation: "That hands the place over on purpose. Handy, but it is the one thing to keep out of this room." },
              {
                text: "Tell her at school instead",
                isSafe: true,
                why: "Waiting is one of the quiet moves. Tomorrow, face to face, and nothing lands in the speaker's diary.",
                explanation: "",
              },
            ],
          },
          {
            id: "w14x-key",
            from: "Mum, from the sofa",
            fromIcon: "👪",
            message: "Mum asks: 'Did you put the spare key back in its hiding place?'",
            readAloud: "Mum asks from the sofa: did you put the spare key back in its hiding place?",
            keptLabel: "Spare key hiding place",
            replies: [
              {
                text: "Nod, and show her later",
                isSafe: true,
                why: "A nod answers Mum, and the hiding place stays a secret. Show her where, away from the speaker.",
                explanation: "",
              },
              { text: "Say where the hiding place is", isSafe: false, explanation: "Saying where it is, out loud, puts the hiding place on the record. A nod does the job." },
              { text: "Whisper where it is", isSafe: false, explanation: "A microphone is better at quiet voices than people think. Whispering is not the fix, picking your moment is." },
            ],
          },
          {
            id: "w14x-tea",
            from: "Grandad, in the kitchen",
            fromIcon: "👪",
            message: "Grandad calls: 'Fish or pasta for tea? And what's the gate code again?'",
            readAloud: "Grandad calls from the kitchen: fish or pasta for tea? And what is the gate code again?",
            keptLabel: "Gate code",
            replies: [
              { text: "Move to another room for both answers", isSafe: false, explanation: "The gate code needs a quieter way, but tea does not. Not every answer needs moving, so say pasta right here." },
              { text: "Shout back both answers from here", isSafe: false, explanation: "Pasta is fine out loud, but the gate code is the private sort. Shouting it puts it on the record." },
              {
                text: "Say pasta, write down the code",
                isSafe: true,
                why: "Tea is not a secret, so pasta gets said out loud. The gate code goes on paper, off the record.",
                explanation: "",
              },
            ],
          },
        ],
        hints: {
          tier1: "Ask two things: is it the private sort, and is there a quieter way? Write it, move a room, or wait.",
          tier2: "Names, birthdays, places you always go and hiding places get another way. Tea does not.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "Last challenge. Pick your moment.",
            "The cottage speaker is on the side, half-awake as always.",
            "A moment happens, and three cards come up. Tap what you would do right here.",
            "[warmly] Watch out, because not every answer needs moving.",
          ],
        },
        coachLines: {
          speaker: "adam",
          lines: ["Tap what you would do right here."],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] Every moment picked!",
            "A form written, a park saved for school, and a nod for the hiding place.",
            "[warmly] And Grandad got his answer about tea, because that one never needed moving.",
          ],
        },
      },
    },
  ],

  reflectionIntro: {
    type: "info",
    title: "Power Check",
    content: "Five quick questions, one for each power. Every answer tells you why, so you learn either way.",
    bullets: ["Count the ears", "Know the diary", "Spot the glass eye", "Pick your moment", "Flip it together"],
    bulletIcons: ["🔔", "📋", "👀", "🤫", "⚙️"],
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
      power: "Count the ears",
      prompt: "Why does a talking robot toy count as having ears?",
      choices: [
        { text: "It has a face like a person", isCorrect: false, why: "A face does not mean ears. Think about what the toy does when you talk to it." },
        { text: "Robots are always switched on", isCorrect: false, why: "Toys can be switched off. Think about how it answers you." },
        { text: "It has to hear you to answer", isCorrect: true, why: "Anything that answers you has to hear you first. That means a microphone." },
        { text: "It is made of shiny plastic", isCorrect: false, why: "Plastic hears nothing. Think about the answering part." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Know the diary",
      prompt: "Why is it worth knowing that the speaker keeps a diary?",
      choices: [
        { text: "A grown-up can open and clear it", isCorrect: true, why: "Knowing it is there means a grown-up can read it and empty it. That takes the spooky out." },
        { text: "So you can read it to yourself each night", isCorrect: false, why: "Reading it every night is not the point. Think about who can empty it." },
        { text: "It writes down every single word", isCorrect: false, why: "It only keeps what comes after its name. Think about what a grown-up can do with it." },
        { text: "So you never talk near it again", isCorrect: false, why: "You can still talk at home. Think about who holds the key to the diary." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Spot the glass eye",
      prompt: "A tablet by the beds has its camera light on. Why tell a grown-up?",
      choices: [
        { text: "The light will keep you awake", isCorrect: false, why: "The light is not the problem. Think about where that lens is pointing." },
        { text: "Tablets break if left on", isCorrect: false, why: "It will not break. Think about a lens that faces a bed." },
        { text: "So they can charge it for you", isCorrect: false, why: "Charging is not the reason. Think about the bedroom rule." },
        { text: "Beds are no place for a lens", isCorrect: true, why: "A lens pointing at a bed always gets told to a grown-up, straight away, every time." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Pick your moment",
      prompt: "Why move a room to say a secret, and not just whisper?",
      choices: [
        { text: "Whispering is a bit rude", isCorrect: false, why: "Manners are not the reason. Think about how well a microphone hears." },
        { text: "Microphones hear quiet voices too", isCorrect: true, why: "A whisper still reaches the speaker. Another room, a note, or waiting keeps it off the record." },
        { text: "The speaker only listens to shouting", isCorrect: false, why: "Speakers hear normal and quiet voices too. Think about where the diary is." },
        { text: "Other rooms are always much warmer", isCorrect: false, why: "Warmth has nothing to do with it. Think about which room has ears." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Flip it together",
      prompt: "Why do you leave the smoke alarm switch just as it is?",
      choices: [
        { text: "It is already doing its job", isCorrect: true, why: "It keeps everyone safe, and it has no ears or lens. Not every switch needs flipping." },
        { text: "Smoke alarms are too high up", isCorrect: false, why: "Height is not the reason. Think about what the alarm is for." },
        { text: "Grown-ups never touch them", isCorrect: false, why: "Grown-ups flip switches with you. Think about the job this one does." },
        { text: "It would break if you touched it", isCorrect: false, why: "It would not break. Think about whether it listens or watches at all." },
      ],
    },
  ],

  finish: {
    title: "Cottage sorted!",
    line: "All five of your Settings Scout powers are stronger now.",
    narration: {
      speaker: "adam",
      lines: [
        "[excited] Cyber Hero, the gadget cottage behaves itself now!",
        "You spotted every glass eye, flipped the switches, and picked every moment.",
        "[warmly] All five of your Settings Scout powers are stronger now.",
        "Go on to Week 15, or head back to your map.",
      ],
    },
  },
};
