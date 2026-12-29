import type { HeroesExtension } from "./types";

/**
 * Week 2 Power-Up: The Raccoon's Clue Jar.
 *
 * The optional extension for Week 2 (Private Info), about 10-15 minutes.
 * Same world, cast and look as the week; only existing art and engines;
 * every word new. A step harder than the week: the private clues now hide
 * inside friendly sentences, every username tray hides two sneaky parts, and
 * a nosy form can hide ONE bad question among fine ones.
 *
 * The story: the Raccoon has stopped asking for a whole address. He collects
 * tiny clues one at a time (a bus stop, a class, a first name in a username)
 * and drops them in his clue jar, hoping they add up to the real you.
 *
 *   Opener      the Raccoon's new trick (threat scene)
 *   Spot it     vaultDrop (Week 2's Treasure Table): friendly sentences, some
 *               hiding a private clue. Clues to the vault, fun stuff to share
 *   Build it    usernameBuilder (Week 2's Secret Identity Machine): two
 *               sneaky parts in every tray (a name, a school, a street, a
 *               school year, a birthday, a birth year)
 *   Use it      requestInspector (Week 2's Nosy Form): four forms, two fair
 *               and two nosy; one nosy form has only ONE bad question
 *   Reflection  five "why" questions, one per power (QuickCheck, reason shown
 *               and spoken for every option, wrong = teach then try again)
 *   Finish      what you powered up; on to Week 3 or back to the map
 *
 * Fact table (every later line is written from this, standard rule 1):
 *   Sort cards, private (5): bus stop on Elm Street; Class 3 at Oakfield
 *     Primary; at the swimming pool right now; full name Rosie May Clarke;
 *     Mum's mobile number.
 *   Sort cards, fine (4): a wobbly tooth; a favourite book about a space dog;
 *     ten cartwheels; penguins are the funniest animals.
 *   Username trays: hero word (Blaze, Nova, Zigzag; traps Rosie, Oakfield),
 *     sidekick (Otter, Comet, Dragon; traps ElmStreet, Year3), lucky number
 *     (64, 31, 90; traps 2018, May12). Two traps per tray.
 *   Forms: Dino Dash asks a nickname, a favourite colour and your school
 *     (nosy: one bad ask). Story Time asks a nickname and a favourite kind of
 *     story (fair). Lucky Spin asks your birthday and your street (nosy).
 *     Space Quiz asks a nickname, a favourite planet and easy or hard (fair).
 *
 * Every spoken string lives in this file: the recorder
 * (scripts/elevenlabs-generate-narration.mjs) reads it, so a line left to a
 * component default would play as silence. Never put a comment inside a
 * `lines: [...]` array: the recorder reads it aloud.
 */
export const WEEK_2_EXTENSION: HeroesExtension = {
  week: 2,
  title: "Week 2 Power-Up: The Raccoon's Clue Jar",
  shortTitle: "Week 2 Power-Up",
  minutes: 12,
  powers: [
    { icon: "🛡️", label: "What is private", line: "Name, street, school, mobile number, where you are." },
    { icon: "🌍", label: "Share or keep", line: "Favourites are fine. Who and where stay locked." },
    { icon: "❓", label: "Why are they asking?", line: "Does the app really need it to work?" },
    { icon: "🎭", label: "Secret identity", line: "No real name, age, birthday or school." },
    { icon: "⏸️", label: "Ask first", line: "Not sure? Pause and ask a grown-up." },
  ],

  // Spoken on the Week 2 finish screen, over the two big buttons.
  offer: {
    blurb: "A bonus round against the Raccoon's clue jar.",
    narration: {
      speaker: "adam",
      lines: [
        "Cyber Hero, Week 2 is done!",
        "[warmly] Now you get to choose.",
        "You can go straight on to Week 3.",
        "Or you can power up what you learnt, in a bonus round with the Raccoon.",
        "Tap the one you want.",
      ],
    },
  },

  opener: {
    type: "threat",
    title: "The Raccoon's Clue Jar",
    raccoonLine: "I'm BACK! No more big nosy forms. Now I collect tiny clues, one at a time. They add up, heh heh!",
    narration: {
      speaker: "adam",
      lines: [
        "Cyber Hero, the Raccoon is back with a brand new trick!",
        "He does not ask for your whole address any more.",
        "He collects tiny clues instead, one at a time, and adds them up.",
        "So we are going to power up all five of your privacy powers.",
        "First, you will spot private clues hiding in friendly chat.",
        "Then you will build a username with no sneaky parts.",
        "And then you will check some forms, and ask why they want things.",
        "[warmly] This is a bonus, so nothing is lost if you get one wrong.",
        "Ready? Let's go and empty his clue jar.",
      ],
    },
  },

  challenges: [
    {
      label: "Spot it",
      screen: {
        type: "vaultDrop",
        introTitle: "The Hidden Clue Sort",
        introSubtitle: "Some friendly cards hide a private clue. Clues go in the vault. Fun stuff goes on the share board.",
        introIcon: "🛡️",
        threat: {
          raccoonLine: "A bus stop here, a school there. Tiny clues, all hiding in friendly chat. I add them up, heh heh!",
        },
        completeTitle: "Every clue sorted!",
        completeLine: "Private clues in the vault. Fun stuff on the board.",
        items: [
          {
            id: "w2x-bus",
            text: "My bus stop is by the bakery on Elm Street",
            icon: "🚌",
            isPrivate: true,
            explanation: "A bus stop and a street name show where you are every morning. That one goes in the vault.",
            why: "A street and a bus stop point to where you are. Into the vault.",
          },
          {
            id: "w2x-tooth",
            text: "I lost a wobbly tooth today!",
            icon: "😁",
            isPrivate: false,
            explanation: "A wobbly tooth is fun news to share. It says nothing about who or where you are.",
            why: "Fun news like a wobbly tooth gives nothing away. Share away.",
          },
          {
            id: "w2x-school",
            text: "I'm in Class 3 at Oakfield Primary",
            icon: "🏫",
            isPrivate: true,
            explanation: "Your class and your school tell a stranger where to find you every weekday. Vault it.",
            why: "A school name shows where you are every weekday. Locked away.",
          },
          {
            id: "w2x-book",
            text: "My favourite book is about a space dog",
            icon: "📚",
            isPrivate: false,
            explanation: "A favourite book is about what you like, not who you are. It is fine to share.",
            why: "Favourites are fine. A book about a space dog leads nobody to you.",
          },
          {
            id: "w2x-pool",
            text: "We're at the swimming pool right now!",
            icon: "🏊",
            isPrivate: true,
            explanation: "Saying where you are right now is like dropping a pin on a map. Keep it private.",
            why: "Where you are right now is private. Good thing it is locked away.",
          },
          {
            id: "w2x-cartwheels",
            text: "I can do ten cartwheels in a row",
            icon: "🤸",
            isPrivate: false,
            explanation: "Something you can do is fun to share. It does not show who or where you are.",
            why: "Cartwheels are a fun thing to share. No clue about you in there.",
          },
          {
            id: "w2x-name",
            text: "My full name is Rosie May Clarke",
            icon: "🏷️",
            isPrivate: true,
            explanation: "A full name is the first clue to finding the real you. That goes in the vault.",
            why: "A full name leads straight to the real you. Vault it.",
          },
          {
            id: "w2x-penguins",
            text: "Penguins are the funniest animals",
            icon: "🐧",
            isPrivate: false,
            explanation: "What you think is funny is safe to share. It leads nobody to you.",
            why: "Funny animals are safe to talk about! Nothing private in there.",
          },
          {
            id: "w2x-mobile",
            text: "Want Mum's mobile number? I know it!",
            icon: "📱",
            isPrivate: true,
            explanation: "A mobile number lets a stranger reach your family any time. It stays private.",
            why: "A mobile number is private, even a grown-up's. Locked away.",
          },
        ],
        hints: {
          tier1: "Ask: does it say WHO I am, or WHERE I am? Then it goes in the vault.",
          tier2: "A street, a school, a full name, a mobile number, or where you are now: vault. Things you like or can do: share board.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "These cards all look like friendly chat.",
            "But some of them hide a private clue.",
            "Drag each card, or tap where it goes.",
            "Fun stuff goes on the share board. Private clues go in the vault.",
            "[warmly] Read every word. A clue can hide anywhere in a sentence.",
          ],
        },
        coachLines: {
          speaker: "adam",
          lines: ["Read the whole card, then drag it or tap where it goes."],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] Every hidden clue is locked away!",
            "A street, a school, a full name, a mobile number, and where you are right now.",
            "[warmly] And the fun stuff stayed fun to share.",
          ],
        },
      },
    },
    {
      label: "Build it",
      screen: {
        type: "usernameBuilder",
        introTitle: "The Sneaky Parts Machine",
        introSubtitle: "Two parts in every tray give you away. Build a username with none of them.",
        threat: {
          raccoonLine: "Pop your name or your street in your username. It looks cool, and it tells me EVERYTHING!",
        },
        completeLines: ["No real name. No school. No street.", "No school year, no birthday, no birth year."],
        completeEncouragement: "Not one sneaky part got in!",
        slots: [
          { id: "hero", label: "Hero Word", icon: "🦸" },
          { id: "side", label: "Sidekick", icon: "🎭" },
          { id: "num", label: "Lucky Number", icon: "🔢" },
        ],
        parts: [
          { id: "w2x-blaze", text: "Blaze", slotId: "hero", why: "A made-up word like that says nothing about the real you." },
          { id: "w2x-nova", text: "Nova", slotId: "hero", why: "A made-up word like that says nothing about the real you." },
          { id: "w2x-zigzag", text: "Zigzag", slotId: "hero", why: "A made-up word like that says nothing about the real you." },
          { id: "w2x-rosie", text: "Rosie", slotId: "hero", trap: "Rosie is a real first name. A real name in a username is a mask with a hole in it." },
          { id: "w2x-oakfield", text: "Oakfield", slotId: "hero", trap: "Oakfield is a school name. A school in a username tells people where to find you." },
          { id: "w2x-otter", text: "Otter", slotId: "side", why: "An animal or a thing says nothing about who or where you are." },
          { id: "w2x-comet", text: "Comet", slotId: "side", why: "An animal or a thing says nothing about who or where you are." },
          { id: "w2x-dragon", text: "Dragon", slotId: "side", why: "An animal or a thing says nothing about who or where you are." },
          { id: "w2x-elm", text: "ElmStreet", slotId: "side", trap: "Elm Street is where someone lives. A street in a username leads a stranger to your door." },
          { id: "w2x-year3", text: "Year3", slotId: "side", trap: "Year 3 tells people how old you are and which class you are in. Leave it out." },
          { id: "w2x-64", text: "64", slotId: "num", why: "A number that means nothing about you keeps the mask whole." },
          { id: "w2x-31", text: "31", slotId: "num", why: "A number that means nothing about you keeps the mask whole." },
          { id: "w2x-90", text: "90", slotId: "num", why: "A number that means nothing about you keeps the mask whole." },
          { id: "w2x-2018", text: "2018", slotId: "num", trap: "That looks like a birth year. A birth year is a real clue about the real you." },
          { id: "w2x-may12", text: "May12", slotId: "num", trap: "That looks like a birthday. A birthday is a real clue about the real you." },
        ],
        hints: {
          tier1: "Pick parts that say nothing about the real you.",
          tier2: "Real names, schools, streets, school years and birthdays give you away. Pick made-up words and numbers that mean nothing.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "The Raccoon loves a leaky username.",
            "So every tray now hides TWO sneaky parts.",
            "Tap one part for each reel, to build your username.",
            "Skip any part that gives away the real you.",
            "[warmly] A name, a school, a street or a birthday. Leave them all out.",
          ],
        },
        coachLines: {
          speaker: "adam",
          lines: ["Tap a part for each reel. Skip anything about the real you."],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] Your username is built, and it has no holes!",
            "No name, no school, no street, and no birthday.",
            "[warmly] Make your own the same way, and the Raccoon learns nothing.",
          ],
        },
      },
    },
    {
      label: "Use it",
      screen: {
        type: "requestInspector",
        introTitle: "Why Are They Asking?",
        introSubtitle: "Inspect every clue on each form. Then decide: fair ask, or too nosy?",
        introIcon: "❓",
        threat: {
          raccoonLine: "I hide ONE nosy question in a long, friendly form. Nobody reads to the end, heh heh!",
        },
        requests: [
          {
            id: "w2x-dino",
            appName: "Dino Dash",
            appIcon: "🦖",
            tagline: "Race your dinosaur to the top of the scoreboard!",
            asksFor: ["A nickname", "Favourite colour", "Your school"],
            isNosy: true,
            zones: [
              { id: "who", label: "Who's asking?", note: "A racing game you and your grown-up put on together.", isRedFlag: false },
              { id: "want", label: "What do they want?", note: "A nickname, your favourite colour, and your school.", isRedFlag: true },
              { id: "need", label: "Do they NEED it?", note: "A race needs a nickname for the scoreboard. It does not need your school.", isRedFlag: true },
              { id: "happens", label: "If I type it in?", note: "Your school could end up on a scoreboard that anyone can see.", isRedFlag: true },
            ],
            verdictNote: "A race game needs a nickname, not your school. That one is too nosy. Close it and tell a grown-up.",
            why: "Two of those asks were fine, but a race game never needs your school. Close it and tell a grown-up.",
            nudge: "Think. It is a race game. Does it need every one of those things to work?",
          },
          {
            id: "w2x-story",
            appName: "Story Time",
            appIcon: "📖",
            tagline: "A new bedtime story every night!",
            asksFor: ["A nickname", "Favourite kind of story"],
            isNosy: false,
            zones: [
              { id: "who", label: "Who's asking?", note: "A reading app you and Dad set up together.", isRedFlag: false },
              { id: "want", label: "What do they want?", note: "Just a nickname and the kind of stories you like.", isRedFlag: false },
              { id: "need", label: "Do they NEED it?", note: "It needs to know which stories to pick for you. Makes sense!", isRedFlag: false },
              { id: "happens", label: "If I type it in?", note: "Nothing private leaves the app. A nickname is not a secret.", isRedFlag: false },
            ],
            verdictNote: "A nickname and the stories you like point at nothing real. That is a fair ask.",
            why: "A nickname and the stories you like give nothing away. A fair ask.",
            nudge: "Think. It is a story app. Does it ask for anything private?",
          },
          {
            id: "w2x-spin",
            appName: "Lucky Spin",
            appIcon: "🎡",
            tagline: "Spin the wheel and win a surprise!",
            asksFor: ["Your birthday", "The street you live on"],
            isNosy: true,
            zones: [
              { id: "who", label: "Who's asking?", note: "A prize wheel that nobody you know has checked.", isRedFlag: true },
              { id: "want", label: "What do they want?", note: "Your birthday and the street you live on.", isRedFlag: true },
              { id: "need", label: "Do they NEED it?", note: "A spinning wheel needs a tap, not your street!", isRedFlag: true },
              { id: "happens", label: "If I type it in?", note: "A stranger would know where you live, and when your birthday is.", isRedFlag: true },
            ],
            verdictNote: "A prize wheel never needs your birthday or your street. Too nosy. Close it and tell a grown-up.",
            why: "Your birthday and your street are private, and no wheel needs them. Closed!",
            nudge: "Think. It is only a spinning wheel. Does it need any of that?",
          },
          {
            id: "w2x-space",
            appName: "Space Quiz",
            appIcon: "🪐",
            tagline: "How much do you know about the planets?",
            asksFor: ["A nickname", "Your favourite planet", "Easy or hard?"],
            isNosy: false,
            zones: [
              { id: "who", label: "Who's asking?", note: "A space quiz your teacher showed the class.", isRedFlag: false },
              { id: "want", label: "What do they want?", note: "A nickname, your favourite planet, and easy or hard.", isRedFlag: false },
              { id: "need", label: "Do they NEED it?", note: "The nickname goes on your answers. Easy or hard picks the questions.", isRedFlag: false },
              { id: "happens", label: "If I type it in?", note: "Nothing about the real you leaves the quiz.", isRedFlag: false },
            ],
            verdictNote: "A nickname, a planet and easy or hard point at nothing real. That is a fair ask.",
            why: "Three asks, and every one of them is fine. A fair ask!",
            nudge: "Think. It is a space quiz. Does a nickname or a planet tell anyone where you are?",
          },
        ],
        hints: {
          tier1: "Compare what the app DOES with what it ASKS for.",
          tier2: "If even one ask is about who or where you are, and the app does not need it, it is too nosy.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "Now the Raccoon hides one nosy question inside a friendly form.",
            "Tap all four magnifying glasses on each form.",
            "Then ask the hero question. Why are they asking?",
            "If the app needs it to work, it is a fair ask.",
            "[warmly] If it asks for something it does not need, it is too nosy. Close it, and tell a grown-up.",
          ],
        },
        coachLines: {
          speaker: "adam",
          lines: ["Tap every magnifying glass, then make your call."],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] Every form checked!",
            "You closed both nosy forms, even the one with just one nosy question.",
            "And you said yes to the two fair asks.",
            "[warmly] When you are not sure, you pause and ask a grown-up.",
          ],
        },
      },
    },
  ],

  reflectionIntro: {
    type: "info",
    title: "Power Check",
    content: "Five quick questions, one for each power. Every answer tells you why, so you learn either way.",
    bullets: ["What is private", "Share or keep", "Why are they asking?", "Secret identity", "Ask first"],
    bulletIcons: ["🛡️", "🌍", "❓", "🎭", "⏸️"],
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
      power: "What is private",
      prompt: "Why does the street you live on stay private?",
      choices: [
        { text: "It shows a stranger where to find you", isCorrect: true, why: "Your street leads straight to your door. That is why it stays locked away." },
        { text: "Street names are too long to type", isCorrect: false, why: "Long or short, it is what a street tells people that matters." },
        { text: "Only grown-ups know street names", isCorrect: false, why: "Lots of children know their street. Think about where a street leads." },
        { text: "Streets are boring to talk about", isCorrect: false, why: "Boring or not, think about what a street tells a stranger." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Share or keep",
      prompt: "Why is it fine to say what your favourite book is?",
      choices: [
        { text: "Everybody in the world loves the same books", isCorrect: false, why: "People love lots of different books. Think about what a book tells a stranger." },
        { text: "Books are things you only read at school", isCorrect: false, why: "Books are for anywhere. Think about whether it shows who or where you are." },
        { text: "It shows nothing about who or where you are", isCorrect: true, why: "A favourite is about what you like. It leads nobody to you." },
        { text: "Strangers never want to know about books", isCorrect: false, why: "Anyone might ask. Think about what a favourite gives away." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Why are they asking?",
      prompt: "A drawing game asks for your school. What should you ask yourself?",
      choices: [
        { text: "Will I win a prize for it?", isCorrect: false, why: "A prize does not make it safe. Think about what the game needs to work." },
        { text: "Does it need that to work?", isCorrect: true, why: "That is the hero question. A drawing game does not need your school, so close it." },
        { text: "Is the game a nice colour?", isCorrect: false, why: "A nice colour tells you nothing. Think about what the game needs to work." },
        { text: "How fast can I type it in?", isCorrect: false, why: "Typing fast is never the point. Pause and think about what the game needs." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Secret identity",
      prompt: "Why is Rosie2018 a leaky username?",
      choices: [
        { text: "It is far too short to be safe", isCorrect: false, why: "Short or long, look at what each part says about the real you." },
        { text: "It has a number stuck on the end", isCorrect: false, why: "Numbers are fine when they mean nothing. Look at what this one could mean." },
        { text: "It is too hard for you to remember", isCorrect: false, why: "Easy or hard to remember, look at what each part says about the real you." },
        { text: "It shows a real name and a birth year", isCorrect: true, why: "Rosie is a real name, and 2018 looks like a birth year. Two holes in the mask." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Ask first",
      prompt: "You are not sure if a form is safe. What is the hero move?",
      choices: [
        { text: "Fill it in really quickly", isCorrect: false, why: "Quick is not the same as safe. When you are not sure, pause first." },
        { text: "Guess, and hope it is fine", isCorrect: false, why: "A guess can send your private info to the wrong place. Pause instead." },
        { text: "Pause and ask a grown-up", isCorrect: true, why: "Not sure means pause and ask. Your grown-ups are your backup team." },
        { text: "Ask the app that made the form", isCorrect: false, why: "The app is the thing you are not sure about. A trusted grown-up can help you check." },
      ],
    },
  ],

  finish: {
    title: "Clue jar empty!",
    line: "Every one of your five privacy powers is stronger now.",
    narration: {
      speaker: "adam",
      lines: [
        "[excited] Cyber Hero, his clue jar is empty!",
        "You spotted hidden clues, built a username with no holes, and caught the nosy forms.",
        "[warmly] All five of your powers are stronger now.",
        "Go on to Week 3, or head back to your map.",
      ],
    },
  },
};
